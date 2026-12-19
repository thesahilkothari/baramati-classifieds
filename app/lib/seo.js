export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "https://myclassifieds.in";
  return configuredUrl.replace(/\/+$/, "");
}

export function absoluteUrl(path = "/") {
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export const MIN_CITY_LISTINGS_FOR_INDEX = 3;

export const defaultSeo = {
  siteName: "My Classifieds",
  title: "Baramati Classified Ads | My Classifieds",
  description: "Find local jobs, rooms for rent, property, vehicles, goods and services in Baramati and Maharashtra. Browse classifieds or post your own free ad."
};

export function cleanSeoText(value, maxLength = 160) {
  const text = String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  const trimmed = text.slice(0, maxLength - 1);
  const boundary = trimmed.lastIndexOf(" ");
  const cut = boundary > maxLength * 0.75 ? trimmed.slice(0, boundary) : trimmed;
  // Avoid leaving a dangling UTF-16 surrogate at a character boundary.
  return cut.replace(/[\uD800-\uDBFF]$/, "") + "…";
}

export function resolveShareImage(image) {
  if (typeof image === "string" && image.startsWith("/") && !image.startsWith("//")) {
    return absoluteUrl(image);
  }
  try {
    const url = new URL(image);
    if (url.protocol === "https:" && url.hostname === "res.cloudinary.com") return url.href;
  } catch {
    // Fall back to the website's branded image.
  }
  return absoluteUrl("/opengraph-image");
}

export function buildPageMetadata({
  title = defaultSeo.title,
  description = defaultSeo.description,
  path = "/",
  image = "/opengraph-image",
  noIndex = false,
  follow = !noIndex
} = {}) {
  const url = absoluteUrl(path);
  const shareImage = resolveShareImage(image);
  const isBrandedImage = shareImage === absoluteUrl("/opengraph-image");
  return {
    metadataBase: new URL(getSiteUrl()),
    title,
    description,
    applicationName: defaultSeo.siteName,
    icons: {
      icon: [{ url: "/icon", type: "image/png", sizes: "512x512" }, { url: "/brand/my-classifieds-icon.svg", type: "image/svg+xml" }],
      apple: [{ url: "/apple-icon", type: "image/png", sizes: "512x512" }]
    },
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: defaultSeo.siteName,
      locale: "en_IN",
      title,
      description,
      url,
      images: [{ url: shareImage, ...(isBrandedImage ? { width: 1200, height: 630 } : {}), alt: isBrandedImage ? "My Classifieds - Online Classifieds Platform" : title }]
    },
    twitter: { card: "summary_large_image", title, description, images: [shareImage] },
    robots: { index: !noIndex, follow }
  };
}
