"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import { validateOptionalUuid } from "@/lib/studio/pages-validation";
import { validateDisplayOrder } from "@/lib/studio/projects-validation";
import {
  validateCategoryDraftInput,
  validateExplorationDraftInput,
  validateTechnologyDraftInput,
  type ExplorationDraftPayload,
  type ToolkitAccentPlacement,
  type ToolkitCategoryDraftPayload,
  type ToolkitIconKey,
  type ToolkitItemDraftPayload,
} from "@/lib/studio/toolkit-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface ToolkitActionResult<T = unknown> {
  ok: boolean;
  error?: string;
  warning?: string;
  id?: string;
  updatedAt?: string;
  revertedData?: T;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

async function assertCategorySlugAvailable(
  supabase: SupabaseClient,
  slug: string,
  excludeId?: string
): Promise<void> {
  let catQuery = supabase
    .from("toolkit_categories")
    .select("id")
    .eq("slug", slug);
  if (excludeId) catQuery = catQuery.neq("id", excludeId);
  const { data: existingCat, error: catError } = await catQuery.maybeSingle();
  if (catError) {
    throw new Error(`Failed to verify category slug: ${catError.message}`);
  }
  if (existingCat) {
    throw new Error(`Another category already uses the slug "${slug}".`);
  }

  let draftQuery = supabase
    .from("content_drafts")
    .select("entity_id")
    .eq("entity_table", "toolkit_categories")
    .eq("draft_payload->>slug", slug);
  if (excludeId) draftQuery = draftQuery.neq("entity_id", excludeId);
  const { data: existingDraft, error: draftError } =
    await draftQuery.maybeSingle();
  if (draftError) {
    throw new Error(`Failed to verify category draft slug: ${draftError.message}`);
  }
  if (existingDraft) {
    throw new Error(`Another category draft already uses the slug "${slug}".`);
  }
}

async function assertCategoryExists(
  supabase: SupabaseClient,
  categoryId: string
): Promise<void> {
  const { data, error } = await supabase
    .from("toolkit_categories")
    .select("id")
    .eq("id", categoryId)
    .maybeSingle();
  if (error) {
    throw new Error(`Failed to verify parent category: ${error.message}`);
  }
  if (!data) {
    throw new Error("Selected parent category does not exist.");
  }
}

async function verifyExplorationImageAsset(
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
    throw new Error(`Failed to verify illustration image: ${error.message}`);
  }
  if (!asset || asset.status === "archived") {
    throw new Error("Selected illustration image does not exist or is archived.");
  }
  if (!asset.mime_type.startsWith("image/")) {
    throw new Error("Selected illustration asset must be an image file.");
  }
}

function categoryToPayload(
  data: ToolkitCategoryDraftPayload
): Record<string, unknown> {
  return {
    slug: data.slug,
    index_label: data.indexLabel,
    title: data.title,
    icon_key: data.iconKey,
    accent_placement: data.accentPlacement,
    display_order: data.displayOrder,
    is_visible: data.isVisible,
  };
}

function techToPayload(data: ToolkitItemDraftPayload): Record<string, unknown> {
  return {
    category_id: data.categoryId,
    name: data.name,
    icon_url: data.iconUrl,
    short_usage_description: data.shortUsageDescription || null,
    external_url: data.externalUrl || null,
    display_order: data.displayOrder,
    is_visible: data.isVisible,
  };
}

function explorationToPayload(
  data: ExplorationDraftPayload
): Record<string, unknown> {
  return {
    eyebrow: data.eyebrow,
    title: data.title,
    description: data.description,
    illustration_url: data.illustrationUrl,
    illustration_alt: data.illustrationAlt,
    is_active: data.isActive,
    display_order: data.displayOrder,
    media_action: data.illustrationMediaId ? "replace" : "remove",
  };
}

