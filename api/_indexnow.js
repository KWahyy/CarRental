import {readFile} from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { loadPublicInventory } from '../src/public-inventory.js';
import { changes, notify } from '../src/indexnow.js';
import { storage } from './_distribb.js';

const digest = value => createHash('sha256').update(value).digest();

export async function sync(store, inventory=loadPublicInventory, send=notify, areas=null) {
  const [last, {fleet}, {posts}] = await Promise.all([store.read('indexnow'), inventory(), store.read()]);
  const current = areas ? {...areas} : Object.fromEntries(Object.entries(last.pages||{}).filter(([path])=>!/^\/(cars|blog)\//.test(path)));
  for (const car of fleet) {
    // Ignore private operations and odometer edits.
    const {updated_at,car_photos,...publicFields}=car;
    current['/cars/'+car.slug]=digest(JSON.stringify([publicFields,[...(car_photos||[])].sort((a,b)=>a.position-b.position)])).toString('hex');
  }
  for(const post of posts) if(post.published) current['/blog/'+post.slug]=post.file;
  const previous=last.pages||{};
  const paths=changes(previous,current);
  if(!paths.length && Object.keys(previous).length===Object.keys(current).length) return {count:0};
  const status=paths.length?await send(paths):0;
  const version=last.version+1;
  // A concurrent winner leaves any unseen URLs for the next reconciliation.
  if(!await store.save('indexnow/'+String(version).padStart(12,'0'),{version,pages:current,status,at:new Date().toISOString()}))
    throw new Error('Concurrent IndexNow sync');
  return {count:paths.length,status};
}

export function onPublish(){
  return sync(storage(AbortSignal.timeout(9500)));
}

export async function scheduled(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET'||process.env.VERCEL_ENV!=='production')return res.status(404).end();
  const secret=process.env.CRON_SECRET;
  if(secret && !timingSafeEqual(digest(req.headers.authorization||''),digest('Bearer '+secret)))return res.status(401).end();
  // No caller-provided URLs. Limit repeat invocations even without a cron secret.
  const store=storage(AbortSignal.timeout(18000));
  try{
    if(!await store.save('indexnow-runs/'+Math.floor(Date.now()/600000),{at:new Date().toISOString()},true))
      return res.status(200).json({skipped:true});
    const areas=JSON.parse(await readFile(process.cwd()+'/server-pages/indexnow-areas.json','utf8'));
    return res.status(200).json(await sync(store,loadPublicInventory,notify,areas));
  }catch(e){console.error('IndexNow reconciliation failed',e.message);return res.status(503).json({error:'Sync failed'});}
}
