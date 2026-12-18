import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "../../../lib/prisma";
import { verifyAdOwnerByMobileAndEmail } from "../../../lib/userVerification";
import { getVerifiedEmailFromRequest } from "../../../lib/userAuth";
import { createCheckoutQuote } from "../../../lib/checkoutQuote";
export async function POST(request) {
  const email = getVerifiedEmailFromRequest(request);
  if (!email) return NextResponse.json({error:"Verify your email before obtaining a checkout quote."},{status:401});
  try {
    const body = await request.json();
    const adId = body.adId ? Number(body.adId) : null;
    if (adId !== null) {
      const ad = await prisma.ad.findUnique({where:{id:adId},include:{user:true}});
      if (!ad || !verifyAdOwnerByMobileAndEmail(ad, {email,mobile:body.ownerMobile}).ok) return NextResponse.json({error:"Ad owner verification failed."},{status:403});
    }
    const q = createCheckoutQuote(email, body.planKey, body.includeFeatured === true, adId);
    return NextResponse.json({...q, qr:await QRCode.toDataURL(q.upiUrl,{width:300,margin:2})});
  } catch {return NextResponse.json({error:"Unable to create a valid payment quote."},{status:400});}
}
