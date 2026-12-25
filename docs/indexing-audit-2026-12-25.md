# My Classifieds — Google Search Console indexing audit, 25 December 2026

## Input and limits
Export **All known pages**, last observation 21 December: 41 indexed, 22 not indexed (8 alternate canonical, 2 noindex, 2 redirect, 1 not found, 9 crawled currently not indexed). 34 indexed on 18 December. Category totals, not example URLs; individual URL-level classification requires detailed Search Console exports or authorized access. Google independently decides which pages to index.

## Live pre-release observations
All 31 URLs in the submitted live XML sitemap returned HTTP 200. No active ads on the homepage and no individual ads, categories or city pages in the sitemap at verification time; all eight topic landing pages reported no live matches. This is consistent with inventory expiry/availability, not a reason to artificially re-activate ads. Several nominally static pages (e.g. pricing) delivered canonical/title/robots tags after the closing HTML head, consistent with Next 15 streaming metadata. An empty category and filtered search were intentionally noindex. Unknown URL and unknown ad returned 404. Legacy legal routes resolved to their matching current documents; an obsolete posting route still served its earlier form. English legal hub links used unnecessary language query parameters.

## Changes
- Use documented Next.js 15.5 htmlLimitedBots: /.*/ to render metadata in initial head. Monitor TTFB; SEO correctness has priority but server latency must remain acceptable.
- Permanent, relevant redirects for old posting and legal URLs; keep current fully moderated posting workflow.
- Link to canonical English legal pages, keep Marathi and prior policy accessible. Historical 1.0 documents are noindex; current policy remains indexable. Include canonical posting terms in sitemap and legal hub.
- Add meaningful, topic-specific buyer or advertiser guides to eight long-lived landing pages, including Marathi guidance, specific verification checklists and accurate internal navigation. No fictitious listings/stock, locations, prices, employers or unsupported claims.
- Preserve intentional noindex for empty categories and private, filtered or workflow pages. Preserve genuine 404s; do not redirect missing ads to unrelated pages or extend purchased validity. Homepage category links continue to allow browsing as inventory is replenished.
- No data migration, payments, moderation, prices or ad validity changes.

## Search Console follow-up
Get URL examples for Crawled - currently not indexed (9), Not found (404) (1), noindex (2), redirects (2), alternate canonical (8). Compare examples with current sitemap and use live URL inspection for intended indexable pages. Submit or resubmit https://myclassifieds.in/sitemap.xml if needed. Request indexing of homepage and strongest permanent topic pages after deployment, not old, expired, private, empty category or canonical-alternate URLs. Validate genuine repaired errors only; appropriate exclusions should remain. Check after 7–14 days and at 30 days. Measure impressions, relevant clicks, indexed canonical URLs and new active ads. Continue acquiring genuine active listings rather than using bulk fabricated ads. No indexing guarantees.
