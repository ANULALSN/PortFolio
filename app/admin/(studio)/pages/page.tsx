import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

async function PagesModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — PAGES"
      titlePrefix="Portfolio "
      titleItalic="Pages"
      description="Reorder chapters, toggle section visibility, and edit Hero, About, and Contact copy with draft preview."
      upcomingCapabilities={[
        "Reorderable chapter blocks (`portfolio_sections`) with visibility toggles",
        "Private draft editing via `content_drafts` without altering live `/`",
        "Explicit publish and discard workflows",
      ]}
    />
  );
}

export default function StudioPagesPage() {
  return (
    <Suspense fallback={null}>
      <PagesModuleContent />
    </Suspense>
  );
}
