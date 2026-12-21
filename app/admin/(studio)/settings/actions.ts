"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import {
  validateOptionalUuid,
  validateRequiredText,
} from "@/lib/studio/pages-validation";
import { publishEntityDraft } from "@/lib/studio/publish";
import type { SettingsDraftPayload } from "@/lib/studio/settings";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { NavLinkItem } from "@/types/portfolio";

export interface SettingsActionResult {
  ok: boolean;
  error?: string;
  warning?: string;
  updatedAt?: string;
  revertedData?: SettingsDraftPayload;
}

const SECTION_ID_REGEX = /^[a-z0-9][a-z0-9-]{0,39}$/;

async function ensureSiteSettingsId(): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from("site_settings")
    .select("id")
    .eq("singleton_key", "default")
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to lookup site settings: ${fetchError.message}`);
  }
  if (existing?.id) return existing.id;

  const { data: created, error: insertError } = await supabase
    .from("site_settings")
    .insert({ singleton_key: "default", is_published: false })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: raced } = await supabase
        .from("site_settings")
        .select("id")
        .eq("singleton_key", "default")
        .maybeSingle();
      if (raced?.id) return raced.id;
    }
    throw new Error(`Failed to initialize site settings: ${insertError.message}`);
  }
  if (!created) {
    throw new Error("Failed to initialize site settings: Unknown error");
  }
  return created.id;
}

function validateNavLinks(raw: unknown): NavLinkItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("At least one navigation link is required.");
  }
  if (raw.length > 5) {
    throw new Error("Navigation supports at most 5 links to preserve layout.");
  }
  const seen = new Set<string>();
  return raw.map((item, idx) => {
    const rec =
      item && typeof item === "object" && !Array.isArray(item)
        ? (item as Record<string, unknown>)
        : {};
    const label = validateRequiredText(
      rec.label,
      `Nav link ${idx + 1} label`,
      24
    );
    const sectionId = validateRequiredText(
      rec.sectionId,
      `Nav link ${idx + 1} section ID`,
      40
    ).toLowerCase();
    if (!SECTION_ID_REGEX.test(sectionId)) {
      throw new Error(
        `Nav link ${idx + 1} section ID may only contain lowercase letters, numbers, and hyphens.`
      );
    }
    if (seen.has(sectionId)) {
      throw new Error(`Duplicate navigation section ID "${sectionId}".`);
    }
    seen.add(sectionId);
    return {
      label,
      sectionId,
      href: `#${sectionId}`,
    };
  });
}

export async function saveSettingsDraftAction(
  input: SettingsDraftPayload
): Promise<SettingsActionResult> {
  try {
    const admin = await assertAdmin();
    const settingsId = await ensureSiteSettingsId();

    const availabilityLabel = validateRequiredText(
      input.availabilityLabel,
      "Availability pill label",
      30
    );
    const isAvailable = Boolean(input.isAvailable);
    const navLinks = validateNavLinks(input.navLinks);
    const resumeMediaId = validateOptionalUuid(
      input.resumeMediaId,
      "résumé PDF"
    );

    const supabase = await createServerSupabaseClient();

    if (resumeMediaId) {
      const { data: asset, error: mediaErr } = await supabase
        .from("media_assets")
        .select("id, mime_type, status")
        .eq("id", resumeMediaId)
        .maybeSingle();

      if (mediaErr) {
        throw new Error(`Failed to verify résumé PDF: ${mediaErr.message}`);
      }
      if (!asset || asset.status === "archived") {
        throw new Error("Selected résumé PDF does not exist or is archived.");
      }
      if (asset.mime_type !== "application/pdf") {
        throw new Error("Selected résumé asset must be a PDF document.");
      }
    }

    const { data: existingDraft } = await supabase
      .from("content_drafts")
      .select("draft_payload")
      .eq("entity_table", "site_settings")
      .eq("entity_id", settingsId)
      .maybeSingle();

    const prevPayload =
      existingDraft?.draft_payload &&
      typeof existingDraft.draft_payload === "object" &&
      !Array.isArray(existingDraft.draft_payload)
        ? (existingDraft.draft_payload as Record<string, unknown>)
        : {};

    const mergedPayload = {
      ...prevPayload,
      availability_label: availabilityLabel,
      is_available: isAvailable,
      nav_links: navLinks,
      media_action: resumeMediaId ? "replace" : "remove",
    };

    const { data: saved, error: saveError } = await supabase
      .from("content_drafts")
      .upsert(
        {
          entity_table: "site_settings",
          entity_id: settingsId,
          draft_payload: mergedPayload,
          staged_media_id: resumeMediaId,
          updated_by: admin.userId,
        },
        { onConflict: "entity_table,entity_id" }
      )
      .select("updated_at")
      .single();

    if (saveError || !saved) {
      throw new Error(
        `Failed to save settings draft: ${saveError?.message ?? "Unknown error"}`
      );
    }

    revalidatePath("/admin/settings");
    revalidatePath("/admin/pages");
    revalidatePath("/admin");
    revalidatePath("/preview");

    return { ok: true, updatedAt: saved.updated_at };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save settings draft.",
    };
  }
}

export async function publishSettingsAction(input: {
  expectedUpdatedAt?: string | null;
}): Promise<SettingsActionResult> {
  try {
    await assertAdmin();
    const supabase = await createServerSupabaseClient();
    const { data: settings } = await supabase
      .from("site_settings")
      .select("id")
      .eq("singleton_key", "default")
      .maybeSingle();

    if (!settings?.id) {
      return { ok: false, error: "No saved settings draft found." };
    }

    const res = await publishEntityDraft({
      entityTable: "site_settings",
      entityId: settings.id,
      expectedUpdatedAt: input.expectedUpdatedAt,
    });

    return {
      ok: res.ok,
      error: res.error,
      warning: res.warning,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to publish settings.",
    };
  }
}

export async function discardSettingsDraftAction(): Promise<SettingsActionResult> {
  try {
    await assertAdmin();
    const supabase = await createServerSupabaseClient();
    const { data: settings } = await supabase
      .from("site_settings")
      .select(
        "id, availability_label, is_available, resume_media_id, nav_links"
      )
      .eq("singleton_key", "default")
      .maybeSingle();

    if (settings?.id) {
      const { error } = await supabase
        .from("content_drafts")
        .delete()
        .eq("entity_table", "site_settings")
        .eq("entity_id", settings.id);
      if (error) throw new Error(error.message);
    }

    revalidatePath("/admin/settings");
    revalidatePath("/admin/pages");
    revalidatePath("/admin");
    revalidatePath("/preview");

    const { SITE_NAV_DATA } = await import("@/data/portfolio");
    const rawLinks = Array.isArray(settings?.nav_links)
      ? (settings.nav_links as NavLinkItem[])
      : [];

    return {
      ok: true,
      revertedData: {
        availabilityLabel:
          settings?.availability_label ?? SITE_NAV_DATA.availabilityLabel,
        isAvailable: settings?.is_available ?? SITE_NAV_DATA.isAvailable,
        resumeMediaId: settings?.resume_media_id ?? null,
        navLinks: rawLinks.length > 0 ? rawLinks : SITE_NAV_DATA.links,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to discard settings draft.",
    };
  }
}
