import { after, NextResponse } from "next/server";
import { parsePostingPrice, validPostingId } from "../../lib/postAdValidation";
import { persistPosting, POST_AD_TRANSACTION_OPTIONS } from "../../lib/postAdTransaction";
import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma";
import { getVerifiedEmailFromRequest } from "../../lib/userAuth";
import { readCheckoutQuote } from "../../lib/checkoutQuote";
import { getPaymentReferenceValidation } from "../../lib/paymentReference";
import { BUSINESS_ANNUAL_PLAN_KEY } from "../../lib/adPlans";
import {
  ACTIVE_POLICY_VERSION,
  POLICY_EFFECTIVE_DATE,
  getAllowedAdvertiserTypeValues,
  validatePostAdDeclarations
} from "../../lib/compliance";
import {
  calculatePostingTotal
} from "../../lib/manualPayment";
import { isAllowedTier2LocationSlug } from "../../lib/locations";
import { canPlanUseFeatured, getPlanCharacterLimits } from "../../lib/planFeatures";
import {
  buildAdSubmissionEmail,
  buildAdminNewAdNotification,
  safeSendAdminEventEmail,
  safeSendUserEventEmail,
  getUserEmailFromAd
} from "../../lib/userEventEmails";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PUBLIC_POSTING_PLANS = [
  "FREE_7_DAYS",
  "PAID_7_DAYS",
  "PREMIUM_30_DAYS",
  BUSINESS_ANNUAL_PLAN_KEY
];

function cleanMobile(value) {
  return String(value || "").replace(/\D/g, "");
}

function cleanShortText(value, maxLength = 191) {
  return String(value || "").trim().slice(0, maxLength);
}

function cleanLongText(value, maxLength = 1000) {
  return String(value || "").trim().slice(0, maxLength);
}

