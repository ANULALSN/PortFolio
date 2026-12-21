import { PortfolioPageView } from "@/components/portfolio/PortfolioPageView";
import { getPublishedPortfolioData } from "@/lib/portfolio/public";

export default async function HomePage() {
  const data = await getPublishedPortfolioData();
  return <PortfolioPageView data={data} />;
}
