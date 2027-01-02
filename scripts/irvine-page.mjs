import {parseHTML} from 'linkedom';
import {featuredHuracan} from './featured-huracan.mjs';
import {fleetPictureMarkup} from '../src/supabase-fleet.js';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function refineIrvinePage(html,page,inventory,enhancements){
 if(page.slug!=='irvine-exotic-car-rental')return html;
 const {document}=parseHTML(html);
 document.body.classList.add('irvine-page');
 const css=document.createElement('link');css.rel='stylesheet';css.href='/src/irvine-page.css';document.head.append(css);
 const evo = featuredHuracan(inventory, 'Irvine');
 if (evo) document.querySelector('meta[property="og:image"]')?.setAttribute('content', 'https://www.prestigeluxor.com' + evo.cover);
 const picks=[evo?.car.slug ?? 'rolls-royce-cullinan-black-badge-rental','mercedes-maybach-gls-600-rental','mclaren-720s-spider-rental'].map(slug=>inventory.find(c=>c.slug===slug)).filter(Boolean);
 const cars=[...picks,...inventory.filter(c=>!picks.includes(c))].slice(0,3);
 const photo=car=>[...(car?.car_photos||[])].sort((a,b)=>Number(a.position)-Number(b.position)).find(p=>p.url)?.url||car?.image_url||car?.image;
 const picture=(car,priority=false)=>fleetPictureMarkup(photo(car),{alt:car.name,width:1400,height:1050,loading:priority?'eager':'lazy',updatedAt:car.updated_at});
 const roles=[evo ? '2022 Lamborghini · Blue' : 'A considered arrival','Room for the whole stay','Make the weekend yours'];
 const cards=cars.map((car,i)=>{
   const featured = car === evo?.car;
   const booking = featured ? evo.booking : `/booking?vehicle=${encodeURIComponent(car.slug)}&city=Irvine`;
   return `<article class="irv-car">
     <a href="/cars/${esc(car.slug)}" aria-label="Explore ${esc(featured ? evo.name : car.name)}">
       ${featured ? `<img src="${evo.rear}" width="1200" height="630" alt="Rear view of our blue Huracán EVO Spyder at sunset" loading="lazy" decoding="async">` : picture(car)}
     </a>
     <div><p class="irv-kicker">${roles[i]}</p><h3>${featured ? 'Huracán EVO Spyder' : esc(car.model || car.name)}</h3>
       <p class="irv-rate">From <strong>$${Number(car.price).toLocaleString('en-US')}</strong> / day</p>
       <a href="${esc(booking)}">${featured ? 'Check my dates' : 'Book this drive'} <span aria-hidden="true">↗</span></a>
     </div>
   </article>`;
 }).join('');
 const main=document.querySelector('main');main.className='irv-main';
 main.innerHTML=`<section class="irv-hero${evo ? ' irv-evo' : ''}" aria-labelledby="irv-title">
   <div class="irv-hero-copy">
     <p class="irv-kicker">Prestige Luxor / Irvine, California</p>
     <h1 id="irv-title">Luxury &amp; exotic<br><em>car rental in Irvine.</em></h1>
     ${evo ? `<p class="irv-lead">Request our blue ${esc(evo.name)} for pickup in Irvine or delivery to your door.</p>
     <div class="irv-actions"><a class="irv-button" href="${esc(evo.booking)}">Check my dates <span aria-hidden="true">→</span></a><a href="#irvine-cars">Explore the fleet ↓</a></div>
     <p class="irv-hero-note">From <strong>${evo.rate}/day</strong>${evo.car.mileage ? ' · ' + esc(evo.car.mileage) + ' included' : ''}</p>` :
     `<p class="irv-lead">Compare daily rates and request delivery to your Irvine hotel, home or office.</p>
     <div class="irv-actions"><a class="irv-button" href="#irvine-cars">Find your drive <span>↗</span></a><a href="#location-quote">Plan your delivery →</a></div>
     <p class="irv-hero-note">Hotel · Residence · Business address</p>`}
   </div>
   ${evo ? `<figure><a href="${evo.details}"><img src="${evo.cover}" alt="Blue ${esc(evo.name)} with the top down at sunset" width="1200" height="630" fetchpriority="high"></a>
     <figcaption>THE IRVINE EDIT <span><a href="${evo.details}">Huracán photos &amp; details ↗</a></span></figcaption></figure>` :
     `<figure>${cars[0]?picture(cars[0],true):''}<figcaption>THE IRVINE EDIT <span>Luxury, with intention.</span></figcaption></figure>`}
 </section>
 <section class="irv-intro"><p class="irv-kicker">A different kind of daily drive</p><h2>Business in the morning.<br><em>Something more after.</em></h2>
   <p>${evo ? 'Heading from Irvine to Newport Beach? The Huracán seats two, so pack light. Extra miles are $5 each, and the refundable security hold starts at $1,000. For clients and luggage, consider the Maybach GLS 600.' : 'Consider a Maybach GLS 600 for clients and luggage, or a McLaren 720S Spider for a coastal drive from Irvine to Newport Beach. We’ll confirm the handoff address, availability and total before you book.'}</p>
 </section>
 <section id="irvine-cars" class="irv-fleet"><header><div><p class="irv-kicker">Selected from our fleet</p><h2>Find your kind of arrival.</h2></div><a href="/fleet">Explore all vehicles ↗</a></header><div class="irv-cars">${cards}</div><p class="irv-fine">Starting daily rates. Vehicle availability, delivery and final pricing are confirmed for your booking.</p></section>
 <section class="irv-plans"><div><p class="irv-kicker">Irvine, on your terms</p><h2>A full itinerary.<br><em>A simple handoff.</em></h2><p>Tell us where your day begins and ends. We’ll help arrange the details around it.</p><a href="#location-quote">Arrange your Irvine drive ↗</a></div><dl><div><dt><span>01</span> Business stays</dt><dd>For meetings around the Irvine Business Complex, choose around your passengers, luggage and parking. Share your business or hotel address so we can coordinate access.</dd></div><div><dt><span>02</span> Dinner &amp; weekend plans</dt><dd>From an evening near Irvine Spectrum to a day on the coast, match the car to the occasion. Include your return location when planning a wider Orange County trip.</dd></div><div><dt><span>03</span> Flying into SNA</dt><dd>Share your flight and onward Irvine address. We’ll confirm a permitted meeting point and handoff window. <a href="/locations/sna-exotic-car-delivery">Read the airport delivery guide ↗</a></dd></div></dl></section>
 <section class="irv-process"><p class="irv-kicker">From selection to arrival</p><h2>Three steps. Personally handled.</h2><ol><li><span>01 / SELECT</span><h3>Choose your car &amp; dates.</h3><p>Choose your vehicle and request Irvine pickup or delivery.</p></li><li><span>02 / CONFIRM</span><h3>We finalize your booking.</h3><p>Your concierge confirms availability, total pricing and rental requirements.</p></li><li><span>03 / DRIVE</span><h3>Your handoff, arranged.</h3><p>Complete approval and your agreement, then meet us at the confirmed location.</p></li></ol><p class="irv-fine">Pick up at <a href="https://www.google.com/maps/search/?api=1&amp;query=212%20Technology%20Drive%20Unit%20K%2C%20Irvine%2C%20CA%2092618">212 Technology Drive, Unit K, Irvine, CA 92618</a>. Confirm your pickup time before arriving, or request delivery to your address.</p></section>
 ${enhancements}
 <nav class="irv-nearby" aria-label="Nearby rental destinations"><p class="irv-kicker">Continue exploring Orange County</p><a href="/locations/newport-beach-exotic-car-rental">Newport Beach ↗</a><a href="/locations/orange-county-exotic-car-rental">Orange County ↗</a><a href="/rental-policies">Rental requirements ↗</a></nav>`;
 const formCopy=main.querySelector('.location-quote-copy');if(formCopy)formCopy.innerHTML='<p>Your Irvine reservation</p><h2>Let’s plan your next drive.</h2><span>No payment now. Our team will contact you to confirm availability and your final total.</span>';
 return '<!doctype html>\n'+document.documentElement.outerHTML;
}
