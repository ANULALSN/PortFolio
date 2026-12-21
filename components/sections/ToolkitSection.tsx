import {
  ChapterLabel,
  EditorialHeading,
  HandwrittenNote,
  ScrollReveal,
} from "@/components/primitives";
import type { ToolkitContentData } from "@/types/portfolio";
import { CurrentExploration } from "./toolkit/CurrentExploration";
import { ToolkitCategoryCard } from "./toolkit/ToolkitCategoryCard";

interface ToolkitSectionProps {
  data: ToolkitContentData;
}

/**
 * Chapter 05 — Toolkit Section (Content-Driven Chapter).
 * Reproduces 05 ToolKit.png's 2x2 category glass card grid with localized
 * concentric ring & colour diffusion, followed by the "In Practice" spotlight.
 */
export function ToolkitSection({ data }: ToolkitSectionProps) {
  const sortedCategories = [...data.categories].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const visibleTechnologies = data.technologies
    .filter((t) => t.isVisible)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <section
      id="toolkit"
      aria-label="Toolkit"
      className="relative w-full scroll-mt-24 overflow-x-clip px-5 py-16 sm:px-8 sm:py-20 lg:px-14 lg:py-24"
    >
      <ScrollReveal className="relative mx-auto w-full max-w-[1220px]">
        {/* Section Header */}
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <ChapterLabel className="!text-[clamp(0.75rem,1.2vw,1.0625rem)]">
              {data.chapterLabel}
            </ChapterLabel>
            <EditorialHeading
              prefix={data.headingPrefix}
              italicAccent={data.headingItalic}
              suffix={data.headingSuffix}
              variant="section"
              as="h2"
              className="mt-3 !text-[clamp(2.5rem,5.2vw,4.75rem)] [&_em]:!text-[clamp(2.5rem,5.2vw,4.75rem)]"
            />
          </div>

          <div className="pt-2 sm:pt-4">
            <HandwrittenNote rotationDeg={-15}>
              {data.marginNote}
            </HandwrittenNote>
          </div>
        </div>

        {/* 2x2 Category Glass Cards */}
        <div className="relative mt-10 grid grid-cols-1 gap-6 sm:mt-12 md:grid-cols-2 lg:gap-7">
          {/* Subtle central concentric ring accent between the 4 cards matching 05 ToolKit.png */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 hidden h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--color-vermilion)]/20 md:block"
          >
            <div className="absolute inset-4 rounded-full border border-[var(--color-vermilion)]/15 bg-[var(--color-vermilion)]/12 blur-[2px]" />
          </div>

          {sortedCategories.map((category) => {
            const categoryItems = visibleTechnologies.filter(
              (item) => item.category === category.iconKey
            );
            return (
              <ToolkitCategoryCard
                key={category.id}
                category={category}
                items={categoryItems}
              />
            );
          })}
        </div>

        {/* Bottom "In Practice" Spotlight */}
        <CurrentExploration data={data.exploration} />
      </ScrollReveal>
    </section>
  );
}
