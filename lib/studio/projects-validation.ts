import {
  validateOptionalExternalUrl,
  validateOptionalText,
  validateOptionalUuid,
  validateRequiredText,
} from "./pages-validation";

export type ProjectAccentTone = "vermilion" | "leaf" | "none";
export type ProjectPlaceholderTheme = "dark" | "paper";

export interface ProjectDraftPayload {
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  technologies: string[];
  thumbnailMediaId: string | null;
  thumbnailAlt: string;
  projectYear: string;
  sourceCodeUrl: string;
  externalUrl: string;
  displayOrder: number;
  isFeatured: boolean;
  accentTone: ProjectAccentTone;
  placeholderTheme: ProjectPlaceholderTheme;
}

export interface ProjectEditorItem {
  id: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string | null;
  data: ProjectDraftPayload;
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyProjectTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || "untitled-project";
}

export function validateProjectSlug(rawSlug: unknown, fallbackTitle: string): string {
  const trimmed = typeof rawSlug === "string" ? rawSlug.trim().toLowerCase() : "";
  const candidate = trimmed || slugifyProjectTitle(fallbackTitle);
  if (candidate.length > 80) {
    throw new Error("Project slug must be 80 characters or fewer.");
  }
  if (!SLUG_REGEX.test(candidate)) {
    throw new Error(
      "Project slug may only contain lowercase letters, numbers, and hyphens."
    );
  }
  return candidate;
}

export function validateTechnologies(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    throw new Error("Technology stack must be a list of tags.");
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    const tag = typeof item === "string" ? item.trim() : "";
    if (!tag) continue;
    if (tag.length > 40) {
      throw new Error(`Technology tag "${tag.slice(0, 20)}..." must be 40 characters or fewer.`);
    }
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(tag);
    }
    if (cleaned.length > 20) {
      throw new Error("Technology stack can include at most 20 items.");
    }
  }
  return cleaned;
}

export function validateDisplayOrder(raw: unknown): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 9999) {
    throw new Error("Display order must be a whole number between 1 and 9999.");
  }
  return num;
}

export function validateAccentTone(raw: unknown): ProjectAccentTone {
  if (raw === "vermilion" || raw === "leaf" || raw === "none") {
    return raw;
  }
  throw new Error("Invalid accent tone.");
}

export function validatePlaceholderTheme(raw: unknown): ProjectPlaceholderTheme {
  if (raw === "dark" || raw === "paper") {
    return raw;
  }
  throw new Error("Invalid placeholder theme.");
}

export function validateProjectDraftInput(
  input: ProjectDraftPayload
): ProjectDraftPayload {
  const title = validateRequiredText(input.title, "Project title", 120);
  const slug = validateProjectSlug(input.slug, title);
  const category = validateRequiredText(input.category, "Category", 40).toUpperCase();
  const shortDescription = validateRequiredText(
    input.shortDescription,
    "Short description",
    240
  );
  const fullDescription = validateOptionalText(
    input.fullDescription,
    "Detailed description",
    4000
  );
  const technologies = validateTechnologies(input.technologies);
  const thumbnailMediaId = validateOptionalUuid(
    input.thumbnailMediaId,
    "cover image"
  );
  const thumbnailAlt = validateOptionalText(
    input.thumbnailAlt,
    "Cover image alt text",
    200
  );
  const projectYear = validateOptionalText(
    input.projectYear,
    "Project year",
    20
  );
  const sourceCodeUrl = validateOptionalExternalUrl(
    input.sourceCodeUrl,
    "GitHub / Repository URL"
  );
  const externalUrl = validateOptionalExternalUrl(
    input.externalUrl,
    "Live Demo URL"
  );
  const displayOrder = validateDisplayOrder(input.displayOrder);
  const isFeatured = Boolean(input.isFeatured);
  const accentTone = validateAccentTone(input.accentTone);
  const placeholderTheme = validatePlaceholderTheme(input.placeholderTheme);

  return {
    title,
    slug,
    category,
    shortDescription,
    fullDescription,
    technologies,
    thumbnailMediaId,
    thumbnailAlt,
    projectYear,
    sourceCodeUrl,
    externalUrl,
    displayOrder,
    isFeatured,
    accentTone,
    placeholderTheme,
  };
}
