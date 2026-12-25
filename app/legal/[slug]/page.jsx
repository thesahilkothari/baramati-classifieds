import Link from "next/link";
import { notFound } from "next/navigation";
import MarkdownContent from "../../components/MarkdownContent";
import {
  getLegalPage,
  getLegalTitle,
  LEGAL_PAGES,
  normalizeLegalLanguage,
  POLICY_EFFECTIVE_DATE,
  POLICY_VERSION,
  readLegalMarkdown
} from "../../lib/legalContent";
import { buildPageMetadata } from "../../lib/seo";

export const dynamic = "force-dynamic";

function legalDocumentHref(slug, lang, archived = false) {
  const query = new URLSearchParams();
  if (lang === "mr") query.set("lang", "mr");
  if (archived) query.set("version", "1.0");
  const suffix = query.toString();
  return `/legal/${slug}${suffix ? `?${suffix}` : ""}`;
}

export function generateStaticParams() {
  return LEGAL_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const page = getLegalPage(resolvedParams.slug);

  if (!page) {
    return buildPageMetadata({
      title: "Legal Page Not Found | My Classifieds",
      path: `/legal/${resolvedParams.slug}`,
      noIndex: true
    });
  }

  const lang = normalizeLegalLanguage(resolvedSearchParams?.lang);
  const title = getLegalTitle(page, lang);

  const archived = resolvedSearchParams?.version === "1.0";
  return buildPageMetadata({
    title: `${title}${archived ? " (Archived)" : ""} | My Classifieds`,
    description: archived ? `${title} for My Classifieds, archived version 1.0.` : `${title} for My Classifieds. Version ${POLICY_VERSION}, effective ${POLICY_EFFECTIVE_DATE}.`,
    path: `/legal/${page.slug}`,
    noIndex: archived,
    follow: true
  });
}

export default async function LegalDocumentPage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const page = getLegalPage(resolvedParams.slug);

  if (!page) {
    notFound();
  }

  const lang = normalizeLegalLanguage(resolvedSearchParams?.lang);
  const title = getLegalTitle(page, lang);
  const version = resolvedSearchParams?.version === "1.0" ? "1.0" : POLICY_VERSION;
  const content = await readLegalMarkdown({ slug: page.slug, lang, version });

  if (!content) {
    notFound();
  }

  const otherLang = lang === "mr" ? "en" : "mr";

  return (
    <main className="bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-5xl">
        <div className="rounded-3xl border-2 border-slate-900 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5">
            <div>
              <Link href="/legal" className="text-sm font-bold text-blue-700">
                ← Legal Hub
              </Link>
              <p className="mt-4 text-xs font-black uppercase tracking-wide text-red-600">
                Version {version} | Effective {version === "1.0" ? "23 July 2026 (archived)" : POLICY_EFFECTIVE_DATE}
              </p>
              <h1 className="mt-2 text-3xl font-black uppercase text-slate-950 md:text-4xl">
                {title}
              </h1>
            </div>

            <Link
              href={legalDocumentHref(page.slug, otherLang, version === "1.0")}
              className="rounded-xl border px-4 py-3 text-sm font-black uppercase text-slate-700 hover:bg-slate-50"
            >
              {lang === "mr" ? "Read in English" : "मराठीत वाचा"}
            </Link>
          </div>

          <Link className="mt-4 inline-block text-sm underline" href={legalDocumentHref(page.slug, lang, version !== "1.0")}>{version === "1.0" ? "View current policy / सध्याचे धोरण" : "Previous policy 1.0 / पूर्वीचे धोरण"}</Link>
          <article className="mt-8" lang={lang}>
            <MarkdownContent content={content} />
          </article>
        </div>
      </section>
    </main>
  );
}
