import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./_invoice-core.js";

const businessLine = "+19496200024";

export function rentalLead(event) {
  const { context: c, resource: r } = event?.data || {};
  // Quo may classify both the private Sona line and the caller as external.
  const external = c?.participants?.external;
  if (!Array.isArray(external)) return null;
  const numbers = external.filter(number => number !== businessLine);
  if (event?.type !== "call.transcript.completed" || c?.phoneNumberId !== "PNu6eXDs0P" ||
      numbers.length !== 1 || !/^\+\d{8,15}$/.test(numbers[0]) ||
      !r?.callId || r.processingStatus !== "completed" || !Array.isArray(r.dialogue)) return null;

  // Only read the workspace side. Never persist the dialogue or caller's free-form speech.
  const speech = r.dialogue.filter(d => d && (!d.identifier || d.identifier === businessLine ||
    /^sona$/i.test(d.identifier))).map(d => d.content).join(" ").replace(/\s+/g," ");
  if (!/virtual concierge/i.test(speech)) return null;
  const recap = speech.split(/\byour rental request\b/i);
  if (recap.length < 2) return null;
  const fields = recap.at(-1).split(/\b(?:is that (?:all )?(?:correct|right)|does that (?:all )?sound (?:correct|right|good)|did i get (?:that|everything) right)\b/i);
  if (fields.length < 2) return null;
  const parts = fields[0].split(/\b(?:rental dates|delivery city|callback number|call back number|vehicle|name)\b/i)
    .slice(1).map(s => s.replace(/^[‘’“”\s.,:;–-]+|[\s.,:;–-]+$/g,"").replace(/^is\s+/i,""));
  if (!/^\W*name\b.*\bvehicle\b.*\brental dates\b.*\bdelivery city\b/i.test(fields[0]) ||
      parts.length < 4 || parts.length > 5 || parts.some(s => !s || s.length > 95 || /[<>@]|\d{16}/.test(s))) return null;
  const [name,vehicle,dates,city,alternate] = parts;
  const digits = alternate?.replace(/\D/g,"") || "";
  const phone = /^1?\d{10}$/.test(digits) ? "+1"+digits.slice(-10) : numbers[0];
  // Stable primary key makes retries safe even after staff change the lead status.
  const hex = createHash("sha256").update("quo:"+r.callId).digest("hex");
  const id = [hex.slice(0,8),hex.slice(8,12),"5"+hex.slice(13,16),"8"+hex.slice(17,20),hex.slice(20,32)].join("-");
  return { id, name, phone, vehicle, source:"quo-sona", status:"new", notification_status:"skipped",
    message:"Rental dates: "+dates+"\nDelivery city: "+city+"\nSona callback requested. Verify details." };
}

export default async function quo(req,res,write=db) {
  const finish = code => res.status(code).end();
  if (req.method !== "POST") return finish(405);
  const secret = process.env.QUO_WEBHOOK_KEY?.trim();
  if (!secret) return finish(503);
  const { "webhook-id":id, "webhook-timestamp":ts, "webhook-signature":sig } = req.headers;
  if (!id || !sig || !/^\d+$/.test(ts) || Math.abs(Date.now()/1000-Number(ts))>300) return finish(401);
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks);
  const key = Buffer.from(secret.replace(/^whsec_/,""),"base64");
  const mac = createHmac("sha256",key).update(id+"."+ts+".").update(raw).digest();
  if (!String(sig).split(" ").some(entry => {
    const [version,value] = entry.split(",");
    const bytes = Buffer.from(value || "","base64");
    return version==="v1" && bytes.length===mac.length && timingSafeEqual(bytes,mac);
  })) return finish(401);
  let lead;
  try { lead = rentalLead(JSON.parse(raw)); } catch { return finish(400); }
  if (lead) {
    try {
      await write("quote_requests?on_conflict=id",{method:"POST",
        headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(lead)});
    } catch { return finish(503); }
  }
  return finish(204);
}
