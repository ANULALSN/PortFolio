import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

export const instant = false;

async function SettingsModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — SETTINGS"
      titlePrefix="Site "
      titleItalic="Settings"
      description="Configure availability badge, contact email, social links, résumé document, and footer copy."
      upcomingCapabilities={[
        "Toggle availability status (`Available` badge in `FloatingNav`)",
        "Update contact email, social links, and footer text (`site_settings`)",
        "Link published résumé PDF for controlled visitor downloads",
      ]}
    />
  );
}

export default function StudioSettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsModuleContent />
    </Suspense>
  );
}
