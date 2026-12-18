import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getVerifiedEmailFromRequest } from "../../../lib/userAuth";
import { ACTIVE_POLICY_VERSION } from "../../../lib/compliance";
export async function POST(request) {
 const email = getVerifiedEmailFromRequest(request);
 if (!email) return NextResponse.json({error:"Verify your email first."},{status:401});
 const body = await request.json().catch(()=>({}));
 if (!["WITHDRAW_MARKETING","WITHDRAW_PUBLIC_CONTACT"].includes(body.action)) return NextResponse.json({error:"Invalid preference."},{status:400});
 await prisma.$transaction(async tx=>{
   const users = await tx.user.findMany({where:{email:{equals:email,mode:"insensitive"}},select:{id:true}});
   const ids = users.map(u=>u.id);
   if(body.action === "WITHDRAW_MARKETING") await tx.consentRecord.createMany({data:ids.map(userId=>({userId,consentType:"MARKETING_EMAIL",consentValue:false,policyVersion:ACTIVE_POLICY_VERSION,source:"PRIVACY_PREFERENCES"}))});
   else {
     await tx.ad.updateMany({where:{userId:{in:ids}},data:{mobile:"",whatsapp:null}});
     await tx.consentRecord.createMany({data:ids.flatMap(userId=>["PUBLIC_CALL","PUBLIC_WHATSAPP"].map(consentType=>({userId,consentType,consentValue:false,policyVersion:ACTIVE_POLICY_VERSION,source:"PRIVACY_PREFERENCES"})))});
   }
 });
 return NextResponse.json({success:true});
}
