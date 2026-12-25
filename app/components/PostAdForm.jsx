"use client";

import Link from "next/link";
import EmailOtpGate from "./EmailOtpGate";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACTIVE_POLICY_VERSION,
  ADVERTISER_TYPES,
  POLICY_EFFECTIVE_DATE,
  POLICY_EFFECTIVE_DATE_LABEL,
  POSTING_TERMS_LABEL,
  POSTING_TERMS_URL,
  validatePostAdDeclarations
} from "../lib/compliance";
import {
  buildUpiPaymentUrl,
  calculatePostingTotal,
  FEATURED_ADDON_PLAN,
  formatManualAmount,
  MANUAL_PAYMENT_PLANS,
  MANUAL_UPI_CONFIG
} from "../lib/manualPayment";
import {
  canPlanUseFeatured,
  getLocalizedApprovalTime,
  getLocalizedPlanBadge,
  getLocalizedPlanDuration,
  getLocalizedPlanFeatures,
  getLocalizedPlanLimitations,
  getLocalizedPlanName,
  getPlanCharacterLimits
} from "../lib/planFeatures";
import { parsePostingPrice } from "../lib/postAdValidation";
import { ITEM_CONDITIONS } from "../lib/itemConditions";
import { t, normalizeLanguage } from "../lib/i18n";

const initialForm = {
  name: "",
  email: "",
  mobile: "",
  whatsapp: "",
  advertiserType: "",
  businessName: "", businessRegistration: "", businessAddress: "", countryOfOrigin: "", importer: "",
  categoryId: "",
  cityId: "",
  title: "",
  description: "",
  price: "",
  address: "",
  condition: "NOT_APPLICABLE",
  selectedPlan: "FREE_7_DAYS",
  includeFeatured: false,
  payerName: "",
  payerMobile: "",
  transactionReference: "",
  paymentNote: ""
};

function getConditionLabel(condition, language) {
  if (condition.value === "NEW") return t(language, "new");
  if (condition.value === "USED") return t(language, "used");
  if (condition.value === "LIKE_NEW") return t(language, "likeNew");
  if (condition.value === "NOT_APPLICABLE") return t(language, "notApplicable");

  return condition.label;
}

