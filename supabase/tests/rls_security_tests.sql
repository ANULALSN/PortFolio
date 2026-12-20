-- Phase 4A: Non-destructive SQL Security & RLS Verification Suite
-- Run inside a transaction (BEGIN ... ROLLBACK) via Supabase SQL Editor or psql
-- after applying migrations. Leaves zero persistent test rows.

begin;

-- ---------------------------------------------------------------------------
-- Setup test fixtures as superuser/postgres
-- ---------------------------------------------------------------------------
do $$
declare
  v_owner_id uuid := '11111111-1111-1111-1111-111111111111';
  v_non_owner_id uuid := '22222222-2222-2222-2222-222222222222';
  v_pub_proj_id uuid := '33333333-3333-3333-3333-333333333331';
  v_draft_proj_id uuid := '33333333-3333-3333-3333-333333333332';
  v_hidden_cat_id uuid := '44444444-4444-4444-4444-444444444441';
  v_unpub_cat_id uuid := '44444444-4444-4444-4444-444444444442';
  v_pub_cat_id uuid := '44444444-4444-4444-4444-444444444443';
  v_staging_media_id uuid := '55555555-5555-5555-5555-555555555551';
  v_private_doc_id uuid := '55555555-5555-5555-5555-555555555552';
begin
  insert into auth.users (id, email)
  values
    (v_owner_id, 'owner@example.com'),
    (v_non_owner_id, 'visitor@example.com')
  on conflict (id) do nothing;

  insert into public.portfolio_owners (user_id, email)
  values (v_owner_id, 'owner@example.com')
  on conflict (user_id) do nothing;

  -- Published project + unpublished project
  insert into public.projects (id, slug, title, short_description, category, is_published)
  values
    (v_pub_proj_id, 'test-published-proj', 'Live Title', 'Live summary', 'WEB', true),
    (v_draft_proj_id, 'test-draft-proj', 'Secret Draft Title', 'Draft summary', 'AI/ML', false);

  -- Private draft edit on the ALREADY PUBLISHED project
  insert into public.content_drafts (entity_table, entity_id, draft_payload)
  values (
    'projects',
    v_pub_proj_id,
    '{"title": "Private Edited Title", "short_description": "Updated draft summary"}'::jsonb
  );

  -- Toolkit categories: hidden, unpublished, and published
  insert into public.toolkit_categories (id, slug, index_label, title, icon_key, accent_placement, is_visible, is_published)
  values
    (v_hidden_cat_id, 'test-hidden-cat', '91', 'Hidden Cat', 'development', 'top-left', false, true),
    (v_unpub_cat_id, 'test-unpub-cat', '92', 'Unpublished Cat', 'data', 'top-right', true, false),
    (v_pub_cat_id, 'test-pub-cat', '93', 'Public Cat', 'ai', 'bottom-left', true, true);

  -- Toolkit items under each category (all marked published+visible, but parent varies)
  insert into public.toolkit_items (category_id, name, icon_url, is_visible, is_published)
  values
    (v_hidden_cat_id, 'Leak Under Hidden Cat', '/assets/icons/react.svg', true, true),
    (v_unpub_cat_id, 'Leak Under Unpub Cat', '/assets/icons/python.svg', true, true),
    (v_pub_cat_id, 'Visible Public Tool', '/assets/icons/ollama.svg', true, true);

  -- Media assets & storage objects (staged + unpublished document)
  insert into public.media_assets (id, bucket_id, storage_path, file_name, mime_type, asset_kind, status)
  values
    (v_staging_media_id, 'portfolio-staging', 'projects/draft-thumb.png', 'draft-thumb.png', 'image/png', 'thumbnail', 'draft'),
    (v_private_doc_id, 'portfolio-documents', 'resumes/draft-resume.pdf', 'draft-resume.pdf', 'application/pdf', 'resume', 'draft');

  insert into storage.objects (bucket_id, name)
  values
    ('portfolio-staging', 'projects/draft-thumb.png'),
    ('portfolio-documents', 'resumes/draft-resume.pdf')
  on conflict do nothing;
end $$;

-- ---------------------------------------------------------------------------
-- TEST 1: Anonymous visitor (`anon`)
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{}', true);

do $$
declare
  v_count integer;
  v_title text;
