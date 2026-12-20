export interface NavLinkItem {
  label: string;
  href: string;
  sectionId: string;
}

export interface SiteNavData {
  links: NavLinkItem[];
  availabilityLabel: string;
  isAvailable: boolean;
}

export interface HeroContentData {
  chapterLabel: string;
  headingLine1Prefix: string;
  headingItalic: string;
  headingLine2: string;
  body: string;
  primaryCta: {
    label: string;
    href: string;
  };
  secondaryCta: {
    label: string;
    href: string;
  };
}

export interface AboutStatItem {
  value?: string;
  icon?: "map-pin";
  label: string;
}

export interface AboutContentData {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  marginNote: string;
  body: string;
  stats: AboutStatItem[];
  resumeButtonLabel: string;
  /** Placeholder until Supabase Storage integration in Phase 4 */
  resumeUrl: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl: string | null;
  thumbnailAlt: string;
  galleryImages: string[];
  category: string;
  technologies: string[];
  projectYear: string;
  externalUrl: string | null;
  sourceCodeUrl: string | null;
  isFeatured: boolean;
  displayOrder: number;
  status: "draft" | "published";
  /** Optional localized decorative accent behind the card */
  accentTone?: "vermilion" | "leaf" | "none";
  /** Visual tone for placeholder preview when thumbnailUrl is not yet uploaded */
  placeholderTheme?: "dark" | "paper";
}

export interface WorkContentData {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  marginNote: string;
  projects: ProjectItem[];
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string | null;
  issuingOrganization: string;
  achievementDate: string | null;
  category: string;
  certificateUrl: string | null;
  verificationUrl: string | null;
  isFeatured: boolean;
  displayOrder: number;
  status: "draft" | "published";
  /** Optional localized decorative accent behind the card */
  accentTone?: "scribble" | "coral" | "none";
}

export interface AchievementsContentData {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  marginNote: string;
  featuredEyebrow: string;
  achievements: AchievementItem[];
}

export type ToolkitIconKey = "development" | "data" | "ai" | "creative";

export interface TechnologyItemData {
  id: string;
  name: string;
  category: ToolkitIconKey;
  iconUrl: string;
  shortUsageDescription: string | null;
  externalUrl: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface ToolkitCategoryData {
  id: string;
  indexLabel: string;
  title: string;
  iconKey: ToolkitIconKey;
  displayOrder: number;
  accentPlacement: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export interface CurrentExplorationData {
  eyebrow: string;
  title: string;
  description: string;
  illustrationUrl: string;
  illustrationAlt: string;
}

export interface ToolkitContentData {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  marginNote: string;
  categories: ToolkitCategoryData[];
  technologies: TechnologyItemData[];
  exploration: CurrentExplorationData;
}

export interface ContactContentData {
  chapterLabel: string;
  headingPrefix: string;
  headingItalic: string;
  headingSuffix: string;
  supportingText: string;
  marginNote: string;
  availabilityNote: string;
  /** Editable CMS placeholders (hidden from public UI when null) */
  email: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  instagramUrl: string | null;
  resumeUrl: string | null;
}

export interface FooterContentData {
  creditText: string;
  tagline: string;
  backToTopLabel: string;
}
