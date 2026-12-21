import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type SecondaryButtonBaseProps = {
  children: ReactNode;
  className?: string;
  download?: boolean | string;
};

type SecondaryButtonAsLink = SecondaryButtonBaseProps & {
  href: string;
  onClick?: never;
  type?: never;
};

type SecondaryButtonAsButton = SecondaryButtonBaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type SecondaryButtonProps = SecondaryButtonAsLink | SecondaryButtonAsButton;

const sharedClasses =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-slate)] bg-transparent px-7 py-3.5 font-sans font-medium text-[length:var(--text-button)] leading-none text-[var(--color-ink)] transition-[color,background-color,transform] duration-200 hover:bg-[var(--color-glass-elevated)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-slate)] cursor-pointer";

/**
 * Slate Blue outlined pill button/link.
 */
export function SecondaryButton(props: SecondaryButtonProps) {
  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        download={props.download}
        className={`${sharedClasses} ${props.className ?? ""}`}
      >
        {props.children}
      </Link>
    );
  }

  const { children, className = "", type = "button", ...rest } = props;
  return (
    <button
      type={type}
      className={`${sharedClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
