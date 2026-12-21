import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

export const instant = false;

async function ToolkitModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — TOOLKIT"
      titlePrefix="Tools & "
      titleItalic="Exploration"
      description="Organize toolkit categories, technology items, and the 'In Practice' spotlight."
      upcomingCapabilities={[
        "Manage `toolkit_categories` and nested `toolkit_items`",
        "Update the `current_explorations` spotlight card",
        "Parent-category visibility and publication enforcement",
      ]}
    />
  );
}

export default function StudioToolkitPage() {
  return (
    <Suspense fallback={null}>
      <ToolkitModuleContent />
    </Suspense>
  );
}
