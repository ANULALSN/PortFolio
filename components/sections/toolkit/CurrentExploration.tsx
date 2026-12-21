import Image from "next/image";
import { ChapterLabel } from "@/components/primitives";
import type { CurrentExplorationData } from "@/types/portfolio";

interface CurrentExplorationProps {
  data: CurrentExplorationData;
}

/**
 * "In Practice" bottom spotlight matching 05 ToolKit.png.
 */
export function CurrentExploration({ data }: CurrentExplorationProps) {
  return (
    <div className="mt-12 border-t border-[var(--color-divider)] pt-10 sm:mt-14 sm:pt-12">
      <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
        <div className="max-w-xl">
          <ChapterLabel tone="vermilion" className="!text-xs sm:!text-sm">
            {data.eyebrow}
          </ChapterLabel>
          <h3 className="mt-2 font-serif text-[clamp(2rem,3.3vw,3rem)] font-normal leading-[1.1] text-[var(--color-ink)]">
            {data.title}
          </h3>
          <p className="mt-3 font-mono text-sm leading-[1.65] text-[var(--color-ink)]/85 sm:text-[15px]">
            {data.description}
          </p>
        </div>

        <div className="w-full max-w-[300px] shrink-0 self-center md:w-[320px] md:self-auto">
          <Image
            src={data.illustrationUrl}
            alt={data.illustrationAlt}
            width={380}
            height={220}
            loading="lazy"
            unoptimized={
              data.illustrationUrl.startsWith("http") ||
              data.illustrationUrl.startsWith("/api/")
            }
            className="h-auto w-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}
