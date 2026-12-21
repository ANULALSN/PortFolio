import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Creates a server-only Supabase client using `SUPABASE_SERVICE_ROLE_KEY`.
 * NEVER import this in Client Components or expose the key to the browser.
 * Only used for controlled server-side operations (e.g. signing verified
 * published document URLs in `/api/documents/[id]`).
 */
export function createServiceRoleSupabaseClient(): SupabaseClient {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_SERVICE_ROLE_KEY. Configure it as a server-only environment variable."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
