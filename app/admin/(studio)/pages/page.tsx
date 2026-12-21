import { Suspense } from "react";
import { PagesEditorClient } from "@/components/admin/PagesEditorClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { listMediaAssets } from "@/lib/studio/media";
import { getPagesEditorData } from "@/lib/studio/pages";

export const instant = false;

async function PagesEditorContent() {
  await requireAdmin();
  const [initialData, mediaAssets] = await Promise.all([
    getPagesEditorData(),
    listMediaAssets(),
  ]);

  return (
    <PagesEditorClient initialData={initialData} mediaAssets={mediaAssets} />
  );
}

export default function StudioPagesPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — PAGES</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Portfolio "
          italicAccent="Pages"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Edit Hero, About, Contact, and Footer copy privately in drafts without
          altering the live portfolio.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading page editors...
            </p>
          </GlassSurface>
        }
      >
        <PagesEditorContent />
      </Suspense>
    </div>
  );
}
