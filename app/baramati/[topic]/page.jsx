import { notFound } from "next/navigation";
import SeoLandingPage from "../../components/SeoLandingPage";
import { getLandingPageMetadata, landingPages } from "../../lib/seoLandingPages";
import { buildPageMetadata } from "../../lib/seo";

export const dynamic = "force-dynamic";
const topics = { rentals: landingPages.baramatiRentals, electronics: landingPages.baramatiElectronics, education: landingPages.baramatiEducation };

function getTopic(topic) {
  return Object.prototype.hasOwnProperty.call(topics, topic) ? topics[topic] : null;
}

export async function generateMetadata({ params }) {
  const { topic } = await params;
  const config = getTopic(topic);
  return config ? getLandingPageMetadata(config) : buildPageMetadata({ title: "Page not found | My Classifieds", path: "/baramati", noIndex: true });
}

export default async function BaramatiTopicPage({ params }) {
  const { topic } = await params;
  const config = getTopic(topic);
  if (!config) notFound();
  return <SeoLandingPage config={config} />;
}
