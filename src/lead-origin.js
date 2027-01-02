// Keep the page a customer used distinct from the traffic that brought them there.
const labels = {
  '/':'Homepage', '/fleet':'Fleet', '/booking':'Booking', '/wedding':'Wedding',
  '/partner':'Consignment', '/lamborghini':'Lamborghini', '/ferrari':'Ferrari',
  '/exotic-car-rental':'Exotic rental'
};
function pageLabel(path){
  if(!path)return '';
  if(labels[path])return labels[path];
  if(path.startsWith('/cars/'))return 'Vehicle page';
  return path.split('/').pop().replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
}
export function leadOrigin(lead){
  const text=String(lead.message||'');
  const field=key=>text.split('\n').findLast(line=>line.startsWith(key+': '))?.slice(key.length+2).trim();
  let path=field('Submission page');
  try { path=new URL(lead.page_url).pathname; } catch {}
  const clean=p=>p?.split(/[?#]/)[0].replace(/\.html$|\/$/,'')||'/';
  const page=path&&clean(path);
  const previous=field('Previous page');
  const landing=field('Landing page');
  const route=[landing,previous,page].filter(p=>p?.startsWith('/')).map(clean).filter((p,i,list)=>!i||p!==list[i-1]);
  const estimate=text.match(/^Estimated base total (\$[\d,.]+) · (\d+ days? × \$[\d,.]+)(?:\n|$)/);
  const source=lead.source==='quo-sona'?'Sona call':lead.source==='manual'?'Manual entry':
    page==='/booking'&&previous?.startsWith('/cars/')?'Vehicle page → Booking':pageLabel(page)||
    ({'fleet-availability':'Fleet','homepage-private-quote':'Homepage','wedding':'Wedding','partner-vehicle-review':'Consignment'})[lead.source];
  return {source,route:route.join(' → '),amount:estimate?.[1],calculation:estimate?.[2],campaign:field('Campaign')};
}
