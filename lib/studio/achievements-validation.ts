import {
  validateOptionalExternalUrl,
  validateOptionalText,
  validateOptionalUuid,
  validateRequiredText,
} from "./pages-validation";
import { validateDisplayOrder } from "./projects-validation";

export type AchievementAccentTone = "scribble" | "coral" | "none";

export interface AchievementDraftPayload {
  title: string;
  issuingOrganization: string;
  category: string;
  achievementDate: string;
  description: string;
  certificateMediaId: string | null;
  verificationUrl: string;
  displayOrder: number;
  isFeatured: boolean;
  accentTone: AchievementAccentTone;
}

export interface AchievementEditorItem {
  id: string;
  isPublished: boolean;
  hasDraft: boolean;
  updatedAt: string | null;
  data: AchievementDraftPayload;
}

export function validateAchievementAccentTone(
  raw: unknown
): AchievementAccentTone {
  if (raw === "scribble" || raw === "coral" || raw === "none") {
    return raw;
  }
  throw new Error("Invalid accent tone.");
}

export function validateAchievementDraftInput(
  input: AchievementDraftPayload
): AchievementDraftPayload {
  const title = validateRequiredText(input.title, "Achievement title", 120);
  const issuingOrganization = validateRequiredText(
    input.issuingOrganization,
    "Issuing organization",
    120
  );
  const category = validateRequiredText(input.category, "Category", 60);
  const achievementDate = validateOptionalText(
    input.achievementDate,
    "Date or year",
    40
  );
  const description = validateOptionalText(
    input.description,
    "Description",
    1500
  );
  const certificateMediaId = validateOptionalUuid(
    input.certificateMediaId,
    "certificate PDF"
  );
  const verificationUrl = validateOptionalExternalUrl(
    input.verificationUrl,
    "Credential / Verification URL"
  );
  const displayOrder = validateDisplayOrder(input.displayOrder);
  const isFeatured = Boolean(input.isFeatured);
  const accentTone = validateAchievementAccentTone(input.accentTone);

  return {
    title,
    issuingOrganization,
    category,
    achievementDate,
    description,
    certificateMediaId,
    verificationUrl,
    displayOrder,
    isFeatured,
    accentTone,
  };
}