begin
  assert not public.is_portfolio_owner(), 'anon must not be portfolio owner';

  -- Can read published project with its LIVE title (not draft edit)
  select title into v_title from public.projects where slug = 'test-published-proj';
  assert v_title = 'Live Title', 'anon should see live published title';

  -- Cannot see unpublished project
  select count(*) into v_count from public.projects where slug = 'test-draft-proj';
  assert v_count = 0, 'anon must not see unpublished projects';

  -- Cannot see toolkit items under hidden or unpublished parent categories
  select count(*) into v_count
  from public.toolkit_items
  where name in ('Leak Under Hidden Cat', 'Leak Under Unpub Cat');
  assert v_count = 0, 'anon must not see toolkit items under hidden/unpublished categories';

  select count(*) into v_count
  from public.published_toolkit_items
  where name in ('Leak Under Hidden Cat', 'Leak Under Unpub Cat');
  assert v_count = 0, 'published_toolkit_items view must not leak items under hidden/unpublished categories';

  -- Cannot see staged media or unpublished documents in storage.objects
  select count(*) into v_count
  from storage.objects
  where name in ('projects/draft-thumb.png', 'resumes/draft-resume.pdf');
  assert v_count = 0, 'anon must not see staged or unpublished storage objects';

  -- Cannot query content_drafts
  begin
    perform count(*) from public.content_drafts;
    raise exception 'anon should not have privilege to query content_drafts';
  exception
    when insufficient_privilege then null;
  end;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- TEST 2: Authenticated non-owner (`authenticated`)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","email":"visitor@example.com","role":"authenticated"}',
  true
);

do $$
declare
  v_count integer;
begin
  assert not public.is_portfolio_owner(), 'authenticated non-owner must not be portfolio owner';

  select count(*) into v_count from public.content_drafts;
  assert v_count = 0, 'non-owner must not read content_drafts';

  select count(*) into v_count from public.portfolio_owners;
  assert v_count = 0, 'non-owner must not read portfolio_owners';

  select count(*) into v_count from public.projects where slug = 'test-draft-proj';
  assert v_count = 0, 'non-owner must not read unpublished projects';

  select count(*) into v_count
  from public.toolkit_items
  where name in ('Leak Under Hidden Cat', 'Leak Under Unpub Cat');
  assert v_count = 0, 'non-owner must not see toolkit items under hidden/unpublished categories';

  select count(*) into v_count
  from storage.objects
  where name in ('projects/draft-thumb.png', 'resumes/draft-resume.pdf');
  assert v_count = 0, 'non-owner must not see staged or unpublished storage objects';

  begin
    perform public.publish_entity_draft('projects', '33333333-3333-3333-3333-333333333331');
    raise exception 'non-owner must not be able to call publish_entity_draft';
  exception
    when raise_exception then null;
  end;

  begin
    perform public.discard_entity_draft('projects', '33333333-3333-3333-3333-333333333331');
    raise exception 'non-owner must not be able to call discard_entity_draft';
  exception
    when raise_exception then null;
  end;
end $$;

reset role;

-- ---------------------------------------------------------------------------
-- TEST 3: Authorized owner (`authenticated` + registered in portfolio_owners)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"owner@example.com","role":"authenticated"}',
  true
);

do $$
declare
  v_count integer;
  v_title text;
begin
  assert public.is_portfolio_owner(), 'registered owner must pass is_portfolio_owner()';

  select count(*) into v_count from public.content_drafts;
  assert v_count = 1, 'owner can read content_drafts';

  -- Publish the draft edit on the live project
  perform public.publish_entity_draft('projects', '33333333-3333-3333-3333-333333333331');

  select title into v_title from public.projects where id = '33333333-3333-3333-3333-333333333331';
  assert v_title = 'Private Edited Title', 'publish_entity_draft should update live project title';

  select count(*) into v_count
  from public.content_drafts
  where entity_table = 'projects'
    and entity_id = '33333333-3333-3333-3333-333333333331';
  assert v_count = 0, 'publish_entity_draft should clear consumed draft';

  -- Create a follow-up draft and discard it without affecting live title
  insert into public.content_drafts (entity_table, entity_id, draft_payload)
  values (
    'projects',
    '33333333-3333-3333-3333-333333333331',
    '{"title": "Discarded Title"}'::jsonb
  );

  perform public.discard_entity_draft('projects', '33333333-3333-3333-3333-333333333331');

  select title into v_title from public.projects where id = '33333333-3333-3333-3333-333333333331';
  assert v_title = 'Private Edited Title', 'discard_entity_draft must preserve live published title';
end $$;

reset role;

-- Verify anon now sees the newly published title
set local role anon;
select set_config('request.jwt.claims', '{}', true);

do $$
declare
  v_title text;
begin
  select title into v_title from public.projects where id = '33333333-3333-3333-3333-333333333331';
  assert v_title = 'Private Edited Title', 'anon should see newly published title after publish';
end $$;

rollback;
