import { partnerTerms } from './partner-terms.js';
import { tripFor } from "./rental-planning.js";
import { verifiedVehicleFacts } from './verified-vehicle-facts.js';
const INTERNAL_COPY = /pixieset|digitlcars|admin crm|rate to confirm|photo set imported/i;

export function vehicleYear(vehicle) {
  if (isVehicleCategory(vehicle)) return "Vehicle category";
  return String(vehicle?.year || vehicle?.name?.match(/^(\d{4})/)?.[1] || verifiedVehicleFacts[vehicle?.slug]?.year || "");
}

export function vehicleDisplayName(vehicle) {
  if (vehicle?.slug === '2022-lamborghini-huracan') return 'Lamborghini Huracán EVO Spyder';
  return String(vehicle?.name || "Vehicle").replace(/^\d{4}\s+/, "");
}

export function galleryDescription(vehicle, url, index) {
  const name = vehicleDisplayName(vehicle);
  const color = exteriorForVehicle(vehicle);
  const label = color && !name.toLowerCase().includes(color.toLowerCase()) ? color + ' ' + name : name;
  if (vehicle?.slug === '2022-lamborghini-huracan' && String(url).includes('/01-1784106393633-')) {
    return 'Blue Lamborghini Huracán EVO Spyder with the top down at sunset';
  }
  return index === 0 ? label : label + ' — photo ' + (index + 1);
}

export function bodyTypeForVehicle(vehicle) {
  const label = vehicle?.categoryLabel || vehicle?.category_label || vehicle?.category || "";
  const joined = `${vehicle?.name || ""} ${label} ${vehicle?.summary || ""}`.toLowerCase();
  if (/convertible|spyder|spider|gtc|dawn|portofino|open-air/.test(joined)) return "Convertible";
  if (/cybertruck|f150|truck/.test(joined)) return "Truck";
  if (/suv|g63|g-wagon|g wagon|gle|gls|escalade|urus|defender|range rover|cullinan|macan/.test(joined)) return "SUV";
  if (/sedan|m3|m5|c63|s63|panamera|model s/.test(joined)) return "Sedan";
  if (/m4|continental|coupe/.test(joined)) return "Coupe";
  return label || "Performance vehicle";
}

export function seatsForVehicle(vehicle) {
  const exactSeats = Number(vehicle?.seats);
  if (Number.isFinite(exactSeats) && exactSeats > 0) return `${exactSeats} seats`;
  return "";
}

export function engineForVehicle(vehicle) {
  return vehicle?.engine || verifiedVehicleFacts[vehicle?.slug]?.engine || "";
}

export function accelerationForVehicle(vehicle) {
  return vehicle?.acceleration || "";
}


export function isVehicleCategory(vehicle) {
  return (vehicle?.listingType || vehicle?.listing_type) === 'category';
}

export function exteriorForVehicle(vehicle) {
  return vehicle?.color || (!isVehicleCategory(vehicle) && verifiedVehicleFacts[vehicle?.slug]?.picturedExterior) || '';
}

export function vehicleListingDisclosure(vehicle) {
  if (isVehicleCategory(vehicle)) return 'Vehicle category listing. Photos are representative; model year, exterior, and exact specification vary. We confirm the assigned vehicle and its details before you reserve.';
  return 'This listing features the pictured vehicle. Availability is confirmed for your dates; any alternative vehicle requires your approval.';
}

// Shared by server and browser so missing fields never flash into placeholder cells.
export function applyVehicleFactVisibility(root) {
  root.querySelectorAll('[data-vehicle-year]').forEach(node => { node.hidden = !node.textContent.trim(); });
  root.querySelectorAll('.vehicle-private-specs > div').forEach(node => {
    node.hidden = !node.querySelector('strong')?.textContent.trim();
  });
  root.querySelectorAll('.vehicle-private-specs').forEach(grid => {
    const visible = [...grid.children].filter(node => !node.hidden);
    grid.style.setProperty('--spec-end-desktop', String((3 - visible.length % 3) % 3 + 1));
    grid.style.setProperty('--spec-end-mobile', String((2 - visible.length % 2) % 2 + 1));
    [...grid.children].forEach(node => node.toggleAttribute('data-spec-last', node === visible.at(-1)));
  });
}

