'use strict';
(() => {
  const toggle=document.querySelector('#nav-toggle');
  const close=()=>toggle.setAttribute('aria-expanded','false');
  toggle.hidden=false;
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))close()});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus()}});
  matchMedia('(max-width:900px)').addEventListener('change',close);
  const weld=document.querySelector('.weld'),choices=weld.querySelectorAll('[data-align]');
  weld.querySelector('.switch').hidden=false;
  choices.forEach(btn=>btn.onclick=()=>{
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    weld.dataset.state=btn.dataset.align;
  });
})();
