const supportPages=['/about','/faq','/partner','/rental-policies','/privacy','/terms'];
export function supportArt(d,path){
 if(!supportPages.includes(path)||d.body.classList.contains('support-art'))return;
 d.body.classList.add('support-art','desk-'+path.slice(1));
 const css=d.createElement('link');css.rel='stylesheet';css.href='/src/support-art.css';d.head.append(css);
 const el=(tag,cls)=>{const node=d.createElement(tag);node.className=cls;return node};
 const select=query=>d.querySelector(query);
 if(path==='/faq'){
  const hero=select('.faq-guide-hero');
  const workspace=select('.faq-guide-workspace');
  select('.faq-guide-hero-copy .eyebrow').textContent='Frequently asked questions';
  select('.faq-guide-lead').textContent='Find answers about driver approval, mileage, deposits and delivery.';
  const heading=select('#faq-library-title');heading.textContent='Rental questions';
  const essentials=select('.faq-guide-essentials');
  workspace.after(essentials);
  const media=select('.faq-guide-hero-media');
  select('.faq-checklist')?.append(media);
  const search=select('.faq-search-shell');
  hero.append(search,select('.faq-search-feedback'));
  select('.faq-library-head').replaceChildren(heading);
  select('[data-faq-search]').setAttribute('enterkeyhint','search');
 } else if(path==='/partner'){
  const video=select('.partner-private-hero-media');
  video.setAttribute('poster','/assets/optimized/prestige-luxor-partner-collection-banner.webp');
  const film=el('div','owner-film');
  video.before(film);film.append(video);
  const button=el('button','owner-film-toggle');button.type='button';button.hidden=true;button.textContent='Pause film';film.append(button);
  const script=d.createElement('script');script.type='module';script.src='/src/support-art.js';d.body.append(script);
  select('.partner-private-kicker').textContent='Prestige Luxor  /  Vehicle consignment';
  select('.partner-private-hero-copy').textContent='You choose when your car is available. Our team reviews rental requests and coordinates each approved booking.';
 } else {
  const hero=select('.seo-page-hero');
  const intro=el('div','desk-intro');
  intro.append(...hero.children);hero.append(intro);
  if(path==='/about'){
   const image=el('img','desk-photo');image.src='/assets/locations/newport-harbor-daylight.jpg';
   image.alt='Newport Harbor in Orange County';image.setAttribute('fetchpriority','high');hero.append(image);
   select('h1').textContent='Southern California, delivered.';
   select('.seo-page-lead').textContent='Prestige Luxor arranges exotic and luxury car rentals across Southern California, from a single coastal drive to a film production.';
   const banner=el('img','desk-panorama');banner.src='/assets/optimized/prestige-luxor-porsche-gt3rs-wide.webp';banner.alt='Porsche 911 GT3 RS';banner.setAttribute('loading','lazy');
   select('.seo-copy section').after(banner);
  }else{
   const actions=select('.seo-page-actions');
   const index=select('.support-index');
   if(actions&&index)index.append(actions);
   const lead=select('.seo-page-lead');hero.append(lead);
   select('.seo-page-hero .eyebrow').textContent=path==='/rental-policies'?'Before you book':'Prestige Luxor  /  Website policies';
  }
 }
}
