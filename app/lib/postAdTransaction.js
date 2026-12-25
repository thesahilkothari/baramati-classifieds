import { randomUUID } from "node:crypto";
import { lockKeys, clientError, claimManualReference } from "./security.js";
import { getPlan } from "./adPlans.js";
import { ACTIVE_POLICY_VERSION, POLICY_EFFECTIVE_DATE, getPolicyEffectiveDateForDatabase, hasAcceptedConsolidatedPostingTerms } from "./compliance.js";

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

async function createUniqueSlug(title, db) {
  const baseSlug = slugify(title) || `classified-${randomUUID()}`;
  let slug = baseSlug;
  let counter = 1;

  while (await db.ad.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
}


function getPurposeForManualPayment(planKey, includeFeatured) {
  if (planKey === "PAID_7_DAYS" && includeFeatured) {
    return "PAID_AD_WITH_FEATURED_ADDON";
  }

  if (planKey === "PREMIUM_30_DAYS" && includeFeatured) {
    return "PREMIUM_AD_WITH_FEATURED_ADDON";
  }

  return getPlan(planKey)?.purpose || "MANUAL_UPI_PAYMENT";
}


export const POST_AD_TRANSACTION_OPTIONS = { maxWait: 10000, timeout: 25000 };

export async function persistPosting(tx, input) {
  const { name, email, mobile, whatsapp, title, description, price, address,
    categoryId, cityId, advertiserType, business, businessDetails, selectedPlan,
    recordedIncludeFeatured, total, limits, declarations, requiresPayment, quote,
    manualTransactionRef, manualPayerName, manualPayerMobile, manualPaymentNote,
    ipAddress, userAgent, submissionId } = input;
  let stage = "start";
  try {
    stage = "lock";
    await lockKeys(tx, ["account-mobile:" + mobile, "ad-slug:" + slugify(title), ...(submissionId ? ["ad-submission:" + submissionId] : [])]);
    stage = "user";
    let user = await tx.user.findUnique({ where: { mobile } });
    if (user && String(user.email || "").trim().toLowerCase() !== email) {
      throw clientError("This phone number is associated with another account. Use the email originally registered with this number, or contact support for verified recovery.", 409);
    }
    if (user && submissionId) {
      stage = "retry-lookup";
      const previous = await tx.policyAcceptance.findFirst({ where: { userId: user.id, source: "POST_AD_FORM", adId: { not: null }, declarations: { path: ["submissionId"], equals: submissionId } }, select: { adId: true } });
      if (previous?.adId) {
        const ad = await tx.ad.findUnique({ where: { id: previous.adId }, include: { user: true, category: true, city: true, payments: { orderBy: { id: "asc" }, take: 1 } } });
        if (ad) return { ad, user, paymentRecord: ad.payments[0] || null, replayed: true };
      }
    }
    stage = "payment-reference";
    if (requiresPayment) {
      await lockKeys(tx, ["checkout:" + quote.reference]);
      if (await tx.payment.findFirst({where:{manualReferenceNumber:quote.reference}})) throw clientError("Checkout already submitted.",409);
      await claimManualReference(tx, manualTransactionRef);
    }
    stage = "user";
    if (!user) user = await tx.user.create({ data: { name, email, mobile, isVerified: false } });
  
    stage = "slug";
    const slug = await createUniqueSlug(title, tx);
  
    stage = "ad";
    const ad = await tx.ad.create({
      data: {
        title,
        slug,
        description,
        price: price ? price : null,
        mobile: declarations.publicCall === true ? mobile : "",
        whatsapp: declarations.publicWhatsApp === true ? whatsapp : null,
        address,
        status: "PENDING",
        adType: "FREE",
        isFeatured: false,
        soldStatus: "UNKNOWN",
        userId: user.id,
        categoryId,
        cityId
      },
      include: {
        user: true,
        category: true,
        city: true
      }
    });
  
    let paymentRecord = null;
  
    if (requiresPayment) {
      const manualReferenceNumber = quote.reference;
  
      stage = "payment";
      paymentRecord = await tx.payment.create({
        data: {
          userId: user.id,
          adId: ad.id,
          razorpayOrderId: manualReferenceNumber,
          amount: total.amountInPaise,
          currency: "INR",
          status: "PENDING_MANUAL_VERIFICATION",
          plan: selectedPlan,
          purpose: getPurposeForManualPayment(selectedPlan, recordedIncludeFeatured),
          provider: "MANUAL_UPI",
          manualReferenceNumber,
          manualTransactionRef,
          manualPayerName,
          manualPayerMobile,
          manualPaymentNote,
          manualSubmittedAt: new Date()
        }
      });
    }
  
    const acceptedAllTerms = hasAcceptedConsolidatedPostingTerms(declarations);
  
    stage = "policy";
    await tx.policyAcceptance.create({
      data: {
        userId: user.id,
        adId: ad.id,
        mobile,
        name,
        policyVersion: ACTIVE_POLICY_VERSION,
        effectiveDate: getPolicyEffectiveDateForDatabase(),
        source: "POST_AD_FORM",
        acceptedTerms: acceptedAllTerms,
        acceptedPrivacy: acceptedAllTerms,
        acceptedRefund: acceptedAllTerms,
        acceptedListingRules: acceptedAllTerms,
        acceptedModeration: acceptedAllTerms,
        declarations: {
          advertiserType,
          ...(submissionId ? { submissionId } : {}),
          businessDetails: business ? businessDetails : null,
          acceptsAllTerms: acceptedAllTerms,
          postingTermsUrl: "/legal/posting-terms",
          selectedPlan,
          includeFeatured: recordedIncludeFeatured,
          totalAmount: total.amount,
          totalAmountInPaise: total.amountInPaise,
          titleMaxLength: limits.titleMaxLength,
          descriptionMaxLength: limits.descriptionMaxLength,
          isAdult: declarations.isAdult === true,
          hasAuthority: declarations.hasAuthority === true,
          truthfulInfo: acceptedAllTerms,
          notProhibited: acceptedAllTerms,
          acceptsContactDisplay: declarations.publicCall === true || declarations.publicWhatsApp === true,
          publicCall: declarations.publicCall === true,
          publicWhatsApp: declarations.publicWhatsApp === true,
          durationDays: total.durationDays,
          policyVersion: ACTIVE_POLICY_VERSION,
          policyEffectiveDate: POLICY_EFFECTIVE_DATE,
          submittedAt: new Date().toISOString()
        },
        ipAddress,
        userAgent
      }
    });
  
    stage = "consent";
    await tx.consentRecord.createMany({
      data: [
        ...["PUBLIC_CALL", "PUBLIC_WHATSAPP"].map((consentType) => ({
          userId: user.id, adId: ad.id, mobile, consentType,
          consentValue: consentType === "PUBLIC_CALL" ? declarations.publicCall === true : declarations.publicWhatsApp === true,
          policyVersion: ACTIVE_POLICY_VERSION, source: "POST_AD_FORM", ipAddress, userAgent
        })),
        {
          userId: user.id,
          adId: ad.id,
          mobile,
          consentType: "CONSOLIDATED_POSTING_TERMS",
          consentValue: acceptedAllTerms,
          policyVersion: ACTIVE_POLICY_VERSION,
          source: "POST_AD_FORM",
          ipAddress,
          userAgent
        },
        {
          userId: user.id,
          adId: ad.id,
          mobile,
          consentType: "TERMS_PRIVACY_REFUND_LISTING_RULES",
          consentValue: acceptedAllTerms,
          policyVersion: ACTIVE_POLICY_VERSION,
          source: "POST_AD_FORM",
          ipAddress,
          userAgent
        }
      ]
    });
  
    return { ad, user, paymentRecord, replayed: false };
  } catch (error) {
    if (error && typeof error === "object") error.postingStage = stage;
    throw error;
  }
}
