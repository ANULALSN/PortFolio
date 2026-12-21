import {
  ChapterLabel,
  EditorialHeading,
  HandwrittenNote,
  ScrollReveal,
} from "@/components/primitives";
import type { WorkContentData } from "@/types/portfolio";
import { FeaturedProjectCard } from "./work/FeaturedProjectCard";
import { ProjectCard } from "./work/ProjectCard";

interface WorkSectionProps {
  data: WorkContentData;
  includeDrafts?: boolean;
}

/**
 * Chapter 03 — Selected Work Section (Content-Driven Chapter).
 * Reproduces 03-Work RE.png's asymmetric editorial layout:
 * 1 full-width featured project followed by a staggered two-column zigzag grid
 * on tablet/desktop, collapsing cleanly to chronological order on mobile.
 */
export function WorkSection({ data, includeDrafts = false }: WorkSectionProps) {
  const publishedProjects = data.projects
    .filter((p) => includeDrafts || p.status === "published")
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const featuredProjects = publishedProjects.filter((p) => p.isFeatured);
  const gridProjects = publishedProjects.filter((p) => !p.isFeatured);

  const leftColumnProjects = gridProjects.filter((_, index) => index % 2 === 0);
  const rightColumnProjects = gridProjects.filter((_, index) => index % 2 === 1);

  return (
    <section
      id="work"
      aria-label="Selected Work"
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

        {/* Featured Full-Width Project(s) */}
        {featuredProjects.length > 0 ? (
          <div className="mt-10 space-y-8 sm:mt-12">
            {featuredProjects.map((project) => (
              <FeaturedProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : null}

        {/* Staggered Two-Column Zigzag Grid (md+) */}
        {gridProjects.length > 0 ? (
          <>
            <div className="mt-8 hidden items-start gap-8 md:grid md:grid-cols-2 lg:gap-10">
              <div className="flex flex-col gap-8 lg:gap-10">
                {leftColumnProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
              <div className="flex flex-col gap-8 md:mt-16 lg:mt-24 lg:gap-10">
                {rightColumnProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            </div>

            {/* Chronological Single-Column Stack (mobile < md) */}
            <div className="mt-8 flex flex-col gap-6 md:hidden">
              {gridProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </>
        ) : null}
      </ScrollReveal>
    </section>
  );
}
