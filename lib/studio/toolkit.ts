import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  ExplorationEditorItem,
  ToolkitAccentPlacement,
  ToolkitCategoryEditorItem,
  ToolkitIconKey,
  ToolkitItemEditorItem,
} from "./toolkit-validation";

export interface ToolkitEditorInitialData {
  categories: ToolkitCategoryEditorItem[];
  technologies: ToolkitItemEditorItem[];
  explorations: ExplorationEditorItem[];
}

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

function iconKey(value: unknown): ToolkitIconKey {
  if (
    value === "development" ||
    value === "data" ||
    value === "ai" ||
    value === "creative"
  ) {
    return value;
  }
  return "development";
}

function accentPlacement(value: unknown): ToolkitAccentPlacement {
  if (
    value === "top-left" ||
    value === "top-right" ||
    value === "bottom-left" ||
    value === "bottom-right"
  ) {
    return value;
  }
  return "top-left";
}

/**
 * Loads toolkit categories, technology items, and current explorations merged
 * with owner-only `content_drafts`. Must only be called after `requireAdmin()`.
 */
export async function getToolkitEditorData(): Promise<ToolkitEditorInitialData> {
  const supabase = await createServerSupabaseClient();

  const [catRes, techRes, expRes, draftsRes] = await Promise.all([
    supabase
      .from("toolkit_categories")
      .select(
        "id, slug, index_label, title, icon_key, accent_placement, display_order, is_visible, is_published, updated_at, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("toolkit_items")
      .select(
        "id, category_id, name, icon_url, short_usage_description, external_url, display_order, is_visible, is_published, updated_at, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("current_explorations")
      .select(
        "id, eyebrow, title, description, illustration_media_id, illustration_url, illustration_alt, is_active, display_order, is_published, updated_at, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("content_drafts")
      .select(
        "entity_table, entity_id, draft_payload, staged_media_id, updated_at"
      )
      .in("entity_table", [
        "toolkit_categories",
        "toolkit_items",
        "current_explorations",
      ]),
  ]);

  if (catRes.error) {
    throw new Error(`Failed to load categories: ${catRes.error.message}`);
  }
  if (techRes.error) {
    throw new Error(`Failed to load technologies: ${techRes.error.message}`);
  }
  if (expRes.error) {
    throw new Error(`Failed to load explorations: ${expRes.error.message}`);
  }
  if (draftsRes.error) {
    throw new Error(`Failed to load toolkit drafts: ${draftsRes.error.message}`);
  }

  const draftByKey = new Map<
    string,
    {
      draft_payload: Record<string, unknown>;
      staged_media_id: string | null;
      updated_at: string;
    }
  >();

  for (const d of draftsRes.data ?? []) {
    draftByKey.set(`${d.entity_table}:${d.entity_id}`, {
      draft_payload: asRecord(d.draft_payload),
      staged_media_id: d.staged_media_id ?? null,
      updated_at: d.updated_at,
    });
  }

  const categories: ToolkitCategoryEditorItem[] = (catRes.data ?? [])
    .map((row) => {
      const draft = draftByKey.get(`toolkit_categories:${row.id}`);
      const p = draft?.draft_payload ?? {};
      return {
        id: row.id,
        isPublished: Boolean(row.is_published),
        hasDraft: Boolean(draft),
        updatedAt: draft?.updated_at ?? row.updated_at ?? null,
        data: {
          title: str(p.title, row.title),
          slug: str(p.slug, row.slug),
          indexLabel: str(p.index_label, row.index_label),
          iconKey: iconKey(p.icon_key ?? row.icon_key),
          accentPlacement: accentPlacement(
            p.accent_placement ?? row.accent_placement
          ),
          displayOrder: num(p.display_order, row.display_order),
          isVisible:
            typeof p.is_visible === "boolean"
              ? p.is_visible
              : Boolean(row.is_visible),
        },
      };
    })
    .sort((a, b) => a.data.displayOrder - b.data.displayOrder);

  const technologies: ToolkitItemEditorItem[] = (techRes.data ?? [])
    .map((row) => {
      const draft = draftByKey.get(`toolkit_items:${row.id}`);
      const p = draft?.draft_payload ?? {};
      return {
        id: row.id,
        isPublished: Boolean(row.is_published),
        hasDraft: Boolean(draft),
        updatedAt: draft?.updated_at ?? row.updated_at ?? null,
        data: {
          categoryId: str(p.category_id, row.category_id),
          name: str(p.name, row.name),
          iconUrl: str(p.icon_url, row.icon_url),
          shortUsageDescription:
            "short_usage_description" in p
              ? str(p.short_usage_description, "")
              : (row.short_usage_description ?? ""),
          externalUrl:
            "external_url" in p
              ? str(p.external_url, "")
              : (row.external_url ?? ""),
          displayOrder: num(p.display_order, row.display_order),
          isVisible:
            typeof p.is_visible === "boolean"
              ? p.is_visible
              : Boolean(row.is_visible),
        },
      };
    })
    .sort((a, b) => a.data.displayOrder - b.data.displayOrder);

  const explorations: ExplorationEditorItem[] = (expRes.data ?? [])
    .map((row) => {
      const draft = draftByKey.get(`current_explorations:${row.id}`);
      const p = draft?.draft_payload ?? {};
      return {
        id: row.id,
        isPublished: Boolean(row.is_published),
        hasDraft: Boolean(draft),
        updatedAt: draft?.updated_at ?? row.updated_at ?? null,
        data: {
          eyebrow: str(p.eyebrow, row.eyebrow),
          title: str(p.title, row.title),
          description: str(p.description, row.description),
          illustrationMediaId: draft
            ? draft.staged_media_id
            : (row.illustration_media_id ?? null),
          illustrationUrl: str(p.illustration_url, row.illustration_url),
          illustrationAlt: str(p.illustration_alt, row.illustration_alt ?? ""),
          isActive:
            typeof p.is_active === "boolean"
              ? p.is_active
              : Boolean(row.is_active),
          displayOrder: num(p.display_order, row.display_order),
        },
      };
    })
    .sort((a, b) => a.data.displayOrder - b.data.displayOrder);

  return { categories, technologies, explorations };
}
