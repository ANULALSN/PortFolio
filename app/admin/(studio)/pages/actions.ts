"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/admin";
import {
  validateCtaHref,
  validateEmailOptional,
  validateOptionalExternalUrl,
  validateOptionalText,
  validateOptionalUuid,
  validateRequiredText,
  type AboutDraftPayload,
  type ContactDraftPayload,
  type FooterDraftPayload,
  type HeroDraftPayload,
} from "@/lib/studio/pages-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface SectionSaveResult {
  ok: boolean;
  error?: string;
  updatedAt?: string;
}

const DEFAULT_SECTION_ORDER: Record<"hero" | "about" | "contact", number> = {
  hero: 1,
  about: 2,
  contact: 6,
};

async function ensureSectionId(
  blockType: "hero" | "about" | "contact"
): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from("portfolio_sections")
    .select("id")
    .eq("block_type", blockType)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to lookup ${blockType} section: ${fetchError.message}`);
  }
  if (existing?.id) {
    return existing.id;
  }

  const { data: created, error: insertError } = await supabase
    .from("portfolio_sections")
    .insert({
      block_type: blockType,
      published_content: {},
      display_order: DEFAULT_SECTION_ORDER[blockType],
      is_visible: true,
      is_published: false,
    })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: raced } = await supabase
        .from("portfolio_sections")
        .select("id")
        .eq("block_type", blockType)
        .maybeSingle();
      if (raced?.id) return raced.id;
    }
    throw new Error(
      `Failed to initialize ${blockType} section: ${insertError.message}`
    );
  }
  if (!created) {
    throw new Error(`Failed to initialize ${blockType} section: Unknown error`);
  }

  return created.id;
}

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
  if (existing?.id) {
    return existing.id;
  }

  const { data: created, error: insertError } = await supabase
    .from("site_settings")
    .insert({
      singleton_key: "default",
      is_published: false,
    })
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

async function upsertContentDraft(params: {
  entityTable: "portfolio_sections" | "site_settings";
  entityId: string;
  draftPayload: Record<string, unknown>;
  stagedMediaId?: string | null;
  userId: string;
}): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("content_drafts")
    .upsert(
      {
        entity_table: params.entityTable,
        entity_id: params.entityId,
        draft_payload: params.draftPayload,
        staged_media_id: params.stagedMediaId ?? null,
        updated_by: params.userId,
      },
      { onConflict: "entity_table,entity_id" }
    )
    .select("updated_at")
    .single();

  if (error || !data) {
    throw new Error(
      `Failed to save draft: ${error?.message ?? "Unknown error"}`
    );
  }

  revalidatePath("/admin/pages");
  revalidatePath("/admin");
  return data.updated_at;
}

export async function saveHeroDraftAction(
  input: HeroDraftPayload
): Promise<SectionSaveResult> {
  try {
    const admin = await assertAdmin();
    const sectionId = await ensureSectionId("hero");

    const publishedContent = {
      chapterLabel: validateRequiredText(input.chapterLabel, "Chapter label", 80),
      headingLine1Prefix: validateOptionalText(
        input.headingLine1Prefix,
        "Heading prefix",
        80
      ),
      headingItalic: validateRequiredText(input.headingItalic, "Heading italic", 60),
      headingLine2: validateRequiredText(input.headingLine2, "Heading line 2", 80),
      body: validateRequiredText(input.body, "Body copy", 500),
      primaryCta: {
        label: validateRequiredText(
          input.primaryCtaLabel,
          "Primary CTA label",
          50
        ),
        href: validateCtaHref(input.primaryCtaHref, "Primary CTA"),
      },
      secondaryCta: {
        label: validateRequiredText(
          input.secondaryCtaLabel,
          "Secondary CTA label",
          50
        ),
        href: validateCtaHref(input.secondaryCtaHref, "Secondary CTA"),
      },
    };

    const updatedAt = await upsertContentDraft({
      entityTable: "portfolio_sections",
      entityId: sectionId,
      draftPayload: { published_content: publishedContent },
      userId: admin.userId,
    });

    return { ok: true, updatedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save Hero draft.",
    };
  }
}

export async function saveAboutDraftAction(
  input: AboutDraftPayload
): Promise<SectionSaveResult> {
  try {
    const admin = await assertAdmin();
    const sectionId = await ensureSectionId("about");

    const resumeMediaId = validateOptionalUuid(
      input.resumeMediaId,
      "résumé media"
    );

    if (resumeMediaId) {
      const supabase = await createServerSupabaseClient();
      const { data: mediaAsset, error: mediaError } = await supabase
        .from("media_assets")
        .select("id, mime_type, status")
        .eq("id", resumeMediaId)
        .maybeSingle();

      if (mediaError) {
        throw new Error(`Failed to verify résumé asset: ${mediaError.message}`);
      }
      if (!mediaAsset || mediaAsset.status === "archived") {
        throw new Error("Selected résumé PDF does not exist or is archived.");
      }
      if (mediaAsset.mime_type !== "application/pdf") {
        throw new Error("Selected résumé asset must be a PDF document.");
      }
    }

    const stats = (input.stats ?? []).slice(0, 3).map((item, idx) => ({
      value: validateOptionalText(item.value, `Stat ${idx + 1} value`, 24),
      icon: item.icon === "map-pin" ? "map-pin" : undefined,
      label: validateRequiredText(item.label, `Stat ${idx + 1} label`, 60),
    }));

    const publishedContent = {
      chapterLabel: validateRequiredText(input.chapterLabel, "Chapter label", 80),
      headingPrefix: validateOptionalText(
        input.headingPrefix,
        "Heading prefix",
        80
      ),
      headingItalic: validateRequiredText(input.headingItalic, "Heading italic", 60),
      headingSuffix: validateOptionalText(
        input.headingSuffix,
        "Heading suffix",
        80
      ),
      marginNote: validateRequiredText(input.marginNote, "Margin note", 60),
      body: validateRequiredText(input.body, "Story body", 800),
      stats,
      resumeButtonLabel: validateRequiredText(
        input.resumeButtonLabel,
        "Résumé button label",
        60
      ),
      resumeMediaId,
      resumeUrl: resumeMediaId
        ? `/api/documents/${resumeMediaId}`
        : validateCtaHref(input.resumeUrl || "#about", "Résumé fallback"),
    };

    const updatedAt = await upsertContentDraft({
      entityTable: "portfolio_sections",
      entityId: sectionId,
      draftPayload: {
        published_content: publishedContent,
        media_action: resumeMediaId ? "replace" : "remove",
      },
      stagedMediaId: resumeMediaId,
      userId: admin.userId,
    });

    return { ok: true, updatedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save About draft.",
    };
  }
}

export async function saveContactDraftAction(
  input: ContactDraftPayload
): Promise<SectionSaveResult> {
  try {
    const admin = await assertAdmin();
    const [sectionId, settingsId] = await Promise.all([
      ensureSectionId("contact"),
      ensureSiteSettingsId(),
    ]);

    const availabilityNote = validateRequiredText(
      input.availabilityNote,
      "Availability note",
      120
    );
    const email = validateEmailOptional(input.email);
    const githubUrl = validateOptionalExternalUrl(input.githubUrl, "GitHub URL");
    const linkedinUrl = validateOptionalExternalUrl(
      input.linkedinUrl,
      "LinkedIn URL"
    );
    const instagramUrl = validateOptionalExternalUrl(
      input.instagramUrl,
      "Instagram URL"
    );

    const publishedContent = {
      chapterLabel: validateRequiredText(input.chapterLabel, "Chapter label", 80),
      headingPrefix: validateOptionalText(
        input.headingPrefix,
        "Heading prefix",
        80
      ),
      headingItalic: validateRequiredText(input.headingItalic, "Heading italic", 60),
      headingSuffix: validateOptionalText(
        input.headingSuffix,
        "Heading suffix",
        40
      ),
      supportingText: validateRequiredText(
        input.supportingText,
        "Supporting text",
        500
      ),
      marginNote: validateRequiredText(input.marginNote, "Margin note", 60),
      availabilityNote,
    };

    const supabase = await createServerSupabaseClient();
    const { data: existingSettingsDraft } = await supabase
      .from("content_drafts")
      .select("draft_payload, staged_media_id")
      .eq("entity_table", "site_settings")
      .eq("entity_id", settingsId)
      .maybeSingle();

    const prevSettingsPayload =
      existingSettingsDraft?.draft_payload &&
      typeof existingSettingsDraft.draft_payload === "object"
        ? (existingSettingsDraft.draft_payload as Record<string, unknown>)
        : {};

    const mergedSettingsPayload = {
      ...prevSettingsPayload,
      contact_email: email || null,
      availability_note: availabilityNote,
      github_url: githubUrl || null,
      linkedin_url: linkedinUrl || null,
      instagram_url: instagramUrl || null,
    };

    const [updatedAt] = await Promise.all([
      upsertContentDraft({
        entityTable: "portfolio_sections",
        entityId: sectionId,
        draftPayload: { published_content: publishedContent },
        userId: admin.userId,
      }),
      upsertContentDraft({
        entityTable: "site_settings",
        entityId: settingsId,
        draftPayload: mergedSettingsPayload,
        stagedMediaId: existingSettingsDraft?.staged_media_id ?? null,
        userId: admin.userId,
      }),
    ]);

    return { ok: true, updatedAt };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save Contact draft.",
    };
  }
}

export async function saveFooterDraftAction(
  input: FooterDraftPayload
): Promise<SectionSaveResult> {
  try {
    const admin = await assertAdmin();
    const settingsId = await ensureSiteSettingsId();

    const creditText = validateRequiredText(input.creditText, "Credit text", 120);
    const tagline = validateRequiredText(input.tagline, "Tagline", 120);
    const backToTopLabel = validateRequiredText(
      input.backToTopLabel,
      "Back to top label",
      40
    );

    const supabase = await createServerSupabaseClient();
    const { data: existingSettingsDraft } = await supabase
      .from("content_drafts")
      .select("draft_payload, staged_media_id")
      .eq("entity_table", "site_settings")
      .eq("entity_id", settingsId)
      .maybeSingle();

    const prevSettingsPayload =
      existingSettingsDraft?.draft_payload &&
      typeof existingSettingsDraft.draft_payload === "object"
        ? (existingSettingsDraft.draft_payload as Record<string, unknown>)
        : {};

    const mergedSettingsPayload = {
      ...prevSettingsPayload,
      footer_credit_text: creditText,
      footer_tagline: tagline,
      footer_back_to_top_label: backToTopLabel,
    };

    const updatedAt = await upsertContentDraft({
      entityTable: "site_settings",
      entityId: settingsId,
      draftPayload: mergedSettingsPayload,
      stagedMediaId: existingSettingsDraft?.staged_media_id ?? null,
      userId: admin.userId,
    });

    return { ok: true, updatedAt };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to save Footer draft.",
    };
  }
}

export interface PageSectionPublishResult {
  ok: boolean;
  error?: string;
  warning?: string;
}

export async function publishPageSectionAction(input: {
  section: "hero" | "about" | "contact" | "footer";
  expectedUpdatedAt?: string | null;
}): Promise<PageSectionPublishResult> {
  try {
    await assertAdmin();
    const { publishEntityDraft } = await import("@/lib/studio/publish");
    const supabase = await createServerSupabaseClient();

    if (input.section === "hero" || input.section === "about") {
      const { data: sec } = await supabase
        .from("portfolio_sections")
        .select("id")
        .eq("block_type", input.section)
        .maybeSingle();
      if (!sec?.id) {
        return { ok: false, error: `No saved ${input.section} draft found.` };
      }
      return await publishEntityDraft({
        entityTable: "portfolio_sections",
        entityId: sec.id,
        expectedUpdatedAt: input.expectedUpdatedAt,
      });
    }

    if (input.section === "footer") {
      const { data: settings } = await supabase
        .from("site_settings")
        .select("id")
        .eq("singleton_key", "default")
        .maybeSingle();
      if (!settings?.id) {
        return { ok: false, error: "No saved site settings draft found." };
      }
      return await publishEntityDraft({
        entityTable: "site_settings",
        entityId: settings.id,
        expectedUpdatedAt: input.expectedUpdatedAt,
      });
    }

    // Contact: publishes `portfolio_sections` ('contact') and shared `site_settings` if present
    const [secRes, settingsRes] = await Promise.all([
      supabase
        .from("portfolio_sections")
        .select("id")
        .eq("block_type", "contact")
        .maybeSingle(),
      supabase
        .from("site_settings")
        .select("id")
        .eq("singleton_key", "default")
        .maybeSingle(),
    ]);

    const warnings: string[] = [];
    let publishedAny = false;

    if (secRes.data?.id) {
      const { data: secDraft } = await supabase
        .from("content_drafts")
        .select("id")
        .eq("entity_table", "portfolio_sections")
        .eq("entity_id", secRes.data.id)
        .maybeSingle();
      if (secDraft) {
        const res = await publishEntityDraft({
          entityTable: "portfolio_sections",
          entityId: secRes.data.id,
        });
        if (!res.ok) return res;
        if (res.warning) warnings.push(res.warning);
        publishedAny = true;
      }
    }

    if (settingsRes.data?.id) {
      const { data: setDraft } = await supabase
        .from("content_drafts")
        .select("id")
        .eq("entity_table", "site_settings")
        .eq("entity_id", settingsRes.data.id)
        .maybeSingle();
      if (setDraft) {
        const res = await publishEntityDraft({
          entityTable: "site_settings",
          entityId: settingsRes.data.id,
        });
        if (!res.ok) return res;
        if (res.warning) warnings.push(res.warning);
        publishedAny = true;
      }
    }

    if (!publishedAny) {
      return { ok: false, error: "No saved Contact or Site Settings draft found." };
    }

    return {
      ok: true,
      warning: warnings.length > 0 ? warnings.join(" ") : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to publish section.",
    };
  }
}

export async function discardPageSectionDraftAction(
  section: "hero" | "about" | "contact" | "footer"
): Promise<{ ok: boolean; error?: string }> {
  try {
    await assertAdmin();
    const supabase = await createServerSupabaseClient();

    if (section === "hero" || section === "about" || section === "contact") {
      const { data: sec } = await supabase
        .from("portfolio_sections")
        .select("id")
        .eq("block_type", section)
        .maybeSingle();
      if (sec?.id) {
        const { error } = await supabase
          .from("content_drafts")
          .delete()
          .eq("entity_table", "portfolio_sections")
          .eq("entity_id", sec.id);
        if (error) throw new Error(error.message);
      }
    }

    if (section === "contact" || section === "footer") {
      const { data: settings } = await supabase
        .from("site_settings")
        .select("id")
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
    }

    revalidatePath("/admin/pages");
    revalidatePath("/admin");
    revalidatePath("/preview");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to discard draft.",
    };
  }
}
