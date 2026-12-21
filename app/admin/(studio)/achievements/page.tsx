import { Suspense } from "react";
import { AchievementsEditorClient } from "@/components/admin/AchievementsEditorClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { getAchievementsEditorData } from "@/lib/studio/achievements";
import { listMediaAssets } from "@/lib/studio/media";

export const instant = false;

async function AchievementsManagerContent() {
  await requireAdmin();
  const [initialAchievements, documentAssets] = await Promise.all([
    getAchievementsEditorData(),
    listMediaAssets({ filter: "documents" }),
  ]);

  return (
    <AchievementsEditorClient
      initialAchievements={initialAchievements}
      documentAssets={documentAssets}
    />
  );
}

export default function StudioAchievementsPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — ACHIEVEMENTS</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Moments & "
          italicAccent="Recognition"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Manage awards, certifications, private certificate PDFs, and display
          order without altering the live portfolio.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading achievements...
            </p>
          </GlassSurface>
        }
      >
        <AchievementsManagerContent />
      </Suspense>
    </div>
  );
}
