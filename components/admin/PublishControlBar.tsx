"use client";

import { CheckCircle2, ExternalLink, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SecondaryButton } from "@/components/primitives";

interface PublishControlBarProps {
  isPublished: boolean;
  hasDraft: boolean;
  isDirty: boolean;
  isPending: boolean;
  scopeNotice?: string;
  onPublish: () => void;
}

/**
 * Reusable Paper & Glass individual-entity publication bar.
 * Prevents publishing unsaved editor changes, surfaces shared-scope notices
 * (e.g. Contact + Footer site_settings), and requires explicit confirmation.
 */
export function PublishControlBar({
  isPublished,
  hasDraft,
  isDirty,
  isPending,
  scopeNotice,
  onPublish,
}: PublishControlBarProps) {
  const [confirming, setConfirming] = useState(false);

  const canPublish = hasDraft && !isDirty && !isPending;

  return (
    <div className="rounded-[18px] border border-[var(--color-divider)] bg-white/45 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${
              isPublished
                ? "bg-[var(--color-sage)]/25 text-[var(--color-ink)]"
                : "border border-[var(--color-divider)] bg-white/75 text-[var(--color-graphite)]"
            }`}
          >
            {isPublished ? (
              <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
            ) : null}
            {isPublished ? "Published" : "Unpublished"}
          </span>

          {hasDraft ? (
            <span className="rounded-full bg-[var(--color-vermilion)]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-vermilion)]">
              Saved draft ready
            </span>
          ) : null}

          {isDirty ? (
            <span className="font-sans text-[12px] text-[var(--color-vermilion)]">
              Save draft before publishing.
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/preview"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-divider)] bg-white/65 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-ink)] transition-colors hover:bg-white"
          >
            <span>Preview</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
          </Link>

          {!confirming ? (
            <SecondaryButton
              type="button"
              disabled={!canPublish}
              onClick={() => setConfirming(true)}
              className="!px-4 !py-1.5 !text-[12px] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <UploadCloud className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Publish</span>
            </SecondaryButton>
          ) : null}
        </div>
      </div>

      {confirming ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-2.5">
          <p className="font-sans text-[12px] text-[var(--color-ink)]">
            {scopeNotice ??
              "Publish this saved draft to the live database record?"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isPending || isDirty}
              onClick={() => {
                setConfirming(false);
                onPublish();
              }}
              className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white hover:opacity-90 disabled:opacity-50"
            >
              {isPending ? "Publishing..." : "Confirm Publish"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => setConfirming(false)}
              className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-ink)]"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
