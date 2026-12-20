import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
  PaperTextureLayer,
} from "@/components/primitives";
import { getVerifiedAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Admin Sign In — Anulal",
  robots: { index: false, follow: false },
};

interface AdminLoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function AdminLoginContent({ searchParams }: AdminLoginPageProps) {
  const admin = await getVerifiedAdmin();
  if (admin) {
    redirect("/admin");
  }

  const params = await searchParams;
  const initialError =
    params.error === "unauthorized"
      ? "Administrator authorization is required to access that page."
      : null;

  return <LoginForm nextPath={params.next} initialError={initialError} />;
}

export default function AdminLoginPage({ searchParams }: AdminLoginPageProps) {
  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 py-16">
      <PaperTextureLayer />

      <div className="relative z-10 w-full max-w-[460px] space-y-6">
        <div className="space-y-3 text-center">
          <ChapterLabel tone="graphite">ADMINISTRATION</ChapterLabel>
          <EditorialHeading
            as="h1"
            prefix="Owner "
            italicAccent="Sign in"
            suffix="."
          />
          <p className="font-sans text-[15px] leading-relaxed text-[var(--color-graphite)]">
            Private access for portfolio content and publishing.
          </p>
        </div>

        <GlassSurface
          variant="frosted"
          radius="xl"
          glow="sage"
          surfaceClassName="!p-8 sm:!p-10"
        >
          <Suspense
            fallback={
              <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                Checking session...
              </div>
            }
          >
            <AdminLoginContent searchParams={searchParams} />
          </Suspense>
        </GlassSurface>

        <div className="text-center">
          <Link
            href="/"
            className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)] transition-colors hover:text-[var(--color-ink)]"
          >
            ← Back to portfolio
          </Link>
        </div>
      </div>
    </main>
  );
}