export default function PostAdForm({
  categories = [],
  cities = [],
  initialLanguage = "en",
  initialPlan = "FREE_7_DAYS"
}) {
  const language = normalizeLanguage(initialLanguage);
  const router = useRouter();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    selectedPlan: MANUAL_PAYMENT_PLANS.some((plan) => plan.key === initialPlan)
      ? initialPlan
      : initialForm.selectedPlan
  }));
  const [acceptedAllTerms, setAcceptedAllTerms] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [hasAuthority, setHasAuthority] = useState(false);
  const [publicCall, setPublicCall] = useState(false);
  const [publicWhatsApp, setPublicWhatsApp] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const handleVerified = useCallback((email) => {
    setVerifiedEmail(email || "");
    setNeedsVerification(false);
    setForm(current => ({ ...current, email: email || "" }));
  }, []);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const submissionRef = useRef({ id: null, body: null });
  const errorRef = useRef(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  useEffect(() => { if (error) errorRef.current?.focus({ preventScroll: false }); }, [error]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedPlan = useMemo(
    () =>
      MANUAL_PAYMENT_PLANS.find((plan) => plan.key === form.selectedPlan) ||
      MANUAL_PAYMENT_PLANS[0],
    [form.selectedPlan]
  );

  const canAddFeatured = canPlanUseFeatured(form.selectedPlan);

  const limits = useMemo(
    () => getPlanCharacterLimits(form.selectedPlan),
    [form.selectedPlan]
  );

  const total = useMemo(
    () =>
      calculatePostingTotal({
        planKey: form.selectedPlan,
        includeFeatured: form.includeFeatured
      }),
    [form.selectedPlan, form.includeFeatured]
  );

  const requiresPayment = total.amount > 0;

  const [quote, setQuote] = useState(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  useEffect(() => { setQuote(null); }, [form.selectedPlan, form.includeFeatured, verifiedEmail]);
  async function generateQuote() {
    setError("");
    const category = categories.find(c => String(c.id) === String(form.categoryId));
    if (/real.?estate|property|properties/i.test(category?.slug || "") && form.advertiserType !== "OWNER") {setError("Commercial property listings require compliance review before payment. Contact support."); return;}
    if (!acceptedAllTerms || !isAdult || !hasAuthority || !form.name || !form.mobile || !form.title || !form.description || !form.categoryId || !form.cityId || !form.advertiserType) {setError("Complete listing details and declarations before generating a payment quote."); return;}
    if (form.advertiserType !== "OWNER" && form.advertiserType !== "OTHER" && (!form.businessName || !form.businessRegistration || !form.businessAddress || !form.countryOfOrigin)) {setError("Complete commercial seller disclosures first.");return;}
    setQuoteBusy(true);
    try {
      const r = await fetch("/api/payment/quote", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({planKey:form.selectedPlan,includeFeatured:form.includeFeatured})});
      const q = await r.json();
      if (!r.ok) throw new Error(q.error);
      setQuote(q);
    } catch(e) {setError(e.message || "Unable to create checkout quote.");}
    finally {setQuoteBusy(false);}
  }

  useEffect(() => {
    if (!canAddFeatured && form.includeFeatured) {
      setForm((current) => ({
        ...current,
        includeFeatured: false
      }));
    }
  }, [canAddFeatured, form.includeFeatured]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      title: current.title.slice(0, limits.titleMaxLength),
      description: current.description.slice(0, limits.descriptionMaxLength)
    }));
  }, [limits.titleMaxLength, limits.descriptionMaxLength]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => {
      let nextValue = type === "checkbox" ? checked : value;

      if (name === "title") {
        nextValue = String(nextValue).slice(0, limits.titleMaxLength);
      }

      if (name === "description") {
        nextValue = String(nextValue).slice(0, limits.descriptionMaxLength);
      }

      return {
        ...current,
        [name]: nextValue
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError("");

    const tell = (en, mr) => setError(language === "mr" ? mr : en);
    if (form.name.trim().length < 2) { tell("Please enter your name (at least 2 characters).", "कृपया आपले नाव भरा (किमान २ अक्षरे)."); return; }
    if (!/^\d{10}$/.test(form.mobile.trim())) { tell("Please enter a valid 10 digit mobile number.", "कृपया वैध १० अंकी मोबाईल क्रमांक भरा."); return; }
    if (form.whatsapp.trim() && !/^\d{10}$/.test(form.whatsapp.trim())) { tell("Please enter a valid 10 digit WhatsApp number.", "कृपया वैध १० अंकी WhatsApp क्रमांक भरा."); return; }
    if (!form.advertiserType) { tell("Please select your advertiser type.", "कृपया जाहिरातदाराचा प्रकार निवडा."); return; }
    if (!form.categoryId) { tell("Please select a category.", "कृपया जाहिरातीचा विभाग निवडा."); return; }
    if (!form.cityId) { tell("Please select a city.", "कृपया शहर निवडा."); return; }
    if (form.title.trim().length < 8) { tell("Ad heading must be at least 8 characters.", "जाहिरातीचे शीर्षक किमान ८ अक्षरांचे असावे."); return; }
    if (form.description.trim().length < 20) { tell("Description must be at least 20 characters.", "जाहिरातीचे वर्णन किमान २० अक्षरांचे असावे."); return; }
    const parsedPrice = parsePostingPrice(form.price);
    if (!parsedPrice.ok) { tell(parsedPrice.error, "कृपया रुपयांमध्ये वैध किंमत भरा किंवा रिकामी ठेवा."); return; }
    if (!acceptedAllTerms) { tell("Please tick the posting terms checkbox.", "कृपया जाहिरात प्रसिद्ध करण्याच्या अटी स्वीकारा."); return; }
    if (!isAdult) { tell("Please confirm that you are at least 18 years old.", "कृपया आपण १८ वर्षे किंवा अधिक वयाचे आहात याची पुष्टी करा."); return; }
    if (!hasAuthority) { tell("Please confirm that you have authority to publish the ad and that its information is truthful and lawful.", "कृपया जाहिरात प्रसिद्ध करण्याचा अधिकार आणि तिची सत्यता व कायदेशीरता यांची पुष्टी करा."); return; }
    const category = categories.find(c => String(c.id) === String(form.categoryId));
    if (/real.?estate|property|properties/i.test(category?.slug || "") && form.advertiserType !== "OWNER") { tell("Commercial property and agent/project listings require prior compliance review. Contact support.", "व्यावसायिक मालमत्ता किंवा एजंटच्या जाहिरातींसाठी प्रथम अनुपालन तपासणी आवश्यक आहे. सहाय्याशी संपर्क साधा."); return; }
    if (form.advertiserType !== "OWNER" && form.advertiserType !== "OTHER") {
      for (const [key, label, mrLabel] of [
        ["businessName", "legal business name", "व्यवसायाचे कायदेशीर नाव"],
        ["businessRegistration", "applicable business registration (or explain not applicable)", "लागू व्यवसाय नोंदणी किंवा लागू नसल्याचे स्पष्टीकरण"],
        ["businessAddress", "public business address", "व्यवसायाचा सार्वजनिक पत्ता"],
        ["countryOfOrigin", "country of origin (or not applicable for services)", "उत्पत्तीचा देश किंवा सेवांसाठी लागू नसल्याचे"]
      ]) {
        if (!form[key].trim()) { tell("Please provide " + label + ".", "कृपया " + mrLabel + " भरा."); return; }
      }
    }

    const declarations = {
      acceptsAllTerms: acceptedAllTerms, isAdult, hasAuthority, publicCall, publicWhatsApp
    };

    const declarationValidation = validatePostAdDeclarations(declarations);

    if (!declarationValidation.isValid) {
      setError(
        language === "mr"
          ? "कृपया Terms and Conditions for Posting a Classified वाचून स्वीकारा."
          : "Please read and accept the Terms and Conditions for Posting a Classified."
      );
      return;
    }

    if (!form.email.trim()) {
      setError(
        language === "mr"
          ? "कृपया status आणि renewal reminders साठी email address भरा."
          : "Please enter your email address for ad status and renewal reminders."
      );
      return;
    }

    if (requiresPayment) {
      if (!quote) {setError("Generate your payment quote before paying."); return;}
      if (!form.payerName.trim()) {
        setError(language === "mr" ? "कृपया payer name भरा." : "Please enter the payer name used for UPI payment.");
        return;
      }

      const payerMobile = String(form.payerMobile || "").replace(/\D/g, "");

      if (payerMobile.length !== 10) {
        setError(language === "mr" ? "कृपया १० अंकी payer mobile number भरा." : "Please enter a valid 10 digit payer mobile number.");
        return;
      }

      if (!form.transactionReference.trim()) {
        setError(language === "mr" ? "कृपया UPI Transaction ID / UTR भरा." : "Please enter the UPI transaction ID / UTR / bank reference.");
        return;
      }
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const body = {
          ...form,
          price: parsedPrice.value,
          images: [],
          includeFeatured: canAddFeatured ? form.includeFeatured : false,
          declarations,
          policyVersion: ACTIVE_POLICY_VERSION,
          policyEffectiveDate: POLICY_EFFECTIVE_DATE,
          payment: requiresPayment
            ? {
                quoteToken: quote.token,
                provider: MANUAL_UPI_CONFIG.provider,
                payerName: form.payerName,
                payerMobile: form.payerMobile,
                transactionReference: form.transactionReference,
                note: form.paymentNote,
                amount: total.amount,
                amountInPaise: total.amountInPaise
              }
            : null
      };
      const fingerprint = JSON.stringify(body);
      if (submissionRef.current.body !== fingerprint) submissionRef.current = { body: fingerprint, id: crypto.randomUUID() };
      const response = await fetch("/api/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, submissionId: submissionRef.current.id })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401) setNeedsVerification(true);
        setError([data.error || (language === "mr" ? "जाहिरात सबमिट होऊ शकली नाही." : "Unable to submit ad."), data.requestId ? `Reference: ${data.requestId}` : ""].filter(Boolean).join(" "));
        return;
      }

      if (!data.success || !data.adId) { setError("Submission could not be confirmed. Please check My Ads or retry this form."); return; }
      const query = data.manualReferenceNumber
        ? `?adId=${data.adId}&paymentRef=${encodeURIComponent(
            data.manualReferenceNumber
          )}`
        : `?adId=${data.adId}`;

      router.push(`/post-ad/success${query}`);
    } catch (submitError) {
      console.error("Submit ad failed:", submitError);
      setError(language === "mr" ? "काहीतरी चूक झाली. कृपया पुन्हा प्रयत्न करा." : "Something went wrong. Please try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (!verifiedEmail || needsVerification) return <div className="mt-8 space-y-3">{needsVerification && <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">Your email session expired. Verify the same email again; your completed ad details are preserved.</p>}<EmailOtpGate initialEmail={form.email} initialLanguage={language} onVerified={handleVerified} /></div>;

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">

      <section className="rounded-3xl border-2 border-slate-900 bg-white p-4 md:p-5">
        <p className="text-sm font-black uppercase tracking-wide text-blue-700">
          {t(language, "step1")}
        </p>

        <h2 className="mt-1 text-2xl font-black uppercase text-slate-950">
          {t(language, "choosePlan")}
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          {t(language, "choosePlanIntro")}
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {MANUAL_PAYMENT_PLANS.map((plan) => (
            <label
              key={plan.key}
              className={`flex cursor-pointer flex-col rounded-2xl border-2 p-4 ${
                form.selectedPlan === plan.key
                  ? "border-blue-700 bg-blue-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <input
                type="radio"
                name="selectedPlan"
                value={plan.key}
                checked={form.selectedPlan === plan.key}
                onChange={updateField}
                className="sr-only"
              />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded bg-slate-950 px-2 py-1 text-[10px] font-black uppercase text-white">
                    {getLocalizedPlanBadge(plan, language)}
                  </span>

                  <h3 className="mt-3 text-lg font-black text-slate-950">
                    {getLocalizedPlanName(plan, language)}
                  </h3>

                  <p className="mt-1 text-xs font-black uppercase text-slate-500">
                    {t(language, "validFor")} {getLocalizedPlanDuration(plan, language)}
                  </p>
                </div>

                <p className="font-black text-blue-700">
                  {formatManualAmount(plan.price)}
                </p>
              </div>

              <div className="mt-4 rounded-xl bg-white/70 p-3 text-xs leading-5 text-slate-700">
                <p>
                  <strong>{t(language, "headingLimit")}:</strong> {plan.titleMaxLength} characters
                </p>
                <p>
                  <strong>{t(language, "descriptionLimit")}:</strong> {plan.descriptionMaxLength} characters
                </p>
                <p>
                  <strong>{t(language, "approval")}:</strong>{" "}
                  {getLocalizedApprovalTime(plan, language)}
                </p>
              </div>

              <ul className="mt-4 flex-1 space-y-2 text-sm leading-5 text-slate-700">
                {getLocalizedPlanFeatures(plan, language).map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span className="font-black text-green-700">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {getLocalizedPlanLimitations(plan, language).length > 0 && (
                <ul className="mt-4 space-y-2 text-xs leading-5 text-slate-500">
                  {getLocalizedPlanLimitations(plan, language).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              )}
            </label>
          ))}
        </div>

        <label
          className={`mt-5 flex gap-3 rounded-2xl border-2 p-4 ${
            canAddFeatured
              ? "cursor-pointer border-orange-300 bg-orange-50"
              : "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
          }`}
        >
          <input
            type="checkbox"
            name="includeFeatured"
            checked={form.includeFeatured}
            onChange={updateField}
            disabled={!canAddFeatured}
            className="mt-1 h-4 w-4 shrink-0"
          />

          <span>
            <span className="block font-black text-slate-950">
              {t(language, "addFeaturedPlacement")} - {formatManualAmount(FEATURED_ADDON_PLAN.price)}
            </span>
            <span className="mt-1 block text-sm leading-6 text-slate-600">
              {t(language, "featuredPlacementText")}
            </span>
          </span>
        </label>

        <div className="mt-5 rounded-2xl border bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-black uppercase text-slate-500">
                {t(language, "totalPayable")}
              </p>
              <p className="mt-1 text-3xl font-black text-red-700">
                {formatManualAmount(total.amount)}
              </p>
              <p className="text-sm font-bold">{total.durationDays} {language === "mr" ? "दिवस" : "days of listing validity"}</p>
            </div>

            <p className="max-w-md text-sm leading-6 text-slate-600">
              {t(language, "gstInclusive")}. {t(language, "selectedPlanLimit")}:{" "}
              {t(language, "headingLimit")} <strong>{limits.titleMaxLength}</strong>{" "}
              characters, {t(language, "descriptionLimit")}{" "}
              <strong>{limits.descriptionMaxLength}</strong> characters.
            </p>
          </div>
        </div>
      </section>


      <section className="rounded-3xl border bg-white p-4 shadow-sm md:p-5">
        <p className="text-sm font-black uppercase tracking-wide text-blue-700">
          {requiresPayment ? t(language, "step3") : t(language, "step2")}
        </p>

        <h2 className="mt-1 text-2xl font-black uppercase text-slate-950">
          {t(language, "classifiedDetails")}
        </h2>

        <p className="mt-2 text-sm font-bold text-blue-700">
          {t(language, "englishMarathiAllowed")}
        </p>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="name" className="text-sm font-bold text-slate-700">
              {t(language, "yourName")}
            </label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-bold text-slate-700">
              {t(language, "emailAddress")}
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.email}
              readOnly
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              placeholder={t(language, "emailPlaceholder")}
              required
            />
            <button type="button" className="mt-2 text-sm underline" onClick={async () => {
              await fetch("/api/user/email-otp/session", { method: "DELETE" }); handleVerified("");
            }}>{language === "mr" ? "ईमेल बदला" : "Change verified email"}</button>
          </div>

          <div>
            <label htmlFor="mobile" className="text-sm font-bold text-slate-700">
              {t(language, "mobileNumber")}
            </label>
            <input
              id="mobile"
              name="mobile"
              value={form.mobile}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              maxLength={10}
              required
            />
          </div>

          <div>
            <label htmlFor="whatsapp" className="text-sm font-bold text-slate-700">
              {t(language, "whatsappNumber")}
            </label>
            <input
              id="whatsapp"
              name="whatsapp"
              value={form.whatsapp}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              placeholder={t(language, "whatsappPlaceholder")}
              maxLength={10}
            />
          </div>

          <div>
            <label htmlFor="advertiserType" className="text-sm font-bold text-slate-700">
              {t(language, "advertiserType")}
            </label>
            <select
              id="advertiserType"
              name="advertiserType"
              value={form.advertiserType}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              required
            >
              <option value="">{t(language, "selectAdvertiserType")}</option>
              {ADVERTISER_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="condition" className="text-sm font-bold text-slate-700">
              {t(language, "condition")}
            </label>
            <select
              id="condition"
              name="condition"
              value={form.condition}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
            >
              {ITEM_CONDITIONS.map((condition) => (
                <option key={condition.value} value={condition.value}>
                  {getConditionLabel(condition, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="price" className="text-sm font-bold text-slate-700">
              {t(language, "price")}
            </label>
            <input
              id="price"
              name="price"
              value={form.price}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              inputMode="decimal"
              placeholder={language === "mr" ? "उदा. २५०००; ऐच्छिक" : "e.g. 25000 or 25,000.50"}
              aria-describedby="price-help"
            />
            <p id="price-help" className="mt-1 text-xs text-slate-600">{language === "mr" ? "किंमत माहीत नसल्यास रिकामे ठेवा." : "Optional: leave blank for price on request."}</p>
          </div>

          <div>
            <label htmlFor="categoryId" className="text-sm font-bold text-slate-700">
              {t(language, "category")}
            </label>
            <select
              id="categoryId"
              name="categoryId"
              value={form.categoryId}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              required
            >
              <option value="">{t(language, "selectCategory")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {language === "mr" ? category.nameMr || category.nameEn : category.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cityId" className="text-sm font-bold text-slate-700">
              {t(language, "city")}
            </label>
            <select
              id="cityId"
              name="cityId"
              value={form.cityId}
              onChange={updateField}
              className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
              required
            >
              <option value="">{t(language, "selectCity")}</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="title" className="text-sm font-bold text-slate-700">
              {t(language, "adHeading")}
            </label>
            <span className="text-xs font-bold text-slate-500">
              {form.title.length}/{limits.titleMaxLength} characters
            </span>
          </div>

          <input
            id="title"
            name="title"
            value={form.title}
            onChange={updateField}
            maxLength={limits.titleMaxLength}
            className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
            placeholder={t(language, "adHeadingPlaceholder")}
            required
          />
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="description" className="text-sm font-bold text-slate-700">
              {t(language, "classifiedDescription")}
            </label>
            <span className="text-xs font-bold text-slate-500">
              {form.description.length}/{limits.descriptionMaxLength} characters
            </span>
          </div>

          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={updateField}
            maxLength={limits.descriptionMaxLength}
            className="mt-2 min-h-32 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
            placeholder={t(language, "classifiedDescriptionPlaceholder")}
            required
          />
        </div>

        <div className="mt-5">
          <label htmlFor="address" className="text-sm font-bold text-slate-700">
            {t(language, "areaLocation")}
          </label>
          <input
            id="address"
            name="address"
            value={form.address}
            onChange={updateField}
            className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
            placeholder={t(language, "areaLocationPlaceholder")}
          />
        </div>
      </section>

      <section className="rounded-3xl border bg-white p-4 shadow-sm md:p-5">
        <p className="text-sm font-black uppercase tracking-wide text-blue-700">
          {t(language, "legalAcceptance")}
        </p>

        <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900">
          Policy Version {ACTIVE_POLICY_VERSION} | Effective from{" "}
          {POLICY_EFFECTIVE_DATE_LABEL}
        </div>

        <label className="mt-4 flex gap-3 rounded-2xl border-2 border-slate-900 bg-slate-50 p-4 text-sm font-semibold leading-6 text-slate-800">
          <input
            type="checkbox"
            checked={acceptedAllTerms}
            onChange={(event) => setAcceptedAllTerms(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0"
            required
          />

          <span>
            {t(language, "iAcceptAllTerms")}{" "}
            <Link
              href={POSTING_TERMS_URL}
              target="_blank"
              className="font-black text-blue-700 underline"
            >
              {language === "mr" ? t(language, "postingTerms") : POSTING_TERMS_LABEL}
            </Link>
            .
          </span>
        </label>
      </section>

      {form.advertiserType && form.advertiserType !== "OWNER" && form.advertiserType !== "OTHER" && <section className="rounded-2xl border bg-white p-4 space-y-3"><h2 className="font-bold">Commercial seller disclosures / व्यवसाय माहिती</h2><p>These details will be public. Never include personal Aadhaar or PAN details. Property project/agent listings require prior compliance review.</p>{[["businessName","Legal business name / व्यवसाय नाव"],["businessRegistration","Applicable government business registration (or explain not applicable)"],["businessAddress","Public business address / व्यवसाय पत्ता"],["countryOfOrigin","Country of origin / उत्पत्तीचा देश (or not applicable for services)"],["importer","Importer details, if applicable"]].map(([key,label])=><label key={key} className="block text-sm font-bold">{label}<input className="mt-1 w-full rounded border p-2" name={key} value={form[key]} onChange={updateField} required={key !== "importer"}/></label>)}</section>}
      <section className="space-y-3 rounded-2xl border bg-white p-4 text-sm">
        <h2 className="font-bold">{language === "mr" ? "स्वतंत्र घोषणा व संपर्क पर्याय" : "Declarations and contact preferences"}</h2>
        <label className="flex gap-2"><input type="checkbox" required checked={isAdult} onChange={e => setIsAdult(e.target.checked)} />{language === "mr" ? "मी १८ वर्षे किंवा अधिक वयाचा/वयाची आहे." : "I am at least 18 years old."}</label>
        <label className="flex gap-2"><input type="checkbox" required checked={hasAuthority} onChange={e => setHasAuthority(e.target.checked)} />{language === "mr" ? "ही जाहिरात प्रसिद्ध करण्याचा मला अधिकार आहे; माहिती खरी व कायदेशीर आहे." : "I have authority to publish this listing, and its information is truthful and lawful."}</label>
        <label className="flex gap-2"><input type="checkbox" checked={publicCall} onChange={e => setPublicCall(e.target.checked)} />{language === "mr" ? "माझा फोन नंबर जाहिरातीत सार्वजनिक करा (ऐच्छिक)." : "Publish my phone number for calls (optional)."}</label>
        <label className="flex gap-2"><input type="checkbox" checked={publicWhatsApp} onChange={e => setPublicWhatsApp(e.target.checked)} />{language === "mr" ? "माझा WhatsApp नंबर जाहिरातीत सार्वजनिक करा (ऐच्छिक)." : "Publish my WhatsApp number (optional; uses phone number if blank)."}</label>
        <p>{language === "mr" ? "संपर्क पर्याय न निवडल्यास ग्राहक थेट संपर्क करू शकणार नाहीत." : "If neither contact option is selected, visitors cannot contact you directly."}</p>
      </section>
      {requiresPayment && (
        <section className="rounded-3xl border bg-white p-4 shadow-sm md:p-5">
          <p className="text-sm font-black uppercase tracking-wide text-green-700">
            {t(language, "step2")}
          </p>

          <h2 className="mt-1 text-2xl font-black uppercase text-slate-950">
            {t(language, "payByUpi")}
          </h2>

          <div className="mt-5 grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="rounded-3xl border-2 border-slate-900 bg-slate-50 p-4 text-center">
              {!quote && <button type="button" disabled={quoteBusy} onClick={generateQuote} className="rounded-xl bg-blue-800 p-3 text-white">{quoteBusy ? "Preparing..." : "Generate payment quote / देयक संदर्भ तयार करा"}</button>}
              {quote && <><p className="mb-2 break-all text-xs">Reference: {quote.reference} (valid 24 hours)</p><img
                src={quote.qr}
                alt="My Classifieds UPI QR code"
                className="mx-auto w-full max-w-[260px] rounded-2xl border bg-white p-2"
              />

              <p className="mt-3 text-sm font-bold text-slate-700">
                {t(language, "upiId")}:{" "}
                <span className="font-black text-slate-950">
                  {MANUAL_UPI_CONFIG.vpa}
                </span>
              </p>

              <a
                href={quote.upiUrl}
                className="mt-4 flex justify-center rounded-xl bg-green-600 px-5 py-3 text-sm font-black uppercase text-white hover:bg-green-700"
              >
                {t(language, "openUpiApp")}
              </a></>}
            </div>

            <div>
              <div className="rounded-2xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">
                {t(language, "payExactly")}{" "}
                <span className="font-black">{formatManualAmount(total.amount)}</span>{" "}
                for{" "}
                <span className="font-black">
                  {getLocalizedPlanName(selectedPlan, language)}
                </span>
                {form.includeFeatured ? " + Featured Add-on" : ""}.{" "}
                {t(language, "afterPaymentEnterUtr")}
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="payerName" className="text-sm font-bold text-slate-700">
                    {t(language, "payerName")}
                  </label>
                  <input
                    id="payerName"
                    name="payerName"
                    value={form.payerName}
                    onChange={updateField}
                    className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
                    required={requiresPayment}
                  />
                </div>

                <div>
                  <label htmlFor="payerMobile" className="text-sm font-bold text-slate-700">
                    {t(language, "payerMobile")}
                  </label>
                  <input
                    id="payerMobile"
                    name="payerMobile"
                    value={form.payerMobile}
                    onChange={updateField}
                    className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
                    inputMode="numeric"
                    maxLength={10}
                    required={requiresPayment}
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="transactionReference" className="text-sm font-bold text-slate-700">
                  {t(language, "utrReference")}
                </label>
                <input
                  id="transactionReference"
                  name="transactionReference"
                  value={form.transactionReference}
                  onChange={updateField}
                  className="mt-2 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
                  required={requiresPayment}
                />
              </div>

              <div className="mt-4">
                <label htmlFor="paymentNote" className="text-sm font-bold text-slate-700">
                  {t(language, "optionalPaymentNote")}
                </label>
                <textarea
                  id="paymentNote"
                  name="paymentNote"
                  value={form.paymentNote}
                  onChange={updateField}
                  className="mt-2 min-h-20 w-full rounded-xl border px-4 py-3 outline-none focus:border-blue-700"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {error && <div ref={errorRef} tabIndex={-1} role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-800 outline-none" >{error}</div>}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-red-600 px-6 py-4 font-black uppercase text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting
          ? t(language, "submitting")
          : requiresPayment
            ? t(language, "submitWithPayment")
            : t(language, "submitFree")}
      </button>
    </form>
  );
}
