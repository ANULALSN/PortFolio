import { DecorativeAssetLayer, GlassSurface } from "@/components/primitives";
import type { AchievementItem } from "@/types/portfolio";

interface AchievementCardProps {
  achievement: AchievementItem;
}

/**
 * Compact horizontal recognition card matching 04-Acheivements.png.
 */
export function AchievementCard({ achievement }: AchievementCardProps) {
  return (
    <article className="relative">
      {achievement.accentTone === "coral" ? (
        <DecorativeAssetLayer
          src="/assets/coral-circle.png"
          alt=""
          width={500}
          height={500}
          className="absolute -right-4 -top-5 z-0 w-24 opacity-95"
        />
      ) : null}

      <GlassSurface
        variant="frosted"
        radius="md"
        surfaceClassName="px-5 py-4 sm:px-6 sm:py-4"
      >
        <h3 className="font-serif text-[clamp(1.25rem,1.65vw,1.55rem)] font-normal leading-[1.15] text-[var(--color-ink)]">
          {achievement.title}
        </h3>

        <p className="mt-1 font-sans text-xs text-[var(--color-graphite)] sm:text-[13px]">
          {achievement.issuingOrganization}
        </p>

        <p className="mt-2 font-sans text-xs font-medium text-[var(--color-vermilion)] sm:text-[13px]">
          {achievement.category}
        </p>
      </GlassSurface>
    </article>
  );
}
