"use strict";
/* ============================================================
   My Reptile Care · site.js — 共享骨架
   导航 / 汉堡抽屉 / 页脚 / toast / 模态 / 物种选择器 / 通用表单
   依赖 store.js（先加载）
   ============================================================ */
MRC_HOOKS.toast = (m,k)=>toast(m,k);
MRC_HOOKS.banner = m=>showBanner(m);
/* ===== language layer ===== */
document.documentElement.lang = isEn()?"en":"zh-CN";
function applyLangStatic(){
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    const v=t(el.dataset.i18n);
    el.textContent=v;
    if(v==="") el.setAttribute("hidden",""); else el.removeAttribute("hidden");
  });
  /* 英文小标签（中文档的装饰性 EN 副行）在英文界面隐藏，避免与主行重复 */
  document.querySelectorAll("[data-i18n-lbl]").forEach(el=>{ if(isEn()) el.setAttribute("hidden",""); else el.removeAttribute("hidden"); });
  document.querySelectorAll("[data-i18n-attr]").forEach(el=>{
    el.dataset.i18nAttr.split(";").forEach(pair=>{
      const i=pair.indexOf(":"); if(i<0) return;
      const attr=pair.slice(0,i).trim(), key=pair.slice(i+1).trim();
      if(attr&&key) el.setAttribute(attr,t(key));
    });
  });
}
function refreshLangUI(){
  document.querySelectorAll(".lang-seg [data-lang]").forEach(b=>{
    const on=b.dataset.lang===getLang();
    b.classList.toggle("on",on);
    b.setAttribute("aria-checked",on);
    b.setAttribute("tabindex",on?"0":"-1");
  });
}
function syncLang(){
  document.documentElement.lang=isEn()?"en":"zh-CN";
  applyLangStatic();
  refreshLangUI();
  if(typeof window.pageRerender==="function") window.pageRerender();
}
function setLang(lang,srcBtn){
  if(lang!=="zh"&&lang!=="en") return;
  const changed=state.settings.lang!==lang;
  state.settings.lang=lang;   /* 只改这一个字段 */
  save();
  if(changed) syncLang(); else refreshLangUI();
  if(srcBtn&&srcBtn.isConnected) srcBtn.focus();
}
/* 任何 save() 后按当前语言补绘导航/页脚/抽屉（store.js 零改动，包一层） */
const langOrigSave=save;
save=function(){ const r=langOrigSave(); renderNav(); renderDrawerNav(); renderFooter(); return r; };
function langSegHTML(){
  const cur=getLang();
  return `<div class="lang-seg" role="radiogroup" aria-label="语言 / Language">${["zh","en"].map(l=>{
    const on=l===cur;
    return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on?0:-1}" class="lang-opt${on?" on":""}" data-lang="${l}">${l==="zh"?"中":"EN"}</button>`;
  }).join("")}</div>`;
}
function bindLangSegs(){
  document.querySelectorAll(".lang-seg").forEach(seg=>{
    if(seg.dataset.bound) return; seg.dataset.bound="1";
    seg.addEventListener("click",e=>{
      const b=e.target.closest("[data-lang]"); if(!b) return;
      setLang(b.dataset.lang,b);
    });
    seg.addEventListener("keydown",e=>{
      const b=e.target.closest("[data-lang]"); if(!b) return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ e.preventDefault(); setLang(getLang()==="zh"?"en":"zh",seg.querySelector('[data-lang="'+(getLang()==="zh"?"en":"zh")+'"]')); }
      else if(e.key==="Enter"||e.key===" "){ e.preventDefault(); setLang(b.dataset.lang,b); }
    });
  });
}
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = sel => document.querySelector(sel);
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ===== icons (24x24, 1.5 stroke, round) ===== */
const ICON_PATHS = {
  card:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 15.6c.5-1.4 1.6-2.1 2.7-2.1s2.2.7 2.7 2.1M14 9.5h4M14 12.5h4M14 15.5h2.5"/>',
  leaf:'<path d="M12 21c-4-2.5-6-5.5-6-9 0-3 2-6 6-8 4 2 6 5 6 8 0 3.5-2 6.5-6 9z"/><path d="M12 21V8M12 12l3.2-2.6M12 15l-3.4-2.8"/>',
  trend:'<path d="M3.5 17.5 9 12l3.5 3.5L20.5 7"/><path d="M15.5 7h5v5"/><path d="M3.5 20.5h17"/>',
  egg:'<path d="M12 3.5c3.5 0 6.5 5.2 6.5 10a6.5 6.5 0 0 1-13 0c0-4.8 3-10 6.5-10z"/>',
  sliders:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="7" cy="17" r="2" fill="currentColor" stroke="none"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  trash:'<path d="M4.5 6.5h15M9.5 6V4.5h5V6M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5"/>',
  edit:'<path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L5.5 17 4 20z"/><path d="m14.5 7 3 3"/>',
  back:'<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  fwd:'<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  feeding:'<path d="M5 12c2-4 5-6 9-6 3 0 5 2 5 4s-2 4-5 4c-4 0-7-1-9-2z"/><circle cx="15.5" cy="9.5" r=".6" fill="currentColor"/><path d="M5 12l-2-3M5 12l-2 3M8 14.5 7 18M13 14.5l1 3.5"/>',
  shed:'<path d="M6 18c-1.5-2-1.5-5 .5-7S11 8 13 6s5-2.5 6.5-1c-1 .5-2 1.5-2.5 3-2-.5-4 0-5.5 1.5S9 13 9.5 15c-1.5.5-2.5 1.5-3.5 3z"/><path d="M4 20c.7-.7 1.3-1.3 2-2"/>',
  weigh:'<path d="M7 8h10l2.5 11.5h-15L7 8z"/><path d="M9.5 8a2.5 2.5 0 0 1 5 0"/><path d="M12 12v3.5M10.5 14l1.5 1.5 1.5-1.5"/>',
  length:'<path d="M3.5 16.5h17v3h-17z"/><path d="M6.5 16.5v2M9.5 16.5v2M12.5 16.5v2M15.5 16.5v2M18.5 16.5v2M4 12c3-3 6-4.5 8-4.5s5 1.5 8 4.5"/>',
  water:'<path d="M12 3.5c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 3-6.5 6-10.5z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
  mist:'<path d="M7 10h7v10H7z"/><path d="M9 10V7h3v3M12 5h3"/><path d="M17.5 5.5h.01M19.5 8h.01M17.5 10.5h.01M20 4.5h.01" stroke-width="2"/>',
  clean:'<path d="M12 3.5 19 6v6c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5V6l7-2.5z"/><path d="m9 12 2 2 4-4"/>',
  down:'<path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14"/>',
  up:'<path d="M12 20V8M6.5 13.5 12 8l5.5 5.5M5 4h14"/>',
  archive:'<rect x="3.5" y="4.5" width="17" height="4.5" rx="1"/><path d="M5.5 9v10.5h13V9M10 13h4"/>',
  share:'<path d="M12 3.5v11M8 7l4-3.5L16 7"/><path d="M6 11H4.5v9.5h15V11H18"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2.5h-15L6 16z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  temp:'<path d="M10 4a2 2 0 0 1 4 0v9.5a4.5 4.5 0 1 1-4 0V4z"/><path d="M12 9v7"/>',
  drop:'<path d="M12 4c2.7 3.5 5 6.3 5 9a5 5 0 0 1-10 0c0-2.7 2.3-5.5 5-9z"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01" stroke-width="2"/>',
  reptile:'<path d="M4.5 13.5c2.5-4 6.5-6 10-6 2.8 0 5 1.6 5.5 3.6l2.5-1.3-1.3 3 1.3 3-2.6-1.2c-1.7 2-4.4 3-7.4 3-3.7 0-6.7-1.4-8-4.1z"/><circle cx="16.6" cy="10.6" r=".7" fill="currentColor" stroke="none"/><path d="M8 16.5l-1.6 3M13 17.5l-.8 3"/>'
};
function icon(name, size=20, cls=""){
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]||""}</svg>`;
}
const LOGO_IMG = '<img class="brand-mark brand-mark-dark" src="assets/img/eye-mark.png" width="32" height="32" alt="" aria-hidden="true"><img class="brand-mark brand-mark-light" src="assets/img/eye-mark-light.png" width="32" height="32" alt="" aria-hidden="true">';

