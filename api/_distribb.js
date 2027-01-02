import { waitUntil } from '@vercel/functions';
import { createHash, timingSafeEqual, randomUUID } from 'node:crypto';
import sanitize from '../server-pages/sanitize.cjs';
import { serverConfig } from './_invoice-core.js';

const hash = value => createHash('sha256').update(value).digest();
const bucket = 'prestige-distribb-private';
const origin = 'https://www.prestigeluxor.com/blog/';
class Invalid extends Error {
  constructor(message, status = 422) { super(message); this.status = status; }
}

function authorized(headers) {
  const token = process.env.DISTRIBB_WEBHOOK_TOKEN;
  if (!token) return false;
  const expected = hash(token);
  const bearer = /^Bearer +(.+)$/i.exec(headers.authorization || '')?.[1];
  let match = 0;
  for (const candidate of [bearer, headers['x-api-key'], headers['x-make-apikey']]) {
    match |= timingSafeEqual(hash(typeof candidate === 'string' ? candidate : ''), expected);
  }
  return Boolean(match);
}

// Immutable objects. The create-only numbered manifest commits the entire batch
// (including retry receipts) atomically. A competing writer must read and rebase.
export function storage(signal) {
  const {url, serviceKey} = serverConfig({requireService:true});
  async function call(path, data, allowConflict=false) {
    const r = await fetch(url+'/storage/v1/'+path, {
      method: data ? 'POST' : 'GET', signal, cache:'no-store',
      headers:{apikey:serviceKey, Authorization:'Bearer '+serviceKey,
        'Content-Type':'application/json','x-upsert':'false','Cache-Control':'no-store'},
      body:data ? JSON.stringify(data) : undefined
    });
    const value = await r.json();
    if (!r.ok) {
      if (allowConflict && (r.status===409 || String(value.statusCode)==='409' || value.error==='Duplicate')) return false;
      throw new Error('Storage error '+r.status);
    }
    return value;
  }
  const file = key => 'object/'+bucket+'/'+key+'.json';
  const get = key => call('object/authenticated/'+bucket+'/'+key+'.json');
  return {
    async init() {
      const buckets = await call('bucket');
      const existing = buckets.find(b=>b.id===bucket);
      if (!existing) await call('bucket',{id:bucket,name:bucket,public:false},true);
      if ((await call('bucket/'+bucket)).public !== false) throw new Error('Private storage required');
    },
    async read(prefix='versions') {
      const rows = await call('object/list/'+bucket,{prefix:prefix+'/',limit:1,sortBy:{column:'name',order:'desc'}});
      if (!Array.isArray(rows)) throw new Error('Invalid list');
      if (!rows.length) return {version:0,posts:[],receipts:{}};
      if (!/^\d{12}\.json$/.test(rows[0].name)) throw new Error('Invalid version');
      return get(prefix+'/'+rows[0].name.slice(0,-5));
    },
    get,
    save:(key,data,allowConflict=false)=>call(file(key),data,allowConflict),
    commit:state=>call(file('versions/'+String(state.version).padStart(12,'0')),state,true)
  };
}

