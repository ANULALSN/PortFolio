import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface VerifiedAdmin {
  userId: string;
  email: string;
}

/**
 * Per-request memoized owner verification. Never persisted across requests.
 * Must only be called after `await connection()` so Next.js 16 Cache Components
 * always evaluates it dynamically at request time.
 */
const verifyAdminForCurrentRequest = cache(
  async (): Promise<VerifiedAdmin | null> => {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user || !user.email) {
        return null;
      }

      const { data: isOwner, error: ownerError } = await supabase.rpc(
        "is_portfolio_owner"
      );

      if (ownerError || isOwner !== true) {
        return null;
      }

      return {
        userId: user.id,
        email: user.email,
      };
    } catch {
      return null;
    }
  }
);

/**
 * Verifies the current request has a valid Supabase Auth user AND is an
 * explicitly authorized owner in `public.portfolio_owners` via `is_portfolio_owner()`.
 * Calls `connection()` so Next.js 16 Cache Components always evaluates this at
 * request time (never prerendered or cached). Deduplicated per request via `React.cache`.
 * Fails closed (returns null).
 */
export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  await connection();
  return verifyAdminForCurrentRequest();
}

/**
 * Enforces owner authorization in Server Components / layouts.
 * Redirects unauthenticated or non-owner requests to `/admin/login`.
 */
export async function requireAdmin(
  loginPath = "/admin/login"
): Promise<VerifiedAdmin> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    redirect(loginPath);
  }
  return admin;
}

/**
 * Enforces owner authorization in Server Actions and Route Handlers.
 * Throws an error instead of redirecting.
 */
export async function assertAdmin(): Promise<VerifiedAdmin> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    throw new Error("Unauthorized: administrator access required.");
  }
  return admin;
}