/* ===== avatars ===== */
function avatarHTML(p,size){
  const sp=SP[p.species]||SPECIES[0];
  return `<span class="avatar av${size} sh${sp.sheet}" role="img" data-av-fb aria-label="${esc(p.name)}（${spName(p.species)}）" style="background-position:${sp.avatar}"></span>`;
}
function speciesAvatarHTML(key,size,label){
  const sp=SP[key]||SPECIES[0];
  return `<span class="avatar av${size} sh${sp.sheet}" role="img" data-av-fb aria-label="${esc(label||spName(key))}" style="background-position:${sp.avatar}"></span>`;
}
const AVATAR_SHEETS=["assets/img/avatar-sheet.png","assets/img/avatar-sheet2.png","assets/img/avatar-sheet3.png"];
const sheetFailed=[false,false,false];
function markAvatars(sheetIdx){
  document.querySelectorAll(".avatar.sh"+sheetIdx+"[data-av-fb]").forEach(el=>{
    el.classList.remove("sh"+sheetIdx); el.classList.add("fb");
    el.style.backgroundPosition="";
    el.innerHTML=icon("reptile",24);
  });
}
function watchAvatarSheets(){
  AVATAR_SHEETS.forEach((url,i)=>{
    const img=new Image();
    img.onerror=()=>{ sheetFailed[i]=true; markAvatars(i+1); };
    img.src=url;
  });
}
function repairAvatars(){ sheetFailed.forEach((f,i)=>{ if(f) markAvatars(i+1); }); }

/* ===== toast / banner ===== */
function toast(msg,kind="ok"){
  const wrap=$("#toasts"); if(!wrap) return;
  while(wrap.children.length>=3) wrap.removeChild(wrap.firstChild);
  const color=kind==="ok"?"var(--ok)":kind==="warn"?"var(--accent)":"var(--over)";
  const el=document.createElement("div");
  el.className="toast";
  el.innerHTML=`<span class="t-dot" style="background:${color}" aria-hidden="true"></span><span class="t-msg">${esc(msg)}</span><button class="t-close" aria-label="${esc(t("toast.close"))}">${icon("close",16)}</button>`;
  el.querySelector(".t-close").addEventListener("click",()=>el.remove());
  wrap.appendChild(el);
  setTimeout(()=>{ if(el.parentNode) el.remove(); },3000);
}
function showBanner(msg){ const b=$("#banner"); if(b){ b.textContent=msg; b.classList.add("on"); } }
/* flash toast across page jumps */
function flashToast(msg,kind="ok"){
  try{ sessionStorage.setItem("mrc.flash",JSON.stringify({msg,kind})); }catch(e){ toast(msg,kind); }
}

/* ===== modal ===== */
let modalCleanup=null, modalReturnFocus=null;
function openModal(html, opts={}){
  const root=$("#modal-root");
  modalReturnFocus=document.activeElement;
  root.innerHTML=`<div class="modal-mask" data-mclose></div><div class="modal" role="document">${html}<button class="btn-icon m-close" data-mclose aria-label="${esc(t("modal.close"))}">${icon("close",20)}</button></div>`;
  root.classList.add("on");
  const modal=root.querySelector(".modal");
  root.querySelectorAll("[data-mclose]").forEach(el=>el.addEventListener("click",closeModal));
  const focusables=()=>Array.from(modal.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(el=>!el.disabled&&el.offsetParent!==null);
  function trap(e){
    if(e.key!=="Tab") return;
    const f=focusables(); if(!f.length) return;
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
  }
  modal.addEventListener("keydown",trap);
  modalCleanup=()=>modal.removeEventListener("keydown",trap);
  const firstInput=modal.querySelector("input:not([type=hidden]),select,textarea");
  (firstInput||focusables()[0]||modal).focus();
  if(opts.onOpen) opts.onOpen(modal);
  return modal;
}
function closeModal(){
  const root=$("#modal-root");
  if(!root||!root.classList.contains("on")) return;
  root.classList.remove("on"); root.innerHTML="";
  if(modalCleanup){modalCleanup();modalCleanup=null;}
  if(modalReturnFocus&&modalReturnFocus.isConnected) modalReturnFocus.focus();
  modalReturnFocus=null;
}
function confirmModal({title,body,confirmText=null,danger=true,onConfirm,inputWord=null}){
  if(confirmText==null) confirmText=t("common.confirm");
  const needInput=inputWord!=null;
  const m=openModal(`<h3>${esc(title)}</h3><p class="sub" style="margin-bottom:16px">${body}</p>
    ${needInput?`<div class="field"><label>${esc(t("confirm.word",{w:inputWord}))}</label><input class="inp" id="cf-word" autocomplete="off"></div>`:""}
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button>
    <button class="btn ${danger?"":"btn-outline"}" id="cf-ok" style="${danger?"background:var(--danger);color:#FFFDF7":""}" ${needInput?"disabled":""}>${esc(confirmText)}</button></div>`);
  const ok=m.querySelector("#cf-ok");
  if(needInput){
    const inp=m.querySelector("#cf-word");
    inp.addEventListener("input",()=>{ ok.disabled=inp.value.trim()!==inputWord; });
    inp.focus();
  }
  ok.addEventListener("click",()=>{ closeModal(); onConfirm(); });
}
function manualCopyModal(text){
  const m=openModal(`<h3>${esc(t("copy.title"))}</h3><p class="sub" style="margin-bottom:12px">${esc(t("copy.body"))}</p>
    <textarea class="inp manual-copy" readonly>${esc(text)}</textarea>
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.close"))}</button></div>`);
  const ta=m.querySelector("textarea"); ta.focus(); ta.select();
}
function downloadFile(name,content,mime){
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url; a.download=name; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); },100);
}

/* ===== page rerender hook (每页覆写；缺省刷新本页) ===== */
window.pageRerender = null;
function rerender(){
  if(typeof window.pageRerender==="function") window.pageRerender();
  else location.reload();
}

