import { Code2, Cpu, Database, PlayCircle } from "lucide-react";
import { GlassSurface } from "@/components/primitives";
import type {
  TechnologyItemData,
  ToolkitCategoryData,
  ToolkitIconKey,
} from "@/types/portfolio";
import { TechnologyItem } from "./TechnologyItem";

interface ToolkitCategoryCardProps {
  category: ToolkitCategoryData;
  items: TechnologyItemData[];
}

const CATEGORY_ICONS: Record<ToolkitIconKey, typeof Code2> = {
  development: Code2,
  data: Database,
  ai: Cpu,
  creative: PlayCircle,
};

const RING_POSITION_CLASSES: Record<
  ToolkitCategoryData["accentPlacement"],
  string
> = {
  "top-left": "-left-10 -top-10",
  "top-right": "-right-10 -top-12",
  "bottom-left": "-bottom-12 left-8",
  "bottom-right": "-bottom-10 -right-10",
};

const GLOW_POSITION_CLASSES: Record<
  ToolkitCategoryData["accentPlacement"],
  string
> = {
  "top-left": "left-1/4 top-1/3",
  "top-right": "bottom-4 left-10",
  "bottom-left": "bottom-4 left-1/3",
  "bottom-right": "right-6 top-1/3",
};

/**
 * Frosted glass category card with localized concentric ring & soft vermilion
 * diffusion beneath the surface, matching 05 ToolKit.png.
 */
export function ToolkitCategoryCard({
  category,
  items,
}: ToolkitCategoryCardProps) {
  const Icon = CATEGORY_ICONS[category.iconKey];

  return (
    <article className="relative h-full">
      {/* Localized concentric double-ring accent peeking beneath card edge */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute z-0 h-32 w-32 rounded-full border border-[var(--color-vermilion)]/25 ${RING_POSITION_CLASSES[category.accentPlacement]}`}
      >
        <div className="absolute inset-2.5 rounded-full border border-[var(--color-vermilion)]/20 bg-[var(--color-vermilion)]/10" />
      </div>

      {/* Asymmetrical soft vermilion diffusion beneath frosted surface */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute z-0 h-36 w-44 rounded-full bg-[var(--color-vermilion)]/18 blur-2xl ${GLOW_POSITION_CLASSES[category.accentPlacement]}`}
      />

      <GlassSurface
        variant="frosted"
        radius="lg"
        className="h-full"
        surfaceClassName="flex h-full flex-col p-6 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-vermilion)]/10 text-[var(--color-vermilion)]">
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <h3 className="font-serif text-[clamp(1.6rem,2.1vw,2rem)] font-normal leading-[1.1] text-[var(--color-ink)]">
              {category.title}
            </h3>
          </div>

          <span className="font-mono text-sm text-[var(--color-vermilion)]">
            {category.indexLabel}
          </span>
        </div>

        <div
          aria-hidden="true"
          className="my-5 h-px w-full bg-[var(--color-divider)]"
        />

        <div className="grid grid-cols-1 gap-x-6 gap-y-5 xs:grid-cols-2 sm:grid-cols-2">
          {items.map((item) => (
            <TechnologyItem key={item.id} item={item} />
          ))}
        </div>
      </GlassSurface>
    </article>
  );
}
