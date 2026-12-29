'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const en = document.documentElement.lang === 'en';
  // Preserve anchored links from the former PostRing landing page.
  function forwardBookmark(){
    if (/^#(top|how|features|pricing|faq)$/.test(location.hash)) {
      const target = new URL($('.postring').href);
      target.search=location.search;target.hash=location.hash;
      location.replace(target.href);
      return true;
    }
  }
  if (forwardBookmark()) return;
  addEventListener('hashchange',forwardBookmark);
  const nav = $('#nav'), toggle = $('.menu'), links = all('nav a[href^="#"]');
  const blocks = [...links.map(a=>$(a.hash)), $('#contact')];
  function menu(open) {
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.onclick=()=>menu(!nav.classList.contains('open'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}
  });
  matchMedia('(max-width:930px)').addEventListener('change',()=>menu(false));
  function update() {
    const at = blocks.findLast(n=>n.getBoundingClientRect().top < innerHeight*.33);
    const current = (innerHeight + scrollY >= document.documentElement.scrollHeight - 3) ? 'contact' : at?.id || 'home';
    for (const a of links) {
      if(a.hash==='#'+current) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    const game=$('#takt-rush').getBoundingClientRect();
    const inGame=game.top<=innerHeight*.33 && game.bottom>innerHeight*.33;
    $('.lang').hash=inGame?'takt-rush':current==='home'?'':current;
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update); $('.lang').addEventListener('click',update);
  update();
  const weld=$('.weld'),choices=all('.weld [data-align]');
  $('.weld .switch').hidden=false;
  choices.forEach(btn=>btn.onclick=()=>{
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    weld.dataset.state=btn.dataset.align;
  });
  const hero=$('.hero'), part=$('[data-stage]'), stage=$('.part-stage');
  const motion=$('.pause'), reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const pieces=all('.specimen'), wings=[], pins=[];
  const order=part.dataset.order.split(',').map(Number);
  const colors=['#c8c3ff','#c8ddf5','#c3d4fb','#96cef7','#ffd3ac','#ffbbb8','#c2d5e6'];
  let index=0,paused=reduced.matches,timer,visible=true,hovering=false;
  function select(i) {
    part.dispatchEvent(new CustomEvent('select-part',{detail:i}));
  }
  function schedule() {
    clearTimeout(timer);
    if(paused || !visible || hovering || document.hidden || $('#detail').open || part.contains(document.activeElement) && document.activeElement!==motion)return;
    timer=setTimeout(()=>select(order[(order.indexOf(index)+1)%order.length]),8800);
  }
  function show(i) {
    index=i;
    hero.style.setProperty('--tint',colors[i]);
    for(let j=0;j<wings.length;j++){
      const d=(order.indexOf(j)-order.indexOf(i)+10)%7-3;
      const w=wings[j],old=Number(w.dataset.side);
      if(!Number.isNaN(old)&&Math.abs(old-d)>2){
        w.classList.add('instant');
        requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.remove('instant')));
      }
      w.dataset.side=String(d);
      w.disabled=Math.abs(d)>2||!d;
      pins[j].setAttribute('aria-pressed',String(j===i));
    }
    schedule();
  }
  for(const [i,p] of pieces.entries()) {
    const label=p.dataset.process+' · '+p.dataset.name;
    const w=document.createElement('button');
    const img=new Image();
    img.alt='';img.draggable=false;
    img.src=p.dataset.fanSrc;
    w.type='button';w.tabIndex=-1;w.className='wing';
    const text=document.createElement('span');
    text.textContent=p.dataset.process;
    w.append(img,text);w.setAttribute('aria-label',label);
    w.onclick=()=>select(i);
    $('.wings').append(w);wings.push(w);
    const pin=document.createElement('button');
    pin.type='button';pin.setAttribute('aria-label',label);
    pin.onclick=()=>select(i);
    pins.push(pin);
  }
  $('.pins').append(...order.map(i=>pins[i]));
  part.addEventListener('part-change',e=>show(e.detail));
  function pause(frozen){
    paused=frozen;document.body.classList.toggle('paused',paused);
    motion.setAttribute('aria-pressed',String(paused));
    const name=paused?(en?'Resume motion':'继续动效'):(en?'Pause motion':'暂停动效');
    motion.setAttribute('aria-label',name);
    motion.querySelector('span').textContent=name;
    motion.querySelector('path').setAttribute('d',paused?'M7 5L18 12L7 19Z':'M7 5V19M17 5V19');
    if(paused)reset();
    schedule();
  }
  motion.onclick=()=>pause(!paused);
  part.addEventListener('focusin',schedule);
  part.addEventListener('focusout',()=>requestAnimationFrame(schedule));
  part.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;schedule()}});
  part.addEventListener('pointerleave',()=>{hovering=false;schedule()});
  reduced.addEventListener('change',()=>pause(reduced.matches));
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(schedule).observe($('#detail'),{attributeFilter:['open']});
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(part);
  let frame;
  function reset(){
    cancelAnimationFrame(frame);
    for(const key of ['--mx','--my','--rx','--ry'])hero.style.removeProperty(key);
  }
  hero.addEventListener('pointermove',e=>{
    if(paused||e.pointerType!=='mouse'||e.buttons)return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      const r=hero.getBoundingClientRect();
      const x=e.clientX/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      hero.style.setProperty('--mx',x*30+'px');hero.style.setProperty('--my',y*34+'px');
      hero.style.setProperty('--rx',-y*9+'deg');hero.style.setProperty('--ry',x*12+'deg');
    });
  });
  hero.addEventListener('pointerleave',reset);
  pause(paused);show(0);
})();
