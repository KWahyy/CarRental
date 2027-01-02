import { createHash } from "node:crypto";
import quo from "./_quo.js";
import { emailFrame, emailDetails, emailButton } from "./_email-template.js";
import { sendBusinessEmail } from "./_email.js";
import { db } from "./_invoice-core.js";

const MAX_TEXT_LENGTH = 3000;
const QUOTE_NOTIFICATION_EMAIL = "Contact@prestigeluxor.com";

function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

function setCors(req, res) {
  const origin = cleanString(req.headers.origin, 240);
  const allowedOrigins = new Set([
    "https://www.prestigeluxor.com",
    "https://prestigeluxor.com",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
  ]);

  if (allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
}

function cleanString(value, maxLength = MAX_TEXT_LENGTH) {
  return String(value ?? "").trim().slice(0, maxLength);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeHtml(value) {
  return cleanString(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeAddons(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => cleanString(item, 80)).filter(Boolean).slice(0, 12);
}

function attributionSummary(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const labels = {
    source: "Acquisition source",
    channel: "Acquisition channel",
    submission_page: "Submission page",
    previous_page: "Previous page",
    utm_source: "Source",
    utm_medium: "Medium",
    utm_campaign: "Campaign",
    utm_content: "Content",
    utm_term: "Keyword",
    gclid: "GCLID",
    gbraid: "GBRAID",
    wbraid: "WBRAID",
    landing_page: "Landing page",
    first_referrer: "First referrer",
  };
  const summary = Object.entries(labels)
    .map(([key, label]) => value[key] ? `${label}: ${cleanString(value[key], 500)}` : "")
    .filter(Boolean)
    .join("\n");
  const latest = value.latest_touch;
  return [summary, latest && typeof latest === 'object' ? `Latest touch: ${cleanString(latest.source,240)} (${cleanString(latest.channel,80)})\nLatest landing page: ${cleanString(latest.landing_page,500)}` : ''].filter(Boolean).join('\n');
}

function phoneHref(value) {
  const phone = cleanString(value, 80);
  const prefix = phone.startsWith("+") ? "+" : "";
  return `${prefix}${phone.replace(/\D/g, "")}`;
}

function safeWebUrl(value, fallback = "https://www.prestigeluxor.com") {
  try {
    const url = new URL(cleanString(value, 600));
    return ["http:", "https:"].includes(url.protocol) ? escapeHtml(url.href) : fallback;
  } catch {
    return fallback;
  }
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  return JSON.parse(raw);
}

async function insertQuote(payload, req) {
  const { attribution, pageUrl, ...fields } = payload;
  const key = createHash("sha256").update(JSON.stringify([fields,Math.floor(Date.now()/600000)])).digest("hex");
  const rows = await db("quote_requests?on_conflict=submission_key", {
    method: "POST",
    headers: {
      Prefer: "resolution=ignore-duplicates,return=representation",
    },
    body: JSON.stringify({
      submission_key:key, notification_type:payload.requestType, notification_attempts:1,
      retry_after:new Date(Date.now()+300000).toISOString(),
      vehicle_slug:payload.vehicleSlug || null, handoff_method:payload.handoff || null,
      delivery_city:payload.handoff==="pickup"?null:payload.deliveryCity || null,
      name: payload.name,
      phone: payload.phone,
      email: payload.email || null,
      vehicle: payload.vehicle || "Vehicle TBD",
      rental_date: payload.date || null,
      addons: payload.addons,
      message: [payload.insuranceProvider ? `Insurance provider: ${payload.insuranceProvider}` : "", payload.message, attributionSummary(payload.attribution)]
        .filter(Boolean)
        .join("\n\n"),
      source:
        payload.requestType === "availability"
          ? (payload.source === "vehicle-booking" ? "vehicle-booking" : "fleet-availability")
          : payload.requestType === "partner"
            ? "partner-vehicle-review"
            : payload.source || "website",
      page_url: payload.pageUrl || null,
      user_agent: cleanString(req.headers["user-agent"], 600),
      notification_status: "pending",
    }),
  });
  if (Array.isArray(rows) && !rows.length) {
    const [prior] = await db("quote_requests?submission_key=eq."+key+"&select=id,notification_status");
    if (prior) return {...prior, duplicate:true};
  }
  const quote = Array.isArray(rows) ? rows[0] : rows;
  if (!quote?.id) throw new Error("The CRM did not return a saved quote request.");
  return quote;
}

async function updateQuoteNotification(id, status, errorMessage = "", attempt=1) {
  if (!id) return;
  await db(`quote_requests?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      retry_after:status==="sent" || attempt>=5 ? null : new Date(Date.now()+300000*attempt).toISOString(),
      notification_status: status,
      notification_error: errorMessage ? cleanString(errorMessage, 600) : null,
    }),
  }).catch(() => {});
}

export function quoteEmailHtml(payload) {
  const label = payload.requestType === "partner" ? "New owner application" : payload.requestType === "wedding" ? "New wedding inquiry" : payload.requestType === "availability" ? "New availability request" : "New quote request";
  return emailFrame({label, title: "A new request is here.",
    intro: `${payload.name || "A customer"} is ready to plan their next drive. Review the details and get in touch.`,
    preheader: `${label}: ${payload.vehicle || "Vehicle to be confirmed"}`,
    content: emailDetails([["Requested vehicle",payload.vehicle || "To be confirmed"],["Rental date",payload.date || "To be confirmed"]])
      + emailButton("Call customer", `tel:${phoneHref(payload.phone)}`)
      + (payload.email ? emailButton("Reply by email",`mailto:${payload.email}`,true) : "")
      + `<div style="height:24px"></div>`
      + emailDetails([["Customer",payload.name],["Phone",payload.phone],["Email",payload.email || "Not provided"],
        ...(payload.requestType === "wedding" ? [["Insurance",payload.insuranceProvider || "Reviewed during booking approval"]] : []),
        ["Requested extras",payload.addons?.length ? payload.addons.join(", ") : "None selected"],
        ["Customer message",payload.message || "No message included."],["Source",payload.source || "Website"]])
      + emailButton("View source page",safeWebUrl(payload.pageUrl),true)
  });
}

function quoteEmailText(payload) {
  const isAvailability = payload.requestType === "availability";
  const isPartner = payload.requestType === "partner";
  const isWedding = payload.requestType === "wedding";
  return [
    isPartner ? "New Prestige Luxor owner application" : isAvailability ? "New Prestige Luxor availability check" : isWedding ? "New Prestige Luxor wedding inquiry" : "New Prestige Luxor quote request",
    `Request type: ${isPartner ? "Owner vehicle review" : isAvailability ? "Manual availability check" : isWedding ? "Wedding transportation inquiry" : "Full quote"}`,
    `Name: ${payload.name}`,
    `Phone: ${payload.phone}`,
    `Email: ${payload.email || "Not provided"}`,
    `Vehicle: ${payload.vehicle || "Vehicle TBD"}`,
    `Rental date: ${payload.date || "Date TBD"}`,
    ...(isWedding ? [`Insurance provider: ${payload.insuranceProvider || "Reviewed during booking approval"}`] : []),
    `Add-ons: ${payload.addons.length ? payload.addons.join(", ") : "None selected"}`,
    `Message: ${payload.message || "No message included."}`,
  ].join("\n");
}

async function sendOwnerEmail(payload,id) {
  return sendBusinessEmail({
    to: [QUOTE_NOTIFICATION_EMAIL],
    reply_to: payload.email || undefined,
    subject: `${payload.requestType === "partner" ? "Owner application" : payload.requestType === "availability" ? "Availability check" : payload.requestType === "wedding" ? "Wedding inquiry" : "New quote request"}: ${payload.vehicle || "Vehicle TBD"}`,
    html: quoteEmailHtml(payload),
    text: quoteEmailText(payload),
  },{idempotencyKey:"lead-"+id});
}

async function notify(row) {
  const payload = {...row,requestType:row.notification_type,pageUrl:row.page_url,date:row.rental_date,
    addons:row.addons||[], insuranceProvider:row.message?.match(/^Insurance provider: (.+)/)?.[1]};
  try {
    await sendOwnerEmail(payload,row.id);
    await updateQuoteNotification(row.id,"sent");
    return "sent";
  } catch {
    await updateQuoteNotification(row.id,"failed","Owner notification failed. Check mail delivery.",row.notification_attempts);
    return "failed";
  }
}

export async function retryNotifications(req,res) {
  // Only the digest of the GitHub Actions credential is stored here.
  const auth = req.headers.authorization || "";
  const scheduled = createHash("sha256").update(auth).digest("hex") === "81bd35f03957ae16d5cc61e77100eec12a6198858892e4c1c3971725d53a796d";
  const vercel = process.env.CRON_SECRET && auth === "Bearer " + process.env.CRON_SECRET;
  if (req.method !== "GET" || !(scheduled || vercel))
    return json(res,401,{ok:false});
  const rows = await db("rpc/claim_lead_notifications",{method:"POST",body:"{}"});
  const results = await Promise.all(rows.map(notify));
  return json(res,200,{processed:rows.length,failed:results.filter(s=>s==="failed").length});
}

export default async function handler(req, res) {
  if (req.query?.integration === "retry") return retryNotifications(req,res);
  if (req.query?.integration === "quo") return quo(req, res);
  setCors(req, res);
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { ok: false, message: "Method not allowed." });
  }

  try {
    const body = await readBody(req);
    if (cleanString(body.company, 200)) {
      return json(res, 200, { ok: true });
    }

    const requestedType = cleanString(body.requestType, 40);
    const payload = {
      requestType: ["availability", "partner", "wedding"].includes(requestedType) ? requestedType : "quote",
      source: cleanString(body.source, 80),
      name: cleanString(body.name, 120),
      phone: cleanString(body.phone, 80),
      email: cleanString(body.email, 180).toLowerCase(),
      insuranceProvider: cleanString(body.insuranceProvider, 180),
      vehicle: cleanString(body.vehicle, 180),
      vehicleSlug: cleanString(body.vehicleSlug,150),
      handoff:["pickup","delivery"].includes(body.handoff)?body.handoff:"",
      deliveryCity:cleanString(body.deliveryCity,120),
      date: cleanString(body.date, 40),
      message: cleanString(body.message, MAX_TEXT_LENGTH),
      addons: normalizeAddons(body.addons),
      pageUrl: cleanString(body.pageUrl, 600),
      attribution: body.attribution,
    };

    if (!payload.name || !payload.phone) {
      return json(res, 400, { ok: false, message: "Name and phone are required." });
    }

    if (payload.source === "google-ads-landing-page" && !payload.email) {
      return json(res, 400, { ok: false, message: "Email is required for campaign requests." });
    }

    if (payload.email && !isEmail(payload.email)) {
      return json(res, 400, { ok: false, message: "Use a valid email address." });
    }

    const quote = await insertQuote(payload, req).catch(()=>null);
    if (!quote) {
      return json(res, 503, {
        ok: false,
        message: "We could not save this request in the CRM. Please try again or call or text us directly.",
      });
    }

    const notification = quote.duplicate ? quote.notification_status : await notify(quote);
    return json(res, 200, {
      ok: true,
      duplicate:Boolean(quote.duplicate),
      id: quote.id,
      saved: Boolean(quote),
      notification,
    });
  } catch (error) {
    return json(res, 500, {
      ok: false,
      message: "We could not save this request. Please call or text us directly.",
      detail: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
}
