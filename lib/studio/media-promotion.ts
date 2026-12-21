import "server-only";
import crypto from "node:crypto";
import { assertAdmin } from "@/lib/auth/admin";
import { getReferencedMediaIds } from "@/lib/studio/media";
import {
  PUBLIC_IMAGE_MAX_BYTES,
  STAGING_MAX_BYTES,
} from "@/lib/studio/media-validation";
import { validateOptionalUuid } from "@/lib/studio/pages-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type PromotionTargetKind = "public-image" | "private-document";

export interface PromotionResult {
  operationId: string;
  mediaId: string;
  targetBucket: "portfolio-media" | "portfolio-documents";
  targetPath: string;
  previousBucket: "portfolio-staging" | "portfolio-media" | "portfolio-documents";
  previousPath: string;
  promotedFromStaging: boolean;
}

export interface RecoveryActionResult {
  ok: boolean;
  warning?: string;
}

export interface StorageOrphanReport {
  stagingOrphans: string[];
  mediaOrphans: string[];
  documentsOrphans: string[];
  unreferencedArchivedIds: string[];
}

const PUBLIC_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function buildDestinationPath(
  targetKind: PromotionTargetKind,
  fileName: string
): string {
  const safeName = fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  const folder = targetKind === "public-image" ? "images" : "documents";
  return `${folder}/${crypto.randomUUID()}-${safeName || "asset"}`;
}

/**
 * Promotes a staged media asset from `portfolio-staging` to `portfolio-media`
 * (eligible raster images <= 5 MB) or `portfolio-documents` (eligible PDFs <= 10 MB),
 * preserving the staging source until database publication is confirmed.
 *
 * Idempotent for assets already in the target bucket.
 * Uses optimistic concurrency on `(bucket_id, storage_path)` to prevent
 * concurrent promotion races.
 */
