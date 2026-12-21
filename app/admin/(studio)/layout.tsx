import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { StudioShell } from "@/components/admin/StudioShell";
import { PaperTextureLayer } from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";

export const instant = false;

export const metadata: Metadata = {
  title: "Studio — Anulal",
  robots: { index: false, follow: false },
};

async function ProtectedStudioGate({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return <StudioShell ownerEmail={admin.email}>{children}</StudioShell>;
}

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <PaperTextureLayer />
      <Suspense
        fallback={
          <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading Studio...
            </p>
          </div>
        }
      >
        <ProtectedStudioGate>{children}</ProtectedStudioGate>
      </Suspense>
    </div>
  );
}