function revalidateToolkit() {
  revalidatePath("/admin/toolkit");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function createCategoryDraftAction(
  input: ToolkitCategoryDraftPayload
): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const validated = validateCategoryDraftInput(input);
    const supabase = await createServerSupabaseClient();

    await assertCategorySlugAvailable(supabase, validated.slug);

    const { data: created, error: insertError } = await supabase
      .from("toolkit_categories")
      .insert({
        slug: validated.slug,
        index_label: validated.indexLabel,
        title: validated.title,
        icon_key: validated.iconKey,
        accent_placement: validated.accentPlacement,
        display_order: validated.displayOrder,
        is_visible: validated.isVisible,
        is_published: false,
        published_at: null,
      })
      .select("id")
      .single();

    if (insertError || !created) {
      throw new Error(
        `Failed to create category anchor: ${insertError?.message ?? "Unknown error"}`
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "toolkit_categories",
          entity_id: created.id,
          draft_payload: categoryToPayload(validated),
          staged_media_id: null,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      await supabase
        .from("toolkit_categories")
        .delete()
        .eq("id", created.id)
        .eq("is_published", false);
      throw new Error(
        `Failed to save category draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id: created.id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to create category draft.",
    };
  }
}

export async function saveCategoryDraftAction(input: {
  id: string;
  data: ToolkitCategoryDraftPayload;
}): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const id = validateOptionalUuid(input.id, "category");
    if (!id) throw new Error("Category ID is required.");

    const validated = validateCategoryDraftInput(input.data);
    const supabase = await createServerSupabaseClient();

    const [{ data: existing, error: lookupError }] = await Promise.all([
      supabase
        .from("toolkit_categories")
        .select("id")
        .eq("id", id)
        .maybeSingle(),
      assertCategorySlugAvailable(supabase, validated.slug, id),
    ]);

    if (lookupError) throw new Error(lookupError.message);
    if (!existing) throw new Error("Category record not found.");

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "toolkit_categories",
          entity_id: id,
          draft_payload: categoryToPayload(validated),
          staged_media_id: null,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      throw new Error(
        `Failed to save category draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save category draft.",
    };
  }
}

export async function reorderCategoriesDraftAction(
  orderedIds: string[]
): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new Error("Category order list is required.");
    }

    const cleanIds = orderedIds.map((raw) => {
      const id = validateOptionalUuid(raw, "category");
      if (!id) throw new Error("Invalid category ID.");
      return id;
    });
    if (new Set(cleanIds).size !== cleanIds.length) {
      throw new Error("Duplicate category in order list.");
    }

    const supabase = await createServerSupabaseClient();
    const [rowsRes, draftsRes] = await Promise.all([
      supabase
        .from("toolkit_categories")
        .select(
          "id, slug, index_label, title, icon_key, accent_placement, display_order, is_visible"
        )
        .in("id", cleanIds),
      supabase
        .from("content_drafts")
        .select("entity_id, draft_payload")
        .eq("entity_table", "toolkit_categories")
        .in("entity_id", cleanIds),
    ]);

    if (rowsRes.error) throw new Error(rowsRes.error.message);
    if (draftsRes.error) throw new Error(draftsRes.error.message);

    const rowMap = new Map((rowsRes.data ?? []).map((r) => [r.id, r]));
    const draftMap = new Map(
      (draftsRes.data ?? []).map((d) => [d.entity_id, d])
    );

    const upserts = [];
    for (let i = 0; i < cleanIds.length; i++) {
      const id = cleanIds[i];
      const newOrder = validateDisplayOrder(i + 1);
      const row = rowMap.get(id);
      if (!row) throw new Error("Category not found.");

      const existingDraft = draftMap.get(id);
      const prev = asRecord(existingDraft?.draft_payload);
      const currentOrder =
        typeof prev.display_order === "number"
          ? prev.display_order
          : row.display_order;

      if (currentOrder === newOrder) continue;

      const base = existingDraft
        ? prev
        : {
            slug: row.slug,
            index_label: row.index_label,
            title: row.title,
            icon_key: row.icon_key,
            accent_placement: row.accent_placement,
            is_visible: Boolean(row.is_visible),
          };

      upserts.push({
        entity_table: "toolkit_categories" as const,
        entity_id: id,
        draft_payload: { ...base, display_order: newOrder },
        staged_media_id: null,
        updated_by: admin.userId,
      });
    }

    if (upserts.length > 0) {
      const { error } = await supabase
        .from("content_drafts")
        .upsert(upserts, { onConflict: "entity_table,entity_id" });
      if (error) throw new Error(error.message);
    }

    revalidateToolkit();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to reorder categories.",
    };
  }
}

