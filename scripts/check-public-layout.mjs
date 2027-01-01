import {chromium} from 'playwright';
const base=process.env.AUDIT_BASE_URL||'http://127.0.0.1:8772';
const pages=[...(await (await fetch(base+'/sitemap.xml')).text()).matchAll(/<loc>(.+?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const browser=await chromium.launch({channel:'chrome'});
const failures=[];
try{
 for(const width of [390,1440]){
 const pending=[...pages];
 await Promise.all([0,1,2].map(async()=>{
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 await page.route('**/*',r=>['media','image'].includes(r.request().resourceType())||(!r.request().url().startsWith(base)&&!r.request().url().startsWith('https://cdn.jsdelivr.net/'))?r.abort():r.continue());
 page.on('pageerror',e=>failures.push([page.url(),width,e.message]));
 while(pending.length){
 const slug=pending.shift();
 try{
 await page.goto(base+slug,{waitUntil:'domcontentloaded',timeout:18000});
 const issues=await page.evaluate(async()=>{
 await document.fonts.ready;
 const out=[];
 if(document.documentElement.scrollWidth>innerWidth+1)out.push('overflow '+document.documentElement.scrollWidth);
 const heading=document.querySelector('main h1');
 if(!heading?.offsetWidth)out.push('no visible main heading');
 if(location.pathname.startsWith('/cars/')&&(!document.querySelector('link[href="/src/vehicle-art.css"]')||!document.querySelector('[data-gallery-main]')))out.push('vehicle assets');
 return out;
 });
 if(issues.length)failures.push([slug,width,...issues]);
 }catch(e){failures.push([slug,width,e.message])}
 }
 await page.close();
 }));
 console.log('Checked',pages.length,'pages at',width,JSON.stringify(failures));
 }
}finally{await browser.close()}
if(failures.length)process.exitCode=1;
