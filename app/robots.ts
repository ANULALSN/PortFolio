import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/preview/", "/api/", "/design-system/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