export async function discardCategoryDraftAction(
  rawId: string
): Promise<ToolkitActionResult<ToolkitCategoryDraftPayload>> {
  try {
    await assertAdmin();
    const id = validateOptionalUuid(rawId, "category");
    if (!id) throw new Error("Category ID is required.");

    const supabase = await createServerSupabaseClient();
    const { data: cat, error: fetchError } = await supabase
      .from("toolkit_categories")
      .select("id, is_published")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!cat) throw new Error("Category not found.");

    if (!cat.is_published) {
      const [itemsRes, itemDraftsRes] = await Promise.all([
        supabase
          .from("toolkit_items")
          .select("id", { count: "exact", head: true })
          .eq("category_id", id),
        supabase
          .from("content_drafts")
          .select("entity_id", { count: "exact", head: true })
          .eq("entity_table", "toolkit_items")
          .eq("draft_payload->>category_id", id),
      ]);

      if ((itemsRes.count ?? 0) > 0 || (itemDraftsRes.count ?? 0) > 0) {
        throw new Error(
          "Cannot delete a category that still contains technology items. Reassign or remove those technologies first."
        );
      }
    }

    const { error: draftDelErr } = await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_table", "toolkit_categories")
      .eq("entity_id", id);

    if (draftDelErr) throw new Error(draftDelErr.message);

    let revertedData: ToolkitCategoryDraftPayload | undefined;
    if (!cat.is_published) {
      const { error: anchorDelErr } = await supabase
        .from("toolkit_categories")
        .delete()
        .eq("id", id)
        .eq("is_published", false);
      if (anchorDelErr) throw new Error(anchorDelErr.message);
    } else {
      const { data: pub } = await supabase
        .from("toolkit_categories")
        .select(
          "slug, index_label, title, icon_key, accent_placement, display_order, is_visible"
        )
        .eq("id", id)
        .maybeSingle();
      if (pub) {
        revertedData = {
          title: pub.title,
          slug: pub.slug,
          indexLabel: pub.index_label,
          iconKey: pub.icon_key as ToolkitIconKey,
          accentPlacement: pub.accent_placement as ToolkitAccentPlacement,
          displayOrder: pub.display_order,
          isVisible: Boolean(pub.is_visible),
        };
      }
    }

    revalidateToolkit();
    return { ok: true, id, revertedData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to discard category draft.",
    };
  }
}

// ---------------------------------------------------------------------------
// Technologies
// ---------------------------------------------------------------------------

export async function createTechnologyDraftAction(
  input: ToolkitItemDraftPayload
): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const validated = validateTechnologyDraftInput(input);
    const supabase = await createServerSupabaseClient();

    await assertCategoryExists(supabase, validated.categoryId);

    const { data: created, error: insertError } = await supabase
      .from("toolkit_items")
      .insert({
        category_id: validated.categoryId,
        name: validated.name,
        icon_url: validated.iconUrl,
        short_usage_description: validated.shortUsageDescription || null,
        external_url: validated.externalUrl || null,
        display_order: validated.displayOrder,
        is_visible: validated.isVisible,
        is_published: false,
        published_at: null,
      })
      .select("id")
      .single();

    if (insertError || !created) {
      throw new Error(
        `Failed to create technology anchor: ${insertError?.message ?? "Unknown error"}`
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "toolkit_items",
          entity_id: created.id,
          draft_payload: techToPayload(validated),
          staged_media_id: null,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      await supabase
        .from("toolkit_items")
        .delete()
        .eq("id", created.id)
        .eq("is_published", false);
      throw new Error(
        `Failed to save technology draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id: created.id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create technology draft.",
    };
  }
}

export async function saveTechnologyDraftAction(input: {
  id: string;
  data: ToolkitItemDraftPayload;
}): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const id = validateOptionalUuid(input.id, "technology");
    if (!id) throw new Error("Technology ID is required.");

    const validated = validateTechnologyDraftInput(input.data);
    const supabase = await createServerSupabaseClient();

    const [{ data: existing, error: lookupError }] = await Promise.all([
      supabase.from("toolkit_items").select("id").eq("id", id).maybeSingle(),
      assertCategoryExists(supabase, validated.categoryId),
    ]);

    if (lookupError) throw new Error(lookupError.message);
    if (!existing) throw new Error("Technology record not found.");

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "toolkit_items",
          entity_id: id,
          draft_payload: techToPayload(validated),
          staged_media_id: null,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      throw new Error(
        `Failed to save technology draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to save technology draft.",
    };
  }
}

