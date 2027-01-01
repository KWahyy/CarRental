import { businessEntity, SITE_URL } from '../src/search-metadata.js';

// Only link to public pages. Vehicle links and rates are added from active inventory at request time.
export function businessSummary({ guides, locations, brands }) {
  const business = businessEntity();
  const instagram = business.sameAs.find(url => url.startsWith('https://www.instagram.com/'));
  const link = (title, path) => `- [${title}](${SITE_URL}/${path})`;
  return `# ${business.name}

> Prestige Luxor offers self-drive exotic and luxury car rentals by delivery in Southern California, including Orange County, Irvine, Newport Beach, Los Angeles, San Diego and Palm Springs.

Call ${business.telephone} or email ${business.email.toLowerCase()} with the vehicle, dates and delivery city or ZIP code. Prestige Luxor arranges delivery and return individually and has no public rental counter. Riverside County requests depend on the address and schedule.

Online requests are pending until the team confirms availability, driver eligibility, delivery and the final price. Delivery and extra miles may cost more. The refundable security hold is separate from the rental price.

## Rent a car

${link('Prestige Luxor', '')}: Official website and date search.
${link('Fleet and daily rates', 'fleet')}: Compare cars, view photos and request dates on the vehicle page.
${link('Rental policies', 'rental-policies')}: Driver approval, license, insurance, mileage and deposit requirements.
${link('Frequently asked questions', 'faq')}: Booking, payment and delivery.
${link('Wedding car rentals', 'wedding')}: Vehicle selection, venue access and timing.

## Delivery areas and airports

${locations.map(({ area, slug }) => link(area, 'locations/' + slug)).join('\n')}

## Collections by make

${brands.map(({ name, slug }) => link(name + ' rentals', slug)).join('\n')}

## Rental guides

${link('All rental guides', 'guides')}
${guides.map(({ heading, path }) => link(heading, path)).join('\n')}

## Company and policies

${link('About Prestige Luxor', 'about')}
${link('Vehicle owner program', 'partner')}: Apply to list a car with Prestige Luxor.
${link('Privacy policy', 'privacy')}
${link('Website terms', 'terms')}
${link('Public sitemap', 'sitemap.xml')}${instagram ? `\n- [Official Instagram](${instagram})` : ''}
`;
}
