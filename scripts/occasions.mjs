import {vehicleDisplayName, seatsForVehicle} from '../src/vehicle-content.js';

export const occasions = [
 {
  slug:'date-night', name:'Date night', heading:'Date night car rentals',
  lead:'Dinner in Newport Beach or an anniversary in Los Angeles? Have the car delivered before you get ready, with time to learn the controls and take photos while the light is good.',
  choices:[
   ['2022-lamborghini-huracan','A sunset drive','The blue EVO Spyder seats two. Leave overnight luggage at the hotel and pack a soft bag for the 100-liter front trunk.'],
   ['porsche-911-carrera-cabriolet-rental','A coastal afternoon','Take the long way to dinner with the roof down. Check the restaurant driveway before you arrive.'],
   ['bentley-continental-gtc-rental','A dressed-up evening','For a formal dinner, check the door swing and curb access with the venue before choosing this grand tourer.']
  ],
  question:'Can I rent just for dinner?',
  answer:'The rates here are per day. Send your preferred start and return times for an evening quote. For a surprise, arrange handoff with the approved driver. If your partner will drive, they need approval in advance.',
  link:['/guides/convertibles','Compare convertibles for two'],
  prompt:'Plan a date night', detail:'Dinner time, delivery address, parking arrangements and the return window.'
 },
 {
  slug:'business-travel', name:'Business travel', heading:'Business travel car rentals',
  lead:'Flying into John Wayne Airport for meetings in Irvine? Arrange a self-drive rental around your arrival, client visits and return flight. For a tight first meeting, ask about delivery to your hotel the evening before.',
  choices:[
   ['mercedes-maybach-s580-rental','Client meetings','Choose the sedan for a lower entry height and a separate trunk. Check case dimensions if more than one colleague is traveling.'],
   ['range-rover-p400-se-rental','Several stops','For site visits with equipment, share the size of your largest case and the clearance at your hotel garage.'],
   ['cadillac-escalade-esv-rental','Team travel','Count the driver in your group. Confirm usable cargo space with the third row up before bringing everyone’s luggage.']
  ],
  question:'Can my assistant arrange the rental?',
  answer:'An assistant can start the inquiry. Identify who will drive, who will pay and whose name should appear on the receipt. Confirm payment requirements with us before you commit. Each driver needs approval and must be available for the agreed handoff.',
  link:['/locations/sna-exotic-car-delivery','Plan a John Wayne Airport handoff'],
  prompt:'Plan a business trip',detail:'Flight details, hotel, meeting stops, passenger and bag count, and the time you need to leave for the airport.'
 },
 {
  slug:'corporate-events', name:'Corporate events', heading:'Corporate event car rentals',
  lead:'Planning a product launch, awards dinner or client reception in Orange County or Los Angeles? Start with the venue’s access window and decide whether the car will arrive with a guest or be positioned for photos.',
  choices:[
   ['rolls-royce-cullinan-black-badge-rental','Awards arrivals','Reserve space to open the rear doors fully. Ask the venue where the driver can wait between arrivals and photos.'],
   ['mclaren-720s-spider-rental','Product launches','Check overhead clearance for the doors and the angle of the entry ramp. Get written permission before planning any display or branding.'],
   ['bentley-flying-spur-rental','Executive dinners','For an approved driver bringing clients, send the guest count and a return meeting point away from the valet queue.']
  ],
  question:'Can we put a car inside the venue?',
  answer:'Indoor display requires separate approval from the venue and Prestige Luxor. Send access dimensions, floor protection requirements, load-in and removal times, and any filming or signage plans. A standard self-drive request does not authorize commercial use.',
  link:['/guides/exotic-car-delivery-hotels-airports','Coordinate hotel and venue access'],
  prompt:'Discuss an event',detail:'Event date, venue contact, intended use, requested car, approved drivers and the earliest and latest access times.'
 }
];

export function occasionPage(page,inventory,{pageShell,escapeHtml:e,publicCarPicture,formatUsd}){
 const picks=page.choices.map(([slug,label,note])=>({car:inventory.find(c=>c.slug===slug),label,note})).filter(({car})=>car&&Number(car.price)>0);
 if(!picks.length)throw Error('No matching fleet for '+page.slug);
 const card=({car,label,note},index)=>`<a class="model-choice occasion-car" href="/cars/${car.slug}">
 ${publicCarPicture(car,{alt:vehicleDisplayName(car),resize:'contain',loading:index?'lazy':'eager',fetchPriority:index?'':'high'})}
 <div class="occasion-caption"><small>${label}</small><h3>${e(vehicleDisplayName(car))}</h3><p>${note}</p>
 <div><strong>From ${formatUsd(car.price)}/day · ${e(seatsForVehicle(car))}</strong><span>View car →</span></div></div></a>`;
 return pageShell({modelPage:true,path:page.slug,title:page.heading+(page.city?'':' in Orange County & LA')+' | Prestige Luxor',
  description:page.lead,eyebrow:page.city||'Los Angeles &amp; Orange County',heading:page.heading,lead:page.lead,
  schemaType:'CollectionPage',collection:picks.map(p=>p.car),
  content:`<section class="occasion-picks" id="models" aria-label="Featured rentals">${card(picks[0],0)}
  <div class="model-options">${picks.slice(1).map((p,i)=>card(p,i+1)).join('')}</div></section>
  <section class="model-advice"><h2>${page.question}</h2><div><p>${page.answer}</p><a href="${page.link[0]}">${page.link[1]} →</a>${page.city?`<br><a href="/locations/${page.parent}-exotic-car-rental">All ${page.city} rentals →</a>`:""}</div></section>
  <section class="model-advice occasion-contact"><h2>${page.prompt}</h2><div><p>${page.detail}</p><p>We confirm availability, driver eligibility, delivery charges and the final total before booking.</p><a href="tel:+19496200024">Call (949) 620-0024</a> · <a href="mailto:contact@prestigeluxor.com?subject=${encodeURIComponent(page.prompt)}">Email your plans</a></div></section>`
 });
}
