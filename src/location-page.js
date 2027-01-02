import { leadEstimate, rentalEstimate, estimateNote } from './rental-estimate.js';
import { fleet } from './live-fleet.js';
import { setDeliveryArea, isRegion } from './rental-search.js';
import { trackNewportDateClick } from "./newport-click.js";
const newportDates = document.querySelector("[data-newport-evo-dates]");
if (newportDates) {
  newportDates.addEventListener("click", trackNewportDateClick);
  newportDates.addEventListener("auxclick", trackNewportDateClick);
}
import { showBookingReceipt } from './booking-receipt.js';
import { submitQuoteRequest } from "./quote-api.js?v=lead-conversion-20260906";

function localDateValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function track(eventName, properties = {}) {
  if (typeof window.prestigeTrack === "function") {
    window.prestigeTrack(eventName, properties);
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...properties });
  if (typeof window.gtag === "function") window.gtag("event", eventName, properties);
}

for (const form of document.querySelectorAll("[data-location-quote]")) {
  const status = form.querySelector("[data-location-quote-status]");
  const submit = form.querySelector("button[type='submit']");
  const pickupDate = form.elements.date;
  const returnDate = form.elements.returnDate;
  const locationSlug = form.dataset.locationSlug || "location";
  const locationName = form.dataset.locationName || "Southern California";
  if (isRegion(locationName)) setDeliveryArea(form,locationName);
  const estimate=document.createElement('div');
  estimate.className='location-form-wide';
  estimate.setAttribute('aria-live','polite');
  form.elements.vehicle.closest('label').after(estimate);
  function updateEstimate() {
    const slug=form.elements.vehicle.selectedOptions[0]?.dataset.carSlug;
    const car=fleet.find(item=>item.slug===slug);
    estimate.hidden=!(car && pickupDate.value && returnDate.value);
    estimate.textContent=estimate.hidden?'':rentalEstimate(car,pickupDate.value,returnDate.value)+'. '+estimateNote;
  }
  form.addEventListener('change',updateEstimate);
  form.addEventListener('reset',()=>queueMicrotask(updateEstimate));
  updateEstimate();
  let started = false;

  for (const link of document.querySelectorAll("[data-location-vehicle]")) {
    link.addEventListener("click", () => {
      const select = form.elements.vehicle;
      const requested = link.dataset.locationVehicle;
      if (![...select.options].some(option => option.value === requested)) return;
      select.value = requested;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      track("location_vehicle_selected", { location_slug: locationSlug, vehicle: requested });
    });
  }

  if (pickupDate) pickupDate.min = localDateValue();
  if (returnDate) returnDate.min = localDateValue();
  pickupDate?.addEventListener("change", () => {
    if (!returnDate) return;
    returnDate.min = pickupDate.value || localDateValue();
    if (returnDate.value && returnDate.value < returnDate.min) returnDate.value = returnDate.min;
  });

  form.addEventListener("focusin", () => {
    if (started) return;
    started = true;
    track("quote_started", { form_type: "location_quote", location_slug: locationSlug });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const vehicle = String(data.get("vehicle") || "Vehicle recommendation requested");
    const returnValue = String(data.get("returnDate") || "Not provided");
    const deliveryLocation = String(data.get("deliveryLocation") || "Not provided");
    const notes = String(data.get("message") || "");
    const payload = {
      source: `location-page-${locationSlug}`,
      name: data.get("name") || "",
      phone: data.get("phone") || "",
      email: data.get("email") || "",
      date: data.get("date") || "",
      vehicle,
      addons: [],
      message: [leadEstimate(fleet.find(item=>item.slug===form.elements.vehicle.selectedOptions[0]?.dataset.carSlug),data.get('date'),data.get('returnDate')), `Service area: ${locationName}`, `Return date: ${returnValue}`, `Delivery city or ZIP: ${deliveryLocation}`, notes].filter(Boolean).join("\n"),
      company: data.get("company") || "",
      pageUrl: window.location.href,
    };

    submit.disabled = true;
    submit.textContent = "Sending request...";
    form.setAttribute("aria-busy", "true");
    status.dataset.tone = "";
    status.textContent = "Saving your private availability request...";
    track("quote_submit_attempted", { form_type: "location_quote", location_slug: locationSlug, vehicle });

    try {
      const result = await submitQuoteRequest(payload);
      status.dataset.tone = "success";
      showBookingReceipt(status, payload, result.id);
      track("location_quote_confirmation_shown", { location_slug: locationSlug, vehicle });
      form.reset();
      if (pickupDate) pickupDate.min = localDateValue();
      if (returnDate) returnDate.min = localDateValue();
    } catch (error) {
      status.dataset.tone = "error";
      status.textContent = error?.message || "We could not save this request. Please call or text the concierge.";
      track("quote_submit_failed", { form_type: "location_quote", location_slug: locationSlug });
    } finally {
      submit.disabled = status.dataset.tone === "success";
      submit.textContent = status.dataset.tone === "success" ? "Request received" : "Request booking";
      form.removeAttribute("aria-busy");
    }
  });
}
