import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type PrimaryButtonBaseProps = {
  children: ReactNode;
  className?: string;
};

type PrimaryButtonAsLink = PrimaryButtonBaseProps & {
  href: string;
  onClick?: never;
  type?: never;
};

type PrimaryButtonAsButton = PrimaryButtonBaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

export type PrimaryButtonProps = PrimaryButtonAsLink | PrimaryButtonAsButton;

const sharedClasses =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-vermilion)] px-7 py-3.5 font-sans font-medium text-[length:var(--text-button)] leading-none text-white transition-[color,background-color,transform] duration-200 hover:bg-[var(--color-vermilion-hover)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-vermilion)] cursor-pointer";

/**
 * Solid Vermilion pill CTA button/link.
 */
export function PrimaryButton(props: PrimaryButtonProps) {
  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={`${sharedClasses} ${props.className ?? ""}`}>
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
