import crypto from "node:crypto";

export const MEDIA_ASSET_KINDS = [
  "image",
  "document",
  "resume",
  "certificate",
  "thumbnail",
  "illustration",
] as const;

export type MediaAssetKind = (typeof MEDIA_ASSET_KINDS)[number];

export const STAGING_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (portfolio-staging & portfolio-documents)
export const PUBLIC_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (portfolio-media publication limit)

export type AllowedMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "application/pdf";

const ALLOWED_EXTENSIONS_BY_MIME: Record<AllowedMimeType, readonly string[]> = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

export interface ValidatedUploadResult {
  mimeType: AllowedMimeType;
  sanitizedFileName: string;
  storagePath: string;
  byteSize: number;
}

/**
 * Verifies magic-byte file signature so renamed executables, SVGs, or HTML
 * cannot spoof an allowed raster image or PDF MIME type.
 */
export function detectSignatureMimeType(
  bytes: Uint8Array
): AllowedMimeType | null {
  if (bytes.length < 12) {
    // PDF header is 5 bytes (%PDF-), check PDF first if >= 5 bytes
    if (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    ) {
      return "application/pdf";
    }
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // PDF: "%PDF-"
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return "application/pdf";
  }

  return null;
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "file";
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 96) || "asset";
}

export function isMediaAssetKind(value: string): value is MediaAssetKind {
  return (MEDIA_ASSET_KINDS as readonly string[]).includes(value);
}

/**
 * Validates file signature, declared MIME type, file extension, and bucket
 * size limits server-side before uploading to `portfolio-staging`.
 */
export function validateUploadFile(params: {
  fileName: string;
  declaredMime: string;
  bytes: Uint8Array;
  assetKind: MediaAssetKind;
}): ValidatedUploadResult {
  const { fileName, declaredMime, bytes, assetKind } = params;

  if (bytes.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }

  const normalizedDeclared = declaredMime.trim().toLowerCase();
  if (
    normalizedDeclared === "image/svg+xml" ||
    fileName.trim().toLowerCase().endsWith(".svg")
  ) {
    throw new Error(
      "SVG files are not permitted. Please upload PNG, JPEG, WEBP, or PDF."
    );
  }

  const signatureMime = detectSignatureMimeType(bytes);
  if (!signatureMime) {
    throw new Error(
      "Unsupported or unrecognized file signature. Allowed formats: PNG, JPEG, WEBP, and PDF."
    );
  }

  if (normalizedDeclared && normalizedDeclared !== signatureMime) {
    throw new Error(
      `File content (${signatureMime}) does not match declared type (${normalizedDeclared}).`
    );
  }

  const sanitizedFileName = sanitizeFileName(fileName);
  const validExts = ALLOWED_EXTENSIONS_BY_MIME[signatureMime];
  const hasValidExt = validExts.some((ext) =>
    sanitizedFileName.endsWith(ext)
  );
  if (!hasValidExt) {
    throw new Error(
      `File extension does not match detected format (${signatureMime}).`
    );
  }

  const isRasterImage = signatureMime !== "application/pdf";
  const isDocumentKind =
    assetKind === "document" ||
    assetKind === "resume" ||
    assetKind === "certificate";

  if (isRasterImage && !isDocumentKind && bytes.byteLength > PUBLIC_IMAGE_MAX_BYTES) {
    throw new Error(
      "Public raster images must be 5 MB or smaller to meet portfolio-media publication limits."
    );
  }

  if (bytes.byteLength > STAGING_MAX_BYTES) {
    throw new Error("File exceeds the 10 MB staging bucket limit.");
  }

  const storagePath = `${assetKind}/${crypto.randomUUID()}-${sanitizedFileName}`;

  return {
    mimeType: signatureMime,
    sanitizedFileName,
    storagePath,
    byteSize: bytes.byteLength,
  };
}
