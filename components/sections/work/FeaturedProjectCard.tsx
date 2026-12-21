import { GlassSurface } from "@/components/primitives";
import type { ProjectItem } from "@/types/portfolio";
import { ProjectLink } from "./ProjectLink";
import { ProjectThumbnail } from "./ProjectThumbnail";

interface FeaturedProjectCardProps {
  project: ProjectItem;
}

/**
 * Full-width featured project card matching SubZero in 03-Work RE.png.
 */
export function FeaturedProjectCard({ project }: FeaturedProjectCardProps) {
  const href = project.externalUrl ?? null;

  return (
    <article className="group relative">
      {/* Localized vermilion ambient diffusion behind top-right corner */}
      {project.accentTone === "vermilion" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -top-4 z-0 h-52 w-64 rounded-full bg-[var(--color-vermilion)]/25 blur-2xl sm:h-64 sm:w-80"
        />
      ) : null}

      <GlassSurface
        variant="frosted"
        radius="xl"
        className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
        surfaceClassName="p-5 sm:p-8 lg:p-10"
      >
        <ProjectThumbnail
          src={project.thumbnailUrl}
          alt={project.thumbnailAlt}
          title={project.title}
          category={project.category}
          aspectClassName="aspect-[16/9] md:aspect-[21/7.5]"
          placeholderTheme={project.placeholderTheme}
        />

        <div className="mt-6 flex items-baseline justify-between gap-4">
          <h3 className="font-serif text-[clamp(1.75rem,2.8vw,2.65rem)] font-normal leading-[1.1] text-[var(--color-ink)]">
            {project.title}
          </h3>
          <span className="shrink-0 font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-ink)] sm:text-sm">
            {project.category}
          </span>
        </div>

        <p className="mt-2 font-sans text-sm leading-[1.5] text-[var(--color-graphite)] sm:text-base lg:text-[17px]">
          {project.shortDescription}
        </p>

        <div className="mt-5">
          <ProjectLink href={href} />
        </div>
      </GlassSurface>
    </article>
  );
}
