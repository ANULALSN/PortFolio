import { NextResponse } from "next/server";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function notFound() {
  return NextResponse.json(
    { error: "Media not found." },
    { status: 404, headers: NO_STORE_HEADERS }
  );
}

/**
 * Controlled public delivery endpoint for intentionally published raster images
 * stored in private `portfolio-media`.
 *
 * Verifies:
 *   1. Valid UUID identifier
 *   2. Eligible raster MIME type (`image/png`, `image/jpeg`, `image/webp`)
 *   3. Published status in `media_assets` (`bucket_id = 'portfolio-media'`, `status = 'published'`)
 *   4. Active published reference from `projects.thumbnail_media_id` or
 *      active `current_explorations.illustration_media_id`
 *   5. Parent section visibility (`portfolio_sections.is_published` & `is_visible`)
 *
 * Note: Returns a 302 redirect to a 120s signed URL. Already-issued signed URLs
 * remain usable until their 120s expiry even if the asset is later unpublished.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Invalid media identifier." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const publicSupabase = createPublicSupabaseClient();

  const { data: asset, error: assetError } = await publicSupabase
    .from("media_assets")
    .select("id, bucket_id, storage_path, mime_type, status")
    .eq("id", id)
    .eq("bucket_id", "portfolio-media")
    .eq("status", "published")
    .maybeSingle();

  if (
    assetError ||
    !asset ||
    !ALLOWED_IMAGE_MIMES.has(asset.mime_type)
  ) {
    return notFound();
  }

  // Verify active published reference & parent section visibility
  const [projectRes, explorationRes, sectionsRes] = await Promise.all([
    publicSupabase
      .from("projects")
      .select("id")
      .eq("is_published", true)
      .eq("thumbnail_media_id", id)
      .limit(1)
      .maybeSingle(),
    publicSupabase
      .from("current_explorations")
      .select("id")
      .eq("is_published", true)
      .eq("is_active", true)
      .eq("illustration_media_id", id)
      .limit(1)
      .maybeSingle(),
    publicSupabase
      .from("portfolio_sections")
      .select("block_type, is_published, is_visible")
      .in("block_type", ["work", "toolkit"]),
  ]);

  if (projectRes.error || explorationRes.error || sectionsRes.error) {
    return NextResponse.json(
      { error: "Unable to verify media availability." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const sectionVisible = new Map<string, boolean>();
  for (const s of sectionsRes.data ?? []) {
    sectionVisible.set(
      s.block_type,
      Boolean(s.is_published && s.is_visible)
    );
  }

  const hasProjectRef =
    Boolean(projectRes.data) && (sectionVisible.get("work") ?? true);

  const hasExplorationRef =
    Boolean(explorationRes.data) && (sectionVisible.get("toolkit") ?? true);

  if (!hasProjectRef && !hasExplorationRef) {
    return notFound();
  }

  try {
    const adminSupabase = createServiceRoleSupabaseClient();
    const { data: signed, error: signError } = await adminSupabase.storage
      .from("portfolio-media")
      .createSignedUrl(asset.storage_path, 120);

    if (signError || !signed?.signedUrl) {
      return NextResponse.json(
        { error: "Unable to generate media access URL." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.redirect(signed.signedUrl, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: "Media delivery service is not configured." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
