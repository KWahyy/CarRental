import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import handler from '../api/quote.js';
const base=process.env.AUDIT_BASE_URL||'http://127.0.0.1:8843';
assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname));
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [path,width] of [['ferrari-la',390],['lamborghini-la',1440],['san-diego-sports-cars',320]]){
 const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
 p.setDefaultTimeout(8500);
 const records=[];
 await p.route('**/*',async route=>{
 const req=route.request();
 if(['GET','HEAD'].includes(req.method()))return route.continue();
 if(new URL(req.url()).pathname!=='/api/quote'||req.method()!=='POST')return route.abort();
 const original=globalThis.fetch;
 try{
 process.env.SUPABASE_SERVICE_ROLE_KEY='test-only-service';
 process.env.EMAIL_PROVIDER='resend';process.env.RESEND_API_KEY='test-only-key';
 globalThis.fetch=async (url,opts)=>{
 const u=new URL(url);
 if(u.hostname==='api.resend.com')return Response.json({id:'mock'});
 assert.equal(u.pathname,'/rest/v1/quote_requests');
 if(opts.method==='PATCH')return new Response(null,{status:204});
 assert.equal(opts.method,'POST');records.push(JSON.parse(opts.body));return Response.json([{id:'preview-only'}]);
 };
 const res={status(n){this.code=n;return this},setHeader(){return this},end(s){this.body=s}};
 await handler({method:'POST',headers:{},body:req.postDataJSON()},res);
 await route.fulfill({status:res.code,body:res.body,contentType:'application/json',headers:{'access-control-allow-origin':'*'}});
 }finally{globalThis.fetch=original}
 });
 await p.goto(base+'/'+path,{waitUntil:'domcontentloaded'});
 const link=p.locator('.edition-slide:visible');
 const slug=(await link.getAttribute('href')).split('/').at(-1);
 await link.click();
 await p.locator('#reserve-dates [aria-label="Next month"]').click();
 const days=p.locator('#reserve-dates [data-day]');
 await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:false})));
 const pickup=await days.nth(4).getAttribute('data-day'),end=await days.nth(6).getAttribute('data-day');
 await days.nth(4).click();await days.nth(6).click();
 await p.locator('#reserve-dates [data-start]').last().click();
 const form=p.locator('[data-vehicle-request-form]');
 const city=path==='san-diego-sports-cars'?'San Diego':'Los Angeles';
 const address=form.locator('[name=deliveryLocation]');
 await address.waitFor({state:'visible'});
 assert.equal(await address.inputValue(),city);
 assert.equal(new URL(p.url()).searchParams.get('vehicle'),slug);
 await form.locator('[name=name]').fill('Test Renter');await form.locator('[name=phone]').fill('9495550100');
 await form.locator('[type=submit]').click();
 await form.locator('[data-tone=success]').waitFor({state:'attached'});
 assert.equal(records.length,1);const [row]=records;
 assert.equal(row.rental_date,pickup);assert.ok(row.message.includes(end)&&row.message.includes(city));
 assert.ok(row.message.includes('Landing page: /'+path),row.message);
 assert.equal(row.vehicle_slug,slug);assert.equal(row.delivery_city,city);assert.equal(row.source,'vehicle-booking');console.log(row.vehicle,'passed');await p.close();
 }
}finally{await browser.close()}
