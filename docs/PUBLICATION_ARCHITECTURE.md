# Publication Architecture & Dependency Audit (Phase 4C.7A)

> **Scope:** Read-only architecture audit and implementation plan for Private Preview (`/preview`), Media Promotion, Publication Workflows (`4C.7B`–`4C.7E`), and Public Portfolio Integration. No schema changes or publication code were implemented in this phase.

---

## 1. Current Implementation Findings

| ID | Severity | Finding | Location |
| --- | --- | --- | --- |
| F-01 | **High** | `publish_entity_draft` uses `coalesce(v_staged_media_id, <existing_media_id>)` and `coalesce(v_draft->>'contact_email', contact_email)`. Clearing a published attachment or nullable field to `null` does not clear the live column. **Decision (4C.7D):** Update `publish_entity_draft` backward-compatibly using JSON key-presence (`v_draft ? 'field'`) for nullable fields and explicit attachment operations (`media_action: 'keep' \| 'replace' \| 'clear'`) for media references. | [202612200002_rls_and_storage.sql](file:///c:/Users/ANULAL/Documents/PortFolio/supabase/migrations/202612200002_rls_and_storage.sql#L377-L494) |
| F-02 | **High** | `storage_published_read` grants `anon` `SELECT` on `storage.objects` for `portfolio-documents` (and `portfolio-media` was `public = true`). **Decision (4C.7C):** Make **both** `portfolio-media` and `portfolio-documents` private (`public = false`) via `202612210003_private_storage_rls.sql` and restrict `storage_published_read` to `public.is_portfolio_owner()` only. Deliver published documents via `/api/documents/[id]` and published images via `/api/media/[id]` using server-only `SUPABASE_SERVICE_ROLE_KEY` after verifying publication status, active published references, and parent section visibility. *(Limitation: already-issued signed URLs remain usable until their 60s/120s expiry.)* | [202612210003_private_storage_rls.sql](file:///c:/Users/ANULAL/Documents/PortFolio/supabase/migrations/202612210003_private_storage_rls.sql) |
| F-03 | **Medium** | `next.config.ts` lacks `images.remotePatterns` for Supabase Storage. **Decision (4C.7B/4C.7C):** Published images served via `/api/media/[id]` (and private staged URLs in `/preview`) render `unoptimized` so signed URLs never enter `/_next/image` shared optimization caches. Bundled `/assets/*` images remain optimized. | [ProjectThumbnail.tsx](file:///c:/Users/ANULAL/Documents/PortFolio/components/sections/work/ProjectThumbnail.tsx) |
| F-04 | **Medium** | Supabase Storage and PostgreSQL are **not** jointly atomic. **Decision (4C.7C/4C.7D):** Use unguessable UUID paths, compensating rollback on DB failure, idempotent retry checks, orphan detection/recovery, and optimistic concurrency checks (`updated_at`) on drafts. | [ARCHITECTURE.md](file:///c:/Users/ANULAL/Documents/PortFolio/docs/ARCHITECTURE.md#L98-L102) |
| F-05 | **Medium** | `deleteMediaAssetAction` checks `getReferencedMediaIds()` before calling Storage `remove()` and DB `delete()`. A concurrent draft save between the check and deletion could leave a draft pointing to a deleted storage object (mitigated partially by `ON DELETE SET NULL` on `staged_media_id`). | [actions.ts](file:///c:/Users/ANULAL/Documents/PortFolio/app/admin/(studio)/media/actions.ts#L81-L113) |
| F-06 | **Low** | Public `/` (`app/page.tsx`) currently imports static mock data from `data/portfolio.ts` and has no DB reader or `revalidatePath('/')` wiring yet. | [page.tsx](file:///c:/Users/ANULAL/Documents/PortFolio/app/page.tsx#L1-L35) |
| F-07 | **Low** | `portfolio_sections` rows for `work`, `achievements`, and `toolkit` section headers, and `site_settings.availability_label` / `is_available`, do not have dedicated editors yet (planned/handled with safe `coalesce` defaults). | [pages.ts](file:///c:/Users/ANULAL/Documents/PortFolio/lib/studio/pages.ts#L43-L60) |

---

## 2. Entity-to-Draft Mapping Matrix

All 7 `content_drafts.entity_table` targets were audited against `publish_entity_draft(p_entity_table, p_entity_id)`:

| Entity (`entity_table`) | Draft Payload Keys (`content_drafts.draft_payload`) | Media Dependency (`staged_media_id`) | Parent / Unique Dependencies | RPC Compatibility |
| --- | --- | --- | --- | --- |
| `portfolio_sections` (`hero`, `about`, `contact`) | `published_content` (jsonb), optional `display_order`, `is_visible` | About résumé PDF (`staged_media_id` → `published_content.resumeMediaId` & `site_settings` if synced) | Unique `block_type` | **Verified** |
| `site_settings` (`default`) | `contact_email`, `availability_note`, `github_url`, `linkedin_url`, `instagram_url`, `footer_credit_text`, `footer_tagline`, `footer_back_to_top_label` | Optional `resume_media_id` (`application/pdf` → `portfolio-documents`) | Singleton `singleton_key = 'default'` | **Verified** *(Note F-01 for `contact_email` / `resume_media_id` clearing)* |
| `projects` | `slug`, `title`, `short_description`, `full_description`, `thumbnail_alt`, `category`, `technologies`, `project_year`, `external_url`, `source_code_url`, `is_featured`, `accent_tone`, `placeholder_theme`, `display_order` | Cover image (`image/*` → `portfolio-media` → `thumbnail_media_id`) | Unique `slug` across `projects` + drafts | **Verified** *(needs `thumbnail_url` derived from promoted `media_assets` or resolved at read time)* |
| `achievements` | `title`, `issuing_organization`, `category`, `achievement_date`, `description`, `verification_url`, `is_featured`, `accent_tone`, `display_order` | Certificate PDF (`application/pdf` → `portfolio-documents` → `certificate_media_id`) | None | **Verified** |
| `toolkit_categories` | `slug`, `index_label`, `title`, `icon_key`, `accent_placement`, `display_order`, `is_visible` | None | Unique `slug` across `toolkit_categories` + drafts | **Verified** |
| `toolkit_items` | `category_id`, `name`, `icon_url` (16-SVG allowlist), `short_usage_description`, `external_url`, `display_order`, `is_visible` | None (static `/assets/icons/*.svg`) | FK `category_id` → `toolkit_categories(id)`; RLS requires parent `is_published` & `is_visible` | **Verified** |
| `current_explorations` | `eyebrow`, `title`, `description`, `illustration_url`, `illustration_alt`, `is_active`, `display_order` | Illustration image (`image/*` → `portfolio-media` → `illustration_media_id`) | None | **Verified** |

---

## 3. Proposed Private Preview Architecture (`/preview`)

1. **Route & Access Control:**
   - `app/preview/page.tsx` protected by `proxy.ts` (`isProtectedPreviewPath`) **and** `await requireAdmin()` inside `<Suspense>`, with `export const instant = false;`.
   - `proxy.ts` already sets `Cache-Control: private, no-store, no-cache, must-revalidate`, `Pragma: no-cache`, and `X-Robots-Tag: noindex, nofollow` on `/preview*`.
2. **Component Reuse (Zero Duplication):**
   - Extract a presentational `PortfolioPageView` component accepting typed props (`hero`, `about`, `work`, `achievements`, `toolkit`, `contact`, `footer`, `nav`) used by both `app/page.tsx` (published data) and `app/preview/page.tsx` (merged draft overlay).
   - Render a compact, non-intrusive Studio Preview banner at the top of `/preview` with a link back to `/admin`.
3. **Draft Overlay & Baseline Coexistence:**
   - Server-only `getPreviewPortfolioData()` loads all published/unpublished rows + all `content_drafts` + `media_assets` via `createServerSupabaseClient()`.
   - For each section/entity:
     - If a `content_drafts` row exists, overlay `draft_payload` onto the base row (including unpublished `is_published = false` anchors created in Studio!).
     - If the database has no rows for a section/entity yet, fall back to the static baseline in `data/portfolio.ts` so `/preview` always renders a complete portfolio during incremental seeding.
4. **Private Staged Media Resolution:**
   - For any `staged_media_id` or `*_media_id` in `portfolio-staging` or `portfolio-documents`, generate a short-lived (`120s`) signed URL server-side during the `/preview` render.
   - For `portfolio-media` (`status = 'published'`), use `getPublicUrl`.

---

## 4. Safe Media Promotion & Publication Sequence

Supabase Storage and PostgreSQL are **separate systems and are not atomic together**. Every media promotion and publication flow must follow these rules:

1. **Pre-flight Validation (Read-Only):**
   - Verify owner via `assertAdmin()`.
   - Validate draft payload, slug uniqueness, and dependency constraints (e.g., parent category `is_published = true` for `toolkit_items`).
   - Check draft concurrency (`expectedUpdatedAt`) so stale tabs cannot overwrite newer edits silently.
   - If `staged_media_id` is present, verify `media_assets` exists, `status !== 'archived'`, and check target bucket eligibility (`portfolio-media`: PNG/JPEG/WEBP <= 5 MB; `portfolio-documents`: PDF <= 10 MB).
2. **Idempotent Stage → Target Storage Copy (if `bucket_id === 'portfolio-staging'`):**
   - Download bytes from `portfolio-staging` (`download(oldPath)`).
   - Upload to `targetBucket` at an unguessable UUID-prefixed path (`<kind>/<uuid>-<sanitizedFileName>`) with `upsert: false`.
   - **Public-bucket exposure window:** Copying to `portfolio-media` before `publish_entity_draft` briefly places the object in a public bucket, mitigated by unguessable UUID paths and immediate removal if DB commit fails.
3. **Update `media_assets` & Call `publish_entity_draft` (Backward-Compatible Explicit Clearing in 4C.7D):**
   - Update `media_assets` (`bucket_id = targetBucket`, `storage_path = newPath`).
   - Call `publish_entity_draft`, which in 4C.7D will distinguish unchanged, replaced, and explicitly cleared fields via JSON key-presence (`v_draft ? 'field'`) and explicit `media_action: 'keep' | 'replace' | 'clear'`.
4. **Compensating Rollback & Failed Rollback Handling:**
   - If `media_assets` update or `publish_entity_draft` fails **after** Step 2 upload:
     - Remove `newPath` from `targetBucket` and restore `media_assets` (`bucket_id = 'portfolio-staging'`, `storage_path = oldPath`).
     - If compensating removal itself fails, record/log the orphaned `targetBucket/newPath` for explicit orphan recovery while keeping `portfolio-staging` and `content_drafts` intact for idempotent retry.
5. **Post-Commit Cleanup & Orphan Detection:**
   - After `publish_entity_draft` commits, remove `oldPath` from `portfolio-staging`. If cleanup fails, log a non-fatal warning (live state is valid).
   - Provide an owner-only orphan detection/cleanup utility in Studio Media Library to reconcile unreferenced objects in `portfolio-media` / `portfolio-documents` / `portfolio-staging`.
   - Call `revalidatePath('/')`, `revalidatePath('/preview')`, and relevant `/admin/*` paths.

---

## 5. Dependency Ordering & Publication Scope

- **Individual Entity Publication First (Phase 4C.7D):**
  - Implement per-entity publication first.
  - `toolkit_items`: Before publishing a technology item, verify its target `category_id` has `is_published = true`. If unpublished, block with an actionable error instructing the owner to publish the parent category first.
  - `toolkit_categories`: Publishing a category with `is_visible = false` is allowed (RLS hides it and its children until toggled visible).
- **Deferred Publish-All:**
  - Defer Publish-All until individual entity publication and dependency checks are verified. When implemented, Publish-All will execute sequentially in topological order (`site_settings` & `portfolio_sections` → `toolkit_categories` → `toolkit_items` → `projects`, `achievements`, `current_explorations`) with per-entity error reporting.

---

## 6. Security Audit Summary

- **Verified Controls:**
  - `proxy.ts` + `requireAdmin()` / `assertAdmin()` enforce `supabase.auth.getUser()` + `is_portfolio_owner()` at every boundary.
  - `publish_entity_draft`, `discard_entity_draft`, and `is_portfolio_owner` use `SECURITY DEFINER SET search_path = ''`, with `EXECUTE` revoked from `public, anon`.
  - `content_drafts` and `portfolio_owners` are strictly owner-only via RLS; no `service_role` key is used in client code.
- **Recommended Security Hardening (Stage 4C.7C / 4C.7D):**
  - Restrict `storage_published_read` on `portfolio-documents` to `public.is_portfolio_owner()` and serve published documents to public visitors exclusively through `/api/documents/[id]` (verifying `published_documents` + active reference from `site_settings` or `achievements`, returning a short-lived signed URL with `private, no-store`).
  - Add `images.remotePatterns` in `next.config.ts` scoped strictly to the project's Supabase Storage hostname.

---

## 7. Staged Implementation Roadmap (`4C.7B` – `4C.7E`)

- **Phase 4C.7B — Private Preview Route (`/preview`):** Extract `PortfolioPageView`, build `getPreviewPortfolioData()` with draft overlay + signed staging media URLs, and add `/preview` Studio link.
- **Phase 4C.7C — Media Promotion & Document Delivery:** Implement `promoteMediaAsset()` with `operationId` + optimistic-concurrency ownership checks and compensating rollback (`lib/studio/media-promotion.ts`), private `portfolio-media` & `portfolio-documents` Storage RLS (`202612210003_private_storage_rls.sql`), `/api/documents/[id]`, and `/api/media/[id]`.
- **Phase 4C.7D — Individual Publication & Explicit Clearing:** Implemented `202612210004_publish_explicit_clearing_and_concurrency.sql` (drops legacy 2-arg overload; requires `p_expected_updated_at` + `p_operation_id`; `FOR UPDATE` draft lock; durable `publication_receipts` table; JSON key-presence `v_draft ? 'field'`; explicit `media_action: 'keep' | 'replace' | 'remove'`; transactional DB-boundary parent-category & media-eligibility checks; shared-reference archival protection across all 6 tables), `lib/studio/publish.ts` (receipt-verified recovery & explicit `uncertainOutcome` without destructive rollback), and `PublishControlBar` across Pages, Projects, Achievements, and Toolkit editors.
- **Phase 4C.7E — Public Portfolio Integration:** Connect `app/page.tsx` to `getPublishedPortfolioData()` (stateless `createPublicSupabaseClient()` with `data/portfolio.ts` fallback) and verify `revalidatePath('/')` end-to-end.

---

## 8. Acceptance & Failure-Recovery Test Matrix

| Scenario | Expected Outcome |
| --- | --- |
| Anonymous user requests `/preview` | Redirected to `/admin/login` with `private, no-store` and `X-Robots-Tag: noindex, nofollow`. |
| Owner views `/preview` with unsaved/draft edits & staged image | Renders merged drafts + 120s signed staging URL; `/` remains unchanged. |
| Publish project with 6 MB staged image | Rejected before Storage copy (`portfolio-media` 5 MB limit); draft remains intact. |
| Storage copy succeeds, `publish_entity_draft` fails | Newly copied `portfolio-media` object is removed; `media_assets` & `portfolio-staging` remain intact for retry. |
| DB publish succeeds, `portfolio-staging` cleanup fails | Published content is live; non-fatal warning logged; no broken live references. |
| Publish `toolkit_item` whose parent category is unpublished | Blocked with actionable error until parent category is published. |
| Publish-All with categories + items + sections | Runs in topological order; reports per-entity results accurately. |
