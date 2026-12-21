"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import { validateOptionalUuid } from "@/lib/studio/pages-validation";
import {
  validateDisplayOrder,
  validateProjectDraftInput,
  type ProjectDraftPayload,
} from "@/lib/studio/projects-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface ProjectActionResult {
  ok: boolean;
  error?: string;
  warning?: string;
  projectId?: string;
  updatedAt?: string;
  revertedData?: ProjectDraftPayload;
}

async function verifyCoverImageAsset(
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
    throw new Error(`Failed to verify cover image: ${error.message}`);
  }
  if (!asset || asset.status === "archived") {
    throw new Error("Selected cover image does not exist or is archived.");
  }
  if (!asset.mime_type.startsWith("image/")) {
    throw new Error("Selected cover asset must be an image file.");
  }
}

async function assertSlugAvailable(
  supabase: SupabaseClient,
  slug: string,
  excludeProjectId?: string
): Promise<void> {
  let projQuery = supabase.from("projects").select("id").eq("slug", slug);
  if (excludeProjectId) {
    projQuery = projQuery.neq("id", excludeProjectId);
  }
  const { data: existingProj, error: projError } = await projQuery.maybeSingle();
  if (projError) {
    throw new Error(`Failed to verify project slug: ${projError.message}`);
  }
  if (existingProj) {
    throw new Error(`Another project already uses the slug "${slug}".`);
  }

  let draftQuery = supabase
    .from("content_drafts")
    .select("entity_id")
    .eq("entity_table", "projects")
    .eq("draft_payload->>slug", slug);
  if (excludeProjectId) {
    draftQuery = draftQuery.neq("entity_id", excludeProjectId);
  }
  const { data: existingDraft, error: draftError } =
    await draftQuery.maybeSingle();
  if (draftError) {
    throw new Error(`Failed to verify draft slug: ${draftError.message}`);
  }
  if (existingDraft) {
    throw new Error(`Another project draft already uses the slug "${slug}".`);
  }
}

function toDraftPayload(data: ProjectDraftPayload): Record<string, unknown> {
  return {
    slug: data.slug,
    title: data.title,
    short_description: data.shortDescription,
    full_description: data.fullDescription,
    thumbnail_alt: data.thumbnailAlt,
    category: data.category,
    technologies: data.technologies,
    project_year: data.projectYear,
    external_url: data.externalUrl || null,
    source_code_url: data.sourceCodeUrl || null,
    is_featured: data.isFeatured,
    accent_tone: data.accentTone,
    placeholder_theme: data.placeholderTheme,
    display_order: data.displayOrder,
    media_action: data.thumbnailMediaId ? "replace" : "remove",
  };
}

