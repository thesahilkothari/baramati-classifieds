import Link from "next/link";
import { CheckCircle2, ClipboardCheck, AlertTriangle, ShieldCheck, ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { getAdminSession } from "../../lib/adminAuth";
import { prisma } from "../../lib/prisma";
import { getAdminPlanLabel } from "../../lib/adminAdTools";
import AdminLoginForm from "../../components/AdminLoginForm";
import MobileModerationActions, { MobileReviewToolbar } from "../../components/MobileModerationActions";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mobile Ad Review | My Classifieds Admin",
  robots: { index: false, follow: false },
  manifest: "/admin-mobile.webmanifest"
};

const tabs = [
  { key: "PENDING", label: "Pending", color: "bg-amber-100 text-amber-900" },
  { key: "ACTIVE", label: "Approved", color: "bg-emerald-100 text-emerald-900" },
  { key: "REJECTED", label: "Rejected", color: "bg-red-100 text-red-900" }
];
const PAGE_SIZE = 12;
const pendingPayment = { provider: "MANUAL_UPI", status: "PENDING_MANUAL_VERIFICATION" };
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const currencyFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

function reviewUrl(status, page = 1) {
  return `/admin/mobile?status=${status}&page=${page}`;
}

function photoUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com" ? url.href : null;
  } catch {
    return null;
  }
}

