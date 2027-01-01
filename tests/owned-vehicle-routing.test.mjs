import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {refineNewportPage} from '../scripts/newport-page.mjs';
import {refineIrvinePage} from '../scripts/irvine-page.mjs';
import {featuredHuracan} from '../scripts/featured-huracan.mjs';
import {vehicleSeoTitle} from '../src/vehicle-content.js';

test('the county feature leaves the delivery city open and never promotes a substitute as the blue EVO', () => {
  const partner = {slug: 'lamborghini-huracan-evo-spyder-rental', price: 1245};
  const blue = {slug: '2022-lamborghini-huracan', price: 1395};
  const feature = featuredHuracan([partner, blue]);
  assert.equal(feature.booking, '/booking?vehicle=2022-lamborghini-huracan');
  assert.equal(feature.details, '/cars/2022-lamborghini-huracan');
  assert.equal(feature.rate, '$1,395');
  assert.equal(featuredHuracan([partner]), null);
  assert.equal(featuredHuracan([{...blue, price: null}]), null);
});

test('Irvine hero and first fleet card link to the blue EVO and prefill Irvine', () => {
  const blue = {slug: '2022-lamborghini-huracan', name:'2022 Lamborghini Huracan', price: 1295, mileage: '100 miles/day'};
  const render = inventory => parseHTML(refineIrvinePage(
    '<html><head><meta property="og:image" content="/fallback.jpg"></head><body><main></main></body></html>',
    {slug: 'irvine-exotic-car-rental'}, inventory, ''
  )).document;
  const page = render([blue]);
  for (const selector of ['.irv-hero', '.irv-car']) {
    const section = page.querySelector(selector);
    assert.equal(section.querySelector('a[href^="/cars/"]').getAttribute('href'), '/cars/' + blue.slug);
    assert.equal(section.querySelector('a[href^="/booking"]').getAttribute('href'), '/booking?vehicle=' + blue.slug + '&city=Irvine');
    assert.ok(section.textContent.includes('$1,295'));
  }
  assert.ok(page.querySelector('meta[property="og:image"]').content.endsWith('/huracan-evo/cover.jpg'));
  const fallback = render([]);
  assert.equal(fallback.querySelector('.irv-evo'), null);
  assert.equal(fallback.querySelector('meta[property="og:image"]').content, '/fallback.jpg');
});

test('owned Huracan URL reaches its own inventory page instead of a partner listing', () => {
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
  const path='/cars/2022-lamborghini-huracan';
  assert.equal(config.redirects.find(rule=>rule.source===path),undefined);
  const html=config.redirects.find(rule=>rule.source===path+'.html');
  assert(!html || html.destination===path);
  assert(config.rewrites.some(rule=>rule.source==='/cars/:slug' && rule.destination==='/api/public-page?page=cars/:slug'));
});

test('Newport links to the same blue EVO for browsing and booking', () => {
  const blue = {slug: '2022-lamborghini-huracan', name: '2022 Lamborghini Huracan', price: 1295};
  const black = {slug: 'lamborghini-huracan-evo-spyder-rental', name: 'Lamborghini Huracan EVO Spyder'};
  const render = inventory => parseHTML(refineNewportPage(
    '<html><head></head><body><main></main></body></html>',
    {slug: 'newport-beach-exotic-car-rental'}, inventory, ''
  )).document;
  const page = render([black, blue]);
  const booking = new URL(page.querySelector('[data-newport-evo-dates]').getAttribute('href'), 'https://www.prestigeluxor.com');
  assert.equal(booking.pathname, '/booking');
  assert.equal(booking.searchParams.get('vehicle'), blue.slug);
  assert.equal(booking.searchParams.get('city'), 'Newport Beach');
  assert.equal(page.querySelector('.nb-choices article a').getAttribute('href'), '/cars/' + blue.slug);
  assert.equal(vehicleSeoTitle(blue), '2022 Lamborghini Huracán EVO Spyder Rental in Orange County | Prestige Luxor');
  assert.equal(vehicleSeoTitle(black), 'Lamborghini Huracan EVO Spyder Rental Los Angeles | Prestige Luxor');

  const unavailable = render([black]);
  assert.equal(unavailable.querySelector('[data-newport-evo-dates]'), null);
  assert.equal(unavailable.querySelector('.nb-choices article a').getAttribute('href'), '/fleet');
});
