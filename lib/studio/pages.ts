import {
  ABOUT_DATA,
  CONTACT_DATA,
  FOOTER_DATA,
  HERO_DATA,
} from "@/data/portfolio";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  AboutDraftPayload,
  ContactDraftPayload,
  FooterDraftPayload,
  HeroDraftPayload,
} from "./pages-validation";

export interface SectionDraftState<T> {
  data: T;
  hasDraft: boolean;
  isPublished: boolean;
  updatedAt: string | null;
}

export interface PagesEditorInitialData {
  hero: SectionDraftState<HeroDraftPayload>;
  about: SectionDraftState<AboutDraftPayload>;
  contact: SectionDraftState<ContactDraftPayload>;
  footer: SectionDraftState<FooterDraftPayload>;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export async function getPagesEditorData(): Promise<PagesEditorInitialData> {
  const supabase = await createServerSupabaseClient();

  const [sectionsRes, settingsRes, draftsRes] = await Promise.all([
    supabase
      .from("portfolio_sections")
      .select("id, block_type, published_content, is_published, updated_at")
      .in("block_type", ["hero", "about", "contact"]),
    supabase
      .from("site_settings")
      .select(
        "id, contact_email, availability_note, github_url, linkedin_url, instagram_url, resume_media_id, footer_credit_text, footer_tagline, footer_back_to_top_label, is_published, updated_at"
      )
      .eq("singleton_key", "default")
      .maybeSingle(),
    supabase
      .from("content_drafts")
      .select("entity_table, entity_id, draft_payload, staged_media_id, updated_at")
      .in("entity_table", ["portfolio_sections", "site_settings"]),
  ]);

  if (sectionsRes.error) {
    throw new Error(`Failed to load portfolio sections: ${sectionsRes.error.message}`);
  }
  if (settingsRes.error) {
    throw new Error(`Failed to load site settings: ${settingsRes.error.message}`);
  }
  if (draftsRes.error) {
    throw new Error(`Failed to load content drafts: ${draftsRes.error.message}`);
  }

  const sectionByType = new Map<
    string,
    {
      id: string;
      published_content: Record<string, unknown>;
      is_published: boolean;
      updated_at: string;
    }
  >();

  for (const row of sectionsRes.data ?? []) {
    sectionByType.set(row.block_type, {
      id: row.id,
      published_content: asRecord(row.published_content),
      is_published: Boolean(row.is_published),
      updated_at: row.updated_at,
    });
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

  // Hero
  const heroRow = sectionByType.get("hero");
  const heroDraft = heroRow
    ? draftByKey.get(`portfolio_sections:${heroRow.id}`)
    : undefined;
  const heroContent = asRecord(
    heroDraft?.draft_payload?.published_content ?? heroRow?.published_content
  );
  const heroPrimary = asRecord(heroContent.primaryCta);
  const heroSecondary = asRecord(heroContent.secondaryCta);

  const hero: SectionDraftState<HeroDraftPayload> = {
    hasDraft: Boolean(heroDraft),
    isPublished: heroRow?.is_published ?? false,
    updatedAt: heroDraft?.updated_at ?? heroRow?.updated_at ?? null,
    data: {
      chapterLabel: str(heroContent.chapterLabel, HERO_DATA.chapterLabel),
      headingLine1Prefix: str(
        heroContent.headingLine1Prefix,
        HERO_DATA.headingLine1Prefix
      ),
      headingItalic: str(heroContent.headingItalic, HERO_DATA.headingItalic),
      headingLine2: str(heroContent.headingLine2, HERO_DATA.headingLine2),
      body: str(heroContent.body, HERO_DATA.body),
      primaryCtaLabel: str(heroPrimary.label, HERO_DATA.primaryCta.label),
      primaryCtaHref: str(heroPrimary.href, HERO_DATA.primaryCta.href),
      secondaryCtaLabel: str(heroSecondary.label, HERO_DATA.secondaryCta.label),
      secondaryCtaHref: str(heroSecondary.href, HERO_DATA.secondaryCta.href),
    },
  };

  // About
  const aboutRow = sectionByType.get("about");
  const aboutDraft = aboutRow
    ? draftByKey.get(`portfolio_sections:${aboutRow.id}`)
    : undefined;
  const aboutContent = asRecord(
    aboutDraft?.draft_payload?.published_content ?? aboutRow?.published_content
  );
  const rawStats = Array.isArray(aboutContent.stats)
    ? aboutContent.stats
    : ABOUT_DATA.stats;

  const about: SectionDraftState<AboutDraftPayload> = {
    hasDraft: Boolean(aboutDraft),
    isPublished: aboutRow?.is_published ?? false,
    updatedAt: aboutDraft?.updated_at ?? aboutRow?.updated_at ?? null,
    data: {
      chapterLabel: str(aboutContent.chapterLabel, ABOUT_DATA.chapterLabel),
      headingPrefix: str(aboutContent.headingPrefix, ABOUT_DATA.headingPrefix),
      headingItalic: str(aboutContent.headingItalic, ABOUT_DATA.headingItalic),
      headingSuffix: str(aboutContent.headingSuffix, ABOUT_DATA.headingSuffix),
      marginNote: str(aboutContent.marginNote, ABOUT_DATA.marginNote),
      body: str(aboutContent.body, ABOUT_DATA.body),
      stats: rawStats.slice(0, 3).map((item, idx) => {
        const rec = asRecord(item);
        const fallback = ABOUT_DATA.stats[idx];
        return {
          value: str(rec.value, fallback?.value ?? ""),
          icon: rec.icon === "map-pin" ? "map-pin" : "",
          label: str(rec.label, fallback?.label ?? ""),
        };
      }),
      resumeButtonLabel: str(
        aboutContent.resumeButtonLabel,
        ABOUT_DATA.resumeButtonLabel
      ),
      resumeMediaId:
        aboutDraft?.staged_media_id ??
        (typeof aboutContent.resumeMediaId === "string"
          ? aboutContent.resumeMediaId
          : null),
      resumeUrl: str(aboutContent.resumeUrl, ABOUT_DATA.resumeUrl),
    },
  };

  // Contact + Site Settings
  const contactRow = sectionByType.get("contact");
  const contactDraft = contactRow
    ? draftByKey.get(`portfolio_sections:${contactRow.id}`)
    : undefined;
  const contactContent = asRecord(
    contactDraft?.draft_payload?.published_content ??
      contactRow?.published_content
  );

  const settingsRow = settingsRes.data;
  const settingsDraft = settingsRow
    ? draftByKey.get(`site_settings:${settingsRow.id}`)
    : undefined;
  const settingsPayload = asRecord(settingsDraft?.draft_payload);

  const contact: SectionDraftState<ContactDraftPayload> = {
    hasDraft: Boolean(contactDraft || settingsDraft),
    isPublished: Boolean(contactRow?.is_published && settingsRow?.is_published),
    updatedAt:
      contactDraft?.updated_at ??
      settingsDraft?.updated_at ??
      contactRow?.updated_at ??
      null,
    data: {
      chapterLabel: str(contactContent.chapterLabel, CONTACT_DATA.chapterLabel),
      headingPrefix: str(
        contactContent.headingPrefix,
        CONTACT_DATA.headingPrefix
      ),
      headingItalic: str(
        contactContent.headingItalic,
        CONTACT_DATA.headingItalic
      ),
      headingSuffix: str(
        contactContent.headingSuffix,
        CONTACT_DATA.headingSuffix
      ),
      supportingText: str(
        contactContent.supportingText,
        CONTACT_DATA.supportingText
      ),
      marginNote: str(contactContent.marginNote, CONTACT_DATA.marginNote),
      availabilityNote: str(
        contactContent.availabilityNote ?? settingsPayload.availability_note,
        settingsRow?.availability_note ?? CONTACT_DATA.availabilityNote
      ),
      email:
        "contact_email" in settingsPayload
          ? str(settingsPayload.contact_email, "")
          : (settingsRow?.contact_email ?? CONTACT_DATA.email ?? ""),
      githubUrl:
        "github_url" in settingsPayload
          ? str(settingsPayload.github_url, "")
          : (settingsRow?.github_url ?? CONTACT_DATA.githubUrl ?? ""),
      linkedinUrl:
        "linkedin_url" in settingsPayload
          ? str(settingsPayload.linkedin_url, "")
          : (settingsRow?.linkedin_url ?? CONTACT_DATA.linkedinUrl ?? ""),
      instagramUrl:
        "instagram_url" in settingsPayload
          ? str(settingsPayload.instagram_url, "")
          : (settingsRow?.instagram_url ?? CONTACT_DATA.instagramUrl ?? ""),
    },
  };

  // Footer (stored in site_settings draft)
  const footer: SectionDraftState<FooterDraftPayload> = {
    hasDraft: Boolean(settingsDraft),
    isPublished: settingsRow?.is_published ?? false,
    updatedAt: settingsDraft?.updated_at ?? settingsRow?.updated_at ?? null,
    data: {
      creditText: str(
        settingsPayload.footer_credit_text,
        settingsRow?.footer_credit_text || FOOTER_DATA.creditText
      ),
      tagline: str(
        settingsPayload.footer_tagline,
        settingsRow?.footer_tagline || FOOTER_DATA.tagline
      ),
      backToTopLabel: str(
        settingsPayload.footer_back_to_top_label,
        settingsRow?.footer_back_to_top_label || FOOTER_DATA.backToTopLabel
      ),
    },
  };

  return { hero, about, contact, footer };
}