export async function createProjectDraftAction(
  input: ProjectDraftPayload
): Promise<ProjectActionResult> {
  try {
    const admin = await assertAdmin();
    const validated = validateProjectDraftInput(input);
    const supabase = await createServerSupabaseClient();

    await Promise.all([
      verifyCoverImageAsset(supabase, validated.thumbnailMediaId),
      assertSlugAvailable(supabase, validated.slug),
    ]);

    // Insert unpublished anchor record so content_drafts has a valid entity_id.
    // RLS hides `is_published = false` from `anon` and non-owners.
    const { data: created, error: insertError } = await supabase
      .from("projects")
      .insert({
        slug: validated.slug,
        title: validated.title,
        short_description: validated.shortDescription,
        full_description: validated.fullDescription,
        thumbnail_media_id: null,
        thumbnail_alt: validated.thumbnailAlt,
        category: validated.category,
        technologies: validated.technologies,
        project_year: validated.projectYear,
        external_url: validated.externalUrl || null,
        source_code_url: validated.sourceCodeUrl || null,
        is_featured: validated.isFeatured,
        accent_tone: validated.accentTone,
        placeholder_theme: validated.placeholderTheme,
        display_order: validated.displayOrder,
        is_published: false,
        published_at: null,
      })
      .select("id")
      .single();

    if (insertError || !created) {
      throw new Error(
        `Failed to create project draft anchor: ${insertError?.message ?? "Unknown error"}`
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "projects",
          entity_id: created.id,
          draft_payload: toDraftPayload(validated),
          staged_media_id: validated.thumbnailMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      await supabase
        .from("projects")
        .delete()
        .eq("id", created.id)
        .eq("is_published", false);
      throw new Error(
        `Failed to save project draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidatePath("/admin/projects");
    revalidatePath("/admin");

    return {
      ok: true,
      projectId: created.id,
      updatedAt: draft.updated_at,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to create project draft.",
    };
  }
}

export async function saveProjectDraftAction(input: {
  id: string;
  data: ProjectDraftPayload;
}): Promise<ProjectActionResult> {
  try {
    const admin = await assertAdmin();
    const projectId = validateOptionalUuid(input.id, "project");
    if (!projectId) {
      throw new Error("Project ID is required.");
    }

    const validated = validateProjectDraftInput(input.data);
    const supabase = await createServerSupabaseClient();

    const [{ data: existing, error: lookupError }] = await Promise.all([
      supabase.from("projects").select("id").eq("id", projectId).maybeSingle(),
      verifyCoverImageAsset(supabase, validated.thumbnailMediaId),
      assertSlugAvailable(supabase, validated.slug, projectId),
    ]);

    if (lookupError) {
      throw new Error(`Failed to verify project: ${lookupError.message}`);
    }
    if (!existing) {
      throw new Error("Project record not found.");
    }

    const { data: draft, error: draftError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "projects",
          entity_id: projectId,
          draft_payload: toDraftPayload(validated),
          staged_media_id: validated.thumbnailMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (draftError || !draft) {
      throw new Error(
        `Failed to save project draft: ${draftError?.message ?? "Unknown error"}`
      );
    }

    revalidatePath("/admin/projects");
    revalidatePath("/admin");

    return {
      ok: true,
      projectId,
      updatedAt: draft.updated_at,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save project draft.",
    };
  }
}

export async function reorderProjectsDraftAction(
  orderedIds: string[]
): Promise<ProjectActionResult> {
  try {
    const admin = await assertAdmin();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new Error("Project order list is required.");
    }

    const cleanIds: string[] = [];
    const seen = new Set<string>();
    for (const rawId of orderedIds) {
      const id = validateOptionalUuid(rawId, "project");
      if (!id) throw new Error("Invalid project identifier in order list.");
      if (seen.has(id)) throw new Error("Duplicate project in order list.");
      seen.add(id);
      cleanIds.push(id);
    }

    const supabase = await createServerSupabaseClient();
    const [projectsRes, draftsRes] = await Promise.all([
      supabase
        .from("projects")
        .select(
          "id, slug, title, short_description, full_description, thumbnail_media_id, thumbnail_alt, category, technologies, project_year, external_url, source_code_url, is_featured, accent_tone, placeholder_theme, display_order"
        )
        .in("id", cleanIds),
      supabase
        .from("content_drafts")
        .select("entity_id, draft_payload, staged_media_id")
        .eq("entity_table", "projects")
        .in("entity_id", cleanIds),
    ]);

    if (projectsRes.error) {
      throw new Error(`Failed to load projects: ${projectsRes.error.message}`);
    }
    if (draftsRes.error) {
      throw new Error(`Failed to load drafts: ${draftsRes.error.message}`);
    }

    const projMap = new Map((projectsRes.data ?? []).map((p) => [p.id, p]));
    const draftMap = new Map((draftsRes.data ?? []).map((d) => [d.entity_id, d]));

    const upserts: Array<{
      entity_table: "projects";
      entity_id: string;
      draft_payload: Record<string, unknown>;
      staged_media_id: string | null;
      updated_by: string;
    }> = [];

    for (let index = 0; index < cleanIds.length; index++) {
      const id = cleanIds[index];
      const newOrder = validateDisplayOrder(index + 1);
      const proj = projMap.get(id);
      if (!proj) {
        throw new Error("One or more projects could not be found.");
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
          : proj.display_order;

      if (currentOrder === newOrder && existingDraft) {
        continue;
      }
      if (currentOrder === newOrder && !existingDraft) {
        continue;
      }

      const basePayload: Record<string, unknown> = existingDraft
        ? prevPayload
        : {
            slug: proj.slug,
            title: proj.title,
            short_description: proj.short_description,
            full_description: proj.full_description ?? "",
            thumbnail_alt: proj.thumbnail_alt ?? "",
            category: proj.category,
            technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
            project_year: proj.project_year ?? "",
            external_url: proj.external_url ?? null,
            source_code_url: proj.source_code_url ?? null,
            is_featured: Boolean(proj.is_featured),
            accent_tone: proj.accent_tone ?? "none",
            placeholder_theme: proj.placeholder_theme ?? "dark",
            media_action: "keep",
          };

      upserts.push({
        entity_table: "projects",
        entity_id: id,
        draft_payload: {
          ...basePayload,
          display_order: newOrder,
        },
        staged_media_id: existingDraft
          ? (existingDraft.staged_media_id ?? null)
          : (proj.thumbnail_media_id ?? null),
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

    revalidatePath("/admin/projects");
    revalidatePath("/admin");

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to reorder project drafts.",
    };
  }
}

export async function discardProjectDraftAction(
  rawProjectId: string
): Promise<ProjectActionResult> {
  try {
    await assertAdmin();
    const projectId = validateOptionalUuid(rawProjectId, "project");
    if (!projectId) {
      throw new Error("Project ID is required.");
    }

    const supabase = await createServerSupabaseClient();
    const { data: project, error: fetchError } = await supabase
      .from("projects")
      .select("id, is_published")
      .eq("id", projectId)
      .maybeSingle();

    if (fetchError) {
      throw new Error(`Failed to verify project: ${fetchError.message}`);
    }
    if (!project) {
      throw new Error("Project not found.");
    }

    const { error: draftDeleteError } = await supabase
      .from("content_drafts")
      .delete()
      .eq("entity_table", "projects")
      .eq("entity_id", projectId);

    if (draftDeleteError) {
      throw new Error(`Failed to discard draft: ${draftDeleteError.message}`);
    }

    // Only delete the anchor row if it has NEVER been published.
    // Published projects are never permanently deleted in Phase 4C.4.
    let revertedData: ProjectDraftPayload | undefined;
    if (!project.is_published) {
      const { error: anchorDeleteError } = await supabase
        .from("projects")
        .delete()
        .eq("id", projectId)
        .eq("is_published", false);

      if (anchorDeleteError) {
        throw new Error(
          `Draft discarded, but failed to remove unpublished project record: ${anchorDeleteError.message}`
        );
      }
    } else {
      const { data: pubRow } = await supabase
        .from("projects")
        .select(
          "slug, title, short_description, full_description, thumbnail_media_id, thumbnail_alt, category, technologies, project_year, external_url, source_code_url, is_featured, accent_tone, placeholder_theme, display_order"
        )
        .eq("id", projectId)
        .maybeSingle();

      if (pubRow) {
        revertedData = {
          title: pubRow.title,
          slug: pubRow.slug,
          category: pubRow.category,
          shortDescription: pubRow.short_description,
          fullDescription: pubRow.full_description ?? "",
          technologies: Array.isArray(pubRow.technologies)
            ? pubRow.technologies.filter(
                (t): t is string => typeof t === "string"
              )
            : [],
          thumbnailMediaId: pubRow.thumbnail_media_id ?? null,
          thumbnailAlt: pubRow.thumbnail_alt ?? "",
          projectYear: pubRow.project_year ?? "",
          sourceCodeUrl: pubRow.source_code_url ?? "",
          externalUrl: pubRow.external_url ?? "",
          displayOrder: pubRow.display_order,
          isFeatured: Boolean(pubRow.is_featured),
          accentTone:
            pubRow.accent_tone === "vermilion" || pubRow.accent_tone === "leaf"
              ? pubRow.accent_tone
              : "none",
          placeholderTheme:
            pubRow.placeholder_theme === "paper" ? "paper" : "dark",
        };
      }
    }

    revalidatePath("/admin/projects");
    revalidatePath("/admin");

    return { ok: true, projectId, revertedData };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to discard project draft.",
    };
  }
}

export async function publishProjectAction(input: {
  id: string;
  expectedUpdatedAt?: string | null;
}): Promise<ProjectActionResult> {
  const { publishEntityDraft } = await import("@/lib/studio/publish");
  const res = await publishEntityDraft({
    entityTable: "projects",
    entityId: input.id,
    expectedUpdatedAt: input.expectedUpdatedAt,
  });
  return {
    ok: res.ok,
    error: res.error,
    warning: res.warning,
    projectId: input.id,
  };
}
