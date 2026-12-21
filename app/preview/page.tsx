import type { Metadata } from "next";
import { Suspense } from "react";
import { PreviewToolbar } from "@/components/admin/PreviewToolbar";
import { PortfolioPageView } from "@/components/portfolio/PortfolioPageView";
import { PaperTextureLayer } from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { getPreviewPortfolioData } from "@/lib/studio/preview";

export const instant = false;

export const metadata: Metadata = {
  title: "Draft Preview — Anulal",
  robots: { index: false, follow: false },
};

async function PreviewContent() {
  await requireAdmin();
  const preview = await getPreviewPortfolioData();

  return (
    <>
      <PortfolioPageView data={preview.data} includeDrafts />
      <PreviewToolbar pendingDraftsCount={preview.pendingDraftsCount} />
    </>
  );
}

export default function PortfolioPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="relative flex min-h-screen items-center justify-center px-6">
          <PaperTextureLayer />
          <p className="relative z-10 font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Loading draft preview...
          </p>
        </div>
      }
    >
      <PreviewContent />
    </Suspense>
  );
}
