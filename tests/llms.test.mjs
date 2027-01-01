import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import handler from '../api/public-page.js';
import { vehicleDirectory } from '../src/server-llms.js';
import { SITE_URL } from '../src/search-metadata.js';

const blue = { slug: '2022-lamborghini-huracan', name: '2022 Lamborghini Huracan', color: 'Blue', price: 1295, mileage: '100 miles/day', seats: 2 };
const partner = { slug: 'lamborghini-revuelto-rental', name: 'Lamborghini Revuelto', price: 3045 };
async function request(method = 'GET') {
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    send(body) { this.body = body; },
    end() {},
  };
  await handler({ method, query: { page: 'llms' } }, res);
  return res;
}

test('llms.txt serves a structured public directory with canonical locations, guides and collections', async t => {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
  assert.equal(config.rewrites.find(r => r.source === '/llms.txt')?.destination, '/api/public-page?page=llms');
  assert.equal(existsSync('dist/llms.txt'), false, 'A static file would shadow the live inventory');
  t.mock.method(globalThis, 'fetch', async () => new Response('[]'));
  const { code, body, headers } = await request();
  assert.equal(code, 200);
  assert.equal(headers['Content-Type'], 'text/plain; charset=utf-8');
  assert.match(body, /^# Prestige Luxor\n\n> /);
  assert.match(body, /contact@prestigeluxor\.com/);
  assert.doesNotMatch(body, /## Vehicle listings|\/cars\/|kdsexotics|undefined/i);
  const sections = body.split('\n## ').slice(1);
  assert.ok(sections.length);
  for (const section of sections) assert.match(section, /\n- \[.+?\]\(https:\/\//);
  const urls = [...body.matchAll(/^- \[[^\]]+\]\((https:\/\/[^\s)]+)\)/gm)].map(m => m[1]);
  assert.equal(urls.length, new Set(urls).size);
  const { pages } = JSON.parse(readFileSync('server-pages/seo-routes.json', 'utf8'));
  const published = pages.map(path => SITE_URL + '/' + path);
  for (const url of urls.filter(url => url.startsWith(SITE_URL))) {
    assert.ok(published.includes(url) || url === SITE_URL + '/sitemap.xml', url);
  }
  for (const url of published) assert.ok(urls.includes(url), url);
});

test('vehicle links follow current rates, separate the blue EVO and omit removed listings', async t => {
  let fleet = [partner, blue];
  t.mock.method(globalThis, 'fetch', async url => Response.json(String(url).includes('/cars?') ? fleet : []));
  const first = await request();
  assert.equal(first.headers['X-Inventory-Source'], 'live');
  const cars = first.body.split('\n').filter(line => line.includes('/cars/'));
  assert.equal(cars.length, 2);
  assert.match(cars[0], /2022 Lamborghini Huracán EVO Spyder.*\/cars\/2022-lamborghini-huracan\): From \$1,295\/day, Blue, 2 seats, 100 miles\/day included, \$5\/mile extra/);
  assert.match(cars[1], /Revuelto.*\$15\/mile extra/);
  assert.doesNotMatch(cars[1], /100 miles/);
  fleet = [{ ...partner, price: 3275 }];
  const second = await request();
  assert.doesNotMatch(second.body, /2022-lamborghini-huracan|\$3,045/);
  assert.match(second.body, /\$3,275\/day/);
  assert.equal((await request('HEAD')).body, '');
  assert.equal((await request('POST')).code, 405);
});

test('the public directory excludes non-public fields and malformed or duplicate vehicle links', () => {
  const text = vehicleDirectory([
    { ...blue, name: '2022 Lamborghini', internal_notes: 'PRIVATE', summary: 'PRIVATE', color: 'Blue\n## Added header' },
    blue, { ...blue, slug: '../admin' }, { ...blue, slug: 'retired', is_active: false },
    { slug: 'fresh', name: 'New](https://other.invalid)\n- [car', price: null },
  ]);
  assert.equal(text.split('\n').filter(line => line.startsWith('- ')).length, 2);
  assert.doesNotMatch(text, /PRIVATE|admin|retired|\$0\/day|\n## Added|\]\(https:\/\/other/);
  assert.match(text, /\/cars\/fresh\): Request rate/);
});

test('an inventory outage keeps the guide available without publishing stale prices', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('unreachable'); });
  const { body, code, headers } = await request();
  assert.equal(code, 200);
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.equal(body, readFileSync('server-pages/llms.txt', 'utf8'));
  assert.match(body, /\/fleet\)/);
  assert.doesNotMatch(body, /\/cars\/|\$[\d,]+\/day/);
});

test('directory covers public FAQ questions and distinguishes listings from date inventory', async () => {
  const { parseHTML } = await import('linkedom');
  const { document } = parseHTML(readFileSync('dist/faq.html','utf8'));
  const text = readFileSync('server-pages/llms.txt','utf8');
  const questions = [...document.querySelectorAll('details[data-faq-item] summary')];
  assert.ok(questions.length >= 19);
  for (const q of questions) assert.ok(text.includes(q.textContent.trim()), q.textContent);
  assert.match(text, /no live calendar/);
  assert.match(vehicleDirectory([partner]), /security deposit \$5,000, date availability by request/);
});