export async function promoteMediaAsset(params: {
  mediaId: string;
  targetKind: PromotionTargetKind;
}): Promise<PromotionResult> {
  await assertAdmin();

  const mediaId = validateOptionalUuid(params.mediaId, "media asset");
  if (!mediaId) {
    throw new Error("Media asset ID is required.");
  }

  const targetBucket =
    params.targetKind === "public-image"
      ? "portfolio-media"
      : "portfolio-documents";

  const supabase = await createServerSupabaseClient();
  const { data: asset, error: fetchError } = await supabase
    .from("media_assets")
    .select("id, bucket_id, storage_path, file_name, mime_type, byte_size, status")
    .eq("id", mediaId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to lookup media asset: ${fetchError.message}`);
  }
  if (!asset || asset.status === "archived") {
    throw new Error("Referenced media asset does not exist or is archived.");
  }

  // Validate type & size eligibility
  if (params.targetKind === "public-image") {
    if (!PUBLIC_IMAGE_MIMES.has(asset.mime_type)) {
      throw new Error(
        "Only PNG, JPEG, and WEBP raster images can be promoted to public media."
      );
    }
    if (typeof asset.byte_size === "number" && asset.byte_size > PUBLIC_IMAGE_MAX_BYTES) {
      throw new Error(
        "Image exceeds the 5 MB limit for public portfolio media."
      );
    }
  } else {
    if (asset.mime_type !== "application/pdf") {
      throw new Error(
        "Only PDF documents can be promoted to private document storage."
      );
    }
    if (typeof asset.byte_size === "number" && asset.byte_size > STAGING_MAX_BYTES) {
      throw new Error("Document exceeds the 10 MB storage limit.");
    }
  }

  const operationId = crypto.randomUUID();

  // Idempotent reuse ONLY when asset is already published in the target bucket
  if (asset.bucket_id === targetBucket) {
    if (asset.status !== "published") {
      throw new Error(
        "Media promotion is already in progress or pending recovery for this asset."
      );
    }
    return {
      operationId,
      mediaId: asset.id,
      targetBucket,
      targetPath: asset.storage_path,
      previousBucket: asset.bucket_id,
      previousPath: asset.storage_path,
      promotedFromStaging: false,
    };
  }

  if (asset.bucket_id !== "portfolio-staging") {
    throw new Error(
      `Media asset is in unexpected bucket "${asset.bucket_id}" and cannot be promoted to "${targetBucket}".`
    );
  }

  // 1. Download staged bytes (source remains untouched in portfolio-staging)
  const { data: blob, error: downloadError } = await supabase.storage
    .from("portfolio-staging")
    .download(asset.storage_path);

  if (downloadError || !blob) {
    throw new Error(
      `Failed to read staged file from storage: ${downloadError?.message ?? "Missing object"}`
    );
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const maxBytes =
    params.targetKind === "public-image"
      ? PUBLIC_IMAGE_MAX_BYTES
      : STAGING_MAX_BYTES;
  if (bytes.byteLength > maxBytes) {
    throw new Error(
      `Staged file size (${bytes.byteLength} bytes) exceeds target bucket limit.`
    );
  }

  // 2. Upload to collision-resistant destination path
  const destPath = buildDestinationPath(params.targetKind, asset.file_name);
  const { error: uploadError } = await supabase.storage
    .from(targetBucket)
    .upload(destPath, bytes, {
      contentType: asset.mime_type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Failed to copy asset to ${targetBucket}: ${uploadError.message}`
    );
  }

  // 3. Optimistic-concurrency pointer update in media_assets
  const { data: updatedRows, error: updateError } = await supabase
    .from("media_assets")
    .update({
      bucket_id: targetBucket,
      storage_path: destPath,
    })
    .eq("id", asset.id)
    .eq("bucket_id", "portfolio-staging")
    .eq("storage_path", asset.storage_path)
    .select("id");

  if (updateError || !updatedRows || updatedRows.length === 0) {
    // Compensating rollback: remove the newly uploaded destination object
    const { error: rollbackErr } = await supabase.storage
      .from(targetBucket)
      .remove([destPath]);

    const extra = rollbackErr
      ? ` Compensating cleanup also failed for ${targetBucket}/${destPath}: ${rollbackErr.message}`
      : "";

    throw new Error(
      `Failed to update media registry (${updateError?.message ?? "concurrent modification"}).${extra}`
    );
  }

  return {
    operationId,
    mediaId: asset.id,
    targetBucket,
    targetPath: destPath,
    previousBucket: "portfolio-staging",
    previousPath: asset.storage_path,
    promotedFromStaging: true,
  };
}

/**
 * Compensating rollback if database publication fails after `promoteMediaAsset`.
 * Restores `media_assets` to `portfolio-staging` (only if not yet published)
 * and removes the unreferenced object from the target bucket.
 */