function ReviewCard({ ad }) {
  const tab = tabs.find((item) => item.key === ad.status);
  const waitingForPayment = ad._count.payments > 0;
  const recentPayment = ad.payments[0];
  const rejectedPayment = recentPayment?.status?.startsWith("REJECTED");
  const approvalBlocked = waitingForPayment || rejectedPayment;
  const photos = ad.images.map((image) => ({ id: image.id, url: photoUrl(image.url) })).filter((image) => image.url);
  const amount = ad.price === null ? "Price on request" : currencyFormat.format(Number(ad.price));

  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className={`rounded-full px-2.5 py-1 ${tab?.color || "bg-slate-100 text-slate-700"}`}>{tab?.label || ad.status}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{getAdminPlanLabel(ad)}</span>
        <span className="ml-auto text-slate-500">#{ad.id}</span>
      </div>
      <h2 className="mt-3 break-words text-xl font-extrabold leading-tight text-[#0F3D5E]">{ad.title}</h2>
      <p className="mt-1 break-words text-sm text-slate-600">{ad.category?.nameEn || "Category"} · {ad.city?.name || "Location"}</p>
      <p className="mt-2 text-lg font-extrabold text-[#0F3D5E]">{amount}</p>

      {photos.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {photos.map((image, index) => (
            <a key={image.id} href={image.url} target="_blank" rel="noopener noreferrer" className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50" aria-label={`Open ad photo ${index + 1} in a new tab`}>
              {/* Original uploaded images are shown without cropping for moderation. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={`Ad photo ${index + 1}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="aspect-square w-full object-contain" />
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
          <ImageIcon size={18} aria-hidden="true" /> {ad.images.length ? "Photos unavailable in secure preview" : "No photos uploaded"}
        </div>
      )}
      {ad.images.length > photos.length && photos.length > 0 && <p className="mt-2 text-xs text-amber-800">Some photos are unavailable in secure preview.</p>}

      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{ad.description}</p>
      <details className="mt-4 rounded-xl border border-slate-200 bg-slate-50">
        <summary className="cursor-pointer p-3 text-sm font-bold text-slate-800">Advertiser &amp; submission details</summary>
        <dl className="space-y-2 border-t border-slate-200 p-3 text-sm text-slate-700">
          <div><dt className="font-semibold">Advertiser</dt><dd className="break-words">{ad.user?.name || "Not provided"}</dd></div>
          <div><dt className="font-semibold">Mobile</dt><dd className="break-words">{ad.mobile || "Not provided"}</dd></div>
          <div><dt className="font-semibold">WhatsApp</dt><dd className="break-words">{ad.whatsapp || ad.mobile || "Not provided"}</dd></div>
          <div><dt className="font-semibold">Address</dt><dd className="break-words">{ad.address || "Not provided"}</dd></div>
          <div><dt className="font-semibold">Submitted</dt><dd>{dateFormat.format(ad.createdAt)} IST</dd></div>
          {ad.approvedAt && <div><dt className="font-semibold">Approved</dt><dd>{dateFormat.format(ad.approvedAt)} IST</dd></div>}
          {ad.expiresAt && <div><dt className="font-semibold">Expires</dt><dd>{dateFormat.format(ad.expiresAt)} IST</dd></div>}
        </dl>
      </details>

      {recentPayment && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <p className="font-semibold">Latest payment record</p>
          <p className="mt-1 break-words">{currencyFormat.format(recentPayment.amount / 100)} · {recentPayment.status.replaceAll("_", " ")}</p>
          {recentPayment.plan && <p className="mt-1 break-words text-xs">{recentPayment.plan.replaceAll("_", " ")}</p>}
        </div>
      )}
      {approvalBlocked && ad.status === "PENDING" && (
        <div className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">{waitingForPayment ? "Payment verification required" : "Payment was rejected"}</p>
            <p className="mt-1">Review the payment before approving this ad.</p>
            <Link href="/admin/payments" className="mt-2 inline-flex min-h-11 items-center font-bold underline">Open payment verification</Link>
          </div>
        </div>
      )}
      {ad.status === "PENDING" ? (
        <MobileModerationActions adId={ad.id} title={ad.title} approvalBlocked={Boolean(approvalBlocked)} />
      ) : ad.status === "ACTIVE" ? (
        <Link href={`/ads/${ad.slug}`} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-11 items-center justify-center rounded-xl border border-slate-300 text-sm font-bold text-[#0F3D5E]">View published ad</Link>
      ) : null}
    </article>
  );
}

export default async function MobileAdminPage({ searchParams }) {
  const session = await getAdminSession();
  if (!session) {
    return (
      <main data-mobile-admin className="min-h-dvh bg-slate-50 px-4 py-10">
        <section className="mx-auto max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-[#0F3D5E] text-white"><ShieldCheck size={26} aria-hidden="true" /></div>
          <h1 className="mt-5 text-2xl font-extrabold text-[#0F3D5E]">My Classifieds Admin</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Sign in to review and moderate advertisements.</p>
          <AdminLoginForm destination="/admin/mobile" />
          <Link href="/" className="mt-4 flex min-h-11 items-center justify-center text-sm font-semibold text-slate-600">Back to website</Link>
        </section>
      </main>
    );
  }

  const params = await searchParams;
  const requestedStatus = String(params?.status || "PENDING").toUpperCase();
  const status = tabs.some((tab) => tab.key === requestedStatus) ? requestedStatus : "PENDING";
  const counts = await prisma.ad.groupBy({ by: ["status"], _count: { status: true }, where: { status: { in: tabs.map((tab) => tab.key) } } });
  const countMap = Object.fromEntries(counts.map((item) => [item.status, item._count.status]));
  const total = countMap[status] || 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const inputPage = Number(params?.page || 1);
  const page = Number.isSafeInteger(inputPage) && inputPage > 0 ? Math.min(inputPage, pageCount) : 1;
  const order = status === "PENDING" ? "asc" : "desc";

  const ads = await prisma.ad.findMany({
    where: { status },
    select: {
      id: true, title: true, slug: true, description: true, price: true, status: true, adType: true,
      isFeatured: true, mobile: true, whatsapp: true, address: true, createdAt: true, approvedAt: true, expiresAt: true,
      category: { select: { nameEn: true } },
      city: { select: { name: true } },
      user: { select: { name: true } },
      images: { select: { id: true, url: true }, orderBy: { id: "asc" } },
      payments: { select: { status: true, amount: true, plan: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 1 },
      _count: { select: { payments: { where: pendingPayment } } }
    },
    orderBy: status === "PENDING" ? [{ createdAt: order }, { id: order }] : [{ updatedAt: order }, { id: order }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE
  });

  const selectedLabel = tabs.find((tab) => tab.key === status).label;
  return (
    <main data-mobile-admin className="min-h-dvh bg-slate-100 pb-8">
      <header className="sticky top-0 z-30 bg-[#0F3D5E] text-white shadow-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200">My Classifieds</p>
            <h1 className="text-xl font-extrabold">Ad review</h1>
          </div>
          <MobileReviewToolbar />
        </div>
        <nav aria-label="Filter ads" className="mx-auto grid max-w-3xl grid-cols-3 gap-1 px-3 pb-3">
          {tabs.map((tab) => (
            <Link key={tab.key} href={reviewUrl(tab.key)} aria-current={status === tab.key ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center rounded-xl px-1 text-xs font-bold sm:flex-row sm:gap-2 sm:text-sm ${status === tab.key ? "bg-white text-[#0F3D5E]" : "bg-white/10 text-white hover:bg-white/20"}`}>
              <span>{tab.label}</span><span className="text-base tabular-nums">{countMap[tab.key] || 0}</span>
            </Link>
          ))}
        </nav>
      </header>

      <section className="mx-auto max-w-3xl px-3 py-4 sm:px-5" aria-label="Advertisements">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-slate-700">{total} {selectedLabel.toLowerCase()} {total === 1 ? "ad" : "ads"}</p>
          <Link href="/admin/dashboard" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-[#0F3D5E]">Full admin panel</Link>
        </div>
        {ads.length ? (
          <div className="space-y-4">{ads.map((ad) => <ReviewCard key={ad.id} ad={ad} />)}</div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center">
            {status === "PENDING" ? <CheckCircle2 size={40} className="mx-auto text-emerald-700" aria-hidden="true" /> : <ClipboardCheck size={40} className="mx-auto text-slate-500" aria-hidden="true" />}
            <h2 className="mt-3 text-xl font-extrabold text-slate-900">{status === "PENDING" ? "You’re all caught up" : `No ${selectedLabel.toLowerCase()} ads`}</h2>
            <p className="mt-2 text-sm text-slate-600">{status === "PENDING" ? "New submissions will appear here when you refresh." : "Select another status to review its ads."}</p>
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label="Review queue pages" className="mt-4 grid grid-cols-3 items-center gap-2 text-center text-sm font-semibold text-slate-700">
            {page > 1 ? <Link href={reviewUrl(status, page - 1)} className="flex min-h-11 items-center justify-center gap-1 rounded-xl border bg-white"><ChevronLeft size={16} aria-hidden="true" /> Previous</Link> : <span />}
            <p>Page {page} of {pageCount}</p>
            {page < pageCount ? <Link href={reviewUrl(status, page + 1)} className="flex min-h-11 items-center justify-center gap-1 rounded-xl border bg-white">Next <ChevronRight size={16} aria-hidden="true" /></Link> : <span />}
          </nav>
        )}
      </section>
    </main>
  );
}
