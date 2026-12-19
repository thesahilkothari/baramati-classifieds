import Link from "next/link";
import { notFound } from "next/navigation";
import AdCard from "../../components/AdCard";
import { prisma } from "../../lib/prisma";
import { publicAdWhere } from "../../lib/publicAd";
import { getCategorySeo } from "../../lib/seoCategoryContent";
import JsonLd from "../../components/JsonLd";
import { buildBreadcrumbSchema, buildCollectionPageSchema, buildItemListSchema } from "../../lib/jsonLd";
import { buildPageMetadata } from "../../lib/seo";

export const dynamic = "force-dynamic";

function formatSlug(slug) {
  return slug
    .split("-")
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(" ");
}

function buildCategoryConditions({ categoryId, now }) {
  return [
    publicAdWhere(now),
    { categoryId }
  ];
}

function getAdInclude() {
  return {
    category: true,
    city: true,
    images: { orderBy: { id: "asc" }, take: 1 },
    user: {
      select: { isVerified: true }
    }
  };
}

function CategoryAdSection({ title, label, borderClass, ads }) {
  if (!ads.length) return null;

  return (
    <section className={`rounded-2xl border-2 bg-white p-3 shadow-sm ${borderClass}`}>
      <div className="mb-3 flex items-center justify-between gap-3 border-b-2 border-slate-900 pb-2">
        <div>
          {label && <p className="text-xs font-black uppercase text-red-600">{label}</p>}
          <h2 className="text-xl font-black uppercase text-slate-950">{title}</h2>
        </div>
        <span className="rounded bg-slate-950 px-3 py-1 text-xs font-black uppercase text-white">
          {ads.length} Ads
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ads.map((ad, index) => (
          <AdCard key={ad.id} ad={ad} index={index} />
        ))}
      </div>
    </section>
  );
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  const category = await prisma.category.findUnique({ where: { slug }, select: { id: true, nameEn: true } });
  if (!category) return buildPageMetadata({ title: "Category not found | My Classifieds", path: `/category/${slug}`, noIndex: true });
  const seo = getCategorySeo(slug, category.nameEn);
  const activeCount = await prisma.ad.count({ where: { AND: buildCategoryConditions({ categoryId: category.id, now: new Date() }) } });
  return buildPageMetadata({
    title: `${seo.title} | My Classifieds`,
    description: seo.description,
    path: `/category/${slug}`,
    noIndex: activeCount === 0,
    follow: true
  });
}