/* ===== species picker (accessible custom listbox) ===== */
function speciesPickerHTML(selected){
  const sp=SP[selected]||SPECIES[0];
  return `<div class="sp-field" id="sp-picker" data-value="${sp.key}">
    <button type="button" class="inp sp-select" id="pf-species" aria-haspopup="listbox" aria-expanded="false" aria-controls="sp-listbox" aria-labelledby="pf-species-lb pf-species">
      ${speciesAvatarHTML(sp.key,24,"")}
      <span class="sp-sel-zh">${spName(sp.key)}</span><span class="sp-sel-en">${spName2(sp.key)}</span>
      <svg class="sp-caret" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
    </button>
    <div class="sp-pop" id="sp-listbox" role="listbox" aria-label="${esc(t("picker.aria"))}" hidden></div>
  </div>`;
}
function bindSpeciesPicker(m,onChange){
  const wrap=m.querySelector("#sp-picker"); if(!wrap) return;
  const btn=wrap.querySelector("#pf-species"), pop=wrap.querySelector("#sp-listbox");
  const keys=SPECIES.map(s=>s.key);
  let open=false, active=Math.max(0,keys.indexOf(wrap.dataset.value));
  pop.innerHTML=`<div role="presentation">${SPECIES_GROUPS.map(g=>`<div class="sp-pop-group" role="group" aria-label="${groupName(g.key)}"><div class="lbl sp-pop-head" role="presentation">${groupName(g.key)}</div>${SPECIES.filter(s=>s.group===g.key).map(s=>`<div class="sp-opt" role="option" id="sp-opt-${s.key}" data-key="${s.key}" aria-selected="${s.key===wrap.dataset.value}">${speciesAvatarHTML(s.key,32,"")}<span class="sp-opt-txt"><span class="sp-opt-zh">${spName(s.key)}</span><span class="sp-opt-en">${spName2(s.key)}</span></span></div>`).join("")}</div>`).join("")}</div>`;
  const opts=Array.from(pop.querySelectorAll(".sp-opt"));
  function paint(){
    opts.forEach((o,i)=>{ o.classList.toggle("hl",open&&i===active); o.setAttribute("aria-selected",o.dataset.key===wrap.dataset.value); });
    if(open){ btn.setAttribute("aria-activedescendant",opts[active].id); opts[active].scrollIntoView({block:"nearest"}); }
    else btn.removeAttribute("aria-activedescendant");
  }
  function show(){
    open=true; pop.hidden=false; btn.setAttribute("aria-expanded","true");
    active=Math.max(0,keys.indexOf(wrap.dataset.value));
    paint();
  }
  function hide(refocus){
    if(!open) return;
    open=false; pop.hidden=true; btn.setAttribute("aria-expanded","false");
    paint();
    if(refocus!==false) btn.focus();
  }
  function select(i){
    const s=SPECIES[i];
    wrap.dataset.value=s.key;
    btn.innerHTML=`${speciesAvatarHTML(s.key,24,"")}<span class="sp-sel-zh">${spName(s.key)}</span><span class="sp-sel-en">${spName2(s.key)}</span><svg class="sp-caret" width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    repairAvatars();
    hide(true);
    if(onChange) onChange(s.key);
  }
  btn.addEventListener("click",()=>{ open?hide(true):show(); });
  btn.addEventListener("keydown",e=>{
    if(!open){
      if(e.key==="ArrowDown"||e.key==="ArrowUp"||e.key==="Enter"||e.key===" "){ e.preventDefault(); e.stopPropagation(); show(); }
      return;
    }
    if(e.key==="ArrowDown"){ e.preventDefault(); active=Math.min(opts.length-1,active+1); paint(); }
    else if(e.key==="ArrowUp"){ e.preventDefault(); active=Math.max(0,active-1); paint(); }
    else if(e.key==="Home"){ e.preventDefault(); active=0; paint(); }
    else if(e.key==="End"){ e.preventDefault(); active=opts.length-1; paint(); }
    else if(e.key==="Enter"||e.key===" "){ e.preventDefault(); e.stopPropagation(); select(active); }
    else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); hide(true); }
    else if(e.key==="Tab"){ hide(false); }
  });
  opts.forEach((o,i)=>{
    o.addEventListener("click",e=>{ e.stopPropagation(); select(i); });
    o.addEventListener("pointermove",()=>{ if(active!==i){ active=i; paint(); } });
  });
  const outside=e=>{ if(open&&!wrap.contains(e.target)) hide(false); };
  document.addEventListener("pointerdown",outside);
  const prevCleanup=modalCleanup;
  modalCleanup=()=>{ document.removeEventListener("pointerdown",outside); if(prevCleanup) prevCleanup(); };
  paint();
}

/* ===== pet form (add / edit) ===== */
function addPetFlow(opts){
  if(!state.pro&&activePets().length>=FREE_LIMIT){ proGateModal(opts); return; }
  petFormModal(null,opts);
}
function proGateModal(opts){
  const m=openModal(`<h3>${esc(t("form.proTitle",{limit:FREE_LIMIT}))}</h3>
    <p class="sub">${esc(t("form.proBody",{limit:FREE_LIMIT,n:activePets().length}))}</p>
    <div class="pro-block"><ul><li>${esc(t("buy.1"))}</li><li>${esc(t("buy.2"))}</li><li>${esc(t("buy.3"))}</li><li>${esc(t("buy.4"))}</li><li>${esc(t("buy.5"))}</li></ul></div>
    <p class="pro-note">${esc(t("buy.free"))}</p>
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button class="btn btn-primary" id="pg-unlock">${esc(t("form.proUnlock"))}</button></div>
    <p class="pro-note">${esc(t("form.proNote"))}</p>`);
  m.querySelector("#pg-unlock").addEventListener("click",()=>{ closeModal(); if(typeof openProPurchaseModal==="function") openProPurchaseModal(); });
}
/* 分享主题的 Pro 门禁：与 proGateModal 同款（五条 Pro 权益 + 购买按钮），只换标题与说明 */
function themeGateModal(){
  const m=openModal(`<h3>${esc(t("theme.proTitle"))}</h3>
    <p class="sub">${esc(t("theme.proBody"))}</p>
    <div class="pro-block"><ul><li>${esc(t("buy.1"))}</li><li>${esc(t("buy.2"))}</li><li>${esc(t("buy.3"))}</li><li>${esc(t("buy.4"))}</li><li>${esc(t("buy.5"))}</li></ul></div>
    <p class="pro-note">${esc(t("buy.free"))}</p>
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button class="btn btn-primary" id="tg-unlock">${esc(t("form.proUnlock"))}</button></div>
    <p class="pro-note">${esc(t("form.proNote"))}</p>`);
  m.querySelector("#tg-unlock").addEventListener("click",()=>{ closeModal(); if(typeof openProPurchaseModal==="function") openProPurchaseModal(); });
}
function petFormModal(existing, opts={}){
  const isEdit=!!existing;
  const p=existing||{name:"",species:"leopard_gecko",sex:"unknown",ageMonths:"",weight:"",length:"",note:""};
  const wVal=p.weight==null||p.weight===""?"":weightToInput(p.weight);
  const lVal=p.length==null||p.length===""?"":lengthToInput(p.length);
  const m=openModal(`<h3>${esc(t(isEdit?"form.editTitle":"form.addTitle"))}</h3>
  <form id="pet-form" novalidate>
    <div class="field"><label for="pf-name">${esc(t("form.name"))}</label><input class="inp" id="pf-name" maxlength="12" value="${esc(p.name)}"><span class="ferr">${esc(t("form.nameErr"))}</span></div>
    <div class="field"><label id="pf-species-lb">${esc(t("form.species"))}</label>${speciesPickerHTML(p.species)}</div>
    <div class="field"><label>${esc(t("form.sex"))}</label><div class="sex-chips" role="radiogroup" aria-label="${esc(t("form.sex"))}">
      ${[["male","♂"],["female","♀"],["unknown",t("form.unknown")]].map(([v,l])=>`<button type="button" class="chip ${p.sex===v?"on":""}" data-sex="${v}" role="radio" aria-checked="${p.sex===v}">${esc(l)}</button>`).join("")}</div></div>
    <div class="field"><label for="pf-age">${esc(t("form.age"))}</label><input class="inp" type="number" id="pf-age" min="0" step="1" inputmode="numeric" value="${p.ageMonths}"><span class="ferr">${esc(t("form.ageErr"))}</span></div>
    <div class="field" data-f-weight><label for="pf-weight">${esc(t("form.weight"))}（<span data-w-unit>${uWeight()}</span>）<span class="weak" data-w-hint></span></label><input class="inp" type="number" id="pf-weight" min="0" step="${isEn()?"0.01":"0.1"}" inputmode="decimal" value="${wVal}"><span class="ferr">${esc(t("form.weightErr"))}</span></div>
    <div class="field" data-f-length><label for="pf-length"><span data-l-name>${esc(t("form.length",{m:t("measure.length")}))}</span>（<span data-l-unit>${uLength()}</span>）<span class="weak" data-l-hint></span></label><input class="inp" type="number" id="pf-length" min="0" step="0.1" inputmode="decimal" value="${lVal}"><span class="ferr">${esc(t("form.lengthErr"))}</span></div>
    <div class="field"><label for="pf-note">${esc(t("form.note"))}</label><textarea class="inp" id="pf-note" maxlength="80">${esc(p.note||"")}</textarea></div>
    <div class="m-actions"><button type="button" class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button type="submit" class="btn btn-primary" id="pf-ok">${esc(t(isEdit?"common.save":"form.create"))}</button></div>
  </form>`);
  const form=m.querySelector("#pet-form");
  const nameI=m.querySelector("#pf-name"), spI=m.querySelector("#sp-picker"), ageI=m.querySelector("#pf-age"), wI=m.querySelector("#pf-weight"), lI=m.querySelector("#pf-length");
  let sex=p.sex||"unknown";
  m.querySelectorAll("[data-sex]").forEach(b=>b.addEventListener("click",()=>{
    sex=b.dataset.sex;
    m.querySelectorAll("[data-sex]").forEach(x=>{ x.classList.toggle("on",x===b); x.setAttribute("aria-checked",x===b); });
  }));
  function applySpecies(){
    const key=spI.dataset.value;
    const u=speciesUnits(key);
    const wf=m.querySelector("[data-f-weight]"), lf=m.querySelector("[data-f-length]");
    wf.style.display=u.weight?"":"none";
    lf.style.display=u.length?"":"none";
    m.querySelector("[data-w-hint]").textContent=t(u.primary==="weight"?"form.primary":"form.optional");
    m.querySelector("[data-l-name]").textContent=t("form.length",{m:measureName(u)});
    const hint=measureHint(u);
    const range=u.range?" · "+(hint?hint+(isEn()?" · ":"，"):"")+t("form.range",{a:isEn()?(u.range[0]/IN_CM).toFixed(1):u.range[0],b:isEn()?(u.range[1]/IN_CM).toFixed(1):u.range[1],u:uLength()}):"";
    m.querySelector("[data-l-hint]").textContent=t(u.primary==="length"?"form.primary":"form.optional")+range;
  }
  bindSpeciesPicker(m,()=>{applySpecies();validate(false);});
  applySpecies();
  const ok=m.querySelector("#pf-ok");
  function validate(show){
    let good=true;
    const nBad=!nameI.value.trim(); nameI.closest(".field").classList.toggle("bad",show&&nBad); if(nBad)good=false;
    const aBad=ageI.value===""||!(Number(ageI.value)>=0)||!Number.isInteger(Number(ageI.value)); ageI.closest(".field").classList.toggle("bad",show&&aBad); if(aBad)good=false;
    for(const [inp,vis] of [[wI,speciesUnits(spI.dataset.value).weight],[lI,speciesUnits(spI.dataset.value).length]]){
      const bad=vis&&inp.value!==""&&!(Number(inp.value)>=0);
      inp.closest(".field").classList.toggle("bad",show&&bad); if(bad)good=false;
    }
    ok.disabled=!good; return good;
  }
  form.addEventListener("input",()=>validate(true));
  validate(false);
  form.addEventListener("submit",e=>{
    e.preventDefault(); if(!validate(true)) return;
    /* 英制只在录入层换算；编辑时未改动的字段提交原公制值，避免精度漂移 */
    const wChanged=wI.value!==wVal, lChanged=lI.value!==lVal;
    const wOut=!speciesUnits(spI.dataset.value).weight||wI.value===""?null:(isEdit&&!wChanged&&p.weight!=null?p.weight:parseWeightInput(wI.value));
    const lOut=!speciesUnits(spI.dataset.value).length||lI.value===""?null:(isEdit&&!lChanged&&p.length!=null?p.length:parseLengthInput(lI.value));
    const data={name:nameI.value.trim(),species:spI.dataset.value,sex,ageMonths:Number(ageI.value),
      weight:wOut,length:lOut,
      note:m.querySelector("#pf-note").value.trim()};
    if(isEdit){ Object.assign(existing,data); save(); closeModal(); toast(t("form.saved",{name:existing.name}),"ok"); rerender(); }
    else{
      const np=Object.assign({id:uid("pet"),createdAt:todayStr(),archived:false},data);
      state.pets.push(np);
      if(np.weight!=null) state.events.push({id:uid("ev"),petId:np.id,type:"weigh",date:todayStr(),value:np.weight,note:t("form.initWeight")});
      if(np.length!=null) state.events.push({id:uid("ev"),petId:np.id,type:"length",date:todayStr(),value:np.length,note:t("form.initLength",{m:measureName(speciesUnits(np.species))})});
      save(); closeModal(); flashToast(t("form.created",{name:np.name}),"ok");
      if(typeof opts.onAdded==="function") opts.onAdded(np);
      else location.href="pet.html?id="+encodeURIComponent(np.id);
    }
  });
}

/* ===== event form / record ops ===== */
function eventModal(petId,type,prefillYesterday){
  const p=petById(petId); if(!p) return;
  const u=speciesUnits(p.species);
  if(type==="weigh"&&!u.weight){ toast(t("ev.noWeigh",{m:measureName(u)}),"warn"); type="length"; }
  const needValue=type==="weigh"||type==="length";
  const unit=type==="weigh"?uWeight():uLength();
  const measureLabel=type==="length"?measureName(u):evName(type);
  const hint=type==="length"?measureHint(u):"";
  const rangeHint=type==="length"&&u.range?`${hint?hint+" · ":""}${t("ev.rangeTail",{a:isEn()?(u.range[0]/IN_CM).toFixed(1):u.range[0],b:isEn()?(u.range[1]/IN_CM).toFixed(1):u.range[1],u:unit})}`:"";
  const defDate=prefillYesterday?offsetDate(1):todayStr();
  const m=openModal(`<h3>${esc(t("ev.title",{m:measureLabel,name:p.name}))}</h3>
    <form id="ev-form" novalidate>
      <div class="field"><label for="ef-date">${esc(t("ev.date"))}</label><input class="inp" type="date" id="ef-date" value="${defDate}" max="${todayStr()}"><span class="ferr">${esc(t("ev.dateErr"))}</span></div>
      ${needValue?`<div class="field"><label for="ef-val">${esc(type==="length"?measureLabel:t("ev.value"))}（${unit}）${rangeHint?`<span class="weak" style="font-weight:400"> · ${esc(rangeHint)}</span>`:""}</label><input class="inp" type="number" id="ef-val" step="${isEn()&&type==="weigh"?"0.01":"0.1"}" min="0" inputmode="decimal" placeholder="${type==="weigh"?(isEn()?"e.g. 2.20":"例如 62.4"):u.range?(isEn()?"e.g. "+(u.range[0]/IN_CM).toFixed(1):"例如 "+u.range[0]):(isEn()?"e.g. 5.6":"例如 14.2")}"><span class="ferr">${esc(t("ev.valErr"))}</span></div>`:""}
      <div class="field"><label for="ef-note">${esc(t("ev.note"))}</label><textarea class="inp" id="ef-note" maxlength="60"></textarea></div>
      ${type==="feeding"?`<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="ef-refused" style="width:18px;height:18px"> ${esc(t("ev.refused"))}</label></div>`:""}
      <div class="m-actions"><button type="button" class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button type="submit" class="btn btn-primary" id="ef-ok">${esc(t("ev.ok"))}</button></div>
    </form>`);
  const form=m.querySelector("#ev-form"), dateI=m.querySelector("#ef-date"), valI=m.querySelector("#ef-val"), ok=m.querySelector("#ef-ok");
  function validate(show){
    let good=true;
    const dBad=!dateI.value||dateI.value>todayStr();
    dateI.closest(".field").classList.toggle("bad",show&&dBad); if(dBad)good=false;
    if(valI){ const vBad=valI.value===""||!(Number(valI.value)>0); valI.closest(".field").classList.toggle("bad",show&&vBad); if(vBad)good=false; }
    ok.disabled=!good;
    return good;
  }
  form.addEventListener("input",()=>validate(true));
  validate(false);
  form.addEventListener("submit",e=>{
    e.preventDefault(); if(!validate(true)) return;
    const storedVal=needValue?(type==="weigh"?parseWeightInput(valI.value):parseLengthInput(valI.value)):null;
    const rfBox=m.querySelector("#ef-refused");
    const refused=type==="feeding"&&rfBox?rfBox.checked:false;
    state.events.push({id:uid("ev"),petId,type,date:dateI.value,value:storedVal,note:m.querySelector("#ef-note").value.trim(),...(refused?{refused:true}:{})});
    save(); closeModal(); toast(t("ev.logged",{date:fmtDateShort(dateI.value),m:isEn()?evShort(type):measureLabel}),"ok"); rerender();
  });
}
function eventTypeMenu(petId){
  const p=petById(petId);
  const u=p?speciesUnits(p.species):{weight:true,length:true};
  const types=Object.keys(EVENT_TYPES).filter(t=>t!=="weigh"||u.weight);
  const m=openModal(`<h3>${esc(t("ev.menuTitle"))}${p?" · "+esc(p.name):""}</h3><div class="egg-menu">${types.map(ty=>`<button data-t="${ty}">${icon(ty,20)}${esc(ty==="length"?measureName(u):evName(ty))} <span class="lbl" style="margin-left:auto">${esc(isEn()?evShort(ty):EVENT_TYPES[ty].en)}</span></button>`).join("")}</div>`);
  m.querySelectorAll("[data-t]").forEach(b=>b.addEventListener("click",()=>{ closeModal(); eventModal(petId,b.dataset.t); }));
}
/* 记一笔入口：先选宠物（若未指定），再选类型 */
function recordFlow(petId){
  const pets=activePets();
  if(!pets.length){ toast(t("ev.addFirst"),"warn"); addPetFlow(); return; }
  if(petId&&petById(petId)){ eventTypeMenu(petId); return; }
  const m=openModal(`<h3>${esc(t("ev.pickPet"))}</h3><div class="egg-menu">${pets.map(p=>`<button data-p="${p.id}">${avatarHTML(p,32)}${esc(p.name)} <span class="lbl" style="margin-left:auto">${esc(spName(p.species))}</span></button>`).join("")}</div>`);
  m.querySelectorAll("[data-p]").forEach(b=>b.addEventListener("click",()=>{ closeModal(); eventTypeMenu(b.dataset.p); }));
}
function recordDetailModal(evId){
  const e=state.events.find(x=>x.id===evId); if(!e) return;
  const p=petById(e.petId);
  const unit=e.type==="weigh"?uWeight():e.type==="length"?uLength():"";
  const valTxt=e.value==null?"":(e.type==="weigh"?fmtWeight(e.value):e.type==="length"?fmtLength(e.value):fmtNum(e.value));
  openModal(`<h3>${esc(t("ev.detailTitle",{m:evName(e.type)}))}</h3>
    <div class="sub" style="display:flex;flex-direction:column;gap:8px">
      <p><span class="lbl">Date</span><br><span class="num" style="font-size:17px;color:var(--fg)">${dateDisp(e.date)}</span></p>
      <p><span class="lbl">Pet</span><br>${esc(p?p.name:t("common.unknown"))}</p>
      ${e.value!=null?`<p><span class="lbl">Value</span><br><span class="num" style="font-size:17px;color:var(--fg)">${valTxt} ${unit}</span></p>`:""}
      ${e.refused?`<p><span class="lbl">${esc(t("ev.refusedTag"))}</span><br>${esc(t("ev.refused"))}</p>`:""}
      <p><span class="lbl">Note</span><br>${e.note?esc(e.note):esc(t("ev.noNote"))}</p>
    </div>
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.close"))}</button><button class="btn" style="background:var(--danger);color:#FFFDF7" id="rd-del">${esc(t("ev.del"))}</button></div>`,
  {onOpen:m=>{ m.querySelector("#rd-del").addEventListener("click",()=>{ closeModal(); deleteEventConfirm(evId); }); }});
}
function deleteEventConfirm(evId){
  confirmModal({title:t("ev.delTitle"),body:esc(t("ev.delBody")),confirmText:t("common.delete"),onConfirm:()=>{
    state.events=state.events.filter(e=>e.id!==evId); save(); toast(t("ev.deleted"),"warn"); rerender();
  }});
}
function archivePetConfirm(petId,after){
  const pet=petById(petId); if(!pet) return;
  confirmModal({title:t("archive.title",{name:pet.name}),body:esc(t("archive.body")),confirmText:t("common.archive"),danger:false,onConfirm:()=>{
    pet.archived=true; save(); toast(t("archive.done",{name:pet.name}),"ok");
    if(after) after(); else rerender();
  }});
}

