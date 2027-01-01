import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadPublicInventory } from './public-inventory.js';
import { SITE_URL } from './search-metadata.js';
import { exteriorForVehicle, seatsForVehicle, vehicleDisplayName, vehicleYear } from './vehicle-content.js';
import { partnerTerms } from './partner-terms.js';
import { additionalMileageRate } from './vehicle-rental-info.js';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const featuredSlug = '2022-lamborghini-huracan';

// Keep inventory fields on one line and inside the original Markdown link or note.
const plain = value => String(value ?? '').replace(/[<>[\]\\]/g, '').replace(/\s+/g, ' ').trim();

export function vehicleDirectory(fleet) {
  const rows = new Map();
  for (const car of fleet) {
    const slug = car.slug;
    if (car.is_active === false || !/^[a-z0-9][a-z0-9-]*$/.test(slug || '') || !car.name || rows.has(slug)) continue;
    const model = plain(vehicleDisplayName(car));
    if (!model) continue;
    const title = [plain(vehicleYear(car)), model].filter(Boolean).join(' ');
    const price = Number(car.price);
    const color = plain(exteriorForVehicle(car));
    const miles = /^(\d+)\s*(?:miles?|mi)\s*(?:\/|per)\s*day$/i.exec(plain(car.mileage))?.[1];
    const partner = partnerTerms(slug);
    const details = [
      Number.isFinite(price) && price > 0 ? `From ${money.format(price)}/day` : 'Request rate',
      color && !model.toLowerCase().includes(color.toLowerCase()) ? color : '',
      seatsForVehicle(car),
      miles && `${miles} miles/day included`,
      partner ? `$${partner.extra}/mile extra` : `${additionalMileageRate} extra`,
      !miles && 'confirm included mileage',
      partner ? 'security deposit ' + partner.deposit : 'security deposit from $1,000',
      'date availability by request',
    ].filter(Boolean);
    rows.set(slug, { model, line: `- [${title}](${SITE_URL}/cars/${slug}): ${details.join(', ')}.` });
  }
  if (!rows.size) return '';
  const entries = [...rows].sort(([a, x], [b, y]) =>
    Number(b === featuredSlug) - Number(a === featuredSlug) || x.model.localeCompare(y.model, 'en')
  );
  return `
## Vehicle listings

Inventory retrieved (UTC): ${new Date().toISOString()}. ${entries.length} active listings. This time refers to fleet data, not a check of booked dates.

Standard starting rates in USD before promotions. Check each vehicle page for photos, current offers and terms. Confirm any unlisted mileage allowance with the rental team.

${entries.map(([, row]) => row.line).join('\n')}
`;
}

export default async function llmsHandler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const summary = await readFile(join(process.cwd(), 'server-pages', 'llms.txt'), 'utf8');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  let inventory;
  try {
    inventory = await loadPublicInventory();
  } catch {
    // Keep the permanent links available without quoting stale rates or archived cars.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Inventory-Source', 'build-fallback');
    return res.status(200).send(req.method === 'HEAD' ? '' : summary);
  }
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.setHeader('X-Inventory-Source', 'live');
  return res.status(200).send(req.method === 'HEAD' ? '' : summary + vehicleDirectory(inventory.fleet));
}
