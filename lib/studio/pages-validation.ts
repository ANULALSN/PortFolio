export interface HeroDraftPayload {
  chapterLabel: string;
  headingLine1Prefix: string;
  headingItalic: string;
  headingLine2: string;
  body: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
}

export interface AboutStatDraft {
  value: string;
  icon: "" | "map-pin";
  label: string;
}

export interface AboutDraftPayload {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  marginNote: string;
  body: string;
  stats: AboutStatDraft[];
  resumeButtonLabel: string;
  resumeMediaId: string | null;
  resumeUrl: string;
}

export interface ContactDraftPayload {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  supportingText: string;
  marginNote: string;
  availabilityNote: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  instagramUrl: string;
}

export interface FooterDraftPayload {
  creditText: string;
  tagline: string;
  backToTopLabel: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validateRequiredText(
  value: unknown,
  label: string,
  maxLength = 500
): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) {
    throw new Error(`${label} is required.`);
  }
  if (text.length > maxLength) {
    throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

export function validateOptionalText(
  value: unknown,
  label: string,
  maxLength = 500
): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > maxLength) {
    throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

export function validateEmailOptional(value: unknown): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  if (!EMAIL_REGEX.test(text) || text.length > 254) {
    throw new Error("Please enter a valid email address.");
  }
  return text;
}

export function validateCtaHref(value: unknown, label: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) {
    throw new Error(`${label} URL is required.`);
  }
  if (text.startsWith("#") && text.length > 1 && !/\s/.test(text)) {
    return text;
  }
  if (text.startsWith("/") && !text.startsWith("//") && !text.includes("\\")) {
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
    `${label} must be a #section anchor, /relative path, or http(s) URL.`
  );
}

export function validateOptionalExternalUrl(
  value: unknown,
  label: string
): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return "";
  try {
    const parsed = new URL(text);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // fall through
  }
  throw new Error(`${label} must be a valid https:// or http:// URL.`);
}

export function validateOptionalUuid(
  value: unknown,
  label: string
): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !UUID_REGEX.test(value.trim())) {
    throw new Error(`Invalid ${label} reference.`);
  }
  return value.trim();
}