/* ===== horizontal strips (drag / wheel / arrow keys) ===== */
function bindHStrip(strip){
  if(!strip) return;
  strip.setAttribute("tabindex","0");
  strip.addEventListener("wheel",e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){ e.preventDefault(); strip.scrollLeft+=e.deltaY; }
  },{passive:false});
  strip.addEventListener("keydown",e=>{
    if(e.key==="ArrowRight"){ e.preventDefault(); strip.scrollBy({left:180,behavior:reduceMotion?"auto":"smooth"}); }
    else if(e.key==="ArrowLeft"){ e.preventDefault(); strip.scrollBy({left:-180,behavior:reduceMotion?"auto":"smooth"}); }
  });
  let down=false,startX=0,startL=0,moved=0;
  strip.addEventListener("pointerdown",e=>{ down=true; moved=0; startX=e.clientX; startL=strip.scrollLeft; strip.classList.add("dragging"); strip.setPointerCapture(e.pointerId); });
  strip.addEventListener("pointermove",e=>{ if(down){ moved=Math.abs(e.clientX-startX); strip.scrollLeft=startL-(e.clientX-startX); } });
  const up=()=>{ down=false; strip.classList.remove("dragging"); };
  strip.addEventListener("pointerup",up); strip.addEventListener("pointercancel",up);
  strip.addEventListener("click",e=>{ if(moved>8){ e.preventDefault(); e.stopPropagation(); } },true);
}

