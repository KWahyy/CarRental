import { leadEstimate, rentalEstimate, estimateNote } from './rental-estimate.js';
import { mountCalendar } from "./reservation-calendar.js";
import { showBookingReceipt } from './booking-receipt.js';
import './brand-carousel.js';
import { readTripSearch } from './rental-search.js';
import { brandFor, sortBrands } from './vehicle-brands.js';
import { fleet as websiteFleet, formatPrice } from "./live-fleet.js";
import { cacheSafeFleetImageUrl, fleetImageSources } from "./supabase-fleet.js?v=native-picture-flow-20260901";
import { submitQuoteRequest } from "./quote-api.js?v=lead-conversion-20260906";

const brandGrid = document.querySelector("[data-brand-grid]");
const brandDots = document.querySelector("[data-brand-dots]");
const vehicleSelects = document.querySelectorAll("[data-vehicle-select]");
const quoteForm = document.querySelector("[data-quote-form]");
const quoteStatus = document.querySelector("[data-quote-status]");
const diaText = document.querySelector("[data-dia-words]");
const fleet = websiteFleet;

function brandMark(brand) {
  const logos = {
    Audi: "/assets/brand-logos/audi.svg",
    BMW: "/assets/brand-logos/bmw.svg",
    Bentley: "/assets/brand-logos/bentley.svg",
    Cadillac: "/assets/brand-logos/cadillac.svg",
    Chevrolet: "/assets/brand-logos/chevrolet.svg",
    Ferrari: "/assets/brand-logos/ferrari.svg",
    Ford: "/assets/brand-logos/ford.svg",
    Lamborghini: "/assets/brand-logos/lamborghini.svg",
    McLaren: "/assets/brand-logos/mclaren.svg",
    Porsche: "/assets/brand-logos/porsche.svg",
    "Rolls-Royce": "/assets/brand-logos/rolls-royce.svg",
    Tesla: "/assets/brand-logos/tesla.svg",
  };

  const monochromeLogos = {
    "Land Rover": "/assets/brand-logos/land-rover.svg",
    Lotus: "/assets/brand-logos/lotus.svg",
  };

  if (brand === "Mercedes-Benz") {
    return `
      <svg class="brand-logo-mark" aria-hidden="true" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="27" />
        <path d="M32 9v23l18 14M32 32 14 46M32 32l18 14" />
      </svg>
    `;
  }

  if (monochromeLogos[brand]) {
    return `<img class="brand-logo-mark brand-logo-monochrome" src="${monochromeLogos[brand]}" alt="" width="160" height="96" />`;
  }

  if (!logos[brand]) return `<span class="brand-logo-text">${escapeHtml(brand)}</span>`;

  return `<img class="brand-logo-mark" src="${logos[brand]}" alt="" width="104" height="104" />`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function activateLazyVideo(video) {
  if (!video || video.dataset.mediaLoaded === "true") return;
  video.dataset.mediaLoaded = "true";
  video.querySelectorAll("source[data-src]").forEach((source) => {
    source.src = source.dataset.src;
    source.removeAttribute("data-src");
  });
  video.load();

  const revealVideo = () => {
    video.classList.add("is-ready");
    video.play().catch(() => {});
  };
  if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) revealVideo();
  else video.addEventListener("canplay", revealVideo, { once: true });
}

function initLazyMedia() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollVideos = document.querySelectorAll("[data-scroll-video]");
  if (!scrollVideos.length || reducedMotion) return;
  if (!("IntersectionObserver" in window)) {
    scrollVideos.forEach(activateLazyVideo);
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        activateLazyVideo(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "180px 0px" },
  );
  scrollVideos.forEach((video) => observer.observe(video));
}

function setActiveShopFilter(filter) {
  document.querySelectorAll("[data-shop-filter]").forEach((button) => {
    button.classList.toggle("active", button.dataset.shopFilter === filter);
  });
}

