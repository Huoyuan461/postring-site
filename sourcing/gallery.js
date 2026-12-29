'use strict';
(() => {
  const parts = [...document.querySelectorAll('.specimen')];
  const hero = document.querySelector('[data-stage]');
  const dialog = document.querySelector('#detail');
  const open = hero.querySelector('.part-stage');
  const label = open.getAttribute('aria-label');
  let active = 0;
  // Keep the next and previous buttons in the same order as the visible fan.
  const order = hero.hasAttribute('data-fan') ? [0,1,2,4,6,3,5] : parts.map((_,i)=>i);
  const step = n => choose(order[(order.indexOf(active)+n+order.length)%order.length]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const views = [...dialog.querySelectorAll('[data-view]')];
  const feature = dialog.querySelector('.feature');
  const detailButton = dialog.querySelector('[data-view="detail"]');
  const detailLabel = detailButton.textContent;
  const photoLink = dialog.querySelector('.photo-open');
  let macro = false;
  function setView(detail) {
    macro = detail;
    views.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='detail')===macro)));
    feature.hidden = !macro;
    dialog.classList.toggle('macro',macro);
    display(dialog,active);
  }
  views.forEach(b=>b.onclick=()=>setView(b.dataset.view==='detail'));
  function display(target, index) {
    const {image, process, name, detail, feature:description} = parts[index].dataset;
    const img = target.querySelector('img');
    const close = target===dialog && macro;
    const url = close ? detail : image;
    const hasPhoto = parts[index].hasAttribute('data-photo');
    const photo = close && hasPhoto;
    if (target===dialog) {
      feature.textContent = description;
      detailButton.textContent = hasPhoto ? detailButton.dataset.photoLabel : detailLabel;
      dialog.classList.toggle('photograph',photo);
      dialog.querySelector('[data-kind]').hidden = photo;
      dialog.querySelector('[data-kind-photo]').hidden = !photo;
      dialog.querySelector('.part-name').hidden = photo;
      dialog.querySelector('.photo-credit').hidden = !photo;
      photoLink.hidden = !photo;
    }
    if (img.getAttribute('src') !== url) {
      if (target===hero) img.srcset = image.replace('.webp','-sm.webp') + ' 640w, ' + image + ' 1200w';
      img.src = url;
      if (!reduced.matches && !document.body.classList.contains('paused')) {
        img.getAnimations().forEach(a => a.cancel());
        img.animate([{opacity:.35,transform:'translateY(6px) scale(.965)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'});
      }
    }
    img.alt = photo ? description : close ? name + ' · ' + description : name;
    target.querySelector('.readout strong').textContent = process;
    target.querySelector('.readout span').textContent = photo ? '' : name;
    if (target===hero) open.setAttribute('aria-label',label+' · '+name);
  }
  function choose(i) {
    active=(i+parts.length)%parts.length;
    display(hero,active);
    hero.dispatchEvent(new CustomEvent('part-change',{detail:active}));
    if(dialog.open) display(dialog,active);
  }
  function enlarge(i) {
    choose(i);
    setView(false);
    if (!dialog.open) dialog.showModal();
  }
  hero.addEventListener('select-part',e=>choose(e.detail));
  open.onclick=()=>enlarge(active);
  parts.forEach((b,i)=>b.onclick=()=>enlarge(i));
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  for (const target of [hero,dialog]) {
    target.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>step(Number(btn.dataset.step)));
    target.addEventListener('keydown',e=>{
      if(e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      step(e.key==='ArrowLeft'?-1:1);
    });
    const surface=target.querySelector('.arc,.part-stage,.closeup');
    let start=null;
    surface.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.pointerType==='touch') start=[e.clientX,e.clientY];});
    surface.addEventListener('pointercancel',()=>{start=null});
    surface.addEventListener('pointerup',e=>{
      if(!start)return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];
      start=null;
      if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)){
        step(-Math.sign(dx));
        const cancel=event=>{event.stopImmediatePropagation();event.preventDefault()};
        surface.addEventListener('click',cancel,{capture:true,once:true});
        setTimeout(()=>surface.removeEventListener('click',cancel,true),260);
      }
    });
  }
  if (hero.hasAttribute('data-fan')) hero.dataset.order=order.join(',');
  open.setAttribute('aria-label',label+' · '+parts[active].dataset.name);
})();
