"use client";

import { Check, FileText, Image as ImageIcon, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { GlassSurface } from "@/components/primitives";
import type { MediaAssetItem } from "@/lib/studio/media";
import type { MediaAssetKind } from "@/lib/studio/media-validation";

interface MediaAssetPickerProps {
  assets: MediaAssetItem[];
  acceptKinds?: MediaAssetKind[];
  acceptMimePrefix?: string;
  selectedId?: string | null;
  onSelect: (asset: MediaAssetItem) => void;
  onClose: () => void;
  title?: string;
}

/**
 * Reusable Paper & Glass asset picker for upcoming content editors.
 */
export function MediaAssetPicker({
  assets,
  acceptKinds,
  acceptMimePrefix,
  selectedId = null,
  onSelect,
  onClose,
  title = "Select Media Asset",
}: MediaAssetPickerProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (acceptMimePrefix && !asset.mimeType.startsWith(acceptMimePrefix)) {
        return false;
      }
      if (acceptKinds && acceptKinds.length > 0 && !acceptKinds.includes(asset.assetKind)) {
        return false;
      }
      if (!q) return true;
      return (
        asset.fileName.toLowerCase().includes(q) ||
        (asset.altText ?? "").toLowerCase().includes(q)
      );
    });
  }, [assets, acceptKinds, acceptMimePrefix, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-sm"
    >
      <GlassSurface
        variant="frosted"
        radius="xl"
        className="w-full max-w-[760px]"
        surfaceClassName="!bg-[rgba(244,241,236,0.92)] !p-6 space-y-4 max-h-[85vh] flex flex-col"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Media Library
            </p>
            <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close picker"
            className="cursor-pointer rounded-[10px] border border-[var(--color-divider)] bg-white/60 p-2 text-[var(--color-ink)] hover:bg-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-graphite)]"
            strokeWidth={1.65}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by filename or alt text..."
            className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/70 py-2.5 pl-10 pr-4 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-10 text-center font-sans text-[14px] text-[var(--color-graphite)]">
              No matching assets found.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filtered.map((asset) => {
                const isSelected = asset.id === selectedId;
                const isPdf = asset.mimeType === "application/pdf";
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => onSelect(asset)}
                    className={`group cursor-pointer rounded-[16px] border p-2.5 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--color-vermilion)] bg-white/85"
                        : "border-[var(--color-divider)] bg-white/55 hover:bg-white/85"
                    }`}
                  >
                    <div className="relative mb-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[10px] bg-[var(--color-canvas)]/70">
                      {!isPdf && asset.previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.previewUrl}
                          alt={asset.altText ?? asset.fileName}
                          className="h-full w-full object-cover"
                        />
                      ) : isPdf ? (
                        <FileText
                          className="h-7 w-7 text-[var(--color-vermilion)]"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <ImageIcon
                          className="h-7 w-7 text-[var(--color-graphite)]"
                          strokeWidth={1.5}
                        />
                      )}
                      {isSelected ? (
                        <span className="absolute right-2 top-2 rounded-full bg-[var(--color-vermilion)] p-1 text-white">
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                      {asset.fileName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                      {asset.assetKind} · {asset.status}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </GlassSurface>
    </div>
  );
}
