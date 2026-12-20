import { Suspense } from "react";
import { StudioModulePlaceholder } from "@/components/admin/StudioModulePlaceholder";
import { requireAdmin } from "@/lib/auth/admin";

async function MediaModuleContent() {
  await requireAdmin();
  return (
    <StudioModulePlaceholder
      eyebrow="STUDIO — MEDIA LIBRARY"
      titlePrefix="Media & "
      titleItalic="Documents"
      description="Upload staged images, certificates, and downloadable résumé PDFs with controlled publication."
      upcomingCapabilities={[
        "Private staging uploads (`portfolio-staging`) before publication",
        "Promote public raster images to `portfolio-media`",
        "Manage private résumé and certificate PDFs in `portfolio-documents`",
      ]}
    />
  );
}

export default function StudioMediaPage() {
  return (
    <Suspense fallback={null}>
      <MediaModuleContent />
    </Suspense>
  );
}
