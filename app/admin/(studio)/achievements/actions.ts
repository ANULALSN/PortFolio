"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import {
  validateAchievementDraftInput,
  type AchievementDraftPayload,
} from "@/lib/studio/achievements-validation";
import { validateOptionalUuid } from "@/lib/studio/pages-validation";
import { validateDisplayOrder } from "@/lib/studio/projects-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface AchievementActionResult {
  ok: boolean;
  error?: string;
  warning?: string;
  achievementId?: string;
  updatedAt?: string;
  revertedData?: AchievementDraftPayload;
}

async function verifyCertificatePdfAsset(
  supabase: SupabaseClient,
  mediaId: string | null
): Promise<void> {
  if (!mediaId) return;

  const { data: asset, error } = await supabase
    .from("media_assets")
    .select("id, mime_type, status")
    .eq("id", mediaId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify certificate PDF: ${error.message}`);
  }
  if (!asset || asset.status === "archived") {
    throw new Error("Selected certificate PDF does not exist or is archived.");
  }
  if (asset.mime_type !== "application/pdf") {
    throw new Error("Selected certificate asset must be a PDF document.");
  }
}

function toDraftPayload(
  data: AchievementDraftPayload
): Record<string, unknown> {
  return {
    title: data.title,
    issuing_organization: data.issuingOrganization,
    category: data.category,
    achievement_date: data.achievementDate || null,
    description: data.description || null,
    verification_url: data.verificationUrl || null,
    is_featured: data.isFeatured,
    accent_tone: data.accentTone,
    display_order: data.displayOrder,
    media_action: data.certificateMediaId ? "replace" : "remove",
  };
}

export async function createAchievementDraftAction(
  input: AchievementDraftPayload
): Promise<AchievementActionResult> {
  try {
    const admin = await assertAdmin();
    const validated = validateAchievementDraftInput(input);
    const supabase = await createServerSupabaseClient();

    await verifyCertificatePdfAsset(supabase, validated.certificateMediaId);

    // Insert unpublished anchor record so content_drafts has a valid entity_id.
    // RLS hides `is_published = false` from `anon` and non-owners.
    const { data: created, error: insertError } = await supabase
      .from("achievements")
      .insert({
        title: validated.title,
        issuing_organization: validated.issuingOrganization,
        category: validated.category,
        achievement_date: validated.achievementDate || null,
        description: validated.description || null,
        certificate_media_id: null,
        verification_url: validated.verificationUrl || null,
        is_featured: validated.isFeatured,
        accent_tone: validated.accentTone,
        display_order: validated.displayOrder,
        is_published: false,
        published_at: null,
      })
      .select("id")
      .single();

    if (insertError || !created) {
      throw new Error(
        `Failed to create achievement draft anchor: ${insertError?.message ?? "Unknown error"}`
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "achievements",
          entity_id: created.id,
          draft_payload: toDraftPayload(validated),
          staged_media_id: validated.certificateMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      await supabase
        .from("achievements")
        .delete()
        .eq("id", created.id)
        .eq("is_published", false);
      throw new Error(
        `Failed to save achievement draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidatePath("/admin/achievements");
    revalidatePath("/admin");

    return {
      ok: true,
      achievementId: created.id,
      updatedAt: draft.updated_at,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create achievement draft.",
    };
  }
}

