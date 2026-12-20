-- Phase 4A (Revised): Row Level Security, Safe Views, RPCs & Storage Policies
-- Enforces:
--   1. RLS enabled on all 10 application tables.
--   2. `content_drafts` and `portfolio_owners` are strictly inaccessible to `anon` and
--      authenticated non-owners.
--   3. Published tables contain zero draft columns, so `anon` and non-owner
--      `authenticated` users can only read published public content.
--   4. `toolkit_items` cannot become publicly visible if their parent
--      `toolkit_categories` row is unpublished or hidden (`is_visible = false`).
--   5. Public views use `security_invoker = true` so RLS is never bypassed.
--   6. Storage separates private `portfolio-staging` (all drafts), public
--      `portfolio-media` (published raster images only, no SVGs), and private
--      `portfolio-documents` (published resumes/certificates via authorized delivery).

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on all application tables
-- ---------------------------------------------------------------------------
alter table public.portfolio_owners enable row level security;
alter table public.media_assets enable row level security;
alter table public.site_settings enable row level security;
alter table public.portfolio_sections enable row level security;
alter table public.projects enable row level security;
alter table public.achievements enable row level security;
alter table public.toolkit_categories enable row level security;
alter table public.toolkit_items enable row level security;
alter table public.current_explorations enable row level security;
alter table public.content_drafts enable row level security;

-- ---------------------------------------------------------------------------
-- 2. Explicit Role Privileges (Principle of Least Privilege)
-- ---------------------------------------------------------------------------
revoke all on public.portfolio_owners from anon, authenticated;
grant select on public.portfolio_owners to authenticated;

revoke all on public.content_drafts from anon, authenticated;
grant select, insert, update, delete on public.content_drafts to authenticated;

-- Public-facing tables: anon gets SELECT only; authenticated gets CRUD gated by RLS
revoke all on public.site_settings from anon;
grant select on public.site_settings to anon;

revoke all on public.portfolio_sections from anon;
grant select on public.portfolio_sections to anon;

revoke all on public.projects from anon;
grant select on public.projects to anon;

revoke all on public.achievements from anon;
grant select on public.achievements to anon;

revoke all on public.toolkit_categories from anon;
grant select on public.toolkit_categories to anon;

revoke all on public.toolkit_items from anon;
grant select on public.toolkit_items to anon;

revoke all on public.current_explorations from anon;
grant select on public.current_explorations to anon;

revoke all on public.media_assets from anon;
grant select on public.media_assets to anon;