/* ===== ring svg ===== */
function ringSVG(c){
  const r=20, circ=2*Math.PI*r;
  let frac=0;
  if(c.daysLeft!=null) frac=Math.max(0,Math.min(1,1-c.daysLeft/c.interval));
  const dash=(circ*frac).toFixed(1);
  return `<svg class="ring" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="${r}" fill="none" stroke="rgba(26,33,28,0.10)" stroke-width="3"/>
    <circle cx="24" cy="24" r="${r}" fill="none" stroke="${c.color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${dash} ${circ.toFixed(1)}" transform="rotate(-90 24 24)"/>
    <text x="24" y="28" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="13" fill="${c.color}">${c.daysLeft==null?"—":Math.max(0,c.daysLeft)}</text></svg>`;
}

/* ===== shared chrome：顶部导航 + 页脚 ===== */
const NAV_MAIN=[
  {href:"pets.html", key:"nav.pets", en:"PETS"},
  {href:"rainforest.html", key:"nav.rainforest", en:"RAINFOREST"},
  {href:"timeline.html", key:"nav.timeline", en:"TIMELINE"},
  {href:"breeding.html", key:"nav.breeding", en:"BREEDING"},
  {href:"settings.html", key:"nav.settings", en:"SETTINGS"}
];
const NAV_WORKBENCH={href:"app.html", key:"nav.workbench", en:"WORKBENCH"};
const NAV_AUX=[
  {href:"species.html", key:"nav.species", en:"SPECIES"},
  {href:"about.html", key:"nav.about", en:"ABOUT"}
];
function currentPage(){
  const f=(location.pathname.split("/").pop()||"index.html");
  return f===""?"index.html":f;
}
function navActive(href){
  const cur=currentPage();
  if(cur===href) return true;
  if(cur==="pet.html"&&href==="pets.html") return true;
  return false;
}
function brandHTML(){
  return `<a class="brand" href="index.html" aria-label="${esc(t("brand.aria"))}">${LOGO_IMG}<span class="brand-txt"><b>${esc(t("brand.name"))}</b><span>${esc(t("brand.sub"))}</span></span></a>`;
}
function renderNav(){
  const nav=$("#topnav"); if(!nav) return;
  const navItem=it=>`<a class="tn-link ${navActive(it.href)?"on":""}" href="${it.href}" ${navActive(it.href)?'aria-current="page"':""}><span class="tn-zh">${esc(t(it.key))}</span><span class="tn-en" aria-hidden="true">${isEn()?"":it.en}</span></a>`;
  nav.innerHTML=`<div class="tn-inner">
    ${brandHTML()}
    <nav class="tn-links" aria-label="${esc(t("nav.mainAria"))}">${NAV_MAIN.concat([NAV_WORKBENCH]).map(navItem).join("")}</nav>
    ${langSegHTML()}
    <div class="tn-aux">${NAV_AUX.map(it=>`<a class="tn-text ${navActive(it.href)?"on":""}" href="${it.href}" ${navActive(it.href)?'aria-current="page"':""}><span>${esc(t(it.key))}</span><span class="tn-en" aria-hidden="true">${isEn()?"":it.en}</span></a>`).join("")}
      <a class="btn btn-primary tn-cta" href="pets.html#add">${esc(t("nav.add"))}</a></div>
    <button id="nav-burger" aria-expanded="false" aria-controls="nav-drawer" aria-label="${esc(t("nav.drawerOpen"))}">${icon("menu",24)}</button>
  </div>`;
  bindLangSegs();
  const burger=nav.querySelector("#nav-burger");
  burger.addEventListener("click",openDrawerNav);
  /* 滚动：向下隐藏、向上重现；>240px 半透明毛玻璃 */
  let lastY=window.scrollY;
  window.addEventListener("scroll",()=>{
    const y=window.scrollY;
    nav.classList.toggle("scrolled",y>240);
    if(!document.body.classList.contains("drawer-open")){
      if(y>lastY&&y>120) nav.classList.add("nav-hidden");
      else nav.classList.remove("nav-hidden");
    }
    lastY=y;
  },{passive:true});
  nav.classList.toggle("scrolled",window.scrollY>240);
}
function renderDrawerNav(){
  const d=$("#nav-drawer"); if(!d) return;
  d.setAttribute("aria-label",t("nav.drawerAria"));
  const all=NAV_MAIN.concat([NAV_WORKBENCH],NAV_AUX);
  d.innerHTML=`<div class="nd-head">${brandHTML()}<button class="nd-close" aria-label="${esc(t("nav.drawerClose"))}">${icon("close",24)}</button></div>
    <nav class="nd-links" aria-label="${esc(t("nav.siteNavAria"))}">${all.map(it=>`<a class="nd-link ${navActive(it.href)?"on":""}" href="${it.href}" ${navActive(it.href)?'aria-current="page"':""}><span class="nd-zh">${esc(t(it.key))}${it.href==="app.html"?`<span class="nd-tag">${esc(t("nav.desktopTag"))}</span>`:""}</span><span class="nd-en" aria-hidden="true">${isEn()?"":it.en}</span></a>`).join("")}</nav>
    <div class="nd-lang">${langSegHTML()}</div>
    <div class="nd-foot"><a class="btn btn-primary" href="pets.html#add">${esc(t("nav.add"))}</a></div>`;
  d.querySelector(".nd-close").addEventListener("click",closeDrawerNav);
  bindLangSegs();
}
let drawerReturnFocus=null;
function openDrawerNav(){
  const d=$("#nav-drawer"), b=$("#nav-burger");
  drawerReturnFocus=document.activeElement;
  d.classList.add("open"); document.body.classList.add("drawer-open");
  document.body.style.overflow="hidden";
  b.setAttribute("aria-expanded","true");
  d.querySelector(".nd-close").focus();
  d.addEventListener("keydown",drawerTrap);
}
function closeDrawerNav(){
  const d=$("#nav-drawer"), b=$("#nav-burger");
  if(!d.classList.contains("open")) return;
  d.classList.remove("open"); document.body.classList.remove("drawer-open");
  document.body.style.overflow="";
  b.setAttribute("aria-expanded","false");
  d.removeEventListener("keydown",drawerTrap);
  if(drawerReturnFocus&&drawerReturnFocus.isConnected) drawerReturnFocus.focus();
}
function drawerTrap(e){
  if(e.key!=="Tab") return;
  const d=$("#nav-drawer");
  const f=Array.from(d.querySelectorAll("a,button")).filter(el=>el.offsetParent!==null);
  if(!f.length) return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
}
function renderFooter(){
  const f=$("#site-footer"); if(!f) return;
  f.innerHTML=`<div class="wrap">
    <div class="sf-grid">
      <div class="sf-brand">${brandHTML()}<p>${esc(t("footer.tagline"))}</p></div>
      <nav class="sf-col" aria-label="${esc(t("footer.product"))}"><span class="lbl">${esc(t("footer.product"))}</span><ul>
        ${NAV_MAIN.map(it=>`<li><a href="${it.href}">${esc(t(it.key))}</a></li>`).join("")}</ul></nav>
      <nav class="sf-col" aria-label="${esc(t("footer.info"))}"><span class="lbl">${esc(t("footer.info"))}</span><ul>
        <li><a href="species.html">${esc(t("footer.species"))}</a></li><li><a href="about.html">${esc(t("footer.aboutFaq"))}</a></li><li><a href="about.html#pricing">${esc(t("footer.pricing"))}</a></li><li><a href="about.html#privacy">${esc(t("footer.privacy"))}</a></li></ul></nav>
      <div class="sf-col"><span class="lbl">${esc(t("footer.download"))}</span><ul>
        <li><a href="https://apps.apple.com/app/id6839986503" aria-label="${esc(t("footer.appstoreAria"))}">App Store</a></li></ul>
        <p class="sf-note">${esc(t("footer.note"))}</p></div>
    </div>
    <div class="sf-bottom"><span>${esc(t("footer.copy"))}</span><span>No account · No ads · Stays local</span></div>
  </div>`;
}

