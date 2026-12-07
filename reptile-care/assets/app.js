"use strict";
/* ============================================================
   My Reptile Care · app.js — 桌面工作台（独立页 app.html）
   只做表现层：数据与计算全部走 store.js，表单/模态/图表/繁育/设置
   复用 site.js / charts.js / breeding.js / settings.js / petdetail.js
   与官网共用同一份 mrc.state.v1，不另开任何存储键
   ============================================================ */
const WB_VIEWS=[
  {key:"pets", tk:"nav.pets", en:"PETS", icon:"card"},
  {key:"rainforest", tk:"nav.rainforest", en:"RAINFOREST", icon:"leaf"},
  {key:"timeline", tk:"nav.timeline", en:"TIMELINE", icon:"trend"},
  {key:"breeding", tk:"nav.breeding", en:"BREEDING", icon:"egg"},
  {key:"settings", tk:"nav.settings", en:"SETTINGS", icon:"sliders"}
];
const wui={view:"pets", petId:null, search:"", due:false, over:false, drawerId:null, showDetail:false};
const wbMobile=()=>window.innerWidth<900;

/* ===== hash 路由 ===== */
function parseHash(){
  const m=(location.hash||"").match(/^#\/(pets|rainforest|timeline|breeding|settings|about)(?:\/(.+))?$/);
  if(!m) return {view:"pets",arg:null};
  return {view:m[1],arg:m[2]?decodeURIComponent(m[2]):null};
}
function applyRoute(){
  const r=parseHash();
  if(r.view==="about"){ location.href="about.html"; return; }
  wui.view=r.view;
  if(r.view==="pets"&&r.arg&&petById(r.arg)){ wui.petId=r.arg; wui.showDetail=true; }
  document.querySelectorAll(".wb-view").forEach(v=>{ v.hidden=v.id!=="view-"+r.view; });
  renderNavWB();
  if(r.view==="pets") renderPetsView();
  else if(r.view==="rainforest") renderRF();
  else if(r.view==="timeline") renderTL();
  else if(r.view==="breeding") renderBreeding("#wb-br-slot");
  else if(r.view==="settings") renderSettings("#wb-set-slot");
  repairAvatars();
}
window.pageRerender=()=>{ wbLangSync(); renderProBox(); applyRoute(); };

/* ===== 左侧导航 / 底部 Tab / Pro 状态 ===== */
let navBuilt=false;
function renderNavWB(){
  $("#wn-items").innerHTML=WB_VIEWS.map(v=>`<a class="wn-item" data-wv="${v.key}" href="#/${v.key}" title="${esc(t(v.tk))}">${icon(v.icon,22)}<span class="wn-txt"><span class="wn-zh">${esc(t(v.tk))}</span><span class="wn-en" aria-hidden="true">${isEn()?"":v.en}</span></span></a>`).join("");
  $("#wb-tabs").innerHTML=WB_VIEWS.map(v=>`<a data-wv="${v.key}" href="#/${v.key}">${icon(v.icon,20)}<span>${esc(t(v.tk))}</span></a>`).join("");
  navBuilt=true;
  document.querySelectorAll("[data-wv]").forEach(a=>{
    const on=a.dataset.wv===wui.view;
    a.classList.toggle("on",on);
    if(on) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  });
}
function renderProBox(){
  const n=activePets().length;
  $("#wn-pro").innerHTML=state.pro
    ?`<span class="wp-line"><span class="dot ok" aria-hidden="true"></span><span>${esc(t("rail.quotaPro"))}</span></span>`
    :`<span class="wp-line"><span class="dot" style="background:var(--soon)" aria-hidden="true"></span><span>${esc(t("wb.proFree",{n,limit:FREE_LIMIT}))}</span></span>
      <span class="wp-sub">${esc(t("wb.proSub"))}</span>
      <button class="btn-text" id="wn-pro-info">${esc(t("wb.proInfo"))}</button>`;
  const b=$("#wn-pro-info");
  if(b) b.addEventListener("click",()=>{ location.hash="#/settings"; setTimeout(()=>{ const sec=$("#wb-set-slot #pro-section"); if(sec) sec.scrollIntoView({block:"start",behavior:reduceMotion?"auto":"smooth"}); },80); });
}

/* ===== 档案视图：主从双栏 ===== */
function wbFiltered(){
  let list=activePets();
  if(wui.search){
    const q=wui.search.toLowerCase();
    list=list.filter(p=>{ const sp=SP[p.species]; return p.name.toLowerCase().includes(q)||sp.zh.includes(wui.search)||sp.en.toLowerCase().includes(q); });
  }
  if(wui.due) list=list.filter(p=>{ const c=feedStatus(p.id); return !c.off&&c.daysLeft!=null&&c.daysLeft<=0; });
  if(wui.over) list=list.filter(p=>overdueItems(p.id).length>0);
  return list;
}
function renderPetsView(){
  const tasks=todayTasks().length, overs=overdueItems().length;
  $("#wbp-today").innerHTML=isEn()
    ?`${esc(t("wb.todayA"))} <span class="num">${tasks}</span> · <span class="${overs?"wt-over":""}">${esc(t("wb.overA"))} <span class="num">${overs}</span></span>`
    :`今日待办 <span class="num">${tasks}</span> 项 · <span class="${overs?"wt-over":""}">逾期 <span class="num">${overs}</span> 项</span>`;
  $("#wbp-due").classList.toggle("on",wui.due); $("#wbp-due").setAttribute("aria-pressed",wui.due);
  $("#wbp-over").classList.toggle("on",wui.over); $("#wbp-over").setAttribute("aria-pressed",wui.over);
  const list=wbFiltered();
  const pets=activePets();
  if(!wui.petId||!petById(wui.petId)) wui.petId=list[0]?.id||pets[0]?.id||null;
  const filtering=wui.search||wui.due||wui.over;
  $("#wbp-items").innerHTML=list.length?list.map(p=>{
    const sp=SP[p.species], c=feedStatus(p.id), sh=shedInfo(p.id);
    const u=speciesUnits(p.species);
    const measure=u.primary==="weight"
      ?(currentWeight(p)!=null?`<span><span class="num">${fmtWeight(currentWeight(p))}</span> ${uWeight()}</span>`:`<span class="weak">${esc(t("measure.weight"))} —</span>`)
      :(currentLength(p)!=null?`<span><span class="num">${fmtLength(currentLength(p))}</span> ${uLength()}</span>`:`<span class="weak">${esc(measureName(u))} —</span>`);
    const badge=c.off?t("reminders.off"):c.text;
    return `<button class="wbp-item ${wui.petId===p.id?"on":""}" data-wpet="${p.id}" aria-pressed="${wui.petId===p.id}" aria-label="${esc(t("pets.cardAria",{name:p.name}))}">
      ${avatarHTML(p,44)}
      <span class="wi-main"><span class="wi-name">${esc(p.name)}</span><span class="wi-sp">${esc(spName(p.species))}</span>
        <span class="wi-data">${measure}<span><span class="num">${petAgeMonths(p)}</span> ${esc(t("unit.monthsShort"))}</span><span>${esc(t("pets.sheds",{n:sh.count}))}</span></span></span>
      <span class="wi-badge" style="color:${statusInk(c)}">${esc(badge)}</span></button>`;
  }).join(""):`<div class="empty"><p>${esc(pets.length?(filtering?t("pets.noMatch"):t("wb.listEmpty")):t("index.today.empty"))}</p>${pets.length?"":`<button class="btn btn-primary" data-add-pet>${icon("plus",18)}${esc(t("nav.add"))}</button>`}</div>`;
  document.querySelectorAll("#wbp-items [data-wpet]").forEach(b=>b.addEventListener("click",()=>{
    wui.petId=b.dataset.wpet; wui.showDetail=true; renderPetsView();
    if(wbMobile()) $("#wbp-detail").scrollTop=0;
  }));
  document.querySelectorAll("#wbp-items [data-add-pet]").forEach(b=>b.addEventListener("click",wbAddPet));
  renderWBDetail();
  $("#wb-pets").classList.toggle("show-detail",wbMobile()&&wui.showDetail&&!!wui.petId);
  repairAvatars();
}
function renderWBDetail(){
  const slot=$("#wbp-detail-inner");
  const pet=wui.petId?petById(wui.petId):null;
  if(!pet){ slot.innerHTML=`<div class="empty"><p>${esc(t("wb.pickOne"))}</p><button class="btn btn-primary" data-add-pet>${icon("plus",18)}${esc(t("nav.add"))}</button></div>`;
    slot.querySelector("[data-add-pet]").addEventListener("click",wbAddPet); return; }
  const sexSym=pet.sex==="male"?"♂":pet.sex==="female"?"♀":t("pet.sexUnknown");
  const u=speciesUnits(pet.species), arthro=isArthro(pet.species);
  slot.innerHTML=`<button class="btn btn-text muted wd-back" id="wd-back">${icon("back",16)}${esc(t("wb.backList"))}</button>
  <div class="wd-head">${avatarHTML(pet,96)}
    <div class="wd-names"><h2>${esc(pet.name)}</h2>
      <p class="sub">${esc(spPair(pet.species))} · ${esc(sexSym)} · <span class="num">${petAgeMonths(pet)}</span> ${esc(t("unit.months"))}${pet.archived?" · "+esc(t("pet.archived")):""}</p></div>
    <div class="wd-actions">
      <button class="btn btn-primary" data-ev="feeding">${icon("feeding",18)}${esc(t("pet.logFeed"))}</button>
      <button class="btn btn-outline" data-ev="shed">${esc(t("pet.logShed"))}</button>
      ${arthro?`<button class="btn btn-outline" data-ev="length">${esc(t("pet.logMeasure",{m:measureName(u)}))}</button>`:`<button class="btn btn-outline" data-ev="weigh">${esc(t("pet.logWeight"))}</button>`}
      <button class="btn-icon" id="wd-edit" aria-label="${esc(t("wb.editAria"))}">${icon("edit",20)}</button>
      ${pet.archived?"":`<button class="btn-icon" id="wd-archive" aria-label="${esc(t("wb.archiveAria"))}">${icon("archive",20)}</button>`}
    </div>
  </div>
  <div id="wd-body"></div>`;
  renderPetDetail(pet,slot.querySelector("#wd-body"));
  slot.querySelectorAll("[data-ev]").forEach(b=>{ if(!b.dataset.bound){ b.dataset.bound="1"; b.addEventListener("click",()=>eventModal(pet.id,b.dataset.ev)); } });
  slot.querySelector("#wd-back").addEventListener("click",()=>{ wui.showDetail=false; $("#wb-pets").classList.remove("show-detail"); });
  slot.querySelector("#wd-edit").addEventListener("click",()=>petFormModal(pet));
  const ar=slot.querySelector("#wd-archive");
  if(ar) ar.addEventListener("click",()=>archivePetConfirm(pet.id,()=>{ wui.petId=null; wui.showDetail=false; rerender(); }));
}
function wbAddPet(){ addPetFlow({onAdded:np=>{ wui.petId=np.id; wui.showDetail=true; renderProBox(); renderPetsView(); }}); }

/* ===== 雨林视图 ===== */
function renderRF(){
  closeDrawer(false);
  const scene=$("#wb-rf");
  /* 当前分享主题即场景背景（默认雨林 scene.png；Pro 主题为对应场景图） */
  scene.style.setProperty("--scene",shareThemeSceneURL(shareTheme()));
  const pets=activePets();
  const s=rainforestSummary();
  const mobile=wbMobile();
  const pos=mobile?RF_POS_M:RF_POS;
  const avSize=mobile?34:40;
  scene.classList.toggle("empty",!pets.length);
  if(!pets.length){
    scene.innerHTML=`<div class="rf-scrim" aria-hidden="true"></div>
      <div class="rf-card"><h2>${esc(t("rf.title"))}</h2><p class="sub">${esc(t("rf.count",{n:0}))}</p></div>
      <div class="rf-empty"><p>${esc(t("rf.empty"))}</p><button class="btn btn-primary" data-add-pet>${icon("plus",18)}${esc(t("nav.add"))}</button></div>`;
    scene.querySelector("[data-add-pet]").addEventListener("click",wbAddPet);
    return;
  }
  const markers=pets.map((p,i)=>{
    const [x,y]=pos[i%pos.length];
    const c=feedStatus(p.id);
    const halo=c.color+"29";
    const isOver=c.daysLeft!=null&&c.daysLeft<0&&!c.off;
    return `<button class="rf-marker" data-wb-mark="${p.id}" style="left:${x}%;top:${y}%;--mk:${c.color};--mk-halo:${halo}" aria-label="${esc(t("rf.markerAria",{name:p.name,status:c.text}))}">
      <span class="rm-av" style="animation-delay:${(i*0.4).toFixed(1)}s">${avatarHTML(p,avSize)}${isOver?'<span class="rm-bang" aria-hidden="true">!</span>':""}</span>
      <span class="rm-name">${esc(p.name)}</span></button>`;
  }).join("");
  scene.innerHTML=`<div class="rf-scrim" aria-hidden="true"></div>
    <div class="rf-card"><h2>${esc(t("rf.title"))}</h2>
      <p class="sub"><span class="num">${s.n}</span> ${esc(t("rf.countTail"))}</p>
      <p class="sub">${esc(t("rf.month",{n:s.month}))} · ${s.overs?`<span style="color:var(--accent)">${esc(t("rf.over",{n:s.overs}))}</span>`:esc(t("rf.noOver"))}</p></div>
    ${markers}
    <button class="btn rf-share" id="wb-rf-share">${icon("share",18)}${esc(t("rf.share"))}</button>
    <button class="rf-legend-btn" id="wb-rf-legend">${esc(t("rf.legend"))}</button>`;
  scene.querySelectorAll("[data-wb-mark]").forEach(b=>b.addEventListener("click",()=>openDrawer(b.dataset.wbMark,b)));
  $("#wb-rf-share").addEventListener("click",()=>{
    const text=t("rf.summary",{n:s.n,m:s.month,o:s.overs,s:s.sheds});
    const done=()=>toast(t("rf.copied"),"ok");
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done).catch(()=>manualCopyModal(text)); }
    else manualCopyModal(text);
  });
  $("#wb-rf-legend").addEventListener("click",()=>{
    openModal(`<h3>${esc(t("rf.legend"))}</h3>
      <div class="sub" style="display:flex;flex-direction:column;gap:10px">
      <p>${esc(t("rf.legendBody1"))}</p>
      <p><span class="dot" style="background:var(--ok)"></span> ${esc(t("rf.legendOk"))}　<span class="dot" style="background:var(--soon)"></span> ${esc(t("rf.legendSoon"))}</p>
      <p><span class="dot" style="background:var(--accent)"></span> ${esc(t("rf.legendToday"))}　<span class="dot" style="background:var(--over)"></span> ${esc(t("rf.legendOver"))}</p>
      <p>${esc(t("rf.legendPosWb"))}</p></div>
      <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.gotIt"))}</button></div>`);
  });
  repairAvatars();
}
let drawerReturn=null;
function openDrawer(id,trigger){
  const pet=petById(id); if(!pet) return;
  wui.drawerId=id; drawerReturn=trigger||document.activeElement;
  const d=$("#wb-drawer");
  const u=speciesUnits(pet.species), arthro=isArthro(pet.species);
  const cf=feedStatus(pet.id), cw=countdown(pet.id,"weigh");
  const sh=shedInfo(pet.id);
  const recent=petEvents(pet.id).slice().sort((a,b)=>a.date>b.date?-1:1).slice(0,4);
  const cell=(c,lbl)=>`<div class="wbd-row">${ringSVG(c)}<span class="wbd-txt" style="color:${statusInk(c)}">${esc(c.text)}${c.off?` <span class="weak" style="font-size:11px">${esc(t("reminders.off"))}</span>`:""}</span><span class="lbl">${esc(lbl)}</span></div>`;
  d.setAttribute("aria-label",t("wb.detailAria"));
  d.innerHTML=`<div class="wbd-head">${avatarHTML(pet,56)}
      <div class="wbd-names"><h2>${esc(pet.name)}</h2><p class="sub">${esc(spName(pet.species))} · <span class="num">${petAgeMonths(pet)}</span> ${esc(t("unit.months"))} · ${esc(t("pets.sheds",{n:sh.count}))}</p></div>
      <button class="btn-icon wbd-close" id="wbd-close" aria-label="${esc(t("wb.closeDetail"))}">${icon("close",20)}</button></div>
    <div class="wbd-stats">${cell(cf,t("detail.nextFeed"))}${!arthro||u.weight?cell(cw,t("detail.weighIn")):""}</div>
    <div class="wbd-actions">
      <button class="btn btn-primary" data-ev="feeding">${icon("feeding",18)}${esc(t("pet.logFeed"))}</button>
      <button class="btn btn-outline" data-ev="shed">${esc(t("pet.logShed"))}</button>
      <a class="btn btn-outline" href="#/pets/${encodeURIComponent(pet.id)}">${esc(t("wb.fullProfile"))}</a>
    </div>
    <div class="rec-list">${recent.length?recent.map(e=>`<div class="rec-item"><span class="ri-ic">${icon(e.type,18)}</span>
      <div class="ri-main">${esc(evName(e.type))}${e.value!=null?` <span class="num">${e.type==="weigh"?fmtWeight(e.value):fmtLength(e.value)}</span> <span class="unit">${e.type==="weigh"?uWeight():uLength()}</span>`:""}</div>
      <span class="ri-date">${dateDisp(e.date)}</span></div>`).join(""):`<p class="sub weak" style="padding:12px 0">${esc(t("wb.noRecords"))}</p>`}</div>`;
  d.hidden=false;
  d.querySelectorAll("[data-ev]").forEach(b=>b.addEventListener("click",()=>eventModal(pet.id,b.dataset.ev)));
  d.querySelector("#wbd-close").addEventListener("click",()=>closeDrawer(true));
  d.querySelector("#wbd-close").focus();
  repairAvatars();
}
function closeDrawer(refocus){
  const d=$("#wb-drawer");
  const wasOpen=!d.hidden;
  d.hidden=true; d.innerHTML=""; wui.drawerId=null;
  if(refocus&&wasOpen&&drawerReturn&&drawerReturn.isConnected) drawerReturn.focus();
  drawerReturn=null;
}
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!$("#wb-drawer").hidden&&!$("#modal-root").classList.contains("on")) closeDrawer(true);
});

