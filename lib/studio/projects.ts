import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  ProjectAccentTone,
  ProjectDraftPayload,
  ProjectEditorItem,
  ProjectPlaceholderTheme,
} from "./projects-validation";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function strArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function accentTone(value: unknown): ProjectAccentTone {
  if (value === "vermilion" || value === "leaf" || value === "none") {
    return value;
  }
  return "none";
}

function placeholderTheme(value: unknown): ProjectPlaceholderTheme {
  if (value === "dark" || value === "paper") {
    return value;
  }
  return "dark";
}

/**
 * Loads all `projects` rows merged with their owner-only `content_drafts`.
 * Must only be called after `requireAdmin()` has verified owner access.
 */
export async function getProjectsEditorData(): Promise<ProjectEditorItem[]> {
  const supabase = await createServerSupabaseClient();

  const [projectsRes, draftsRes] = await Promise.all([
    supabase
      .from("projects")
      .select(
        "id, slug, title, short_description, full_description, thumbnail_media_id, thumbnail_alt, category, technologies, project_year, external_url, source_code_url, is_featured, accent_tone, placeholder_theme, display_order, is_published, updated_at, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("content_drafts")
      .select("entity_id, draft_payload, staged_media_id, updated_at")
      .eq("entity_table", "projects"),
  ]);

  if (projectsRes.error) {
    throw new Error(`Failed to load projects: ${projectsRes.error.message}`);
  }
  if (draftsRes.error) {
    throw new Error(`Failed to load project drafts: ${draftsRes.error.message}`);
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

  const items: ProjectEditorItem[] = (projectsRes.data ?? []).map((row) => {
    const draft = draftById.get(row.id);
    const payload = draft?.draft_payload ?? {};

    const data: ProjectDraftPayload = {
      title: str(payload.title, row.title),
      slug: str(payload.slug, row.slug),
      category: str(payload.category, row.category),
      shortDescription: str(payload.short_description, row.short_description),
      fullDescription: str(payload.full_description, row.full_description ?? ""),
      technologies:
        "technologies" in payload
          ? strArray(payload.technologies)
          : strArray(row.technologies),
      thumbnailMediaId: draft
        ? draft.staged_media_id
        : (row.thumbnail_media_id ?? null),
      thumbnailAlt: str(payload.thumbnail_alt, row.thumbnail_alt ?? ""),
      projectYear: str(payload.project_year, row.project_year ?? ""),
      sourceCodeUrl:
        "source_code_url" in payload
          ? str(payload.source_code_url, "")
          : (row.source_code_url ?? ""),
      externalUrl:
        "external_url" in payload
          ? str(payload.external_url, "")
          : (row.external_url ?? ""),
      displayOrder: num(payload.display_order, row.display_order),
      isFeatured:
        typeof payload.is_featured === "boolean"
          ? payload.is_featured
          : Boolean(row.is_featured),
      accentTone: accentTone(payload.accent_tone ?? row.accent_tone),
      placeholderTheme: placeholderTheme(
        payload.placeholder_theme ?? row.placeholder_theme
      ),
    };

    return {
      id: row.id,
      isPublished: Boolean(row.is_published),
      hasDraft: Boolean(draft),
      updatedAt: draft?.updated_at ?? row.updated_at ?? null,
      data,
    };
  });

  items.sort((a, b) => a.data.displayOrder - b.data.displayOrder);
  return items;
}
