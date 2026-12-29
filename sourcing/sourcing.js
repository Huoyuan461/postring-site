'use strict';
(() => {
  const toggle=document.querySelector('#nav-toggle');
  const close=()=>toggle.setAttribute('aria-expanded','false');
  toggle.hidden=false;
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))close()});
  document.addEventListener('focusin',e=>{if(!e.target.closest('header'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus()}});
  matchMedia('(max-width:980px)').addEventListener('change',close);
  // Take readers to the same section when switching languages.
  const language=document.querySelector('.lang');
  const anchors=Array.from(document.querySelectorAll('#sections a, .contact-link'));
  const targets=anchors.map(a=>document.getElementById(a.hash.slice(1)));
  const header=document.querySelector('header');
  function syncSection(){
    const maxScroll=document.documentElement.scrollHeight-innerHeight;
    const hit=targets.findIndex(t=>location.hash==='#'+t.id && Math.abs(scrollY-Math.min(maxScroll,t.offsetTop-header.offsetHeight))<=3);
    const current=hit>=0?hit:scrollY>=maxScroll-3?targets.length-1:targets.findLastIndex(t=>t.getBoundingClientRect().top<=header.offsetHeight+innerHeight*.22);
    const game=document.getElementById('takt-rush').getBoundingClientRect();
    const inGame=game.top<=header.offsetHeight+innerHeight*.22 && game.bottom>header.offsetHeight+innerHeight*.22;
    language.hash=inGame?'takt-rush':current<0?'':targets[current].id;
    anchors.forEach((a,i)=>{
      if(i===current)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  let pending=0;
  function update(){
    if (!pending) pending=requestAnimationFrame(()=>{syncSection();pending=0});
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  addEventListener('hashchange',update);
  addEventListener('pageshow',update);
  language.addEventListener('click',syncSection);
  syncSection();
  const weld=document.querySelector('.weld'),choices=weld.querySelectorAll('[data-align]');
  weld.querySelector('.switch').hidden=false;
  choices.forEach(btn=>btn.onclick=()=>{
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    weld.dataset.state=btn.dataset.align;
  });
})();

// The report and the three tools share the image viewer, not their actions.
(() => {
  const viewer=document.getElementById('tool-view');
  if(!viewer)return;
  const action=viewer.querySelector('a');
  const zoom=viewer.querySelector('.tool-zoom');
  const sheet=viewer.querySelector('#tool-sheet');
  const image=sheet.querySelector('img');
  const report=viewer.querySelector('.report-nav');
  const contents=report.querySelector('select');
  const summary=report.querySelector('.report-summary');
  const prev=report.querySelector('.report-prev');
  const next=report.querySelector('.report-next');
  const jump=report.querySelector('.report-jump');
  const count=report.querySelector('output');
  const pages=contents.options;
  const last=pages.length-1;
  function setZoom(enlarged){
    zoom.setAttribute('aria-pressed',String(enlarged));
    sheet.classList.toggle('enlarged',enlarged);
    sheet.scrollTop=sheet.scrollLeft=0;
  }
  function showPage(index){
    if(report.hidden||index<0||index>last)return;
    setZoom(false);
    contents.selectedIndex=index;
    const page=pages[index];
    count.value=(index+1)+' / '+pages.length;
    image.alt=page.text+' — '+page.dataset.summary;
    summary.textContent=page.dataset.summary;
    image.src=page.value;
    prev.setAttribute('aria-disabled',String(index===0));
    next.setAttribute('aria-disabled',String(index===last));
    jump.classList.toggle('back',index===last);
  }
  contents.addEventListener('change',()=>showPage(contents.selectedIndex));
  prev.addEventListener('click',()=>showPage(contents.selectedIndex-1));
  next.addEventListener('click',()=>showPage(contents.selectedIndex+1));
  jump.addEventListener('click',()=>showPage(contents.selectedIndex===last?0:last));
  viewer.addEventListener('keydown',e=>{
    if(report.hidden||e.target===contents||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.target===sheet&&sheet.classList.contains('enlarged'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      showPage(contents.selectedIndex+(e.key==='ArrowRight'?1:-1));
    }
  });
  // Native pan and pinch take precedence when readers zoom in.
  let touch=null;
  sheet.addEventListener('pointerdown',e=>{
    touch=!report.hidden&&e.pointerType==='touch'&&e.isPrimary&&!sheet.classList.contains('enlarged')?e:null;
  });
  sheet.addEventListener('pointercancel',()=>{touch=null});
  sheet.addEventListener('pointerup',e=>{
    const from=touch;
    touch=null;
    if(!from||e.pointerId!==from.pointerId||sheet.classList.contains('enlarged'))return;
    const dx=e.clientX-from.clientX,dy=e.clientY-from.clientY;
    if(Math.abs(dx)>36&&Math.abs(dx)>1.4*Math.abs(dy))showPage(contents.selectedIndex-Math.sign(dx));
  });
  for(const button of document.querySelectorAll('.tool-sample, .report-sample')){
    const tool=button.closest('.tool');
    const link=tool?.querySelector('h3 a');
    const sample=button.querySelector('img');
    button.addEventListener('click',()=>{
      if(!viewer.showModal){location.href=link?.href||sample.src;return}
      setZoom(false);
      report.hidden=!!tool;
      viewer.classList.toggle('report-mode',!tool);
      viewer.querySelector('h3').textContent=tool?link.textContent.trim():report.dataset.title;
      action.parentElement.hidden=!tool;
      if(tool){
        viewer.querySelector('p').textContent=tool.querySelector('.tool-format').textContent;
        action.href=link.href;
        image.alt=sample.alt;
        image.src=sample.src;
      }else{
        action.removeAttribute('href');
        showPage(0);
      }
      viewer.showModal();
    });
  }
  zoom.addEventListener('click',()=>setZoom(zoom.getAttribute('aria-pressed')!=='true'));
  const entry=document.getElementById('report-8d');
  const reportHash=/^#report-8d(?:-([1-9]|10))?$/;
  function openReportLink(){
    const match=reportHash.exec(location.hash);
    if(!match||!entry||!viewer.showModal)return;
    if(!viewer.open){
      entry.scrollIntoView({behavior:'instant',block:'center'});
      entry.focus({preventScroll:true});
      entry.click();
    }
    if(!report.hidden)showPage(Number(match[1]||1)-1);
  }
  viewer.addEventListener('close',()=>{
    touch=null;
    setZoom(false);
    if(!report.hidden&&reportHash.test(location.hash)){
      history.replaceState(history.state,'','#case');
      entry.focus({preventScroll:true});
    }
  });
  addEventListener('hashchange',openReportLink);
  openReportLink();
  viewer.querySelector('.tool-close').addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
})();
