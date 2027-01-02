import test from 'node:test';
import assert from 'node:assert/strict';
import { rentalLedger } from '../src/crm-desk-overview-ledger.js';
import { ownedFleet } from '../src/owned-fleet.js';
import { bookingRows } from '../src/booking-receipt.js';
import handler from '../api/quote.js';

test('partial history is flagged, capped and reconciled consistently across months',()=>{
 const data={invoices:[{id:'i',vehicle_id:'car',status:'paid',amount_paid:1000,subtotal:1000,paid_at:'2027-02-01'}],
   cars:[{id:'car',ownership_type:'prestige'}],invoicePayments:[{invoice_id:'i',amount:300,paid_at:'2027-01-31'}],
   quotes:[],agreements:[],bookings:[],proposals:[]};
 const result=rentalLedger(data);
 assert.deepEqual(result.receipts.map(r=>r.amount),[300,700]);
 assert.equal(result.discrepancies[0].difference,700);
 assert.equal(result.balance,0);
 const feb={start:'2027-02-01',end:'2027-02-28'};
 assert.equal(ownedFleet(data,feb).rows[0].revenue,700);
 data.invoicePayments.push({invoice_id:'i',amount:700,paid_at:'2027-02-01'});
 assert.equal(rentalLedger(data).discrepancies.length,0);
 assert.equal(ownedFleet(data,feb).rows[0].revenue,700);
 data.invoices[0].status='refunded';
 assert.equal(rentalLedger(data).receipts.length,0);
 assert.equal(ownedFleet(data,feb).rows[0].revenue,0);
});
test('pickup appears on the receipt without a delivery city',()=>{
 assert.deepEqual(bookingRows({handoff:'pickup'}),[['Handoff','Irvine pickup by appointment']]);
});
test('storage failure, mail failure, duplicate submission and scheduled retry',async t=>{
 const env={SUPABASE_SERVICE_ROLE_KEY:'test-only-service',EMAIL_PROVIDER:'resend',RESEND_API_KEY:'test-only-key',CRON_SECRET:'test-only'};
 for(const [k,v] of Object.entries(env)){
   const before=process.env[k];process.env[k]=v;
   t.after(()=>{if(before===undefined)delete process.env[k];else process.env[k]=before;});
 }
 let row,attempts=0,offline=true;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
   const {pathname,hostname}=new URL(url);
   if(hostname==='api.resend.com'){
     attempts++;
     assert.equal(opts.headers['Idempotency-Key'],'lead-fixture');
     return attempts===1 ? Response.json({message:'failed'},{status:503}):Response.json({id:'ok'});
   }
   if(pathname.endsWith('/rpc/claim_lead_notifications'))return Response.json([row]);
   assert.equal(pathname,'/rest/v1/quote_requests');
   if(offline)throw Error('offline');
   if(opts.method==='POST'){
     if(row){assert.equal(row.submission_key,JSON.parse(opts.body).submission_key);return Response.json([]);}
     row={...JSON.parse(opts.body),id:'fixture'};
   }
   if(opts.method==='PATCH')Object.assign(row,JSON.parse(opts.body));
   return Response.json([row]);
 });
 const request=async (method='POST',token='')=>{
   const res={status(n){this.code=n;return this},setHeader(){return this},end(s){this.body=JSON.parse(s)}};
   await handler({method,headers:{authorization:token},query:method==='GET'?{integration:'retry'}:{},
     body:{name:'Fixture',phone:'5550100',handoff:'pickup',vehicleSlug:'test-car',deliveryCity:'Irvine pickup'}},res);
   return res;
 };
 assert.equal((await request()).code,503);assert.equal(attempts,0);
 offline=false;
 assert.equal((await request()).body.notification,'failed');
 assert.equal(row.vehicle_slug,'test-car');assert.equal(row.delivery_city,null);
 assert.equal((await request()).body.duplicate,true);
 assert.equal(attempts,1);
 assert.equal((await request('GET')).code,401);
 assert.equal((await request('GET','Bearer test-only')).body.failed,0);
 assert.equal(row.notification_status,'sent');assert.equal(row.retry_after,null);
});