function renderShopBrowsers() {
  const brands = sortBrands(fleet.map(brandFor));
  if (!brandGrid || !brandDots) return;
  brandGrid.innerHTML = brands
    .map((brand) => {
      const count = fleet.filter((car) => brandFor(car) === brand).length;
      return `
        <button class="shop-tile brand-tile" type="button" data-shop-filter="brand:${escapeHtml(brand)}">
          ${brandMark(brand)}
          <span class="brand-name">${escapeHtml(brand)}</span>
          <strong>${count} ${count === 1 ? "car" : "cars"}</strong>
        </button>
      `;
    })
    .join("");

  brandDots.innerHTML = brands.map((_, index) => `<span class="${index === 0 ? "active" : ""}"></span>`).join("");

}

function hydrateVehicleSelect() {
  if (!vehicleSelects.length) return;
  const options = fleet.map((car) => `<option>${car.name} - ${formatPrice(car.price)}/day</option>`).join("");
  const requestedVehicle = new URLSearchParams(window.location.search).get("vehicle");

  vehicleSelects.forEach((select) => {
    const previousValue = select.value;
    select.innerHTML = `<option value="">Select a vehicle</option>${options}`;
    if ([...select.options].some(option => option.value === previousValue)) select.value = previousValue;
    if (!requestedVehicle) return;
    const matchingOption = [...select.options].find((option) => option.textContent.startsWith(requestedVehicle));
    if (matchingOption) select.value = matchingOption.value;
  });
  updateReservationPreview();
}

function hydrateDiaText() {
  if (!diaText) return;

  const words = diaText.dataset.diaWords?.split(",").map((word) => word.trim()).filter(Boolean) || [];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (words.length < 2 || reduceMotion) return;

  const phrase = diaText.querySelector("[data-arrival-current]") || diaText;
  let index = 0;
  window.setInterval(() => {
    diaText.classList.add("swapping");

    window.setTimeout(() => {
      index = (index + 1) % words.length;
      phrase.textContent = words[index];
      diaText.classList.remove("swapping");
    }, 220);
  }, 3000);
}

document.addEventListener("click", (event) => {
  const shopButton = event.target.closest("[data-shop-filter]");
  if (!shopButton) return;

  setActiveShopFilter(shopButton.dataset.shopFilter);
  document.dispatchEvent(new CustomEvent("home-fleet-filter", { detail: shopButton.dataset.shopFilter }));
});

function localDateValue(date = new Date()) {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().slice(0, 10);
}

function updateQuoteProgress() {
  if (!quoteForm) return;
  quoteForm.querySelectorAll("label").forEach((label) => {
    const field = label.querySelector("input:not([type='checkbox']), select, textarea");
    if (!field || !field.name || field.name === "company") return;
    label.classList.toggle("is-complete", Boolean(field.value.trim()) && field.checkValidity());
  });

  quoteForm.querySelectorAll(".quote-addons label").forEach((label) => {
    label.classList.toggle("is-selected", Boolean(label.querySelector("input")?.checked));
  });
}

function syncReservationCarPicker() {
  const trigger = quoteForm?.querySelector('[data-car-trigger]');
  if (!trigger) return;
  const value = quoteForm.elements.vehicle.value;
  const car = fleet.find(car => value === `${car.name} - ${formatPrice(car.price)}/day` || value === car.name);
  quoteForm.querySelector('#reservation-car-choice').textContent = car ? car.name.replace(/^\d{4}\s+/, '') : 'Search by make or model';
  trigger.classList.toggle('has-selection',Boolean(car));
}

