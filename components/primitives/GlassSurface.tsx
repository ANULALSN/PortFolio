import type { ReactNode } from "react";

interface GlassSurfaceProps {
  children: ReactNode;
  radius?: "xl" | "lg" | "md";
  glow?: "none" | "vermilion" | "sage";
  variant?: "default" | "frosted";
  className?: string;
  surfaceClassName?: string;
}

/**
 * Translucent Paper & Glass container with subtle ambient glow support.
 * Designed to overlap decorative collage layers so blurred shapes bleed through.
 */
export function GlassSurface({
  children,
  radius = "lg",
  glow = "none",
  variant = "default",
  className = "",
  surfaceClassName = "",
}: GlassSurfaceProps) {
  const radiusClass =
    radius === "xl"
      ? "rounded-[34px] lg:rounded-[50px]"
      : radius === "lg"
        ? "rounded-[24px] lg:rounded-[34px]"
        : "rounded-[var(--radius-glass-md)]";

  const surfaceClass =
    variant === "frosted"
      ? "glass-surface-frosted backdrop-blur-[36px]"
      : "glass-surface";

  return (
    <div className={`relative ${className}`}>
      {glow !== "none" ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-4 -z-10 rounded-full blur-3xl ${
            glow === "vermilion"
              ? "bg-[var(--color-glow-vermilion)]"
              : "bg-[var(--color-glow-sage)]"
          }`}
        />
      ) : null}
      <div
        className={`${surfaceClass} relative z-10 ${radiusClass} p-[clamp(1.5rem,3vw,2.75rem)] ${surfaceClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
