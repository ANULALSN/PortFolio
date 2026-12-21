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
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  AchievementItem,
  ProjectItem,
  ToolkitCategoryData,
  ToolkitIconKey,
  TechnologyItemData,
} from "@/types/portfolio";

export interface PreviewResolutionResult {
  data: PortfolioViewData;
  pendingDraftsCount: number;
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

function strArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/**
 * Resolves the complete portfolio view for `/preview` by merging published
 * database records with saved `content_drafts` and falling back to static
 * baseline data only for empty database collections.
 * Must only be called after `requireAdmin()` has verified owner access.
 */
export async function getPreviewPortfolioData(): Promise<PreviewResolutionResult> {
  const supabase = await createServerSupabaseClient();

  const [
    sectionsRes,
    settingsRes,
    projectsRes,
    achievementsRes,
    categoriesRes,
    itemsRes,
    explorationsRes,
    draftsRes,
    mediaRes,
  ] = await Promise.all([
    supabase
      .from("portfolio_sections")
      .select("id, block_type, published_content, display_order, is_visible"),
    supabase
      .from("site_settings")
      .select(
        "id, availability_label, is_available, contact_email, availability_note, github_url, linkedin_url, instagram_url, resume_media_id, nav_links, footer_credit_text, footer_tagline, footer_back_to_top_label"
      )
      .eq("singleton_key", "default")
      .maybeSingle(),
    supabase
      .from("projects")
      .select(
        "id, slug, title, short_description, full_description, thumbnail_media_id, thumbnail_url, thumbnail_alt, gallery_images, category, technologies, project_year, external_url, source_code_url, is_featured, accent_tone, placeholder_theme, display_order, is_published"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("achievements")
      .select(
        "id, title, description, issuing_organization, achievement_date, category, certificate_media_id, certificate_url, verification_url, is_featured, accent_tone, display_order, is_published"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("toolkit_categories")
      .select(
        "id, slug, index_label, title, icon_key, accent_placement, display_order, is_visible, is_published"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("toolkit_items")
      .select(
        "id, category_id, name, icon_url, short_usage_description, external_url, display_order, is_visible, is_published"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("current_explorations")
      .select(
        "id, eyebrow, title, description, illustration_media_id, illustration_url, illustration_alt, is_active, display_order, is_published"
      )
      .order("display_order", { ascending: true }),
    supabase
      .from("content_drafts")
      .select("entity_table, entity_id, draft_payload, staged_media_id"),
    supabase
      .from("media_assets")
      .select("id, bucket_id, storage_path, status")
      .neq("status", "archived"),
  ]);

  const queryErrors = [
    sectionsRes.error,
    settingsRes.error,
    projectsRes.error,
    achievementsRes.error,
    categoriesRes.error,
    itemsRes.error,
    explorationsRes.error,
    draftsRes.error,
    mediaRes.error,
  ].filter(Boolean);

  if (queryErrors.length > 0) {
    throw new Error(
      `Failed to resolve preview data: ${queryErrors[0]?.message ?? "Database error"}`
    );
  }

  const draftByKey = new Map<
    string,
    { draft_payload: Record<string, unknown>; staged_media_id: string | null }
  >();
  for (const d of draftsRes.data ?? []) {
    draftByKey.set(`${d.entity_table}:${d.entity_id}`, {
      draft_payload: asRecord(d.draft_payload),
      staged_media_id: d.staged_media_id ?? null,
    });
  }

  const mediaById = new Map(
    (mediaRes.data ?? []).map((m) => [m.id, m])
  );

  const resolvedMediaCache = new Map<string, Promise<string | null>>();
  const resolveMediaUrl = (mediaId: string | null | undefined): Promise<string | null> => {
    if (!mediaId) return Promise.resolve(null);
    const existing = resolvedMediaCache.get(mediaId);
    if (existing) return existing;

    const promise = (async () => {
      const asset = mediaById.get(mediaId);
      if (!asset) return null;
      if (asset.bucket_id === "portfolio-media" && asset.status === "published") {
        const { data: pub } = supabase.storage
          .from("portfolio-media")
          .getPublicUrl(asset.storage_path);
        return pub.publicUrl;
      }
      const { data: signed, error } = await supabase.storage
        .from(asset.bucket_id)
        .createSignedUrl(asset.storage_path, 120);
      if (error || !signed?.signedUrl) return null;
      return signed.signedUrl;
    })();

    resolvedMediaCache.set(mediaId, promise);
    return promise;
  };

  const sectionByType = new Map(
    (sectionsRes.data ?? []).map((s) => [s.block_type, s])
  );

  // 1. Hero
  const heroRow = sectionByType.get("hero");
  const heroDraft = heroRow
    ? draftByKey.get(`portfolio_sections:${heroRow.id}`)
    : undefined;
  const heroContent = asRecord(
    heroDraft?.draft_payload?.published_content ?? heroRow?.published_content
  );
  const heroPrimary = asRecord(heroContent.primaryCta);
  const heroSecondary = asRecord(heroContent.secondaryCta);

  const hero = {
    chapterLabel: str(heroContent.chapterLabel, HERO_DATA.chapterLabel),
    headingLine1Prefix:
      "headingLine1Prefix" in heroContent
        ? str(heroContent.headingLine1Prefix, "")
        : HERO_DATA.headingLine1Prefix,
    headingItalic: str(heroContent.headingItalic, HERO_DATA.headingItalic),
    headingLine2: str(heroContent.headingLine2, HERO_DATA.headingLine2),
    body: str(heroContent.body, HERO_DATA.body),
    primaryCta: {
      label: str(heroPrimary.label, HERO_DATA.primaryCta.label),
      href: str(heroPrimary.href, HERO_DATA.primaryCta.href),
    },
    secondaryCta: {
      label: str(heroSecondary.label, HERO_DATA.secondaryCta.label),
      href: str(heroSecondary.href, HERO_DATA.secondaryCta.href),
    },
  };

  // 2. Settings + Contact + Footer + Nav
  const settingsRow = settingsRes.data;
  const settingsDraft = settingsRow
    ? draftByKey.get(`site_settings:${settingsRow.id}`)
    : undefined;
  const sp = settingsDraft?.draft_payload ?? {};

  const aboutRow = sectionByType.get("about");
  const aboutDraft = aboutRow
    ? draftByKey.get(`portfolio_sections:${aboutRow.id}`)
    : undefined;
  const aboutContent = asRecord(
    aboutDraft?.draft_payload?.published_content ?? aboutRow?.published_content
  );

  const effectiveResumeMediaId = aboutDraft
    ? aboutDraft.staged_media_id
    : typeof aboutContent.resumeMediaId === "string"
      ? aboutContent.resumeMediaId
      : settingsDraft
        ? settingsDraft.staged_media_id
        : (settingsRow?.resume_media_id ?? null);

  const resolvedResumeUrl = await resolveMediaUrl(effectiveResumeMediaId);

  const rawStats = Array.isArray(aboutContent.stats)
    ? aboutContent.stats
    : ABOUT_DATA.stats;

  const about = {
    chapterLabel: str(aboutContent.chapterLabel, ABOUT_DATA.chapterLabel),
    headingPrefix:
      "headingPrefix" in aboutContent
        ? str(aboutContent.headingPrefix, "")
        : ABOUT_DATA.headingPrefix,
    headingItalic: str(aboutContent.headingItalic, ABOUT_DATA.headingItalic),
    headingSuffix:
      "headingSuffix" in aboutContent
        ? str(aboutContent.headingSuffix, "")
        : ABOUT_DATA.headingSuffix,
    marginNote: str(aboutContent.marginNote, ABOUT_DATA.marginNote),
    body: str(aboutContent.body, ABOUT_DATA.body),
    stats: rawStats.slice(0, 3).map((item, idx) => {
      const rec = asRecord(item);
      const fallback = ABOUT_DATA.stats[idx];
      return {
        value:
          "value" in rec ? str(rec.value, "") : (fallback?.value ?? ""),
        icon: rec.icon === "map-pin" ? ("map-pin" as const) : undefined,
        label: str(rec.label, fallback?.label ?? ""),
      };
    }),
    resumeButtonLabel: str(
      aboutContent.resumeButtonLabel,
      ABOUT_DATA.resumeButtonLabel
    ),
    resumeUrl:
      resolvedResumeUrl ??
      str(aboutContent.resumeUrl, ABOUT_DATA.resumeUrl),
  };

  // 3. Work (Projects)
  const dbProjects = projectsRes.data ?? [];
  const projects: ProjectItem[] =
    dbProjects.length > 0
      ? await Promise.all(
          dbProjects.map(async (row): Promise<ProjectItem> => {
            const draft = draftByKey.get(`projects:${row.id}`);
            const p = draft?.draft_payload ?? {};
            const mediaId = draft
              ? draft.staged_media_id
              : (row.thumbnail_media_id ?? null);
            const signedOrPublicUrl = await resolveMediaUrl(mediaId);
            const rawTone = p.accent_tone ?? row.accent_tone;
            const rawTheme = p.placeholder_theme ?? row.placeholder_theme;

            return {
              id: row.id,
              slug: str(p.slug, row.slug),
              title: str(p.title, row.title),
              shortDescription: str(p.short_description, row.short_description),
              fullDescription: str(
                p.full_description,
                row.full_description ?? ""
              ),
              thumbnailUrl: signedOrPublicUrl ?? row.thumbnail_url ?? null,
              thumbnailAlt: str(p.thumbnail_alt, row.thumbnail_alt ?? ""),
              galleryImages: strArray(row.gallery_images),
              category: str(p.category, row.category),
              technologies:
                "technologies" in p
                  ? strArray(p.technologies)
                  : strArray(row.technologies),
              projectYear: str(p.project_year, row.project_year ?? ""),
              externalUrl:
                "external_url" in p
                  ? (typeof p.external_url === "string" ? p.external_url : null)
                  : (row.external_url ?? null),
              sourceCodeUrl:
                "source_code_url" in p
                  ? (typeof p.source_code_url === "string"
                      ? p.source_code_url
                      : null)
                  : (row.source_code_url ?? null),
              isFeatured:
                typeof p.is_featured === "boolean"
                  ? p.is_featured
                  : Boolean(row.is_featured),
              displayOrder: num(p.display_order, row.display_order),
              status: row.is_published ? "published" : "draft",
              accentTone:
                rawTone === "vermilion" || rawTone === "leaf" ? rawTone : "none",
              placeholderTheme: rawTheme === "paper" ? "paper" : "dark",
            };
          })
        )
      : WORK_DATA.projects;

  projects.sort((a, b) => a.displayOrder - b.displayOrder);

  // 4. Achievements
  const dbAchievements = achievementsRes.data ?? [];
  const achievements: AchievementItem[] =
    dbAchievements.length > 0
      ? await Promise.all(
          dbAchievements.map(async (row): Promise<AchievementItem> => {
            const draft = draftByKey.get(`achievements:${row.id}`);
            const p = draft?.draft_payload ?? {};
            const mediaId = draft
              ? draft.staged_media_id
              : (row.certificate_media_id ?? null);
            const signedDocUrl = await resolveMediaUrl(mediaId);
            const rawTone = p.accent_tone ?? row.accent_tone;

            return {
              id: row.id,
              title: str(p.title, row.title),
              description:
                "description" in p
                  ? (typeof p.description === "string" && p.description.trim()
                      ? p.description
                      : null)
                  : (row.description ?? null),
              issuingOrganization: str(
                p.issuing_organization,
                row.issuing_organization
              ),
              achievementDate:
                "achievement_date" in p
                  ? (typeof p.achievement_date === "string" &&
                    p.achievement_date.trim()
                      ? p.achievement_date
                      : null)
                  : (row.achievement_date ?? null),
              category: str(p.category, row.category),
              certificateUrl: signedDocUrl ?? row.certificate_url ?? null,
              verificationUrl:
                "verification_url" in p
                  ? (typeof p.verification_url === "string" &&
                    p.verification_url.trim()
                      ? p.verification_url
                      : null)
                  : (row.verification_url ?? null),
              isFeatured:
                typeof p.is_featured === "boolean"
                  ? p.is_featured
                  : Boolean(row.is_featured),
              displayOrder: num(p.display_order, row.display_order),
              status: row.is_published ? "published" : "draft",
              accentTone:
                rawTone === "scribble" || rawTone === "coral"
                  ? rawTone
                  : "none",
            };
          })
        )
      : ACHIEVEMENTS_DATA.achievements;

  achievements.sort((a, b) => a.displayOrder - b.displayOrder);

  // 5. Toolkit & Current Explorations
  const dbCategories = categoriesRes.data ?? [];
  const mergedCategories =
    dbCategories.length > 0
      ? dbCategories
          .map((row) => {
            const draft = draftByKey.get(`toolkit_categories:${row.id}`);
            const p = draft?.draft_payload ?? {};
            const isVisible =
              typeof p.is_visible === "boolean"
                ? p.is_visible
                : Boolean(row.is_visible);
            const rawKey = p.icon_key ?? row.icon_key;
            const iconKey: ToolkitIconKey =
              rawKey === "data" || rawKey === "ai" || rawKey === "creative"
                ? rawKey
                : "development";
            const rawAccent = p.accent_placement ?? row.accent_placement;
            const accentPlacement: ToolkitCategoryData["accentPlacement"] =
              rawAccent === "top-right" ||
              rawAccent === "bottom-left" ||
              rawAccent === "bottom-right"
                ? rawAccent
                : "top-left";

            return {
              id: row.id,
              indexLabel: str(p.index_label, row.index_label),
              title: str(p.title, row.title),
              iconKey,
              displayOrder: num(p.display_order, row.display_order),
              accentPlacement,
              isVisible,
            };
          })
          .filter((c) => c.isVisible)
          .sort((a, b) => a.displayOrder - b.displayOrder)
      : TOOLKIT_DATA.categories.map((c) => ({ ...c, isVisible: true }));

  const visibleCategoryById = new Map(
    mergedCategories.map((c) => [c.id, c])
  );

  const dbItems = itemsRes.data ?? [];
  const mergedTechnologies: TechnologyItemData[] =
    dbItems.length > 0
      ? dbItems
          .map((row) => {
            const draft = draftByKey.get(`toolkit_items:${row.id}`);
            const p = draft?.draft_payload ?? {};
            const categoryId = str(p.category_id, row.category_id);
            const parentCat = visibleCategoryById.get(categoryId);
            const isVisible =
              typeof p.is_visible === "boolean"
                ? p.is_visible
                : Boolean(row.is_visible);

            if (!parentCat || !isVisible) return null;

            return {
              id: row.id,
              name: str(p.name, row.name),
              category: parentCat.iconKey,
              iconUrl: str(p.icon_url, row.icon_url),
              shortUsageDescription:
                "short_usage_description" in p
                  ? (typeof p.short_usage_description === "string"
                      ? p.short_usage_description
                      : null)
                  : (row.short_usage_description ?? null),
              externalUrl:
                "external_url" in p
                  ? (typeof p.external_url === "string"
                      ? p.external_url
                      : null)
                  : (row.external_url ?? null),
              displayOrder: num(p.display_order, row.display_order),
              isVisible: true,
            };
          })
          .filter((item): item is TechnologyItemData => item !== null)
          .sort((a, b) => a.displayOrder - b.displayOrder)
      : TOOLKIT_DATA.technologies;

  const dbExplorations = explorationsRes.data ?? [];
  let exploration = TOOLKIT_DATA.exploration;
  if (dbExplorations.length > 0) {
    const mappedExplorations = await Promise.all(
      dbExplorations.map(async (row) => {
        const draft = draftByKey.get(`current_explorations:${row.id}`);
        const p = draft?.draft_payload ?? {};
        const isActive =
          typeof p.is_active === "boolean"
            ? p.is_active
            : Boolean(row.is_active);
        const mediaId = draft
          ? draft.staged_media_id
          : (row.illustration_media_id ?? null);
        const signedUrl = await resolveMediaUrl(mediaId);
        return {
          isActive,
          displayOrder: num(p.display_order, row.display_order),
          eyebrow: str(p.eyebrow, row.eyebrow),
          title: str(p.title, row.title),
          description: str(p.description, row.description),
          illustrationUrl:
            signedUrl ??
            str(p.illustration_url, row.illustration_url) ??
            TOOLKIT_DATA.exploration.illustrationUrl,
          illustrationAlt: str(
            p.illustration_alt,
            row.illustration_alt ?? ""
          ),
        };
      })
    );
    const activeExp = mappedExplorations
      .filter((e) => e.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder)[0];
    if (activeExp) {
      exploration = {
        eyebrow: activeExp.eyebrow,
        title: activeExp.title,
        description: activeExp.description,
        illustrationUrl: activeExp.illustrationUrl,
        illustrationAlt: activeExp.illustrationAlt,
      };
    }
  }

  // 6. Contact & Footer & Nav
  const contactRow = sectionByType.get("contact");
  const contactDraft = contactRow
    ? draftByKey.get(`portfolio_sections:${contactRow.id}`)
    : undefined;
  const cc = asRecord(
    contactDraft?.draft_payload?.published_content ?? contactRow?.published_content
  );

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
      cc.availabilityNote ?? sp.availability_note,
      settingsRow?.availability_note ?? CONTACT_DATA.availabilityNote
    ),
    email:
      "contact_email" in sp
        ? (typeof sp.contact_email === "string" && sp.contact_email.trim()
            ? sp.contact_email
            : null)
        : (settingsRow?.contact_email ?? CONTACT_DATA.email),
    githubUrl:
      "github_url" in sp
        ? (typeof sp.github_url === "string" && sp.github_url.trim()
            ? sp.github_url
            : null)
        : (settingsRow?.github_url ?? CONTACT_DATA.githubUrl),
    linkedinUrl:
      "linkedin_url" in sp
        ? (typeof sp.linkedin_url === "string" && sp.linkedin_url.trim()
            ? sp.linkedin_url
            : null)
        : (settingsRow?.linkedin_url ?? CONTACT_DATA.linkedinUrl),
    instagramUrl:
      "instagram_url" in sp
        ? (typeof sp.instagram_url === "string" && sp.instagram_url.trim()
            ? sp.instagram_url
            : null)
        : (settingsRow?.instagram_url ?? CONTACT_DATA.instagramUrl),
    resumeUrl: resolvedResumeUrl ?? CONTACT_DATA.resumeUrl,
  };

  const footer = {
    creditText: str(
      sp.footer_credit_text,
      settingsRow?.footer_credit_text || FOOTER_DATA.creditText
    ),
    tagline: str(
      sp.footer_tagline,
      settingsRow?.footer_tagline || FOOTER_DATA.tagline
    ),
    backToTopLabel: str(
      sp.footer_back_to_top_label,
      settingsRow?.footer_back_to_top_label || FOOTER_DATA.backToTopLabel
    ),
  };

  const rawNavLinks =
    "nav_links" in sp ? sp.nav_links : settingsRow?.nav_links;
  const parsedNavLinks = Array.isArray(rawNavLinks)
    ? rawNavLinks
        .map((item) => {
          const rec = asRecord(item);
          const label = str(rec.label).trim();
          const href = str(rec.href).trim();
          const sectionId = str(rec.sectionId).trim();
          return label && href && sectionId ? { label, href, sectionId } : null;
        })
        .filter(
          (item): item is { label: string; href: string; sectionId: string } =>
            item !== null
        )
    : [];

  const nav = {
    links: parsedNavLinks.length > 0 ? parsedNavLinks : SITE_NAV_DATA.links,
    availabilityLabel: str(
      sp.availability_label,
      settingsRow?.availability_label || SITE_NAV_DATA.availabilityLabel
    ),
    isAvailable:
      typeof sp.is_available === "boolean"
        ? sp.is_available
        : (settingsRow?.is_available ?? SITE_NAV_DATA.isAvailable),
  };

  return {
    pendingDraftsCount: draftByKey.size,
    data: {
      nav,
      hero,
      about,
      work: {
        ...WORK_DATA,
        projects,
      },
      achievements: {
        ...ACHIEVEMENTS_DATA,
        achievements,
      },
      toolkit: {
        ...TOOLKIT_DATA,
        categories: mergedCategories.map((c) => ({
          id: c.id,
          indexLabel: c.indexLabel,
          title: c.title,
          iconKey: c.iconKey,
          displayOrder: c.displayOrder,
          accentPlacement: c.accentPlacement,
        })),
        technologies: mergedTechnologies,
        exploration,
      },
      contact,
      footer,
    },
  };
}
