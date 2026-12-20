import Link from "next/link";
import {
  ChapterLabel,
  EditorialHeading,
  GlassSurface,
} from "@/components/primitives";

interface StudioModulePlaceholderProps {
  eyebrow: string;
  titlePrefix: string;
  titleItalic: string;
  description: string;
  upcomingCapabilities: string[];
}

export function StudioModulePlaceholder({
  eyebrow,
  titlePrefix,
  titleItalic,
  description,
  upcomingCapabilities,
}: StudioModulePlaceholderProps) {
  return (
    <div className="space-y-6 pt-1">
      <header className="space-y-2">
        <ChapterLabel tone="graphite">{eyebrow}</ChapterLabel>
        <EditorialHeading
          as="h1"
          prefix={titlePrefix}
          italicAccent={titleItalic}
          suffix="."
          className="!text-[clamp(2rem,3.4vw,2.75rem)]"
        />
        <p className="max-w-[58ch] font-sans text-[15px] leading-relaxed text-[var(--color-graphite)]">
          {description}
        </p>
      </header>

      <GlassSurface
        variant="frosted"
        radius="lg"
        glow="sage"
        surfaceClassName="!p-6 sm:!p-8 space-y-5"
      >
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--color-sage)]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
            Module Ready for Phase 4C.2+
          </span>
        </div>

        <ul className="space-y-2.5 border-t border-[var(--color-divider)] pt-4">
          {upcomingCapabilities.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 font-sans text-[14px] text-[var(--color-ink)]"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-vermilion)]/75" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-[var(--color-divider)] pt-4">
          <Link
            href="/admin"
            className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-vermilion)] transition-opacity hover:opacity-80"
          >
            ← Back to overview
          </Link>
        </div>
      </GlassSurface>
    </div>
  );
}
