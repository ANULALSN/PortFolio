import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/admin/actions";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
  PaperTextureLayer,
  SecondaryButton,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Admin — Anulal",
  robots: { index: false, follow: false },
};

async function AdminSessionContent() {
  const admin = await requireAdmin();

  return (
    <GlassSurface
      variant="frosted"
      radius="xl"
      glow="vermilion"
      surfaceClassName="!p-8 sm:!p-10 space-y-6"
    >
      <div className="space-y-1">
        <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
          Authorized Owner
        </p>
        <p className="font-sans text-[16px] text-[var(--color-ink)]">
          {admin.email}
        </p>
      </div>

      <p className="font-sans text-[15px] leading-relaxed text-[var(--color-graphite)]">
        Authentication and server-side owner verification are active. The full
        content management dashboard will be built in Phase 4C.
      </p>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <form action={signOutAction}>
          <SecondaryButton type="submit" className="!py-3 !px-6 !text-[15px]">
            Sign out
          </SecondaryButton>
        </form>
        <Link
          href="/"
          className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)] transition-colors hover:text-[var(--color-ink)]"
        >
          View public portfolio →
        </Link>
      </div>
    </GlassSurface>
  );
}

export default function AdminHomePage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 py-16">
      <PaperTextureLayer />

      <div className="relative z-10 w-full max-w-[560px] space-y-6">
        <div className="space-y-2">
          <ChapterLabel tone="graphite">ADMINISTRATION</ChapterLabel>
          <EditorialHeading
            as="h1"
            prefix="Owner "
            italicAccent="Session"
            suffix=" Active."
          />
        </div>

        <Suspense
          fallback={
            <GlassSurface
              variant="frosted"
              radius="xl"
              surfaceClassName="!p-8 sm:!p-10"
            >
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                Verifying session...
              </p>
            </GlassSurface>
          }
        >
          <AdminSessionContent />
        </Suspense>
      </div>
    </main>
  );
}
