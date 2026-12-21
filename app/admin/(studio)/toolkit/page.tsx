import { Suspense } from "react";
import { ToolkitEditorClient } from "@/components/admin/ToolkitEditorClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { listMediaAssets } from "@/lib/studio/media";
import { getToolkitEditorData } from "@/lib/studio/toolkit";

export const instant = false;

async function ToolkitManagerContent() {
  await requireAdmin();
  const [initialData, imageAssets] = await Promise.all([
    getToolkitEditorData(),
    listMediaAssets({ filter: "images" }),
  ]);

  return (
    <ToolkitEditorClient
      initialData={initialData}
      imageAssets={imageAssets}
    />
  );
}

export default function StudioToolkitPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — TOOLKIT</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Tools & "
          italicAccent="Exploration"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Organize toolkit categories, controlled technology icons, and the
          &quot;In Practice&quot; spotlight privately in drafts.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading toolkit...
            </p>
          </GlassSurface>
        }
      >
        <ToolkitManagerContent />
      </Suspense>
    </div>
  );
}
