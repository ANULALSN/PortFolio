import { NextResponse } from "next/server";
import { assertAdmin } from "@/lib/auth/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await assertAdmin();
  } catch {
    return NextResponse.json(
      { error: "Unauthorized: administrator access required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "Invalid asset ID." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: asset, error } = await supabase
    .from("media_assets")
    .select("id, bucket_id, storage_path, status")
    .eq("id", id)
    .single();

  if (error || !asset) {
    return NextResponse.json(
      { error: "Asset not found." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  if (asset.bucket_id === "portfolio-media" && asset.status === "published") {
    const { data: pub } = supabase.storage
      .from("portfolio-media")
      .getPublicUrl(asset.storage_path);
    return NextResponse.json(
      { url: pub.publicUrl },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(asset.bucket_id)
    .createSignedUrl(asset.storage_path, 120);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Failed to generate signed preview URL." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    { url: signed.signedUrl },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
