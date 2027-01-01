import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {refineNewportPage} from '../scripts/newport-page.mjs';
import {vehicleSeoTitle} from '../src/vehicle-content.js';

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
