import { prisma } from "./lib/prisma";
import { publicAdWhere } from "./lib/publicAd";
import { absoluteUrl, MIN_CITY_LISTINGS_FOR_INDEX } from "./lib/seo";
import { landingPageSitemapRoutes } from "./lib/seoLandingPages";
import { LEGAL_PAGES } from "./lib/legalContent";

export const dynamic = "force-dynamic";

function sitemapEntry(path, lastModified) {
  return { url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) };
}

export default async function sitemap() {
  const staticRoutes = [
    "/", "/ads", "/post-ad", "/pricing", "/support", "/about", "/contact", "/safety", "/guides/writing-a-classified-ad",
    ...landingPageSitemapRoutes,
    "/legal", "/legal/posting-terms", ...LEGAL_PAGES.map((page) => `/legal/${page.slug}`)
  ].map((path) => sitemapEntry(path));

  try {
    const where = publicAdWhere();
    const [categories, cityCounts, ads] = await Promise.all([
      prisma.category.findMany({ where: { ads: { some: where } }, select: { slug: true } }),
      prisma.ad.groupBy({ by: ["cityId"], where, _count: { _all: true } }),
      prisma.ad.findMany({ where, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5000 })
    ]);
    const qualifyingCityIds = cityCounts.filter((city) => city._count._all >= MIN_CITY_LISTINGS_FOR_INDEX).map((city) => city.cityId);
    const cities = qualifyingCityIds.length ? await prisma.city.findMany({
      where: { id: { in: qualifyingCityIds }, slug: { not: "baramati" } },
      select: { slug: true }
    }) : [];
    return [
      ...staticRoutes,
      ...categories.map((category) => sitemapEntry(`/category/${category.slug}`)),
      ...cities.map((city) => sitemapEntry(`/city/${city.slug}`)),
      ...ads.map((ad) => sitemapEntry(`/ads/${ad.slug}`, ad.updatedAt))
    ];
  } catch (error) {
    // Do not silently substitute an incomplete sitemap during a database outage.
    console.error("Sitemap generation failed:", error);
    throw error;
  }
}