-- ---------------------------------------------------------------------------
-- 3. portfolio_owners policies (no client writes allowed)
-- ---------------------------------------------------------------------------
drop policy if exists "portfolio_owners_self_select" on public.portfolio_owners;
create policy "portfolio_owners_self_select"
  on public.portfolio_owners
  for select
  to authenticated
  using (auth.uid() = user_id and public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 4. content_drafts policies (strictly owner-only)
-- ---------------------------------------------------------------------------
drop policy if exists "content_drafts_owner_all" on public.content_drafts;
create policy "content_drafts_owner_all"
  on public.content_drafts
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 5. media_assets policies
-- ---------------------------------------------------------------------------
drop policy if exists "media_assets_public_read_published" on public.media_assets;
create policy "media_assets_public_read_published"
  on public.media_assets
  for select
  to anon, authenticated
  using (status = 'published' or public.is_portfolio_owner());

drop policy if exists "media_assets_owner_insert" on public.media_assets;
create policy "media_assets_owner_insert"
  on public.media_assets
  for insert
  to authenticated
  with check (public.is_portfolio_owner());

drop policy if exists "media_assets_owner_update" on public.media_assets;
create policy "media_assets_owner_update"
  on public.media_assets
  for update
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

drop policy if exists "media_assets_owner_delete" on public.media_assets;
create policy "media_assets_owner_delete"
  on public.media_assets
  for delete
  to authenticated
  using (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 6. site_settings policies
-- ---------------------------------------------------------------------------
drop policy if exists "site_settings_public_read_published" on public.site_settings;
create policy "site_settings_public_read_published"
  on public.site_settings
  for select
  to anon, authenticated
  using (is_published = true or public.is_portfolio_owner());

drop policy if exists "site_settings_owner_write" on public.site_settings;
create policy "site_settings_owner_write"
  on public.site_settings
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 7. portfolio_sections policies
-- ---------------------------------------------------------------------------
drop policy if exists "portfolio_sections_public_read_published" on public.portfolio_sections;
create policy "portfolio_sections_public_read_published"
  on public.portfolio_sections
  for select
  to anon, authenticated
  using ((is_published = true and is_visible = true) or public.is_portfolio_owner());

drop policy if exists "portfolio_sections_owner_write" on public.portfolio_sections;
create policy "portfolio_sections_owner_write"
  on public.portfolio_sections
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 8. projects policies
-- ---------------------------------------------------------------------------
drop policy if exists "projects_public_read_published" on public.projects;
create policy "projects_public_read_published"
  on public.projects
  for select
  to anon, authenticated
  using (is_published = true or public.is_portfolio_owner());

drop policy if exists "projects_owner_write" on public.projects;
create policy "projects_owner_write"
  on public.projects
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 9. achievements policies
-- ---------------------------------------------------------------------------
drop policy if exists "achievements_public_read_published" on public.achievements;
create policy "achievements_public_read_published"
  on public.achievements
  for select
  to anon, authenticated
  using (is_published = true or public.is_portfolio_owner());

drop policy if exists "achievements_owner_write" on public.achievements;
create policy "achievements_owner_write"
  on public.achievements
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 10. toolkit_categories policies
-- ---------------------------------------------------------------------------
drop policy if exists "toolkit_categories_public_read_published" on public.toolkit_categories;
create policy "toolkit_categories_public_read_published"
  on public.toolkit_categories
  for select
  to anon, authenticated
  using ((is_published = true and is_visible = true) or public.is_portfolio_owner());

drop policy if exists "toolkit_categories_owner_write" on public.toolkit_categories;
create policy "toolkit_categories_owner_write"
  on public.toolkit_categories
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 11. toolkit_items policies
--     Enforces parent category visibility & published status.
-- ---------------------------------------------------------------------------
drop policy if exists "toolkit_items_public_read_published" on public.toolkit_items;
create policy "toolkit_items_public_read_published"
  on public.toolkit_items
  for select
  to anon, authenticated
  using (
    public.is_portfolio_owner()
    or (
      is_published = true
      and is_visible = true
      and exists (
        select 1
        from public.toolkit_categories tc
        where tc.id = toolkit_items.category_id
          and tc.is_published = true
          and tc.is_visible = true
      )
    )
  );

drop policy if exists "toolkit_items_owner_write" on public.toolkit_items;
create policy "toolkit_items_owner_write"
  on public.toolkit_items
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 12. current_explorations policies
-- ---------------------------------------------------------------------------
drop policy if exists "current_explorations_public_read_published" on public.current_explorations;
create policy "current_explorations_public_read_published"
  on public.current_explorations
  for select
  to anon, authenticated
  using ((is_published = true and is_active = true) or public.is_portfolio_owner());

drop policy if exists "current_explorations_owner_write" on public.current_explorations;
create policy "current_explorations_owner_write"
  on public.current_explorations
  for all
  to authenticated
  using (public.is_portfolio_owner())
  with check (public.is_portfolio_owner());

-- ---------------------------------------------------------------------------
-- 13. Safe Published Views (security_invoker = true so RLS is never bypassed)
-- ---------------------------------------------------------------------------
create or replace view public.published_portfolio_sections
with (security_invoker = true) as
select
  id,
  block_type,
  published_content,
  display_order,
  published_at,
  updated_at
from public.portfolio_sections
where is_published = true and is_visible = true
order by display_order asc;

create or replace view public.published_toolkit_items
with (security_invoker = true) as
select
  ti.id,
  ti.category_id,
  ti.name,
  ti.icon_url,
  ti.short_usage_description,
  ti.external_url,
  ti.display_order,
  ti.published_at
from public.toolkit_items ti
join public.toolkit_categories tc on tc.id = ti.category_id
where ti.is_published = true
  and ti.is_visible = true
  and tc.is_published = true
  and tc.is_visible = true
order by ti.display_order asc;

grant select on public.published_portfolio_sections to anon, authenticated;
grant select on public.published_toolkit_items to anon, authenticated;

create or replace view public.published_documents
with (security_invoker = true) as
select
  id,
  bucket_id,
  storage_path,
  file_name,
  mime_type,
  byte_size,
  asset_kind,
  alt_text,
  published_at
from public.media_assets
where bucket_id = 'portfolio-documents'
  and status = 'published';

grant select on public.published_documents to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 14. Controlled Publish & Discard RPCs (Owner-Only, Hardened search_path)
--     Note: Physical file promotion between `portfolio-staging` and
--     `portfolio-media` / `portfolio-documents` MUST be performed via the
--     Supabase Storage API before calling `publish_entity_draft`.
-- ---------------------------------------------------------------------------
create or replace function public.publish_entity_draft(
  p_entity_table text,
  p_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draft jsonb;
  v_staged_media_id uuid;
  v_staged_bucket text;
  v_old_media_id uuid;
  v_now timestamptz := pg_catalog.now();
begin
  if not public.is_portfolio_owner() then
    raise exception 'Forbidden: owner privileges required';
  end if;

  if p_entity_table is null or p_entity_id is null then
    raise exception 'entity_table and entity_id are required';
  end if;

  select cd.draft_payload, cd.staged_media_id
  into v_draft, v_staged_media_id
  from public.content_drafts cd
  where cd.entity_table = p_entity_table
    and cd.entity_id = p_entity_id;

  if not found then
    raise exception 'Draft not found for % (%)', p_entity_table, p_entity_id;
  end if;

  if v_draft is null or pg_catalog.jsonb_typeof(v_draft) <> 'object' then
    raise exception 'Invalid draft_payload: expected JSON object';
  end if;

  if v_staged_media_id is not null then
    select ma.bucket_id
    into v_staged_bucket
    from public.media_assets ma
    where ma.id = v_staged_media_id;

    if not found then
      raise exception 'Referenced media asset % not found', v_staged_media_id;
    end if;

    if v_staged_bucket = 'portfolio-staging' then
      raise exception 'Media asset % must be promoted to portfolio-media or portfolio-documents via Storage API before publishing', v_staged_media_id;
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
        contact_email = coalesce(v_draft->>'contact_email', contact_email),
        availability_note = coalesce(v_draft->>'availability_note', availability_note),
        github_url = v_draft->>'github_url',
        linkedin_url = v_draft->>'linkedin_url',
        instagram_url = v_draft->>'instagram_url',
        nav_links = coalesce(v_draft->'nav_links', nav_links),
        footer_credit_text = coalesce(v_draft->>'footer_credit_text', footer_credit_text),
        footer_tagline = coalesce(v_draft->>'footer_tagline', footer_tagline),
        footer_back_to_top_label = coalesce(v_draft->>'footer_back_to_top_label', footer_back_to_top_label),
        resume_media_id = coalesce(v_staged_media_id, resume_media_id),
        is_published = true,
        published_at = v_now
      where id = p_entity_id;

    when 'portfolio_sections' then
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
        thumbnail_media_id = coalesce(v_staged_media_id, thumbnail_media_id),
        thumbnail_url = coalesce(v_draft->>'thumbnail_url', thumbnail_url),
        thumbnail_alt = coalesce(v_draft->>'thumbnail_alt', thumbnail_alt),
        gallery_images = coalesce(v_draft->'gallery_images', gallery_images),
        category = coalesce(v_draft->>'category', category),
        technologies = coalesce(v_draft->'technologies', technologies),
        project_year = coalesce(v_draft->>'project_year', project_year),
        external_url = v_draft->>'external_url',
        source_code_url = v_draft->>'source_code_url',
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
        description = v_draft->>'description',
        issuing_organization = coalesce(v_draft->>'issuing_organization', issuing_organization),
        achievement_date = v_draft->>'achievement_date',
        category = coalesce(v_draft->>'category', category),
        certificate_media_id = coalesce(v_staged_media_id, certificate_media_id),
        certificate_url = v_draft->>'certificate_url',
        verification_url = v_draft->>'verification_url',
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
      update public.toolkit_items
      set
        category_id = coalesce((v_draft->>'category_id')::uuid, category_id),
        name = coalesce(v_draft->>'name', name),
        icon_url = coalesce(v_draft->>'icon_url', icon_url),
        short_usage_description = v_draft->>'short_usage_description',
        external_url = v_draft->>'external_url',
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
        illustration_media_id = coalesce(v_staged_media_id, illustration_media_id),
        illustration_url = coalesce(v_draft->>'illustration_url', illustration_url),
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

  if v_staged_media_id is not null and v_old_media_id is not null and v_old_media_id <> v_staged_media_id then
    update public.media_assets
    set status = 'archived',
        replaced_by = v_staged_media_id
    where id = v_old_media_id;
  end if;

  delete from public.content_drafts
  where entity_table = p_entity_table
    and entity_id = p_entity_id;
end;
$$;

create or replace function public.discard_entity_draft(
  p_entity_table text,
  p_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_portfolio_owner() then
    raise exception 'Forbidden: owner privileges required';
  end if;

  delete from public.content_drafts
  where entity_table = p_entity_table
    and entity_id = p_entity_id;
end;
$$;

revoke all on function public.publish_entity_draft(text, uuid) from public, anon;
grant execute on function public.publish_entity_draft(text, uuid) to authenticated;

revoke all on function public.discard_entity_draft(text, uuid) from public, anon;
grant execute on function public.discard_entity_draft(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 15. Supabase Storage Buckets & Object Policies
--     - `portfolio-staging`: PRIVATE bucket for all draft uploads (never public)
--     - `portfolio-media`: PUBLIC bucket for published raster images only (no SVGs)
--     - `portfolio-documents`: PRIVATE bucket for resumes & certificates
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'portfolio-staging',
    'portfolio-staging',
    false,
    10485760,
    array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
  ),
  (
    'portfolio-media',
    'portfolio-media',
    true,
    5242880,
    array['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'portfolio-documents',
    'portfolio-documents',
    false,
    10485760,
    array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Staging bucket: strictly owner-only
drop policy if exists "storage_staging_owner_all" on storage.objects;
create policy "storage_staging_owner_all"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'portfolio-staging' and public.is_portfolio_owner())
  with check (bucket_id = 'portfolio-staging' and public.is_portfolio_owner());

-- Published media & documents: read allowed for owner or published media_assets;
-- writes/updates/deletes strictly owner-only.
drop policy if exists "storage_published_read" on storage.objects;
create policy "storage_published_read"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and (
      public.is_portfolio_owner()
      or exists (
        select 1
        from public.media_assets ma
        where ma.bucket_id = storage.objects.bucket_id
          and ma.storage_path = storage.objects.name
          and ma.status = 'published'
      )
    )
  );

drop policy if exists "storage_published_owner_insert" on storage.objects;
create policy "storage_published_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and public.is_portfolio_owner()
  );

drop policy if exists "storage_published_owner_update" on storage.objects;
create policy "storage_published_owner_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and public.is_portfolio_owner()
  )
  with check (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and public.is_portfolio_owner()
  );

drop policy if exists "storage_published_owner_delete" on storage.objects;
create policy "storage_published_owner_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and public.is_portfolio_owner()
  );
