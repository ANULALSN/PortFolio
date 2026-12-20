-- Phase 4A (Revised): Portfolio Database Foundation Schema
-- Version-controlled migration for Supabase PostgreSQL (Free plan).
-- Architecture:
--   - Live/published tables store only published/publicly-safe columns (plus
--     `is_published` so unpublished rows are hidden by RLS).
--   - Pending edits for ANY entity (new or already-published) live in
--     `public.content_drafts`, which is strictly owner-only.
--   - No `draft_*` columns exist on public-readable tables, preventing any
--     column-level data leaks to `anon` or authenticated non-owners.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Shared updated_at trigger function (hardened search_path)
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Explicit Owner Allowlist (never assume every authenticated user is admin)
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create or replace function public.is_portfolio_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.portfolio_owners po
    where po.user_id = auth.uid()
      and pg_catalog.lower(po.email) = pg_catalog.lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_portfolio_owner() from public;
grant execute on function public.is_portfolio_owner() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Media & Documents Registry
--    Lifecycle: uploaded to private `portfolio-staging` as `draft` ->
--    promoted to `portfolio-media` (public images) or `portfolio-documents`
--    (private docs) as `published` -> replaced assets marked `archived`.
-- ---------------------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null check (
    bucket_id in ('portfolio-staging', 'portfolio-media', 'portfolio-documents')
  ),
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  byte_size bigint check (byte_size is null or byte_size >= 0),
  asset_kind text not null check (
    asset_kind in ('image', 'document', 'resume', 'certificate', 'thumbnail', 'illustration')
  ),
  alt_text text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  replaced_by uuid references public.media_assets(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_id, storage_path)
);

create index if not exists idx_media_assets_status
  on public.media_assets (status, asset_kind);

drop trigger if exists trg_media_assets_updated_at on public.media_assets;
create trigger trg_media_assets_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Site Settings (Published Singleton)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  availability_label text not null default 'Available',
  is_available boolean not null default true,
  contact_email text,
  availability_note text,
  github_url text,
  linkedin_url text,
  instagram_url text,
  nav_links jsonb not null default '[]'::jsonb,
  footer_credit_text text not null default '',
  footer_tagline text not null default '',
  footer_back_to_top_label text not null default 'Back to top',
  resume_media_id uuid references public.media_assets(id) on delete set null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Portfolio Sections (Published Section Order, Visibility & Content)
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_sections (
  id uuid primary key default gen_random_uuid(),
  block_type text not null unique check (
    block_type in ('hero', 'about', 'work', 'achievements', 'toolkit', 'contact')
  ),
  published_content jsonb not null default '{}'::jsonb,
  display_order integer not null default 1,
  is_visible boolean not null default true,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portfolio_sections_order
  on public.portfolio_sections (is_published, is_visible, display_order);

drop trigger if exists trg_portfolio_sections_updated_at on public.portfolio_sections;
create trigger trg_portfolio_sections_updated_at
  before update on public.portfolio_sections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. Projects (Chapter 03 — Selected Work)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_description text not null,
  full_description text not null default '',
  thumbnail_media_id uuid references public.media_assets(id) on delete set null,
  thumbnail_url text,
  thumbnail_alt text not null default '',
  gallery_images jsonb not null default '[]'::jsonb,
  category text not null,
  technologies jsonb not null default '[]'::jsonb,
  project_year text not null default '',
  external_url text,
  source_code_url text,
  is_featured boolean not null default false,
  accent_tone text not null default 'none' check (accent_tone in ('vermilion', 'leaf', 'none')),
  placeholder_theme text not null default 'dark' check (placeholder_theme in ('dark', 'paper')),
  display_order integer not null default 1,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_published_order
  on public.projects (is_published, display_order);

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Achievements (Chapter 04 — Recognition)
-- ---------------------------------------------------------------------------
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  issuing_organization text not null,
  achievement_date text,
  category text not null,
  certificate_media_id uuid references public.media_assets(id) on delete set null,
  certificate_url text,
  verification_url text,
  is_featured boolean not null default false,
  accent_tone text not null default 'none' check (accent_tone in ('scribble', 'coral', 'none')),
  display_order integer not null default 1,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_achievements_published_order
  on public.achievements (is_published, display_order);

drop trigger if exists trg_achievements_updated_at on public.achievements;
create trigger trg_achievements_updated_at
  before update on public.achievements
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Toolkit Categories & Technologies (Chapter 05 — Toolkit)
-- ---------------------------------------------------------------------------
create table if not exists public.toolkit_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  index_label text not null,
  title text not null,
  icon_key text not null check (icon_key in ('development', 'data', 'ai', 'creative')),
  accent_placement text not null check (
    accent_placement in ('top-left', 'top-right', 'bottom-left', 'bottom-right')
  ),
  display_order integer not null default 1,
  is_visible boolean not null default true,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_toolkit_categories_published_order
  on public.toolkit_categories (is_published, is_visible, display_order);

drop trigger if exists trg_toolkit_categories_updated_at on public.toolkit_categories;
create trigger trg_toolkit_categories_updated_at
  before update on public.toolkit_categories
  for each row execute function public.set_updated_at();

create table if not exists public.toolkit_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.toolkit_categories(id) on delete cascade,
  name text not null,
  icon_url text not null,
  short_usage_description text,
  external_url text,
  display_order integer not null default 1,
  is_visible boolean not null default true,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_toolkit_items_category_order
  on public.toolkit_items (category_id, is_published, is_visible, display_order);

drop trigger if exists trg_toolkit_items_updated_at on public.toolkit_items;
create trigger trg_toolkit_items_updated_at
  before update on public.toolkit_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 9. Current Exploration ("In Practice" Spotlight in Chapter 05)
-- ---------------------------------------------------------------------------
create table if not exists public.current_explorations (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null default 'IN PRACTICE',
  title text not null,
  description text not null,
  illustration_media_id uuid references public.media_assets(id) on delete set null,
  illustration_url text not null,
  illustration_alt text not null default '',
  is_active boolean not null default true,
  display_order integer not null default 1,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_current_explorations_published_active
  on public.current_explorations (is_published, is_active, display_order);

drop trigger if exists trg_current_explorations_updated_at on public.current_explorations;
create trigger trg_current_explorations_updated_at
  before update on public.current_explorations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 10. Unified Owner-Only Drafts Table
--     Stores private edits for any entity without altering live published rows.
-- ---------------------------------------------------------------------------
create table if not exists public.content_drafts (
  id uuid primary key default gen_random_uuid(),
  entity_table text not null check (
    entity_table in (
      'site_settings',
      'portfolio_sections',
      'projects',
      'achievements',
      'toolkit_categories',
      'toolkit_items',
      'current_explorations'
    )
  ),
  entity_id uuid not null,
  draft_payload jsonb not null default '{}'::jsonb,
  staged_media_id uuid references public.media_assets(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entity_table, entity_id)
);

create index if not exists idx_content_drafts_lookup
  on public.content_drafts (entity_table, entity_id);

drop trigger if exists trg_content_drafts_updated_at on public.content_drafts;
create trigger trg_content_drafts_updated_at
  before update on public.content_drafts
  for each row execute function public.set_updated_at();
