import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createHmac } from "node:crypto";
import quo from "../api/_quo.js";

const recap = "Here's your rental request. Name: Sam Lee. Vehicle: 911. Rental dates: May 5 to May 7. Delivery city: Irvine. Is that correct?";
const caller = "+19495550100";
async function send(content, {line="PNu6eXDs0P", identifier=null, external=[caller], age=0, bad=false, fail=false}={}) {
  const raw = JSON.stringify({type:"call.transcript.completed",data:{
    context:{phoneNumberId:line,participants:{external}},
    resource:{callId:"ACtest",processingStatus:"completed",dialogue:[
      {content:"I’m Sona, your virtual concierge."},{identifier:caller,content:"Private unrelated statement"},
      {identifier,content}]}}});
  const ts = String(Math.floor(Date.now()/1000)-age);
  process.env.QUO_WEBHOOK_KEY = "whsec_"+Buffer.from("test").toString("base64");
  const mac = createHmac("sha256","test").update("id."+ts+"."+raw).digest("base64");
  const req = Object.assign(Readable.from([raw]),{method:"POST",headers:{
    "webhook-id":"id","webhook-timestamp":ts,"webhook-signature":"v1,"+(bad?"invalid":mac)}});
  let row;
  const status = await quo(req,{status:code=>({end:()=>code})},async (path,opts)=>{
    if(fail) throw Error();
    assert.equal(path,"quote_requests?on_conflict=id");
    assert.match(opts.headers.Prefer,/ignore-duplicates/);
    row=JSON.parse(opts.body);
  });
  return {status,row};
}
test("signed lead, corrected recap, retry and privacy",async()=>{
  const {status,row}=await send(recap+" "+recap.replace("Irvine","Newport Beach"));
  assert.equal(status,204);
  assert.equal(row.name,"Sam Lee");
  assert.equal(row.vehicle,"911");
  assert.equal(row.phone,caller);
  assert.equal(row.status,"new");
  assert.match(row.message,/May 5 to May 7.*\nDelivery city: Newport Beach/);
  assert.doesNotMatch(JSON.stringify(row),/Private|concierge/);
  assert.equal(row.id,(await send(recap)).row.id);
});
test("ignore wrong line, caller recap and unrelated calls",async()=>{
  for(const result of [await send(recap,{line:"other"}),await send(recap,{identifier:caller}),await send("Sales pitch")])
    assert.deepEqual(result,{status:204,row:undefined});
});
test("reject invalid and stale signatures and allow database retry",async()=>{
  assert.equal((await send(recap,{bad:true})).status,401);
  assert.equal((await send(recap,{age:600})).status,401);
  assert.equal((await send(recap,{fail:true})).status,503);
});
test("spoken labels and alternate callback survive a conversational readback",async()=>{
  const {row}=await send("Here is your rental request. Name is Sam Lee, vehicle is 911, rental dates May 5 to May 7, delivery city Irvine. Callback number 949-555-0101. Does that sound right?");
  assert.equal(row.name,"Sam Lee");
  assert.equal(row.phone,"+19495550101");
  assert.equal(row.vehicle,"911");
});
test("private Sona lines can include the business in external participants", async()=>{
  const identifier = "+19496200024";
  for (const external of [[identifier,caller],[caller,identifier]]) {
    const {row}=await send(recap.replaceAll(":",","), {identifier,external});
    assert.equal(row.phone, caller);
    assert.equal(row.name, "Sam Lee");
  }
  for (const external of [[identifier],[identifier,caller,"+19495550102"]]) {
    assert.equal((await send(recap,{identifier,external})).row,undefined);
  }
});
