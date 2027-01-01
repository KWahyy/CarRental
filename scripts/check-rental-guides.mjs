import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const base = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:8772';
const routes = ['date-night','business-travel','corporate-events','maybach','g-wagon','mclaren','guides/convertibles','guides/group-suvs','guides/mileage'];
const out='output/seo/collection-review';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const width of [390,1440,320]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const route of routes){
   const response=await page.goto(base+'/'+route,{waitUntil:'domcontentloaded'});
   assert.equal(response.status(),200,route);
   const images=page.locator('main img');
   assert.ok(await images.count()>=2,route);
   await images.evaluateAll(els=>Promise.all(els.map(e=>{e.loading='eager';return e.decode()})));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow '+width);
   assert.deepEqual(errors,[]);
   if(width!==320)await page.screenshot({path:out+'/'+width+'-'+route.split('/').pop()+'.jpg',fullPage:true,quality:78});
   if(!route.startsWith('guides/')){
    await page.locator('a[href="#models"]').first().click();
    assert.ok(page.url().endsWith('#models'));
    assert.ok(await page.locator('.model-choice').count()>=2);
   }
   if(route.endsWith('mileage')){
    const panel=page.locator('[data-mileage-estimate]');
    await panel.waitFor({state:'visible',timeout:4000});
    const select=panel.locator('select'),input=panel.locator('input');
    const options=await select.locator('option').evaluateAll(els=>els.map(e=>({slug:e.value,...e.dataset})));
    for(const option of options){
     await select.selectOption(option.slug);
     await input.fill(String(Number(option.included)+25));
     const expected=Number(option.price)+25*Number(option.rate);
     assert.equal(await panel.locator('output').innerText(),'$'+expected.toLocaleString('en-US'));
     assert.equal(await panel.locator('a').getAttribute('href'),'/cars/'+option.slug);
    }
    await input.fill('0');
    assert.equal(await panel.locator('output').innerText(),'$'+Number(options.at(-1).price).toLocaleString('en-US'));
    await input.fill('-1');
    assert.equal(await panel.locator('output').innerText(),'—');
    console.log(width,options.length,'vehicle estimates checked');
   }
  }
  await page.close();
 }
}finally{await browser.close()}
