import Image from "next/image";

interface ProjectThumbnailProps {
  src: string | null;
  alt: string;
  title: string;
  category: string;
  aspectClassName?: string;
  placeholderTheme?: "dark" | "paper";
}

/**
 * Renders a lazy-loaded project thumbnail or a clean editorial placeholder
 * until real project media is uploaded via the CMS.
 */
export function ProjectThumbnail({
  src,
  alt,
  title,
  category,
  aspectClassName = "aspect-[16/10]",
  placeholderTheme = "dark",
}: ProjectThumbnailProps) {
  if (src) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-[18px] border border-black/10 bg-[#dfd8cb] ${aspectClassName}`}
      >
        <Image
          src={src}
          alt={alt}
          fill
          loading="lazy"
          unoptimized={src.startsWith("http") || src.startsWith("/api/")}
          sizes="(max-width: 768px) 100vw, (max-width: 1340px) 50vw, 600px"
          className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const isDark = placeholderTheme === "dark";

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[18px] border px-6 text-center ${aspectClassName} ${
        isDark
          ? "border-[#252d40] bg-[#161c2b] text-[#e8ecf4]"
          : "border-[var(--color-divider)] bg-[var(--color-canvas)]/90 text-[var(--color-ink)]"
      }`}
    >
      <span
        className={`font-mono text-[11px] uppercase tracking-[0.12em] ${
          isDark ? "text-[#8e9ab5]" : "text-[var(--color-graphite)]"
        }`}
      >
        {category} · PREVIEW PLACEHOLDER
      </span>
      <p className="mt-2 font-serif text-2xl sm:text-3xl">{title}</p>
    </div>
  );
}
