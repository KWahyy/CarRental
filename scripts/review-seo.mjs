// Read the production build only. The existing SEO suite checks all sitemap
// destinations, structured data, internal links and vehicle page shells.
import { existsSync, readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';
import { occasions } from './occasions.mjs';
import { fleet } from '../dist/src/fleet-data.js';

const origin = 'https://www.prestigeluxor.com';
const read = file => readFileSync(existsSync(`dist/${file}`) ? `dist/${file}` : `server-pages/${file}`, 'utf8');
const sitemap = read('sitemap.xml');
const hubs = ['index.html', 'fleet.html'].map(file => parseHTML(read(file)).document);
const errors = [];
const seen = new Map();
const collections = [
  ['maybach', /maybach/i, /maybach-/],
  ['g-wagon', /g[ -]?(wagon|class|63)/i, /-(?:g63|brabus-g800)-/],
  ['mclaren', /mclaren/i, /^mclaren-/],
];

for (const [slug, topic, vehicle] of collections) {
  const path = '/' + slug;
  const url = origin + path;
  const check = (ok, message) => { if (!ok) errors.push(`${path} — ${message}`); };
  check(sitemap.split(`<loc>${url}</loc>`).length === 2, 'Expected one sitemap entry');
  check(hubs.some(doc => doc.querySelector(`a[href="${path}"]:not([rel~="nofollow"])`)), 'Missing homepage or fleet link');
  if (!existsSync(`dist/${slug}.html`)) {
    check(false, 'Missing built collection');
    continue;
  }
  const { document } = parseHTML(read(`${slug}.html`));
  for (const meta of document.querySelectorAll('meta[name]')) {
    if (/^(robots|googlebot|bingbot)$/i.test(meta.name))
      check(!/\b(noindex|nofollow|none)\b/i.test(meta.content), 'Blocked crawler directive');
  }
  function field(selector, attr) {
    const nodes = document.querySelectorAll(selector);
    const value = (attr ? nodes[0]?.getAttribute(attr) : nodes[0]?.textContent)?.trim() || '';
    check(nodes.length === 1 && value && !/\b(undefined|null|NaN)\b/i.test(value), `Missing, duplicate or invalid ${selector}`);
    return value;
  }
  check(field('link[rel="canonical"]', 'href') === url, 'Wrong canonical');
  check(field('meta[property="og:url"]', 'content') === url, 'Wrong sharing URL');
  for (const selector of ['title', 'h1', 'meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]']) {
    const value = field(selector, selector.startsWith('meta') ? 'content' : null);
    check(topic.test(value), `Off-topic ${selector}`);
    const key = selector + ':' + value.toLowerCase();
    check(!seen.has(key), `${selector} duplicates ${seen.get(key)}`);
    seen.set(key, path);
  }
  const relevant = new Set(fleet.filter(car => vehicle.test(car.slug)).map(car => '/cars/' + car.slug));
  const links = new Set([...document.querySelectorAll('main a[href^="/cars/"]:not([rel~="nofollow"])')].map(a => a.getAttribute('href')));
  for (const link of links) check(relevant.has(link), `Unrelated or unknown vehicle ${link}`);
  check([...links].filter(link => relevant.has(link)).length >= 2, 'Need two distinct relevant vehicle links');
}

for (const page of occasions) {
  const path='/'+page.slug;
  const {document}=parseHTML(read(page.slug+'.html'));
  const targets=new Set([...document.querySelectorAll('.occasion-car')].map(link=>link.getAttribute('href')));
  if (!hubs.every(doc=>doc.querySelector('a[href="'+path+'"]'))) errors.push(path+' missing from site navigation');
  if (!document.querySelector('.occasion-contact a[href^="tel:"]') || !document.querySelector('.occasion-contact a[href^="mailto:"]')) errors.push(path+' missing planning contacts');
  const listed=page.choices.filter(([slug])=>fleet.some(car=>car.slug===slug&&Number(car.price)>0));
  if (targets.size < 2 || targets.size !== listed.length || !listed.every(([slug])=>targets.has('/cars/'+slug))) errors.push(path+' check featured cars against active inventory');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  await import('./check-seo.mjs');
  console.log('Collection checks passed. Editorial and visual review still required before preview approval.');
}
