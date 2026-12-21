import { Suspense } from "react";
import { MediaLibraryClient } from "@/components/admin/MediaLibraryClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { listMediaAssets } from "@/lib/studio/media";

export const instant = false;

async function MediaLibraryContent() {
  await requireAdmin();
  const assets = await listMediaAssets();
  return <MediaLibraryClient initialAssets={assets} />;
}

export default function StudioMediaPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — MEDIA LIBRARY</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Media & "
          italicAccent="Documents"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Stage images (up to 5 MB for public use) and PDFs privately before
          publishing.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading media library...
            </p>
          </GlassSurface>
        }
      >
        <MediaLibraryContent />
      </Suspense>
    </div>
  );
}
