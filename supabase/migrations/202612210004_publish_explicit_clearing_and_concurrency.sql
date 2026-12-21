-- Phase 4C.7D: Explicit clearing, strict optimistic concurrency, transactional
-- reference protection, and durable publication receipts.
--
-- Security & Concurrency Guarantees:
--   1. Drops the legacy 2-argument `publish_entity_draft(text, uuid)` overload so
--      callers cannot bypass `p_expected_updated_at` or `p_operation_id`.
--   2. Requires `p_expected_updated_at` and `p_operation_id` (non-null) and locks
--      the `content_drafts` row (`FOR UPDATE`) inside the transaction.
--   3. Records a durable row in `public.publication_receipts` inside the same
--      transaction so ambiguous RPC outcomes can be verified reliably without
--      treating missing `content_drafts` alone as proof of publication.
--   4. Enforces parent-category publication (`toolkit_items`) and media MIME/size
--      eligibility at the database boundary.
--   5. Archives superseded `media_assets` ONLY when no other published entity or
--      saved draft references the asset.

create table if not exists public.publication_receipts (
  operation_id uuid primary key,
  entity_table text not null,
  entity_id uuid not null,
  draft_updated_at timestamptz not null,
  published_by uuid references auth.users(id) on delete set null default auth.uid(),
  published_at timestamptz not null default pg_catalog.now()
);

create index if not exists idx_publication_receipts_entity
  on public.publication_receipts (entity_table, entity_id, published_at desc);

alter table public.publication_receipts enable row level security;

revoke all on public.publication_receipts from anon, authenticated;
grant select on public.publication_receipts to authenticated;

drop policy if exists "publication_receipts_owner_select" on public.publication_receipts;
create policy "publication_receipts_owner_select"
  on public.publication_receipts
  for select
  to authenticated
  using (public.is_portfolio_owner());

-- Drop legacy 2-arg overload so stale-draft protection cannot be bypassed.
drop function if exists public.publish_entity_draft(text, uuid);

