import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { FEATURE_PAGES } from "@/app/features/[slug]/data";
import { CITY_PAGES } from "@/app/isp-software/[city]/data";
import { listAllPublicIspSlugs } from "@/data/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    ...Object.keys(FEATURE_PAGES).map((slug) => ({
      url: `${SITE_URL}/features/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...Object.keys(CITY_PAGES).map((city) => ({
      url: `${SITE_URL}/isp-software/${city}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  let ispRoutes: MetadataRoute.Sitemap = [];
  try {
    const slugs = await listAllPublicIspSlugs();
    ispRoutes = slugs.map((slug) => ({
      url: `${SITE_URL}/isp/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.5,
    }));
  } catch {
    // DB unreachable at build time — ship the static routes rather than fail the build
  }

  return [...staticRoutes, ...ispRoutes];
}
