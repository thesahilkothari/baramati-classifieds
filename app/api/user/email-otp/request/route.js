import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { sendEmailOtp, getOtpExpiryMinutes } from "../../../../lib/emailService";
import { cleanEmail, isValidEmail } from "../../../../lib/userVerification";
import { lockKeys, requestIp, securityDigest, throttle } from "../../../../lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const email = cleanEmail((await request.json()).email);
    if (!isValidEmail(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    const key = "email-v2:" + securityDigest(email).slice(0, 48);
    const code = crypto.randomInt(100000, 1000000).toString();
    const minutes = Math.min(10, Math.max(1, getOtpExpiryMinutes() || 10));
    const row = await prisma.$transaction(async tx => {
      if (!await throttle(tx, "otp-send-ip", requestIp(request), 15, 600) ||
          !await throttle(tx, "otp-send-email", email, 5, 3600)) return null;
      await lockKeys(tx, [key]);
      const last = await tx.otp.findFirst({ where: { mobile: key, createdAt: { gt: new Date(Date.now() - 60000) } } });
      if (last) return null;
      await tx.otp.deleteMany({ where: { mobile: key } });
      return tx.otp.create({ data: { mobile: key, code: securityDigest(key + ":" + code), expiresAt: new Date(Date.now() + minutes * 60000) } });
    });
    if (!row) return NextResponse.json({ error: "Too many requests; wait before requesting another code." }, { status: 429 });
    try {
      await sendEmailOtp({ to: email, code });
    } catch {
      await prisma.otp.deleteMany({ where: { id: row.id } });
      return NextResponse.json({ error: "Email delivery unavailable. Please try again later." }, { status: 503 });
    }
    return NextResponse.json({ success: true, message: "Verification code sent.", expiresInMinutes: minutes });
  } catch {
    return NextResponse.json({ error: "Unable to request verification." }, { status: 500 });
  }
}
