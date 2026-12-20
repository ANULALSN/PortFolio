import type { ReactNode } from "react";

interface SectionContainerProps {
  id?: string;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * Standard horizontal container and vertical rhythm for portfolio chapters.
 * Allows natural vertical scrolling without fixed viewport height clipping.
 */
export function SectionContainer({
  id,
  children,
  className = "",
  innerClassName = "",
}: SectionContainerProps) {
  return (
    <section
      id={id}
      className={`relative w-full overflow-x-clip py-[var(--section-py)] px-[var(--gutter-x)] ${className}`}
    >
      <div
        className={`relative mx-auto w-full max-w-[var(--container-max)] ${innerClassName}`}
      >
        {children}
      </div>
    </section>
  );
}
