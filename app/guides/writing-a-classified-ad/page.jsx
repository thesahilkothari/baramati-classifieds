import Link from "next/link";
import JsonLd from "../../components/JsonLd";
import { buildPageMetadata } from "../../lib/seo";
import { buildBreadcrumbSchema } from "../../lib/jsonLd";
import { AD_PLANS } from "../../lib/adPlans";

const title = "How to Write a Classified Ad That Gets Local Responses";
const path = "/guides/writing-a-classified-ad";
export const metadata = buildPageMetadata({
  title: `${title} | My Classifieds`,
  description: "A practical English and Marathi guide to writing a local job, rental, property, used vehicle or service classified in Baramati. Learn what to include and what to avoid.",
  path
});

const examples = [
  ["Job vacancy", "Housekeeping staff required in Baramati", "State the actual workplace, hours, pay if known, eligible applicants and application method. Avoid misleading salary claims.", "/baramati/jobs", "Browse local jobs"],
  ["Rental", "Room on rent near TC College, Baramati", "Specify the type of accommodation, monthly rent, deposit, availability, facilities and applicable house rules.", "/baramati/rentals", "Browse rental ads"],
  ["Property", "2 BHK flat for sale in Baramati", "Describe accurate carpet area, location, price, possession status and applicable registration details; do not make unsupported approval or title claims.", "/baramati/property", "Browse property ads"],
  ["Vehicle", "Used scooter for sale in Baramati", "Mention make, model, year, kilometres travelled, condition, paperwork and asking price, if applicable.", "/baramati/used-vehicles", "Browse vehicle ads"],
  ["Local service", "Home appliance repair service in Baramati", "Describe what is offered, indicative charges if known, service area, hours and applicable qualifications.", "/baramati/local-services", "Browse local services"]
];

export default function ClassifiedWritingGuide() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <JsonLd data={buildBreadcrumbSchema([{ name: "Home", path: "/" }, { name: "Writing a classified ad", path }])} />
      <article className="rounded-3xl border border-slate-200 bg-white p-5 md:p-8">
        <p className="text-sm font-semibold text-[#0F766E]">My Classifieds help guide</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#0F3D5E] md:text-4xl">{title}</h1>
        <p className="mt-4 text-base leading-7 text-slate-700">A good classified helps readers quickly understand what you offer, where it is available, and how to contact you. Use specific and accurate details instead of repeated keywords or exaggerated claims. These examples are illustrative templates, not live ads.</p>
        <p lang="mr" className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">चांगल्या जाहिरातीसाठी वस्तू किंवा सेवेचे नाव, अचूक ठिकाण, किंमत किंवा वेतन आणि महत्त्वाच्या अटी स्पष्टपणे लिहा. चुकीची माहिती किंवा दिशाभूल करणारे दावे टाळा. खालील नमुने केवळ उदाहरणांसाठी आहेत.</p>
        <h2 className="mt-7 text-2xl font-bold text-[#0F3D5E]">Use a clear title and useful details</h2>
        <div className="mt-3 space-y-3">
          {examples.map(([label, example, detail, href, linkLabel]) => (
            <section key={label} className="rounded-xl border border-slate-200 p-4">
              <h3 className="font-bold text-slate-900">{label}</h3>
              <p className="mt-1 font-semibold text-[#0F3D5E]">{example}</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">{detail}</p>
              <Link href={href} className="mt-2 inline-block text-sm font-semibold underline">{linkLabel}</Link>
            </section>
          ))}
        </div>
        <h2 className="mt-7 text-2xl font-bold text-[#0F3D5E]">Before submitting</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-slate-700">
          <li>Choose the correct category and actual town. Write in the language your intended readers understand.</li>
          <li>Provide current details and only information you have permission to publish.</li>
          <li>Choose a suitable plan. Free ads are valid for {AD_PLANS.FREE_7_DAYS.durationDays} days under current plan terms; compare <Link href="/pricing" className="font-semibold underline">all pricing and validity</Link> before proceeding.</li>
          <li>Complete the required verification and submit for moderation. Do not submit duplicate ads to manipulate visibility.</li>
          <li>Review <Link className="font-semibold underline" href="/legal/listing-rules">listing rules</Link> and <Link className="font-semibold underline" href="/safety">safety precautions</Link>. Results and responses are not guaranteed.</li>
        </ol>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/post-ad" className="rounded-xl bg-[#C2410C] px-5 py-3 font-bold text-white">Post your ad</Link>
          <Link href="/ads" className="rounded-xl border border-slate-300 px-5 py-3 font-bold text-[#0F3D5E]">Browse current classifieds</Link>
        </div>
      </article>
    </main>
  );
}