if (quoteForm?.querySelector('[data-car-picker]')) {
  const picker = quoteForm.querySelector('[data-car-picker]');
  const trigger = picker.querySelector('[data-car-trigger]');
  const panel = picker.querySelector('[data-car-panel]') || picker.querySelector('#reservation-car-panel');
  const search = picker.querySelector('[data-car-search]');
  const results = picker.querySelector('[data-car-results]');
  const close = (focus = false) => { panel.hidden = true; trigger.setAttribute('aria-expanded','false'); if (focus) trigger.focus(); };
  // Reuse the existing high-density thumbnails across searches.
  const photos = new Map();
  function photoFor(car) {
    if (photos.has(car.image)) return photos.get(car.image);
    const img = new Image(88, 60);
    const { optimized, fallback } = fleetImageSources(car.image, { width: 360, height: null, updatedAt: car.updatedAt });
    img.alt = '';
    img.loading = 'lazy';
    img.fetchPriority = 'low';
    if (optimized !== fallback) img.addEventListener('error', () => { img.src = fallback; }, { once: true });
    img.src = optimized;
    photos.set(car.image, img);
    return img;
  }
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const nearby = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearby.disconnect();
      fleet.slice(0, 5).forEach(car => {
        const img = photoFor(car);
        img.loading = 'eager';
        img.decode().catch(() => {});
      });
    }, { rootMargin: '650px' });
    nearby.observe(trigger);
  }
  const render = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    const cars = fleet.filter(car => terms.every(term => car.name.toLowerCase().includes(term)));
    results.replaceChildren();
    for (const car of cars) {
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'reservation-car-result';
      const img = photoFor(car);
      if (results.childElementCount < 5) {
        img.fetchPriority = 'high';
        img.loading = 'eager';
        img.decode().catch(() => {});
      }
      const text = document.createElement('span'); text.textContent = car.name.replace(/^\d{4}\s+/, '');
      const value = `${car.name} - ${formatPrice(car.price)}/day`;
      button.setAttribute('aria-pressed',String(quoteForm.elements.vehicle.value === value));
      button.append(img,text);
      button.addEventListener('click', () => {
        const select = quoteForm.elements.vehicle;
        if (![...select.options].some(option => option.value === value)) select.add(new Option(value,value));
        select.value = value;
        quoteForm.elements.vehicle.dispatchEvent(new Event('change',{bubbles:true}));
        picker.querySelector('[data-car-error]').hidden = true;
        trigger.removeAttribute('aria-invalid'); close(true);
      });
      results.append(button);
    }
    picker.querySelector('[data-car-empty]').hidden = cars.length > 0;
  };
  trigger.addEventListener('click', () => {
    if (!panel.hidden) { close(); return; }
    search.value = ''; render(); panel.hidden = false; trigger.setAttribute('aria-expanded','true'); search.focus();
  });
  search.addEventListener('input',render);
  picker.addEventListener('keydown', event => {
    if (panel.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); }
    if (event.target === search && event.key === 'Enter') { event.preventDefault(); results.querySelector('button')?.click(); }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault(); const buttons = [...results.querySelectorAll('button')];
      const current = buttons.indexOf(document.activeElement);
      buttons[Math.max(0,Math.min(buttons.length-1,current+(event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    }
    event.stopPropagation();
  });
  picker.addEventListener('focusout', event => { if (event.relatedTarget && !picker.contains(event.relatedTarget)) close(); });
  document.addEventListener('click', event => { if (!picker.contains(event.target)) close(); });
}

function updateReservationPreview() {
  if (!quoteForm?.querySelector('[data-reservation-step]')) return;
  syncReservationCarPicker();
  const choice = quoteForm.elements.vehicle.value;
  const car = fleet.find(car => choice === `${car.name} - ${formatPrice(car.price)}/day` || choice === car.name);
  const estimate=quoteForm.querySelector('[data-short-estimate]');
  estimate.hidden=!car;
  estimate.textContent=car ? rentalEstimate(car,quoteForm.elements.date.value,quoteForm.elements.returnDate.value)+'. '+estimateNote : '';
  const image = document.querySelector('[data-reservation-image]');
  document.querySelector('[data-reservation-car]').textContent = car?.name || 'It starts with the right car.';
  document.querySelector('[data-reservation-price]').textContent = car ? `From ${formatPrice(car.price)}/day · Final pricing confirmed personally` : 'Choose from our current collection.';
  if (car?.image) { image.src = cacheSafeFleetImageUrl(car.image); image.alt = car.name; image.hidden = false; }
  else { image.hidden = true; image.removeAttribute('src'); }
}

if (quoteForm?.querySelector('[data-reservation-step]')) {
  const first = quoteForm.querySelector('[data-reservation-step="1"]');
  const second = quoteForm.querySelector('[data-reservation-step="2"]');
  const trip = readTripSearch(location.search);
  quoteForm.elements.date.value = trip.pickup;
  quoteForm.elements.returnDate.value = trip.returnDate;
  const syncDatePlaceholders = () => {
    for (const name of ['date', 'returnDate']) {
      const field = quoteForm.elements[name];
      field.toggleAttribute('data-empty', !field.value);
    }
  };
  quoteForm.addEventListener('input', syncDatePlaceholders);
  quoteForm.addEventListener('change', syncDatePlaceholders);
  window.addEventListener('pageshow', syncDatePlaceholders);
  syncDatePlaceholders();
  const validateDates = () => {
    const pickup = quoteForm.elements.date, end = quoteForm.elements.returnDate;
    end.min = pickup.value || localDateValue();
    end.setCustomValidity(end.value && pickup.value && end.value <= pickup.value ? 'Choose a return date after your pickup date.' : '');
  };
  const focusCalendar = mountCalendar(quoteForm, localDateValue);

  const showStep = step => {
    const estimate = quoteForm.querySelector('[data-short-estimate]');
    if (step === 2) second.querySelector('[data-reservation-summary]').after(estimate);
    else first.querySelector('[data-reservation-next]').before(estimate);
    first.hidden = step === 2;
    second.hidden = step === 1;
    second.querySelectorAll('input').forEach(input => input.disabled = step === 1);
    quoteForm.querySelectorAll('[data-reservation-step-label]').forEach(label => {
      if (Number(label.dataset.reservationStepLabel) === step) label.setAttribute('aria-current','step');
      else label.removeAttribute('aria-current');
    });
    if (step === 2) {
      const format = value => value ? new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'}).format(new Date(`${value}T12:00:00`)) : '';
      quoteForm.querySelector('[data-reservation-summary]').textContent = `${quoteForm.elements.vehicle.value} · ${format(quoteForm.elements.date.value)}${quoteForm.elements.returnDate.value ? ' – '+format(quoteForm.elements.returnDate.value) : ''}`;
      quoteForm.elements.name.focus();
    } else quoteForm.querySelector('[data-car-trigger]').focus();
  };
  quoteForm.querySelector('[data-reservation-next]').addEventListener('click', () => {
    validateDates();
    if (!quoteForm.elements.vehicle.value) {
      quoteForm.querySelector('[data-car-error]').hidden = false;
      const trigger = quoteForm.querySelector('[data-car-trigger]');
      trigger.setAttribute('aria-invalid','true'); trigger.focus(); return;
    }
    if (!quoteForm.elements.date.validity.valid || !quoteForm.elements.returnDate.validity.valid) { focusCalendar(); return; }
    const invalid = [...first.querySelectorAll('input,select')].find(field => !field.checkValidity());
    if (invalid) { invalid.reportValidity(); return; }
    showStep(2);
  });
  quoteForm.querySelector('[data-reservation-back]').addEventListener('click', () => showStep(1));
  quoteForm.addEventListener('change', () => { validateDates(); updateReservationPreview(); });
  quoteForm.addEventListener('invalid', event => {
    if (first.contains(event.target) && first.hidden) showStep(1);
  },true);
  quoteForm.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !first.hidden && event.target.tagName === 'INPUT') {
      event.preventDefault(); quoteForm.querySelector('[data-reservation-next]').click();
    }
  });
  document.querySelector('[data-reservation-image]')?.addEventListener('error', event => { event.target.hidden = true; });
  validateDates();
}

