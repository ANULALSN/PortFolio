import { ArrowDown, MapPin } from "lucide-react";
import {
  ChapterLabel,
  DecorativeAssetLayer,
  EditorialHeading,
  HandwrittenNote,
  ScrollReveal,
  SecondaryButton,
} from "@/components/primitives";
import type { AboutContentData } from "@/types/portfolio";

interface AboutSectionProps {
  data: AboutContentData;
}

/**
 * Chapter 02 — About Section (Viewport Chapter).
 * Self-contained 100svh desktop composition with viewport-height-aware
 * proportional scaling so the courtyard sketch, leaves, and frosted glass card
 * fit cleanly within 650px–1024px heights with zero spillover into Chapter 03.
 */
export function AboutSection({ data }: AboutSectionProps) {
  return (
    <section
      id="about"
      aria-label="About"
      className="relative w-full scroll-mt-4 overflow-x-clip lg:flex lg:min-h-[100svh] lg:items-center lg:justify-center lg:px-6 lg:pb-6 lg:pt-[88px]"
    >
      {/* Desktop (lg+) balanced viewport-height-aware proportional stage */}
      <ScrollReveal className="relative hidden aspect-[1240/640] w-[min(84%,1240px,calc((100svh-96px)*1.96))] [container-type:inline-size] lg:block">
        {/* Top-right handwritten annotation */}
        <div className="absolute right-[6%] top-[1%] z-[15]">
          <HandwrittenNote
            rotationDeg={-16}
            className="[&_span]:!text-[max(16px,1.7cqw)]"
          >
            {data.marginNote}
          </HandwrittenNote>
        </div>

        {/* Left-side reversed collage (back to front) */}
        <DecorativeAssetLayer
          src="/assets/crayon-scribble.png"
          alt=""
          width={298}
          height={288}
          rotationDeg={-8}
          className="absolute left-[40%] top-[4%] z-[5] w-[13%]"
        />

        <DecorativeAssetLayer
          src="/assets/courtyard-sketch.png"
          alt="Vintage sepia ink sketch of historic courtyard"
          width={433}
          height={577}
          rotationDeg={-12}
          className="absolute left-[3%] top-[6%] z-[8] w-[33.5%]"
        />

        {/* Olive/sage masking tape on top-left corner of courtyard sketch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[2.5%] top-[14%] z-[12] h-[1.9cqw] w-[9.5%] -rotate-[32deg] bg-[#7f8a6e]/80 shadow-sm backdrop-blur-[1px]"
          style={{
            clipPath:
              "polygon(2% 8%, 98% 0%, 96% 28%, 100% 52%, 97% 85%, 99% 100%, 1% 94%, 4% 66%, 0% 35%)",
          }}
        />

        {/* Pressed leaf sprigs peeking from behind top-right and bottom-left of glass card */}
        <DecorativeAssetLayer
          src="/assets/pressed-leaf.png"
          alt="Pressed botanical leaf sprig"
          width={500}
          height={500}
          rotationDeg={18}
          className="absolute left-[80%] top-[9%] z-[9] w-[9.8%]"
        />

        <DecorativeAssetLayer
          src="/assets/pressed-leaf.png"
          alt=""
          width={500}
          height={500}
          rotationDeg={-14}
          className="absolute left-[38.5%] top-[54%] z-[9] w-[11.5%]"
        />

        {/* Right-side overlapping frosted glass card */}
        <div className="glass-surface-frosted backdrop-blur-[36px] absolute left-[40%] top-[13%] z-[20] w-[54.5%] rounded-[36px] p-[2.9cqw] xl:rounded-[50px]">
          <ChapterLabel className="!text-[max(12px,1.25cqw)]">
            {data.chapterLabel}
          </ChapterLabel>

          <EditorialHeading
            prefix={data.headingPrefix}
            italicAccent={data.headingItalic}
            suffix={data.headingSuffix}
            variant="section"
            as="h2"
            className="mt-[0.9cqw] !text-[5.5cqw] [&_em]:!text-[5.5cqw]"
          />

          <p className="mt-[1.2cqw] font-sans text-[max(15px,1.62cqw)] font-normal leading-[1.42] text-[var(--color-graphite)]">
            {data.body}
          </p>

          {/* 3-column stats row */}
          <div className="mt-[1.8cqw] grid grid-cols-3 items-start">
            {data.stats.map((stat, idx) => (
              <div
                key={stat.label}
                className={`flex flex-col justify-between ${
                  idx < data.stats.length - 1
                    ? "border-r border-[var(--color-divider)]"
                    : ""
                } ${idx === 0 ? "pr-4" : idx === 1 ? "px-5" : "pl-5"}`}
              >
                <div className="flex h-[2.4cqw] min-h-7 items-center">
                  {stat.icon === "map-pin" ? (
                    <MapPin
                      className="h-[1.7cqw] w-[1.7cqw] min-h-5 min-w-5 text-[var(--color-ink)]"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <span className="font-serif text-[max(22px,2.5cqw)] font-normal leading-none text-[var(--color-ink)]">
                      {stat.value}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 font-sans text-[max(12px,1.08cqw)] text-[var(--color-graphite)]">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-[1.8cqw]">
            <SecondaryButton
              href={data.resumeUrl}
              className="!px-[1.8cqw] !py-[0.85cqw] !text-[max(14px,1.4cqw)]"
            >
              {data.resumeButtonLabel}
              <ArrowDown className="h-[1.3cqw] w-[1.3cqw] min-h-4 min-w-4" strokeWidth={1.75} />
            </SecondaryButton>
          </div>
        </div>
      </ScrollReveal>

      {/* Tablet & Mobile (< lg) natural stacked layout */}
      <ScrollReveal className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-5 pb-14 pt-20 sm:px-8 sm:pb-16 sm:pt-24 lg:hidden">
        <div className="mb-4 flex w-full justify-end">
          <HandwrittenNote rotationDeg={-10}>{data.marginNote}</HandwrittenNote>
        </div>

        <div className="glass-surface-frosted backdrop-blur-[36px] relative z-20 w-full rounded-[28px] p-6 sm:rounded-[34px] sm:p-10">
          <ChapterLabel>{data.chapterLabel}</ChapterLabel>

          <EditorialHeading
            prefix={data.headingPrefix}
            italicAccent={data.headingItalic}
            suffix={data.headingSuffix}
            variant="section"
            as="h2"
            className="mt-3"
          />

          <p className="mt-4 font-sans text-[length:var(--text-body)] font-normal leading-[1.45] text-[var(--color-graphite)]">
            {data.body}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2 border-y border-[var(--color-divider)] py-4">
            {data.stats.map((stat, idx) => (
              <div
                key={stat.label}
                className={`flex flex-col ${
                  idx < data.stats.length - 1
                    ? "border-r border-[var(--color-divider)] pr-2"
                    : "pl-1"
                }`}
              >
                <div className="flex h-7 items-center">
                  {stat.icon === "map-pin" ? (
                    <MapPin
                      className="h-5 w-5 text-[var(--color-ink)]"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <span className="font-serif text-2xl font-normal leading-none text-[var(--color-ink)] sm:text-3xl">
                      {stat.value}
                    </span>
                  )}
                </div>
                <span className="mt-1.5 font-sans text-xs text-[var(--color-graphite)] sm:text-sm">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <SecondaryButton href={data.resumeUrl}>
              {data.resumeButtonLabel}
              <ArrowDown className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.75} />
            </SecondaryButton>
          </div>
        </div>

        {/* Preserved reversed collage below card on mobile/tablet */}
        <div className="relative mt-10 h-[320px] w-full max-w-[400px] sm:h-[400px] sm:max-w-[500px]">
          <DecorativeAssetLayer
            src="/assets/crayon-scribble.png"
            alt=""
            width={298}
            height={288}
            rotationDeg={-8}
            className="absolute right-[6%] top-[2%] z-[5] w-[32%]"
          />
          <DecorativeAssetLayer
            src="/assets/courtyard-sketch.png"
            alt="Vintage sepia ink sketch of historic courtyard"
            width={433}
            height={577}
            rotationDeg={-10}
            className="absolute left-[6%] top-[6%] z-[8] w-[72%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[4%] top-[18%] z-[12] h-5 w-[20%] -rotate-[30deg] bg-[#7f8a6e]/80 shadow-sm"
          />
          <DecorativeAssetLayer
            src="/assets/pressed-leaf.png"
            alt="Pressed botanical leaf sprig"
            width={500}
            height={500}
            rotationDeg={16}
            className="absolute bottom-[4%] right-[4%] z-[15] w-[26%]"
          />
        </div>
      </ScrollReveal>
    </section>
  );
}
