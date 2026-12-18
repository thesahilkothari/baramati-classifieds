import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { calculatePostingTotal, buildUpiPaymentUrl } from "./manualPayment";
import { ACTIVE_POLICY_VERSION } from "./compliance";
export const QUOTABLE_PLANS = ["PAID_7_DAYS", "PREMIUM_30_DAYS", "BUSINESS_ANNUAL_365_DAYS"];
export function createCheckoutQuote(email, planKey, includeFeatured, adId = null) {
  if (!QUOTABLE_PLANS.includes(planKey)) throw new Error("Invalid paid plan");
  const total = calculatePostingTotal({ planKey, includeFeatured });
  const reference = "MC" + crypto.randomBytes(12).toString("hex").toUpperCase();
  const snapshot = { type:"CHECKOUT_V2", email, planKey, includeFeatured: total.includeFeatured, amountInPaise: total.amountInPaise, durationDays:total.durationDays, version:ACTIVE_POLICY_VERSION, reference, adId };
  const token = jwt.sign(snapshot, process.env.JWT_SECRET, {expiresIn:"24h"});
  return {token, reference, amount:total.amount, amountInPaise:total.amountInPaise, durationDays:total.durationDays, upiUrl:buildUpiPaymentUrl({amount:total.amount,adId,planKey,referenceNumber:reference})};
}
export function readCheckoutQuote(token, {email, planKey, includeFeatured, amountInPaise, adId = null}) {
  try {
    const q = jwt.verify(String(token || ""), process.env.JWT_SECRET);
    if (q.type !== "CHECKOUT_V2" || q.email !== email || q.planKey !== planKey || q.includeFeatured !== includeFeatured || q.amountInPaise !== amountInPaise || q.version !== ACTIVE_POLICY_VERSION || q.adId !== adId) return null;
    return q;
  } catch { return null; }
}
