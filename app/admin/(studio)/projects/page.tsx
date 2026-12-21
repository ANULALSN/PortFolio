import { Suspense } from "react";
import { ProjectsEditorClient } from "@/components/admin/ProjectsEditorClient";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { listMediaAssets } from "@/lib/studio/media";
import { getProjectsEditorData } from "@/lib/studio/projects";

export const instant = false;

async function ProjectsManagerContent() {
  await requireAdmin();
  const [initialProjects, mediaAssets] = await Promise.all([
    getProjectsEditorData(),
    listMediaAssets({ filter: "images" }),
  ]);

  return (
    <ProjectsEditorClient
      initialProjects={initialProjects}
      mediaAssets={mediaAssets}
    />
  );
}

export default function StudioProjectsPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="space-y-1.5">
        <ChapterLabel tone="graphite">STUDIO — PROJECTS</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix="Selected "
          italicAccent="Work"
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="font-sans text-[15px] text-[var(--color-graphite)]">
          Manage project drafts, cover images, stack tags, and display order
          privately without altering the live portfolio.
        </p>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading projects...
            </p>
          </GlassSurface>
        }
      >
        <ProjectsManagerContent />
      </Suspense>
    </div>
  );
}
