import { cacheLife, cacheTag } from "next/cache";
import type { PortfolioViewData } from "@/components/portfolio/PortfolioPageView";
import {
  ABOUT_DATA,
  ACHIEVEMENTS_DATA,
  CONTACT_DATA,
  FOOTER_DATA,
  HERO_DATA,
  SITE_NAV_DATA,
  TOOLKIT_DATA,
  WORK_DATA,
} from "@/data/portfolio";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type {
  AchievementItem,
  NavLinkItem,
  ProjectItem,
  TechnologyItemData,
  ToolkitCategoryData,
  ToolkitIconKey,
} from "@/types/portfolio";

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

/**
 * Loads published portfolio content from Supabase using the anonymous/publishable
 * client and RLS boundaries. Never reads `content_drafts` or uses `service_role`.
 * Cached via Next.js 16 `'use cache'` and invalidated on publish via `updateTag("portfolio-public")`.
 */
export async function getPublishedPortfolioData(): Promise<PortfolioViewData> {
  "use cache";
  cacheTag("portfolio-public");
  cacheLife("hours");

  const supabase = createPublicSupabaseClient();

  const [
    sectionsRes,
    settingsRes,
    projectsRes,
    achievementsRes,
    categoriesRes,
    itemsRes,
    explorationRes,
  ] = await Promise.all([
    supabase
      .from("published_portfolio_sections")
      .select("block_type, published_content, display_order"),
    supabase
      .from("site_settings")
      .select(
        "availability_label, is_available, contact_email, availability_note, github_url, linkedin_url, instagram_url, nav_links, footer_credit_text, footer_tagline, footer_back_to_top_label, resume_media_id"
      )
      .eq("singleton_key", "default")
      .maybeSingle(),
    supabase
      .from("projects")
      .select(
        "id, slug, title, short_description, full_description, thumbnail_media_id, thumbnail_url, thumbnail_alt, gallery_images, category, technologies, project_year, external_url, source_code_url, is_featured, accent_tone, placeholder_theme, display_order"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("achievements")
      .select(
        "id, title, description, issuing_organization, achievement_date, category, certificate_media_id, certificate_url, verification_url, is_featured, accent_tone, display_order"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("toolkit_categories")
      .select("id, index_label, title, icon_key, accent_placement, display_order")
      .order("display_order", { ascending: true }),
    supabase
      .from("published_toolkit_items")
      .select(
        "id, category_id, name, icon_url, short_usage_description, external_url, display_order"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("current_explorations")
      .select(
        "id, eyebrow, title, description, illustration_media_id, illustration_url, illustration_alt, display_order"
      )
      .order("display_order", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const sections = sectionsRes.data ?? [];
  const settingsRow = settingsRes.data;
  const isInitialized = Boolean(settingsRow || sections.length > 0);

  if (!isInitialized) {
    return {
      nav: SITE_NAV_DATA,
      hero: HERO_DATA,
      about: ABOUT_DATA,
      work: WORK_DATA,
      achievements: ACHIEVEMENTS_DATA,
      toolkit: TOOLKIT_DATA,
      contact: CONTACT_DATA,
      footer: FOOTER_DATA,
    };
  }

  const sectionByType = new Map<string, Record<string, unknown>>();
  for (const row of sections) {
    sectionByType.set(row.block_type, asRecord(row.published_content));
  }

  // 1. Hero
  const hc = sectionByType.get("hero") ?? {};
  const hPrimary = asRecord(hc.primaryCta);
  const hSecondary = asRecord(hc.secondaryCta);
  const hero = {
    chapterLabel: str(hc.chapterLabel, HERO_DATA.chapterLabel),
    headingLine1Prefix:
      "headingLine1Prefix" in hc
        ? str(hc.headingLine1Prefix, "")
        : HERO_DATA.headingLine1Prefix,
    headingItalic: str(hc.headingItalic, HERO_DATA.headingItalic),
    headingLine2: str(hc.headingLine2, HERO_DATA.headingLine2),
    body: str(hc.body, HERO_DATA.body),
    primaryCta: {
      label: str(hPrimary.label, HERO_DATA.primaryCta.label),
      href: str(hPrimary.href, HERO_DATA.primaryCta.href),
    },
    secondaryCta: {
      label: str(hSecondary.label, HERO_DATA.secondaryCta.label),
      href: str(hSecondary.href, HERO_DATA.secondaryCta.href),
    },
  };

  // 2. About
  const ac = sectionByType.get("about") ?? {};
  const rawStats = Array.isArray(ac.stats) ? ac.stats : ABOUT_DATA.stats;
  const aboutResumeMediaId =
    typeof ac.resumeMediaId === "string" && ac.resumeMediaId.trim()
      ? ac.resumeMediaId.trim()
      : null;
  const effectiveResumeMediaId =
    aboutResumeMediaId ?? settingsRow?.resume_media_id ?? null;

  const about = {
    chapterLabel: str(ac.chapterLabel, ABOUT_DATA.chapterLabel),
    headingPrefix:
      "headingPrefix" in ac
        ? str(ac.headingPrefix, "")
        : ABOUT_DATA.headingPrefix,
    headingItalic: str(ac.headingItalic, ABOUT_DATA.headingItalic),
    headingSuffix:
      "headingSuffix" in ac
        ? str(ac.headingSuffix, "")
        : ABOUT_DATA.headingSuffix,
    marginNote: str(ac.marginNote, ABOUT_DATA.marginNote),
    body: str(ac.body, ABOUT_DATA.body),
    stats: rawStats.slice(0, 3).map((item, idx) => {
      const rec = asRecord(item);
      const fallback = ABOUT_DATA.stats[idx];
      return {
        value: "value" in rec ? str(rec.value, "") : (fallback?.value ?? ""),
        icon: rec.icon === "map-pin" ? ("map-pin" as const) : undefined,
        label: str(rec.label, fallback?.label ?? ""),
      };
    }),
    resumeButtonLabel: str(ac.resumeButtonLabel, ABOUT_DATA.resumeButtonLabel),
    resumeUrl: effectiveResumeMediaId
      ? `/api/documents/${effectiveResumeMediaId}`
      : str(ac.resumeUrl, ABOUT_DATA.resumeUrl),
  };

  // 3. Work & Projects
  const wc = sectionByType.get("work") ?? {};
  const projects: ProjectItem[] = (projectsRes.data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    fullDescription: row.full_description ?? "",
    thumbnailUrl: row.thumbnail_media_id
      ? `/api/media/${row.thumbnail_media_id}`
      : (row.thumbnail_url ?? null),
    thumbnailAlt: row.thumbnail_alt ?? "",
    galleryImages: strArray(row.gallery_images),
    category: row.category,
    technologies: strArray(row.technologies),
    projectYear: row.project_year ?? "",
    externalUrl: row.external_url ?? null,
    sourceCodeUrl: row.source_code_url ?? null,
    isFeatured: Boolean(row.is_featured),
    displayOrder: num(row.display_order, 1),
    status: "published",
    accentTone:
      row.accent_tone === "vermilion" || row.accent_tone === "leaf"
        ? row.accent_tone
        : "none",
    placeholderTheme: row.placeholder_theme === "paper" ? "paper" : "dark",
  }));

  // 4. Achievements
  const achC = sectionByType.get("achievements") ?? {};
  const achievements: AchievementItem[] = (achievementsRes.data ?? []).map(
    (row) => ({
      id: row.id,
      title: row.title,
      description: row.description ?? null,
      issuingOrganization: row.issuing_organization,
      achievementDate: row.achievement_date ?? null,
      category: row.category,
      certificateUrl: row.certificate_media_id
        ? `/api/documents/${row.certificate_media_id}`
        : (row.certificate_url ?? null),
      verificationUrl: row.verification_url ?? null,
      isFeatured: Boolean(row.is_featured),
      displayOrder: num(row.display_order, 1),
      status: "published",
      accentTone:
        row.accent_tone === "scribble" || row.accent_tone === "coral"
          ? row.accent_tone
          : "none",
    })
  );

  // 5. Toolkit & Current Exploration
  const tcC = sectionByType.get("toolkit") ?? {};
  const categories: ToolkitCategoryData[] = (categoriesRes.data ?? []).map(
    (row) => {
      const iconKey: ToolkitIconKey =
        row.icon_key === "data" ||
        row.icon_key === "ai" ||
        row.icon_key === "creative"
          ? row.icon_key
          : "development";
      const accentPlacement: ToolkitCategoryData["accentPlacement"] =
        row.accent_placement === "top-right" ||
        row.accent_placement === "bottom-left" ||
        row.accent_placement === "bottom-right"
          ? row.accent_placement
          : "top-left";

      return {
        id: row.id,
        indexLabel: row.index_label,
        title: row.title,
        iconKey,
        displayOrder: num(row.display_order, 1),
        accentPlacement,
      };
    }
  );

  const categoryIconById = new Map(categories.map((c) => [c.id, c.iconKey]));

  const technologies: TechnologyItemData[] = (itemsRes.data ?? [])
    .map((row): TechnologyItemData | null => {
      const catKey = categoryIconById.get(row.category_id);
      if (!catKey) return null;
      return {
        id: row.id,
        name: row.name,
        category: catKey,
        iconUrl: row.icon_url,
        shortUsageDescription: row.short_usage_description ?? null,
        externalUrl: row.external_url ?? null,
        displayOrder: num(row.display_order, 1),
        isVisible: true,
      };
    })
    .filter((item): item is TechnologyItemData => item !== null);

  const expRow = explorationRes.data;
  const exploration = expRow
    ? {
        eyebrow: expRow.eyebrow,
        title: expRow.title,
        description: expRow.description,
        illustrationUrl: expRow.illustration_media_id
          ? `/api/media/${expRow.illustration_media_id}`
          : expRow.illustration_url || TOOLKIT_DATA.exploration.illustrationUrl,
        illustrationAlt: expRow.illustration_alt ?? "",
      }
    : TOOLKIT_DATA.exploration;

  // 6. Contact, Footer & Nav
  const cc = sectionByType.get("contact") ?? {};
  const contactResumeMediaId =
    settingsRow?.resume_media_id ?? aboutResumeMediaId ?? null;

  const contact = {
    chapterLabel: str(cc.chapterLabel, CONTACT_DATA.chapterLabel),
    headingPrefix:
      "headingPrefix" in cc
        ? str(cc.headingPrefix, "")
        : CONTACT_DATA.headingPrefix,
    headingItalic: str(cc.headingItalic, CONTACT_DATA.headingItalic),
    headingSuffix:
      "headingSuffix" in cc
        ? str(cc.headingSuffix, "")
        : CONTACT_DATA.headingSuffix,
    supportingText: str(cc.supportingText, CONTACT_DATA.supportingText),
    marginNote: str(cc.marginNote, CONTACT_DATA.marginNote),
    availabilityNote: str(
      cc.availabilityNote ?? settingsRow?.availability_note,
      CONTACT_DATA.availabilityNote
    ),
    email: settingsRow ? (settingsRow.contact_email ?? null) : CONTACT_DATA.email,
    githubUrl: settingsRow
      ? (settingsRow.github_url ?? null)
      : CONTACT_DATA.githubUrl,
    linkedinUrl: settingsRow
      ? (settingsRow.linkedin_url ?? null)
      : CONTACT_DATA.linkedinUrl,
    instagramUrl: settingsRow
      ? (settingsRow.instagram_url ?? null)
      : CONTACT_DATA.instagramUrl,
    resumeUrl: contactResumeMediaId
      ? `/api/documents/${contactResumeMediaId}`
      : CONTACT_DATA.resumeUrl,
  };

  const footer = {
    creditText: settingsRow?.footer_credit_text || FOOTER_DATA.creditText,
    tagline: settingsRow?.footer_tagline || FOOTER_DATA.tagline,
    backToTopLabel:
      settingsRow?.footer_back_to_top_label || FOOTER_DATA.backToTopLabel,
  };

  const rawNavLinks = Array.isArray(settingsRow?.nav_links)
    ? settingsRow.nav_links
    : [];
  const parsedLinks = rawNavLinks
    .map((item) => {
      const rec = asRecord(item);
      const label = str(rec.label).trim();
      const href = str(rec.href).trim();
      const sectionId = str(rec.sectionId).trim();
      return label && href && sectionId ? { label, href, sectionId } : null;
    })
    .filter((item): item is NavLinkItem => item !== null);

  const nav = {
    links: parsedLinks.length > 0 ? parsedLinks : SITE_NAV_DATA.links,
    availabilityLabel:
      settingsRow?.availability_label || SITE_NAV_DATA.availabilityLabel,
    isAvailable: settingsRow?.is_available ?? SITE_NAV_DATA.isAvailable,
  };

  return {
    nav,
    hero,
    about,
    work: {
      chapterLabel: str(wc.chapterLabel, WORK_DATA.chapterLabel),
      headingPrefix:
        "headingPrefix" in wc ? str(wc.headingPrefix, "") : WORK_DATA.headingPrefix,
      headingItalic: str(wc.headingItalic, WORK_DATA.headingItalic),
      headingSuffix:
        "headingSuffix" in wc ? str(wc.headingSuffix, "") : WORK_DATA.headingSuffix,
      marginNote: str(wc.marginNote, WORK_DATA.marginNote),
      projects,
    },
    achievements: {
      chapterLabel: str(achC.chapterLabel, ACHIEVEMENTS_DATA.chapterLabel),
      headingPrefix:
        "headingPrefix" in achC
          ? str(achC.headingPrefix, "")
          : ACHIEVEMENTS_DATA.headingPrefix,
      headingItalic: str(achC.headingItalic, ACHIEVEMENTS_DATA.headingItalic),
      headingSuffix:
        "headingSuffix" in achC
          ? str(achC.headingSuffix, "")
          : ACHIEVEMENTS_DATA.headingSuffix,
      marginNote: str(achC.marginNote, ACHIEVEMENTS_DATA.marginNote),
      featuredEyebrow: str(
        achC.featuredEyebrow,
        ACHIEVEMENTS_DATA.featuredEyebrow
      ),
      achievements,
    },
    toolkit: {
      chapterLabel: str(tcC.chapterLabel, TOOLKIT_DATA.chapterLabel),
      headingPrefix:
        "headingPrefix" in tcC
          ? str(tcC.headingPrefix, "")
          : TOOLKIT_DATA.headingPrefix,
      headingItalic: str(tcC.headingItalic, TOOLKIT_DATA.headingItalic),
      headingSuffix:
        "headingSuffix" in tcC
          ? str(tcC.headingSuffix, "")
          : TOOLKIT_DATA.headingSuffix,
      marginNote: str(tcC.marginNote, TOOLKIT_DATA.marginNote),
      categories,
      technologies,
      exploration,
    },
    contact,
    footer,
  };
}
