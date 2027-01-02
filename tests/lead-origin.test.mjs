import {test} from 'node:test';
import assert from 'node:assert/strict';
import {leadOrigin} from '../src/lead-origin.js';
import {leadEstimate} from '../src/rental-estimate.js';
test('vehicle request keeps snapshot and path without mixing in ad tracking',()=>{
 const estimate=leadEstimate({price:1295},'2027-01-11','2027-01-13');
 const result=leadOrigin({page_url:'https://www.prestigeluxor.com/booking?vehicle=huracan',message:[estimate,'Acquisition source: google','Previous page: /cars/huracan','Landing page: /locations/irvine','Campaign: Local'].join('\n')});
 assert.equal(result.amount,'$2,590');
 assert.equal(result.source,'Vehicle page → Booking');
 assert.equal(result.route,'/locations/irvine → /cars/huracan → /booking');
 assert.equal(result.campaign,'Local');
});
test('no invented amount or referral for older leads and unknown rates',()=>{
 assert.equal(leadEstimate({price:1295},'2027-01-11',''),'');
 assert.equal(leadEstimate({price:1295},'2027-01-11','2027-01-21'),'');
 const old=leadOrigin({page_url:'https://www.prestigeluxor.com/fleet?deliveryCity=Irvine',message:'Acquisition source: direct_or_unknown'});
 assert.equal(old.source,'Fleet');assert.equal(old.amount,undefined);
 assert.equal(leadOrigin({source:'quo-sona'}).source,'Sona call');
});
