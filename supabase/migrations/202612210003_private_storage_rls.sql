-- Phase 4C.7C: Enforce Private Storage for both `portfolio-media` and `portfolio-documents`.
-- Resolves Finding F-02 & Decision 1 (Private image & document storage):
--   1. Sets `portfolio-media.public = false` (matching `portfolio-staging` and `portfolio-documents`).
--   2. Restricts `storage_published_read` on `storage.objects` so anonymous and non-owner
--      users have ZERO direct `SELECT` access to `portfolio-media` or `portfolio-documents`.
--   3. Published images are delivered exclusively via `/api/media/[id]` and published
--      documents via `/api/documents/[id]`, both verifying publication status, active
--      published references, and parent section visibility before issuing short-lived signed URLs.

update storage.buckets
set public = false
where id in ('portfolio-media', 'portfolio-documents', 'portfolio-staging');

drop policy if exists "storage_published_read" on storage.objects;
create policy "storage_published_read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id in ('portfolio-media', 'portfolio-documents')
    and public.is_portfolio_owner()
  );
