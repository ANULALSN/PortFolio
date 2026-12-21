import { PortfolioPageView } from "@/components/portfolio/PortfolioPageView";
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
    <PortfolioPageView
      data={{
        nav: SITE_NAV_DATA,
        hero: HERO_DATA,
        about: ABOUT_DATA,
        work: WORK_DATA,
        achievements: ACHIEVEMENTS_DATA,
        toolkit: TOOLKIT_DATA,
        contact: CONTACT_DATA,
        footer: FOOTER_DATA,
      }}
    />
  );
}
