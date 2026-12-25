import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep all SEO directives in the initial HTML head, including for crawlers
  // that do not execute JavaScript or process streamed metadata.
  htmlLimitedBots: /.*/,
  async redirects() {
    return [
      { source: "/ads/post", destination: "/post-ad", permanent: true },
      { source: "/terms", destination: "/legal/terms", permanent: true },
      { source: "/privacy", destination: "/legal/privacy", permanent: true },
      { source: "/refund", destination: "/legal/refunds", permanent: true },
      { source: "/disclaimer", destination: "/legal/safety", permanent: true }
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com"
      }
    ]
  }
};

export default nextConfig;
