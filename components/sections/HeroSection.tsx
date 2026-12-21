import { ArrowRight } from "lucide-react";
import {
  ChapterLabel,
  DecorativeAssetLayer,
  EditorialHeading,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import { getHeadingJoinSpace } from "@/components/primitives/EditorialHeading";
import type { HeroContentData } from "@/types/portfolio";

interface HeroSectionProps {
  data: HeroContentData;
}

/**
 * Chapter 01 — Hero Section (Viewport Chapter).
 * Self-contained 100svh desktop composition with viewport-height-aware
 * proportional scaling so the entire card, portrait, and collage fit cleanly
 * from 650px to 1024px heights without spilling into Chapter 02.
 */
export function HeroSection({ data }: HeroSectionProps) {
  return (
    <section
      id="top"
      aria-label="Hero"
      className="relative w-full overflow-x-clip lg:flex lg:min-h-[100svh] lg:items-center lg:justify-center lg:px-6 lg:pb-6 lg:pt-[88px]"
    >
      {/* Desktop (lg+) balanced viewport-height-aware proportional stage */}
      <div className="relative hidden aspect-[1240/640] w-[min(84%,1240px,calc((100svh-96px)*1.96))] [container-type:inline-size] lg:block">
        {/* Top-left handwritten checklist */}
        <DecorativeAssetLayer
          src="/assets/checklist-note.png"
          alt="Handwritten design thinking checklist: Observe, Understand, Design, Iterate"
          width={500}
          height={500}
          rotationDeg={10}
          priority
          className="absolute left-[0%] top-[0%] z-[15] w-[13.5%]"
          motionClassName="hero-collage-step [--sm-x:-22px] [--sm-y:-20px] [--sm-r:-4deg] [--sm-delay:60ms]"
        />

        {/* Right-side layered collage (back to front) */}
        <DecorativeAssetLayer
          src="/assets/campus-sketch.png"
          alt="Sepia ink campus sketch"
          width={433}
          height={577}
          rotationDeg={-13}
          priority
          className="absolute left-[48.5%] top-[8%] z-[5] w-[17%]"
          motionClassName="hero-collage-step [--sm-x:-14px] [--sm-y:-26px] [--sm-r:5deg] [--sm-delay:120ms]"
        />

        <DecorativeAssetLayer
          src="/assets/st-josephs-sketch.png"
          alt="Sepia ink sketch of St. Joseph's College"
          width={433}
          height={577}
          rotationDeg={10}
          priority
          className="absolute left-[62.5%] top-[0%] z-[6] w-[19%]"
          motionClassName="hero-collage-step [--sm-x:20px] [--sm-y:-22px] [--sm-r:-5deg] [--sm-delay:180ms]"
        />

        <DecorativeAssetLayer
          src="/assets/torn-paper-light.png"
          alt=""
          width={270}
          height={166}
          rotationDeg={7}
          className="absolute left-[78.5%] top-[23%] z-[7] w-[12.8%]"
          motionClassName="hero-collage-step [--sm-x:26px] [--sm-y:-8px] [--sm-r:6deg] [--sm-delay:240ms]"
        />

        <DecorativeAssetLayer
          src="/assets/torn-paper-kraft.png"
          alt=""
          width={536}
          height={246}
          rotationDeg={-12}
          className="absolute left-[50%] top-[52%] z-[8] w-[13.5%]"
          motionClassName="hero-collage-step [--sm-x:-18px] [--sm-y:22px] [--sm-r:5deg] [--sm-delay:300ms]"
        />

        <DecorativeAssetLayer
          src="/assets/pressed-leaf.png"
          alt="Pressed botanical leaf sprig"
          width={500}
          height={500}
          rotationDeg={-12}
          className="absolute left-[52.5%] top-[54%] z-[9] w-[7.8%]"
          motionClassName="hero-collage-step [--sm-x:10px] [--sm-y:24px] [--sm-r:-7deg] [--sm-delay:360ms]"
        />

        <DecorativeAssetLayer
          src="/assets/coral-circle.png"
          alt=""
          width={500}
          height={500}
          priority
          className="absolute left-[64%] top-[24%] z-[10] w-[22.5%]"
          motionClassName="hero-collage-step [--sm-x:22px] [--sm-y:20px] [--sm-r:4deg] [--sm-s:0.94] [--sm-delay:420ms]"
        />

        {/* Hero Glass Card overlapping checklist & campus sketch */}
        <div className="glass-surface absolute left-[4.5%] top-[13%] z-[20] w-[46.5%] rounded-[34px] p-[2.8cqw]">
          <ChapterLabel className="!text-[max(12px,1.25cqw)]">
            {data.chapterLabel}
          </ChapterLabel>

          <EditorialHeading
            prefix={data.headingLine1Prefix}
            italicAccent={data.headingItalic}
            variant="hero"
            as="h1"
            className="mt-[0.9cqw] !text-[6.7cqw] [&_em]:!text-[6.45cqw]"
          />
          <p className="font-serif text-[6.7cqw] font-normal leading-[1.02] tracking-[-0.01em] text-[var(--color-ink)]">
            {data.headingLine2}
          </p>

          <p className="mt-[1.2cqw] max-w-[94%] font-sans text-[max(15px,1.76cqw)] font-normal leading-[1.38] text-[var(--color-graphite)]">
            {data.body}
          </p>

          <div className="mt-[1.8cqw] flex flex-wrap items-center gap-[1.1cqw]">
            <PrimaryButton
              href={data.primaryCta.href}
              className="!px-[1.8cqw] !py-[0.85cqw] !text-[max(14px,1.42cqw)]"
            >
              {data.primaryCta.label}
              <ArrowRight className="h-[1.3cqw] w-[1.3cqw] min-h-4 min-w-4" strokeWidth={1.75} />
            </PrimaryButton>
            <SecondaryButton
              href={data.secondaryCta.href}
              className="!px-[1.8cqw] !py-[0.85cqw] !text-[max(14px,1.42cqw)]"
            >
              {data.secondaryCta.label}
            </SecondaryButton>
          </div>
        </div>

        {/* Foreground portrait & wireframe sketch */}
        <DecorativeAssetLayer
          src="/assets/portrait-collage.png"
          alt="Monochrome torn-paper portrait of Anulal"
          width={433}
          height={577}
          priority
          className="absolute left-[57%] top-[29%] z-[25] w-[23.5%]"
          motionClassName="hero-collage-step [--sm-x:0px] [--sm-y:26px] [--sm-r:-3deg] [--sm-delay:480ms]"
        />

        <DecorativeAssetLayer
          src="/assets/wireframe-sketch.png"
          alt="Torn paper web wireframe sketch"
          width={577}
          height={433}
          rotationDeg={2}
          className="absolute left-[65%] top-[64%] z-[30] w-[16.8%]"
          motionClassName="hero-collage-step [--sm-x:24px] [--sm-y:18px] [--sm-r:5deg] [--sm-delay:540ms]"
        />
      </div>

      {/* Tablet & Mobile (< lg) natural stacked layout */}
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center px-5 pb-16 pt-28 sm:px-8 sm:pb-20 sm:pt-36 lg:hidden">
        <div className="relative w-full">
          <DecorativeAssetLayer
            src="/assets/checklist-note.png"
            alt="Handwritten design thinking checklist"
            width={500}
            height={500}
            rotationDeg={8}
            className="absolute -top-12 right-3 z-[25] w-24 sm:-top-14 sm:right-6 sm:w-32"
            motionClassName="hero-collage-step [--sm-x:18px] [--sm-y:-16px] [--sm-r:-5deg] [--sm-delay:60ms]"
          />

          <div className="glass-surface relative z-20 w-full rounded-[28px] p-6 sm:rounded-[34px] sm:p-10">
            <ChapterLabel>{data.chapterLabel}</ChapterLabel>

            <h1 className="mt-4 font-serif text-[length:var(--text-hero)] font-normal leading-[1.02] tracking-[-0.01em] text-[var(--color-ink)]">
              {data.headingLine1Prefix}
              {getHeadingJoinSpace(data.headingLine1Prefix, data.headingItalic)}
              <em className="font-serif text-[length:var(--text-hero-italic)] italic text-[var(--color-vermilion)]">
                {data.headingItalic}
              </em>
              <br />
              {data.headingLine2}
            </h1>

            <p className="mt-5 font-sans text-[length:var(--text-body)] font-normal leading-[1.45] text-[var(--color-graphite)]">
              {data.body}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5 sm:gap-4">
              <PrimaryButton href={data.primaryCta.href}>
                {data.primaryCta.label}
                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.75} />
              </PrimaryButton>
              <SecondaryButton href={data.secondaryCta.href}>
                {data.secondaryCta.label}
              </SecondaryButton>
            </div>
          </div>
        </div>

        {/* Preserved collage cluster below card on mobile/tablet */}
        <div className="relative mt-10 h-[380px] w-full max-w-[420px] sm:h-[510px] sm:max-w-[540px]">
          <DecorativeAssetLayer
            src="/assets/campus-sketch.png"
            alt="Sepia ink campus sketch"
            width={433}
            height={577}
            rotationDeg={-12}
            className="absolute left-[4%] top-[12%] z-[5] w-[40%]"
            motionClassName="hero-collage-step [--sm-x:-18px] [--sm-y:-14px] [--sm-r:4deg] [--sm-delay:120ms]"
          />
          <DecorativeAssetLayer
            src="/assets/st-josephs-sketch.png"
            alt="Sepia ink sketch of St. Joseph's College"
            width={433}
            height={577}
            rotationDeg={9}
            className="absolute left-[34%] top-[0%] z-[6] w-[44%]"
            motionClassName="hero-collage-step [--sm-x:16px] [--sm-y:-18px] [--sm-r:-4deg] [--sm-delay:190ms]"
          />
          <DecorativeAssetLayer
            src="/assets/pressed-leaf.png"
            alt="Pressed botanical leaf sprig"
            width={500}
            height={500}
            rotationDeg={-10}
            className="absolute left-[8%] top-[54%] z-[9] w-[22%]"
            motionClassName="hero-collage-step [--sm-x:-12px] [--sm-y:18px] [--sm-r:-6deg] [--sm-delay:260ms]"
          />
          <DecorativeAssetLayer
            src="/assets/coral-circle.png"
            alt=""
            width={500}
            height={500}
            className="absolute left-[40%] top-[22%] z-[10] w-[52%]"
            motionClassName="hero-collage-step [--sm-x:16px] [--sm-y:14px] [--sm-r:4deg] [--sm-s:0.94] [--sm-delay:330ms]"
          />
          <DecorativeAssetLayer
            src="/assets/portrait-collage.png"
            alt="Monochrome torn-paper portrait of Anulal"
            width={433}
            height={577}
            className="absolute left-[22%] top-[28%] z-[20] w-[56%]"
            motionClassName="hero-collage-step [--sm-x:0px] [--sm-y:20px] [--sm-r:-3deg] [--sm-delay:400ms]"
          />
          <DecorativeAssetLayer
            src="/assets/wireframe-sketch.png"
            alt="Torn paper web wireframe sketch"
            width={577}
            height={433}
            rotationDeg={2}
            className="absolute left-[44%] top-[68%] z-[25] w-[40%]"
            motionClassName="hero-collage-step [--sm-x:18px] [--sm-y:14px] [--sm-r:5deg] [--sm-delay:470ms]"
          />
        </div>
      </div>
    </section>
  );
}