export async function reorderTechnologiesDraftAction(
  orderedIds: string[]
): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new Error("Technology order list is required.");
    }

    const cleanIds = orderedIds.map((raw) => {
      const id = validateOptionalUuid(raw, "technology");
      if (!id) throw new Error("Invalid technology ID.");
      return id;
    });
    if (new Set(cleanIds).size !== cleanIds.length) {
      throw new Error("Duplicate technology in order list.");
    }

    const supabase = await createServerSupabaseClient();
    const [rowsRes, draftsRes] = await Promise.all([
      supabase
        .from("toolkit_items")
        .select(
          "id, category_id, name, icon_url, short_usage_description, external_url, display_order, is_visible"
        )
        .in("id", cleanIds),
      supabase
        .from("content_drafts")
        .select("entity_id, draft_payload")
        .eq("entity_table", "toolkit_items")
        .in("entity_id", cleanIds),
    ]);

    if (rowsRes.error) throw new Error(rowsRes.error.message);
    if (draftsRes.error) throw new Error(draftsRes.error.message);

    const rowMap = new Map((rowsRes.data ?? []).map((r) => [r.id, r]));
    const draftMap = new Map(
      (draftsRes.data ?? []).map((d) => [d.entity_id, d])
    );

    const upserts = [];
    for (let i = 0; i < cleanIds.length; i++) {
      const id = cleanIds[i];
      const newOrder = validateDisplayOrder(i + 1);
      const row = rowMap.get(id);
      if (!row) throw new Error("Technology item not found.");

      const existingDraft = draftMap.get(id);
      const prev = asRecord(existingDraft?.draft_payload);
      const currentOrder =
        typeof prev.display_order === "number"
          ? prev.display_order
          : row.display_order;

      if (currentOrder === newOrder) continue;

      const base = existingDraft
        ? prev
        : {
            category_id: row.category_id,
            name: row.name,
            icon_url: row.icon_url,
            short_usage_description: row.short_usage_description ?? null,
            external_url: row.external_url ?? null,
            is_visible: Boolean(row.is_visible),
          };

      upserts.push({
        entity_table: "toolkit_items" as const,
        entity_id: id,
        draft_payload: { ...base, display_order: newOrder },
        staged_media_id: null,
        updated_by: admin.userId,
      });
    }

    if (upserts.length > 0) {
      const { error } = await supabase
        .from("content_drafts")
        .upsert(upserts, { onConflict: "entity_table,entity_id" });
      if (error) throw new Error(error.message);
    }

    revalidateToolkit();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to reorder technologies.",
    };
  }
}

export async function discardTechnologyDraftAction(
  rawId: string
): Promise<ToolkitActionResult<ToolkitItemDraftPayload>> {
  try {
    await assertAdmin();
    const id = validateOptionalUuid(rawId, "technology");
    if (!id) throw new Error("Technology ID is required.");

    const supabase = await createServerSupabaseClient();
    const { data: tech, error: fetchError } = await supabase
      .from("toolkit_items")
      .select("id, is_published")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!tech) throw new Error("Technology item not found.");

    const { error: draftDelErr } = await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_table", "toolkit_items")
      .eq("entity_id", id);

    if (draftDelErr) throw new Error(draftDelErr.message);

    let revertedData: ToolkitItemDraftPayload | undefined;
    if (!tech.is_published) {
      const { error: anchorDelErr } = await supabase
        .from("toolkit_items")
        .delete()
        .eq("id", id)
        .eq("is_published", false);
      if (anchorDelErr) throw new Error(anchorDelErr.message);
    } else {
      const { data: pub } = await supabase
        .from("toolkit_items")
        .select(
          "category_id, name, icon_url, short_usage_description, external_url, display_order, is_visible"
        )
        .eq("id", id)
        .maybeSingle();
      if (pub) {
        revertedData = {
          categoryId: pub.category_id,
          name: pub.name,
          iconUrl: pub.icon_url,
          shortUsageDescription: pub.short_usage_description ?? "",
          externalUrl: pub.external_url ?? "",
          displayOrder: pub.display_order,
          isVisible: Boolean(pub.is_visible),
        };
      }
    }

    revalidateToolkit();
    return { ok: true, id, revertedData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to discard technology draft.",
    };
  }
}

// ---------------------------------------------------------------------------
// Current Explorations
// ---------------------------------------------------------------------------

