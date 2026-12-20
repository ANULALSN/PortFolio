"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowUp } from "lucide-react";
import type { FooterContentData } from "@/types/portfolio";

interface FooterProps {
  data: FooterContentData;
}

const emptySubscribe = () => () => {};
const getClientYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

/**
 * Minimal editorial footer using DM Mono typography, subtle divider,
 * dynamic copyright year, and back-to-top anchor.
 */
export function Footer({ data }: FooterProps) {
  const year = useSyncExternalStore(
    emptySubscribe,
    getClientYear,
    getServerYear
  );

  return (
    <footer className="relative z-10 w-full px-5 pb-12 pt-4 sm:px-8 lg:px-14">
      <div className="mx-auto flex w-full max-w-[1220px] flex-col items-start justify-between gap-4 border-t border-[var(--color-divider)] pt-8 font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-graphite)] sm:flex-row sm:items-center">
        <p>
          {data.creditText} <span className="mx-1.5 opacity-50">·</span> &copy;{" "}
          {year}
        </p>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <span>{data.tagline}</span>
          <span aria-hidden="true" className="opacity-40">
            /
          </span>
          <Link
            href="#top"
            className="inline-flex items-center gap-1.5 text-[var(--color-ink)] transition-colors hover:text-[var(--color-vermilion)]"
          >
            {data.backToTopLabel}
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
