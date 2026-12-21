import { SITE_NAV_DATA } from "@/data/portfolio";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { NavLinkItem } from "@/types/portfolio";

export interface SettingsDraftPayload {
  availabilityLabel: string;
  isAvailable: boolean;
  resumeMediaId: string | null;
  navLinks: NavLinkItem[];
}

export interface SettingsEditorInitialData {
  settingsId: string | null;
  hasDraft: boolean;
  isPublished: boolean;
  updatedAt: string | null;
  hasSharedContactOrFooterDraft: boolean;
  data: SettingsDraftPayload;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function parseNavLinks(raw: unknown): NavLinkItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return SITE_NAV_DATA.links;
  }
  const parsed: NavLinkItem[] = [];
  for (const entry of raw) {
    const rec = asRecord(entry);
    const label = typeof rec.label === "string" ? rec.label.trim() : "";
    const href = typeof rec.href === "string" ? rec.href.trim() : "";
    const sectionId =
      typeof rec.sectionId === "string" ? rec.sectionId.trim() : "";
    if (label && href && sectionId) {
      parsed.push({ label, href, sectionId });
    }
  }
  return parsed.length > 0 ? parsed : SITE_NAV_DATA.links;
}

/**
 * Loads `site_settings` merged with its owner-only `content_drafts` row.
 * Must only be called after `requireAdmin()` has verified owner access.
 */
export async function getSettingsEditorData(): Promise<SettingsEditorInitialData> {
  const supabase = await createServerSupabaseClient();

  const { data: settingsRow, error: settingsErr } = await supabase
    .from("site_settings")
    .select(
      "id, availability_label, is_available, resume_media_id, nav_links, is_published, updated_at"
    )
    .eq("singleton_key", "default")
    .maybeSingle();

  if (settingsErr) {
    throw new Error(`Failed to load site settings: ${settingsErr.message}`);
  }

  let draftRow: {
    draft_payload: Record<string, unknown>;
    staged_media_id: string | null;
    updated_at: string;
  } | null = null;

  if (settingsRow?.id) {
    const { data: draft, error: draftErr } = await supabase
      .from("content_drafts")
      .select("draft_payload, staged_media_id, updated_at")
      .eq("entity_table", "site_settings")
      .eq("entity_id", settingsRow.id)
      .maybeSingle();

    if (draftErr) {
      throw new Error(`Failed to load settings draft: ${draftErr.message}`);
    }
    if (draft) {
      draftRow = {
        draft_payload: asRecord(draft.draft_payload),
        staged_media_id: draft.staged_media_id ?? null,
        updated_at: draft.updated_at,
      };
    }
  }

  const p = draftRow?.draft_payload ?? {};
  const hasSharedContactOrFooterDraft = Boolean(
    draftRow &&
      ("contact_email" in p ||
        "availability_note" in p ||
        "github_url" in p ||
        "linkedin_url" in p ||
        "instagram_url" in p ||
        "footer_credit_text" in p ||
        "footer_tagline" in p ||
        "footer_back_to_top_label" in p)
  );

  return {
    settingsId: settingsRow?.id ?? null,
    hasDraft: Boolean(draftRow),
    isPublished: Boolean(settingsRow?.is_published),
    updatedAt: draftRow?.updated_at ?? settingsRow?.updated_at ?? null,
    hasSharedContactOrFooterDraft,
    data: {
      availabilityLabel:
        typeof p.availability_label === "string"
          ? p.availability_label
          : (settingsRow?.availability_label ?? SITE_NAV_DATA.availabilityLabel),
      isAvailable:
        typeof p.is_available === "boolean"
          ? p.is_available
          : (settingsRow?.is_available ?? SITE_NAV_DATA.isAvailable),
      resumeMediaId: draftRow
        ? draftRow.staged_media_id
        : (settingsRow?.resume_media_id ?? null),
      navLinks:
        "nav_links" in p
          ? parseNavLinks(p.nav_links)
          : parseNavLinks(settingsRow?.nav_links),
    },
  };
}
