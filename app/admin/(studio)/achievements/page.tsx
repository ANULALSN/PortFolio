import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

export const instant = false;

async function AchievementsModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — ACHIEVEMENTS"
      titlePrefix="Moments & "
      titleItalic="Recognition"
      description="Curate awards, certifications, academic milestones, and private certificate documents."
      upcomingCapabilities={[
        "Manage featured award card and recognition grid (`achievements`)",
        "Attach private certificate PDFs via `portfolio-documents`",
        "Draft edits and controlled publishing",
      ]}
    />
  );
}

export default function StudioAchievementsPage() {
  return (
    <Suspense fallback={null}>
      <AchievementsModuleContent />
    </Suspense>
  );
}
