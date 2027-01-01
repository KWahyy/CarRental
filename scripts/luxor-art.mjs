import {partnerTerms} from '../src/partner-terms.js';
import {seatsForVehicle} from '../src/vehicle-content.js';
import {additionalMileageRate} from '../src/vehicle-rental-info.js';
import {localPicks} from './local-picks.mjs';
const themes={
 'date-night':['Evenings for two','Date night','car rentals','Choose a convertible for the coast or a grand tourer for dinner. We’ll arrange delivery before your evening begins.','A table for two','For a dinner reservation, leave time for handoff and a walkaround before sunset. Confirm the driveway and overnight parking with your venue.'],
 'business-travel':['Executive travel','Business travel','car rentals','Have a sedan or SUV delivered around your flight, first meeting and hotel check-in.','From arrival to meeting','Send the flight number and first meeting time. If your schedule is tight, ask about delivery the evening before.'],
 'corporate-events':['For event planners','Corporate event','car rentals','Plan an awards arrival, client dinner or product launch around the venue and the car.','Before load-in','Ask your venue for access dimensions, the photography window and a staging area. Confirm any commercial use with us in advance.'],
 maybach:['Mercedes-Maybach','Maybach','rentals','Choose the lower entry of the S580 or a higher seating position in the GLS 600. Check the seating layout before booking for five.'],
 'g-wagon':['Mercedes-Benz G-Class','G-Wagon','rentals','Two five-seat SUVs. Compare the classic G63 silhouette with the more pronounced bodywork of the Brabus G800.'],
 mclaren:['The McLaren collection','McLaren','rentals','Compare the 570S, the open-top 720S Spider and the 750S for a drive along the California coast.']
};
for(const p of localPicks) themes[p.slug]=['Southern California',p.name,'in '+p.city,p.lead,p.tip,p.plan,p.compare];
export function luxorArt(d,path,inventory){
 const key=path.slice(1);
 const theme=themes[key];
 const attach=(name,type)=>{
  const el=d.createElement(type==='css'?'link':'script');
  if(type==='css'){el.rel='stylesheet';el.href='/src/'+name+'.css'}else{el.type='module';el.src='/src/'+name+'.js'}
  d.head.append(el);
 };
 if(path.startsWith('/cars/')){attach('vehicle-art','css');attach('vehicle-art','js');return}
 if(!theme&&!['index','fleet','lamborghini','ferrari','wedding'].includes(key))return;
 d.body.classList.add('luxor-edition','edition-'+key);
 attach('luxor-edition','css');attach('luxor-edition','js');
 if(!theme)return;
 const hero=d.querySelector('.seo-page-hero'), cars=[...d.querySelectorAll('main .model-choice')];
 const isEvent=!!theme[4];
 d.body.classList.add(isEvent?'edition-event':'edition-marque');
 const slides=cars.map((car,i)=>{
  const image=car.querySelector('picture').cloneNode(true);
  const img=image.querySelector('img');
  img.alt=car.querySelector('h3').textContent;
  img.loading=i?'lazy':'eager';
  img.setAttribute('fetchpriority',i?'low':'high');
  const link=d.createElement('a');link.href=car.getAttribute('href');link.className='edition-slide';
  link.append(image);
  const label=d.createElement('span');label.textContent=img.alt+' ↗';link.append(label);
  const rate=d.createElement('strong');rate.textContent=car.querySelector('strong').textContent.split(' · ')[0];link.append(rate);
  const vehicle=inventory.find(c=>'/cars/'+c.slug===link.href || '/cars/'+c.slug===link.getAttribute('href'));
  if(!vehicle)throw Error('Missing vehicle for '+link.href);
  const extra=partnerTerms(vehicle.slug)?.extra;
  const allowance=/^\d+ miles?\/day$/i.test(vehicle.mileage)?vehicle.mileage:'Mileage by quote';
  const facts=d.createElement('small');
  facts.className='edition-terms';
  const mileage=allowance+' · '+(extra?'$'+extra+'/mile':additionalMileageRate)+' extra';
  facts.textContent=[seatsForVehicle(vehicle),mileage].filter(Boolean).join(' · ');
  link.append(facts);
  const cta=car.querySelector('strong').nextElementSibling;
  cta.textContent='View car & request dates →';
  if(isEvent){
   const terms=d.createElement('small');terms.textContent=mileage;cta.before(terms);
  }else car.querySelector('p').textContent=facts.textContent;
  if(i)link.hidden=true;
  return link.outerHTML;
 }).join('');
 hero.innerHTML=`<div class="edition-intro"><p class="edition-label">${theme[0]}</p>
 <h1>${theme[1]} <em>${theme[2]}</em></h1></div>
 <div class="edition-show"><div aria-live="polite">${slides}</div>
 <div class="edition-controls" hidden><button type="button" aria-label="Previous car">←</button><span>01 / 0${cars.length}</span><button type="button" aria-label="Next car">→</button></div></div>
 <div class="edition-action"><p>${theme[3]}</p><a href="#models">Compare rates <span>↓</span></a><a href="tel:+19496200024">Call (949) 620-0024</a></div>`;
 const models=d.querySelector('#models');
 if(!isEvent){
  const options=models.querySelector('.model-options');
  if(cars.length>2)options.append(cars[0]);
 }
 if(isEvent){
  const title=d.createElement('h2');
  title.textContent=theme[6]|| (key.startsWith('corporate')?'Match the car to the event.':key.startsWith('business')?'Who’s traveling?':'Three ways to spend the evening.');
  const note=d.createElement('p');
  note.className='edition-quote';
  note.textContent='Delivery is quoted separately. We confirm your dates before booking.';
  models.replaceChildren(title,note,...cars);
  for(const [i,car] of cars.entries()){
   const caption=car.querySelector('.occasion-caption');
   const cost=caption.querySelector('strong').parentElement;
   const note=caption.querySelector('p');
   const count=d.createElement('span');count.className='edition-number';count.textContent='0'+(i+1);
   car.replaceChildren(count,caption,note,cost);
  }
  if(key==='san-diego-sports-cars'||key==='business-travel'){
   const related=d.createElement('a');
   const sd=key==='san-diego-sports-cars';
   related.href=sd?'/guides/mileage':'/guides/group-suvs';
   related.textContent=sd?'Estimate mileage costs →':'Compare SUVs for groups →';
   note.append(' ',related);
  }
  models.insertAdjacentHTML('afterend',`<section class="model-advice"><h2>${theme[4]}</h2><div><p>${theme[5]}</p></div></section>`);
 }else{
  models.querySelector('h2').textContent='The '+theme[1]+' lineup.';
 }
}
