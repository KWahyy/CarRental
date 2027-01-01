import {parseHTML} from 'linkedom';
export function refineNewportPage(html,page,inventory,enhancements){
 if(page.slug!=='newport-beach-exotic-car-rental')return html;
 const {document}=parseHTML(html);
 document.body.classList.add('newport-page');
 const style=document.createElement('link');style.rel='stylesheet';style.href='/src/newport-page.css';document.head.append(style);
 document.querySelector('meta[property="og:image"]')?.setAttribute('content','https://www.prestigeluxor.com/assets/locations/newport-coast-generated.jpg');
 const main=document.querySelector('main');main.className='newport-main';
 const evo = inventory.find(car => car.slug === '2022-lamborghini-huracan');
 const exploreCar = evo
   ? `<a href="/cars/${evo.slug}">Explore the blue 2022 Huracán EVO Spyder ↗</a>`
   : '<a href="/fleet">Browse the fleet ↗</a>';
 main.innerHTML=`
 <section class="nb-hero"><div class="nb-hero-copy"><p class="nb-kicker">Prestige Luxor / Newport Beach</p><h1>Exotic car rental.<br><em>A Newport state of mind.</em></h1><p>Ocean air. An open itinerary. A car that makes the whole stay feel different.</p><div class="nb-actions"><a class="nb-button" href="#nb-cars">Find your coastal drive <span>↗</span></a><a href="#location-quote">Arrange delivery →</a></div><span class="nb-hero-note">Newport Beach · Newport Coast · Corona del Mar</span></div><figure><img src="/assets/locations/newport-coast-generated.jpg" alt="AI-generated coastal driving scene inspired by Newport Coast; illustrative vehicle" width="1536" height="1024" fetchpriority="high"><figcaption>THE COAST IS CALLING <span>01 / NEWPORT BEACH</span></figcaption></figure></section>
 <section class="nb-intro"><p class="nb-kicker">Your stay, beautifully considered</p><h2>Less planning.<br><em>More Pacific.</em></h2><div><p>From a Newport Coast getaway to a dinner in Corona del Mar, choose the car around the way you want to spend your time.</p><p>Prestige Luxor coordinates delivery to an agreed hotel, residence or meeting point. Share your dates and address; our team personally confirms the car, timing and final price.</p></div></section>
 <section class="nb-cars" id="nb-cars"><header><div><p class="nb-kicker">Choose your pace</p><h2>What does your<br><em>weekend look like?</em></h2></div><a href="/fleet">Explore the full fleet ↗</a></header><div class="nb-choices"><article><span>01 / OPEN AIR</span><h3>Take the long way.</h3><p>A convertible for two, coastal views and a little more sky. Check luggage space before choosing your car.</p>${exploreCar}</article><article><span>02 / AN ENTRANCE</span><h3>Make it an occasion.</h3><p>A distinctive arrival for a celebration, dinner or wedding. Share your timing and venue access with the team.</p><a href="/wedding">Plan a wedding arrival ↗</a></article><article><span>03 / ROOM TO RELAX</span><h3>Bring the whole stay.</h3><p>Choose a luxury SUV when passengers and bags are part of the itinerary. Confirm capacity for your group.</p><a href="/cars/rolls-royce-cullinan-black-badge-rental">Explore the Cullinan Black Badge ↗</a></article></div></section>
 <section class="nb-harbor"><figure><img src="/assets/locations/newport-harbor-daylight.jpg" alt="AI-generated Newport-inspired harbor with yachts and bright white waterfront homes" width="1536" height="1024" loading="lazy"><figcaption>Blue skies. Harbor time.</figcaption></figure><div><p class="nb-kicker">One destination. Your own rhythm.</p><h2>From the harbor<br><em>to the coast.</em></h2><dl><div><dt>Newport Beach</dt><dd>Hotel stays, harbor plans and evenings out. Send your address and preferred handoff time.</dd></div><div><dt>Newport Coast &amp; Corona del Mar</dt><dd>Private stays and special occasions. Let us know about gated access, valet arrangements or steep driveways.</dd></div><div><dt>Arriving at John Wayne Airport?</dt><dd>Share your flight and destination so we can arrange a permitted meeting point. <a href="/locations/sna-exotic-car-delivery">Plan your SNA arrival ↗</a></dd></div></dl></div></section>
 <section class="nb-process"><p class="nb-kicker">A personal handoff</p><h2>Your arrival, in three steps.</h2><ol><li><strong>Choose your car.</strong><p>Send your preferred vehicle, dates and delivery address.</p></li><li><strong>We confirm the details.</strong><p>Your team member confirms availability, pricing and rental requirements.</p></li><li><strong>Enjoy the drive.</strong><p>Complete approval and your agreement, then meet us at the confirmed handoff.</p></li></ol><p class="nb-short">Only need a few hours? Include your exact times. Short-duration requests are reviewed individually; availability and minimum charges vary.</p></section>
 ${enhancements}
 <aside class="nb-finish"><p>Make a little more of your time on the coast.</p><a href="/guides/orange-county-exotic-car-weekend">Plan an Orange County weekend ↗</a><small>Coastal scenes are AI-generated illustrations, not photographs of our fleet or delivery locations. View individual vehicle listings for actual car photos.</small></aside>`;
 if (evo) {
   const photo = '/assets/owned-fleet/huracan-evo/cover.jpg';
   const query = new URLSearchParams({ vehicle: evo.slug, city: 'Newport Beach' });
   const price = Number(evo.price);
   const rate = price > 0 ? 'From ' + new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0}).format(price) + ' / day' : '';
   const hero = main.querySelector('.nb-hero');
   hero.className = 'nb-evo';
   hero.innerHTML = `
     <div class="nb-evo-heading"><p>Newport Beach exotic car rental</p>
       <h1>Lamborghini<br><em>Huracán EVO.</em></h1></div>
     <figure><img src="${photo}" width="1200" height="630" alt="Our blue Lamborghini Huracán EVO Spyder with its top down at sunset" fetchpriority="high"></figure>
     <div class="nb-evo-book"><p>Take our blue Spyder down the coast. Arrange delivery to your Newport Beach hotel or residence.</p>
       ${rate ? `<strong>${rate}</strong>` : ''}
       <a class="nb-button" data-newport-evo-dates href="/booking?${query.toString().replaceAll('&','&amp;')}">Check my dates <span aria-hidden="true">→</span></a>
     </div>`;
   document.querySelector('meta[property="og:image"]')?.setAttribute('content', 'https://www.prestigeluxor.com' + photo);
 }
 const copy=main.querySelector('.location-quote-copy');if(copy)copy.innerHTML='<p>Let’s plan your arrival</p><h2>Your Newport drive starts here.</h2><span>Choose your car and dates. A team member will contact you to confirm availability and final pricing before your reservation is finalized.</span>';
 return '<!doctype html>\n'+document.documentElement.outerHTML;
}
