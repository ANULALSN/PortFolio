interface ChapterLabelProps {
  children: string;
  tone?: "ink" | "vermilion" | "graphite";
  className?: string;
}

/**
 * DM Mono uppercase eyebrow label with 8% letter spacing (spec.pdf).
 */
export function ChapterLabel({
  children,
  tone = "ink",
  className = "",
}: ChapterLabelProps) {
  const toneClass =
    tone === "vermilion"
      ? "text-[var(--color-vermilion)]"
      : tone === "graphite"
        ? "text-[var(--color-graphite)]"
        : "text-[var(--color-ink)]";

  return (
    <p
      className={`font-mono uppercase tracking-[0.08em] text-[length:var(--text-label)] leading-[1.3] ${toneClass} ${className}`}
    >
      {children}
    </p>
  );
}
