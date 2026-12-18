import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { createUserEmailSessionCookieValue, getUserEmailSessionMaxAgeSeconds, USER_EMAIL_SESSION_COOKIE } from "../../../../lib/userAuth";
import { cleanEmail, isValidEmail } from "../../../../lib/userVerification";
import { lockKeys, requestIp, safeEqual, securityDigest, throttle } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = cleanEmail(body.email), code = String(body.code || "");
    if (!isValidEmail(email) || !/^\d{6}$/.test(code)) return NextResponse.json({ error: "Invalid verification details." }, { status: 400 });
    const key = "email-v2:" + securityDigest(email).slice(0, 48);
    const result = await prisma.$transaction(async tx => {
      if (!await throttle(tx, "otp-check-ip", requestIp(request), 30, 600) ||
          !await throttle(tx, "otp-check-email", email, 8, 600)) return "limited";
      await lockKeys(tx, [key]);
      const otp = await tx.otp.findFirst({ where: { mobile: key, verified: false, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
      if (!otp || !safeEqual(otp.code, securityDigest(key + ":" + code))) return "invalid";
      await tx.otp.delete({ where: { id: otp.id } });
      return "verified";
    });
    if (result !== "verified") return NextResponse.json({ error: result === "limited" ? "Too many attempts; try later." : "Invalid or expired OTP." }, { status: result === "limited" ? 429 : 400 });
    const response = NextResponse.json({ success: true, email });
    response.cookies.set({ name: USER_EMAIL_SESSION_COOKIE, value: createUserEmailSessionCookieValue(email), httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: getUserEmailSessionMaxAgeSeconds() });
    return response;
  } catch {
    return NextResponse.json({ error: "Unable to verify OTP." }, { status: 500 });
  }
}
