"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteNavData } from "@/types/portfolio";

interface FloatingNavProps {
  data: SiteNavData;
  activeSection?: string;
}

interface IndicatorRect {
  left: number;
  width: number;
  height: number;
  visible: boolean;
}

/**
 * Shared floating translucent glass pill navigation.
 * Preserves the 1440px reference proportions, Vermilion status dot,
 * section anchors, Available pill indicator, and a sliding Liquid Glass
 * active capsule that tracks clicks and scroll-spy transitions.
 */
export function FloatingNav({ data, activeSection }: FloatingNavProps) {
  const [selected, setSelected] = useState<string | undefined>(activeSection);
  const [indicator, setIndicator] = useState<IndicatorRect>({
    left: 0,
    width: 0,
    height: 0,
    visible: false,
  });
  const [canSlide, setCanSlide] = useState(false);

  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const wasVisibleRef = useRef(false);

  const measureSelected = useCallback((sectionId: string | undefined) => {
    if (!sectionId) {
      wasVisibleRef.current = false;
      setCanSlide(false);
      setIndicator((prev) =>
        prev.visible ? { ...prev, visible: false } : prev
      );
      return;
    }

    const liEl = itemRefs.current[sectionId];
    if (!liEl) return;

    const nextRect: IndicatorRect = {
      left: liEl.offsetLeft,
      width: liEl.offsetWidth,
      height: liEl.offsetHeight,
      visible: true,
    };

    const alreadyVisible = wasVisibleRef.current;
    wasVisibleRef.current = true;
    setCanSlide(alreadyVisible);
    setIndicator(nextRect);

    if (!alreadyVisible) {
      requestAnimationFrame(() => {
        setCanSlide(true);
      });
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      measureSelected(selected);
    });
    return () => cancelAnimationFrame(raf);
  }, [selected, data.links, measureSelected]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      if (selected) {
        const liEl = itemRefs.current[selected];
        if (liEl) {
          setIndicator({
            left: liEl.offsetLeft,
            width: liEl.offsetWidth,
            height: liEl.offsetHeight,
            visible: true,
          });
        }
      }
    });
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [selected]);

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
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ink)] sm:h-5 sm:w-5"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-vermilion)] md:h-[9px] md:w-[9px]" />
        </Link>

        <ul
          ref={listRef}
          className="relative flex items-center gap-0.5 sm:gap-4 md:gap-7"
        >
          {/* Shared sliding Liquid Glass active capsule */}
          <span
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              height: `${indicator.height}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
            className={`pointer-events-none absolute left-0 top-0 z-0 rounded-[var(--radius-pill)] border border-white/75 bg-[var(--color-glass-elevated)] shadow-[var(--shadow-pill-active),inset_0_1px_0_rgba(255,255,255,0.85)] ${
              canSlide
                ? "transition-[transform,width,height,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1.12,0.36,1)] motion-reduce:transition-none"
                : "transition-opacity duration-200 motion-reduce:transition-none"
            } ${indicator.visible ? "opacity-100" : "opacity-0"}`}
          />

          {data.links.map((item) => {
            const isActive = selected === item.sectionId;
            return (
              <li
                key={item.sectionId}
                ref={(el) => {
                  itemRefs.current[item.sectionId] = el;
                }}
                className="relative z-10"
              >
                <Link
                  href={item.href}
                  onClick={() => setSelected(item.sectionId)}
                  className={`inline-flex items-center rounded-[var(--radius-pill)] px-2.5 py-1 font-sans text-[13px] transition-[color,background-color,transform] duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ink)] sm:px-3.5 sm:py-1.5 sm:text-[15px] md:h-[38px] md:px-3.5 md:py-0 md:text-[16px] ${
                    isActive
                      ? "font-medium text-[var(--color-ink)]"
                      : "font-normal text-[var(--color-ink)] hover:bg-[var(--color-glass-elevated)]/45"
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
            className={`inline-flex items-center rounded-[var(--radius-pill)] px-3 py-1 font-sans text-[13px] font-normal text-[var(--color-ink)] transition-colors duration-300 sm:px-4 sm:py-1.5 sm:text-[15px] md:h-[38px] md:px-4 md:py-0 md:text-[16px] ${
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
