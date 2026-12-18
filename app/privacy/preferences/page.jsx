"use client";
import {useState,useCallback} from "react";
import EmailOtpGate from "../../components/EmailOtpGate";
export default function PrivacyPreferences() {
 const [email,setEmail]=useState(""); const [status,setStatus]=useState(""); const [busy,setBusy]=useState(false);
 const verified=useCallback(e=>setEmail(e||""),[]);
 async function change(action){
  setBusy(true);setStatus("");
  try {const r=await fetch("/api/privacy/preferences",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const d=await r.json();setStatus(r.ok?"Preference saved. / निवड जतन झाली.":d.error);}
  catch {setStatus("Unable to save. Contact support.");} finally{setBusy(false);}
 }
 return <main className="mx-auto max-w-xl p-6"><h1 className="text-2xl font-bold">Privacy preferences / गोपनीयता निवडी</h1>{!email?<EmailOtpGate onVerified={verified}/>:<div className="space-y-4 mt-4"><p>Verified email: {email}</p><button disabled={busy} className="block rounded border p-3" onClick={()=>change("WITHDRAW_MARKETING")}>Withdraw promotional email consent</button><p>Remove public call and WhatsApp buttons from all ads linked to this email. This may prevent enquiries.</p><button disabled={busy} className="block rounded border p-3" onClick={()=>change("WITHDRAW_PUBLIC_CONTACT")}>Remove public contact details</button><p>You may still receive essential service, safety and legal messages.</p><p role="status">{status}</p></div>}</main>;
}
