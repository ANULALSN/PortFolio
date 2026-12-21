import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  AchievementAccentTone,
  AchievementDraftPayload,
  AchievementEditorItem,
} from "./achievements-validation";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function accentTone(value: unknown): AchievementAccentTone {
  if (value === "scribble" || value === "coral" || value === "none") {
    return value;
  }
  return "none";
}

/**
 * Loads all `achievements` rows merged with their owner-only `content_drafts`.
 * Must only be called after `requireAdmin()` has verified owner access.
 */
export async function getAchievementsEditorData(): Promise<
  AchievementEditorItem[]
> {
  const supabase = await createServerSupabaseClient();

  const [achievementsRes, draftsRes] = await Promise.all([
    supabase
      .from("achievements")
      .select(
        "id, title, description, issuing_organization, achievement_date, category, certificate_media_id, verification_url, is_featured, accent_tone, display_order, is_published, updated_at, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("content_drafts")
      .select("entity_id, draft_payload, staged_media_id, updated_at")
      .eq("entity_table", "achievements"),
  ]);

  if (achievementsRes.error) {
    throw new Error(
      `Failed to load achievements: ${achievementsRes.error.message}`
    );
  }
  if (draftsRes.error) {
    throw new Error(
      `Failed to load achievement drafts: ${draftsRes.error.message}`
    );
  }

  const draftById = new Map<
    string,
    {
      draft_payload: Record<string, unknown>;
      staged_media_id: string | null;
      updated_at: string;
    }
  >();

  for (const d of draftsRes.data ?? []) {
    draftById.set(d.entity_id, {
      draft_payload: asRecord(d.draft_payload),
      staged_media_id: d.staged_media_id ?? null,
      updated_at: d.updated_at,
    });
  }

  const items: AchievementEditorItem[] = (achievementsRes.data ?? []).map(
    (row) => {
      const draft = draftById.get(row.id);
      const payload = draft?.draft_payload ?? {};

      const data: AchievementDraftPayload = {
        title: str(payload.title, row.title),
        issuingOrganization: str(
          payload.issuing_organization,
          row.issuing_organization
        ),
        category: str(payload.category, row.category),
        achievementDate:
          "achievement_date" in payload
            ? str(payload.achievement_date, "")
            : (row.achievement_date ?? ""),
        description:
          "description" in payload
            ? str(payload.description, "")
            : (row.description ?? ""),
        certificateMediaId: draft
          ? draft.staged_media_id
          : (row.certificate_media_id ?? null),
        verificationUrl:
          "verification_url" in payload
            ? str(payload.verification_url, "")
            : (row.verification_url ?? ""),
        displayOrder: num(payload.display_order, row.display_order),
        isFeatured:
          typeof payload.is_featured === "boolean"
            ? payload.is_featured
            : Boolean(row.is_featured),
        accentTone: accentTone(payload.accent_tone ?? row.accent_tone),
      };

      return {
        id: row.id,
        isPublished: Boolean(row.is_published),
        hasDraft: Boolean(draft),
        updatedAt: draft?.updated_at ?? row.updated_at ?? null,
        data,
      };
    }
  );

  items.sort((a, b) => a.data.displayOrder - b.data.displayOrder);
  return items;
}
