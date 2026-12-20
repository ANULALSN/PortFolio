interface HandwrittenNoteProps {
  children: string;
  withUnderline?: boolean;
  rotationDeg?: number;
  className?: string;
}

/**
 * Caveat handwritten margin annotation in Warm Graphite with optional curved underline.
 */
export function HandwrittenNote({
  children,
  withUnderline = true,
  rotationDeg = -14,
  className = "",
}: HandwrittenNoteProps) {
  return (
    <div
      style={{ transform: `rotate(${rotationDeg}deg)` }}
      className={`inline-flex flex-col items-start select-none ${className}`}
    >
      <span className="font-handwriting text-[length:var(--text-note)] leading-[1.15] text-[var(--color-graphite)]">
        {children}
      </span>
      {withUnderline ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 14"
          fill="none"
          className="mt-0.5 h-3 w-24 text-[var(--color-graphite)] opacity-80"
        >
          <path
            d="M2 10.5C32 4.5 78 2.5 118 4.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M28 11.5C50 8.5 70 8 88 8.5"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.6"
          />
        </svg>
      ) : null}
    </div>
  );
}
