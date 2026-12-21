import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Design System — Anulal",
  robots: { index: false, follow: false },
};
import {
  ArrowDown,
  ArrowRight,
  Code2,
  Cpu,
  Database,
  MapPin,
  PlayCircle,
} from "lucide-react";
import {
  ChapterLabel,
  DecorativeAssetLayer,
  EditorialHeading,
  GlassSurface,
  HandwrittenNote,
  PaperTextureLayer,
  PrimaryButton,
  SecondaryButton,
  SectionContainer,
} from "@/components/primitives";

const BRAND_COLORS = [
  { name: "Vermilion", token: "--color-vermilion", hex: "#E4572E", status: "Verified" },
  { name: "Warm Graphite", token: "--color-graphite", hex: "#6B655C", status: "Verified" },
  { name: "Muted Sage", token: "--color-sage", hex: "#A8B5A0", status: "Verified" },
  { name: "Slate Blue", token: "--color-slate", hex: "#3E4C6D", status: "Verified" },
  { name: "Canvas Base", token: "--color-canvas", hex: "#ECE9E3", status: "Estimated" },
  { name: "Ink Primary", token: "--color-ink", hex: "#141413", status: "Estimated" },
];

const PROCESSED_ASSETS = [
  { name: "checklist-note.png", w: 500, h: 500, note: "Defringed" },
  { name: "portrait-collage.png", w: 433, h: 577, note: "Defringed" },
  { name: "coral-circle.png", w: 500, h: 500, note: "Defringed" },
  { name: "wireframe-sketch.png", w: 577, h: 433, note: "Defringed" },
  { name: "pressed-leaf.png", w: 500, h: 500, note: "Defringed" },
  { name: "campus-sketch.png", w: 433, h: 577, note: "Original" },
  { name: "st-josephs-sketch.png", w: 433, h: 577, note: "Original" },
  { name: "courtyard-sketch.png", w: 433, h: 577, note: "Original" },
  { name: "torn-paper-kraft.png", w: 536, h: 246, note: "Cropped + Defringed" },
  { name: "torn-paper-light.png", w: 270, h: 166, note: "Cropped + Defringed" },
  { name: "torn-paper-tan.png", w: 279, h: 162, note: "Cropped + Defringed" },
  { name: "crayon-scribble.png", w: 298, h: 288, note: "Cropped" },
  { name: "crayon-star.png", w: 240, h: 239, note: "Cropped" },
  { name: "crayon-arrow.png", w: 321, h: 285, note: "Cropped" },
  { name: "study-assistant-sketch.png", w: 380, h: 220, note: "Original" },
];

const TOOL_ICONS = [
  { name: "React", file: "react.svg" },
  { name: "Next.js", file: "nextjs.svg" },
  { name: "Node.js", file: "nodejs.svg" },
  { name: "Express", file: "express.svg" },
  { name: "PostgreSQL", file: "postgresql.svg" },
  { name: "MongoDB", file: "mongodb.svg" },
  { name: "Java", file: "java.svg" },
  { name: "FastAPI", file: "fastapi.svg" },
  { name: "Python", file: "python.svg" },
  { name: "Claude Code", file: "claude.svg" },
  { name: "Ollama", file: "ollama.svg" },
  { name: "Qdrant", file: "qdrant.svg" },
  { name: "Figma", file: "figma.svg" },
  { name: "Premiere Pro", file: "premierepro.svg" },
  { name: "After Effects", file: "aftereffects.svg" },
  { name: "CapCut", file: "capcut.svg" },
];