export function cleanBody(content) {
  return sanitize(content,{
    allowedTags:[...sanitize.defaults.allowedTags,'img','figure','figcaption'].filter(t=>t!=='h1'),
    allowedAttributes:{a:['href','title'],img:['src','alt','title']},
    allowedSchemes:['https','http','mailto','tel'],allowedSchemesByTag:{img:['https']},
    allowProtocolRelative:false, enforceHtmlBoundary:true,
    transformTags:{h1:'h2',img:(tagName,attrs)=>({tagName,attribs:{alt:'',...attrs}})}, nestingLimit:35
  }).trim();
}
const str = v => typeof v==='string' ? v.trim() : '';
function date(value) {
  if (!value) return null;
  if (typeof value!=='string'||!Number.isFinite(Date.parse(value))) throw new Invalid('Invalid date');
  return new Date(value).toISOString();
}
export async function deliver(body,key,store) {
  const receipt = key && hash(key).toString('hex');
  const articles=body?.data?.articles;
  const update=body?.event_type==='update_articles';
  if ((!update && body?.event_type!=='publish_articles') || !Array.isArray(articles) || !articles.length)
    throw new Invalid('Expected publish_articles or update_articles with data.articles',400);
  const items=articles.filter(a=>a?.id!=='connection-test' && a?.slug!=='distribb-connection-test');
  if (!items.length) return {ok:true,skipped:true};
  for (let attempt=0;attempt<4;attempt++) {
    const state=await store.read();
    if (receipt && state.receipts[receipt]) return state.receipts[receipt];
    const pending=[], results=[];
    for (const a of items) {
      const id=typeof a?.id==='number' && Number.isSafeInteger(a.id)?String(a.id):str(a?.id);
      if (!id) throw new Invalid('Missing article id');
      const only=update||a.is_update===true||a.update_only===true;
      const byId=state.posts.find(p=>p.ids.includes(id));
      const bySlug=state.posts.find(p=>p.slug===str(a.slug));
      const old=byId || (only && bySlug);
      if (!old && only) throw new Invalid('Article not found',404);
      if (!old && bySlug) throw new Invalid('Slug already used',409);
      const slug=old?.slug||str(a.slug);
      if (!/^[a-z0-9][a-z0-9_-]{0,199}$/i.test(slug)) throw new Invalid('Invalid article slug');
      if (!['Published','Draft'].includes(a.status)||!str(a.title)) throw new Invalid('Missing title or invalid status');
      const html=cleanBody(str(a.content_html));
      if (!html) throw new Invalid('Missing content_html');
      const image=str(a.image_url);
      if (image && !/^https:\/\/[^\s]+$/i.test(image)) throw new Invalid('Expected HTTPS image URL');
      const post=old||{slug,ids:[]};
      if (!old) state.posts.push(post);
      if (!byId) post.ids.push(id);
      const published=a.status==='Published';
      Object.assign(post,{title:a.title.trim(),published,author:str(a.author),image,alt:str(a.alt_text),
        description:str(a.meta_description), tags:Array.isArray(a.tags)?a.tags.map(str).filter(Boolean):[],
        publishedAt:date(a.published_at)||old?.publishedAt||(published?new Date().toISOString():null),
        updatedAt:date(a.updated_at),file:'articles/'+randomUUID()});
      pending.push([post.file,{html}]);
      results.push({id,url:published?origin+slug:null,status:a.status});
    }
    const reply={ok:true,url:results[0].url,articles:results};
    if (receipt) state.receipts[receipt]=reply;
    state.version++;
    await Promise.all(pending.map(([path,data])=>store.save(path,data)));
    if (await store.commit(state)) return reply;
  }
  throw new Error('Concurrent delivery');
}

export async function webhook(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail=(code,error)=>res.status(code).json({ok:false,error});
  if (!authorized(req.headers)) return fail(401,'Unauthorized');
  if (req.method!=='POST') return fail(405,'POST required');
  if (!/^application\/json\b/i.test(req.headers['content-type']||'')) return fail(415,'JSON required');
  let body;
  try { body=typeof req.body==='string'?JSON.parse(req.body):req.body; }
  catch {return fail(400,'Invalid JSON');}
  try {
    const store=storage(AbortSignal.timeout(11000));
    await store.init();
    const result=await deliver(body,req.headers['idempotency-key'],store);
    if (result.articles?.some(a=>a.url) && process.env.VERCEL_ENV==='production')
      waitUntil(import('./_indexnow.js').then(m=>m.onPublish()).catch(()=>console.error('IndexNow deferred')));
    return res.status(200).json(result);
  } catch(e) {
    if (e instanceof Invalid) return fail(e.status,e.message);
    console.error('Distribb storage failed', e.name, /^Storage error \d+$/.test(e.message)?e.message:'');
    return fail(503,'Article storage unavailable. Retry the delivery.');
  }
}
