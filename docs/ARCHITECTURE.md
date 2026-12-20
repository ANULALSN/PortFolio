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
- Middleware (`middleware.ts`) guards `/admin/*` (except `/admin/login`) and `/preview` using `@supabase/ssr` session verification.
- Owner-only authorization enforced via Supabase **Row Level Security (RLS)** policies checking `auth.uid() = owner_id` or `auth.jwt() ->> 'email' = '<owner_email>'` on all write operations, while public `SELECT` on `portfolio_sections`, `projects`, `achievements`, and `toolkit_categories` is restricted to `is_published = true`.

---

## 3. Data Model (Supabase PostgreSQL)

### `site_settings`
- `id` (uuid, PK)
- `availability_label` (text, e.g. `"Available"`)
- `is_available` (boolean)
- `resume_url` (text, Supabase Storage path)
- `contact_email` (text)
- `social_links` (jsonb)
- `updated_at` (timestamptz)

### `portfolio_sections`
Supports **reorderable sections using predefined design-consistent blocks** and **draft/publish** workflow:
- `id` (uuid, PK)
- `block_type` (enum/text: `'hero' | 'about' | 'work' | 'achievements' | 'toolkit' | 'contact'`)
- `chapter_label` (text, e.g. `"CHAPTER 01 - HELLO"`)
- `title_prefix` (text)
- `title_italic` (text)
- `title_suffix` (text)
- `margin_note` (text, e.g. `"Always Observing"`)
- `draft_content` (jsonb — block-specific structured content)
- `published_content` (jsonb — snapshot promoted on Publish)
- `display_order` (integer)
- `is_visible` (boolean)
- `has_unpublished_changes` (boolean)
- `updated_at` (timestamptz)

### `projects`
- `id` (uuid, PK)
- `slug` (text, unique)
- `title` (text)
- `tag` (text, e.g. `"RAG"`, `"AI/ML"`, `"WEB"`, `"VIDEO"`, `"DESIGN"`)
- `summary` (text)
- `thumbnail_url` (text)
- `project_url` (text)
- `is_featured` (boolean — full-width bento card)
- `display_order` (integer)
- `status` (`'draft' | 'published'`)

### `achievements`
- `id` (uuid, PK)
- `title` (text)
- `subtitle` (text)
- `badge_label` (text, e.g. `"Certificate"`, `"Topper"`)
- `description` (text, nullable — used for featured card)
- `certificate_url` (text, nullable)
- `is_featured` (boolean)
- `display_order` (integer)
- `status` (`'draft' | 'published'`)

### `toolkit_categories` & `toolkit_items`
- `toolkit_categories`: `id`, `index_label` (`"01"`..`"04"`), `title`, `icon_key`, `display_order`
- `toolkit_items`: `id`, `category_id` (FK), `name`, `icon_key`, `display_order`

---

## 4. Supabase Storage Buckets

- `portfolio-media` (public read, owner write): project thumbnails, certificate previews, custom collage uploads
- `portfolio-documents` (public read or signed URL, owner write): downloadable résumé PDF, certificate PDFs

---

## 5. Draft, Preview & Publish Workflow

1. Owner edits section copy, reorders `portfolio_sections.display_order`, or uploads media in `/admin`.
2. Changes save to `draft_content` (and `has_unpublished_changes = true`) without affecting live `/`.
3. Owner opens `/preview` to inspect the exact Paper & Glass layout with `draft_content` rendered.
4. Clicking **Publish** copies `draft_content` → `published_content`, sets `has_unpublished_changes = false`, and triggers `revalidatePath('/')`.
