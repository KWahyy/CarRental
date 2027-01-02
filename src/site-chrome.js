import { isPublicRentalPath } from './webmcp-core.js';
import { decorateDateFields } from './date-fields.js';
// Public navigation has one source of truth. Private documents/admin deliberately opt out.
export const primaryNavigation = [
  ['Fleet','/fleet'],['Weddings','/wedding'],['Consignment','/partner'],
];
const footerGroups = [
 ['Explore',[...primaryNavigation,['Customer experience','/#customer-care'],['Start a reservation','/#quote']]],
 ['Destinations',[['Los Angeles','/locations/los-angeles-exotic-car-rental'],['Orange County','/locations/orange-county-exotic-car-rental'],['Palm Springs','/locations/palm-springs-exotic-car-rental'],['San Diego','/locations/san-diego-exotic-car-rental']]],
 ['Company',[['About us','/about'],['Rental policies','/rental-policies'],['FAQ','/faq'],['Privacy','/privacy'],['Terms','/terms'],['Instagram','https://www.instagram.com/prestige.luxor/'],['Admin login','/admin/']]],
];
const links = (items,path) => items.map(([label,href])=>`<a href="${href}"${path===href?' aria-current="page"':''}${href==='/admin/'?' rel="nofollow"':''}>${label}</a>`).join('');
export function sharedFooter(path,year) {
 return `<footer class="site-footer shared-site-footer"><div class="footer-main"><a class="brand footer-brand" href="/" aria-label="Prestige Luxor home"><span class="footer-logo-frame"><img class="brand-logo-wide" src="/assets/prestige-luxor-logo-light.png" alt="Prestige Luxor" width="1684" height="315" loading="lazy" /></span></a><div class="pickup-address">
    <span class="pickup-kicker"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/></svg>Pickup by appointment</span>
    <address>212 Technology Drive, Unit K<span>Irvine, CA 92618</span></address>
    <a href="https://www.google.com/maps/dir/?api=1&amp;destination=212%20Technology%20Drive%20Unit%20K%2C%20Irvine%2C%20CA%2092618">Directions <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M5 19 19 5M6 5h13v13"/></svg></a>
  </div><iframe class="pickup-map" title="Map of Prestige Luxor pickup at 212 Technology Drive, Unit K, Irvine, CA 92618" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" src="https://www.google.com/maps?q=212%20Technology%20Drive%2C%20Irvine%2C%20CA%2092618&amp;z=16&amp;output=embed" width="368" height="202" allowfullscreen></iframe><div class="footer-contact"><a href="tel:+19496200024"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M6 3h3l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v3a3 3 0 0 1-3 3A17 17 0 0 1 3 6a3 3 0 0 1 3-3Z"/></svg>Call (949) 620-0024</a><a href="sms:+19496200024"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M21 11.5a9 8.5 0 0 1-12.5 7.8L3 21l1.6-4.7A9 8.5 0 1 1 21 11.5Z"/></svg>Text</a><a href="mailto:Contact@prestigeluxor.com"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M3 5h18v14H3ZM3 6l9 7 9-7"/></svg>Email</a></div></div><div class="footer-columns">${footerGroups.map(([label,items])=>`<nav class="footer-links" aria-label="Footer ${label.toLowerCase()}"><h3>${label}</h3>${links(items,path)}</nav>`).join('')}</div><div class="footer-bottom"><span>© ${year} Prestige Luxor. All rights reserved.</span><span>Rental approval required. Rates subject to availability.</span></div></footer>`;
}
export function applySiteHeader(document,path) {
 const home=path==='/';
 const reserve=document.querySelector('#vehicle-request')?'#vehicle-request':document.querySelector('#location-quote')?'#location-quote':'/#quote';
 const header=`<header class="site-header shared-site-header${home?'':' scrolled'}" data-header data-shared-header data-home="${home}">
 <a class="brand" href="/" aria-label="Prestige Luxor home"><img class="brand-logo brand-logo-wide" src="/assets/prestige-luxor-logo-light.png" alt="Prestige Luxor" width="1684" height="315" /></a>
 <nav class="desktop-nav" aria-label="Primary navigation">${links(primaryNavigation,path)}</nav>
 <div class="header-actions"><a class="ghost-button" href="tel:+19496200024" aria-label="Call Prestige Luxor">Call</a><a class="primary-button compact" href="${reserve}">Reserve</a></div>
 <a class="mobile-header-call" href="tel:+19496200024" aria-label="Call Prestige Luxor">Call</a>
 <button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="site-mobile-menu" data-menu-toggle><span></span><span></span></button></header>`;
 const mobile=`<nav class="mobile-menu shared-mobile-menu" id="site-mobile-menu" data-mobile-menu aria-label="Mobile navigation" hidden>${links(primaryNavigation,path)}<a href="tel:+19496200024">Call</a><a href="${reserve}">Reserve</a></nav>`;
 document.querySelectorAll('body > header,[data-mobile-menu]').forEach(node=>node.remove());
 document.body.insertAdjacentHTML('afterbegin',header+mobile);
}
export function applySiteChrome(document,{path='/',year=2026}={}) {
 path=path.replace(/\.html$/,'').replace(/\/index$/,'/')||'/';
 if(/^\/(admin(?:\/|$)|quote$|agreement$)/.test(path)) return;
 if(!document.querySelector('main')) return;
 if(isPublicRentalPath(path)&&!document.querySelector('[data-rental-agent-tools]'))document.body.insertAdjacentHTML('beforeend','<script type="module" src="/src/webmcp.js" data-rental-agent-tools></script>');
 decorateDateFields(document);
 applySiteHeader(document,path);
 const footer=sharedFooter(path,year);
 document.querySelectorAll('body > footer').forEach(node=>node.remove());
 const main=document.querySelector('main');
 if (!main.id) main.id='main-content';
 const skip=document.querySelector('a.skip-link') || document.createElement('a');
 skip.className='skip-link';
 skip.setAttribute('href','#'+main.id);
 skip.textContent='Skip to content';
 document.body.prepend(skip);
 document.body.insertAdjacentHTML('beforeend',footer);
 if(!document.querySelector('[data-call-prompt]')) {
  document.body.insertAdjacentHTML('beforeend', `<dialog class="call-prompt" data-call-prompt aria-labelledby="call-prompt-title" aria-describedby="call-prompt-copy" hidden>
   <div class="call-prompt-layout">
    <button class="call-prompt-close" type="button" data-call-prompt-close aria-label="Dismiss call invitation"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" stroke="currentColor" stroke-width="1.6"><path d="M3 3l12 12M15 3 3 15"/></svg></button>
    <div class="call-prompt-content">
     <p class="call-prompt-label">24/7 reservations</p>
     <h2 class="call-prompt-title" id="call-prompt-title" tabindex="-1" autofocus>Have dates in mind?</h2>
     <p class="call-prompt-copy" id="call-prompt-copy">Call for availability, Irvine pickup or delivery.</p>
     <a class="call-prompt-link" href="tel:+19496200024"><span class="call-prompt-action">Call</span> <span class="call-prompt-number">(949) 620-0024</span></a>
     <button class="call-prompt-later" type="button" data-call-prompt-later>Keep browsing</button>
    </div>
    <figure class="call-prompt-media">
     <img class="call-prompt-photo" data-call-photo width="1200" height="630" alt="" />
     <figcaption class="call-prompt-caption"></figcaption>
    </figure>
   </div>
  </dialog><script type="module" src="/src/call-prompt.js"></script>`);
  document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/src/call-prompt.css" data-call-prompt-style />');
 }
 if(!document.querySelector('[data-shared-nav-script]'))document.body.insertAdjacentHTML('beforeend','<script type="module" src="/src/site-navigation.js" data-shared-nav-script></script>');
 if(!document.querySelector('[data-public-mobile-style]'))document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/src/public-mobile.css" data-public-mobile-style />');
 if(!document.querySelector('[data-shared-nav-style]'))document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/src/site-navigation.css" data-shared-nav-style />');
}
