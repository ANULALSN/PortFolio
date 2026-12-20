import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface ProjectLinkProps {
  href: string | null;
  label?: string;
}

/**
 * Vermilion editorial action link for project cards.
 */
export function ProjectLink({
  href,
  label = "View Project",
}: ProjectLinkProps) {
  if (!href) {
    return (
      <span className="inline-flex items-center gap-1.5 py-1 font-sans text-sm font-medium text-[var(--color-vermilion)] sm:text-base">
        {label}
        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
      </span>
    );
  }

  const isExternal = href.startsWith("http");

  return (
    <Link
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      className="inline-flex items-center gap-1.5 py-1 font-sans text-sm font-medium text-[var(--color-vermilion)] transition-transform duration-200 hover:translate-x-0.5 sm:text-base"
    >
      {label}
      <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
    </Link>
  );
}
