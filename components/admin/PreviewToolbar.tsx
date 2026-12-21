import { ArrowLeft, Eye } from "lucide-react";
import Link from "next/link";
import { GlassSurface } from "@/components/primitives";

interface PreviewToolbarProps {
  pendingDraftsCount: number;
}

/**
 * Minimal, visually separate floating Studio preview toolbar.
 * Communicates draft-only preview scope and provides one-click return to Studio.
 */
export function PreviewToolbar({ pendingDraftsCount }: PreviewToolbarProps) {
  return (
    <aside
      aria-label="Preview controls"
      className="fixed bottom-4 right-4 z-50 max-w-[calc(100vw-2rem)]"
    >
      <GlassSurface
        variant="frosted"
        radius="md"
        className="shadow-[var(--shadow-nav)]"
        surfaceClassName="!bg-[rgba(244,241,236,0.9)] !px-4 !py-3"
      >
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[var(--color-vermilion)]"
            />
            <Eye
              className="h-3.5 w-3.5 text-[var(--color-ink)]"
              strokeWidth={1.75}
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
              Preview Mode
            </span>
          </div>

          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] ${
              pendingDraftsCount > 0
                ? "bg-[var(--color-vermilion)]/15 text-[var(--color-vermilion)]"
                : "bg-[var(--color-sage)]/25 text-[var(--color-ink)]"
            }`}
          >
            {pendingDraftsCount > 0
              ? `${pendingDraftsCount} unpublished ${pendingDraftsCount === 1 ? "draft" : "drafts"}`
              : "No pending drafts"}
          </span>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 font-sans text-[12px] font-medium text-white transition-colors hover:bg-[var(--color-vermilion)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Return to Studio</span>
          </Link>
        </div>

        <p className="mt-1.5 font-sans text-[11px] text-[var(--color-graphite)]">
          Showing saved drafts only. Unsaved editor changes are not included.
        </p>
      </GlassSurface>
    </aside>
  );
}
