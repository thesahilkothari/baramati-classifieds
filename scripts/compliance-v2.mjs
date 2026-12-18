import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import fs from "node:fs";
registerHooks({resolve(specifier,context,next){
 try {return next(specifier,context);} catch(e){if(specifier.startsWith(".")&&!specifier.endsWith(".js"))return next(specifier+".js",context);throw e;}
}});
process.env.JWT_SECRET = "isolated-test-secret-not-production";
const {AD_PLANS}=await import("../app/lib/adPlans.js");
const {calculatePlanTotal}=await import("../app/lib/planFeatures.js");
const {validatePostAdDeclarations}=await import("../app/lib/compliance.js");
const {createCheckoutQuote,readCheckoutQuote}=await import("../app/lib/checkoutQuote.js");
const {generateReportReference,reportDeadlineHours}=await import("../app/lib/reporting.js");
const {safeEqual,securityDigest}=await import("../app/lib/security.js");
const {sortAdsForHomepage}=await import("../app/lib/redesign/adViewModel.js");
assert.deepEqual(Object.values(AD_PLANS).slice(0,4).map(p=>[p.amount,p.durationDays]),[[0,5],[299,7],[999,30],[10999,365]]);
const total=calculatePlanTotal({planKey:"PAID_7_DAYS",includeFeatured:true}); assert.equal(total.amount,598); assert.equal(total.durationDays,10);
assert.equal(validatePostAdDeclarations({acceptsAllTerms:true}).isValid,false);
assert.equal(validatePostAdDeclarations({acceptsAllTerms:true,isAdult:true,hasAuthority:true}).isValid,true);
const q=createCheckoutQuote("test@example.invalid","PAID_7_DAYS",true);
const expected={email:"test@example.invalid",planKey:"PAID_7_DAYS",includeFeatured:true,amountInPaise:59800};
assert.ok(readCheckoutQuote(q.token,expected));
assert.equal(readCheckoutQuote(q.token,{...expected,amountInPaise:29900}),null);
assert.equal(readCheckoutQuote(q.token,{...expected,email:"other@example.invalid"}),null);
assert.equal(readCheckoutQuote(q.token,{...expected,adId:5}),null);
assert.equal(readCheckoutQuote(q.token+"x",expected),null);
assert.equal(reportDeadlineHours("INTIMATE_IMAGE_IMPERSONATION"),2);
assert.equal(reportDeadlineHours("AUTHORITY_ORDER"),3);
assert.notEqual(generateReportReference(),generateReportReference());
assert.match(generateReportReference(),/^MC-RPT-\d{8}-[A-F0-9]{32}$/);
assert.equal(safeEqual(securityDigest("x"),securityDigest("x")),true);
assert.equal(safeEqual(securityDigest("x"),securityDigest("z")),false);
assert.deepEqual(sortAdsForHomepage([{adType:"FREE"},{adType:"PAID"},{adType:"PREMIUM"},{adType:"FEATURED"},{adType:"PAID",isFeatured:true}]).map(x=>x.adType),["PAID","FEATURED","PREMIUM","PAID","FREE"]);
for(const lang of ["en","mr"]){const files=fs.readdirSync("content/legal/"+lang);assert.equal(files.length,13);for(const f of files){assert.match(fs.readFileSync("content/legal/"+lang+"/"+f,"utf8"),/2\.0/);assert.ok(fs.existsSync("content/legal/archive/v1.0/"+lang+"/"+f));}}
console.log("PASS: price/duration, declarations, signed quotes and tampering, grievance deadlines/reference, security digest, ranking, bilingual policy archives");
