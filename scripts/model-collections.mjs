const collections = [
  {
    slug: "maybach",
    name: "Maybach",
    match: /maybach/i,
    copy: "The S580 is a sedan with a lower step into the rear seats. The GLS 600 sits higher and has a liftgate for luggage. Check the exact SUV before booking for five.",
    heading: "Which GLS fits your group?",
    advice: "The GLS 600 comes in different seating layouts. For five people including the driver, choose a listing with five seats. For airport delivery, send your bag count and sizes so we can check the fit with every passenger aboard.",
    description: "Compare Mercedes-Maybach GLS 600 and S580 rental rates, seating layouts and mileage. Request delivery in Los Angeles or Orange County."
  },
  {
    slug: "g-wagon",
    name: "G-Wagon",
    match: /\bg[ -]?(?:63|800|wagon|wagen|class)\b/i,
    copy: "Compare the standard G63, the taller G63 4x4² and the Brabus G800 by daily rate and mileage.",
    heading: "Which G-Wagon fits your plans?",
    advice: "The G63 keeps the classic G-Class silhouette. The G63 4x4² sits higher on portal axles. Choose the Brabus G800 for its more pronounced bodywork. For a hotel or venue with covered parking, share the posted height limit so the concierge can check access for your exact SUV.",
    description: "Compare Mercedes-AMG G63 and Brabus G800 G-Wagon rental rates, seating and mileage for delivery in Los Angeles and Orange County."
  },
  {
    slug: "mclaren",
    name: "McLaren",
    match: /mclaren/i,
    copy: "Start with the 570S for a lower daily rate. Choose a 720S Spider for an open roof on the coast, or compare the 750S for a weekend built around the drive.",
    heading: "Planning a coastal drive?",
    advice: "These McLarens seat two. Pack soft bags and include your planned round trip when you request dates. Individual 720S Spider listings can have different mileage terms, so check the allowance for the exact car you choose.",
    description: "Compare McLaren 570S, 720S Spider and 750S rental rates and mileage. Request your dates for delivery in Los Angeles or Orange County."
  }
];

export function modelCollections(inventory) {
  return collections.map(page => ({
    ...page,
    cars: inventory.filter(car => page.match.test([car.make, car.model, car.name, car.slug].join(" ")))
      .sort((a, b) => a.price - b.price),
  })).filter(page => page.cars.length);
}

export function modelGallery(page, { escapeHtml, publicCarPicture, seatsForVehicle, formatUsd }) {
  const cards = page.cars.map((car, i) => {
    const mileage = /\d/.test(car.mileage) ? car.mileage : "Mileage by quote";
    return `<a class="model-choice" href="/cars/${car.slug}" data-fleet-card-link data-vehicle="${escapeHtml(car.name)}" data-vehicle-slug="${car.slug}">
      ${publicCarPicture(car, { resize: "contain", loading: i < 2 ? "eager" : "lazy", fetchPriority: i ? "" : "high" })}
      <h3>${escapeHtml(car.name)}</h3>
      <p>${escapeHtml(seatsForVehicle(car))} · ${escapeHtml(mileage)}</p>
      <div><strong>From ${formatUsd(car.price)}/day</strong><span>View car →</span></div>
    </a>`;
  }).join("");
  const guide = page.slug === "mclaren"
    ? '<a href="/guides/convertibles">Compare convertibles for two</a>'
    : '<a href="/guides/group-suvs">Compare SUVs for groups</a>';
  return `<section class="model-gallery" id="models" aria-labelledby="models-title">
      <h2 id="models-title">Compare rates</h2>
      <div class="model-options">${cards}</div>
    </section>
    <section class="model-advice"><h2>${page.heading}</h2><div><p>${page.advice}</p>${guide}</div></section>
    <section class="model-advice"><h2>Delivery &amp; returns</h2><div>
      <p>Send your dates, handoff address and return plans for <a href="/locations/los-angeles-exotic-car-rental">Los Angeles</a> or <a href="/locations/orange-county-exotic-car-rental">Orange County</a>. We check availability and confirm the mileage, delivery fee and deposit with you before booking.</p>
      <a href="/rental-policies">Check driver and insurance requirements</a>
    </div></section>`;
}
