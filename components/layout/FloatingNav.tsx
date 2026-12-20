"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SiteNavData } from "@/types/portfolio";

interface FloatingNavProps {
  data: SiteNavData;
  activeSection?: string;
}

/**
 * Shared floating translucent glass pill navigation.
 * Preserves the 1440px reference proportions, Vermilion status dot,
 * section anchors, and Available pill indicator.
 */
export function FloatingNav({ data, activeSection }: FloatingNavProps) {
  const [selected, setSelected] = useState<string | undefined>(activeSection);

  useEffect(() => {
    const sectionIds = ["top", ...data.links.map((item) => item.sectionId)];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setSelected(entry.target.id === "top" ? undefined : entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0 }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [data.links]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3 sm:top-7 sm:px-4 md:top-[30px]">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-glass-border)] bg-[var(--color-glass-bg)] px-3 py-2 shadow-[var(--shadow-nav)] backdrop-blur-[var(--blur-nav)] sm:gap-5 sm:px-6 sm:py-2.5 md:h-[58px] md:gap-7 md:px-7 md:py-0"
      >
        <Link
          href="#top"
          aria-label="Back to top"
          onClick={() => setSelected(undefined)}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-110 sm:h-5 sm:w-5"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-vermilion)] md:h-[9px] md:w-[9px]" />
        </Link>

        <ul className="flex items-center gap-0.5 sm:gap-4 md:gap-7">
          {data.links.map((item) => {
            const isActive = selected === item.sectionId;
            return (
              <li key={item.sectionId}>
                <Link
                  href={item.href}
                  onClick={() => setSelected(item.sectionId)}
                  className={`inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-1 font-sans text-[13px] font-normal transition-all duration-200 sm:px-3.5 sm:py-1.5 sm:text-[15px] md:h-[38px] md:px-3.5 md:py-0 md:text-[16px] ${
                    isActive
                      ? "bg-[var(--color-glass-elevated)] font-medium text-[var(--color-ink)] shadow-[var(--shadow-pill-active)]"
                      : "text-[var(--color-ink)] hover:bg-[var(--color-glass-elevated)]/55"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {data.isAvailable ? (
          <span
            className={`inline-flex items-center rounded-[var(--radius-pill)] px-3 py-1 font-sans text-[13px] font-normal text-[var(--color-ink)] sm:px-4 sm:py-1.5 sm:text-[15px] md:h-[38px] md:px-4 md:py-0 md:text-[16px] ${
              !selected
                ? "bg-[var(--color-glass-elevated)] shadow-[var(--shadow-pill-active)]"
                : "bg-[var(--color-glass-elevated)]/60"
            }`}
          >
            {data.availabilityLabel}
          </span>
        ) : null}
      </nav>
    </header>
  );
}
