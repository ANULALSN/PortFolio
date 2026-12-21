import type { ElementType } from "react";

interface EditorialHeadingProps {
  prefix: string;
  italicAccent?: string;
  suffix?: string;
  variant?: "hero" | "section";
  as?: ElementType;
  className?: string;
}

const NO_SPACE_BEFORE = /^[.,!?;:)'"’”\]\s]/;
const NO_SPACE_AFTER = /[(\['"‘“\s]$/;

/**
 * Returns a single natural space between adjacent heading fragments when
 * CMS trimming removed trailing/leading whitespace, without duplicating
 * existing whitespace or inserting spaces before punctuation.
 */
export function getHeadingJoinSpace(
  left?: string | null,
  right?: string | null
): string {
  if (!left || !right) return "";
  if (NO_SPACE_AFTER.test(left) || NO_SPACE_BEFORE.test(right)) return "";
  return " ";
}

/**
 * Instrument Serif display heading with optional inline Vermilion italic accent.
 */
export function EditorialHeading({
  prefix,
  italicAccent,
  suffix,
  variant = "section",
  as: Component = "h2",
  className = "",
}: EditorialHeadingProps) {
  const sizeClass =
    variant === "hero"
      ? "text-[length:var(--text-hero)] leading-[1.02]"
      : "text-[length:var(--text-section-heading)] leading-[1.06]";

  const italicSizeClass =
    variant === "hero"
      ? "text-[length:var(--text-hero-italic)]"
      : "text-[length:var(--text-section-heading)]";

  const spaceBeforeItalic = getHeadingJoinSpace(prefix, italicAccent);
  const spaceAfterItalic = getHeadingJoinSpace(italicAccent, suffix);

  return (
    <Component
      className={`font-serif font-normal tracking-[-0.01em] text-[var(--color-ink)] ${sizeClass} ${className}`}
    >
      {prefix}
      {spaceBeforeItalic}
      {italicAccent ? (
        <em
          className={`font-serif italic text-[var(--color-vermilion)] ${italicSizeClass}`}
        >
          {italicAccent}
        </em>
      ) : null}
      {spaceAfterItalic}
      {suffix ?? null}
    </Component>
  );
}