function cleanPublicText(value) {
  return String(value || "")
    .replace(/^Open-air Lamborghini experienceBlue exteriorStrong hero car for Malibu and Newport BeachMore photos can be added when available$/, "Open-air driving with a retractable roof")
    .replace(/\bKD[’']?s\s+Exotics\b/gi, "Prestige Luxor")
    .trim();
}

function isUsefulPublicFact(value) {
  const text = cleanPublicText(value);
  return Boolean(text) && !INTERNAL_COPY.test(text) && !text.includes("$") && text.length <= 130;
}

const rentalNotes = {
  "bmw-m3-competition-xdrive-rental": "The BMW M3 Competition xDrive pairs a performance sedan’s acceleration with four doors. For a business trip that ends with a coastal drive, you can keep the same car for both.",
  "cadillac-coupe-deville-convertible-rental": "The Cadillac Coupe DeVille Convertible has a long profile that works especially well in side-on wedding portraits. Allow room to open the doors and line up the car at the venue.",
  "cadillac-escalade-esv-rental": "For a group arriving at LAX with checked bags, the extended Cadillac Escalade ESV is worth comparing with a standard SUV. Send your passenger and suitcase counts together so we can check the fit.",
  "chevrolet-corvette-z06-rental": "The Corvette Z06 puts its engine behind the two seats. For an overnight trip along the Orange County coast, pack soft bags and check larger luggage dimensions before reserving.",
  "chevrolet-impala-convertible-rental": "The Chevrolet Impala Convertible’s open cabin makes it a natural choice for sunset portraits. For a Huntington Beach shoot, plan a legal stopping spot with space for the full length of the car.",
  "ferrari-296-gtb-rental": "The Ferrari 296 GTB brings a hybrid V6 to a two-seat coupe. Compare it with the 458 Italia if you’re choosing between the newer hybrid powertrain and a naturally aspirated V8.",
  "ferrari-458-italia-rental": "The Ferrari 458 Italia is the choice for a naturally aspirated V8 and a fixed roof. For a weekend in Los Angeles, check the approach to steep hotel garages before planning your arrival.",
  "ford-f-150-raptor-r-rental": "The Ford F-150 Raptor R is a wide, tall pickup. Check garage clearance and parking width at your destination, especially if you’re staying in downtown Los Angeles.",
  "lamborghini-aventador-svj-rental": "The Aventador SVJ’s upward-opening doors need overhead clearance. For an event arrival, choose an open drop-off area and confirm access before scheduling delivery.",
  "lamborghini-urus-performante-yellow-rental": "The yellow Urus Performante gives a group the presence of a bright Lamborghini with rear doors for easier access. For a photo shoot, check the current finish against your color palette with a walkaround video.",
  "lamborghini-urus-widebody-rental": "The Urus Widebody stands out most from the front and rear. If your hotel uses narrow valet lanes, ask about clearance or arrange a nearby handoff with more room.",
  "mclaren-720s-spider-black-rental": "The black McLaren 720S Spider lets you switch between an open coastal drive and a closed cabin for the freeway. For a trip for two, check bag sizes before planning an airport handoff.",
  "mercedes-maybach-gls-600-grey-rental": "The grey Mercedes-Maybach GLS 600 suits a discreet hotel arrival. If rear passenger space matters more than a third row, compare its cabin layout with the Escalade ESV before booking.",
  "mercedes-maybach-gls-600-tan-rental": "The tan Mercedes-Maybach GLS 600 is a warm-toned option for wedding photos. Request a daylight walkaround to see how the paint looks alongside your venue and floral colors.",
  "mercedes-maybach-s580-rental": "The Mercedes-Maybach S580 is a low-profile sedan alternative to the GLS 600. For a Beverly Hills hotel stay, confirm the guest entrance and valet handoff time with the front desk.",
  "porsche-911-carrera-cabriolet-rental": "The Porsche 911 Carrera Cabriolet is an open-top option for a Newport Beach weekend. Pack for the front luggage compartment and check the fit of larger bags before arrival.",
  "range-rover-p400-se-rental": "The Range Rover P400 SE suits a trip split between city hotels and longer drives to Palm Springs. Include the return leg when comparing your planned distance with the mileage allowance.",
  "rolls-royce-spectre-rental": "The Rolls-Royce Spectre is an electric coupe. For a multi-day rental, check overnight charging at your hotel and confirm the agreed return charge level before departure.",
  "rolls-royce-wraith-rental": "The Rolls-Royce Wraith is a two-door grand tourer with rear-hinged doors. For a formal arrival, allow space beside the car so guests can step out comfortably."
};

export function publicVehicleSummary(vehicle) {
  const existing = cleanPublicText(vehicle?.summary);
  const note = rentalNotes[vehicle?.slug];
  if (note && (!existing || existing.startsWith("Explore Southern California in the "))) return note;
  if (existing && !INTERNAL_COPY.test(existing) && !/added to the .* showroom/i.test(existing)) {
    const boilerplate = " Request your dates and delivery location; the exact vehicle and availability are confirmed with your quote.";
    return note && existing.endsWith(boilerplate) ? existing.slice(0, -boilerplate.length) + " " + note : existing;
  }

  const name = vehicleDisplayName(vehicle);
  const color = cleanPublicText(vehicle?.color);
  const body = bodyTypeForVehicle(vehicle);
  const colorLead = color && !name.toLowerCase().includes(color.toLowerCase()) ? `${color} ` : "";
  if (body === "SUV") return `The ${colorLead}${name} combines a commanding arrival with ${seatsForVehicle(vehicle)} for airport plans, events, and concierge delivery across Los Angeles and Orange County.`;
  if (body === "Convertible") return `The ${colorLead}${name} is an open-air choice for coastal drives, wedding arrivals, and photo-ready experiences in Los Angeles and Orange County.`;
  if (body === "Sedan" || body === "Coupe") return `The ${colorLead}${name} balances performance and comfort for dinners, business travel, weekend plans, and private delivery across Los Angeles and Orange County.`;
  if (body === "Truck") return `The ${colorLead}${name} delivers a distinctive, high-impact arrival for events, productions, and private bookings across Los Angeles and Orange County.`;
  return `The ${colorLead}${name} is a focused performance choice for VIP arrivals, coastal drives, events, and content-ready bookings across Los Angeles and Orange County.`;
}

export function overviewDetails(vehicle) {
  const facts = publicVehicleDetails(vehicle);
  return facts.filter(text => {
    if (/^Exterior: | in the listed configuration$/.test(text)) return false;
    if (text === 'Delivery by arrangement' && facts.some(f => f.startsWith('Delivery available by arrangement in '))) return false;
    return true;
  });
}

export function publicVehicleDetails(vehicle) {
  const details = Array.isArray(vehicle?.details) ? vehicle.details.map(cleanPublicText).filter(isUsefulPublicFact) : [];
  const tags = Array.isArray(vehicle?.tags) ? vehicle.tags.map(cleanPublicText).filter(isUsefulPublicFact) : [];
  const base = [
    exteriorForVehicle(vehicle) ? `Exterior: ${cleanPublicText(exteriorForVehicle(vehicle))}` : "",
    seatsForVehicle(vehicle) ? `${seatsForVehicle(vehicle)} in the listed configuration` : "",
    `${bodyTypeForVehicle(vehicle)} selected for ${recommendedUseLabel(vehicle)}`,
  ];
  return [...new Set([...details, ...tags, ...base].filter(Boolean))].slice(0, 6);
}

export function publicVehicleTags(vehicle) {
  const tags = Array.isArray(vehicle?.tags) ? vehicle.tags.map(cleanPublicText) : [];
  return tags.filter((tag) => isUsefulPublicFact(tag) || /^\$[\d,]+(?:\.00)?\s+[^$]+$/.test(tag));
}

export function luggageGuidance(vehicle) {
  if (vehicle?.slug === '2022-lamborghini-huracan') return 'The front trunk holds 100 liters. Send the dimensions of hard cases so we can check the fit.';
  const body = bodyTypeForVehicle(vehicle);
  if (body === "SUV" || body === "Truck") return "Best for group luggage; send bag count and sizes for exact cargo confirmation.";
  if (body === "Sedan") return "Suitable for light-to-moderate luggage; confirm bag dimensions before delivery.";
  if (body === "Convertible") return "Pack light. Convertible cargo space varies with the roof position.";
  return "Light luggage only; confirm exact bag dimensions before delivery.";
}

export function recommendedUseLabel(vehicle) {
  const body = bodyTypeForVehicle(vehicle);
  if (body === "SUV") return "airport arrivals, group plans, weddings, and luxury travel";
  if (body === "Convertible") return "coastal drives, weddings, photoshoots, and weekend escapes";
  if (body === "Sedan") return "business travel, dinners, daily driving, and discreet arrivals";
  if (body === "Coupe") return "date nights, coastal drives, events, and refined performance";
  if (body === "Truck") return "events, productions, statement arrivals, and group plans";
  return "VIP arrivals, weddings, nightlife, photoshoots, and special occasions";
}

export function makePageLink(vehicle) {
  if (vehicle?.slug?.startsWith('mercedes-maybach-')) return { href: '/maybach', label: 'Compare Maybach sedans and SUVs' };
  if (['mercedes-amg-g63-rental','mercedes-amg-g63-4x4-rental','mercedes-benz-brabus-g800-rental'].includes(vehicle?.slug)) return { href: '/g-wagon', label: 'Compare G-Wagon rentals' };
  if (vehicle?.slug?.startsWith('mclaren-')) return { href: '/mclaren', label: 'Compare McLaren rentals' };
  const make = String(vehicle?.make || "");
  if (make.toLowerCase() === "lamborghini") return { href: "/lamborghini", label: "Explore Lamborghini rentals" };
  if (make.toLowerCase() === "ferrari") return { href: "/ferrari", label: "Explore Ferrari rentals" };
  if (make.toLowerCase() === "porsche") return { href: "/porsche", label: "Explore Porsche rentals" };
  if (/rolls/i.test(make)) return { href: "/rolls-royce", label: "Explore Rolls-Royce rentals" };
  return { href: `/fleet?search=${encodeURIComponent(make)}`, label: `Explore ${make || "similar"} rentals` };
}

export const vehicleCityLinks = [
  { href: "/locations/irvine-exotic-car-rental", label: "Irvine" },
  { href: "/locations/riverside-county-exotic-car-rental", label: "Riverside County" },
  { href: "/locations/san-diego-exotic-car-rental", label: "San Diego" },
  { href: "/locations/palm-springs-exotic-car-rental", label: "Palm Springs" },
  { href: "/locations/los-angeles-exotic-car-rental", label: "Los Angeles" },
  { href: "/locations/orange-county-exotic-car-rental", label: "Orange County" },
  { href: "/locations/beverly-hills-luxury-car-rental", label: "Beverly Hills" },
  { href: "/locations/newport-beach-exotic-car-rental", label: "Newport Beach" },
];

export function huracanExample(car, formatPrice) {
  const included = Number(String(car?.mileage || '').match(/^(\d+)\s*miles?\s*(?:\/|per)\s*day$/i)?.[1]);
  if (!included || !(Number(car?.price)>0)) return 'Rates depend on your vehicle, dates and mileage. We confirm the total and any security deposit separately before booking.';
  const over = Math.max(0, 125 - included);
  const rate = partnerTerms(car.slug)?.extra ?? 5;
  return `The blue 2022 Huracán EVO Spyder starts at ${formatPrice(car.price)} per day with ${included} miles included. ${over ? `For 125 miles, the extra ${over} miles at ${formatPrice(rate)} each add ${formatPrice(over * rate)}.` : 'A 125-mile trip is within that allowance.'} The starting subtotal is ${formatPrice(Number(car.price) + over * rate)} before delivery, taxes, fees and optional extras. The refundable security deposit is separate.`;
}

export function vehicleFaqItems(vehicle, formatPrice = (value) => `$${Number(value).toLocaleString("en-US")}`) {
  const name = vehicleDisplayName(vehicle);
  const price = formatPrice(vehicle?.price || 0);
  const partner = partnerTerms(vehicle?.slug);
  const mileage = vehicle?.mileage || "confirmed with the quote";
  const allowance = String(mileage).match(/^([0-9]+)\s*miles?\s*(?:\/|per)\s*day$/i);
  const extra = partner?.extra ?? 5;
  const rateDetails = allowance
    ? `The ${name} starts at ${price} per day with ${allowance[1]} miles included per day. Each additional mile costs ${formatPrice(extra)}.`
    : `The ${name} starts at ${price} per day. Ask us to confirm the mileage allowance for your dates.`;
  const faqs = [
    { question: `What is the starting price for the ${name}?`, answer: `${rateDetails} Delivery and add-ons can change the total. We confirm your rate and availability before booking.` },
    { question: `How many people and bags fit in the ${name}?`, answer: `This listing is configured for ${seatsForVehicle(vehicle)}. ${luggageGuidance(vehicle)}` },
    { question: `What are the driver and insurance requirements?`, answer: `The starting minimum driver age is 18, subject to approval for this specific vehicle. At least one year of driving experience, a valid driver’s license and proof of full-coverage auto insurance are required before confirmation.` },
    { question: `What mileage and security deposit apply?`, answer: `${mileage} is currently listed. Additional mileage is $${partner?.extra ?? 5} per mile. Refundable security-deposit holds start at ${partner?.deposit ?? '$1,000'}; the exact amount and release terms are disclosed before payment.` },
    { question: `Where can Prestige Luxor deliver the ${name}?`, answer: `Approved delivery is available across Southern California, including Los Angeles, Orange County, San Diego and Palm Springs. Timing and any delivery charge are confirmed for the exact address.` },
    { question: `Can I see a walkaround video before renting the ${name}?`, answer: `Yes. Ask the concierge for the latest walkaround video and current-condition photos for this exact vehicle before approving the reservation.` },
  ];
  if (vehicle.slug === 'mclaren-750s-rental' && Number(vehicle.price) > 0) {
    faqs.unshift({
      question: 'How much is a two-day McLaren 750S rental?',
      answer: `At ${formatPrice(vehicle.price)} per day, two days start at ${formatPrice(vehicle.price * 2)} before taxes, delivery and extras. We confirm the rate for your dates and any refundable deposit separately.`
    });
  }
  if (vehicle.slug === '2022-lamborghini-huracan' && allowance && Number(vehicle.price)>0) {
    faqs.splice(1, 0, {question: 'What does a 125-mile day cost?', answer: huracanExample(vehicle, formatPrice)});
  }
  return faqs;
}

export function vehicleSeoTitle(vehicle) {
  if (vehicle?.slug === 'mercedes-amg-g63-4x4-rental') return 'Mercedes G63 4x4² G-Wagon Rental in Orange County & LA';
  if (vehicle?.slug === 'mclaren-720s-spider-yellow-rental') return 'Yellow McLaren 720S Spider Rental in Orange County & LA';
  if (vehicle?.slug === 'mercedes-amg-g63-rental') return 'Mercedes-AMG G63 G-Wagon Rental in Orange County & LA | Prestige Luxor';
  if (vehicle?.slug === 'mclaren-750s-rental') return 'McLaren 750S Rental in LA & Orange County | Prestige Luxor';
  if (vehicle?.slug === '2022-lamborghini-huracan') {
    return `2022 ${vehicleDisplayName(vehicle)} Rental in Orange County | Prestige Luxor`;
  }
  return `${vehicleDisplayName(vehicle)} Rental Los Angeles | Prestige Luxor`;
}

export function vehicleSeoDescription(vehicle, formatPrice = (value) => `$${Number(value).toLocaleString("en-US")}`) {
  const name = vehicleDisplayName(vehicle);
  if (vehicle?.slug === 'mercedes-amg-g63-4x4-rental' && Number(vehicle.price) > 0)
    return `Rent the black Mercedes-AMG G63 4x4² from ${formatPrice(vehicle.price)}/day. Five seats, raised suspension and a V8. Irvine pickup or delivery in LA and Orange County.`;
  if (vehicle?.slug === 'mclaren-720s-spider-yellow-rental' && Number(vehicle.price) > 0)
    return `Rent the yellow McLaren 720S Spider from ${formatPrice(vehicle.price)}/day. See photos and mileage for this two-seat convertible. Irvine pickup or delivery in LA and OC.`;
  if (vehicle?.slug === 'mclaren-750s-rental' && Number(vehicle.price) > 0) {
    return `Rent the McLaren 750S in Los Angeles or Orange County from ${formatPrice(vehicle.price)}/day. See photos, check mileage and request delivery for your dates.`;
  }
  const colorValue = cleanPublicText(vehicle?.color);
  const color = colorValue && !name.toLowerCase().includes(colorValue.toLowerCase()) ? `${colorValue} ` : "";
  return `Rent the ${color}${name} in Los Angeles or Orange County from ${formatPrice(vehicle?.price || 0)}/day. View photos, rental details and request your dates.`;
}

export function vehicleSeoSectionMarkup(vehicle, {
  formatPrice = (value) => `$${Number(value).toLocaleString("en-US")}`,
  escapeHtml = (value) => String(value ?? ""),
} = {}) {
  if (!vehicle) return "";
  const name = vehicleDisplayName(vehicle);
  const makeLink = makePageLink(vehicle);
  const miles = Number(String(vehicle.mileage || '').match(/^\s*(\d+)\s*(?:miles?|mi)\s*(?:\/|per)\s*day\b/i)?.[1]);
  const extra = partnerTerms(vehicle.slug)?.extra ?? 5;
  const faqs = vehicleFaqItems(vehicle, formatPrice);
  return `
    <section class="vehicle-seo-details" data-vehicle-seo aria-labelledby="vehicle-seo-title">
      <div class="drive-guide">
        <div class="drive-copy">
          <p class="drive-kicker">Vehicle rental guide</p>
          <h2 id="vehicle-seo-title">Plan your drive.</h2>
        <p>${escapeHtml(vehicle.slug === 'mclaren-750s-rental' ? `Planning a coastal drive from Los Angeles to Orange County? The 750S seats two. Share your route and return address so we can check the mileage allowance and delivery cost before you book.` : `Arrange your ${name} rental in Los Angeles, Orange County or across Southern California. Your concierge will confirm delivery and the details for your trip.`)}</p>
          <a href="sms:+19496200024?body=${encodeURIComponent(`Please send me the latest walkaround video for the ${name}.`)}">Request walkaround video <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 13 13 3M3 3h10v10"/></svg></a>
        </div>
        <div class="drive-distance">
          ${miles ? `<label for="drive-miles">One-day mileage estimate</label>
          <div class="drive-reading"><output for="drive-miles">${miles}</output> miles</div>
          <input id="drive-miles" type="range" min="0" max="${miles*2}" value="${miles}" data-rate="${extra}" data-included="${miles}" aria-valuetext="${miles} miles">
          <div class="drive-scale"><span>0</span><span>${miles} included</span><span>${miles*2} mi</span></div>
          <p class="drive-result" role="status">No extra mileage charge</p>
          <small>$${extra} per mile beyond the daily allowance.</small>` : `<h3>What to pack</h3><p>${escapeHtml(luggageGuidance(vehicle))}</p>`}
        </div>
      </div>
      ${vehicleTripPlanningMarkup(vehicle, escapeHtml)}
      <nav class="vehicle-seo-links" aria-label="Related rental pages">
        <div><h3>Rental guides</h3><a href="/guides/exotic-car-rental-cost-southern-california">Compare rental prices</a>
        <a href="/guides/mileage">Calculate extra mileage</a>
        ${bodyTypeForVehicle(vehicle) === 'SUV' ? '<a href="/guides/group-suvs">Compare SUV seating</a>' : bodyTypeForVehicle(vehicle) === 'Convertible' || vehicle.slug === '2022-lamborghini-huracan' ? '<a href="/guides/convertibles">Choose a convertible for two</a>' : '<a href="/guides/choosing-exotic-car-rental">Choose a car for your trip</a>'}
        <a href="${escapeHtml(makeLink.href)}">${escapeHtml(makeLink.label)}</a>
        </div><div><h3>Explore by location</h3>
        ${vehicleCityLinks.map((link) => `<a href="${link.href}" aria-label="${escapeHtml(link.label)} exotic car rentals">${escapeHtml(link.label)}</a>`).join("")}</div>
      </nav>
      <section class="vehicle-private-faq" aria-labelledby="vehicle-faq-title">
        <header><p class="eyebrow">About this vehicle</p><h2 id="vehicle-faq-title">Your questions, answered.</h2></header>
        <div class="vehicle-private-faq-list">
          ${faqs.map((faq) => `<details><summary>${escapeHtml(faq.question)}<span>+</span></summary><p>${escapeHtml(faq.answer)}</p></details>`).join("")}
        </div>
      </section>
    </section>`;
}

const TRIP_PLANNING = {
  '2022-lamborghini-huracan': {
    heading: 'Plan a trip in this blue Huracán.',
    points: [
      ['Passengers and luggage', 'The two-seat 2022 Huracán EVO Spyder has a 100-liter front trunk. Pack light with a soft bag. Traveling with two hard cases? Send their dimensions for a fit check or request delivery after dropping them at your hotel.'],
      ['Your route and parking', 'For a Newport Beach stay or a Los Angeles event, send the delivery address and mention steep driveways or restricted parking. Confirm access and the return meeting point before booking.'],
      ['Rental length and total', 'Send pickup and return times, even for a one-day trip. Ask for the approved mileage allowance, excess-mile rate, deposit amount and any delivery charges in the final quote.'],
    ],
    links: [['/guides/lamborghini-rental-cost-southern-california', 'Compare Lamborghini starting rates'], ['/guides/lamborghini-huracan-vs-urus-rental', 'Compare Huracán and Urus']],
  },
  'audi-r8-v10-spyder-white': {
    heading: 'Plan your Audi R8 Spyder rental.',
    points: [
      ['Two seats, a clear luggage plan', 'The listed configuration seats the driver and one passenger. For a hotel or airport arrival, share bag dimensions and confirm storage with the roof up and down.'],
      ['Wedding and photo timing', 'For wedding use, confirm entry and exit with your clothing in mind. A separate driver uses one of the two seats. Include photo stops, venue access and return time in your request.'],
      ['Coastal trip or city stay', 'Share your planned route and estimated distance. The final quote should confirm included mileage, additional-mile charges, delivery, driver approval and the deposit before you pay.'],
    ],
    links: [['/wedding', 'Plan wedding transportation'], ['/guides/exotic-car-delivery-hotels-airports', 'Plan hotel or airport delivery']],
  },
  'tesla-cybertruck': {
    heading: 'Plan your Cybertruck rental.',
    points: [
      ['Charging and return level', 'Ask what charge level the truck will have at handoff, what return level is required and how charging costs are handled. Confirm the supplied charging equipment and compatible stops for your route; range depends on the exact vehicle and use.'],
      ['Five seats and cargo planning', 'The published configuration lists five seats. Send passenger count and bag dimensions for cargo confirmation. Ask about the current bed configuration and secure storage before planning airport delivery.'],
      ['Parking and permitted use', 'Check parking height and space limits at your hotel or venue. Confirm your itinerary and mileage before booking. Do not assume towing, off-road driving or production use is included; request any special use in advance.'],
    ],
    links: [['/locations/orange-county-exotic-car-rental', 'Explore Orange County delivery'], ['/rental-policies', 'Review rental requirements']],
  },
};

export function vehicleTripPlanningMarkup(vehicle, escapeHtml = value => String(value ?? '')) {
  const plan = TRIP_PLANNING[vehicle?.slug] ?? tripFor(vehicle?.slug);
  if (!plan) return '';
  return `<section class="rental-planning-section vehicle-trip-planning" data-trip-planning aria-labelledby="trip-planning-title"><p class="eyebrow">Before you choose your dates</p><h2 id="trip-planning-title">${escapeHtml(plan.heading)}</h2><div class="rental-planning-columns">${plan.points.map(([title,copy]) => `<div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(copy)}</p></div>`).join('')}</div><p class="rental-planning-links">${plan.links.map(([href,label]) => `<a href="${href}">${escapeHtml(label)}</a>`).join('')}</p><a href="#vehicle-request">Request this vehicle for your dates →</a></section>`;
}