/* ===== 时间线视图（复用 charts.js） ===== */
function renderTL(){ renderToolbar(); renderCharts(); renderInsights(); renderStream(); }
/* charts.js 的工具条事件回调 renderAll()：在工作台里它只重绘时间线 */
function renderAll(){ renderTL(); }

/* ===== 启动 ===== */
function wbLangSync(){
  /* 返回条与语言分段控件（app.html 无全站导航条） */
  const top=$(".wb-top");
  const back=top.querySelector(".wt-back"); if(back) back.textContent=t("wb.back");
  const note=top.querySelector(".wt-note"); if(note) note.textContent=t("wb.note");
  const help=top.querySelector("#wb-help"); if(help) help.textContent=t("wb.help");
  let seg=top.querySelector(".lang-seg");
  if(!seg){
    const holder=document.createElement("span"); holder.className="wt-lang"; holder.innerHTML=langSegHTML();
    top.appendChild(holder);
  }
  bindLangSegs(); refreshLangUI();
  const brand=$(".wn-brand");
  if(brand){ brand.innerHTML=`${LOGO_IMG}<span class="brand-txt"><b>${esc(t("brand.name"))}</b><span>${esc(t("brand.sub"))}</span></span>`; brand.setAttribute("aria-label",t("wb.brandAria")); }
  const navAria=$(".wb-nav"); if(navAria) navAria.setAttribute("aria-label",t("wb.navAria"));
  const wnItems=$("#wn-items"); if(wnItems) wnItems.setAttribute("aria-label",t("wb.viewAria"));
  const tabs=$("#wb-tabs"); if(tabs) tabs.setAttribute("aria-label",t("wb.tabsAria"));
  WB_VIEWS.forEach(v=>{ const sec=$("#view-"+v.key); if(sec) sec.setAttribute("aria-label",t(v.tk)); });
  document.title=t("meta.app");
}
function bootWB(){
  wbLangSync();
  $("#wb-help").addEventListener("click",()=>{
    openModal(`<h3>${esc(t("wb.helpTitle"))}</h3>
      <div class="sub" style="display:flex;flex-direction:column;gap:10px">
      <p>${esc(t("wb.help1"))}</p>
      <p>${esc(t("wb.help2"))}</p>
      <p>${esc(t("wb.help3"))}</p></div>
      <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.gotIt"))}</button></div>`);
  });
  $("#wbp-add").addEventListener("click",wbAddPet);
  $("#pet-search").addEventListener("input",e=>{ wui.search=e.target.value; renderPetsView(); });
  $("#wbp-due").addEventListener("click",()=>{ wui.due=!wui.due; renderPetsView(); });
  $("#wbp-over").addEventListener("click",()=>{ wui.over=!wui.over; renderPetsView(); });
  $("#wb-tl-record").addEventListener("click",()=>recordFlow(ui.tlPet!=="all"?ui.tlPet:null));
  window.addEventListener("hashchange",applyRoute);
  let rzT=null,lastW=window.innerWidth;
  window.addEventListener("resize",()=>{
    clearTimeout(rzT);
    rzT=setTimeout(()=>{
      const w=window.innerWidth;
      if((lastW<900)!==(w<900)){ if(wui.view==="rainforest") renderRF(); if(wui.view==="pets") renderPetsView(); }
      lastW=w;
    },150);
  });
  renderProBox();
  if(!location.hash) history.replaceState(null,"","#/pets");
  applyRoute();
}
bootWB();
/* 语言切换收尾：返回条/品牌/视图标题按当前语言重绘 */
wbLangSync();