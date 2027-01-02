import {leadEstimate} from './rental-estimate.js';
import { relatedRentals } from './rental-planning.js';
import { initBookingDialog } from './booking-dialog.js';
import { showBookingReceipt } from './booking-receipt.js';
import { vehicleRentalInfoMarkup } from './vehicle-rental-info.js';
import { applyTripToForm } from "./rental-search.js";
import { vehicleShellMarkup } from "./vehicle-shell.js";
import { fleet, formatPrice, getVehicle, isPublicRendered } from "./live-fleet.js";
import {
  cacheSafeFleetImageUrl,
  fleetImageSources,
  galleryImageSources,
  galleryPreviewPosition,
  fleetPictureMarkup,
  isSupabaseFleetConfigured,
  loadMonthlySpecialFromSupabase,
  recordFleetEvent,
} from "./supabase-fleet.js?v=product-image-quality-20260901";
import { submitQuoteRequest } from "./quote-api.js?v=lead-conversion-20260906";
import { enhanceHuracanProduct } from "./huracan-product.js?v=20260909";
import {
  accelerationForVehicle,
  exteriorForVehicle,
  vehicleListingDisclosure,
  applyVehicleFactVisibility,
  bodyTypeForVehicle,
  engineForVehicle,
  overviewDetails, publicVehicleDetails,
  galleryDescription, publicVehicleSummary,
  seatsForVehicle,
  vehicleSeoDescription,
  vehicleSeoSectionMarkup,
  vehicleSeoTitle,
  vehicleYear,
} from "./vehicle-content.js?v=vehicle-seo-20260901";

document.body.classList.add("site-theme");

const slug = document.body.hasAttribute('data-booking-page') ? new URLSearchParams(location.search).get('vehicle') : document.body.dataset.vehicleSlug;
const vehicleFleet = fleet.slice();
const car = vehicleFleet.find((item) => item.slug === slug) || getVehicle(slug);

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function currentSpecialMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function monthlyFallbackSlugs(source, month) {
  if (!source.length) return [];
  const seed = Number(month.replace("-", ""));
  const start = seed % source.length;
  return Array.from({ length: Math.min(2, source.length) }, (_, index) => source[(start + index) % source.length].slug);
}

async function hydrateMonthlySpecialPrice() {
  if (!car) return;
  const month = currentSpecialMonth();
  let configuredSpecial = null;
  try {
    configuredSpecial = isSupabaseFleetConfigured ? await loadMonthlySpecialFromSupabase(month) : null;
  } catch (error) {
    console.warn("Could not hydrate vehicle monthly-special pricing:", error);
  }
  const activeSlugs = new Set(vehicleFleet.map((vehicle) => vehicle.slug));
  const configuredSlugs = Array.isArray(configuredSpecial?.car_slugs)
    ? configuredSpecial.car_slugs.filter((vehicleSlug) => activeSlugs.has(vehicleSlug)).slice(0, 2)
    : [];
  const specialSlugs = isSupabaseFleetConfigured ? configuredSlugs : monthlyFallbackSlugs(vehicleFleet, month);
  if (!specialSlugs.includes(slug)) return;

  const originalRate = Math.max(Number(car.price || 0), 0);
  const discountedRate = Math.round(originalRate * 0.9);
  document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
    try {
      const data = JSON.parse(script.textContent);
      const entity = data["@graph"]?.find(item => item.offers && item.url?.endsWith(`/cars/${slug}`));
      if (!entity) return;
      entity.offers.price = discountedRate;
      if (entity.offers.priceSpecification) entity.offers.priceSpecification.price = discountedRate;
      script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
    } catch { /* Leave unrelated structured data unchanged. */ }
  });
  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(`${month}-02T12:00:00`));

  document.querySelectorAll("[data-vehicle-price]").forEach((price) => {
    price.classList.add("vehicle-special-price");
    price.setAttribute("aria-label", `${monthLabel} special: 10% off, ${formatPrice(discountedRate)} per day, regularly ${formatPrice(originalRate)} per day`);
    price.innerHTML = `
      <span class="vehicle-special-label">${escapeHtml(monthLabel)} special · 10% off</span>
      <span class="vehicle-special-values" aria-hidden="true">
        <del>${escapeHtml(formatPrice(originalRate))}</del>
        <b>${escapeHtml(formatPrice(discountedRate))}</b>
        <small>/day</small>
      </span>
    `;
  });
}