export async function rollbackPromotedMedia(
  promotion: PromotionResult
): Promise<RecoveryActionResult> {
  await assertAdmin();

  if (!promotion.promotedFromStaging) {
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();

  const { data: current } = await supabase
    .from("media_assets")
    .select("status")
    .eq("id", promotion.mediaId)
    .maybeSingle();

  // Never roll back or delete active published media
  if (current?.status === "published") {
    return {
      ok: false,
      warning: "Asset is already marked published; rollback skipped.",
    };
  }

  const { data: restoredRows, error: restoreError } = await supabase
    .from("media_assets")
    .update({
      bucket_id: promotion.previousBucket,
      storage_path: promotion.previousPath,
    })
    .eq("id", promotion.mediaId)
    .eq("bucket_id", promotion.targetBucket)
    .eq("storage_path", promotion.targetPath)
    .neq("status", "published")
    .select("id");

  if (restoreError) {
    return {
      ok: false,
      warning: `Registry restore failed: ${restoreError.message}`,
    };
  }

  if (!restoredRows || restoredRows.length === 0) {
    return {
      ok: false,
      warning:
        "Rollback skipped because this operation no longer owns the target media path.",
    };
  }

  const { error: removeError } = await supabase.storage
    .from(promotion.targetBucket)
    .remove([promotion.targetPath]);

  if (removeError) {
    return {
      ok: false,
      warning: `Orphaned object remains at ${promotion.targetBucket}/${promotion.targetPath}: ${removeError.message}`,
    };
  }

  return { ok: true };
}

/**
 * Removes the original `portfolio-staging` object ONLY after verifying the
 * `media_assets` row is now `published` in the target bucket.
 */
export async function cleanupPromotedStagingSource(
  promotion: PromotionResult
): Promise<RecoveryActionResult> {
  await assertAdmin();

  if (!promotion.promotedFromStaging) {
    return { ok: true };
  }

  const supabase = await createServerSupabaseClient();
  const { data: current, error: fetchError } = await supabase
    .from("media_assets")
    .select("status, bucket_id, storage_path")
    .eq("id", promotion.mediaId)
    .maybeSingle();

  if (
    fetchError ||
    !current ||
    current.status !== "published" ||
    current.bucket_id !== promotion.targetBucket ||
    current.storage_path !== promotion.targetPath
  ) {
    return {
      ok: false,
      warning:
        "Staging cleanup skipped because media record is not confirmed published at the promoted path.",
    };
  }

  const { error: removeError } = await supabase.storage
    .from("portfolio-staging")
    .remove([promotion.previousPath]);

  if (removeError) {
    return {
      ok: false,
      warning: `Published successfully, but staging cleanup failed for ${promotion.previousPath}: ${removeError.message}`,
    };
  }

  return { ok: true };
}

/**
 * Read-only orphan detection across all three buckets and archived `media_assets`.
 * Never deletes files automatically.
 */
export async function detectStorageOrphans(): Promise<StorageOrphanReport> {
  await assertAdmin();

  const supabase = await createServerSupabaseClient();

  const listAllPaths = async (
    bucket: "portfolio-staging" | "portfolio-media" | "portfolio-documents"
  ): Promise<string[]> => {
    const paths: string[] = [];
    const { data: rootEntries } = await supabase.storage
      .from(bucket)
      .list("", { limit: 100 });
    for (const entry of rootEntries ?? []) {
      if (!entry.id) {
        // Folder
        const { data: nested } = await supabase.storage
          .from(bucket)
          .list(entry.name, { limit: 200 });
        for (const child of nested ?? []) {
          if (child.id) paths.push(`${entry.name}/${child.name}`);
        }
      } else {
        paths.push(entry.name);
      }
    }
    return paths;
  };

  const [
    assetsRes,
    referencedIds,
    stagingPaths,
    mediaPaths,
    documentsPaths,
  ] = await Promise.all([
    supabase
      .from("media_assets")
      .select("id, bucket_id, storage_path, status"),
    getReferencedMediaIds(),
    listAllPaths("portfolio-staging"),
    listAllPaths("portfolio-media"),
    listAllPaths("portfolio-documents"),
  ]);

  const registeredByBucket = {
    "portfolio-staging": new Set<string>(),
    "portfolio-media": new Set<string>(),
    "portfolio-documents": new Set<string>(),
  };

  const unreferencedArchivedIds: string[] = [];

  for (const row of assetsRes.data ?? []) {
    const b = row.bucket_id as keyof typeof registeredByBucket;
    if (registeredByBucket[b]) {
      registeredByBucket[b].add(row.storage_path);
    }
    if (row.status === "archived" && !referencedIds.has(row.id)) {
      unreferencedArchivedIds.push(row.id);
    }
  }

  return {
    stagingOrphans: stagingPaths.filter(
      (p) => !registeredByBucket["portfolio-staging"].has(p)
    ),
    mediaOrphans: mediaPaths.filter(
      (p) => !registeredByBucket["portfolio-media"].has(p)
    ),
    documentsOrphans: documentsPaths.filter(
      (p) => !registeredByBucket["portfolio-documents"].has(p)
    ),
    unreferencedArchivedIds,
  };
}
