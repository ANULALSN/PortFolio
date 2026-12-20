import { NextResponse } from "next/server";
import { assertAdmin } from "@/lib/auth/admin";
import {
  isMediaAssetKind,
  STAGING_MAX_BYTES,
  validateUploadFile,
} from "@/lib/studio/media-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

export async function POST(request: Request) {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return NextResponse.json(
      { error: "Unauthorized: administrator access required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const kindEntry = formData.get("assetKind");
    const altEntry = formData.get("altText");

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "No file provided." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (fileEntry.size > STAGING_MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10 MB staging bucket limit." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const rawKind = typeof kindEntry === "string" ? kindEntry.trim() : "image";
    if (!isMediaAssetKind(rawKind)) {
      return NextResponse.json(
        { error: "Invalid asset kind." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const altText =
      typeof altEntry === "string" && altEntry.trim().length > 0
        ? altEntry.trim().slice(0, 300)
        : null;

    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    const validated = validateUploadFile({
      fileName: fileEntry.name,
      declaredMime: fileEntry.type,
      bytes,
      assetKind: rawKind,
    });

    const supabase = await createServerSupabaseClient();

    const { error: uploadError } = await supabase.storage
      .from("portfolio-staging")
      .upload(validated.storagePath, bytes, {
        contentType: validated.mimeType,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("media_assets")
      .insert({
        bucket_id: "portfolio-staging",
        storage_path: validated.storagePath,
        file_name: validated.sanitizedFileName,
        mime_type: validated.mimeType,
        byte_size: validated.byteSize,
        asset_kind: rawKind,
        alt_text: altText,
        status: "draft",
        uploaded_by: admin.userId,
      })
      .select(
        "id, bucket_id, storage_path, file_name, mime_type, byte_size, asset_kind, alt_text, status, created_at, updated_at, published_at"
      )
      .single();

    if (insertError || !inserted) {
      // Recover by removing the staged object so no orphan file remains.
      await supabase.storage
        .from("portfolio-staging")
        .remove([validated.storagePath]);

      return NextResponse.json(
        {
          error: `Database record creation failed: ${insertError?.message ?? "Unknown error"}`,
        },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const { data: signed } = await supabase.storage
      .from("portfolio-staging")
      .createSignedUrl(validated.storagePath, 120);

    return NextResponse.json(
      {
        asset: {
          id: inserted.id,
          bucketId: inserted.bucket_id,
          storagePath: inserted.storage_path,
          fileName: inserted.file_name,
          mimeType: inserted.mime_type,
          byteSize: inserted.byte_size,
          assetKind: inserted.asset_kind,
          altText: inserted.alt_text,
          status: inserted.status,
          createdAt: inserted.created_at,
          updatedAt: inserted.updated_at,
          publishedAt: inserted.published_at,
          isReferenced: false,
          previewUrl: signed?.signedUrl ?? null,
        },
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected upload error.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
