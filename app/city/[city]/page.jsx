import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "../../lib/prisma";
import AdCard from "../../components/AdCard";
import JsonLd from "../../components/JsonLd";
import { buildPageMetadata, MIN_CITY_LISTINGS_FOR_INDEX } from "../../lib/seo";
import { publicAdWhere } from "../../lib/publicAd";
import { isAllowedTier2LocationSlug } from "../../lib/locations";
import { sortAdsForHomepage } from "../../lib/redesign/adViewModel";
import { buildBreadcrumbSchema, buildCollectionPageSchema, buildItemListSchema } from "../../lib/jsonLd";

// Only communities with meaningful current inventory should enter the search index.
export const dynamic = "force-dynamic";

async function findCity(slug) {
  if (!isAllowedTier2LocationSlug(slug)) return null;
  return prisma.city.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });
}

export async function generateMetadata({ params }) {
  const { city: slug } = await params;
  const city = await findCity(slug);
  if (!city) return buildPageMetadata({ title: "City not found | My Classifieds", path: "/ads", noIndex: true });
  const count = await prisma.ad.count({ where: { AND: [publicAdWhere(), { cityId: city.id }] } });
  return buildPageMetadata({
    title: `Classified Ads in ${city.name} | My Classifieds`,
    description: `Browse current local advertisements in ${city.name}, Maharashtra. Find listings by category and post your own classified ad.`,
    path: `/city/${city.slug}`,
    // The homepage is the primary Baramati search landing page.
    noIndex: city.slug === "baramati" || count < MIN_CITY_LISTINGS_FOR_INDEX,
    follow: true
  });
}

export default async function CityPage({ params }) {
  const { city: slug } = await params;
  const city = await findCity(slug);
  if (!city) notFound();
  const now = new Date();
  const ads = sortAdsForHomepage(await prisma.ad.findMany({
    where: { AND: [publicAdWhere(now), { cityId: city.id }] },
    include: { images: { orderBy: { id: "asc" }, take: 1 }, category: true, city: true },
    orderBy: { createdAt: "desc" },
    take: 100
  }), now);
  const categories = [...new Map(ads.filter((ad) => ad.category?.slug).map((ad) => [ad.category.slug, ad.category])).values()];
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: "Home", path: "/" }, { name: "Browse Ads", path: "/ads" }, { name: city.name, path: `/city/${city.slug}` }]),
        buildCollectionPageSchema({ title: `Classified Ads in ${city.name}`, description: `Current local advertisements in ${city.name}, Maharashtra`, path: `/city/${city.slug}` }),
        buildItemListSchema(ads)
      ]} />
      <h1 className="text-3xl font-extrabold text-[#0F3D5E]">Classified Ads in {city.name}</h1>
      <p className="mt-2 max-w-3xl text-slate-600">Browse current advertisements in {city.name}, Maharashtra. Listings are published after moderation; verify advertiser and transaction details independently.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={`/ads?city=${city.slug}`} className="rounded-xl bg-[#0F3D5E] px-4 py-3 text-sm font-bold text-white">Filter all ads</Link>
        <Link href="/post-ad" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold">Post your ad</Link>
        {categories.map((category) => <Link key={category.slug} href={`/ads?category=${category.slug}&city=${city.slug}`} className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold">{category.nameEn}</Link>)}
      </div>
      {ads.length > 0 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ads.map((ad) => <AdCard key={ad.id} ad={ad} />)}
        </div>
      ) : (
        <section className="mt-6 rounded-2xl border bg-white p-6">
          <h2 className="text-xl font-bold">No active ads in {city.name} right now</h2>
          <p className="mt-2 text-sm text-slate-600">You can <Link href="/ads" className="font-bold underline">browse other locations</Link> or <Link href="/post-ad" className="font-bold underline">post a classified ad</Link>.</p>
        </section>
      )}
    </main>
  );
}
