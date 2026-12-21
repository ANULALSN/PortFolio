import "server-only";
import crypto from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import {
  cleanupPromotedStagingSource,
  promoteMediaAsset,
  rollbackPromotedMedia,
  type PromotionResult,
  type PromotionTargetKind,
} from "@/lib/studio/media-promotion";
import { validateOptionalUuid } from "@/lib/studio/pages-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type PublishableEntityTable =
  | "site_settings"
  | "portfolio_sections"
  | "projects"
  | "achievements"
  | "toolkit_categories"
  | "toolkit_items"
  | "current_explorations";

export interface PublishEntityResult {
  ok: boolean;
  error?: string;
  warning?: string;
  uncertainOutcome?: boolean;
  publishedAt?: string;
}

const VALID_TABLES = new Set<PublishableEntityTable>([
  "site_settings",
  "portfolio_sections",
  "projects",
  "achievements",
  "toolkit_categories",
  "toolkit_items",
  "current_explorations",
]);

function getMediaTargetKind(
  entityTable: PublishableEntityTable
): PromotionTargetKind | null {
  if (entityTable === "projects" || entityTable === "current_explorations") {
    return "public-image";
  }
  if (
    entityTable === "achievements" ||
    entityTable === "portfolio_sections" ||
    entityTable === "site_settings"
  ) {
    return "private-document";
  }
  return null;
}

function revalidateAfterPublish(entityTable: PublishableEntityTable) {
  updateTag("portfolio-public");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/preview");
  revalidatePath("/admin/media");
  switch (entityTable) {
    case "portfolio_sections":
    case "site_settings":
      revalidatePath("/admin/pages");
      break;
    case "projects":
      revalidatePath("/admin/projects");
      break;
    case "achievements":
      revalidatePath("/admin/achievements");
      break;
    case "toolkit_categories":
    case "toolkit_items":
    case "current_explorations":
      revalidatePath("/admin/toolkit");
      break;
  }
}

/**
 * Reusable server-only individual entity publication orchestrator.
 *
 * Uses durable `publication_receipts` (`operationId`) + `p_expected_updated_at`
 * so ambiguous RPC failures never misinterpret concurrent discards or newer
 * drafts as successful commits, and never perform destructive rollback when
 * the transaction outcome cannot be verified.
 */
