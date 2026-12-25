import assert from "node:assert/strict";
import { randomUUID, randomInt } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { persistPosting, POST_AD_TRANSACTION_OPTIONS } from "../app/lib/postAdTransaction.js";
import { parsePostingPrice, validPostingId } from "../app/lib/postAdValidation.js";

const release = process.argv.includes("--release");
if (release && !(process.env.VERCEL_ENV === "production" && process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes("[posting-db-smoke]"))) {
  console.log("Posting DB smoke: skipped (not the designated production verification release).");
  process.exit(0);
}
for (const [input, expected] of [["", null],["₹ 1,25,000.50","125000.50"],["25,000","25000.00"],["०","0.00"],["0","0.00"],[0,"0.00"],["100.2","100.20"]]) assert.deepEqual(parsePostingPrice(input), { ok:true,value:expected });
for (const input of ["Call for price", "NaN", "-1", "0.001", "12345678901", "1,2,3", {}, true]) assert.equal(parsePostingPrice(input).ok,false);
assert.equal(validPostingId(1),true);assert.equal(validPostingId(1.2),false);

const db = new PrismaClient();
const rollback = new Error("SMOKE_TEST_ROLLBACK");
let email, mobile, adIds = [], userId;
try {
  const tag = randomUUID();
  email = `posting-smoke-${tag}@example.invalid`;
  mobile = "000" + String(randomInt(1000000,10000000));
  const category = await db.category.findFirst({ where: { slug: "electronics" }, select: { id: true } });
  const city = await db.city.findUnique({ where: { slug: "baramati" }, select: { id: true } });
  assert.ok(category && city, "Required test category and city missing");
  const input = {
    name:"Rollback smoke test",email,mobile,whatsapp:mobile,
    title:"Rollback test "+tag,description:"Synthetic transaction test. Never committed or published.",
    price:"125000.50",address:"",categoryId:category.id,cityId:city.id,advertiserType:"OWNER",business:false,businessDetails:null,
    selectedPlan:"FREE_7_DAYS",recordedIncludeFeatured:false,total:{amount:0,amountInPaise:0,durationDays:5},
    limits:{titleMaxLength:60,descriptionMaxLength:450},declarations:{acceptsAllTerms:true,isAdult:true,hasAuthority:true,publicCall:false,publicWhatsApp:false},
    requiresPayment:false,quote:null,manualTransactionRef:"",manualPayerName:"",manualPayerMobile:"",manualPaymentNote:"",ipAddress:null,userAgent:"posting smoke test",submissionId:randomUUID()
  };
  try {
    await db.$transaction(async tx => {
      assert.equal(await tx.user.findUnique({where:{mobile}}),null,"Synthetic number already exists");
      const result = await persistPosting(tx,input);
      userId = result.user.id; adIds.push(result.ad.id);
      assert.equal(result.ad.status,"PENDING");
      assert.equal(result.ad.adType,"FREE");
      assert.equal(result.ad.mobile,"");
      assert.equal(result.ad.whatsapp,null);
      assert.equal(result.ad.price.toFixed(2),"125000.50");
      assert.equal(result.paymentRecord,null);
      const policy = await tx.policyAcceptance.findFirst({where:{adId:result.ad.id}});
      assert.equal(policy.declarations.durationDays,5);
      assert.equal(policy.acceptedTerms,true);
      assert.equal(await tx.consentRecord.count({where:{adId:result.ad.id}}),4);
      const retry = await persistPosting(tx,input);
      assert.equal(retry.replayed,true);
      assert.equal(retry.ad.id,result.ad.id);
      await assert.rejects(persistPosting(tx,{...input,email:"unrelated@example.invalid",submissionId:randomUUID()}),err=>err.publicStatus===409);
      const paid = await persistPosting(tx,{...input,title:"Rollback paid "+tag,submissionId:randomUUID(),selectedPlan:"PAID_7_DAYS",total:{amount:299,amountInPaise:29900,durationDays:7},requiresPayment:true,quote:{reference:"MC"+tag.replaceAll("-","").toUpperCase()},manualTransactionRef:"TEST"+tag.replaceAll("-","").toUpperCase(),manualPayerName:"Rollback smoke test",manualPayerMobile:mobile});
      adIds.push(paid.ad.id);
      assert.equal(paid.ad.status,"PENDING");
      assert.equal(paid.paymentRecord.amount,29900);
      assert.equal(paid.paymentRecord.status,"PENDING_MANUAL_VERIFICATION");
      throw rollback;
    }, POST_AD_TRANSACTION_OPTIONS);
    throw Error("Expected rollback did not occur");
  } catch(error) { if(error!==rollback) throw error; }
  assert.equal(await db.user.findUnique({where:{id:userId}}),null);
  assert.equal(await db.ad.count({where:{id:{in:adIds}}}),0);
  assert.equal(await db.payment.count({where:{adId:{in:adIds}}}),0);
  assert.equal(await db.policyAcceptance.count({where:{adId:{in:adIds}}}),0);
  assert.equal(await db.consentRecord.count({where:{adId:{in:adIds}}}),0);
  console.log("PASS POSTING DB SMOKE: free ad, paid pending, declarations, contacts, duplicate retry, account conflict, complete rollback verified. No notifications or payments sent.");
} catch(error) {
  console.error("POSTING DB SMOKE FAILED", { name:error?.name, code:error?.code, stage:error?.postingStage, message: error?.name==="AssertionError" ? "Assertion failed" : undefined, databaseCode:error?.meta?.code, column:error?.meta?.column, table:error?.meta?.table });
  process.exitCode=1;
} finally { await db.$disconnect(); }
