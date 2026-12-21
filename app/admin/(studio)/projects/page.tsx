import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

export const instant = false;

async function ProjectsModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — PROJECTS"
      titlePrefix="Selected "
      titleItalic="Work"
      description="Manage featured and grid projects, case study copy, tags, links, and staged thumbnail previews."
      upcomingCapabilities={[
        "Create, edit, and reorder `projects` with draft/published isolation",
        "Featured bento card toggle and accent tone configuration",
        "Safe thumbnail staging via `portfolio-staging`",
      ]}
    />
  );
}

export default function StudioProjectsPage() {
  return (
    <Suspense fallback={null}>
      <ProjectsModuleContent />
    </Suspense>
  );
}
