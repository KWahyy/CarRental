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
  const title=post?.title||'Latest articles';
  const desc=post?.description||post?.title||'Read the latest articles from Prestige Luxor.';
  const url=post?base+'/'+post.slug:base;
  const image=post?.image||'https://www.prestigeluxor.com/assets/prestige-luxor-ferrari-f8-preview.jpg';
  const schema={'@context':'https://schema.org','@type':post?'BlogPosting':'Blog',headline:title,url,image,description:desc,
    datePublished:post?.publishedAt,dateModified:post?.updatedAt||undefined,keywords:post?.tags,
    author:post?.author?{'@type':'Person',name:post.author}:{'@type':'Organization',name:'Prestige Luxor'}};
  const date=a=>new Date(a.publishedAt).toLocaleDateString('en-US',{dateStyle:'long',timeZone:'America/Los_Angeles'});
  const body=post?
    '<article>'+(post.image?'<img src="'+esc(image)+'" alt="'+esc(post.alt)+'">':'')+html+
    (post.tags.length?'<p>'+post.tags.map(esc).join(' · ')+'</p>':'')+'</article>':
    posts.map(a=>'<section><h2><a href="/blog/'+esc(a.slug)+'">'+esc(a.title)+'</a></h2><p>'+date(a)+'</p><p>'+esc(a.description)+'</p></section>').join('')||'<p>Explore our <a href="/guides">rental guides</a>.</p>';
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