if (quoteForm) {
  const rentalDate = quoteForm.elements.date;
  if (rentalDate) rentalDate.min = localDateValue();

  quoteForm.addEventListener("input", (event) => {
    updateQuoteProgress();
    const field = event.target.closest("input:not([type='checkbox']), select, textarea");
    if (!field || !field.required || !field.checkValidity()) return;
    field.removeAttribute("aria-invalid");
    field.closest("label")?.classList.remove("is-invalid");
  });
  quoteForm.addEventListener("change", updateQuoteProgress);
  quoteForm.addEventListener("focusout", (event) => {
    const field = event.target.closest("input:not([type='checkbox']), select, textarea");
    if (!field || !field.required) return;
    field.setAttribute("aria-invalid", String(!field.checkValidity()));
    field.closest("label")?.classList.toggle("is-invalid", !field.checkValidity());
  });

  window.setTimeout(updateQuoteProgress, 0);

  quoteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (quoteForm.querySelector('[data-reservation-step="2"]')?.hidden) {
      quoteForm.querySelector('[data-reservation-next]').click();
      return;
    }
    const submitButton = quoteForm.querySelector("button[type='submit']");
    const formData = new FormData(quoteForm);
    const addons = ["photographer", "delivery", "chauffeur"]
      .filter((addon) => formData.get(addon))
      .map((addon) => addon.charAt(0).toUpperCase() + addon.slice(1));

    submitButton.disabled = true;
    submitButton.textContent = "Sending request...";
    submitButton.classList.add("is-sending");
    quoteForm.setAttribute("aria-busy", "true");
    if (quoteStatus) {
      quoteStatus.dataset.tone = "";
      quoteStatus.textContent = "Submitting your booking request...";
    }

    const payload = {
      source: "homepage-private-quote",
      vehicleSlug:fleet.find(car=>[car.name,`${car.name} - ${formatPrice(car.price)}/day`].includes(formData.get("vehicle")))?.slug,
      name: formData.get("name") || "",
      phone: formData.get("phone") || "",
      email: formData.get("email") || "",
      date: formData.get("date") || "",
      vehicle: formData.get("vehicle") || "Vehicle TBD",
      addons,
      message: [leadEstimate(fleet.find(car=>[car.name,`${car.name} - ${formatPrice(car.price)}/day`].includes(formData.get('vehicle'))),formData.get('date'),formData.get('returnDate')),formData.get("message"), formData.get("returnDate") && `Return date: ${formData.get("returnDate")}`, readTripSearch(location.search).city && `Delivery city: ${readTripSearch(location.search).city}`].filter(Boolean).join('\n'),
      company: formData.get("company") || "",
      pageUrl: window.location.href,
    };

    try {
      const result = await submitQuoteRequest(payload);
      if (quoteStatus) {
        quoteStatus.dataset.tone = "success";
        showBookingReceipt(quoteStatus, payload, result.id);
      }
      quoteForm.querySelectorAll("input, select, textarea").forEach(field => { field.disabled = true; });
      const back = quoteForm.querySelector('[data-reservation-back]');
      if (back) back.hidden = true;
      quoteForm.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
      quoteForm.querySelectorAll(".is-invalid").forEach((label) => label.classList.remove("is-invalid"));
      window.setTimeout(updateQuoteProgress, 0);
    } catch (error) {
      if (quoteStatus) {
        quoteStatus.dataset.tone = "error";
        quoteStatus.textContent = error.message || "We could not save this request. Please call or text us directly.";
      }
    } finally {
      submitButton.disabled = quoteStatus?.dataset.tone === "success";
      submitButton.classList.remove("is-sending");
      quoteForm.removeAttribute("aria-busy");
      submitButton.textContent = quoteStatus?.dataset.tone === "success" ? "Request received" : "Request booking";
    }
  });
}

hydrateDiaText();
initLazyMedia();

if (!document.documentElement.dataset.publicRendered) {
  renderShopBrowsers();
  hydrateVehicleSelect();
}