function ensureVehicleShell() {
  const page = document.querySelector("[data-vehicle-page]");
  if (!page || page.querySelector(".vehicle-private-page")) return;
  const staticSeo = page.querySelector("[data-vehicle-seo]");
  const hasStaticSeo = Boolean(staticSeo);
  staticSeo?.remove();
  page.innerHTML = vehicleShellMarkup(hasStaticSeo ? "" : vehicleSeoMarkup(car), car);
  if (staticSeo) {
    const relatedSection = page.querySelector(".vehicle-product-related");
    relatedSection?.before(staticSeo);
  }
}

function setVehicleIndexing(isActive) {
  let robots = document.querySelector("meta[name='robots']");
  if (!robots) {
    robots = document.createElement("meta");
    robots.name = "robots";
    document.head.append(robots);
  }
  robots.content = isActive ? "index, follow" : "noindex, follow";
}

function setText(selector, value) {
  const node = document.querySelector(selector);
  if (node) node.textContent = value;
}

function setTextAll(selector, value) {
  document.querySelectorAll(selector).forEach((node) => {
    node.textContent = value;
  });
}

function setAttr(selector, attribute, value) {
  const node = document.querySelector(selector);
  if (node) node.setAttribute(attribute, value);
}

function rateFromTag(tag, basePrice) {
  const match = String(tag || "").match(/^\$([\d,]+)(?:\.00)?\s+([^$]+)$/);
  if (!match) return null;
  const multiDayPrice = Number(match[1].replaceAll(",", ""));
  const dailyPrice = Number(basePrice);
  if (!Number.isFinite(multiDayPrice) || !Number.isFinite(dailyPrice) || dailyPrice <= 0) return null;
  const discount = Math.max(0, Math.round(((dailyPrice - multiDayPrice) / dailyPrice) * 100));
  return {
    discount,
    label: match[2],
  };
}

function vehicleSeoMarkup(vehicle) {
  return vehicleSeoSectionMarkup(vehicle, { formatPrice, escapeHtml });
}

function listingGallery(vehicle) {
  return [...new Set([...(vehicle.gallery || []), vehicle.image].filter(Boolean))]
    .map((image) => cacheSafeFleetImageUrl(image, vehicle.updatedAt || vehicle.updated_at));
}