/* ===== keyboard ===== */
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    if($("#modal-root")&&$("#modal-root").classList.contains("on")){ closeModal(); return; }
    if($("#nav-drawer")&&$("#nav-drawer").classList.contains("open")){ closeDrawerNav(); return; }
    const s=$("#pet-search");
    if(s&&document.activeElement===s){ s.value=""; s.dispatchEvent(new Event("input")); s.blur(); return; }
  }
  if((e.metaKey||e.ctrlKey)&&(e.key==="k"||e.key==="K")){
    e.preventDefault();
    const s=$("#pet-search");
    if(s){ s.focus(); s.select(); }
    else location.href="pets.html#search";
  }
});

/* ============================================================
   三栏页边栏 renderRails(pageConfig) —— 官网 9 页共用
   左栏 rail-nav：页内目录（IntersectionObserver 实时高亮）
   右栏 rail-status：本机状态镜像，全部由 store.js 实算
   pageConfig = { items: [{sel|el|href, label}, …] | function(){…},
                  emptyText: "…" }
   <1680 两栏由 CSS 隐藏；内容区单栏居中，功能无缺失
   ============================================================ */
let railCfg=null, railNavEl=null, railStatusEl=null, railIO=null, railCurrent=null, railTick=false;
const railVisited=new Set();
function railResolveItems(){
  const raw=typeof railCfg.items==="function"?railCfg.items():railCfg.items;
  const out=[];
  (raw||[]).forEach((it,i)=>{
    const label=it.key?t(it.key):it.label;
    if(it.href){ out.push({href:it.href,label}); return; }
    const el=(typeof it.el==="function"?it.el():it.el)||(it.sel?document.querySelector(it.sel):null);
    if(!el||(it.hideEmpty&&!el.children.length)) return; /* 目标不存在/空区（如 pets 无归档）时不渲染该项 */
    if(!el.id) el.id="rail-sec-"+i;
    el.style.scrollMarginTop="92px";
    out.push({id:el.id,label});
  });
  return out;
}
function railSetCurrent(id){ railCurrent=id; railVisited.add(id); railPaint(); }
function railPaint(){
  if(!railNavEl) return;
  railNavEl.querySelectorAll("a[data-rail-target]").forEach(a=>{
    const id=a.dataset.railTarget; if(!id) return;
    const on=id===railCurrent;
    a.classList.toggle("on",on);
    a.classList.toggle("visited",!on&&railVisited.has(id));
    if(on) a.setAttribute("aria-current","true"); else a.removeAttribute("aria-current");
  });
}
function renderRailNav(){
  const items=railResolveItems();
  railNavEl.setAttribute("aria-label",t("rail.navAria"));
  railNavEl.innerHTML=`<p class="rail-label">${esc(t("rail.onThisPage"))}</p><hr>`+
    (items.length?`<ol>${items.map(it=>`<li><a class="rail-nav-link" data-rail-target="${it.id||""}" href="${it.href||("#"+it.id)}">${esc(it.label)}</a></li>`).join("")}</ol>`
    :`<p class="rail-nav-empty">${esc(railCfg.emptyText||"")}</p>`);
  railNavEl.querySelectorAll("a[data-rail-target]").forEach(a=>{
    const id=a.dataset.railTarget; if(!id) return;
    a.addEventListener("click",e=>{
      const t=document.getElementById(id); if(!t) return;
      e.preventDefault();
      t.scrollIntoView({behavior:reduceMotion?"auto":"smooth",block:"start"});
      history.replaceState(null,"","#"+id);
      railSetCurrent(id);
    });
  });
  if(railIO) railIO.disconnect();
  const visible=new Set();
  if("IntersectionObserver" in window){
    railIO=new IntersectionObserver(es=>{
      es.forEach(en=>{ en.isIntersecting?visible.add(en.target.id):visible.delete(en.target.id); });
      const first=items.find(x=>x.id&&visible.has(x.id));
      if(first) railSetCurrent(first.id); else railPaint();
    },{rootMargin:"-92px 0px -55% 0px",threshold:0});
    items.forEach(x=>{ if(x.id){ const t=document.getElementById(x.id); if(t) railIO.observe(t); } });
  }
  railPaint();
}
/* 右栏：下一只该喂（逾期优先，取最紧急者；全部静默时取第一只并显示中性状态） */
function railNextPet(){
  const pets=activePets();
  if(!pets.length) return null;
  let best=null,bestKey=Infinity;
  for(const p of pets){
    const c=feedStatus(p.id);
    if(c.off||c.daysLeft==null) continue;
    if(c.daysLeft<bestKey){ bestKey=c.daysLeft; best={p,c}; }
  }
  if(!best){ const p=pets[0]; best={p,c:feedStatus(p.id)}; }
  return best;
}
function renderRailStatus(){
  if(!railStatusEl) return;
  const tasks=todayTasks();
  const n=tasks.length;
  const feedToday=tasks.filter(t=>t.type==="feeding").length;
  const overs=overdueItems().length;
  const s=rainforestSummary();
  const next=railNextPet();
  let nextHTML;
  if(!next){ nextHTML=`<p class="rs-none">${esc(t("rail.none"))}</p>`; }
  else{
    const badge=next.c.off?t("reminders.off"):next.c.text;
    nextHTML=`<a class="rs-next" href="pet.html?id=${encodeURIComponent(next.p.id)}" aria-label="${esc(t("rail.nextAria",{name:next.p.name,badge}))}">
      <span class="rs-next-top">${avatarHTML(next.p,40)}
        <span class="rs-next-names"><b>${esc(next.p.name)}</b><span class="rs-en">${esc(spName(next.p.species))}</span></span>
        ${ringSVG(next.c)}</span>
      <span class="rs-next-status" style="color:${statusInk(next.c)}">${esc(badge)}</span></a>`;
  }
  const quota=state.pro
    ?`<p class="rs-quota"><span class="dot ok" aria-hidden="true"></span>${esc(t("rail.quotaPro"))}</p>`
    :`<p class="rs-quota ${s.n>=FREE_LIMIT?"full":""}">${esc(t("rail.quotaFree"))} <span class="num">${s.n}</span> / ${FREE_LIMIT}</p>`;
  railStatusEl.setAttribute("aria-label",t("rail.statusAria"));
  railStatusEl.innerHTML=`<p class="rail-label">${esc(t("rail.onThisDevice"))}</p><hr>
    <div class="rs-block">${isEn()?`<p class="rail-label">${esc(t("rail.dueToday"))}</p>`:""}<a class="rs-today" href="pets.html#today" aria-label="${esc(t("rail.dueAria",{n}))}">
      <span class="rs-today-n ${n>0?"hot":""}">${n}${t("unit.item")?`<small>${esc(t("unit.item"))}</small>`:""}</span>
      <span class="rs-today-sub">${esc(t("rail.dueSub",{f:feedToday,o:overs}))}</span></a></div>
    <div class="rs-block"><p class="rail-label">${esc(t("rail.nextFeed"))}</p>${nextHTML}</div>
    <div class="rs-block">
      <div class="rs-row"><span>${esc(t("rail.companions"))}</span><span><span class="num">${s.n}</span>${t("unit.pet")?" "+esc(t("unit.pet")):""}</span></div>
      <div class="rs-row"><span>${esc(t("rail.month"))}</span><span><span class="num">${s.month}</span>${t("unit.entry")?" "+esc(t("unit.entry")):""}</span></div>
      <div class="rs-row"><span>${esc(t("rail.sheds"))}</span><span><span class="num">${s.sheds}</span>${t("unit.shed")?" "+esc(t("unit.shed")):""}</span></div>
      ${quota}</div>
    <div class="rs-block"><a class="btn btn-outline rs-wb-btn" href="app.html">${esc(t("rail.wb"))}</a>
      <p class="rs-wb-note">${esc(t("rail.wbNote"))}</p></div>
    <div class="rs-block rs-data"><span>${esc(t("rail.storage",{kb:stateSizeKB()}))}</span><a href="settings.html">${esc(t("rail.settings"))}</a></div>`;
  repairAvatars();
}
function refreshRails(){ if(!railCfg) return; renderRailNav(); renderRailStatus(); railFitShell(); }
/* 内容列比页边栏短时，sticky 会被网格区底边钳回页头带里；
   给 shell 一个最小高度，保证栏在页头带之下始终有容身之处 */
