import { getAllowedAdCityWhere } from "./locations";
export function publicAdWhere(now = new Date()) {
  return { AND: [{ status: "ACTIVE", soldStatus: { not: "SOLD" } }, getAllowedAdCityWhere(), { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }] };
}
export const publicAdSelect = {
  id: true, title: true, slug: true, description: true, price: true,
  adType: true, isFeatured: true, featuredUntil: true, expiresAt: true, createdAt: true,
  city: { select: { name: true, slug: true } },
  category: { select: { nameEn: true, nameMr: true, slug: true } },
  images: { select: { url: true } }
};
