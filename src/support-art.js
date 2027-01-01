const video=document.querySelector('.owner-film video');
const control=document.querySelector('.owner-film-toggle');
if(video&&control){
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const sync=()=>{control.textContent=video.paused?'Play film':'Pause film'};
 const respectMotion=()=>{if(motion.matches){video.autoplay=false;video.pause()}sync()};
 video.addEventListener('play',sync);
 video.addEventListener('pause',sync);
 control.addEventListener('click',()=>video.paused?video.play().catch(sync):video.pause());
 motion.addEventListener('change',respectMotion);
 respectMotion();
 control.hidden=false;
}
