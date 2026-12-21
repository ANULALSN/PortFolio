"use client";

import {
  Award,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  SlidersHorizontal,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOutAction } from "@/app/admin/actions";

interface StudioShellProps {
  ownerEmail: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: "Overview", href: "/admin", icon: LayoutGrid, exact: true },
  { label: "Pages", href: "/admin/pages", icon: Layers, exact: false },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban, exact: false },
  { label: "Achievements", href: "/admin/achievements", icon: Award, exact: false },
  { label: "Toolkit", href: "/admin/toolkit", icon: Wrench, exact: false },
  { label: "Media Library", href: "/admin/media", icon: ImageIcon, exact: false },
  { label: "Settings", href: "/admin/settings", icon: SlidersHorizontal, exact: false },
] as const;

function isNavActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StudioShell({ ownerEmail, children }: StudioShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Studio navigation" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(pathname, item.href, item.exact);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex items-center justify-between rounded-[14px] px-3.5 py-2.5 font-sans text-[14px] transition-colors ${
              active
                ? "bg-white/70 font-medium text-[var(--color-ink)]"
                : "text-[var(--color-graphite)] hover:bg-white/40 hover:text-[var(--color-ink)]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className={`h-4 w-4 ${
                  active
                    ? "text-[var(--color-vermilion)]"
                    : "text-[var(--color-graphite)] group-hover:text-[var(--color-ink)]"
                }`}
                strokeWidth={1.65}
              />
              <span>{item.label}</span>
            </span>
            {active ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-vermilion)]"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const renderOwnerFooter = () => (
    <div className="space-y-3 border-t border-[var(--color-divider)] pt-4">
      <div className="space-y-1 px-1">
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--color-sage)]"
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Owner
          </span>
        </div>
        <p
          className="truncate font-sans text-[13px] text-[var(--color-ink)]"
          title={ownerEmail}
        >
          {ownerEmail}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Link
          href="/preview"
          className="flex items-center justify-between rounded-[12px] border border-[var(--color-vermilion)]/35 bg-[var(--color-vermilion)]/10 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-vermilion)] transition-colors hover:bg-[var(--color-vermilion)] hover:text-white"
        >
          <span>Preview Portfolio</span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.65} />
        </Link>

        <Link
          href="/"
          className="flex items-center justify-between rounded-[12px] border border-[var(--color-divider)] bg-white/40 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)] transition-colors hover:bg-white/70"
        >
          <span>View portfolio</span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.65} />
        </Link>

        <form action={signOutAction}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-between rounded-[12px] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] transition-colors hover:bg-white/45 hover:text-[var(--color-vermilion)]"
          >
            <span>Sign out</span>
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.65} />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 border-b border-white/60 bg-[rgba(255,255,255,0.45)] backdrop-blur-[28px] lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--color-vermilion)]" />
            <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-[var(--color-ink)]">
              Studio
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="cursor-pointer rounded-[10px] border border-[var(--color-divider)] bg-white/50 p-2 text-[var(--color-ink)]"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {mobileOpen ? (
          <div className="space-y-4 border-t border-[var(--color-divider)] px-4 py-4">
            {renderNavLinks(() => setMobileOpen(false))}
            {renderOwnerFooter()}
          </div>
        ) : null}
      </header>

      {/* Desktop Stage (optimized for 1366x650) */}
      <div className="relative z-10 mx-auto flex max-w-[1340px] gap-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <aside className="hidden lg:block lg:w-[244px] lg:shrink-0">
          <div className="glass-surface-frosted sticky top-6 flex min-h-[calc(100svh-3rem)] flex-col justify-between rounded-[28px] p-5 backdrop-blur-[36px]">
            <div className="space-y-5">
              <Link href="/admin" className="block px-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[var(--color-vermilion)]" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--color-graphite)]">
                    Studio
                  </span>
                </div>
                <p className="mt-1 font-serif text-[26px] leading-none text-[var(--color-ink)]">
                  Portfolio
                </p>
              </Link>

              {renderNavLinks()}
            </div>

            {renderOwnerFooter()}
          </div>
        </aside>

        <main className="min-w-0 flex-1 pb-6">{children}</main>
      </div>
    </div>
  );
}
