import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DecorativeAssetLayer, GlassSurface } from "@/components/primitives";
import type { AchievementItem } from "@/types/portfolio";

interface FeaturedAchievementCardProps {
  achievement: AchievementItem;
  eyebrow: string;
}

/**
 * Tall featured recognition card matching the Best Paper Award card in 04-Acheivements.png.
 */
export function FeaturedAchievementCard({
  achievement,
  eyebrow,
}: FeaturedAchievementCardProps) {
  const actionHref = achievement.certificateUrl ?? achievement.verificationUrl;

  return (
    <article className="relative flex h-full flex-col">
      {/* Localized decorative crayon scribble & soft glow behind card */}
      {achievement.accentTone === "scribble" ? (
        <DecorativeAssetLayer
          src="/assets/crayon-scribble.png"
          alt=""
          width={298}
          height={288}
          rotationDeg={-6}
          className="absolute -bottom-7 -right-8 z-0 w-36 opacity-90"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-3 -top-3 z-0 h-32 w-32 rounded-full bg-[var(--color-vermilion)]/20 blur-2xl"
      />

      <GlassSurface
        variant="frosted"
        radius="lg"
        className="h-full"
        surfaceClassName="flex h-full flex-col p-6 sm:p-8"
      >
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-ink)] sm:text-sm">
          {eyebrow}
        </p>

        <h3 className="mt-4 font-serif text-[clamp(1.85rem,2.7vw,2.55rem)] font-normal leading-[1.08] text-[var(--color-ink)]">
          {achievement.title}
        </h3>

        <p className="mt-2 font-sans text-sm font-semibold text-[var(--color-graphite)] sm:text-base">
          {achievement.issuingOrganization}
        </p>

        <div
          aria-hidden="true"
          className="my-4 h-[2px] w-14 bg-[var(--color-vermilion)]"
        />

        {achievement.description ? (
          <p className="font-sans text-sm leading-[1.55] text-[var(--color-graphite)] sm:text-[15px]">
            {achievement.description}
          </p>
        ) : null}

        <div className="mt-auto pt-6">
          {actionHref ? (
            <Link
              href={actionHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-1 font-sans text-sm font-medium text-[var(--color-ink)] transition-colors hover:text-[var(--color-vermilion)]"
            >
              View Certificate
              <ArrowRight className="h-4 w-4 text-[var(--color-vermilion)]" strokeWidth={1.75} />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 py-1 font-sans text-sm font-medium text-[var(--color-ink)]">
              View Certificate
              <ArrowRight className="h-4 w-4 text-[var(--color-vermilion)]" strokeWidth={1.75} />
            </span>
          )}
        </div>
      </GlassSurface>
    </article>
  );
}
