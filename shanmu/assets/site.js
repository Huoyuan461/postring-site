'use strict';
(() => {
 const $=selector=>document.querySelector(selector);
 const $$=selector=>[...document.querySelectorAll(selector)];
 const en=document.documentElement.lang==='en';
 const assets=new URL('.',document.currentScript.src);
 const nav=$('#nav'),toggle=$('.menu');
 function menu(open){nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))}
 toggle.addEventListener('click',()=>menu(!nav.classList.contains('open')));
 document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)});
 document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}});
 matchMedia('(max-width:760px)').addEventListener('change',()=>menu(false));
 let scheduled=false;
 const links=$$('nav a');
 function markLocation(){
   scheduled=false;
   const at=links.findLast(link=>$(link.hash).getBoundingClientRect().top<innerHeight*.31) || links[0];
   for(const a of links){if(a===at)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
 }
 addEventListener('scroll',()=>{if(!scheduled){requestAnimationFrame(markLocation);scheduled=true}},{passive:true});
 addEventListener('resize',markLocation);
 const views=$$('[data-view]'),gear=$('.gear');
 views.forEach((btn,i)=>btn.addEventListener('click',()=>{
    const f=new URL(['exploded','assembled','plan'][i],assets).href;
    views.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    $('.model').dataset.state=i;
    gear.alt=JSON.parse(gear.dataset.alt)[i];
    gear.srcset=f+'-sm.webp 850w, '+f+'.webp '+[1590,1410,1250][i]+'w';
    gear.src=f+'.webp';
 }));
 const tabs=$$('.tabs a'),panels=$$('.panel');
 $('.tabs').setAttribute('role','tablist');
 document.body.classList.add('enhanced');
 function select(i){
   tabs.forEach((a,j)=>{
    a.setAttribute('aria-selected',i===j);
    a.tabIndex=i===j?0:-1;
    panels[j].hidden=i!==j;
   });
   markLocation();
 }
 tabs.forEach((a,i)=>{
   a.setAttribute('role','tab');a.setAttribute('aria-controls',panels[i].id);
   panels[i].setAttribute('role','tabpanel');
   a.addEventListener('click',event=>{
     event.preventDefault();select(i);
     history.replaceState(null,'',a.hash);
     if($('.tabs').getBoundingClientRect().top<$('header').offsetHeight)$('#products').scrollIntoView();
   });
   a.addEventListener('keydown',e=>{
    const n=tabs.length,k={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1,' ':i}[e.key];
    if(typeof k==='number'){e.preventDefault();tabs[k].focus();tabs[k].click()}
   });
 });
 function route(){
   const i=tabs.findIndex(a=>a.hash===location.hash);
   if(i>=0){select(i);$('#products').scrollIntoView({behavior:'instant'})}
   else if(!tabs.some(t=>t.getAttribute('aria-selected')==='true')) select(0);
 }
 route();addEventListener('hashchange',route);
 $('.lang').addEventListener('click',e=>{
   const el=e.currentTarget;
   const current=links.find(a=>a.hasAttribute('aria-current'));
   const pos=$('#contact').getBoundingClientRect().top<innerHeight*.55?'#contact':current?.hash;
   el.hash=pos==='#products'?$('.tabs [aria-selected="true"]').hash:pos==='#home'?'':pos||'';
 });
 const dialog=$('#preview'),shot=$('#preview img');
 $$('[data-preview]').forEach(btn=>btn.addEventListener('click',()=>{
   const card=btn.closest('article');
   $('#shotName').textContent=card.querySelector('h3').textContent;
   shot.src=new URL(btn.dataset.preview+'.webp',assets).href;
   $('#visit').href=card.querySelector('.cardlink').href;
   dialog.showModal();
 }));
 $('#preview button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 const minutes=$('#minutes'),qty=$('#qty');
 function calculate(){
   $('#mtime').value=minutes.value+(en?' min':' 分钟');
   $('#qtime').value=qty.value+(en?' units':' 件');
   $('#takt').value=(minutes.value*60/qty.value).toFixed(1);
 }
 for(const el of [minutes,qty])el.addEventListener('input',calculate);
 $('#reset').addEventListener('click',()=>{minutes.value=450;qty.value=600;calculate()});
 calculate();
 const copy=$('#copy'),notice=$('#copy span'),email=$('.email a'),copyText=notice.textContent;
 let timeout;
 copy.addEventListener('click',async()=>{
   clearTimeout(timeout);
   try{await navigator.clipboard.writeText(email.textContent.trim());notice.textContent=en?'Email copied':'已复制邮箱地址'}
   catch{
     const r=document.createRange();r.selectNodeContents(email);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
     notice.textContent=en?'Address selected. Copy it manually.':'已选中邮箱，请手动复制';
   }
   timeout=setTimeout(()=>{notice.textContent=copyText},3200);
 });
 markLocation();
})();

(() => {
 const en=document.documentElement.lang==='en';
 const $=selector=>document.querySelector(selector);
 const methods=[...document.querySelectorAll('.methods details')];
 const demos=[...document.querySelectorAll('[data-demo]')];
 methods.forEach((item,i)=>item.addEventListener('toggle',()=>{
   if(!item.open) return;
   methods.forEach((entry,j)=>{if(j!==i)entry.open=false});
   demos.forEach((demo,j)=>{demo.hidden=i!==j});
 }));
 const budget=$('#budget'),spent=$('#spent');
 function draw(){
   const delta=Number(budget.value)-Number(spent.value);
   const format=x=>en?Number(x)*10+'k CNY':x+' 万元';
   $('#approved').value=format(budget.value);
   $('#actual').value=format(spent.value);
   $('#costLabel').textContent=delta<0?(en?'Over budget':'超出预算'):(en?'Remaining':'剩余预算');
   $('#delta').value=Math.abs(delta)*(en?10:1);
   $('#delta').closest('.result').classList.toggle('over',delta<0);
 }
 for(const el of [budget,spent])el.addEventListener('input',draw);
 $('#resetBudget').addEventListener('click',()=>{budget.value=100;spent.value=82;draw()});
 draw();
})();
