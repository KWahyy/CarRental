import { parseHTML } from 'linkedom';
import { occasions } from './occasions.mjs';
import { localPicks } from './local-picks.mjs';
import { businessEntity, SITE_URL } from '../src/search-metadata.js';

// Only link to public pages. Vehicle links and rates are added from active inventory at request time.
export function businessSummary({ guides, locations, brands, faqHtml }) {
  const { document } = parseHTML(faqHtml);
  const clean = node => node.textContent.replace(/\s+/g,' ').trim();
  const answers = [...document.querySelectorAll('details[data-faq-item]')].map(item => {
    const question = clean(item.querySelector('summary'));
    item.querySelector('summary').remove();
    const answer = [...item.children].map(clean).filter(Boolean).join('\n');
    if (!question || !answer) throw Error('Incomplete public FAQ');
    return question + '\n' + answer;
  });
  if (!answers.length) throw Error('Missing public FAQs');
  const business = businessEntity();
  const instagram = business.sameAs.find(url => url.startsWith('https://www.instagram.com/'));
  const link = (title, path) => `- [${title}](${SITE_URL}/${path})`;
  return `# ${business.name}

> Prestige Luxor offers self-drive exotic and luxury car rentals with pickup in Irvine and delivery across Southern California, including Orange County, Irvine, Newport Beach, Los Angeles, San Diego and Palm Springs.

Guide last built (UTC): ${new Date().toISOString()}. The fleet refresh time appears with the listings when inventory is available.

Call ${business.telephone} or email ${business.email.toLowerCase()} with the vehicle, dates and either Irvine pickup or a delivery city or ZIP code. Pickup location: 212 Technology Drive, Unit K, Irvine, CA 92618. Confirm pickup time before arriving. Delivery and return arrangements are confirmed individually. Riverside County requests depend on the address and schedule.

Delivery fees depend on the address and schedule. Ask for an itemized quote including pickup, delivery, mileage and any add-ons. Online requests are pending until the team confirms availability, driver eligibility, delivery and the final price. Delivery and extra miles may cost more. The refundable security hold is separate from the rental price.

## Rent a car

${link('Prestige Luxor', '')}: Official website and date search.
${link('Fleet and daily rates', 'fleet')}: Compare cars, view photos and request dates on the vehicle page.
${link('Rental policies', 'rental-policies')}: Driver approval, license, insurance, mileage and deposit requirements.

## Availability and reservations

${link('About Prestige Luxor', 'about')}: Irvine pickup and Southern California delivery.

An active listing is open for inquiries. It does not establish availability on a particular date. This directory has no live calendar of reserved dates. If a listing is missing, contact the team for alternatives.

What should I provide to check dates?
Choose a vehicle, pickup date and optional return date. Include the city or ZIP, preferred meeting times, passenger and bag count, and any venue restrictions. Provide your name and a way to reach you through the reservation form. Confirm the exact car, dates, delivery and return arrangements, included miles, excess mileage, total charges and security hold with the team before committing.

## Occasions and events

${link('Wedding car rentals', 'wedding')}: Ceremonies, portraits, reception arrivals and getaways. Provide the venue, photography schedule and approved driver.
${occasions.map(page => link(page.heading,page.slug) + ': ' + page.lead + '\n  ' + page.question + ' ' + page.answer).join('\n')}

Birthdays, anniversaries, proposals and graduation or prom inquiries require the same driver and insurance approval. For a photoshoot, music video, commercial production, display or product launch, describe the intended use, venue permission, access times and photography needs for review. Self-drive rental does not include a chauffeur.

## Delivery areas and airports

${locations.map(({ area, slug }) => link(area, 'locations/' + slug)).join('\n')}

Delivery by arrangement includes homes, hotels, venues and private terminals. Ask about Anaheim, Malibu, Hollywood, West Hollywood, Downtown Los Angeles, La Jolla, the Gaslamp Quarter, Temecula and other Inland Empire addresses. For Los Angeles International Airport (LAX) or John Wayne Airport (SNA), confirm the meeting point and flight details. Permission to drive in an area does not guarantee delivery there.

## Compare rentals by city

${localPicks.map(page => link(page.heading,page.slug) + ': ' + page.lead).join('\n')}

## Collections by make

${brands.map(({ name, slug }) => link(name + ' rentals', slug)).join('\n')}

## Rental guides

${link('All rental guides', 'guides')}
${guides.map(({ heading, path }) => link(heading, path)).join('\n')}

## Rental questions and answers

${link('Frequently asked questions', 'faq')}: Answers from the public FAQ. Vehicle-specific terms may vary.

${answers.join('\n\n')}

## Company and policies

${link('Vehicle owner program', 'partner')}: Apply to list a car with Prestige Luxor.
${link('Privacy policy', 'privacy')}
${link('Website terms', 'terms')}
${link('Public sitemap', 'sitemap.xml')}${instagram ? `\n- [Official Instagram](${instagram})` : ''}
`;
}
