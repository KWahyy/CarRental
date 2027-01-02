import { trackOpenAILead } from './openai-tracking.js';
import { currentAttribution } from './lead-attribution.js';
import { trackMetaLead } from "./meta-tracking.js?v=20260909";

const LOCAL_PREVIEW_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0"]);
const PRODUCTION_HOSTS = new Set(["prestigeluxor.com", "www.prestigeluxor.com"]);
const PRODUCTION_QUOTE_ENDPOINT = "https://www.prestigeluxor.com/api/quote";
const QUOTE_REQUEST_TIMEOUT_MS = 20000;

export function quoteEndpoint() {
  return LOCAL_PREVIEW_HOSTS.has(window.location.hostname)
    ? PRODUCTION_QUOTE_ENDPOINT
    : "/api/quote";
}

export async function submitQuoteRequest(payload) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), QUOTE_REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(quoteEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, attribution: currentAttribution() }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("The request took too long. Please try again or call us directly.");
    }
    throw new Error("We could not reach our booking desk. Please try again or call us directly.");
  } finally {
    window.clearTimeout(timeoutId);
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || !result.ok) {
    window.prestigeTrack?.("quote_submit_failed", { form_type: payload.source || payload.requestType || "website_quote", response_status: response.status });
    throw new Error(result.message || "Your request could not be sent.");
  }

  if (result.duplicate) return result;
  if (PRODUCTION_HOSTS.has(window.location.hostname) && typeof window.gtag_report_lead_conversion === "function") {
    window.gtag_report_lead_conversion();
  }
  try { trackOpenAILead(result, payload); } catch { /* Measurement must never interrupt booking. */ }
  try { trackMetaLead(result); } catch { /* Measurement must never interrupt booking. */ }
  window.prestigeTrack?.("quote_submitted", { form_type: payload.source || payload.requestType || "website_quote", vehicle: payload.vehicle || "Vehicle TBD" });

  return result;
}
