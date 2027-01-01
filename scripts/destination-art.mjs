// Keep public booking links, quote forms and inventory data in their original generators.
const editions = {
  'los-angeles': ['Los Angeles', 'Exotic car rental', 'skyline', 'Plan a West Hollywood weekend or a downtown production day. We’ll confirm the car, address and delivery window with you.'],
  'san-diego': ['San Diego', 'Exotic car rental', 'pacific', 'Take a convertible along the coast or make room for the family in an SUV. Request delivery in La Jolla, Del Mar or Coronado.'],
  'palm-springs': ['Palm Springs', 'Exotic car rental', 'desert', 'A convertible for two or an SUV for the weekend? Arrange a handoff at your resort or home in the Coachella Valley.'],
  'beverly-hills': ['Beverly Hills', 'Luxury car rental', 'evening', 'Choose a sedan for a Rodeo Drive dinner or a spacious SUV for your guests. Share the hotel entrance and valet instructions for delivery.'],
  'riverside-county': ['Riverside County', 'Exotic car rental', 'inland', 'From Temecula weddings to desert weekends, delivery depends on your exact address. Send the location and dates for a quote.'],
  'lax': ['LAX', 'Exotic car delivery', 'arrival', 'Flying into Los Angeles? Share your flight, bag count and destination. We’ll confirm a permitted meeting point and delivery window.'],
  'sna': ['SNA', 'Exotic car delivery', 'landing', 'Arriving at John Wayne Airport? Send your flight and Orange County address so we can agree on a meeting point and time.'],
  'orange-county': ['Orange County', 'Exotic car rental', 'sunset'],
  'irvine': ['Irvine', 'Luxury & exotic car rental', 'garden'],
  'newport-beach': ['Newport Beach', 'Exotic car rental', 'harbor'],
  'porsche': ['Porsche', 'Southern California rentals', 'sport'],
  'rolls-royce': ['Rolls-Royce', 'Southern California rentals', 'grand']
};

export function destinationArt(document, path) {
  const brand = path === '/porsche' || path === '/rolls-royce';
  if (!brand && !path.startsWith('/locations/')) return;
  const key = path.split('/').pop().replace(/-(?:exotic|luxury)-car-(?:rental|delivery)$/, '');
  const edition = editions[key];
  if (!edition) return;
  const [place, service, style, description] = edition;
  const main = document.querySelector('main');
  const old = main.firstElementChild;
  const scenic = old.matches('.destination-hero');
  const plain = old.matches('.seo-page-hero');
  const selection = [...main.querySelectorAll('.location-planning-car img,.showroom-card img')];
  const preferred = { landing: /Cabriolet/, evening: /Spectre/, sport: /GT3/, grand: /Spectre/ }[style];
  const photo = plain ? selection.find(img => preferred?.test(img.alt)) || selection[0] : old.querySelector('img');
  if (!photo) return;
  const hero = document.createElement('section');
  hero.className = 'tour-cover tour-' + style;
  if (old.matches('.irv-hero')) hero.classList.add('irv-hero');
  if (scenic) hero.classList.add('tour-scene');
  if (!plain && !scenic) hero.classList.add('tour-owned');
  document.body.classList.add('tour-page');
  if (plain) document.body.classList.add('tour-editorial');
  document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/src/destination-art.css" />');
  hero.innerHTML = `<div class="tour-copy">
     <h1><span>${service}</span> ${place}</h1>
     <p class="tour-intro"></p>
     <div class="tour-links"></div>
   </div><figure class="tour-visual"></figure>`;
  const title = hero.querySelector('h1');
  title.id = old.querySelector('h1').id || 'tour-title';
  hero.setAttribute('aria-labelledby', title.id);
  const copy = hero.querySelector('.tour-copy');
  const intro = hero.querySelector('.tour-intro');
  const links = hero.querySelector('.tour-links');
  const visual = hero.querySelector('figure');
  const image = (photo.closest('picture') || photo).cloneNode(true);
  const img = image.matches('img') ? image : image.querySelector('img');
  img.className = 'tour-photo';
  img.setAttribute('fetchpriority','high');
  img.setAttribute('loading','eager');
  image.classList.remove('native-picture');
  visual.append(image);
  const detail = photo.closest('a') || old.querySelector('.oc-location-featured');
  if (detail && !scenic) {
    const caption = document.createElement('figcaption');
    const a = document.createElement('a');
    a.href = detail.getAttribute('href');
    a.textContent = (plain ? photo.getAttribute('alt') : detail.querySelector('strong')?.textContent || 'Vehicle details') + ' ↗';
    caption.append(a);
    visual.append(caption);
  }
  if (description) intro.textContent = description;
  else intro.innerHTML = old.querySelector('.seo-page-lead,.irv-lead,.nb-evo-book p,.oc-location-hero-content > p:not(.oc-location-kicker)')?.innerHTML || '';
  if (plain) {
    if (brand) main.querySelector('.fleet-showroom-grid').closest('section').id = 'tour-models';
    links.innerHTML = brand ? '<a href="#tour-models">Compare models ↓</a>' : '<a href="#location-quote">Request delivery →</a>';
    links.append(...old.querySelectorAll('.seo-page-actions a'));
    const nav = main.querySelector('.seo-copy > .seo-delivery-nav');
    if (nav) main.append(nav);
    for (const section of main.querySelectorAll('.seo-copy > section:not([class])')) {
      if (!section.querySelector('.fleet-showroom-grid')) section.classList.add('tour-note');
    }
  } else {
    const rate = old.querySelector('.nb-evo-book > strong,.irv-hero-note');
    if (rate) {
      const line = document.createElement('p');
      line.className = 'tour-rate';
      line.textContent = rate.textContent;
      intro.after(line);
    }
    const offer = old.querySelector('.oc-new-client-offer');
    if (offer) copy.append(offer);
    links.append(...old.querySelectorAll('.destination-actions a,.irv-actions a,.nb-evo-book a,.oc-location-actions a'));
  }
  for (const a of links.children) a.removeAttribute('class');
  old.replaceWith(hero);
}
