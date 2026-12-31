// Single-release import. No browser endpoint. Never edit existing fleet rows.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {SUPABASE_URL} from '../src/supabase-config.js';
const env=process.env;
if(env.VERCEL_ENV==='production' && env.VERCEL_GIT_COMMIT_REF==='main' && env.VERCEL_GIT_REPO_SLUG==='CarRental'){
  assert.equal(SUPABASE_URL,'https://vqkuggjlpmzqgyouaryt.supabase.co');
  const key=env.SUPABASE_SERVICE_ROLE_KEY||env.SUPABASE_SERVICE_KEY||env.SUPABASE_SECRET_KEY;
  if(!key || key.length<25)throw Error('Missing fleet write configuration');
  const rows=JSON.parse(readFileSync(new URL('./approved-partners.json',import.meta.url)));
  assert.equal(rows.length,6);
  assert.equal(rows.flatMap(c=>c.photos).length,94);
  const db=async(path,method='GET',body)=>{
    const r=await fetch(SUPABASE_URL+'/rest/v1/'+path,{method,redirect:'error',headers:{apikey:key,...(key.startsWith('ey')?{Authorization:'Bearer '+key}:{}),'Content-Type':'application/json',Prefer:'return=representation'},body:body?JSON.stringify(body):undefined});
    if(!r.ok)throw Error('Partner import '+method+' '+path.split('?')[0]+' '+r.status+' '+(await r.json()).code);
    return r.json();
  };
  const query='cars?slug=in.('+rows.map(r=>r.slug).join(',')+')&select=id,slug,is_active,ownership_type,price,competitor_url,car_photos(position,url),car_partners(partner_name)';
  const existing=await db(query);
  if(!existing.length){
    const cars=rows.map(({photos,...c})=>{
      assert.equal(c.price,c.competitor_price+50);
      assert.equal(c.is_active,false);
      assert.equal(c.ownership_type,'partner');
      return {...c,id:randomUUID(),competitor_checked_at:'2026-12-31'};
    });
    const photos=rows.flatMap((r,i)=>r.photos.map((url,position)=>({car_id:cars[i].id,position,url})));
    await db('cars','POST',cars);
    await db('car_photos','POST',photos);
    await db('car_partners','POST',cars.map(c=>({car_id:c.id,partner_name:'Monza Exotics'})));
  }
  const data=await db(query);
  assert.equal(data.length,6);
  for(const c of data){
    const row=rows.find(r=>r.slug===c.slug);
    assert.equal(c.competitor_url,row.competitor_url);
    assert.equal(c.ownership_type,'partner');
    assert.equal(c.price,row.price);
    assert.equal([c.car_partners].flat()[0]?.partner_name,'Monza Exotics');
    assert.deepEqual(c.car_photos.sort((a,b)=>a.position-b.position).map(p=>p.url),row.photos);
  }
  if(!existing.length){
    const published=await db('cars?is_active=eq.false&id=in.('+data.map(c=>c.id).join(',')+')','PATCH',{is_active:true});
    assert.equal(published.length,6);
  }
  assert.equal((await db(query)).filter(c=>c.is_active).length,6);
}