export async function publishEntityDraft(params: {
  entityTable: PublishableEntityTable;
  entityId: string;
  expectedUpdatedAt?: string | null;
}): Promise<PublishEntityResult> {
  try {
    await assertAdmin();

    if (!VALID_TABLES.has(params.entityTable)) {
      throw new Error("Unsupported entity type for publication.");
    }

    const entityId = validateOptionalUuid(params.entityId, "entity");
    if (!entityId) {
      throw new Error("Valid entity identifier is required.");
    }

    const supabase = await createServerSupabaseClient();

    // 1. Load saved draft
    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .select("id, draft_payload, staged_media_id, updated_at")
      .eq("entity_table", params.entityTable)
      .eq("entity_id", entityId)
      .maybeSingle();

    if (draftError) {
      throw new Error(`Failed to load saved draft: ${draftError.message}`);
    }
    if (!draft) {
      throw new Error("No saved draft found to publish.");
    }

    if (
      params.expectedUpdatedAt &&
      draft.updated_at !== params.expectedUpdatedAt
    ) {
      throw new Error(
        "This draft was modified after it was loaded. Refresh and review before publishing."
      );
    }

    const payload =
      draft.draft_payload &&
      typeof draft.draft_payload === "object" &&
      !Array.isArray(draft.draft_payload)
        ? (draft.draft_payload as Record<string, unknown>)
        : {};

    // 2. Dependency & uniqueness validation
    if (params.entityTable === "toolkit_items") {
      const { data: itemRow } = await supabase
        .from("toolkit_items")
        .select("category_id")
        .eq("id", entityId)
        .maybeSingle();

      const targetCategoryId =
        typeof payload.category_id === "string"
          ? payload.category_id
          : itemRow?.category_id;

      if (!targetCategoryId) {
        throw new Error("Technology item is missing a parent category.");
      }

      const { data: parentCat, error: parentErr } = await supabase
        .from("toolkit_categories")
        .select("id, title, is_published")
        .eq("id", targetCategoryId)
        .maybeSingle();

      if (parentErr) {
        throw new Error(`Failed to verify parent category: ${parentErr.message}`);
      }
      if (!parentCat) {
        throw new Error("Selected parent category no longer exists.");
      }
      if (!parentCat.is_published) {
        throw new Error(
          `Publish parent category "${parentCat.title}" before publishing this technology.`
        );
      }
    }

    if (params.entityTable === "projects" && typeof payload.slug === "string") {
      const { data: conflict } = await supabase
        .from("projects")
        .select("id")
        .eq("slug", payload.slug)
        .neq("id", entityId)
        .maybeSingle();
      if (conflict) {
        throw new Error(
          `Cannot publish: another project already uses slug "${payload.slug}".`
        );
      }
    }

    if (
      params.entityTable === "toolkit_categories" &&
      typeof payload.slug === "string"
    ) {
      const { data: conflict } = await supabase
        .from("toolkit_categories")
        .select("id")
        .eq("slug", payload.slug)
        .neq("id", entityId)
        .maybeSingle();
      if (conflict) {
        throw new Error(
          `Cannot publish: another category already uses slug "${payload.slug}".`
        );
      }
    }

    // 3. Promote staged media if required
    const mediaAction =
      typeof payload.media_action === "string"
        ? payload.media_action
        : draft.staged_media_id
          ? "replace"
          : "keep";

    let promotion: PromotionResult | null = null;
    if (mediaAction === "replace" && draft.staged_media_id) {
      const targetKind = getMediaTargetKind(params.entityTable);
      if (!targetKind) {
        throw new Error("This entity type does not support media promotion.");
      }
      promotion = await promoteMediaAsset({
        mediaId: draft.staged_media_id,
        targetKind,
      });
    }

    // 4. Execute transactional RPC with concurrency token + durable receipt ID
    const operationId = crypto.randomUUID();
    let rpcErrorMessage: string | null = null;
    try {
      const { error: rpcError } = await supabase.rpc("publish_entity_draft", {
        p_entity_table: params.entityTable,
        p_entity_id: entityId,
        p_expected_updated_at: draft.updated_at,
        p_operation_id: operationId,
      });
      if (rpcError) {
        rpcErrorMessage = rpcError.message;
      }
    } catch (err) {
      rpcErrorMessage =
        err instanceof Error ? err.message : "Network error during publication.";
    }

    if (rpcErrorMessage) {
      // Verify durable receipt first (proves whether this exact operation committed)
      const [receiptRes, currentDraftRes] = await Promise.all([
        supabase
          .from("publication_receipts")
          .select("operation_id, published_at")
          .eq("operation_id", operationId)
          .maybeSingle(),
        supabase
          .from("content_drafts")
          .select("updated_at")
          .eq("entity_table", params.entityTable)
          .eq("entity_id", entityId)
          .maybeSingle(),
      ]);

      if (receiptRes.error) {
        // Cannot verify transaction outcome; NEVER perform destructive rollback
        return {
          ok: false,
          uncertainOutcome: true,
          error:
            "Publication outcome could not be verified after a network interruption. Refresh Studio before retrying.",
        };
      }

      if (receiptRes.data) {
        // Durable receipt proves this exact operation committed!
        let warning: string | undefined;
        if (promotion) {
          const cleanup = await cleanupPromotedStagingSource(promotion);
          if (!cleanup.ok && cleanup.warning) {
            warning = cleanup.warning;
          }
        }
        revalidateAfterPublish(params.entityTable);
        return {
          ok: true,
          warning,
          publishedAt: receiptRes.data.published_at,
        };
      }

      // Receipt absent: only safe to roll back promoted media if our draft is still intact
      const draftUnchanged =
        !currentDraftRes.error &&
        currentDraftRes.data?.updated_at === draft.updated_at;

      if (!draftUnchanged) {
        return {
          ok: false,
          uncertainOutcome: true,
          error: `Publication did not complete (${rpcErrorMessage}), and the draft state changed concurrently. Refresh Studio to inspect the current state.`,
        };
      }

      let warningSuffix = "";
      if (promotion) {
        const rb = await rollbackPromotedMedia(promotion);
        if (!rb.ok && rb.warning) {
          warningSuffix = ` (${rb.warning})`;
        }
      }

      return {
        ok: false,
        error: `Publication failed: ${rpcErrorMessage}${warningSuffix}`,
      };
    }

    // 5. Post-publication staging cleanup (non-fatal if cleanup fails)
    let warning: string | undefined;
    if (promotion) {
      const cleanup = await cleanupPromotedStagingSource(promotion);
      if (!cleanup.ok && cleanup.warning) {
        warning = cleanup.warning;
      }
    }

    revalidateAfterPublish(params.entityTable);

    return {
      ok: true,
      warning,
      publishedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to publish draft.",
    };
  }
}
