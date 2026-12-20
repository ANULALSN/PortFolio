"use client";

import {
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  deleteMediaAssetAction,
  updateMediaMetadataAction,
} from "@/app/admin/(studio)/media/actions";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type { MediaAssetItem, MediaFilter } from "@/lib/studio/media";
import {
  MEDIA_ASSET_KINDS,
  PUBLIC_IMAGE_MAX_BYTES,
  STAGING_MAX_BYTES,
  type MediaAssetKind,
} from "@/lib/studio/media-validation";

interface MediaLibraryClientProps {
  initialAssets: MediaAssetItem[];
}

const FILTERS: { id: MediaFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "images", label: "Images" },
  { id: "documents", label: "Documents" },
  { id: "draft", label: "Draft" },
  { id: "published", label: "Published" },
];

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryClient({ initialAssets }: MediaLibraryClientProps) {
  const [assets, setAssets] = useState<MediaAssetItem[]>(initialAssets);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MediaFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialAssets[0]?.id ?? null
  );

  // Upload state
  const [showUpload, setShowUpload] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [uploadKind, setUploadKind] = useState<MediaAssetKind>("image");
  const [uploadAlt, setUploadAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Feedback & detail editing
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((asset) => {
      if (filter === "images" && !asset.mimeType.startsWith("image/")) {
        return false;
      }
      if (filter === "documents" && asset.mimeType !== "application/pdf") {
        return false;
      }
      if (filter === "draft" && asset.status !== "draft") {
        return false;
      }
      if (filter === "published" && asset.status !== "published") {
        return false;
      }
      if (!q) return true;
      return (
        asset.fileName.toLowerCase().includes(q) ||
        (asset.altText ?? "").toLowerCase().includes(q) ||
        asset.assetKind.toLowerCase().includes(q)
      );
    });
  }, [assets, filter, search]);

  const selectedAsset = useMemo(
    () =>
      filteredAssets.find((a) => a.id === selectedId) ??
      assets.find((a) => a.id === selectedId) ??
      null,
    [assets, filteredAssets, selectedId]
  );

  const [editAlt, setEditAlt] = useState<string>(
    selectedAsset?.altText ?? ""
  );
  const [editKind, setEditKind] = useState<MediaAssetKind>(
    selectedAsset?.assetKind ?? "image"
  );

  const selectAsset = (asset: MediaAssetItem) => {
    setSelectedId(asset.id);
    setEditAlt(asset.altText ?? "");
    setEditKind(asset.assetKind);
    setConfirmDeleteId(null);
  };

  const handleFilePicked = (file: File | null) => {
    setFeedback(null);
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (file.type === "image/svg+xml" || lower.endsWith(".svg")) {
      setFeedback({
        type: "error",
        text: "SVG files are not permitted. Upload PNG, JPEG, WEBP, or PDF.",
      });
      return;
    }

    if (file.type === "application/pdf" || lower.endsWith(".pdf")) {
      setUploadKind((prev) =>
        prev === "resume" || prev === "certificate" ? prev : "document"
      );
    }

    if (file.size > STAGING_MAX_BYTES) {
      setFeedback({
        type: "error",
        text: "File exceeds the 10 MB staging limit.",
      });
      return;
    }

    if (
      file.type !== "application/pdf" &&
      !lower.endsWith(".pdf") &&
      file.size > PUBLIC_IMAGE_MAX_BYTES
    ) {
      setFeedback({
        type: "error",
        text: "Public raster images must be 5 MB or smaller.",
      });
      return;
    }

    setStagedFile(file);
    setShowUpload(true);
  };

  const handleUploadSubmit = () => {
    if (!stagedFile || uploading) return;
    setUploading(true);
    setUploadProgress(0);
    setFeedback(null);

    const formData = new FormData();
    formData.append("file", stagedFile);
    formData.append("assetKind", uploadKind);
    formData.append("altText", uploadAlt.trim());

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploading(false);
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          asset?: MediaAssetItem;
          error?: string;
        };

        if (xhr.status >= 200 && xhr.status < 300 && parsed.asset) {
          const created = parsed.asset;
          setAssets((prev) => [created, ...prev]);
          selectAsset(created);
          setStagedFile(null);
          setUploadAlt("");
          setUploadProgress(0);
          setShowUpload(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
          setFeedback({
            type: "success",
            text: `Staged "${created.fileName}" in portfolio-staging.`,
          });
        } else {
          setFeedback({
            type: "error",
            text: parsed.error ?? "Upload failed.",
          });
        }
      } catch {
        setFeedback({
          type: "error",
          text: "Unexpected response from upload endpoint.",
        });
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setFeedback({
        type: "error",
        text: "Network error while uploading file.",
      });
    };

    xhr.send(formData);
  };

  const handleSaveMetadata = () => {
    if (!selectedAsset || isPending) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateMediaMetadataAction({
        id: selectedAsset.id,
        altText: editAlt,
        assetKind: editKind,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Update failed." });
        return;
      }
      setAssets((prev) =>
        prev.map((a) =>
          a.id === selectedAsset.id
            ? {
                ...a,
                altText: editAlt.trim() || null,
                assetKind: editKind,
              }
            : a
        )
      );
      setFeedback({ type: "success", text: "Metadata saved." });
    });
  };

  const handleDeleteAsset = (asset: MediaAssetItem) => {
    if (isPending) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMediaAssetAction(asset.id);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Delete failed." });
        setConfirmDeleteId(null);
        return;
      }
      const remaining = assets.filter((a) => a.id !== asset.id);
      setAssets(remaining);
      setConfirmDeleteId(null);
      if (selectedId === asset.id) {
        const next = remaining[0] ?? null;
        setSelectedId(next?.id ?? null);
        setEditAlt(next?.altText ?? "");
        setEditKind(next?.assetKind ?? "image");
      }
      setFeedback({
        type: "success",
        text: `Removed staged asset "${asset.fileName}".`,
      });
    });
  };

  const handleOpenSignedPreview = async (assetId: string) => {
    try {
      const res = await fetch(`/api/admin/media/${assetId}/preview`, {
        cache: "no-store",
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setFeedback({
          type: "error",
          text: json.error ?? "Could not generate signed preview URL.",
        });
        return;
      }
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to fetch signed preview URL.",
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <GlassSurface
        variant="frosted"
        radius="lg"
        surfaceClassName="!p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-[280px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-graphite)]"
              strokeWidth={1.65}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or alt text..."
              className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/60 py-2 pl-9 pr-3 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`cursor-pointer rounded-[var(--radius-pill)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                    active
                      ? "bg-[var(--color-ink)] text-white"
                      : "bg-white/45 text-[var(--color-graphite)] hover:bg-white/75 hover:text-[var(--color-ink)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <PrimaryButton
          type="button"
          onClick={() => setShowUpload((prev) => !prev)}
          className="!px-5 !py-2.5 !text-[14px] shrink-0"
        >
          <Upload className="h-4 w-4" strokeWidth={1.75} />
          <span>{showUpload ? "Close Upload" : "Upload Asset"}</span>
        </PrimaryButton>
      </GlassSurface>

      {/* Feedback banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between rounded-[14px] border px-4 py-3 font-sans text-[14px] ${
            feedback.type === "error"
              ? "border-[var(--color-vermilion)]/35 bg-[var(--color-vermilion)]/10 text-[var(--color-ink)]"
              : "border-[var(--color-sage)]/50 bg-[var(--color-sage)]/20 text-[var(--color-ink)]"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="cursor-pointer p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Upload Dropzone */}
      {showUpload ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-5 sm:!p-6 space-y-4"
        >
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const dropped = e.dataTransfer.files?.[0] ?? null;
              handleFilePicked(dropped);
            }}
            className={`rounded-[18px] border border-dashed p-6 text-center transition-colors ${
              isDragging
                ? "border-[var(--color-vermilion)] bg-white/75"
                : "border-[var(--color-divider)] bg-white/40"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            <p className="font-serif text-[22px] text-[var(--color-ink)]">
              {stagedFile ? stagedFile.name : "Drop an image or PDF here"}
            </p>
            <p className="mt-1 font-sans text-[13px] text-[var(--color-graphite)]">
              PNG, JPEG, WEBP (5 MB public image limit) · PDF (10 MB limit) ·
              Uploaded privately to staging
            </p>
            <div className="mt-4 flex justify-center">
              <SecondaryButton
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="!px-4 !py-2 !text-[13px]"
              >
                {stagedFile ? "Choose another file" : "Select file"}
              </SecondaryButton>
            </div>
          </div>

          {stagedFile ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                  Asset Kind
                </label>
                <select
                  value={uploadKind}
                  disabled={uploading}
                  onChange={(e) =>
                    setUploadKind(e.target.value as MediaAssetKind)
                  }
                  className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/70 px-3 py-2.5 font-sans text-[14px] text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none"
                >
                  {MEDIA_ASSET_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {kind}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                  Alternative Text
                </label>
                <input
                  type="text"
                  value={uploadAlt}
                  disabled={uploading}
                  onChange={(e) => setUploadAlt(e.target.value)}
                  placeholder="Describe this asset..."
                  className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/70 px-3 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
                />
              </div>

              <PrimaryButton
                type="button"
                disabled={uploading}
                onClick={handleUploadSubmit}
                className="w-full !py-2.5 !text-[14px] disabled:opacity-60"
              >
                {uploading
                  ? `Uploading ${uploadProgress}%...`
                  : "Upload to Staging"}
              </PrimaryButton>
            </div>
          ) : null}

          {uploading ? (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/60">
              <div
                className="h-full bg-[var(--color-vermilion)] transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          ) : null}
        </GlassSurface>
      ) : null}

      {/* Main Content: Asset Grid + Detail Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {filteredAssets.length === 0 ? (
            <GlassSurface
              variant="frosted"
              radius="lg"
              surfaceClassName="!p-10 text-center space-y-2"
            >
              <p className="font-serif text-[24px] text-[var(--color-ink)]">
                No assets yet.
              </p>
              <p className="font-sans text-[14px] text-[var(--color-graphite)]">
                Upload raster images or PDF documents to stage them privately.
              </p>
            </GlassSurface>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredAssets.map((asset) => {
                const isSelected = asset.id === selectedAsset?.id;
                const isPdf = asset.mimeType === "application/pdf";
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => selectAsset(asset)}
                    className={`group cursor-pointer rounded-[22px] border p-3 text-left transition-all ${
                      isSelected
                        ? "border-[var(--color-vermilion)] bg-white/75"
                        : "border-white/65 bg-white/35 hover:bg-white/60"
                    } backdrop-blur-[28px]`}
                  >
                    <div className="relative mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[14px] bg-[var(--color-canvas)]/70">
                      {!isPdf && asset.previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.previewUrl}
                          alt={asset.altText ?? asset.fileName}
                          className="h-full w-full object-cover"
                        />
                      ) : isPdf ? (
                        <FileText
                          className="h-9 w-9 text-[var(--color-vermilion)]"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <ImageIcon
                          className="h-9 w-9 text-[var(--color-graphite)]"
                          strokeWidth={1.5}
                        />
                      )}

                      <span
                        className={`absolute left-2.5 top-2.5 rounded-[var(--radius-pill)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${
                          asset.status === "published"
                            ? "bg-[var(--color-vermilion)] text-white"
                            : "bg-white/85 text-[var(--color-ink)]"
                        }`}
                      >
                        {asset.status}
                      </span>
                    </div>

                    <p className="truncate font-sans text-[14px] font-medium text-[var(--color-ink)]">
                      {asset.fileName}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                      {asset.assetKind} · {formatBytes(asset.byteSize)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-4">
          {selectedAsset ? (
            <GlassSurface
              variant="frosted"
              radius="lg"
              surfaceClassName="!p-5 space-y-4 lg:sticky lg:top-6"
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                  Asset Details
                </p>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                  {selectedAsset.bucketId}
                </span>
              </div>

              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[14px] border border-[var(--color-divider)] bg-[var(--color-canvas)]/70">
                {selectedAsset.mimeType !== "application/pdf" &&
                selectedAsset.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedAsset.previewUrl}
                    alt={selectedAsset.altText ?? selectedAsset.fileName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="space-y-2 p-4 text-center">
                    <FileText
                      className="mx-auto h-10 w-10 text-[var(--color-vermilion)]"
                      strokeWidth={1.5}
                    />
                    <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                      {selectedAsset.mimeType}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="break-all font-sans text-[14px] font-medium text-[var(--color-ink)]">
                  {selectedAsset.fileName}
                </p>
                <p className="font-mono text-[11px] text-[var(--color-graphite)]">
                  {selectedAsset.mimeType} · {formatBytes(selectedAsset.byteSize)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleOpenSignedPreview(selectedAsset.id)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[var(--color-divider)] bg-white/55 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)] transition-colors hover:bg-white/85"
              >
                <span>Open Signed Preview</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.65} />
              </button>

              <div className="space-y-3 border-t border-[var(--color-divider)] pt-4">
                <div className="space-y-1.5">
                  <label className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                    Asset Kind
                  </label>
                  <select
                    value={editKind}
                    disabled={isPending}
                    onChange={(e) =>
                      setEditKind(e.target.value as MediaAssetKind)
                    }
                    className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3 py-2 font-sans text-[14px] text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none"
                  >
                    {MEDIA_ASSET_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {kind}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                    Alternative Text
                  </label>
                  <textarea
                    rows={2}
                    value={editAlt}
                    disabled={isPending}
                    onChange={(e) => setEditAlt(e.target.value)}
                    placeholder="Describe this image or document..."
                    className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3 py-2 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
                  />
                </div>

                <PrimaryButton
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveMetadata}
                  className="w-full !py-2.5 !text-[14px] disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save Metadata"}
                </PrimaryButton>
              </div>

              <div className="border-t border-[var(--color-divider)] pt-4">
                {selectedAsset.status === "published" ||
                selectedAsset.isReferenced ? (
                  <p className="font-sans text-[12px] text-[var(--color-graphite)]">
                    {selectedAsset.status === "published"
                      ? "Published assets cannot be deleted directly."
                      : "Referenced by a portfolio record or draft."}
                  </p>
                ) : confirmDeleteId === selectedAsset.id ? (
                  <div className="space-y-2">
                    <p className="font-sans text-[13px] text-[var(--color-ink)]">
                      Permanently delete this staged file?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeleteAsset(selectedAsset)}
                        className="flex-1 cursor-pointer rounded-[12px] bg-[var(--color-vermilion)] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-white disabled:opacity-60"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setConfirmDeleteId(null)}
                        className="cursor-pointer rounded-[12px] border border-[var(--color-divider)] bg-white/55 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setConfirmDeleteId(selectedAsset.id)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-[var(--color-vermilion)]/35 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-vermilion)] transition-colors hover:bg-[var(--color-vermilion)]/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.65} />
                    <span>Delete Staged Asset</span>
                  </button>
                )}
              </div>
            </GlassSurface>
          ) : (
            <GlassSurface
              variant="frosted"
              radius="lg"
              surfaceClassName="!p-6 text-center"
            >
              <p className="font-sans text-[14px] text-[var(--color-graphite)]">
                Select an asset to inspect or edit metadata.
              </p>
            </GlassSurface>
          )}
        </div>
      </div>
    </div>
  );
}
