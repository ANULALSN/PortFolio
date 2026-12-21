import { DecorativeAssetLayer, GlassSurface } from "@/components/primitives";
import type { ProjectItem } from "@/types/portfolio";
import { ProjectLink } from "./ProjectLink";
import { ProjectThumbnail } from "./ProjectThumbnail";

interface ProjectCardProps {
  project: ProjectItem;
}

/**
 * Standard 2-column grid project card matching 03-Work RE.png.
 */
export function ProjectCard({ project }: ProjectCardProps) {
  const href = project.externalUrl ?? null;

  return (
    <article className="group relative h-full">
      {/* Localized decorative accent behind glass card */}
      {project.accentTone === "vermilion" ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 right-6 z-0 h-36 w-56 rounded-full bg-[var(--color-vermilion)]/25 blur-2xl"
        />
      ) : null}

      {project.accentTone === "leaf" ? (
        <DecorativeAssetLayer
          src="/assets/pressed-leaf.png"
          alt=""
          width={500}
          height={500}
          rotationDeg={-18}
          className="absolute -bottom-6 right-4 z-0 w-40 opacity-90 sm:w-48"
        />
      ) : null}

      <GlassSurface
        variant="frosted"
        radius="lg"
        className="h-full transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
        surfaceClassName="flex h-full flex-col p-5 sm:p-7"
      >
        <ProjectThumbnail
          src={project.thumbnailUrl}
          alt={project.thumbnailAlt}
          title={project.title}
          category={project.category}
          aspectClassName="aspect-[16/10]"
          placeholderTheme={project.placeholderTheme}
        />

        <div className="mt-5 flex items-baseline justify-between gap-4">
          <h3 className="font-serif text-[clamp(1.65rem,2.4vw,2.35rem)] font-normal leading-[1.1] text-[var(--color-ink)]">
            {project.title}
          </h3>
          <span className="shrink-0 font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-ink)] sm:text-sm">
            {project.category}
          </span>
        </div>

        <p className="mt-2 flex-1 font-sans text-sm leading-[1.5] text-[var(--color-graphite)] sm:text-base">
          {project.shortDescription}
        </p>

        <div className="mt-5">
          <ProjectLink href={href} />
        </div>
      </GlassSurface>
    </article>
  );
}
