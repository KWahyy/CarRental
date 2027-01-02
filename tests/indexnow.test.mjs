import test from 'node:test';
import assert from 'node:assert/strict';
import {changes,notify,keyLocation,origin} from '../src/indexnow.js';
import {sync} from '../api/_indexnow.js';

test('only public pages, durable retry, daily and live share state', async()=>{
 let state={version:0}, posts=[{slug:'draft',published:false,file:'a'}];
 const store={read:async p=>p?state:{posts},save:async(k,v)=>{state=v;return true}};
 const fleet=[{slug:'new-car',updated_at:1}];
 const inventory=async()=>({fleet});
 const areas={'/locations/irvine':'a','/ferrari-la':'b'};
 const sent=[];
 const send=async paths=>{sent.push(...paths);return 202};
 await assert.rejects(sync(store,inventory,async()=>{throw Error('offline')},areas));
 assert.equal(state.version,0);
 assert.deepEqual(await sync(store,inventory,send,areas),{count:3,status:202});
 fleet[0].updated_at=2;
 assert.deepEqual(await sync(store,inventory,send),{count:0});
 posts.push({slug:'new-post',published:true,file:'b'});
 await sync(store,inventory,send);
 await sync(store,inventory,send,areas);
 assert.deepEqual(sent,['/locations/irvine','/ferrari-la','/cars/new-car','/blog/new-post']);
 assert.deepEqual(changes({}, {'/admin':'a','/cars/../admin':'b','//other.com':'c'}),[]);
});
test('IndexNow public proof and failed responses',async()=>{
 assert.equal(await notify(['/cars/example'],async(url,options)=>{
 const body=JSON.parse(options.body);
 assert.equal(body.keyLocation,keyLocation);
 assert.deepEqual(body.urlList,[origin+'/cars/example']);
 return {status:200};
 }),200);
 await assert.rejects(notify(['/cars/example'],async()=>({status:429})));
});
