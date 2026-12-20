"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyEmailButtonProps {
  email: string;
}

/**
 * Subtle copy-to-clipboard button beside the public email address
 * with temporary confirmation state.
 */
export function CopyEmailButton({ email }: CopyEmailButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Email copied to clipboard" : "Copy email address"}
      title={copied ? "Copied!" : "Copy email address"}
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-divider)] bg-[var(--color-glass-elevated)]/60 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] transition-colors hover:border-[var(--color-vermilion)] hover:text-[var(--color-ink)] cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--color-vermilion)]" strokeWidth={2} />
          <span className="text-[var(--color-ink)]">Copied</span>
        </>
      ) : (
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
    </button>
  );
}