create or replace function public.publish_entity_draft(
  p_entity_table text,
  p_entity_id uuid,
  p_expected_updated_at timestamptz,
  p_operation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft jsonb;
  v_staged_media_id uuid;
  v_draft_updated_at timestamptz;
  v_staged_bucket text;
  v_staged_mime text;
  v_staged_bytes bigint;
  v_old_media_id uuid;
  v_media_action text;
  v_target_category_id uuid;
  v_is_still_referenced boolean;
  v_now timestamptz := pg_catalog.now();
begin
  if not public.is_portfolio_owner() then
    raise exception 'Forbidden: owner privileges required';
  end if;

  if p_entity_table is null or p_entity_id is null then
    raise exception 'entity_table and entity_id are required';
  end if;

  if p_expected_updated_at is null or p_operation_id is null then
    raise exception 'expected_updated_at and operation_id are required';
  end if;

  select cd.draft_payload, cd.staged_media_id, cd.updated_at
  into v_draft, v_staged_media_id, v_draft_updated_at
  from public.content_drafts cd
  where cd.entity_table = p_entity_table
    and cd.entity_id = p_entity_id
  for update;

  if not found then
    raise exception 'Draft not found for % (%)', p_entity_table, p_entity_id;
  end if;

  if v_draft_updated_at <> p_expected_updated_at then
    raise exception 'Draft conflict: the draft was modified after it was loaded';
  end if;

  if v_draft is null or pg_catalog.jsonb_typeof(v_draft) <> 'object' then
    raise exception 'Invalid draft_payload: expected JSON object';
  end if;

  v_media_action := coalesce(
    v_draft->>'media_action',
    case when v_staged_media_id is not null then 'replace' else 'keep' end
  );

  if v_media_action not in ('keep', 'replace', 'remove') then
    raise exception 'Invalid media_action: %', v_media_action;
  end if;

  if v_media_action = 'replace' then
    if v_staged_media_id is null then
      raise exception 'media_action=replace requires staged_media_id';
    end if;

    select ma.bucket_id, ma.mime_type, ma.byte_size
    into v_staged_bucket, v_staged_mime, v_staged_bytes
    from public.media_assets ma
    where ma.id = v_staged_media_id
      and ma.status <> 'archived';

    if not found then
      raise exception 'Referenced media asset % not found or archived', v_staged_media_id;
    end if;

    if v_staged_bucket = 'portfolio-staging' then
      raise exception 'Media asset % must be promoted to portfolio-media or portfolio-documents via Storage API before publishing', v_staged_media_id;
    end if;

    if p_entity_table in ('projects', 'current_explorations') then
      if v_staged_bucket <> 'portfolio-media'
         or v_staged_mime not in ('image/png', 'image/jpeg', 'image/webp')
         or (v_staged_bytes is not null and v_staged_bytes > 5242880) then
        raise exception 'Media asset % is not an eligible public raster image (<= 5 MB)', v_staged_media_id;
      end if;
    elsif p_entity_table in ('achievements', 'site_settings', 'portfolio_sections') then
      if v_staged_bucket <> 'portfolio-documents'
         or v_staged_mime <> 'application/pdf'
         or (v_staged_bytes is not null and v_staged_bytes > 10485760) then
        raise exception 'Media asset % is not an eligible PDF document (<= 10 MB)', v_staged_media_id;
      end if;
    end if;

    update public.media_assets
    set status = 'published',
        published_at = v_now
    where id = v_staged_media_id;
  end if;

  case p_entity_table
    when 'site_settings' then
      select resume_media_id into v_old_media_id from public.site_settings where id = p_entity_id;
      update public.site_settings
      set
        availability_label = coalesce(v_draft->>'availability_label', availability_label),
        is_available = coalesce((v_draft->>'is_available')::boolean, is_available),
        contact_email = case when v_draft ? 'contact_email' then nullif(v_draft->>'contact_email', '') else contact_email end,
        availability_note = case when v_draft ? 'availability_note' then v_draft->>'availability_note' else availability_note end,
        github_url = case when v_draft ? 'github_url' then nullif(v_draft->>'github_url', '') else github_url end,
        linkedin_url = case when v_draft ? 'linkedin_url' then nullif(v_draft->>'linkedin_url', '') else linkedin_url end,
        instagram_url = case when v_draft ? 'instagram_url' then nullif(v_draft->>'instagram_url', '') else instagram_url end,
        nav_links = coalesce(v_draft->'nav_links', nav_links),
        footer_credit_text = coalesce(v_draft->>'footer_credit_text', footer_credit_text),
        footer_tagline = coalesce(v_draft->>'footer_tagline', footer_tagline),
        footer_back_to_top_label = coalesce(v_draft->>'footer_back_to_top_label', footer_back_to_top_label),
        resume_media_id = case
          when v_media_action = 'replace' then v_staged_media_id
          when v_media_action = 'remove' then null
          else resume_media_id
        end,
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'portfolio_sections' then
      select nullif(published_content->>'resumeMediaId', '')::uuid
      into v_old_media_id
      from public.portfolio_sections
      where id = p_entity_id and block_type = 'about';

      update public.portfolio_sections
      set
        published_content = coalesce(v_draft->'published_content', published_content),
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_visible = coalesce((v_draft->>'is_visible')::boolean, is_visible),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'projects' then
      select thumbnail_media_id into v_old_media_id from public.projects where id = p_entity_id;
      update public.projects
      set
        slug = coalesce(v_draft->>'slug', slug),
        title = coalesce(v_draft->>'title', title),
        short_description = coalesce(v_draft->>'short_description', short_description),
        full_description = coalesce(v_draft->>'full_description', full_description),
        thumbnail_media_id = case
          when v_media_action = 'replace' then v_staged_media_id
          when v_media_action = 'remove' then null
          else thumbnail_media_id
        end,
        thumbnail_url = case
          when v_media_action = 'replace' then coalesce(v_draft->>'thumbnail_url', '/api/media/' || v_staged_media_id::text)
          when v_media_action = 'remove' then null
          else thumbnail_url
        end,
        thumbnail_alt = coalesce(v_draft->>'thumbnail_alt', thumbnail_alt),
        gallery_images = coalesce(v_draft->'gallery_images', gallery_images),
        category = coalesce(v_draft->>'category', category),
        technologies = coalesce(v_draft->'technologies', technologies),
        project_year = coalesce(v_draft->>'project_year', project_year),
        external_url = case when v_draft ? 'external_url' then nullif(v_draft->>'external_url', '') else external_url end,
        source_code_url = case when v_draft ? 'source_code_url' then nullif(v_draft->>'source_code_url', '') else source_code_url end,
        is_featured = coalesce((v_draft->>'is_featured')::boolean, is_featured),
        accent_tone = coalesce(v_draft->>'accent_tone', accent_tone),
        placeholder_theme = coalesce(v_draft->>'placeholder_theme', placeholder_theme),
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'achievements' then
      select certificate_media_id into v_old_media_id from public.achievements where id = p_entity_id;
      update public.achievements
      set
        title = coalesce(v_draft->>'title', title),
        description = case when v_draft ? 'description' then nullif(v_draft->>'description', '') else description end,
        issuing_organization = coalesce(v_draft->>'issuing_organization', issuing_organization),
        achievement_date = case when v_draft ? 'achievement_date' then nullif(v_draft->>'achievement_date', '') else achievement_date end,
        category = coalesce(v_draft->>'category', category),
        certificate_media_id = case
          when v_media_action = 'replace' then v_staged_media_id
          when v_media_action = 'remove' then null
          else certificate_media_id
        end,
        certificate_url = case
          when v_media_action = 'replace' then coalesce(v_draft->>'certificate_url', '/api/documents/' || v_staged_media_id::text)
          when v_media_action = 'remove' then null
          else certificate_url
        end,
        verification_url = case when v_draft ? 'verification_url' then nullif(v_draft->>'verification_url', '') else verification_url end,
        is_featured = coalesce((v_draft->>'is_featured')::boolean, is_featured),
        accent_tone = coalesce(v_draft->>'accent_tone', accent_tone),
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'toolkit_categories' then
      update public.toolkit_categories
      set
        slug = coalesce(v_draft->>'slug', slug),
        index_label = coalesce(v_draft->>'index_label', index_label),
        title = coalesce(v_draft->>'title', title),
        icon_key = coalesce(v_draft->>'icon_key', icon_key),
        accent_placement = coalesce(v_draft->>'accent_placement', accent_placement),
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_visible = coalesce((v_draft->>'is_visible')::boolean, is_visible),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'toolkit_items' then
      select coalesce((v_draft->>'category_id')::uuid, ti.category_id)
      into v_target_category_id
      from public.toolkit_items ti
      where ti.id = p_entity_id;

      if not found or v_target_category_id is null then
        raise exception 'Target record not found in toolkit_items (%)', p_entity_id;
      end if;

      if not exists (
        select 1
        from public.toolkit_categories tc
        where tc.id = v_target_category_id
          and tc.is_published = true
      ) then
        raise exception 'Parent toolkit category (%) must be published before publishing technology item', v_target_category_id;
      end if;

      update public.toolkit_items
      set
        category_id = v_target_category_id,
        name = coalesce(v_draft->>'name', name),
        icon_url = coalesce(v_draft->>'icon_url', icon_url),
        short_usage_description = case when v_draft ? 'short_usage_description' then nullif(v_draft->>'short_usage_description', '') else short_usage_description end,
        external_url = case when v_draft ? 'external_url' then nullif(v_draft->>'external_url', '') else external_url end,
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_visible = coalesce((v_draft->>'is_visible')::boolean, is_visible),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'current_explorations' then
      select illustration_media_id into v_old_media_id from public.current_explorations where id = p_entity_id;
      update public.current_explorations
      set
        eyebrow = coalesce(v_draft->>'eyebrow', eyebrow),
        title = coalesce(v_draft->>'title', title),
        description = coalesce(v_draft->>'description', description),
        illustration_media_id = case
          when v_media_action = 'replace' then v_staged_media_id
          when v_media_action = 'remove' then null
          else illustration_media_id
        end,
        illustration_url = case
          when v_media_action = 'replace' then coalesce(v_draft->>'illustration_url', '/api/media/' || v_staged_media_id::text)
          when v_media_action = 'remove' then coalesce(v_draft->>'illustration_url', '/assets/study-assistant-sketch.png')
          else coalesce(v_draft->>'illustration_url', illustration_url)
        end,
        illustration_alt = coalesce(v_draft->>'illustration_alt', illustration_alt),
        is_active = coalesce((v_draft->>'is_active')::boolean, is_active),
        display_order = coalesce((v_draft->>'display_order')::integer, display_order),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    else
      raise exception 'Unsupported entity_table: %', p_entity_table;
  end case;

  if not found then
    raise exception 'Target record not found in % (%)', p_entity_table, p_entity_id;
  end if;

  -- Archive superseded media ONLY if no other entity or draft still references it
  if v_old_media_id is not null and (
    (v_media_action = 'replace' and v_old_media_id <> v_staged_media_id)
    or v_media_action = 'remove'
  ) then
    select (
      exists (select 1 from public.projects p where p.thumbnail_media_id = v_old_media_id)
      or exists (select 1 from public.achievements a where a.certificate_media_id = v_old_media_id)
      or exists (select 1 from public.site_settings s where s.resume_media_id = v_old_media_id)
      or exists (select 1 from public.current_explorations ce where ce.illustration_media_id = v_old_media_id)
      or exists (
        select 1 from public.portfolio_sections ps
        where ps.block_type = 'about'
          and ps.published_content->>'resumeMediaId' = v_old_media_id::text
      )
      or exists (
        select 1 from public.content_drafts cd
        where cd.staged_media_id = v_old_media_id
          and not (cd.entity_table = p_entity_table and cd.entity_id = p_entity_id)
      )
    ) into v_is_still_referenced;

    if not v_is_still_referenced then
      update public.media_assets
      set status = 'archived',
          replaced_by = case when v_media_action = 'replace' then v_staged_media_id else null end
      where id = v_old_media_id;
    end if;
  end if;

  insert into public.publication_receipts (
    operation_id,
    entity_table,
    entity_id,
    draft_updated_at,
    published_at
  )
  values (
    p_operation_id,
    p_entity_table,
    p_entity_id,
    v_draft_updated_at,
    v_now
  );

  delete from public.content_drafts
  where entity_table = p_entity_table
    and entity_id = p_entity_id;
end;
$$;

revoke all on function public.publish_entity_draft(text, uuid, timestamptz, uuid) from public, anon;
grant execute on function public.publish_entity_draft(text, uuid, timestamptz, uuid) to authenticated;