function renderGallery(gallery) {
  const mainImage = document.querySelector("[data-gallery-main]");
  const mainSource = document.querySelector("[data-gallery-source]");
  const galleryThumbs = document.querySelector("[data-gallery-thumbs]");
  const previousButton = document.querySelector("[data-gallery-prev]");
  const nextButton = document.querySelector("[data-gallery-next]");
  const galleryCount = document.querySelector("[data-gallery-count]");
  const galleryDots = document.querySelector("[data-gallery-dots]");
  const galleryStage = mainImage?.closest(".vehicle-gallery-stage");
  const dialog = document.querySelector('[data-gallery-dialog]');
  const dialogImage = dialog?.querySelector('[data-lightbox-image]');
  const openButton = document.querySelector('[data-gallery-open]');
  const photoTotal = document.querySelector('[data-gallery-total]');
  if (!mainImage || !galleryStage || galleryStage.hasAttribute('data-gallery-ready')) return;
  galleryStage.setAttribute('data-gallery-ready', '');
  if (photoTotal) photoTotal.textContent = `${gallery.length} photos`;
  let restoreFocus = null;
  let previousOverflow = '';
  let activeIndex = 0;
  let previewIndex = isPublicRendered && mainImage.hasAttribute('src') ? 0 : -1;
  let lightboxIndex = -1;
  const updatedAt = car.updatedAt || car.updated_at;

  // Prepare one adjacent image at the same resolution as the visible gallery.
  let nextPhoto, direction = 1;
  function prepareNext() {
    if (gallery.length < 2 || navigator.connection?.saveData || document.hidden) return;
    const url = gallery[(activeIndex + direction + gallery.length) % gallery.length];
    const { srcset, sizes, fallback } = galleryImageSources(url, updatedAt);
    if (nextPhoto?.srcset === srcset) return;
    nextPhoto = new Image();
    nextPhoto.fetchPriority = 'low';
    if (sizes) nextPhoto.sizes = sizes;
    nextPhoto.srcset = srcset;
    nextPhoto.src = fallback;
    nextPhoto.decode().catch(() => {});
  }
  mainImage.addEventListener('load', prepareNext);
  dialogImage?.addEventListener('load', prepareNext);
  if (mainImage.complete && mainImage.naturalWidth) prepareNext();

  async function updatePreview() {
    if (activeIndex === previewIndex || !gallery.length) return;
    previewIndex = activeIndex;
    const url = gallery[activeIndex];
    const previewPosition = galleryPreviewPosition(url);
    const { fallback, srcset, sizes, type } = galleryImageSources(url, updatedAt);
    // Leave the current image in place until its replacement is paintable.
    if (mainImage.naturalWidth) {
      const requested = activeIndex;
      const pending = nextPhoto?.srcset === srcset ? nextPhoto : new Image();
      pending.fetchPriority = 'high';
      if (!pending.srcset) {
        if (sizes) pending.sizes = sizes;
        pending.srcset = srcset;
        pending.src = fallback;
      }
      try { await pending.decode(); } catch { /* Let the picture fallback handle errors. */ }
      if (requested !== activeIndex) return;
    }
    mainImage.dataset.galleryCrop = String(Boolean(previewPosition));
    mainImage.style.objectPosition = previewPosition || '50% 50%';
    if (mainSource) {
      if (type) mainSource.type = type;
      else mainSource.removeAttribute('type');
      if (sizes) mainSource.sizes = sizes;
      else mainSource.removeAttribute('sizes');
      mainSource.srcset = srcset;
    }
    mainImage.alt = galleryDescription(car,url,activeIndex);
    mainImage.src = fallback;
    const shown = activeIndex;
    if (mainImage.decode && mainImage.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mainImage.decode().then(() => {
        if (shown === activeIndex) mainImage.animate([{opacity:.72},{opacity:1}], {duration:240,easing:'ease-out'});
      }).catch(() => {});
    }
  }

  const useOriginalPhoto = () => mainSource?.removeAttribute('srcset');
  mainImage.addEventListener('error', useOriginalPhoto);
  // The server-rendered cover can finish loading before hydration attaches the listener.
  if (mainImage.currentSrc && mainImage.complete && !mainImage.naturalWidth) useOriginalPhoto();

  function updateDialog() {
    if (!dialog?.open || !gallery.length || activeIndex === lightboxIndex) return;
    lightboxIndex = activeIndex;
    const url = gallery[activeIndex];
    dialogImage.src = fleetImageSources(url, { width: 1600, height: null, quality: 85, updatedAt }).optimized;
    dialogImage.alt = galleryDescription(car,url,activeIndex);
    dialog.querySelector('[data-lightbox-count]').textContent = `${activeIndex + 1} / ${gallery.length}`;
    dialog.querySelector('[data-lightbox-original]').href = url;
  }
  dialogImage?.addEventListener('error', () => {
    const original = gallery[lightboxIndex];
    if (original && dialogImage.getAttribute('src') !== original) dialogImage.src = original;
  });
  openButton?.addEventListener('click', () => {
    restoreFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    dialog.querySelector('h2').textContent = car.name;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    updateDialog();
  });
  dialog?.querySelector('[data-gallery-close]').addEventListener('click', () => dialog.close());
  dialog?.addEventListener('close', () => {
    updatePreview();
    document.body.style.overflow = previousOverflow;
    restoreFocus?.focus({ preventScroll: true });
  });
  dialog?.addEventListener('click', event => {if(event.target === dialog) dialog.close();});
  dialog?.addEventListener('keydown', event => {
    if(event.key === 'ArrowRight' || event.key === 'ArrowLeft') {event.preventDefault();setActiveImage(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));}
  });
  dialog?.querySelector('[data-lightbox-prev]').addEventListener('click', () => setActiveImage(activeIndex - 1));
  dialog?.querySelector('[data-lightbox-next]').addEventListener('click', () => setActiveImage(activeIndex + 1));
  dialog?.querySelectorAll('[data-lightbox-prev],[data-lightbox-next]').forEach(button => button.hidden = gallery.length < 2);
  let dialogTouch = null;
  dialogImage?.addEventListener('touchstart', event => {const t=event.touches[0];dialogTouch={x:t.clientX,y:t.clientY};}, {passive:true});
  dialogImage?.addEventListener('touchend', event => {
    if(!dialogTouch)return;const t=event.changedTouches[0],dx=t.clientX-dialogTouch.x,dy=t.clientY-dialogTouch.y;dialogTouch=null;
    if(Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy))setActiveImage(activeIndex+(dx<0?1:-1));
  }, {passive:true});
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerOffsetX = 0;
  let activePointerId = null;
  let isHorizontalSwipe = false;

  function setActiveImage(index) {
    if (!gallery.length) return;
    if (index !== activeIndex) direction = index > activeIndex ? 1 : -1;
    activeIndex = (index + gallery.length) % gallery.length;
    if (dialog?.open) updateDialog();
    else updatePreview();
    prepareNext();
    if (galleryCount) galleryCount.textContent = `${activeIndex + 1} / ${gallery.length}`;
    galleryDots?.querySelectorAll("button").forEach((dot, dotIndex) => {
      dot.classList.toggle("active", dotIndex === activeIndex);
      dot.setAttribute("aria-pressed", String(dotIndex === activeIndex));
      if(dotIndex === activeIndex) galleryDots.scrollTo({left:dot.offsetLeft - galleryDots.offsetLeft - (galleryDots.clientWidth-dot.clientWidth)/2,behavior:"auto"});
    });
    document.querySelectorAll("[data-gallery-image]").forEach((button) => {
      const active = Number(button.dataset.galleryIndex) === activeIndex;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
      if (active && galleryThumbs) galleryThumbs.scrollTo({left:button.offsetLeft - galleryThumbs.offsetLeft - (galleryThumbs.clientWidth - button.clientWidth) / 2, behavior:"auto"});
    });
  }

  mainImage.draggable = false;
  mainImage.loading = 'eager';
  updatePreview();

  if (galleryThumbs && !isPublicRendered) {
    galleryThumbs.innerHTML = gallery
      .map(
        (image, index) => `
          <button class="vehicle-side-thumb ${index === 0 ? "active" : ""}" type="button" data-gallery-image="${escapeHtml(image)}" data-gallery-index="${index}" aria-pressed="${index === 0}" aria-label="Show photo ${index + 1} of ${escapeHtml(car.name)}">
            ${fleetPictureMarkup(image, { alt: "", width: 360, height: 240, quality: 78, updatedAt: car.updatedAt || car.updated_at, loading: "lazy" })}
          </button>
        `,
      )
      .join("");
  }
  if (galleryDots && !isPublicRendered) galleryDots.innerHTML = gallery.map((_, index) => `<button type="button" class="${index === 0 ? "active" : ""}" data-gallery-dot="${index}" aria-label="Show photo ${index + 1}" aria-pressed="${index === 0}"></button>`).join("");


  galleryDots?.querySelectorAll("[data-gallery-dot]").forEach(button => button.addEventListener("click", () => setActiveImage(Number(button.dataset.galleryDot))));

  galleryStage.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !gallery.length) return;
    const steps = { ArrowLeft: activeIndex - 1, ArrowRight: activeIndex + 1, Home: 0, End: gallery.length - 1 };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    setActiveImage(steps[event.key]);
    if (event.target.closest('[data-gallery-dot]')) {
      galleryDots.querySelector(`[data-gallery-dot="${activeIndex}"]`).focus({ preventScroll: true });
    }
  });

  document.querySelectorAll("[data-gallery-image]").forEach((button) => {
    button.addEventListener("click", () => setActiveImage(Number(button.dataset.galleryIndex)));
  });

  [previousButton, nextButton].forEach((button) => {
    if (!button) return;
    button.hidden = gallery.length < 2;
  });

  if (previousButton) previousButton.onclick = () => setActiveImage(activeIndex - 1);
  if (nextButton) nextButton.onclick = () => setActiveImage(activeIndex + 1);

  if (galleryStage && mainImage && gallery.length > 1) {
    galleryStage.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.target.closest("button, a")) return;
      activePointerId = event.pointerId;
      pointerStartX = event.clientX;
      pointerStartY = event.clientY;
      pointerOffsetX = 0;
      isHorizontalSwipe = false;
      galleryStage.classList.add("is-touching");
      galleryStage.setPointerCapture?.(event.pointerId);
    });

    galleryStage.addEventListener("pointermove", (event) => {
      if (event.pointerId !== activePointerId) return;
      const deltaX = event.clientX - pointerStartX;
      const deltaY = event.clientY - pointerStartY;
      if (!isHorizontalSwipe && Math.abs(deltaX) > 8) isHorizontalSwipe = Math.abs(deltaX) > Math.abs(deltaY);
      if (!isHorizontalSwipe) return;
      event.preventDefault();
      pointerOffsetX = deltaX;
      mainImage.style.transform = `translate3d(${deltaX * 0.38}px, 0, 0) scale(1.015)`;
      mainImage.style.opacity = String(Math.max(0.64, 1 - Math.abs(deltaX) / 500));
    });

    const finishSwipe = (event) => {
      if (event.pointerId !== activePointerId) return;
      galleryStage.releasePointerCapture?.(event.pointerId);
      activePointerId = null;
      galleryStage.classList.remove("is-touching");
      mainImage.style.removeProperty("transform");
      mainImage.style.removeProperty("opacity");
      if (event.type !== 'pointercancel' && isHorizontalSwipe && Math.abs(pointerOffsetX) >= 42) {
        galleryStage.classList.add("is-settling");
        setActiveImage(activeIndex + (pointerOffsetX < 0 ? 1 : -1));
        window.setTimeout(() => galleryStage.classList.remove("is-settling"), 260);
      }
      pointerOffsetX = 0;
      isHorizontalSwipe = false;
    };

    galleryStage.addEventListener("pointerup", finishSwipe);
    galleryStage.addEventListener("pointercancel", finishSwipe);
  }
}

function localDateTimeValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function bindVehicleRequestForm() {
  const form = document.querySelector("[data-vehicle-request-form]");
  if (!form || form.dataset.bound === "true") return;
  form.dataset.bound = "true";
  const status = form.querySelector("[data-vehicle-request-status]");
  const pickup = form.elements.date;
  const returnDate = form.elements.returnDate;
  const continueButton = form.querySelector("[data-request-continue]");
  const backButton = form.querySelector("[data-request-back]");
  const detailsStep = form.querySelector("[data-request-step='details']");
  const dateFields = [pickup, returnDate].filter(Boolean);
  if (!document.body.hasAttribute("data-booking-page")) dateFields.push(form.elements.deliveryLocation);
  pickup.min = localDateTimeValue();
  applyTripToForm(form);
  [pickup, returnDate].filter(Boolean).forEach(field => {
    const syncDatePlaceholder = () => field.toggleAttribute("data-has-value", Boolean(field.value));
    field.addEventListener("input", syncDatePlaceholder);
    field.addEventListener("change", syncDatePlaceholder);
    form.addEventListener("reset", () => window.setTimeout(syncDatePlaceholder, 0));
    syncDatePlaceholder();
  });
  const syncReturnDate = () => {
    if (!returnDate) return;
    returnDate.min = pickup.value || pickup.min;
    returnDate.setCustomValidity(returnDate.value && pickup.value && (pickup.type === "date" ? returnDate.value < pickup.value : returnDate.value <= pickup.value) ? "Return must be after pickup." : "");
  };
  form.addEventListener("change", syncReturnDate);
  pickup.addEventListener("change", syncReturnDate);
  returnDate?.addEventListener("change", syncReturnDate);
  syncReturnDate();

  continueButton?.addEventListener("click", () => {
    const invalidField = dateFields.find((field) => !field.checkValidity());
    if (invalidField) {
      invalidField.reportValidity();
      invalidField.focus({ preventScroll: true });
      return;
    }
    form.classList.add("show-details");
    if (!form.closest(".booking-page-layout")) detailsStep?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    window.setTimeout(() => form.elements.name?.focus({ preventScroll: true }), 220);
  });

  backButton?.addEventListener("click", () => {
    form.classList.remove("show-details");
    (form.querySelector('.trip-days button[aria-pressed="true"]') || form.querySelector('.trip-days button:enabled') || pickup).focus({ preventScroll: true });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    syncReturnDate();
    if (!form.reportValidity()) return;
    const submit = form.querySelector("button[type='submit']");
    const data = new FormData(form);
    const alternatives = Boolean(data.get("alternatives"));
    const payload = {
      requestType: "availability",
      source: "vehicle-booking",
      vehicleSlug:slug, handoff:data.get("handoff"),
      deliveryCity:data.get("handoff")==="pickup" ? "" : data.get("deliveryLocation"),
      name: data.get("name") || "",
      phone: data.get("phone") || "",
      email: data.get("email") || "",
      insuranceProvider: "",
      date: data.get("date") || "",
      vehicle: car?.name || data.get("vehicle") || "Vehicle request",
      addons: alternatives ? ["Similar options approved"] : [],
      message: [
        leadEstimate(car,data.get("date"),data.get("returnDate")),
        "Reservation request — pending team confirmation.",
        `Return date: ${data.get("returnDate") || "Not decided yet"}`,
        ...(data.get('handoff') ? ['Handoff: ' + (data.get('handoff') === 'pickup' ? 'Irvine pickup by appointment' : 'Delivery')] : []),
        ...(form.dataset.region && data.get('handoff') !== 'pickup' ? ['Service area: '+form.dataset.region] : []),
        data.get("handoff")!=="pickup" && `Delivery city or ZIP: ${data.get("deliveryLocation") || "Not provided"}`,
        `Similar options approved: ${alternatives ? "Yes" : "No"}`,
      ].filter(Boolean).join("\n"),
      company: data.get("company") || "",
      pageUrl: window.location.href,
    };

    submit.disabled = true;
    submit.firstChild.textContent = "Sending request ";
    status.dataset.tone = "";
    status.textContent = "Submitting your booking request...";
    try {
      const result = await submitQuoteRequest(payload);
      status.dataset.tone = "success";
      showBookingReceipt(status, payload, result.id);
      submit.firstChild.textContent = "Request received ";
      void recordFleetEvent("availability_success", { carSlug: slug, metadata: { vehicle: payload.vehicle } });
    } catch (error) {
      status.dataset.tone = "error";
      status.textContent = error.message || "Please call us directly to request this vehicle.";
      submit.firstChild.textContent = "Request booking ";
    } finally {
      submit.disabled = status.dataset.tone === "success";
    }
  });
}


