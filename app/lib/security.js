import crypto from "node:crypto";

export function securityDigest(value) {
  if (!process.env.JWT_SECRET) throw new Error("Authentication secret is missing.");
  return crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(value)).digest("hex");
}
export function safeEqual(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
export function requestIp(request) {
  return (request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown").slice(0, 100);
}
// Transaction-scoped PostgreSQL lock; never hold across provider/network calls.
export async function lockKeys(tx, keys) {
  for (const key of [...new Set(keys)].sort()) {
    await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(hashtextextended(${key}::text, 0))`;
  }
}
// Use existing Otp table for short-lived throttling markers, with hashed identifiers.
export async function throttle(tx, scope, identity, limit, seconds) {
  const key = "limit:" + scope + ":" + securityDigest(identity).slice(0, 40);
  await lockKeys(tx, [key]);
  const now = new Date();
  await tx.otp.deleteMany({ where: { mobile: key, expiresAt: { lte: now } } });
  const count = await tx.otp.count({ where: { mobile: key, expiresAt: { gt: now } } });
  if (count >= limit) return false;
  await tx.otp.create({ data: { mobile: key, code: "RATE_LIMIT", verified: true, expiresAt: new Date(now.getTime() + seconds * 1000) } });
  return true;
}
export function clientError(message, status = 400) {
  return Object.assign(new Error(message), { publicStatus: status });
}

export async function claimManualReference(tx, reference) {
  await lockKeys(tx, ["manual-payment:" + reference]);
  const rows = await tx.$queryRaw`SELECT id FROM "Payment" WHERE provider = 'MANUAL_UPI' AND (regexp_replace(upper(coalesce("manualTransactionRef", '')), '[^A-Z0-9]', '', 'g') = ${reference} OR regexp_replace(upper(coalesce("razorpayPaymentId", '')), '[^A-Z0-9]', '', 'g') = ${reference}) LIMIT 1`;
  if (rows.length) throw clientError("This UPI transaction reference is already submitted.", 409);
}
