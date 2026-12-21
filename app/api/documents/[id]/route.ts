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

function notFound() {
  return NextResponse.json(
    { error: "Document not found." },
    { status: 404, headers: NO_STORE_HEADERS }
  );
}

/**
 * Controlled public delivery endpoint for intentionally published documents
 * (résumés and achievement certificates) stored in private `portfolio-documents`.
 *
 * Verifies:
 *   1. Valid UUID identifier
 *   2. Published status in `published_documents` (`bucket_id = 'portfolio-documents'`, `status = 'published'`)
 *   3. Active published reference from `site_settings.resume_media_id` or `achievements.certificate_media_id`
 *   4. Parent section visibility (`portfolio_sections.is_published` & `is_visible`)
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Invalid document identifier." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const publicSupabase = createPublicSupabaseClient();

  const { data: doc, error: docError } = await publicSupabase
    .from("published_documents")
    .select("id, bucket_id, storage_path, file_name, mime_type")
    .eq("id", id)
    .maybeSingle();

  if (docError || !doc || doc.bucket_id !== "portfolio-documents") {
    return notFound();
  }

  // Verify active published reference & parent section visibility
  const [settingsRes, achievementRes, aboutSectionRes, sectionsRes] =
    await Promise.all([
      publicSupabase
        .from("site_settings")
        .select("id")
        .eq("singleton_key", "default")
        .eq("is_published", true)
        .eq("resume_media_id", id)
        .maybeSingle(),
      publicSupabase
        .from("achievements")
        .select("id")
        .eq("is_published", true)
        .eq("certificate_media_id", id)
        .limit(1)
        .maybeSingle(),
      publicSupabase
        .from("portfolio_sections")
        .select("id")
        .eq("block_type", "about")
        .eq("is_published", true)
        .eq("is_visible", true)
        .eq("published_content->>resumeMediaId", id)
        .maybeSingle(),
      publicSupabase
        .from("portfolio_sections")
        .select("block_type, is_published, is_visible")
        .in("block_type", ["about", "contact", "achievements"]),
    ]);

  if (
    settingsRes.error ||
    achievementRes.error ||
    aboutSectionRes.error ||
    sectionsRes.error
  ) {
    return NextResponse.json(
      { error: "Unable to verify document availability." },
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

  const hasResumeRef =
    Boolean(aboutSectionRes.data) ||
    (Boolean(settingsRes.data) &&
      ((sectionVisible.get("about") ?? true) ||
        (sectionVisible.get("contact") ?? true)));

  const hasCertificateRef =
    Boolean(achievementRes.data) &&
    (sectionVisible.get("achievements") ?? true);

  if (!hasResumeRef && !hasCertificateRef) {
    return notFound();
  }

  try {
    const adminSupabase = createServiceRoleSupabaseClient();
    const { data: signed, error: signError } = await adminSupabase.storage
      .from("portfolio-documents")
      .createSignedUrl(doc.storage_path, 60);

    if (signError || !signed?.signedUrl) {
      return NextResponse.json(
        { error: "Unable to generate document access URL." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.redirect(signed.signedUrl, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: "Document delivery service is not configured." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