function renderVehicle() {
  if (!slug && document.body.hasAttribute('data-booking-page')) {
    const page = document.querySelector('[data-vehicle-page]');
    page.innerHTML = `<section class="vehicle-empty booking-choice">
      <p class="eyebrow">Reservation</p><h1>Choose your car</h1>
      <form><label for="booking-car">Make and model</label>
      <select id="booking-car" required><option value="">Select a vehicle</option></select>
      <button class="primary-button" type="submit">Continue</button></form>
      <a href="/fleet">Browse the fleet →</a></section>`;
    const select = page.querySelector('select');
    for (const item of [...vehicleFleet].sort((a,b)=>a.name.localeCompare(b.name))) {
      select.add(new Option(item.name + ' · ' + formatPrice(item.price) + '/day', item.slug));
    }
    page.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      const target = new URL(location.href);
      target.searchParams.set('vehicle', select.value);
      location.assign(target);
    });
    return;
  }
  ensureVehicleShell();
  if (!car) {
    document.querySelector("[data-vehicle-page]").innerHTML = `
      <section class="vehicle-empty">
        <p class="eyebrow">Vehicle not found</p>
        <h1>This car page is not available.</h1>
        <a class="primary-button" href="/fleet">Back to fleet</a>
      </section>
    `;
    return;
  }


  document.title = vehicleSeoTitle(car);
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.content = vehicleSeoDescription(car, formatPrice);
  setText("[data-vehicle-year]", vehicleYear(car));
  setText("[data-vehicle-category]", car.categoryLabel);
  const vehicleTitle = car.name.replace(/^\d{4}\s+/, "");
  const vehicleTitleNode = document.querySelector("[data-vehicle-title]");
  if (vehicleTitleNode) {
    if (slug === "2022-lamborghini-huracan") {
      vehicleTitleNode.innerHTML = `<span>Huracán EVO</span><em>Spyder.</em>`;
      vehicleTitleNode.setAttribute("aria-label", "Lamborghini Huracán EVO Spyder");
    } else {
      vehicleTitleNode.textContent = vehicleTitle;
    }
    vehicleTitleNode.classList.toggle("vehicle-title-long", vehicleTitle.length > 18);
    vehicleTitleNode.classList.toggle("vehicle-title-extra-long", vehicleTitle.length > 28);
  }
  setText("[data-vehicle-summary]", publicVehicleSummary(car));
  setTextAll("[data-vehicle-price]", `${formatPrice(car.price)}/day`);
  setText("[data-vehicle-mileage]", car.mileage);
  setText("[data-vehicle-mileage-short]", String(car.mileage || "100").match(/\d+/)?.[0] || "100");
  setText("[data-vehicle-color]", exteriorForVehicle(car));
  setText("[data-vehicle-make]", car.make);
  setText("[data-vehicle-model]", car.model);
  setText("[data-vehicle-engine]", engineForVehicle(car));
  setText("[data-vehicle-seats]", seatsForVehicle(car).replace(/ seats$/,""));
  setText("[data-vehicle-acceleration]", accelerationForVehicle(car));
  setText("[data-vehicle-type]", bodyTypeForVehicle(car));
  setText("[data-vehicle-listing-disclosure]", vehicleListingDisclosure(car));
  applyVehicleFactVisibility(document);
  setAttr("[data-booking-link]", "href", `/?vehicle=${encodeURIComponent(car.name)}#booking`);
  const requestForm = document.querySelector("[data-vehicle-request-form]");
  if (requestForm) requestForm.elements.vehicle.value = car.name;
  bindVehicleRequestForm();

  if (document.body.hasAttribute("data-booking-page")) return;
  renderGallery(listingGallery(car));

  const rentalInfo = document.querySelector("[data-vehicle-rental-info]");
  if (rentalInfo) rentalInfo.innerHTML = vehicleRentalInfoMarkup(car);

  const rates = car.tags.map((tag) => rateFromTag(tag, car.price)).filter(Boolean);
  const featureTags = publicVehicleDetails(car).slice(0, 4);
  const tagsNode = document.querySelector("[data-vehicle-tags]");
  if (tagsNode) {
    tagsNode.innerHTML = `
      <div class="vehicle-rate-cards">
        ${rates
          .map(
            (rate) => `
              <div class="vehicle-rate-card">
                <span>${rate.label}</span>
                <strong>${rate.discount}%<small> savings</small></strong>
              </div>
            `,
          )
          .join("")}
      </div>
      <div class="tag-row vehicle-feature-tags">
        ${featureTags.map((tag) => `<span>${tag}</span>`).join("")}
      </div>
    `;
  }
  const detailsNode = document.querySelector("[data-vehicle-details]");
  if (detailsNode) {
    detailsNode.innerHTML = overviewDetails(car)
      .map(
        (detail) => `
          <li>
            <span class="detail-check" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="m20 6-11 11-5-5" /></svg>
            </span>
            ${detail}
          </li>
        `,
      )
      .join("");
  }

  const related = relatedRentals(car, vehicleFleet);
  const relatedNode = document.querySelector("[data-related]");
  if (relatedNode) {
    relatedNode.innerHTML = related
      .map(
        (item, index) => `
          <a class="related-car" href="/cars/${item.slug}">
            <div class="related-car-media">
              ${fleetPictureMarkup(item.image, { alt: item.name, width: 720, height: 540, quality: 76, updatedAt: item.updatedAt || item.updated_at, loading: "lazy" })}
              <span aria-hidden="true">0${index + 1}</span>
            </div>
            <div class="related-car-meta">
              <span>${escapeHtml(item.categoryLabel)}</span>
              <small>${escapeHtml(vehicleYear(item))}</small>
            </div>
            <div class="related-car-main">
              <strong>${escapeHtml(item.name.replace(/^\d{4}\s+/, ""))}</strong>
              <small>${formatPrice(item.price)}<em>/day</em></small>
            </div>
            <span class="related-car-action">View vehicle <b aria-hidden="true">↗</b></span>
          </a>
        `,
      )
      .join("");
  }
  if (slug === "2022-lamborghini-huracan" && !document.body.hasAttribute("data-booking-page")) enhanceHuracanProduct(car);
  initBookingDialog(car);
}


