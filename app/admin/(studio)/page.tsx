import {
  ArrowRight,
  Award,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { getStudioOverviewStats } from "@/lib/studio/overview";

export const instant = false;

const CHAPTER_LINKS = [
  { index: "01", title: "Hero", note: "Opening statement & CTAs", href: "/admin/pages" },
  { index: "02", title: "About", note: "Story, stats & résumé", href: "/admin/pages" },
  { index: "03", title: "Selected Work", note: "Featured & grid projects", href: "/admin/projects" },
  { index: "04", title: "Achievements", note: "Awards & recognition", href: "/admin/achievements" },
  { index: "05", title: "Toolkit", note: "Categories, tools & spotlight", href: "/admin/toolkit" },
  { index: "06", title: "Contact", note: "Availability & email", href: "/admin/settings" },
] as const;

const QUICK_ACTIONS = [
  { label: "Manage Pages", href: "/admin/pages", icon: Layers },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Achievements", href: "/admin/achievements", icon: Award },
  { label: "Media Library", href: "/admin/media", icon: ImageIcon },
  { label: "Site Settings", href: "/admin/settings", icon: SlidersHorizontal },
] as const;

async function OverviewContent() {
  await requireAdmin();
  const stats = await getStudioOverviewStats();
  const isUnseeded =
    stats.projectsTotal === 0 &&
    stats.achievementsTotal === 0 &&
    stats.draftsCount === 0;

  return (
    <div className="space-y-5">
      {/* Live Database Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="vermilion"
          surfaceClassName="!p-5 space-y-1.5"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Projects
          </p>
          <p className="font-serif text-[36px] leading-none text-[var(--color-ink)]">
            {stats.projectsTotal}
          </p>
          <p className="font-sans text-[13px] text-[var(--color-graphite)]">
            {stats.projectsTotal === 0
              ? "No database projects yet"
              : `${stats.projectsPublished} published`}
          </p>
        </GlassSurface>

        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-5 space-y-1.5"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Achievements
          </p>
          <p className="font-serif text-[36px] leading-none text-[var(--color-ink)]">
            {stats.achievementsTotal}
          </p>
          <p className="font-sans text-[13px] text-[var(--color-graphite)]">
            {stats.achievementsTotal === 0
              ? "No database records yet"
              : `${stats.achievementsPublished} published`}
          </p>
        </GlassSurface>

        <GlassSurface
          variant="frosted"
          radius="lg"
          surfaceClassName="!p-5 space-y-1.5"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Drafts
            </p>
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                stats.draftsCount > 0
                  ? "bg-[var(--color-vermilion)]"
                  : "bg-[var(--color-sage)]"
              }`}
            />
          </div>
          <p className="font-serif text-[36px] leading-none text-[var(--color-ink)]">
            {stats.draftsCount}
          </p>
          <p className="font-sans text-[13px] text-[var(--color-graphite)]">
            {stats.draftsCount === 0
              ? "All changes synced"
              : "Pending unpublished edits"}
          </p>
        </GlassSurface>
      </div>

      {isUnseeded ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          surfaceClassName="!px-5 !py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-sage)]" />
            <p className="font-sans text-[13px] text-[var(--color-graphite)]">
              Database tables are empty. Your public portfolio continues serving
              approved static content until Phase 4C.2 seeding.
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
            {stats.mediaCount} media assets
          </span>
        </GlassSurface>
      ) : null}

      {/* Chapters & Quick Actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <GlassSurface
          variant="frosted"
          radius="lg"
          className="lg:col-span-7"
          surfaceClassName="!p-5 sm:!p-6 space-y-3"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Portfolio Chapters
            </p>
            <Link
              href="/admin/pages"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-vermilion)] transition-opacity hover:opacity-80"
            >
              Open Pages →
            </Link>
          </div>

          <div className="divide-y divide-[var(--color-divider)]">
            {CHAPTER_LINKS.map((chapter) => (
              <Link
                key={chapter.index}
                href={chapter.href}
                className="group flex items-center justify-between py-2.5 transition-colors hover:text-[var(--color-vermilion)]"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-[var(--color-graphite)]">
                    {chapter.index}
                  </span>
                  <span className="font-serif text-[20px] leading-none text-[var(--color-ink)] group-hover:text-[var(--color-vermilion)]">
                    {chapter.title}
                  </span>
                  <span className="hidden font-sans text-[13px] text-[var(--color-graphite)] sm:inline">
                    — {chapter.note}
                  </span>
                </div>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--color-graphite)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-vermilion)]"
                  strokeWidth={1.65}
                />
              </Link>
            ))}
          </div>
        </GlassSurface>

        <GlassSurface
          variant="frosted"
          radius="lg"
          className="lg:col-span-5"
          surfaceClassName="!p-5 sm:!p-6 space-y-3"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Quick Actions
          </p>

          <div className="space-y-2">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center justify-between rounded-[14px] border border-[var(--color-divider)] bg-white/40 px-3.5 py-2.5 transition-colors hover:bg-white/75"
                >
                  <span className="flex items-center gap-2.5 font-sans text-[14px] text-[var(--color-ink)]">
                    <Icon
                      className="h-4 w-4 text-[var(--color-graphite)] group-hover:text-[var(--color-vermilion)]"
                      strokeWidth={1.65}
                    />
                    <span>{action.label}</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[var(--color-graphite)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-ink)]"
                    strokeWidth={1.65}
                  />
                </Link>
              );
            })}
          </div>
        </GlassSurface>
      </div>
    </div>
  );
}

export default function StudioOverviewPage() {
  return (
    <div className="space-y-5 pt-1">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <ChapterLabel tone="graphite">STUDIO — OVERVIEW</ChapterLabel>
          <EditorialHeading
            as="h1"
            prefix="Your "
            italicAccent="workspace"
            suffix="."
            className="!text-[clamp(2rem,3.4vw,2.75rem)]"
          />
          <p className="font-sans text-[15px] text-[var(--color-graphite)]">
            A little progress, every day.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PrimaryButton
            href="/admin/pages"
            className="!px-5 !py-2.5 !text-[14px]"
          >
            Manage Pages
          </PrimaryButton>
          <SecondaryButton href="/" className="!px-5 !py-2.5 !text-[14px]">
            View Portfolio
          </SecondaryButton>
        </div>
      </header>

      <Suspense
        fallback={
          <GlassSurface variant="frosted" radius="lg" surfaceClassName="!p-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
              Loading workspace counts...
            </p>
          </GlassSurface>
        }
      >
        <OverviewContent />
      </Suspense>
    </div>
  );
}
