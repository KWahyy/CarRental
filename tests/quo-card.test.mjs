import {test} from "node:test";
import assert from "node:assert/strict";
import {callbackLink,inquiryPhoto} from "../src/crm-desk-overview.js";
const lead={source:"quo-sona",vehicle:"Huracan Evo",phone:"+19495550100",name:"Alex Test"};
test("Quo callback is direct and scoped to valid phone leads",()=>{
  assert.match(callbackLink(lead),/href="tel:\+19495550100"/);
  assert.equal(callbackLink({...lead,source:"website"}),"");
  assert.equal(callbackLink({...lead,phone:"bad"}),"");
});
test("spoken model uses a thumbnail without assigning a vehicle",()=>{
  const car={name:"2022 Lamborghini Huracán EVO Spyder",id:"674e378c-c689-4f6f-b170-7ce4a6995a43"};
  const view={carById:new Map([[car.id,car]])};
  assert.match(inquiryPhoto(lead,null,view),/huracan-evo\/cover.jpg/);
  assert.match(inquiryPhoto({...lead,vehicle:"Other"},null,view),/inquiry-phone-icon/);
  assert.equal(lead.vehicle_id,undefined);
});
test("Quo Huracan Evo has a photo before the fleet cache loads",()=>{
  const empty={carById:new Map()};
  assert.match(inquiryPhoto(lead,null,empty),/huracan-evo\/cover.jpg/);
  assert.match(inquiryPhoto(lead,{image_url:"/exact.jpg"},empty),/exact.jpg/);
});