function railFitShell(){
  const shell=document.querySelector(".shell"); if(!shell) return;
  if(!window.matchMedia("(min-width:1680px)").matches||document.body.classList.contains("page-rainforest")){ shell.style.minHeight=""; return; }
  const head=document.querySelector(".content-col .band, .content-col .hero");
  const headH=head?head.offsetHeight:0;
  const cap=window.innerHeight-124;
  const railH=Math.max(Math.min(railNavEl.scrollHeight,cap),Math.min(railStatusEl.scrollHeight,cap));
  shell.style.minHeight=(headH+16+railH+32)+"px";
}
function railQueueRefresh(){
  if(!railCfg||railTick) return;
  railTick=true;
  requestAnimationFrame(()=>{ railTick=false; refreshRails(); railHeaderGate(); });
}
/* 深色页头带区域内不显示页边栏：栏顶动态让到页头带下缘之下 */
function railHeaderGate(){
  const head=document.querySelector(".content-col .band, .content-col .hero");
  const bottom=head?head.getBoundingClientRect().bottom:0;
  const top=Math.max(92,Math.ceil(bottom)+16);
  document.documentElement.style.setProperty("--rail-top",top+"px");
  document.body.classList.toggle("rail-past-header",bottom<=100);
}
function railOnScroll(){
  if(railOnScroll._t) return;
  railOnScroll._t=requestAnimationFrame(()=>{ railOnScroll._t=null; railHeaderGate(); });
}
/* 外边距边注 + 栏间纸纹（纯装饰，aria-hidden） */
function railDecor(){
  const mk=(cls,html)=>{ const d=document.createElement("div"); d.className=cls; d.setAttribute("aria-hidden","true"); if(html)d.innerHTML=html; document.body.appendChild(d); };
  mk("rail-fiber fl"); mk("rail-fiber fr");
  const gecko=`<svg class="rd-sketch gecko" viewBox="0 0 24 24" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M4.5 13.5c2.5-4 6.5-6 10-6 2.8 0 5 1.6 5.5 3.6l2.5-1.3-1.3 3 1.3 3-2.6-1.2c-1.7 2-4.4 3-7.4 3-3.7 0-6.7-1.4-8-4.1z"/><circle cx="16.6" cy="10.6" r=".7" vector-effect="non-scaling-stroke"/><path vector-effect="non-scaling-stroke" d="M8 16.5l-1.6 3M13 17.5l-.8 3"/></svg>`;
  const leaf=`<svg class="rd-sketch leaf" viewBox="0 0 24 24" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M12 21c-4-2.5-6-5.5-6-9 0-3 2-6 6-8 4 2 6 5 6 8 0 3.5-2 6.5-6 9z"/><path vector-effect="non-scaling-stroke" d="M12 21V8M12 12l3.2-2.6M12 15l-3.4-2.8"/></svg>`;
  mk("rail-deco dl",`<span class="rd-line l1"></span><span class="rd-line l2"></span>
    <span class="rd-vert v1">Leopard Gecko</span><span class="rd-vert v3">Corn Snake</span>
    <span class="rd-plate p1">PL. I</span><span class="rd-plate p3">PL. III</span>${gecko}`);
  mk("rail-deco dr",`<span class="rd-line l1"></span><span class="rd-line l2"></span>
    <span class="rd-vert v2">Ball Python</span>
    <span class="rd-plate p2">PL. II</span>${leaf}`);
}
function renderRails(pageConfig){
  const main=$("#main");
  if(!main||document.body.classList.contains("wb")||!pageConfig||pageConfig.none) return;
  railCfg=pageConfig;
  const shell=document.createElement("div"); shell.className="shell";
  const nav=document.createElement("aside"); nav.className="rail rail-nav"; nav.setAttribute("aria-label",t("rail.navAria"));
  const col=document.createElement("div"); col.className="content-col";
  while(main.firstChild) col.appendChild(main.firstChild);
  const st=document.createElement("aside"); st.className="rail rail-status"; st.setAttribute("aria-label",t("rail.statusAria"));
  shell.appendChild(nav); shell.appendChild(col); shell.appendChild(st);
  main.appendChild(shell);
  railNavEl=nav; railStatusEl=st;
  railDecor();
  document.documentElement.style.setProperty("--vw",window.innerWidth+"px");
  refreshRails();
  railHeaderGate();
  window.addEventListener("scroll",railOnScroll,{passive:true});
  window.addEventListener("resize",()=>{ document.documentElement.style.setProperty("--vw",window.innerWidth+"px"); railOnScroll(); railQueueRefresh(); });
  const prev=window.pageRerender;
  window.pageRerender=function(){ if(typeof prev==="function") prev(); railQueueRefresh(); };
}
/* 任何 save() 之后刷新右栏镜像（store.js 本体零改动，只包一层） */
const railOrigSave=save;
save=function(){ const r=railOrigSave(); railQueueRefresh(); return r; };

