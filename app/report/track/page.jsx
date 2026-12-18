"use client";
import { useState } from "react";
export default function TrackReport() {
  const [ref,setRef] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/reports/track", { method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify({referenceNumber:ref}) });
      const d = await r.json();
      setMessage(r.ok ? "Status: " + d.ticket.status.replaceAll("_"," ") + " | Updated: " + new Date(d.ticket.updatedAt).toLocaleString("en-IN") : d.error);
    } catch { setMessage("Unable to check the report. Please contact support."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-xl p-6"><h1 className="text-2xl font-bold">Track a grievance / तक्रार स्थिती</h1><p className="mt-3">Enter the private reference from your complaint receipt. Do not share it publicly.</p><form className="mt-4 space-y-3" onSubmit={submit}><label htmlFor="reference">Report reference</label><input id="reference" required value={ref} onChange={e=>setRef(e.target.value)} className="w-full rounded border p-3"/><button disabled={busy} className="rounded bg-blue-800 px-4 py-3 text-white">{busy ? "Checking..." : "Check status"}</button></form><p role="status" className="mt-4">{message}</p></main>;
}
