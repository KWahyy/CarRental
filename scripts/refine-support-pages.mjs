import { parseHTML } from 'linkedom';
export function refineSupportPage(html, slug) {
  const {document:d}=parseHTML(html);
  d.body.classList.add('support-document');
  const css=d.createElement('link');css.rel='stylesheet';css.href='/src/support-pages.css?v=20261021';d.head.append(css);
  const main=d.querySelector('main'),copy=main.querySelector('.seo-copy');
  const sections=[...copy.querySelectorAll(':scope > section')];
  const nav=d.createElement('nav');nav.className='support-index';nav.setAttribute('aria-label','On this page');
  nav.innerHTML='<p class="eyebrow">On this page</p>';
  sections.forEach((section,i)=>{section.id=`policy-section-${i+1}`;const h=section.querySelector('h2');if(!h)return;const a=d.createElement('a');a.href=`#${section.id}`;a.textContent=`${String(i+1).padStart(2,'0')}  ${h.textContent}`;nav.append(a);});
  const layout=d.createElement('div');layout.className='support-layout';copy.replaceWith(layout);layout.append(nav,copy);
  const help=d.createElement('aside');help.className='support-help';help.innerHTML='<p class="eyebrow">A personal answer</p><h2>Let’s clear it up.</h2><p>Ask about your vehicle and dates before you reserve.</p><a href="tel:+19496200024">Call (949) 620-0024 ↗</a><a href="mailto:Contact@prestigeluxor.com">Email the rental desk ↗</a>';copy.append(help);
  const related=d.createElement('nav');related.className='support-related';related.setAttribute('aria-label','Rental help and policies');
  related.innerHTML=[['faq','Frequently asked questions'],['rental-policies','Rental requirements'],['privacy','Privacy policy'],['terms','Website terms']].filter(([path])=>path!==slug).map(([path,label])=>`<a href="/${path}">${label} <span aria-hidden="true">↗</span></a>`).join('');main.append(related);
  return '<!doctype html>\n'+d.documentElement.outerHTML;
}
