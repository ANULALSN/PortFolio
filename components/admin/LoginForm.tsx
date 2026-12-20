"use client";

import { useActionState } from "react";
import { signInAction, type LoginActionState } from "@/app/admin/actions";
import { PrimaryButton } from "@/components/primitives";

interface LoginFormProps {
  nextPath?: string;
  initialError?: string | null;
}

const initialState: LoginActionState = { error: null };

export function LoginForm({ nextPath = "/admin", initialError = null }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    initialState
  );

  const errorMessage = state.error ?? initialError;

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <input type="hidden" name="next" value={nextPath} />

      <div className="space-y-2">
        <label
          htmlFor="admin-email"
          className="block font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]"
        >
          Email
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          placeholder="you@example.com"
          className="w-full rounded-[14px] border border-[var(--color-divider)] bg-white/55 px-4 py-3 font-sans text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="admin-password"
          className="block font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--color-graphite)]"
        >
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isPending}
          placeholder="••••••••••••"
          className="w-full rounded-[14px] border border-[var(--color-divider)] bg-white/55 px-4 py-3 font-sans text-[15px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60"
        />
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--color-vermilion)]/30 bg-[var(--color-vermilion)]/10 px-4 py-3 font-sans text-[14px] text-[var(--color-ink)]"
        >
          {errorMessage}
        </div>
      ) : null}

      <PrimaryButton
        type="submit"
        disabled={isPending}
        className="w-full !py-3.5 !text-[16px] disabled:opacity-60"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </PrimaryButton>
    </form>
  );
}
