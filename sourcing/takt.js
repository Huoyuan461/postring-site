'use strict';
(()=>{
 const feature=document.getElementById('takt-rush');
 if(!feature)return;
 const video=feature.querySelector('video'),toggle=feature.querySelector('.takt-toggle');
 const label=toggle.querySelector('span'),bar=feature.querySelector('.takt-track i');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let onscreen=false,wanted=!reduced.matches&&!navigator.connection?.saveData;
 function render(){
  toggle.classList.toggle('is-playing',!video.paused);
  label.textContent=video.paused?toggle.dataset.play:toggle.dataset.pause;
 }
 function sync(){
  const visible=onscreen&&!document.hidden&&!document.querySelector('dialog[open]');
  if(wanted&&visible){
   if(video.paused)video.play().catch(render);
  }else video.pause();
 }
 video.muted=true;
 toggle.hidden=false;
 toggle.addEventListener('click',()=>{wanted=video.paused;sync()});
 video.addEventListener('play',render);
 video.addEventListener('pause',render);
 video.addEventListener('timeupdate',()=>{bar.style.transform='scaleX('+(video.currentTime/video.duration||0)+')'});
 const full=feature.querySelector('.takt-full');
 full.hidden=!(document.fullscreenEnabled&&video.requestFullscreen||video.webkitEnterFullscreen);
 full.addEventListener('click',async()=>{
  try{
   if(document.fullscreenEnabled&&video.requestFullscreen){
    video.controls=true;
    await video.requestFullscreen();
   }else video.webkitEnterFullscreen();
  }catch{video.controls=false;full.hidden=true}
 });
 function exitFull(){
  if(document.fullscreenElement===video)return;
  video.controls=false;
  wanted=!video.paused;
  render();
 }
 document.addEventListener('fullscreenchange',exitFull);
 video.addEventListener('webkitendfullscreen',exitFull);
 video.addEventListener('error',()=>{toggle.hidden=full.hidden=true});
 reduced.addEventListener('change',e=>{if(e.matches)wanted=false;sync()});
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pageshow',sync);
 const observer=new IntersectionObserver(([entry])=>{
  onscreen=entry.isIntersecting&&entry.intersectionRatio>=.15;sync();
 },{threshold:[0,.15]});
 observer.observe(video);
 const modalChange=new MutationObserver(sync);
 document.querySelectorAll('dialog').forEach(el=>modalChange.observe(el,{attributes:true,attributeFilter:['open']}));
})();
