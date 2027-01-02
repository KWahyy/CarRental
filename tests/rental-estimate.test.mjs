import test from 'node:test';
import assert from 'node:assert/strict';
import {rentalEstimate,rentalTerms} from '../src/rental-estimate.js';
import {isRegion} from '../src/rental-search.js';
const car={price:1345,tags:['$1,245 3-5 days','$1,100 6–7 days']};
test('estimates use date boundaries and applicable published rate only',()=>{
  const quote=end=>rentalEstimate(car,'2027-03-13',end);
  assert.match(quote('2027-03-15'),/\$2,690/);
  assert.match(quote('2027-03-16'),/\$3,735/);
  assert.match(quote('2027-03-20'),/\$7,700/);
  assert.match(quote('2027-03-21'),/Confirm rate/);
  assert.match(quote(''),/From/);
  assert.match(rentalEstimate({price:100},'2027-03-01','2027-03-04'),/Confirm rate/);
});
test('regional selections and actual cities stay distinct',()=>{
  assert.ok(isRegion('Orange County'));
  assert.ok(!isRegion('Orange'));
  assert.ok(!isRegion('Irvine'));
  assert.match(rentalTerms({slug:'lamborghini-revuelto-rental'}),/\$15\/extra mile.*\$5,000/);
});