function initVehicle() {
  if (isPublicRendered && car) {
    bindVehicleRequestForm();
    renderGallery(listingGallery(car));
  } else renderVehicle();
  if (car) initBookingDialog(car);
  document.body.classList.remove("is-loading-vehicle");
  if (!isPublicRendered) void hydrateMonthlySpecialPrice();
  setVehicleIndexing(Boolean(car) && !document.body.hasAttribute('data-booking-page'));
  if (document.body.hasAttribute('data-booking-page') && car) document.title = 'Book ' + car.name + ' | Prestige Luxor';
  if (car) void recordFleetEvent("vehicle_detail_view", {
    carSlug: slug,
    metadata: { vehicle: car?.name || slug },
  });
}

initVehicle();

const mileageSlider = document.querySelector('#drive-miles');
if (mileageSlider) {
  const panel = mileageSlider.closest('.drive-distance');
  const updateMileage = () => {
    const miles = mileageSlider.valueAsNumber;
    const over = Math.max(0, miles - Number(mileageSlider.dataset.included));
    panel.querySelector('output').value = miles;
    mileageSlider.setAttribute('aria-valuetext', miles + ' miles');
    panel.querySelector('.drive-result').textContent = over
      ? '$' + (over * Number(mileageSlider.dataset.rate)).toLocaleString('en-US') + ' estimated extra mileage charge'
      : 'No extra mileage charge';
  };
  mileageSlider.addEventListener('input', updateMileage);
  window.addEventListener('pageshow', updateMileage);
  updateMileage();
}
