import test from 'node:test';
import assert from 'node:assert/strict';
import {relatedRentals,tripFor} from '../src/rental-planning.js';
import {vehicleTripPlanningMarkup} from '../src/vehicle-content.js';

test('priority cars have distinct visible trip information and relevant guides',()=>{
 const cars=['ferrari-296-gtb','lamborghini-aventador-svj','mercedes-maybach-s580','bmw-m3-competition-xdrive'];
 const headings=new Set();
 for(const model of cars){
  const slug=model+'-rental';
  const plan=tripFor(slug);
  headings.add(plan.heading);
  const html=vehicleTripPlanningMarkup({slug});
  assert.ok(html.includes(plan.heading));
  assert.match(html,/href="\/guides\/[a-z-]+"/);
  assert.doesNotMatch(html,/undefined/);
 }
 assert.equal(headings.size,cars.length);
 assert.equal(vehicleTripPlanningMarkup({slug:'unknown'}),'');
});

test('related cars use current inventory without reinserting unavailable suggestions',()=>{
 const car={slug:'ferrari-roma-rental', make:'Ferrari'};
 const alternative={slug:'ferrari-458-italia-rental', make:'Ferrari'};
 const fleet=[car,{slug:'other'},alternative];
 assert.deepEqual(relatedRentals(car,fleet),[alternative,fleet[1]]);
 assert.deepEqual(relatedRentals(car,fleet.slice(0,2)),[fleet[1]]);
 assert.equal(fleet[0],car);
});
