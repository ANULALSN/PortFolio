export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

/**
 * Returns validated public Supabase environment variables.
 * Uses static process.env lookups so Next.js can inline NEXT_PUBLIC_* values in client bundles.
 */
export function getSupabaseEnv(): SupabaseEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL. Configure it in .env.local."
    );
  }

  if (!publishableKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Configure it in .env.local."
    );
  }

  return { url, publishableKey };
}
