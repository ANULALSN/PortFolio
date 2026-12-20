import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface StudioOverviewStats {
  projectsTotal: number;
  projectsPublished: number;
  achievementsTotal: number;
  achievementsPublished: number;
  draftsCount: number;
  mediaCount: number;
}

/**
 * Fetches live database counts for the Studio overview.
 * Must only be called after `requireAdmin()` has verified owner access.
 */
export async function getStudioOverviewStats(): Promise<StudioOverviewStats> {
  const supabase = await createServerSupabaseClient();

  const [
    projectsTotalRes,
    projectsPubRes,
    achievementsTotalRes,
    achievementsPubRes,
    draftsRes,
    mediaRes,
  ] = await Promise.all([
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("achievements").select("id", { count: "exact", head: true }),
    supabase
      .from("achievements")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase.from("content_drafts").select("id", { count: "exact", head: true }),
    supabase
      .from("media_assets")
      .select("id", { count: "exact", head: true })
      .neq("status", "archived"),
  ]);

  return {
    projectsTotal: projectsTotalRes.count ?? 0,
    projectsPublished: projectsPubRes.count ?? 0,
    achievementsTotal: achievementsTotalRes.count ?? 0,
    achievementsPublished: achievementsPubRes.count ?? 0,
    draftsCount: draftsRes.count ?? 0,
    mediaCount: mediaRes.count ?? 0,
  };
}