export async function createExplorationDraftAction(
  input: ExplorationDraftPayload
): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const validated = validateExplorationDraftInput(input);
    const supabase = await createServerSupabaseClient();

    await verifyExplorationImageAsset(supabase, validated.illustrationMediaId);

    const { data: created, error: insertError } = await supabase
      .from("current_explorations")
      .insert({
        eyebrow: validated.eyebrow,
        title: validated.title,
        description: validated.description,
        illustration_media_id: null,
        illustration_url: validated.illustrationUrl,
        illustration_alt: validated.illustrationAlt,
        is_active: validated.isActive,
        display_order: validated.displayOrder,
        is_published: false,
        published_at: null,
      })
      .select("id")
      .single();

    if (insertError || !created) {
      throw new Error(
        `Failed to create exploration anchor: ${insertError?.message ?? "Unknown error"}`
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "current_explorations",
          entity_id: created.id,
          draft_payload: explorationToPayload(validated),
          staged_media_id: validated.illustrationMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      await supabase
        .from("current_explorations")
        .delete()
        .eq("id", created.id)
        .eq("is_published", false);
      throw new Error(
        `Failed to save exploration draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id: created.id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to create exploration draft.",
    };
  }
}

export async function saveExplorationDraftAction(input: {
  id: string;
  data: ExplorationDraftPayload;
}): Promise<ToolkitActionResult> {
  try {
    const admin = await assertAdmin();
    const id = validateOptionalUuid(input.id, "exploration");
    if (!id) throw new Error("Exploration ID is required.");

    const validated = validateExplorationDraftInput(input.data);
    const supabase = await createServerSupabaseClient();

    const [{ data: existing, error: lookupError }] = await Promise.all([
      supabase
        .from("current_explorations")
        .select("id")
        .eq("id", id)
        .maybeSingle(),
      verifyExplorationImageAsset(supabase, validated.illustrationMediaId),
    ]);

    if (lookupError) throw new Error(lookupError.message);
    if (!existing) throw new Error("Exploration record not found.");

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "current_explorations",
          entity_id: id,
          draft_payload: explorationToPayload(validated),
          staged_media_id: validated.illustrationMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      throw new Error(
        `Failed to save exploration draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidateToolkit();
    return { ok: true, id, updatedAt: draft.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to save exploration draft.",
    };
  }
}

export async function discardExplorationDraftAction(
  rawId: string
): Promise<ToolkitActionResult<ExplorationDraftPayload>> {
  try {
    await assertAdmin();
    const id = validateOptionalUuid(rawId, "exploration");
    if (!id) throw new Error("Exploration ID is required.");

    const supabase = await createServerSupabaseClient();
    const { data: exp, error: fetchError } = await supabase
      .from("current_explorations")
      .select("id, is_published")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!exp) throw new Error("Exploration not found.");

    const { error: draftDelErr } = await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_table", "current_explorations")
      .eq("entity_id", id);

    if (draftDelErr) throw new Error(draftDelErr.message);

    let revertedData: ExplorationDraftPayload | undefined;
    if (!exp.is_published) {
      const { error: anchorDelErr } = await supabase
        .from("current_explorations")
        .delete()
        .eq("id", id)
        .eq("is_published", false);
      if (anchorDelErr) throw new Error(anchorDelErr.message);
    } else {
      const { data: pub } = await supabase
        .from("current_explorations")
        .select(
          "eyebrow, title, description, illustration_media_id, illustration_url, illustration_alt, is_active, display_order"
        )
        .eq("id", id)
        .maybeSingle();
      if (pub) {
        revertedData = {
          eyebrow: pub.eyebrow,
          title: pub.title,
          description: pub.description,
          illustrationMediaId: pub.illustration_media_id ?? null,
          illustrationUrl: pub.illustration_url,
          illustrationAlt: pub.illustration_alt ?? "",
          isActive: Boolean(pub.is_active),
          displayOrder: pub.display_order,
        };
      }
    }

    revalidateToolkit();
    return { ok: true, id, revertedData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to discard exploration draft.",
    };
  }
}

export async function publishCategoryAction(input: {
  id: string;
  expectedUpdatedAt?: string | null;
}): Promise<ToolkitActionResult> {
  const { publishEntityDraft } = await import("@/lib/studio/publish");
  const res = await publishEntityDraft({
    entityTable: "toolkit_categories",
    entityId: input.id,
    expectedUpdatedAt: input.expectedUpdatedAt,
  });
  return { ok: res.ok, error: res.error, warning: res.warning, id: input.id };
}

export async function publishTechnologyAction(input: {
  id: string;
  expectedUpdatedAt?: string | null;
}): Promise<ToolkitActionResult> {
  const { publishEntityDraft } = await import("@/lib/studio/publish");
  const res = await publishEntityDraft({
    entityTable: "toolkit_items",
    entityId: input.id,
    expectedUpdatedAt: input.expectedUpdatedAt,
  });
  return { ok: res.ok, error: res.error, warning: res.warning, id: input.id };
}

export async function publishExplorationAction(input: {
  id: string;
  expectedUpdatedAt?: string | null;
}): Promise<ToolkitActionResult> {
  const { publishEntityDraft } = await import("@/lib/studio/publish");
  const res = await publishEntityDraft({
    entityTable: "current_explorations",
    entityId: input.id,
    expectedUpdatedAt: input.expectedUpdatedAt,
  });
  return { ok: res.ok, error: res.error, warning: res.warning, id: input.id };
}