function isValidEmail(value) {
  const email = String(value || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getRequestIp(request) {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim().slice(0, 191);
  }

  return request.headers.get("x-real-ip")?.slice(0, 191) || null;
}

function getRequestUserAgent(request) {
  return request.headers.get("user-agent") || null;
}

function normalizeDeclarations(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value;
}

export async function POST(request) {
  const requestId = randomUUID();
  let stage = "request";
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid submission. Please reload the form." }, { status: 400 });
    const submissionId = typeof body.submissionId === "string" && /^[a-f0-9-]{36}$/i.test(body.submissionId) ? body.submissionId : null;

    const name = cleanShortText(body.name, 120);
    const email = cleanShortText(body.email, 180).toLowerCase();
    if (getVerifiedEmailFromRequest(request) !== email || !email) {
      return NextResponse.json({ error: "Please verify your email before posting." }, { status: 401 });
    }
    const mobile = cleanMobile(body.mobile);
    const whatsapp = cleanMobile(body.whatsapp || body.mobile);
    const selectedPlan = cleanShortText(body.selectedPlan || "FREE_7_DAYS", 80);
    if (!PUBLIC_POSTING_PLANS.includes(selectedPlan)) return NextResponse.json({ error: "Invalid classified plan selected." }, { status: 400 });
    const limits = getPlanCharacterLimits(selectedPlan);
    const title = cleanShortText(body.title, limits.titleMaxLength);
    const description = String(body.description || "")
      .trim()
      .slice(0, limits.descriptionMaxLength);
    const rawTitle = String(body.title || "").trim();
    const rawDescription = String(body.description || "").trim();
    const parsedPrice = parsePostingPrice(body.price);
    if (!parsedPrice.ok) return NextResponse.json({ error: parsedPrice.error, field: "price" }, { status: 400 });
    const price = parsedPrice.value;
    const address = cleanShortText(body.address, 240);
    const categoryId = Number(body.categoryId);
    const cityId = Number(body.cityId);
    const advertiserType = cleanShortText(body.advertiserType, 60);
    const policyVersion = cleanShortText(body.policyVersion, 40);
    const policyEffectiveDate = cleanShortText(body.policyEffectiveDate, 40);
    const includeFeatured = body.includeFeatured === true && canPlanUseFeatured(selectedPlan);
    const declarations = normalizeDeclarations(body.declarations);
    const payment = body.payment && typeof body.payment === "object" ? body.payment : null;

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
    }

    if (!email || !isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (!mobile || mobile.length !== 10) {
      return NextResponse.json({ error: "Please enter a valid 10 digit mobile number." }, { status: 400 });
    }

    if (whatsapp && whatsapp.length !== 10) {
      return NextResponse.json({ error: "Please enter a valid 10 digit WhatsApp number." }, { status: 400 });
    }

    if (!title || title.length < 8) {
      return NextResponse.json({ error: "Ad heading must be at least 8 characters." }, { status: 400 });
    }

    if (rawTitle.length > limits.titleMaxLength) {
      return NextResponse.json(
        { error: `Ad heading can be maximum ${limits.titleMaxLength} characters for the selected plan.` },
        { status: 400 }
      );
    }

    if (!description || description.length < 20) {
      return NextResponse.json({ error: "Description must be at least 20 characters." }, { status: 400 });
    }

    if (rawDescription.length > limits.descriptionMaxLength) {
      return NextResponse.json(
        { error: `Description can be maximum ${limits.descriptionMaxLength} characters for the selected plan.` },
        { status: 400 }
      );
    }

    if (!validPostingId(categoryId) || !validPostingId(cityId)) {
      return NextResponse.json({ error: "Please select category and city." }, { status: 400 });
    }

    if (!getAllowedAdvertiserTypeValues().includes(advertiserType)) {
      return NextResponse.json({ error: "Please select your advertiser type." }, { status: 400 });
    }

    if (policyVersion !== ACTIVE_POLICY_VERSION || policyEffectiveDate !== POLICY_EFFECTIVE_DATE) {
      return NextResponse.json(
        { error: "The legal policy version has changed. Please refresh the page and submit again." },
        { status: 409 }
      );
    }

    const declarationValidation = validatePostAdDeclarations(declarations);

    if (!declarationValidation.isValid) {
      return NextResponse.json(
        { error: "Please read and accept the Terms and Conditions for Posting a Classified." },
        { status: 400 }
      );
    }

    const total = calculatePostingTotal({ planKey: selectedPlan, includeFeatured });
    const recordedIncludeFeatured = total.includeFeatured === true;
    const requiresPayment = total.amountInPaise > 0;

    let quote = null;
    let manualTransactionRef = "";
    let manualPayerName = "";
    let manualPayerMobile = "";
    let manualPaymentNote = "";

    if (requiresPayment) {
      quote = readCheckoutQuote(payment?.quoteToken, { email, planKey: selectedPlan, includeFeatured: recordedIncludeFeatured, amountInPaise: total.amountInPaise });
      if (!quote) return NextResponse.json({ error:"Payment quote expired or mismatched. If already paid, contact support with the reference; do not pay again." }, {status:409});
      const reference = getPaymentReferenceValidation(payment?.transactionReference);
      manualTransactionRef = reference.reference;
      manualPayerName = cleanShortText(payment?.payerName, 120);
      manualPayerMobile = cleanMobile(payment?.payerMobile);
      manualPaymentNote = cleanLongText(payment?.note, 500);

      if (!reference.ok) {
        return NextResponse.json(
          { error: "Please enter a valid UPI transaction ID / UTR / bank reference number." },
          { status: 400 }
        );
      }

      if (!manualPayerName || manualPayerName.length < 2) {
        return NextResponse.json({ error: "Please enter the payer name used for payment." }, { status: 400 });
      }

      if (!manualPayerMobile || manualPayerMobile.length !== 10) {
        return NextResponse.json({ error: "Please enter a valid 10 digit payer mobile number." }, { status: 400 });
      }

    }

    stage = "category-city";
    const [category, city] = await Promise.all([prisma.category.findUnique({ where: { id: categoryId } }), prisma.city.findUnique({ where: { id: cityId } })]);

    if (!category || !city) {
      return NextResponse.json({ error: "Selected category or city is invalid." }, { status: 400 });
    }

    if (!isAllowedTier2LocationSlug(city.slug)) {
      return NextResponse.json(
        {
          error:
            "Selected city is currently outside the My Classifieds launch locations. Please select an approved tier-2 Maharashtra location."
        },
        { status: 400 }
      );
    }

    const property = /real.?estate|property|properties/i.test(category.slug);
    if (property && advertiserType !== "OWNER") return NextResponse.json({error:"Commercial property and agent/project listings require compliance review before payment. Contact support."},{status:400});
    const business = advertiserType !== "OWNER" && advertiserType !== "OTHER";
    const businessDetails = {name: cleanShortText(body.businessName, 120), registration: cleanShortText(body.businessRegistration, 120), origin: cleanShortText(body.countryOfOrigin, 100), importer: cleanShortText(body.importer, 160), address: cleanShortText(body.businessAddress, 240)};
    if (business && (!businessDetails.name || !businessDetails.address || !businessDetails.registration || !businessDetails.origin)) return NextResponse.json({error:"Provide applicable commercial seller disclosures (including not applicable where lawful)."}, {status:400});
    const ipAddress = getRequestIp(request);
    const userAgent = getRequestUserAgent(request);

    stage = "database-transaction";
    const result = await prisma.$transaction((tx) => persistPosting(tx, {
      name, email, mobile, whatsapp, title, description, price, address,
    categoryId, cityId, advertiserType, business, businessDetails, selectedPlan,
    recordedIncludeFeatured, total, limits, declarations, requiresPayment, quote,
    manualTransactionRef, manualPayerName, manualPayerMobile, manualPaymentNote,
    ipAddress, userAgent, submissionId
    }), POST_AD_TRANSACTION_OPTIONS);

    // A provider delay or failure must never make a committed ad appear unsuccessful.
    if (!result.replayed) {
      after(async () => {
        await Promise.allSettled([
          safeSendUserEventEmail({
            to: getUserEmailFromAd(result.ad),
            email: buildAdSubmissionEmail({ ad: result.ad, paymentRecord: result.paymentRecord })
          }),
          safeSendAdminEventEmail(buildAdminNewAdNotification({ ad: result.ad, paymentRecord: result.paymentRecord }))
        ]);
      });
    }

    return NextResponse.json({
      success: true,
      replayed: result.replayed,
      message: result.paymentRecord
        ? "Classified and payment reference submitted successfully. It is pending payment verification and admin approval. Check My Ads for status."
        : "Free classified submitted successfully and is pending admin approval. Check My Ads for status.",
      adId: result.ad.id,
      slug: result.ad.slug,
      manualReferenceNumber: result.paymentRecord?.manualReferenceNumber || null
    });
  } catch (error) {
    if (error?.publicStatus) return NextResponse.json({ error: error.message }, { status: error.publicStatus });
    console.error("Ad submission failed", { requestId, stage: error?.postingStage || stage, code: error?.code || error?.name || "UNKNOWN" });
    if (["P2024", "P2028", "P2034", "P1001", "P1002", "P1017"].includes(error?.code)) {
      return NextResponse.json({ error: "The database is temporarily busy. Please retry this form without re-entering your details.", requestId }, { status: 503 });
    }
    return NextResponse.json({ error: "Unable to submit ad. Your details are still in the form. Please retry or contact support with this reference.", requestId }, { status: 500 });
  }
}
