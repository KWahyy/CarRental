const show=document.querySelector('.edition-show');
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
if(show){
 const slides=[...show.querySelectorAll('.edition-slide')];
 const controls=show.querySelector('.edition-controls');
 let index=0;
 function change(step){
  slides[index].hidden=true;
  index=(index+step+slides.length)%slides.length;
  const slide=slides[index];
  slide.hidden=false;
  controls.querySelector('span').textContent=[index+1,slides.length].map(n=>String(n).padStart(2,'0')).join(' / ');
  if(!motion.matches)slide.animate([{opacity:0.3,transform:'translateX('+step*8+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
 }
 if(slides.length>1){
  controls.hidden=false;
  controls.querySelectorAll('button').forEach((button,i)=>button.addEventListener('click',()=>change(i?1:-1)));
  show.addEventListener('keydown',event=>{
   if(!['ArrowRight','ArrowLeft'].includes(event.key))return;
   event.preventDefault();
   const active=document.activeElement===slides[index];change(event.key==='ArrowRight'?1:-1);
   if(active)slides[index].focus({preventScroll:true});
  });
 }
}
if(!motion.matches&&'IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return;
  observer.unobserve(target);
  if(!motion.matches)target.animate([{opacity:.55,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:550,easing:'cubic-bezier(.2,.7,.2,1)'});
 }),{rootMargin:'0px 0px 40px'});
 document.querySelectorAll('.model-advice,.model-choice,.home-delivery-card,.lambo-card,.wedding-planning h2,.occasion-index a').forEach(el=>observer.observe(el));
}
const layout=document.querySelector('.fleet-layout');
if(layout){
 layout.removeAttribute('inert');
 const buttons=[...layout.querySelectorAll('button')];
 buttons.forEach((button,i)=>button.addEventListener('click',()=>{
  document.body.classList.toggle('fleet-compact',i===1);
  buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 }));
}
const scenes=document.querySelector('.occasion-index');
if(scenes){
 const images=[...scenes.querySelectorAll('img')],links=[...scenes.querySelectorAll('a')];
 let current=0;
 function highlight(i){
  links.forEach((el,j)=>el.classList.toggle('featured',i===j));
  if(i===current)return;
  current=i;
  const image=images[i];
  image.loading='eager';
  image.decode().then(()=>{
   if(i!==current)return;
   images.forEach((img,j)=>img.hidden=i!==j);
   if(!motion.matches)image.animate([{opacity:.5},{opacity:1}],{duration:300});
  }).catch(()=>{});
 }
 links.forEach((link,i)=>{
  link.addEventListener('pointerenter',()=>highlight(i));
  link.addEventListener('focus',()=>highlight(i));
 });
 highlight(0);
}
