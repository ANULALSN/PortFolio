import {
  ChapterLabel,
  EditorialHeading,
  HandwrittenNote,
  ScrollReveal,
} from "@/components/primitives";
import type { AchievementsContentData } from "@/types/portfolio";
import { AchievementCard } from "./achievements/AchievementCard";
import { FeaturedAchievementCard } from "./achievements/FeaturedAchievementCard";

interface AchievementsSectionProps {
  data: AchievementsContentData;
  includeDrafts?: boolean;
}

/**
 * Chapter 04 — Recognition (Achievements).
 * Reproduces 04-Acheivements.png's 3-column asymmetrical layout:
 * 1 tall featured award card on the left + 2 columns of 4 compact recognition cards.
 */
export function AchievementsSection({
  data,
  includeDrafts = false,
}: AchievementsSectionProps) {
  const published = data.achievements
    .filter((a) => includeDrafts || a.status === "published")
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const featured = published.find((a) => a.isFeatured) ?? null;
  const supporting = published.filter((a) => !a.isFeatured);
  const midpoint = Math.ceil(supporting.length / 2);
  const middleColumn = supporting.slice(0, midpoint);
  const rightColumn = supporting.slice(midpoint);

  return (
    <section
      id="achievements"
      aria-label="Achievements"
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

        {/* 3-Column Asymmetrical Grid */}
        <div className="mt-10 grid grid-cols-1 items-stretch gap-5 sm:mt-12 lg:grid-cols-12 lg:gap-6">
          {featured ? (
            <div className="lg:col-span-4">
              <FeaturedAchievementCard
                achievement={featured}
                eyebrow={data.featuredEyebrow}
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8 lg:gap-5">
            <div className="flex flex-col gap-4 lg:gap-5">
              {middleColumn.map((item) => (
                <AchievementCard key={item.id} achievement={item} />
              ))}
            </div>
            <div className="flex flex-col gap-4 lg:gap-5">
              {rightColumn.map((item) => (
                <AchievementCard key={item.id} achievement={item} />
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