export default function DesignSystemPreviewPage() {
  return (
    <main className="relative min-h-screen w-full overflow-x-clip">
      <PaperTextureLayer />

      <SectionContainer className="relative z-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <ChapterLabel>INTERNAL PREVIEW — PHASE 2</ChapterLabel>
            <EditorialHeading
              prefix="Paper & "
              italicAccent="Glass"
              suffix=" System"
              variant="hero"
              as="h1"
              className="mt-3"
            />
          </div>
          <HandwrittenNote className="mt-4">
            Design Tokens &amp; Primitives
          </HandwrittenNote>
        </div>

        {/* 1. Colour Palette */}
        <div className="mt-14">
          <ChapterLabel tone="graphite">01 — COLOUR PALETTE</ChapterLabel>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {BRAND_COLORS.map((swatch) => (
              <GlassSurface key={swatch.token} radius="md" className="h-full">
                <div
                  className="h-16 w-full rounded-xl border border-black/10"
                  style={{ backgroundColor: swatch.hex }}
                />
                <p className="mt-3 font-sans text-sm font-medium text-[var(--color-ink)]">
                  {swatch.name}
                </p>
                <p className="font-mono text-xs text-[var(--color-graphite)]">
                  {swatch.hex}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[var(--color-vermilion)]">
                  {swatch.status}
                </p>
              </GlassSurface>
            ))}
          </div>
        </div>

        {/* 2. Typography Scale */}
        <div className="mt-16">
          <ChapterLabel tone="graphite">02 — TYPOGRAPHY SCALE (1440PX CLAMP)</ChapterLabel>
          <GlassSurface radius="lg" className="mt-5 space-y-6">
            <div>
              <span className="font-mono text-xs text-[var(--color-graphite)]">
                Hero + Hero Italic (Instrument Serif, 104px / 100px @ 1440px)
              </span>
              <EditorialHeading
                prefix="I build "
                italicAccent="beyond "
                suffix="interfaces."
                variant="hero"
                as="p"
              />
            </div>
            <div>
              <span className="font-mono text-xs text-[var(--color-graphite)]">
                Section Heading (Instrument Serif, 80px @ 1440px)
              </span>
              <EditorialHeading
                prefix="Moments that "
                italicAccent="Counted"
                variant="section"
                as="p"
              />
            </div>
            <div>
              <span className="font-mono text-xs text-[var(--color-graphite)]">
                Label (DM Mono Regular, 20px @ 1440px, 8% tracking)
              </span>
              <ChapterLabel className="mt-1">CHAPTER 04 — RECOGNITION</ChapterLabel>
            </div>
            <div>
              <span className="font-mono text-xs text-[var(--color-graphite)]">
                Body (Inter Regular, 28px @ 1440px)
              </span>
              <p className="mt-1 max-w-2xl font-sans text-[length:var(--text-body)] leading-[1.45] text-[var(--color-graphite)]">
                I design web interfaces, build backend systems, and create AI
                tools that run on your own computer.
              </p>
            </div>
            <div>
              <span className="font-mono text-xs text-[var(--color-graphite)]">
                Note (Caveat Regular, 26px @ 1440px)
              </span>
              <div className="mt-2">
                <HandwrittenNote rotationDeg={-6}>Always Observing</HandwrittenNote>
              </div>
            </div>
          </GlassSurface>
        </div>

        {/* 3. Glass Surface Layering + Buttons */}
        <div className="mt-16">
          <ChapterLabel tone="graphite">
            03 — GLASS DEPTH, COLLAGE OVERLAP &amp; BUTTONS
          </ChapterLabel>
          <div className="relative mt-6 grid items-center gap-8 lg:grid-cols-12">
            <div className="relative lg:col-span-7">
              <DecorativeAssetLayer
                src="/assets/coral-circle.png"
                alt="Torn coral paper circle"
                width={500}
                height={500}
                className="pointer-events-none absolute -right-12 -top-12 z-0 w-56 opacity-95"
              />
              <DecorativeAssetLayer
                src="/assets/pressed-leaf.png"
                alt="Pressed leaf sprig"
                width={500}
                height={500}
                rotationDeg={-12}
                className="pointer-events-none absolute -bottom-10 -left-8 z-0 w-44 opacity-90"
              />
              <GlassSurface radius="lg" glow="vermilion" className="relative z-10">
                <ChapterLabel>CHAPTER 01 - HELLO</ChapterLabel>
                <EditorialHeading
                  prefix="Paper & "
                  italicAccent="Translucent"
                  suffix=" Depth"
                  variant="section"
                  as="h3"
                  className="mt-3"
                />
                <p className="mt-4 font-sans text-[length:var(--text-body)] leading-[1.45] text-[var(--color-graphite)]">
                  Decorative collage elements sit beneath translucent glass
                  surfaces so organic shapes and colours bleed softly through.
                </p>
                <div className="mt-7 flex flex-wrap gap-4">
                  <PrimaryButton>
                    View my work <ArrowRight className="h-5 w-5" strokeWidth={1.75} />
                  </PrimaryButton>
                  <SecondaryButton>
                    Download résumé <ArrowDown className="h-5 w-5" strokeWidth={1.75} />
                  </SecondaryButton>
                </div>
              </GlassSurface>
            </div>

            <div className="lg:col-span-5">
              <GlassSurface radius="md">
                <ChapterLabel tone="vermilion">LUCIDE CATEGORY ICONS</ChapterLabel>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {[
                    { label: "Development", Icon: Code2 },
                    { label: "Data & Backend", Icon: Database },
                    { label: "AI & Systems", Icon: Cpu },
                    { label: "Creative", Icon: PlayCircle },
                    { label: "Location", Icon: MapPin },
                  ].map(({ label, Icon }) => (
                    <div key={label} className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-vermilion)]/10 text-[var(--color-vermilion)]">
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <span className="font-sans text-sm text-[var(--color-ink)]">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassSurface>
            </div>
          </div>
        </div>

        {/* 4. Brand & Tool Icons */}
        <div className="mt-16">
          <ChapterLabel tone="graphite">04 — TOOLKIT BRAND SVG ICONS (16 / 16)</ChapterLabel>
          <GlassSurface radius="lg" className="mt-5">
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-8">
              {TOOL_ICONS.map((tool) => (
                <div key={tool.name} className="flex items-center gap-3">
                  <Image
                    src={`/assets/icons/${tool.file}`}
                    alt={tool.name}
                    width={24}
                    height={24}
                    className="h-6 w-6 shrink-0 object-contain"
                  />
                  <span className="font-mono text-xs text-[var(--color-ink)]">
                    {tool.name}
                  </span>
                </div>
              ))}
            </div>
          </GlassSurface>
        </div>

        {/* 5. Processed Collage Assets */}
        <div className="mt-16">
          <ChapterLabel tone="graphite">
            05 — PROCESSED COLLAGE &amp; ILLUSTRATION ASSETS
          </ChapterLabel>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {PROCESSED_ASSETS.map((asset) => (
              <GlassSurface key={asset.name} radius="md" className="flex flex-col">
                <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-black/[0.03] p-2">
                  <Image
                    src={`/assets/${asset.name}`}
                    alt={asset.name}
                    width={asset.w}
                    height={asset.h}
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <p className="mt-3 truncate font-mono text-[11px] text-[var(--color-ink)]">
                  {asset.name}
                </p>
                <p className="font-mono text-[10px] text-[var(--color-graphite)]">
                  {asset.w}×{asset.h} · {asset.note}
                </p>
              </GlassSurface>
            ))}
          </div>
        </div>
      </SectionContainer>
    </main>
  );
}