export async function saveAchievementDraftAction(input: {
  id: string;
  data: AchievementDraftPayload;
}): Promise<AchievementActionResult> {
  try {
    const admin = await assertAdmin();
    const achievementId = validateOptionalUuid(input.id, "achievement");
    if (!achievementId) {
      throw new Error("Achievement ID is required.");
    }

    const validated = validateAchievementDraftInput(input.data);
    const supabase = await createServerSupabaseClient();

    const [{ data: existing, error: lookupError }] = await Promise.all([
      supabase
        .from("achievements")
        .select("id")
        .eq("id", achievementId)
        .maybeSingle(),
      verifyCertificatePdfAsset(supabase, validated.certificateMediaId),
    ]);

    if (lookupError) {
      throw new Error(`Failed to verify achievement: ${lookupError.message}`);
    }
    if (!existing) {
      throw new Error("Achievement record not found.");
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "achievements",
          entity_id: achievementId,
          draft_payload: toDraftPayload(validated),
          staged_media_id: validated.certificateMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      throw new Error(
        `Failed to save achievement draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidatePath("/admin/achievements");
    revalidatePath("/admin");

    return {
      ok: true,
      achievementId,
      updatedAt: draft.updated_at,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to save achievement draft.",
    };
  }
}

export async function reorderAchievementsDraftAction(
  orderedIds: string[]
): Promise<AchievementActionResult> {
  try {
    const admin = await assertAdmin();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new Error("Achievement order list is required.");
    }

    const cleanIds: string[] = [];
    const seen = new Set<string>();
    for (const rawId of orderedIds) {
      const id = validateOptionalUuid(rawId, "achievement");
      if (!id) throw new Error("Invalid achievement identifier in order list.");
      if (seen.has(id)) throw new Error("Duplicate achievement in order list.");
      seen.add(id);
      cleanIds.push(id);
    }

    const supabase = await createServerSupabaseClient();
    const [achievementsRes, draftsRes] = await Promise.all([
      supabase
        .from("achievements")
        .select(
          "id, title, description, issuing_organization, achievement_date, category, certificate_media_id, verification_url, is_featured, accent_tone, display_order"
        )
        .in("id", cleanIds),
      supabase
        .from("content_drafts")
        .select("entity_id, draft_payload, staged_media_id")
        .eq("entity_table", "achievements")
        .in("entity_id", cleanIds),
    ]);

    if (achievementsRes.error) {
      throw new Error(
        `Failed to load achievements: ${achievementsRes.error.message}`
      );
    }
    if (draftsRes.error) {
      throw new Error(`Failed to load drafts: ${draftsRes.error.message}`);
    }

    const achMap = new Map(
      (achievementsRes.data ?? []).map((a) => [a.id, a])
    );
    const draftMap = new Map(
      (draftsRes.data ?? []).map((d) => [d.entity_id, d])
    );

    const upserts: Array<{
      entity_table: "achievements";
      entity_id: string;
      draft_payload: Record<string, unknown>;
      staged_media_id: string | null;
      updated_by: string;
    }> = [];

    for (let index = 0; index < cleanIds.length; index++) {
      const id = cleanIds[index];
      const newOrder = validateDisplayOrder(index + 1);
      const ach = achMap.get(id);
      if (!ach) {
        throw new Error("One or more achievements could not be found.");
      }

      const existingDraft = draftMap.get(id);
      const prevPayload =
        existingDraft?.draft_payload &&
        typeof existingDraft.draft_payload === "object" &&
        !Array.isArray(existingDraft.draft_payload)
          ? (existingDraft.draft_payload as Record<string, unknown>)
          : {};

      const currentOrder =
        typeof prevPayload.display_order === "number"
          ? prevPayload.display_order
          : ach.display_order;

      if (currentOrder === newOrder) {
        continue;
      }

      const basePayload: Record<string, unknown> = existingDraft
        ? prevPayload
        : {
            title: ach.title,
            issuing_organization: ach.issuing_organization,
            category: ach.category,
            achievement_date: ach.achievement_date ?? null,
            description: ach.description ?? null,
            verification_url: ach.verification_url ?? null,
            is_featured: Boolean(ach.is_featured),
            accent_tone: ach.accent_tone ?? "none",
            media_action: "keep",
          };

      upserts.push({
        entity_table: "achievements",
        entity_id: id,
        draft_payload: {
          ...basePayload,
          display_order: newOrder,
        },
        staged_media_id: existingDraft
          ? (existingDraft.staged_media_id ?? null)
          : (ach.certificate_media_id ?? null),
        updated_by: admin.userId,
      });
    }

    if (upserts.length > 0) {
      const { error: upsertError } = await supabase
        .from("content_drafts")
        .upsert(upserts, { onConflict: "entity_table,entity_id" });

      if (upsertError) {
        throw new Error(`Failed to save order drafts: ${upsertError.message}`);
      }
    }

    revalidatePath("/admin/achievements");
    revalidatePath("/admin");

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to reorder achievement drafts.",
    };
  }
}

export async function discardAchievementDraftAction(
  rawAchievementId: string
): Promise<AchievementActionResult> {
  try {
    await assertAdmin();
    const achievementId = validateOptionalUuid(
      rawAchievementId,
      "achievement"
    );
    if (!achievementId) {
      throw new Error("Achievement ID is required.");
    }

    const supabase = await createServerSupabaseClient();
    const { data: achievement, error: fetchError } = await supabase
      .from("achievements")
      .select("id, is_published")
      .eq("id", achievementId)
      .maybeSingle();

    if (fetchError) {
      throw new Error(`Failed to verify achievement: ${fetchError.message}`);
    }
    if (!achievement) {
      throw new Error("Achievement not found.");
    }

    const { error: draftDeleteError } = await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_table", "achievements")
      .eq("entity_id", achievementId);

    if (draftDeleteError) {
      throw new Error(`Failed to discard draft: ${draftDeleteError.message}`);
    }

    let revertedData: AchievementDraftPayload | undefined;
    if (!achievement.is_published) {
      const { error: anchorDeleteError } = await supabase
        .from("achievements")
        .delete()
        .eq("id", achievementId)
        .eq("is_published", false);

      if (anchorDeleteError) {
        throw new Error(
          `Draft discarded, but failed to remove unpublished achievement record: ${anchorDeleteError.message}`
        );
      }
    } else {
      const { data: pubRow } = await supabase
        .from("achievements")
        .select(
          "title, description, issuing_organization, achievement_date, category, certificate_media_id, verification_url, is_featured, accent_tone, display_order"
        )
        .eq("id", achievementId)
        .maybeSingle();

      if (pubRow) {
        revertedData = {
          title: pubRow.title,
          issuingOrganization: pubRow.issuing_organization,
          category: pubRow.category,
          achievementDate: pubRow.achievement_date ?? "",
          description: pubRow.description ?? "",
          certificateMediaId: pubRow.certificate_media_id ?? null,
          verificationUrl: pubRow.verification_url ?? "",
          displayOrder: pubRow.display_order,
          isFeatured: Boolean(pubRow.is_featured),
          accentTone:
            pubRow.accent_tone === "scribble" || pubRow.accent_tone === "coral"
              ? pubRow.accent_tone
              : "none",
        };
      }
    }

    revalidatePath("/admin/achievements");
    revalidatePath("/admin");

    return { ok: true, achievementId, revertedData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to discard achievement draft.",
    };
  }
}

export async function publishAchievementAction(input: {
  id: string;
  expectedUpdatedAt?: string | null;
}): Promise<AchievementActionResult> {
  const { publishEntityDraft } = await import("@/lib/studio/publish");
  const res = await publishEntityDraft({
    entityTable: "achievements",
    entityId: input.id,
    expectedUpdatedAt: input.expectedUpdatedAt,
  });
  return {
    ok: res.ok,
    error: res.error,
    warning: res.warning,
    achievementId: input.id,
  };
}
