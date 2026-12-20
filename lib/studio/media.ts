import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { MediaAssetKind } from "./media-validation";

export type MediaAssetStatus = "draft" | "published" | "archived";
export type MediaFilter = "all" | "images" | "documents" | "draft" | "published";

export interface MediaAssetItem {
  id: string;
  bucketId: "portfolio-staging" | "portfolio-media" | "portfolio-documents";
  storagePath: string;
  fileName: string;
  mimeType: string;
  byteSize: number | null;
  assetKind: MediaAssetKind;
  altText: string | null;
  status: MediaAssetStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  isReferenced: boolean;
  previewUrl: string | null;
}

interface RawMediaAssetRow {
  id: string;
  bucket_id: "portfolio-staging" | "portfolio-media" | "portfolio-documents";
  storage_path: string;
  file_name: string;
  mime_type: string;
  byte_size: number | null;
  asset_kind: MediaAssetKind;
  alt_text: string | null;
  status: MediaAssetStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

/**
 * Collects all `media_assets.id` values currently referenced by any portfolio
 * table or draft so referenced assets cannot be deleted.
 */
export async function getReferencedMediaIds(): Promise<Set<string>> {
  const supabase = await createServerSupabaseClient();

  const [settingsRes, projectsRes, achievementsRes, explorationsRes, draftsRes, replacedRes] =
    await Promise.all([
      supabase
        .from("site_settings")
        .select("resume_media_id")
        .not("resume_media_id", "is", null),
      supabase
        .from("projects")
        .select("thumbnail_media_id")
        .not("thumbnail_media_id", "is", null),
      supabase
        .from("achievements")
        .select("certificate_media_id")
        .not("certificate_media_id", "is", null),
      supabase
        .from("current_explorations")
        .select("illustration_media_id")
        .not("illustration_media_id", "is", null),
      supabase
        .from("content_drafts")
        .select("staged_media_id")
        .not("staged_media_id", "is", null),
      supabase
        .from("media_assets")
        .select("replaced_by")
        .not("replaced_by", "is", null),
    ]);

  const ids = new Set<string>();
  for (const row of settingsRes.data ?? []) {
    if (row.resume_media_id) ids.add(row.resume_media_id);
  }
  for (const row of projectsRes.data ?? []) {
    if (row.thumbnail_media_id) ids.add(row.thumbnail_media_id);
  }
  for (const row of achievementsRes.data ?? []) {
    if (row.certificate_media_id) ids.add(row.certificate_media_id);
  }
  for (const row of explorationsRes.data ?? []) {
    if (row.illustration_media_id) ids.add(row.illustration_media_id);
  }
  for (const row of draftsRes.data ?? []) {
    if (row.staged_media_id) ids.add(row.staged_media_id);
  }
  for (const row of replacedRes.data ?? []) {
    if (row.replaced_by) ids.add(row.replaced_by);
  }

  return ids;
}

/**
 * Lists media assets for Studio, generating short-lived (120s) signed URLs
 * for private buckets and never exposing staging assets via public URLs.
 */
export async function listMediaAssets(options?: {
  search?: string;
  filter?: MediaFilter;
}): Promise<MediaAssetItem[]> {
  const supabase = await createServerSupabaseClient();
  const search = options?.search?.trim().toLowerCase() ?? "";
  const filter = options?.filter ?? "all";

  let query = supabase
    .from("media_assets")
    .select(
      "id, bucket_id, storage_path, file_name, mime_type, byte_size, asset_kind, alt_text, status, created_at, updated_at, published_at"
    )
    .neq("status", "archived")
    .order("created_at", { ascending: false });

  if (filter === "images") {
    query = query.like("mime_type", "image/%");
  } else if (filter === "documents") {
    query = query.eq("mime_type", "application/pdf");
  } else if (filter === "draft") {
    query = query.eq("status", "draft");
  } else if (filter === "published") {
    query = query.eq("status", "published");
  }

  const [{ data, error }, referencedIds] = await Promise.all([
    query,
    getReferencedMediaIds(),
  ]);

  if (error) {
    throw new Error(`Failed to load media assets: ${error.message}`);
  }

  const rows = (data ?? []) as RawMediaAssetRow[];
  const filteredRows = search
    ? rows.filter(
        (r) =>
          r.file_name.toLowerCase().includes(search) ||
          (r.alt_text ?? "").toLowerCase().includes(search) ||
          r.asset_kind.toLowerCase().includes(search)
      )
    : rows;

  const items = await Promise.all(
    filteredRows.map(async (row): Promise<MediaAssetItem> => {
      let previewUrl: string | null = null;
      if (row.bucket_id === "portfolio-media" && row.status === "published") {
        const { data: pub } = supabase.storage
          .from("portfolio-media")
          .getPublicUrl(row.storage_path);
        previewUrl = pub.publicUrl;
      } else {
        // Private staging & documents ALWAYS use short-lived signed URLs (120s).
        const { data: signed } = await supabase.storage
          .from(row.bucket_id)
          .createSignedUrl(row.storage_path, 120);
        previewUrl = signed?.signedUrl ?? null;
      }

      return {
        id: row.id,
        bucketId: row.bucket_id,
        storagePath: row.storage_path,
        fileName: row.file_name,
        mimeType: row.mime_type,
        byteSize: row.byte_size,
        assetKind: row.asset_kind,
        altText: row.alt_text,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        publishedAt: row.published_at,
        isReferenced: referencedIds.has(row.id),
        previewUrl,
      };
    })
  );

  return items;
}
