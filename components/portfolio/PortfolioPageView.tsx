import { FloatingNav } from "@/components/layout/FloatingNav";
import { Footer } from "@/components/layout/Footer";
import { PaperTextureLayer } from "@/components/primitives";
import { AboutSection } from "@/components/sections/AboutSection";
import { AchievementsSection } from "@/components/sections/AchievementsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { ToolkitSection } from "@/components/sections/ToolkitSection";
import { WorkSection } from "@/components/sections/WorkSection";
import type {
  AboutContentData,
  AchievementsContentData,
  ContactContentData,
  FooterContentData,
  HeroContentData,
  SiteNavData,
  ToolkitContentData,
  WorkContentData,
} from "@/types/portfolio";

export interface PortfolioViewData {
  nav: SiteNavData;
  hero: HeroContentData;
  about: AboutContentData;
  work: WorkContentData;
  achievements: AchievementsContentData;
  toolkit: ToolkitContentData;
  contact: ContactContentData;
  footer: FooterContentData;
}

interface PortfolioPageViewProps {
  data: PortfolioViewData;
  includeDrafts?: boolean;
}

/**
 * Shared public & preview portfolio composition.
 * Reuses all approved Paper & Glass section components without duplication.
 */
export function PortfolioPageView({
  data,
  includeDrafts = false,
}: PortfolioPageViewProps) {
  return (
    <main className="relative min-h-screen w-full overflow-x-clip">
      <PaperTextureLayer />
      <FloatingNav data={data.nav} />
      <HeroSection data={data.hero} />
      <AboutSection data={data.about} />
      <WorkSection data={data.work} includeDrafts={includeDrafts} />
      <AchievementsSection
        data={data.achievements}
        includeDrafts={includeDrafts}
      />
      <ToolkitSection data={data.toolkit} />
      <ContactSection data={data.contact} />
      <Footer data={data.footer} />
    </main>
  );
}
