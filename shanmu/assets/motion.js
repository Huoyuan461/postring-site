'use strict';
(()=>{
 const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
 const root=$('.showcase'),rail=$('.gallery'),slots=$$('.slot'),dots=$$('[data-pick]'),size=slots.length,dialog=$('#cinema'),player=$('#screen')
 const pause=$('#motion'),en=document.documentElement.lang==='en'
 const movieLink=$('#movieLink'),movieStore=$('#movieStore')
 const linkLabels=en
  ? {website:'Official site',webapp:'Open web app',tool:'Open web tool'}
  : {website:'产品官网',webapp:'打开网页版',tool:'打开网页工具'}
 const low=matchMedia('(prefers-reduced-motion:reduce)')
 const path=new URL('../reels/',document.currentScript.src)
 let active=2, frozen=low.matches, hovering=null,focusWithin=false,inView=true,wait,startPt,suppressClick=false,raf=0,previewDelay,cleanup
 const mod=i=>(i+size)%size
 const blocked=()=>frozen||dialog.open||document.hidden||!inView
 function showClip(target){
  clearTimeout(previewDelay)
  slots.forEach((slot,i)=>{
   const v=slot.querySelector('video'),film=slot.querySelector('.film')
   if(!v)return
   if(i!==target||blocked()){film.classList.remove('is-playing');v.pause();return}
   if(!v.getAttribute('src'))v.src=v.dataset.src
   v.muted=true
   v.play().then(()=>{if(!v.paused&&!blocked())film.classList.add('is-playing')}).catch(()=>film.classList.remove('is-playing'))
  })
 }
 function next(){
   clearTimeout(wait);clearTimeout(previewDelay)
   if(blocked()||focusWithin){showClip(-1);return}
   if(hovering!==null){showClip(hovering);return}
   if(startPt)return
   showClip(-1)
   previewDelay=setTimeout(()=>showClip(active),active===2?2050:680)
   wait=setTimeout(()=>{if(!blocked())select(active+1)},active===2?9000:7000)
 }
 function select(index){
  active=mod(index)
  slots.forEach((el,i)=>{
   const loc=mod(i-active+2)-2
   if(Math.abs(Number(el.dataset.pos)-loc)>2){
    el.classList.add('wraparound')
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('wraparound')))
   }
   el.dataset.pos=loc
   dots[i].setAttribute('aria-pressed',String(i===active))
  })
  $('#currentPlay span').textContent=(en?'Play film':'播放短片')+' · '+slots[active].dataset.title
  next()
 }
 function setFrozen(b){
  frozen=b;document.body.classList.toggle('paused',frozen)
  pause.setAttribute('aria-pressed',String(frozen))
  pause.querySelector('span').textContent=frozen?(en?'Resume motion':'继续动效'):(en?'Pause motion':'暂停动效')
  if(frozen)center()
  next()
 }
 function center(){
  for(const [name,value] of [['--x','0px'],['--y','0px'],['--look-x',0],['--look-y',0]])root.style.setProperty(name,value)
  for(const el of slots){el.style.removeProperty('--rx');el.style.removeProperty('--ry')}
 }
 function playFilm(index){
   active=mod(index)
   if(!dialog.open)dialog.showModal()
   select(active)
   const data=slots[active].dataset
   $('#filmTitle').textContent=data.title
   movieLink.href=data.site
   movieLink.querySelector('span').textContent=linkLabels[data.linkType]
   movieStore.toggleAttribute('hidden',!data.store)
   if(data.store)movieStore.href=data.store
   else movieStore.removeAttribute('href')
   player.src=new URL(data.movie+'.mp4',path).href
   player.muted=true;player.play().catch(()=>{})
 }
 $('#closeFilm').onclick=()=>dialog.close()
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{
  player.pause();player.removeAttribute('src');player.load()
  hovering=null
  focusWithin=root.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')
  next()
 })
 $('#prevFilm').onclick=()=>playFilm(active-1)
 $('#nextFilm').onclick=()=>playFilm(active+1)
 $('#currentPlay').onclick=()=>playFilm(active)
 pause.onclick=()=>setFrozen(!frozen)
 dots.forEach((el,i)=>el.onclick=()=>select(i))
 $$('[data-turn]').forEach(el=>el.onclick=()=>select(active+Number(el.dataset.turn)))
 for(const [i,slot] of slots.entries()){
  const film=slot.querySelector('.film')
  film.addEventListener('click',()=>{if(!suppressClick)playFilm(i)})
  slot.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse'||startPt||dialog.open)return
   hovering=i;next()
  })
  slot.addEventListener('pointerleave',()=>{
   slot.style.removeProperty('--rx');slot.style.removeProperty('--ry')
   if(hovering===i){hovering=null;next()}
  })
 }
 root.addEventListener('focusin',e=>{
  focusWithin=e.target.matches(':focus-visible')
  const slot=e.target.closest('.slot')
  if(focusWithin&&slot&&Number(slot.dataset.pos)!==0&&!dialog.open){select(slots.indexOf(slot));return}
  next()
 })
 root.addEventListener('focusout',e=>{
  if(!root.contains(e.relatedTarget)){focusWithin=false;next()}
 })
 root.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||blocked()||startPt||raf)return
  raf=requestAnimationFrame(()=>{
   raf=0
   const box=root.getBoundingClientRect(),face=$('.buddy').getBoundingClientRect()
   const x=(e.clientX-box.left)/box.width-.5, y=(e.clientY-box.top)/box.height-.5
   root.style.setProperty('--x',x*34+'px');root.style.setProperty('--y',y*24+'px')
   const dx=e.clientX-face.left-face.width*.5,dy=e.clientY-face.top-face.height*.5,r=Math.hypot(dx,dy)||1
   root.style.setProperty('--look-x',(dx/r*5-2)+'px');root.style.setProperty('--look-y',(dy/r*6-1.4)+'px')
   if(hovering!==null){
    const el=slots[hovering],b=el.getBoundingClientRect()
    el.style.setProperty('--ry',((e.clientX-b.left)/b.width-.5)*16+'deg')
    el.style.setProperty('--rx',(.5-(e.clientY-b.top)/b.height)*17+'deg')
   }
  })
 })
 root.addEventListener('pointerleave',center)
 $('.buddy').addEventListener('pointerdown',()=>{
  if(!frozen) $('.buddy').animate([{transform:'rotate(-5deg)'},{transform:'rotate(365deg) scale(1.22)'},{transform:'rotate(355deg)'}],{duration:650,easing:'cubic-bezier(.22,.68,.27,1)'})
 })
 rail.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  suppressClick=false;clearTimeout(cleanup)
  startPt={x:e.clientX,y:e.clientY,id:e.pointerId}
  clearTimeout(wait);rail.classList.add('drag')
 })
 rail.addEventListener('pointermove',e=>{
  if(!startPt||startPt.id!==e.pointerId)return
  const dx=e.clientX-startPt.x
  if(Math.abs(dx)>9&&Math.abs(dx)>Math.abs(e.clientY-startPt.y)){
    suppressClick=true
    if(!rail.hasPointerCapture(e.pointerId))rail.setPointerCapture(e.pointerId)
    rail.style.setProperty('--drag-x',Math.max(-125,Math.min(125,dx*.65))+'px')
  }
 })
 function release(e){
  if(!startPt||e.pointerId!==startPt.id)return
  let dx=e.clientX-startPt.x;startPt=null;rail.classList.remove('drag')
  rail.style.removeProperty('--drag-x')
  if(suppressClick&&Math.abs(dx)>35&&e.type!=='pointercancel'){
    hovering=null;select(active-Math.sign(dx))
  }else next()
  cleanup=setTimeout(()=>{suppressClick=false},210)
 }
 window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
 root.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();select(active+(e.key==='ArrowLeft'?-1:1))
    if(e.target.closest('.gallery'))slots[active].querySelector('.film').focus({preventScroll:true})
   }
 })
 low.addEventListener('change',e=>setFrozen(e.matches))
 document.addEventListener('visibilitychange',next)
 new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;next()},{threshold:0.08}).observe(root)
 setFrozen(frozen)
})()
