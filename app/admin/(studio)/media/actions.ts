"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import { getReferencedMediaIds } from "@/lib/studio/media";
import {
  isMediaAssetKind,
  type MediaAssetKind,
} from "@/lib/studio/media-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface MediaActionResult {
  ok: boolean;
  error?: string;
}

export async function updateMediaMetadataAction(input: {
  id: string;
  altText: string;
  assetKind: MediaAssetKind;
}): Promise<MediaActionResult> {
  await assertAdmin();

  if (!UUID_REGEX.test(input.id)) {
    return { ok: false, error: "Invalid asset identifier." };
  }

  if (!isMediaAssetKind(input.assetKind)) {
    return { ok: false, error: "Invalid asset kind." };
  }

  const cleanAlt = input.altText.trim().slice(0, 300);
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase
    .from("media_assets")
    .update({
      alt_text: cleanAlt.length > 0 ? cleanAlt : null,
      asset_kind: input.assetKind,
    })
    .eq("id", input.id);

  if (error) {
    return { ok: false, error: `Failed to update metadata: ${error.message}` };
  }

  revalidatePath("/admin/media");
  return { ok: true };
}

export async function deleteMediaAssetAction(
  id: string
): Promise<MediaActionResult> {
  await assertAdmin();

  if (!UUID_REGEX.test(id)) {
    return { ok: false, error: "Invalid asset identifier." };
  }

  const supabase = await createServerSupabaseClient();
  const { data: asset, error: fetchError } = await supabase
    .from("media_assets")
    .select("id, bucket_id, storage_path, status")
    .eq("id", id)
    .single();

  if (fetchError || !asset) {
    return { ok: false, error: "Media asset not found." };
  }

  if (asset.status === "published" || asset.bucket_id !== "portfolio-staging") {
    return {
      ok: false,
      error: "Only unreferenced staged draft assets can be deleted.",
    };
  }

  const referencedIds = await getReferencedMediaIds();
  if (referencedIds.has(asset.id)) {
    return {
      ok: false,
      error:
        "This asset is currently referenced by a portfolio record or draft and cannot be deleted.",
    };
  }

  const { error: storageError } = await supabase.storage
    .from(asset.bucket_id)
    .remove([asset.storage_path]);

  if (storageError) {
    return {
      ok: false,
      error: `Storage deletion failed: ${storageError.message}`,
    };
  }

  const { error: dbError } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", asset.id)
    .eq("status", "draft")
    .eq("bucket_id", "portfolio-staging");

  if (dbError) {
    return {
      ok: false,
      error: `Storage object was removed, but database record deletion failed: ${dbError.message}`,
    };
  }

  revalidatePath("/admin/media");
  revalidatePath("/admin");
  return { ok: true };
}
