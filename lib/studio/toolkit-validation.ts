import {
  validateOptionalExternalUrl,
  validateOptionalText,
  validateOptionalUuid,
  validateRequiredText,
} from "./pages-validation";
import {
  slugifyProjectTitle,
  validateDisplayOrder,
} from "./projects-validation";

export type ToolkitIconKey = "development" | "data" | "ai" | "creative";
export type ToolkitAccentPlacement =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export const ALLOWED_TOOLKIT_ICONS = [
  { label: "React", url: "/assets/icons/react.svg" },
  { label: "Next.js", url: "/assets/icons/nextjs.svg" },
  { label: "Node.js", url: "/assets/icons/nodejs.svg" },
  { label: "Express", url: "/assets/icons/express.svg" },
  { label: "PostgreSQL", url: "/assets/icons/postgresql.svg" },
  { label: "MongoDB", url: "/assets/icons/mongodb.svg" },
  { label: "Java", url: "/assets/icons/java.svg" },
  { label: "FastAPI", url: "/assets/icons/fastapi.svg" },
  { label: "Python", url: "/assets/icons/python.svg" },
  { label: "Claude Code", url: "/assets/icons/claude.svg" },
  { label: "Ollama", url: "/assets/icons/ollama.svg" },
  { label: "Qdrant", url: "/assets/icons/qdrant.svg" },
  { label: "Figma", url: "/assets/icons/figma.svg" },
  { label: "Premiere Pro", url: "/assets/icons/premierepro.svg" },
  { label: "After Effects", url: "/assets/icons/aftereffects.svg" },
  { label: "CapCut", url: "/assets/icons/capcut.svg" },
] as const;

const ALLOWED_ICON_URLS = new Set<string>(
  ALLOWED_TOOLKIT_ICONS.map((item) => item.url)
);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ToolkitCategoryDraftPayload {
  title: string;
  slug: string;
  indexLabel: string;
  iconKey: ToolkitIconKey;
  accentPlacement: ToolkitAccentPlacement;
  displayOrder: number;
  isVisible: boolean;
}

export interface ToolkitCategoryEditorItem {
  id: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string | null;
  data: ToolkitCategoryDraftPayload;
}

export interface ToolkitItemDraftPayload {
  categoryId: string;
  name: string;
  iconUrl: string;
  shortUsageDescription: string;
  externalUrl: string;
  displayOrder: number;
  isVisible: boolean;
}

export interface ToolkitItemEditorItem {
  id: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string | null;
  data: ToolkitItemDraftPayload;
}

export interface ExplorationDraftPayload {
  eyebrow: string;
  title: string;
  description: string;
  illustrationMediaId: string | null;
  illustrationUrl: string;
  illustrationAlt: string;
  isActive: boolean;
  displayOrder: number;
}

export interface ExplorationEditorItem {
  id: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string | null;
  data: ExplorationDraftPayload;
}

export function slugifyCategoryTitle(title: string): string {
  return slugifyProjectTitle(title);
}

export function validateCategorySlug(
  rawSlug: unknown,
  fallbackTitle: string
): string {
  const trimmed =
    typeof rawSlug === "string" ? rawSlug.trim().toLowerCase() : "";
  const candidate = trimmed || slugifyCategoryTitle(fallbackTitle);
  if (candidate.length > 60) {
    throw new Error("Category slug must be 60 characters or fewer.");
  }
  if (!SLUG_REGEX.test(candidate)) {
    throw new Error(
      "Category slug may only contain lowercase letters, numbers, and hyphens."
    );
  }
  return candidate;
}

export function validateIconKey(raw: unknown): ToolkitIconKey {
  if (
    raw === "development" ||
    raw === "data" ||
    raw === "ai" ||
    raw === "creative"
  ) {
    return raw;
  }
  throw new Error("Invalid category icon key.");
}

export function validateAccentPlacement(raw: unknown): ToolkitAccentPlacement {
  if (
    raw === "top-left" ||
    raw === "top-right" ||
    raw === "bottom-left" ||
    raw === "bottom-right"
  ) {
    return raw;
  }
  throw new Error("Invalid accent placement.");
}

export function validateControlledIconUrl(raw: unknown): string {
  const url = typeof raw === "string" ? raw.trim() : "";
  if (!ALLOWED_ICON_URLS.has(url)) {
    throw new Error("Please select a supported technology icon from the list.");
  }
  return url;
}

export function validateIllustrationUrl(raw: unknown): string {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (!text) {
    return "/assets/study-assistant-sketch.png";
  }
  if (text.startsWith("/assets/") && !text.includes("..") && !text.includes("\\")) {
    return text;
  }
  try {
    const parsed = new URL(text);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // fall through
  }
  throw new Error(
    "Illustration URL must be a /assets/ path or valid http(s) URL."
  );
}

export function validateCategoryDraftInput(
  input: ToolkitCategoryDraftPayload
): ToolkitCategoryDraftPayload {
  const title = validateRequiredText(input.title, "Category title", 80);
  const slug = validateCategorySlug(input.slug, title);
  const indexLabel = validateRequiredText(input.indexLabel, "Index label", 12);
  const iconKey = validateIconKey(input.iconKey);
  const accentPlacement = validateAccentPlacement(input.accentPlacement);
  const displayOrder = validateDisplayOrder(input.displayOrder);
  const isVisible = Boolean(input.isVisible);

  return {
    title,
    slug,
    indexLabel,
    iconKey,
    accentPlacement,
    displayOrder,
    isVisible,
  };
}

export function validateTechnologyDraftInput(
  input: ToolkitItemDraftPayload
): ToolkitItemDraftPayload {
  const categoryId = validateOptionalUuid(input.categoryId, "category");
  if (!categoryId) {
    throw new Error("Parent category is required.");
  }
  const name = validateRequiredText(input.name, "Technology name", 80);
  const iconUrl = validateControlledIconUrl(input.iconUrl);
  const shortUsageDescription = validateOptionalText(
    input.shortUsageDescription,
    "Usage description",
    200
  );
  const externalUrl = validateOptionalExternalUrl(
    input.externalUrl,
    "Documentation / External URL"
  );
  const displayOrder = validateDisplayOrder(input.displayOrder);
  const isVisible = Boolean(input.isVisible);

  return {
    categoryId,
    name,
    iconUrl,
    shortUsageDescription,
    externalUrl,
    displayOrder,
    isVisible,
  };
}

export function validateExplorationDraftInput(
  input: ExplorationDraftPayload
): ExplorationDraftPayload {
  const eyebrow = validateRequiredText(input.eyebrow, "Eyebrow", 40);
  const title = validateRequiredText(input.title, "Exploration title", 120);
  const description = validateRequiredText(
    input.description,
    "Description",
    600
  );
  const illustrationMediaId = validateOptionalUuid(
    input.illustrationMediaId,
    "illustration image"
  );
  const illustrationUrl = validateIllustrationUrl(input.illustrationUrl);
  const illustrationAlt = validateOptionalText(
    input.illustrationAlt,
    "Illustration alt text",
    200
  );
  const isActive = Boolean(input.isActive);
  const displayOrder = validateDisplayOrder(input.displayOrder);

  return {
    eyebrow,
    title,
    description,
    illustrationMediaId,
    illustrationUrl,
    illustrationAlt,
    isActive,
    displayOrder,
  };
}
