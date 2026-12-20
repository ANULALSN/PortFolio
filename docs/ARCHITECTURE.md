# Application Architecture

## 1. Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS + centralized CSS custom properties (`app/globals.css`)
- **Typography:** `next/font/google` (`Instrument_Serif`, `Inter`, `DM_Mono`, `Caveat`)
- **Backend & Persistence:** Supabase (PostgreSQL, Auth, Storage)
- **Deployment:** Vercel (SSR / ISR with on-demand revalidation on publish)

---

## 2. Routing & Access Control

### Public Portfolio Routes
- `/` — Main portfolio page rendering published sections in their configured `display_order`
- `/preview` — Protected/authenticated draft preview route (renders `draft_payload` when signed in as owner)
- `/projects/[slug]` — Optional project case study detail page (if enabled per project)

### Owner-Only Admin Dashboard (`/admin`)
- `/admin/login` — Supabase Auth email/password sign-in
- `/admin` — Overview (draft vs. published status, quick stats, preview & publish controls)
- `/admin/sections` — Reorderable section blocks (`hero`, `about`, `work`, `achievements`, `toolkit`, `contact`) with toggle visibility and inline block editors
- `/admin/projects` — CRUD for Selected Work projects, tags, and Supabase Storage thumbnail uploads
- `/admin/achievements` — CRUD for featured award + achievement cards + certificate PDF/image uploads
- `/admin/toolkit` — CRUD for toolkit categories, tools, and "In Practice" spotlight
- `/admin/media` — Resume PDF upload & asset/document manager (Supabase Storage)

**Security:**
- Middleware (`middleware.ts`, planned in Phase 5) guards `/admin/*` (except `/admin/login`) and `/preview` using `@supabase/ssr` session verification.
- Owner-only authorization is enforced via Supabase **Row Level Security (RLS)** using `public.portfolio_owners` and `public.is_portfolio_owner()` (`SECURITY DEFINER`, `SET search_path = ''`, checking both `auth.uid()` and JWT `email`). Authenticated non-owners are never treated as administrators.
- Published tables contain **zero draft columns**: all pending edits for new or already-published entities live in `public.content_drafts`, which is strictly owner-only.
- Public `SELECT` on `site_settings`, `portfolio_sections`, `projects`, `achievements`, `toolkit_categories`, `current_explorations`, and `media_assets` is restricted to published/visible rows. `toolkit_items` additionally requires its parent `toolkit_categories` row to be both `is_published = true` and `is_visible = true`.
- Public views (`published_portfolio_sections`, `published_toolkit_items`) use `WITH (security_invoker = true)` so RLS is never bypassed.
- Verification tests live in `supabase/tests/rls_security_tests.sql`.

---

## 3. Data Model (Supabase PostgreSQL)

Version-controlled migrations live in `supabase/migrations/`:
- `202612200001_portfolio_schema.sql`
- `202612200002_rls_and_storage.sql`

### `portfolio_owners`
- `user_id` (uuid, PK, FK -> `auth.users(id)`)
- `email` (text, unique)
- `created_at` (timestamptz)

### `content_drafts` (Owner-Only Unified Drafts)
Stores pending edits for any entity (`site_settings`, `portfolio_sections`, `projects`, `achievements`, `toolkit_categories`, `toolkit_items`, `current_explorations`) without altering live published rows:
- `id` (uuid, PK), `entity_table` (text), `entity_id` (uuid), unique `(entity_table, entity_id)`
- `draft_payload` (jsonb), `staged_media_id` (uuid, FK -> `media_assets(id)`)
- `updated_by` (uuid, FK -> `auth.users(id)`), `created_at`, `updated_at`
- Controlled RPCs: `public.publish_entity_draft(entity_table, entity_id)` and `public.discard_entity_draft(entity_table, entity_id)` (both `SECURITY DEFINER`, `SET search_path = ''`, owner-gated, `EXECUTE` granted to `authenticated` only).

### `media_assets`
- `id` (uuid, PK)
- `bucket_id` (`'portfolio-staging' | 'portfolio-media' | 'portfolio-documents'`)
- `storage_path` (text, unique with `bucket_id`)
- `file_name`, `mime_type`, `byte_size`
- `asset_kind` (`'image' | 'document' | 'resume' | 'certificate' | 'thumbnail' | 'illustration'`)
- `alt_text` (text, nullable)
- `status` (`'draft' | 'published' | 'archived'`), `replaced_by` (uuid, self-FK)
- `uploaded_by` (uuid, FK -> `auth.users(id)`), `published_at`, `created_at`, `updated_at`

### `site_settings`
- `id` (uuid, PK), `singleton_key` (`'default'`)
- `availability_label`, `is_available`, `contact_email`, `availability_note`, `github_url`, `linkedin_url`, `instagram_url`, `nav_links` (jsonb), `footer_credit_text`, `footer_tagline`, `footer_back_to_top_label`, `resume_media_id`
- `is_published` (boolean), `published_at`, `created_at`, `updated_at`

### `portfolio_sections`
- `id` (uuid, PK), `block_type` (`'hero' | 'about' | 'work' | 'achievements' | 'toolkit' | 'contact'`)
- `published_content` (jsonb), `display_order` (integer), `is_visible` (boolean), `is_published` (boolean), `published_at`, `created_at`, `updated_at`

