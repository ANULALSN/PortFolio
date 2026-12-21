import { Suspense } from "react";
import { SettingsEditorClient } from "@/components/admin/SettingsEditorClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { listMediaAssets } from "@/lib/studio/media";
import { getSettingsEditorData } from "@/lib/studio/settings";

export const instant = false;

async function SettingsManagerContent() {
  await requireAdmin();
  const [initialData, documentAssets] = await Promise.all([
    getSettingsEditorData(),
    listMediaAssets({ filter: "documents" }),
  ]);

  return (
    <SettingsEditorClient
      initialData={initialData}
      documentAssets={documentAssets}
    />
  );
}

export default function StudioSettingsPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — SETTINGS</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Site "
          italicAccent="Settings"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Configure navigation availability, anchor links, and global résumé
          attachment in drafts.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading site settings...
            </p>
          </GlassSurface>
        }
      >
        <SettingsManagerContent />
      </Suspense>
    </div>
  );
}
