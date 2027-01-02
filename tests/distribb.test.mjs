import test from 'node:test';
import assert from 'node:assert/strict';
import {deliver,webhook} from '../api/_distribb.js';
import {listed,renderBlog} from '../api/_blog.js';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const a={id:'1',slug:'drive',title:'<script>test</script>',status:'Published',content_html:'<p>Hello</p><script>alert(1)</script><img src="javascript:x" onerror="x">',content_markdown:'ignore',published_at:'2026-04-18T15:21:00Z',created_at:'2026-04-15'};
const body=(articles,event_type='publish_articles')=>({event_type,data:{articles}});
function memory(){
 let state={posts:[],version:0,receipts:{}};
 return {files:new Map(),read:async()=>structuredClone(state),save(k,v){this.files.set(k,v)},commit(s){if(s.version!==state.version+1)return false;state=s;return true}};
}
test('retry and concurrent edits preserve URL, publication date and safe HTML',async()=>{
 const store=memory(),send=(x,k)=>deliver(body([x]),k,store);
 const [first,retry]=await Promise.all([send(a,'same'),send(a,'same')]);
 assert.deepEqual(first,retry);
 await send({...a,slug:'other',title:'Edited',published_at:null},'new');
 await send(a,'same');
 const state=await store.read(),[post]=listed(state);
 assert.equal(state.version,2);assert.equal(post.title,'Edited');assert.equal(post.slug,'drive');
 assert.equal(post.publishedAt,'2026-04-18T15:21:00.000Z');
 const {html}=store.files.get(post.file);
 assert.match(html,/Hello/);assert.doesNotMatch(html,/script|ignore|onerror/);
 const page=renderBlog(readFileSync('server-pages/blog.html','utf8'),[post],{...post,title:a.title},html);
 assert.ok(page.includes(first.url));assert.doesNotMatch(page,/BLOG_SLOT|<script>test/);
 await deliver(body([{...a,id:'2',status:'Draft'}],'update_articles'),'draft',store);
 assert.equal(listed(await store.read()).length,0);
 assert.equal((await store.read()).posts.length,1);
});
test('missing updates, duplicate slugs and test payloads cannot publish',async()=>{
 const store=memory();
 await assert.rejects(deliver(body([a],'update_articles'),'x',store),{status:404});
 await assert.rejects(deliver(body([a,{...a,id:'2',slug:'missing',update_only:true}]),'x',store),{status:404});
 await assert.rejects(deliver(body([a,{...a,id:'2'}]),'x',store),{status:409});
 await deliver(body([{...a,id:'connection-test'}]),'x',store);
 assert.equal((await store.read()).version,0);assert.equal(store.files.size,0);
});
test('each header independently works and bad credentials make no storage calls',async t=>{
 const token=randomUUID();process.env.DISTRIBB_WEBHOOK_TOKEN=token;process.env.SUPABASE_SERVICE_ROLE_KEY=randomUUID();
 const res={setHeader(){},status(code){this.code=code;return this},json(x){return x}};
 let calls=0;t.mock.method(globalThis,'fetch',async url=>{calls++;return Response.json(url.endsWith('/bucket')?[{id:'prestige-distribb-private'}]:{public:false})});
 for(const [i,h] of [{},{authorization:token},{authorization:'Bearer '+token},{'x-api-key':token,authorization:'Bearer bad'},{'x-make-apikey':token}].entries()){
  await webhook({headers:{...h,'content-type':'application/json'},body:body([{id:'connection-test'}]),method:'POST'},res);
  assert.equal(res.code,i<2?401:200);if(i<2)assert.equal(calls,0);
 }
});

test('journal and article templates share the public desktop and mobile navigation',async()=>{
 const {parseHTML}=await import('linkedom');
 const {primaryNavigation}=await import('../src/site-chrome.js');
 const {document}=parseHTML(readFileSync('server-pages/blog.html','utf8'));
 for(const selector of ['[data-shared-header] .desktop-nav','#site-mobile-menu']){
  assert.equal(document.querySelectorAll(selector).length,1);
  assert.deepEqual([...document.querySelectorAll(selector+' a')].slice(0,primaryNavigation.length).map(a=>[a.textContent,a.getAttribute('href')]),primaryNavigation);
 }
 assert.equal(document.querySelectorAll('[data-shared-nav-script]').length,1);
});
