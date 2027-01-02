import {businessEntity,websiteEntity} from '../src/search-metadata.js';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {storage} from './_distribb.js';

const esc = v => String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const base='https://www.prestigeluxor.com/blog';
export const listed=state=>state.posts.filter(a=>a.published).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
export async function blogPaths() {
  if (!process.env.DISTRIBB_WEBHOOK_TOKEN) return [];
  const posts=listed(await storage(AbortSignal.timeout(3000)).read());
  return posts.length?['blog',...posts.map(a=>'blog/'+a.slug)]:[];
}

export function renderBlog(template,posts,post,html) {
  const title=post?.title||'The Journal | Prestige Luxor';
  const desc=post?.description||post?.title||'Explore Southern California drives, compare exotic cars and plan your rental with Prestige Luxor.';
  const url=post?base+'/'+post.slug:base;
  const image=post?.image||'https://www.prestigeluxor.com/assets/prestige-luxor-ferrari-f8-preview.jpg';
  const schema={'@context':'https://schema.org','@type':post?'BlogPosting':'Blog',headline:title,url,image,description:desc,
    datePublished:post?.publishedAt,dateModified:post?.updatedAt||undefined,keywords:post?.tags,
    author:post?.author?{'@type':'Person',name:post.author}:{'@type':'Organization',name:'Prestige Luxor'}};
  const date=a=>new Date(a.publishedAt).toLocaleDateString('en-US',{dateStyle:'long',timeZone:'America/Los_Angeles'});
  const body=post?story(post,html,posts,date):journal(posts,date);
  const crumbs=[['Home','https://www.prestigeluxor.com/'],['Journal',base]];
  if(post) crumbs.push([title,url]);
  const graph={'@context':'https://schema.org','@graph':[schema,businessEntity(),websiteEntity(),
    {'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))}]};
  const slots={TITLE:esc(title),DESCRIPTION:esc(desc),LINK:esc(url),IMAGE:esc(image),TYPE:post?'article':'website',
    BYLINE:post?esc((post.author||'Prestige Luxor')+' · '+date(post)):esc(desc),
    BODY:body,SCHEMA:JSON.stringify(graph).replaceAll('<','\\u003c')};
  return template.replace(/BLOG_SLOT_(\w+)/g,(_,key)=>slots[key]);
}

export async function blogPage(req,res,slug) {
  res.setHeader('Cache-Control','private, no-store');
  if (!['GET','HEAD'].includes(req.method)) return res.status(405).send('Method not allowed');
  try {
    const store=process.env.DISTRIBB_WEBHOOK_TOKEN ? storage(AbortSignal.timeout(7000)) : {read:async()=>({posts:[]})};
    const posts=listed(await store.read());
    const post=posts.find(a=>a.slug===slug);
    if (slug&&!post) return res.status(404).send('Article not found');
    const template=await readFile(join(process.cwd(),'server-pages/blog.html'),'utf8');
    const html=post?(await store.get(post.file)).html:'';
    if (!posts.length) res.setHeader('X-Robots-Tag','noindex');
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.status(200).send(renderBlog(template,posts,post,html));
  } catch {return res.status(503).send('Journal temporarily unavailable');}
}

const picks=[
  ['lamborghini-huracan-vs-urus-rental','Huracán or Urus?','Two Lamborghinis, two very different weekends. Compare seats, luggage space and daily rates before you choose.','Behind the wheel','owned-fleet/huracan-evo/cover.jpg'],
  ['orange-county-exotic-car-weekend','A weekend on the Orange County coast','','Itineraries','locations/orange-county-sunset.webp'],
  ['ferrari-rental-cost-southern-california','What does it cost to rent a Ferrari?','','Rental costs','prestige-luxor-ferrari-f8-preview.jpg'],
  ['san-diego-convertible-or-suv-rental','San Diego by convertible or SUV?','','Car comparisons','locations/san-diego-coast.webp']
].map(([slug,title,description,section,file])=>({href:'/guides/'+slug,title,description,section,image:'/assets/'+file}));

function theme(a){
  const subject=[a.title,...(a.tags||[])].join(' ');
  if(/wedding|bridal|anniversary|date night/i.test(subject))return ['occasion','Occasions','palm-springs-sunset'];
  if(/price|cost|budget|rate\b|mileage|insurance|deposit/i.test(subject))return ['guide','Rental advice','los-angeles-sunset'];
  if(/coast|itinerary|road trip|drive\b|weekend|beach/i.test(subject))return ['travel','On the road','san-diego-coast'];
  return ['feature','Motor journal','orange-county-sunset'];
}
function cover(a,lazy=false){
  const fallback='/assets/locations/'+theme(a)[2]+'.webp';
  return `<img class="j-photo" src="${esc(a.image||fallback)}" data-backup="${fallback}" alt="${a.image?esc(a.alt):''}" ${lazy?'loading="lazy"':'fetchpriority="high"'}>`;
}
function teaser(a,date,lead=false){
  return `<a class="${lead?'j-lead':'j-next'}" href="${esc(a.href||'/blog/'+a.slug)}">
    ${cover(a,!lead)}<div><span class="j-label">${a.section||theme(a)[1]}</span>
    <h2>${esc(a.title)}</h2>
    ${lead&&a.description?'<p>'+esc(a.description)+'</p>':''}
    ${a.publishedAt?'<small>'+date(a)+'</small>':''}
    ${lead?'<span class="j-read">Read the '+(a.href?'guide':'story')+' <span aria-hidden="true">↗</span></span>':''}</div></a>`;
}
function shelf(items,date,label){
  return `<section class="j-shelf"><div class="j-bar"><h2>${label}</h2><a href="/guides">All rental guides ↗</a></div>
    <div class="j-grid">${items.map(a=>teaser(a,date)).join('')}</div></section>`;
}
function journal(posts,date){
  const [first,...rest]=posts.length?posts:picks;
  return `<div class="j-mast"><h1>The <em>Journal</em></h1><p>Cars, coastal drives and the art of getting around Southern California.</p></div>
    ${teaser(first,date,true)}${shelf(rest.concat(posts.length?picks.slice(0,Math.max(0,3-rest.length)):[]),date,posts.length>3?'More stories':'Editor’s picks')}`;
}
function story(post,html,posts,date){
  const [style,section]=theme(post);
  const links=[];
  // Prefer the generated index with working section IDs over imported fragment links.
  const article=html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi,nav=>
    /table of contents/i.test(nav) && /href="#/.test(nav) ? '' : nav);
  const body=article.replace(/<h2>([\s\S]*?)<\/h2>/gi,(_,heading)=>{
    const id='section-'+(links.length+1);
    links.push(`<a href="#${id}">${heading.replace(/<[^>]*>/g,'')}</a>`);
    return `<h2 id="${id}">${heading}</h2>`;
  });
  const mins=Math.max(1,Math.ceil(html.replace(/<[^>]*>/g,' ').trim().split(/\s+/).length/220));
  const others=posts.filter(a=>a.slug!==post.slug);
  const related=picks.filter(a=>a.image!==post.image);
  return `<article class="j-${style}">
    <div class="j-bar"><a href="/blog">← The Journal</a><span class="j-label">${section}</span></div>
    <div class="j-opening"><div><h1 class="${post.title.length>65?'j-long':''}">${esc(post.title)}</h1>
    ${post.description?'<p>'+esc(post.description)+'</p>':''}
    <small>By ${esc(post.author||'Prestige Luxor')} · ${date(post)} · ${mins} min read</small></div>${cover(post)}</div>
    <div class="j-reading">${links.length>1?'<nav aria-label="In this article"><span class="j-label">In this article</span>'+links.join('')+'</nav>':''}
    <div class="j-text">${body}${post.tags.length?'<small>'+post.tags.map(esc).join(' · ')+'</small>':''}</div></div>
    </article>${shelf(others.concat(related).slice(0,3),date,'Read next')}`;
}
