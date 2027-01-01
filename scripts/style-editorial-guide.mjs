import {parseHTML} from 'linkedom';

const guidePhotos = {
 'group-suvs': [/escalade esv/i,/range rover/i],
 'convertibles': [/911.*cabriolet/i,/720s spider/i],
 'mileage': [/m3 competition xdrive/i,/escalade esv/i],
 'lamborghini-urus-vs-rolls-royce-cullinan': [/urus s/i,/cullinan/i],
 'ferrari-rental-cost-southern-california': [/ferrari roma/i,/ferrari f8/i],
 'lamborghini-rental-cost-southern-california': [/hurac[aá]n.*spyder/i,/urus s/i],
 'lamborghini-huracan-vs-urus-rental': [/hurac[aá]n.*spyder/i,/urus s/i],
 'exotic-car-delivery-hotels-airports': [/cullinan/i,/escalade/i],
 'exotic-car-rental-cost-southern-california': [/mclaren 720/i,/ferrari roma/i],
 'choosing-exotic-car-rental': [/porsche.*cabriolet/i,/urus s/i],
 'audi-r8-rental-cost': [/audi r8/i],
 'orange-county-exotic-car-weekend': [/ferrari roma/i,/continental/i],
 'san-diego-convertible-or-suv-rental': [/continental/i,/urus s/i],
 'wedding-car-rental-checklist': [/cullinan/i,/wraith/i]
};
export function editorialCars(page, inventory) {
 const patterns=guidePhotos[page.path.split('/').at(-1)]||[];
 return [...new Set(patterns.map(pattern=>inventory.find(c=>pattern.test(c.name)&&(c.image_url||c.car_photos?.length))).filter(Boolean))];
}
function topic(path) {
 if (/cost|mileage/.test(path)) return 'Rates & mileage';
 if (/weekend|delivery|wedding|san-diego/.test(path)) return 'Trip planning';
 return 'Choosing a car';
}
export function styleEditorialIndex(html, pages, inventory, picture) {
 const {document:d}=parseHTML(html);
 d.body.classList.add('editorial-guide','editorial-journal');
 const css=d.createElement('link');css.rel='stylesheet';css.href='/src/editorial-guide.css';d.head.append(css);
 d.querySelector('.seo-page-hero .eyebrow').textContent='THE PRESTIGE LUXOR JOURNAL';
 d.querySelector('.seo-page-actions')?.remove();
 const copy=d.querySelector('.seo-copy');copy.classList.add('journal-grid');
 const chapters=new Map();
 const contents=d.createElement('nav');
 contents.className='journal-contents';
 contents.setAttribute('aria-label','Guide topics');
 const journal=d.createElement('a');
 journal.href='/blog';journal.textContent='Latest articles →';contents.append(journal);
 copy.before(contents);
 [...copy.children].forEach((section,i)=>{
  const name=topic(pages[i].path);
  if(!chapters.has(name)){
   const chapter=d.createElement('div');
   chapter.className='journal-chapter';
   chapter.id=name.split(' ')[0].toLowerCase();
   const title=d.createElement('h2');
   title.textContent=name;
   const jump=d.createElement('a');jump.href='#'+chapter.id;jump.textContent=name+' ↓';
   contents.append(jump);
   chapter.append(title);copy.append(chapter);
   chapters.set(name,chapter);
  }
  const chapter=chapters.get(name);
  chapter.append(section);
  const text=d.createElement('div');
  text.append(...section.children);
  const title=d.createElement('h3');
  title.append(text.querySelector('h2 a'));
  text.querySelector('h2').replaceWith(title);
  section.append(text);
  const page=pages[i],photos=editorialCars(page,inventory);
  const car=photos[/vs-|convertible-or-suv/.test(page.path)&&photos.length>1?1:0];
  if(!car)return;
  const a=d.createElement('a');a.className='journal-image';a.href='/'+page.path;a.setAttribute('aria-label',page.heading);
  a.innerHTML=picture(car,{alt:car.name,loading:i<2?'eager':'lazy'});section.prepend(a);
 });
 return '<!doctype html>\n'+d.documentElement.outerHTML;
}
export function styleEditorialGuide(html, page, inventory, picture) {
 const comparison=/vs-|convertible-or-suv/.test(page.path);
 const cars=editorialCars(page,inventory);
 const {document:d}=parseHTML(html);
 d.body.classList.add('editorial-guide');
 const css=d.createElement('link');css.rel='stylesheet';css.href='/src/editorial-guide.css';d.head.append(css);
 const hero=d.querySelector('.seo-page-hero');
 const back=d.createElement('a');back.className='editorial-back';back.href='/guides';back.textContent='Journal / Rental guides';hero.prepend(back);
 hero.querySelector('.eyebrow').textContent=topic(page.path);
 hero.querySelector('.seo-page-actions')?.remove();
 const minutes=Math.max(1,Math.ceil(d.querySelector('.seo-copy').textContent.split(/\s+/).length/220));
 const date=new Date(page.datePublished+'T12:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
 const meta=d.createElement('p');meta.className='editorial-byline';meta.textContent=`By Prestige Luxor  ·  ${date}  ·  ${minutes} min read`;hero.append(meta);
 const figure=(car,lazy=false)=>{
  const f=d.createElement('figure');f.className='editorial-photo';
  f.innerHTML=picture(car,{alt:car.name,loading:lazy?'lazy':'eager'});
  const cap=d.createElement('figcaption');const a=d.createElement('a');a.href='/cars/'+car.slug;a.textContent=car.name+' — View vehicle ↗';cap.append(a);f.append(cap);return f;
 };
 if(cars.length){const gallery=d.createElement('div');gallery.className='editorial-cover'+(comparison?' editorial-cover-pair':'');gallery.append(figure(cars[0]));if(comparison&&cars[1])gallery.append(figure(cars[1]));const spread=d.createElement('div');spread.className='journal-spread'+(comparison?' comparison':'');hero.before(spread);spread.append(hero,gallery);}
 const copy=d.querySelector('.seo-copy');
 const note=copy.querySelector('.guide-note');if(note)note.textContent='Your selected vehicle, dates and final total are confirmed by our team. Any rates shown are starting daily prices from our listed fleet.';
 const nextSteps = {
  'ferrari-rental-cost-southern-california': ['Planning a Ferrari drive after check-in? ', '/locations/los-angeles-exotic-car-rental', 'Compare Los Angeles delivery options'],
  'lamborghini-rental-cost-southern-california': ['Traveling with bags or a passenger? ', '/guides/lamborghini-huracan-vs-urus-rental', 'Compare the Huracán and Urus'],
  'exotic-car-rental-cost-southern-california': ['Before comparing totals, ', '/guides/exotic-car-delivery-hotels-airports', 'plan your hotel or airport handoff'],
  'choosing-exotic-car-rental': ['For a family trip, ', '/guides/san-diego-convertible-or-suv-rental', 'compare a convertible and SUV in San Diego'],
  'audi-r8-rental-cost': ['To estimate miles for a coastal drive, ', '/guides/orange-county-exotic-car-weekend', 'plan an Orange County weekend'],
  'lamborghini-huracan-vs-urus-rental': ['If you need more cabin space, ', '/guides/lamborghini-urus-vs-rolls-royce-cullinan', 'compare the Urus with the Cullinan'],
  'exotic-car-delivery-hotels-airports': ['Staying near Rodeo Drive? ', '/locations/beverly-hills-luxury-car-rental', 'Plan your Beverly Hills handoff'],
  'lamborghini-urus-vs-rolls-royce-cullinan': ['Choosing an SUV for the ceremony? ', '/guides/wedding-car-rental-checklist', 'Review the wedding car checklist'],
 }[page.path.split('/').at(-1)];
 if(nextSteps && !copy.querySelector('a[href="'+nextSteps[1]+'"]')){
  const p=d.createElement('p'), link=d.createElement('a');
  link.href=nextSteps[1];link.textContent=nextSteps[2];
  p.append(nextSteps[0],link,'.');copy.append(p);
 }
 const layout=d.createElement('div');layout.className='editorial-layout';copy.before(layout);
 const nav=d.createElement('nav');nav.className='editorial-index';nav.setAttribute('aria-label','In this article');
 const label=d.createElement('p');label.textContent='IN THIS ARTICLE';nav.append(label);
 [...copy.querySelectorAll(':scope > section')].forEach((section,i)=>{section.id='article-section-'+(i+1);const title=section.querySelector('h2');if(!title)return;const a=d.createElement('a');a.href='#'+section.id;a.textContent=title.textContent;nav.append(a);});
 const fold=d.createElement('details');fold.className='editorial-fold';
 const summary=d.createElement('summary');summary.textContent='In this article';
 const links=nav.cloneNode(true);links.querySelector('p').remove();fold.append(summary,links);
 layout.append(nav,fold,copy);
 const related=copy.querySelector('section:last-of-type');
 if(related?.querySelectorAll('li').length>=10)related.classList.add('journal-more');
 for(const section of copy.querySelectorAll(':scope > section')){
  if(section.querySelector('a.primary-button')) section.classList.add('journal-request');
 }
 if(!comparison&&cars[1])copy.querySelectorAll(':scope > section')[2]?.after(figure(cars[1],true));
 const preferredSource = d.createElement('a');
 preferredSource.className = 'editorial-preferred-source';
 preferredSource.href = 'https://www.google.com/preferences/source?q=prestigeluxor.com';
 preferredSource.textContent = 'Add Prestige Luxor on Google';
 copy.append(preferredSource);
 return '<!doctype html>\n'+d.documentElement.outerHTML;
}
