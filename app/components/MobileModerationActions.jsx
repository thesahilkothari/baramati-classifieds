"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Check, X, RefreshCw, LogOut } from "lucide-react";

export function MobileReviewToolbar() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST", cache: "no-store" });
      if (!response.ok) throw new Error("Logout failed.");
      window.location.replace("/admin/mobile");
    } catch {
      setError("Unable to log out. Please retry.");
      setLoggingOut(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Refresh review queue" title="Refresh review queue"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/30 hover:bg-white/10 disabled:opacity-60"
          disabled={refreshing || loggingOut} onClick={() => startRefresh(() => router.refresh())}>
          <RefreshCw size={19} aria-hidden="true" className={refreshing ? "animate-spin" : ""} />
        </button>
        <button type="button" aria-label="Log out" title="Log out"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/30 hover:bg-white/10 disabled:opacity-60"
          disabled={loggingOut} onClick={logout}>
          <LogOut size={19} aria-hidden="true" />
        </button>
      </div>
      {error && <p role="alert" className="mt-2 max-w-40 text-xs text-red-100">{error}</p>}
    </div>
  );
}

export default function MobileModerationActions({ adId, title, approvalBlocked }) {
  const router = useRouter();
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function confirmDecision() {
    if (!decision || inFlight.current || result || (decision === "ACTIVE" && approvalBlocked)) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/ads/${adId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ status: decision, expectedStatus: "PENDING" })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.replace("/admin/mobile");
        return;
      }
      if (!response.ok || !data.success) {
        setError(data.error || "Could not update the ad. Refresh and try again.");
        setDecision(null);
        if (response.status === 409) router.refresh();
        return;
      }
      setResult(decision === "ACTIVE" ? "Ad approved." : "Ad rejected.");
      setDecision(null);
      router.refresh();
    } catch {
      setError("Connection interrupted. Refresh to check the current ad status before retrying.");
      setDecision(null);
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  if (result) {
    return <p role="status" className="mt-4 rounded-xl bg-slate-100 p-3 text-center text-sm font-bold text-slate-800">{result}</p>;
  }

  return (
    <div className="mt-4 space-y-3">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {decision ? (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-3">
          <p className="break-words text-sm font-semibold text-slate-900">
            {decision === "ACTIVE" ? "Approve and publish" : "Reject"} ad #{adId}: {title}?
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button disabled={busy} type="button" className="min-h-12 rounded-xl border border-slate-300 bg-white px-2 text-sm font-bold disabled:opacity-60" onClick={() => setDecision(null)}>Cancel</button>
            <button disabled={busy} type="button" onClick={confirmDecision} className={`min-h-12 rounded-xl px-2 text-sm font-bold text-white disabled:opacity-60 ${decision === "ACTIVE" ? "bg-emerald-700" : "bg-red-700"}`}>
              {busy ? "Saving…" : "Confirm"}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={approvalBlocked || busy} onClick={() => { setError(""); setDecision("ACTIVE"); }}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">
            <Check size={19} aria-hidden="true" /> Approve
          </button>
          <button type="button" disabled={busy} onClick={() => { setError(""); setDecision("REJECTED"); }}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-white px-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-60">
            <X size={19} aria-hidden="true" /> Reject
          </button>
        </div>
      )}
    </div>
  );
}