export default async function CategoryPage({ params }) {
  const now = new Date();
  const resolvedParams = await params;
  const slug = resolvedParams.slug;

  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) notFound();
  let regularFeaturedAds = [];
  let businessAnnualAds = [];
  let premiumAds = [];
  let paidAds = [];
  let freeAds = [];

  {
    const categoryConditions = buildCategoryConditions({ categoryId: category.id, now });
    const include = getAdInclude();
    const activeFeaturedFilter = { OR: [{ featuredUntil: null }, { featuredUntil: { gt: now } }] };

    [regularFeaturedAds, businessAnnualAds, premiumAds, paidAds, freeAds] = await Promise.all([
      prisma.ad.findMany({
        where: {
          AND: [...categoryConditions, { isFeatured: true }, { adType: { not: "FEATURED" } }, activeFeaturedFilter]
        },
        include,
        orderBy: { createdAt: "desc" },
        take: 100
      }),
      prisma.ad.findMany({
        where: {
          AND: [...categoryConditions, { adType: "FEATURED" }, { isFeatured: true }, activeFeaturedFilter]
        },
        include,
        orderBy: { createdAt: "desc" },
        take: 100
      }),
      prisma.ad.findMany({
        where: {
          AND: [
            ...categoryConditions,
            { adType: "PREMIUM" },
            { OR: [{ isFeatured: false }, { featuredUntil: null }, { featuredUntil: { lte: now } }] }
          ]
        },
        include,
        orderBy: { createdAt: "desc" },
        take: 100
      }),
      prisma.ad.findMany({
        where: {
          AND: [
            ...categoryConditions,
            { adType: "PAID" },
            { OR: [{ isFeatured: false }, { featuredUntil: null }, { featuredUntil: { lte: now } }] }
          ]
        },
        include,
        orderBy: { createdAt: "desc" },
        take: 100
      }),
      prisma.ad.findMany({
        where: { AND: [...categoryConditions, { adType: "FREE" }] },
        include,
        orderBy: { createdAt: "desc" },
        take: 200
      })
    ]);
  }

  const categoryName = category?.nameEn || formatSlug(slug);
  const categoryNameMr = category?.nameMr || "";
  const seen = new Set();
  const unique = (ads) => ads.filter((ad) => {
    if (seen.has(ad.id)) return false;
    seen.add(ad.id);
    return true;
  });
  regularFeaturedAds = unique(regularFeaturedAds);
  businessAnnualAds = unique(businessAnnualAds);
  premiumAds = unique(premiumAds);
  paidAds = unique(paidAds);
  freeAds = unique(freeAds);
  const visibleAds = [...regularFeaturedAds, ...businessAnnualAds, ...premiumAds, ...paidAds, ...freeAds];
  const totalAds = visibleAds.length;
  const seo = getCategorySeo(slug, categoryName);

  return (
    <main className="bg-slate-100">
      <JsonLd data={[
        buildBreadcrumbSchema([{ name: "Home", path: "/" }, { name: "Browse Ads", path: "/ads" }, { name: categoryName, path: `/category/${slug}` }]),
        buildCollectionPageSchema({ title: seo.title, description: seo.description, path: `/category/${slug}` }),
        buildItemListSchema(visibleAds)
      ]} />
      <section className="bg-slate-950 px-4 py-10 text-white">
        <div className="mx-auto max-w-7xl">
          <Link href="/ads" className="text-sm font-semibold text-blue-300">← Back to Classified Board</Link>
          <h1 className="mt-4 text-3xl font-black md:text-4xl">{seo.title}</h1>
          {categoryNameMr && <p className="mt-2 text-xl font-semibold text-blue-200">{categoryNameMr}</p>}
          <p className="mt-3 max-w-2xl text-slate-300">{seo.description}</p>
          {seo.introMr && <p lang="mr" className="mt-3 max-w-2xl text-sm leading-6 text-slate-200">{seo.introMr}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-3 py-5 md:px-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-black uppercase text-slate-700">{totalAds} Active Classifieds</p>
          <Link href="/post-ad" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-black uppercase text-white shadow hover:bg-red-700">
            Place Ad in this Category
          </Link>
        </div>

        {totalAds === 0 ? (
          <div className="rounded-2xl border-2 border-dashed bg-white p-10 text-center">
            <h2 className="text-2xl font-black text-slate-900">No active classifieds found</h2>
            <p className="mt-3 text-slate-600">There are no active non-expired ads in this category for the approved launch locations yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <CategoryAdSection title="Featured Classifieds" label="Regular Featured" borderClass="border-orange-500" ads={regularFeaturedAds} />
            <CategoryAdSection title="Business Annual Classifieds" label="Featured by default" borderClass="border-purple-500" ads={businessAnnualAds} />
            <CategoryAdSection title="Premium Classifieds" label="Top Priority" borderClass="border-red-600" ads={premiumAds} />
            <CategoryAdSection title="Paid Classifieds" label="Promoted" borderClass="border-blue-700" ads={paidAds} />
            <CategoryAdSection title="Free Classifieds" borderClass="border-slate-900" ads={freeAds} />
          </div>
        )}
        <section className="mt-6 rounded-2xl border bg-white p-5">
          <h2 className="text-xl font-bold text-slate-900">What to check before responding</h2>
          <p className="mt-2 text-sm leading-7 text-slate-700">{seo.tips}</p>
          {seo.localPath && <Link href={seo.localPath} className="mt-4 inline-block font-bold text-[#0F3D5E] underline">{seo.localLabel}</Link>}
          <p className="mt-4 text-sm text-slate-600">Need a different location? <Link href={`/ads?category=${slug}`} className="font-bold underline">Filter by city</Link> or <Link href="/post-ad" className="font-bold underline">post your ad</Link>.</p>
        </section>
      </section>
    </main>
  );
}