### `projects`
- `id` (uuid, PK), `slug` (text, unique), `title`, `short_description`, `full_description`
- `thumbnail_media_id`, `thumbnail_url`, `thumbnail_alt`, `gallery_images` (jsonb), `category`, `technologies` (jsonb), `project_year`, `external_url`, `source_code_url`, `is_featured`, `accent_tone`, `placeholder_theme`, `display_order`, `is_published`, `published_at`, `created_at`, `updated_at`

### `achievements`
- `id` (uuid, PK), `title`, `description`, `issuing_organization`, `achievement_date`, `category`
- `certificate_media_id`, `certificate_url`, `verification_url`, `is_featured`, `accent_tone`, `display_order`, `is_published`, `published_at`, `created_at`, `updated_at`

### `toolkit_categories` & `toolkit_items`
- `toolkit_categories`: `id`, `slug` (unique), `index_label`, `title`, `icon_key`, `accent_placement`, `display_order`, `is_visible`, `is_published`, `published_at`, `created_at`, `updated_at`
- `toolkit_items`: `id`, `category_id` (FK -> `toolkit_categories(id)`), `name`, `icon_url`, `short_usage_description`, `external_url`, `display_order`, `is_visible`, `is_published`, `published_at`, `created_at`, `updated_at`

### `current_explorations`
- `id` (uuid, PK), `eyebrow`, `title`, `description`, `illustration_media_id`, `illustration_url`, `illustration_alt`, `is_active`, `display_order`, `is_published`, `published_at`, `created_at`, `updated_at`

---

## 4. Supabase Storage Buckets & File Lifecycle

- `portfolio-staging` (`public = false`, 10 MB limit, PNG/JPEG/WEBP/PDF): private staging bucket for all draft uploads. Strictly owner-only via RLS.
- `portfolio-media` (`public = true`, 5 MB limit, PNG/JPEG/WEBP only — SVGs disallowed): published raster images/thumbnails promoted on publish.
- `portfolio-documents` (`public = false`, 10 MB limit, PDF/PNG/JPEG/WEBP): private bucket for published résumés and certificates.
- **Storage API Publication Workflow (Never modify `storage.objects` directly):**
  1. **Stage:** Owner uploads draft media via `supabase.storage.from('portfolio-staging').upload(stagingPath, file)` and inserts a `media_assets` row (`bucket_id = 'portfolio-staging'`, `status = 'draft'`).
  2. **Promote on Publish:** Before calling `publish_entity_draft`, the authenticated owner's server action downloads the staged object via `supabase.storage.from('portfolio-staging').download(stagingPath)`, uploads it to `portfolio-media` or `portfolio-documents` via `supabase.storage.from(targetBucket).upload(publishedPath, bytes)`, and updates the `media_assets` row (`bucket_id = targetBucket`, `storage_path = publishedPath`). `publish_entity_draft` explicitly rejects any media still in `portfolio-staging`.
  3. **Database Commit & Archive:** `publish_entity_draft` sets `status = 'published'` on the promoted `media_assets` row, updates the target entity, marks any superseded `media_assets` row `status = 'archived'` (`replaced_by`), and deletes the `content_drafts` row.
  4. **Cleanup & Failure Recovery:** After DB publish succeeds, remove the staging file via `supabase.storage.from('portfolio-staging').remove([stagingPath])`. If DB publish fails after uploading to `targetBucket`, remove the newly uploaded `publishedPath` via the Storage API so no orphan live file remains while the staging file stays intact for retry. Archived/orphaned `media_assets` are cleaned up via Storage API `remove()` before deleting their metadata rows.
- **Controlled Server-Side Document Delivery:** Anonymous visitors never receive direct public URLs to `portfolio-documents`. In Phase 4B/5, a server-side Route Handler (`/api/documents/[id]`) queries `public.published_documents` (and verifies active reference from a published `site_settings.resume_media_id` or `achievements.certificate_media_id`) before generating a short-lived signed URL via server-only credentials.

---

## 5. Supabase Client Integration (`lib/supabase/`)

- `lib/supabase/env.ts` — Validates `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (no `service_role` key used or exposed).
- `lib/supabase/client.ts` — `createBrowserSupabaseClient()` via `@supabase/ssr`.
- `lib/supabase/server.ts` — `createServerSupabaseClient()` (cookie-aware via `next/headers`) and `createPublicSupabaseClient()` (stateless anonymous reads).

---

## 6. Owner Initialization & Draft/Publish Workflow

### Secure Owner Initialization
1. In **Supabase Dashboard → Authentication → Providers → Email**, disable **Allow new users to sign up** so public self-registration is blocked.
2. In **Authentication → Users**, manually invite/create the single owner account (`email` + strong password) and copy its `User UID`.
3. In **SQL Editor** (trusted `postgres` role), insert the owner into `public.portfolio_owners`:
   ```sql
   insert into public.portfolio_owners (user_id, email)
   values ('<owner-auth-user-uuid>', '<owner-email>');
   ```
4. Client code cannot insert or update `portfolio_owners` (no write RLS policies exist).

### Draft, Preview & Publish Workflow
1. Owner edits existing or new records in `/admin`, saving to `content_drafts` and uploading files to `portfolio-staging` without altering live published rows.
2. Owner opens `/preview` to inspect draft overlays merged with published records.
3. Clicking **Publish** invokes `public.publish_entity_draft(entity_table, entity_id)` (promoting staged media and updating live columns) and triggers `revalidatePath('/')`. **Discard** invokes `public.discard_entity_draft(entity_table, entity_id)`.
