import { FloatingNav } from "@/components/layout/FloatingNav";
import { Footer } from "@/components/layout/Footer";
import { PaperTextureLayer } from "@/components/primitives";
import { AboutSection } from "@/components/sections/AboutSection";
import { AchievementsSection } from "@/components/sections/AchievementsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { ToolkitSection } from "@/components/sections/ToolkitSection";
import { WorkSection } from "@/components/sections/WorkSection";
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

export default function HomePage() {
  return (
    <main className="relative min-h-screen w-full overflow-x-clip">
      <PaperTextureLayer />
      <FloatingNav data={SITE_NAV_DATA} />
      <HeroSection data={HERO_DATA} />
      <AboutSection data={ABOUT_DATA} />
      <WorkSection data={WORK_DATA} />
      <AchievementsSection data={ACHIEVEMENTS_DATA} />
      <ToolkitSection data={TOOLKIT_DATA} />
      <ContactSection data={CONTACT_DATA} />
      <Footer data={FOOTER_DATA} />
    </main>
  );
}