/* ===== motion: 滚动进场 + 数字滚动计数（reduceMotion 时全部跳过，内容直接可见） ===== */
const REVEAL_SEL=".mod-card,.sp-tile,.sp-card,.pet-card,.shot,.kp-item,.step,.mp-item,.usage-row,.buy-list li,.ab-sec,.priv-list li,.faq-item,.sp-group,.task-row";
function initReveals(){
  if(reduceMotion||!("IntersectionObserver" in window)) return;
  const io=new IntersectionObserver(entries=>{
    entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
  },{threshold:0.12,rootMargin:"0px 0px -6% 0px"});
  const seen=new Map();
  document.querySelectorAll(REVEAL_SEL).forEach(el=>{
    if(el.dataset.rev) return;
    el.dataset.rev="1";
    const p=el.parentElement;
    const n=seen.get(p)||0;
    seen.set(p,n+1);
    el.style.setProperty("--rd",Math.min(n*70,350)+"ms");
    el.classList.add("reveal");
    io.observe(el);
  });
}
function animateCount(el){
  if(reduceMotion||!el||el.dataset.counted) return;
  const node=el.childNodes[0];
  if(!node||node.nodeType!==3) return;
  const m=node.textContent.trim().match(/^(-?\d+(?:\.\d+)?)$/);
  if(!m) return;
  el.dataset.counted="1";
  const target=parseFloat(m[1]), dec=(m[1].split(".")[1]||"").length, t0=performance.now(), dur=900;
  const tick=t=>{
    const p=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-p,3);
    node.textContent=(target*e).toFixed(dec);
    if(p<1) requestAnimationFrame(tick); else node.textContent=m[1];
  };
  requestAnimationFrame(tick);
}
function countUpNums(root){
  if(reduceMotion) return;
  (root||document).querySelectorAll(".ho-n,.curve-side .num-big").forEach(animateCount);
}

/* ===== boot ===== */
function bootChrome(){
  renderNav(); renderDrawerNav(); renderFooter();
  watchAvatarSheets();
  initReveals(); countUpNums(document);
  /* 语言切换/数据刷新会重绘页面：包一层，顺带补进场动画（幂等，已处理过的跳过） */
  if(typeof window.pageRerender==="function"&&!window.pageRerender.__revWrapped){
    const prev=window.pageRerender;
    const w=function(){ prev(); initReveals(); };
    w.__revWrapped=true;
    window.pageRerender=w;
  }
  if(!storageOK) showBanner(t("hook.blocked"));
  if(loadFellBack) showBanner(t("banner.fallback"));
  /* 支付回跳：?license=CODE&unlocked=1 → 校验解锁；?pay=<reason> → 提示 */
  if(typeof handlePayReturn==="function") handlePayReturn();
  try{
    const f=sessionStorage.getItem("mrc.flash");
    if(f){ sessionStorage.removeItem("mrc.flash"); const {msg,kind}=JSON.parse(f); toast(msg,kind); }
  }catch(e){}
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",bootChrome);
else bootChrome();
/* 语言层收尾：静态标记替换 + 导航/页脚/抽屉 + 目录/右栏按当前语言重绘 */
applyLangStatic();
renderNav(); renderDrawerNav(); renderFooter();
refreshLangUI();
if(typeof refreshRails==="function"&&railCfg) refreshRails();