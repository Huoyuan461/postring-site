"use strict";
/* ============================================================
   My Reptile Care · petdetail.js — 宠物详情主体渲染（官网详情页与桌面工作台共用）
   依赖 store.js / site.js（先加载）；逻辑自 pet.html 原样抽出
   参数：pet 对象与目标容器；页头由各页面自绘
   ============================================================ */
function renderPetDetail(pet,slot){
  if(!pet){ slot.innerHTML=`<div class="empty"><p>${esc(t("pet.notFound"))}</p><a class="btn btn-primary" href="pets.html">${esc(t("pet.back"))}</a></div>`; return; }
  const u=speciesUnits(pet.species);
  const arthro=isArthro(pet.species);
  const cf=feedStatus(pet.id), cw=countdown(pet.id,"weigh");
  const ws=weightSeries(pet.id), ls=lengthSeries(pet.id);
  const wNow=currentWeight(pet), wDelta=weekDelta(ws);
  const lNow=currentLength(pet), lDelta=weekDelta(ls);
  const lDeltaTxt=lDelta==null?"—":(lDelta>=0?"↑ ":"↓ ")+(isEn()?(Math.abs(lDelta)/IN_CM).toFixed(1):fmtNum(Math.abs(lDelta)))+" "+uLength()+" "+t("detail.perWeek");
  const wDeltaTxt=wDelta==null?"—":(wDelta>=0?"↑ ":"↓ ")+(isEn()?(Math.abs(wDelta)/OZ_G).toFixed(2):fmtNum(Math.abs(wDelta)))+" "+uWeight()+" "+t("detail.perWeek");
  const monthRecN=petEvents(pet.id).filter(e=>monthKey(e.date)===monthKey(todayStr())).length;
  const sh=shedInfo(pet.id);
  const overs=overdueItems(pet.id);
  const offTag=c=>c.off?` <span class="weak" style="font-size:11px">${esc(t("reminders.off"))}</span>`:"";
  const recent=petEvents(pet.id).slice().sort((a,b)=>a.date>b.date?-1:1).slice(0,6);
  const growth=state.events.filter(e=>e.petId===pet.id&&(e.type==="weigh"||e.type==="length")&&e.value!=null).sort((a,b)=>a.date>b.date?-1:1);
  const wMax=Math.max(...ws.map(e=>e.value),pet.weight||0,1);
  const byMonth={};
  growth.forEach(e=>{ const k=monthKey(e.date); (byMonth[k]=byMonth[k]||[]).push(e); });
  const albumHTML=Object.keys(byMonth).sort().reverse().map(k=>{
    const [y,m]=k.split("-");
    return `<div class="album-month">${y} / ${m}</div><div class="album-grid">`+byMonth[k].map(e=>{
      const scale=e.type==="weigh"?0.6+0.4*Math.min(1,e.value/wMax):0.8;
      return `<button class="album-cell" data-rec-detail="${e.id}" aria-label="${esc(t("detail.viewRecAria",{date:dateDisp(e.date),type:evName(e.type)}))}">
        <span class="ac-box"><svg width="64" height="48" viewBox="0 0 64 48" aria-hidden="true" style="transform:scale(${scale.toFixed(2)})"><path d="M8 30c4-8 12-13 22-13 8 0 14 3 18 8l8-3-4 7 4 7-8-3c-4 5-10 8-18 8-10 0-18-5-22-11z" fill="none" stroke="#5A6656" stroke-width="2" stroke-linejoin="round"/><circle cx="42" cy="26" r="1.6" fill="#5A6656"/><path d="M16 36l-3 6M28 38l-2 6M40 37l2 6" stroke="#5A6656" stroke-width="2" stroke-linecap="round"/></svg></span>
        <span class="ac-cap">${mdLabel(e.date)} · ${e.type==="weigh"?fmtWeight(e.value)+" "+uWeight():fmtLength(e.value)+" "+uLength()}</span></button>`;
    }).join("")+`</div>`;
  }).join("");
  slot.innerHTML=`
  <div class="stat-strip">
    <div class="stat-cell"><div class="sc-top">${ringSVG(cf)}<div><div class="sc-val" style="color:${statusInk(cf)}">${esc(cf.text)}</div>${offTag(cf)}</div></div><span class="lbl">${esc(t("detail.nextFeed"))}</span></div>
    ${arthro?`<div class="stat-cell"><div class="sc-top"><div><div class="num-big">${fmtLength(lNow)}<span class="unit" style="font-size:15px"> ${uLength()}</span></div><div class="sc-note">${lDeltaTxt}</div></div></div><span class="lbl">${esc(isEn()?measureName(u):u.measureEn+" · "+u.measure)}</span></div>
    ${ws.length?`<div class="stat-cell"><div class="sc-top"><div><div class="num-big">${fmtWeight(wNow)}<span class="unit" style="font-size:15px"> ${uWeight()}</span></div><div class="sc-note">${wDeltaTxt}</div></div></div><span class="lbl">${esc(t("detail.weight"))}</span></div>`:`<div class="stat-cell"><div class="sc-top"><div><div class="num-big">${monthRecN}${t("unit.entry")?`<span class="unit" style="font-size:15px"> ${esc(t("unit.entry"))}</span>`:""}</div><div class="sc-note">${esc(t("detail.monthTotal"))}</div></div></div><span class="lbl">${esc(t("detail.records"))}</span></div>`}`
    :`<div class="stat-cell"><div class="sc-top">${ringSVG(cw)}<div><div class="sc-val" style="color:${statusInk(cw)}">${esc(cw.text)}</div>${offTag(cw)}</div></div><span class="lbl">${esc(t("detail.weighIn"))}</span></div>
    <div class="stat-cell"><div class="sc-top"><div><div class="num-big">${fmtWeight(wNow)}<span class="unit" style="font-size:15px"> ${uWeight()}</span></div><div class="sc-note">${wDeltaTxt}</div></div></div><span class="lbl">${esc(t("detail.weight"))}</span></div>`}
    <div class="stat-cell"><div class="sc-top"><div><div class="num-big">${sh.count}${t("unit.shed")?`<span class="unit" style="font-size:15px"> ${esc(t("unit.shed"))}</span>`:""}</div><div class="sc-note">${sh.daysSince==null?esc(t("detail.noShed")):esc(t("detail.lastShed",{n:sh.daysSince}))}${sh.windowOn?` <span style="color:var(--soon-ink)">${esc(t("detail.shedWindow"))}</span>`:""}</div></div></div><span class="lbl">${esc(t("detail.sheds"))}</span></div>
  </div>
  ${overs.length?`<div class="overdue-bar"><span class="ob-txt">${esc(t("detail.overdue",{name:pet.name,type:evName(overs[0].type),n:-overs[0].c.daysLeft}))}</span><button class="btn btn-outline" data-ev="${overs[0].type}" data-prefill-yesterday>${esc(t("detail.backfill"))}</button></div>`:""}
  ${cf.kind==="none"&&!cf.off?`<div style="margin-top:16px"><button class="btn btn-outline" data-ev="feeding">${esc(t("detail.firstFeed"))}</button></div>`:""}
  <section class="note-sec" aria-label="${esc(t("detail.rail.note"))}">
    <div class="note-head"><span class="lbl">${esc(t("detail.note"))}</span><button class="btn btn-text muted" id="note-edit">${esc(t("common.edit"))}</button></div>
    <div id="note-body">${pet.note?`<p>${esc(pet.note)}</p>`:`<p class="weak">${esc(t("detail.noNote"))}</p>`}</div>
  </section>
  <div class="pd-cols">
  <section class="d-sec" aria-label="${esc(t("detail.rail.growth"))}">
    <div class="sec-head"><h2 class="t-panel">${esc(t("detail.growth"))}</h2><span class="sub"><span class="num">${ws.length}</span> ${isEn()?"weigh-ins":"次称重"} · <span class="num">${ls.length}</span> ${isEn()?((arthro?measureName(u).toLowerCase():t("measure.length").toLowerCase())+" entries"):("次"+(arthro?u.measure:"体长"))}</span></div>
    <p class="album-note">${esc(t("detail.albumNote"))}</p>
    ${growth.length?albumHTML:`<p class="sub weak">${esc(t("detail.albumEmpty"))}</p>`}
  </section>
  <section class="d-sec pd-stream" aria-label="${esc(t("detail.rail.recent"))}">
    <div class="sec-head"><h2 class="t-panel">${esc(t("detail.recent"))}</h2><a class="btn btn-text" href="timeline.html?pet=${encodeURIComponent(pet.id)}">${esc(t("detail.viewAll"))}</a>
      <span class="sh-right"><button class="btn btn-text muted" id="ev-menu">${esc(t("detail.logMenu"))}</button></span></div>
    <div class="rec-list">${recent.length?recent.map(e=>`
      <div class="rec-item"><span class="ri-ic">${icon(e.type,20)}</span>
        <div class="ri-main">${esc(evName(e.type))}${e.value!=null?` <span class="num">${e.type==="weigh"?fmtWeight(e.value):fmtLength(e.value)}</span> <span class="unit">${e.type==="weigh"?uWeight():e.type==="length"?uLength():""}</span>`:""}${e.note?`<div class="sub">${esc(e.note)}</div>`:""}</div>
        <span class="ri-date">${dateDisp(e.date)}</span>
        <button class="btn-icon" data-del-ev="${e.id}" aria-label="${esc(t("detail.delEvAria",{type:evName(e.type)}))}">${icon("trash",18)}</button></div>`).join(""):`<p class="sub weak" style="padding:16px 0">${esc(t("detail.noRecords"))}</p>`}</div>
  </section>
  </div>`;
  slot.querySelectorAll("[data-ev]").forEach(b=>b.addEventListener("click",()=>eventModal(pet.id,b.dataset.ev,b.hasAttribute("data-prefill-yesterday"))));
  slot.querySelectorAll("[data-rec-detail]").forEach(b=>b.addEventListener("click",()=>recordDetailModal(b.dataset.recDetail)));
  slot.querySelectorAll("[data-del-ev]").forEach(b=>b.addEventListener("click",()=>deleteEventConfirm(b.dataset.delEv)));
  slot.querySelector("#ev-menu").addEventListener("click",()=>eventTypeMenu(pet.id));
  slot.querySelector("#note-edit").addEventListener("click",()=>{
    const body=slot.querySelector("#note-body");
    body.innerHTML=`<textarea class="inp" maxlength="80" id="note-input" aria-label="${esc(t("detail.noteEditAria"))}">${esc(pet.note||"")}</textarea>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-primary" id="note-save" style="height:36px">${esc(t("common.save"))}</button><button class="btn btn-outline" id="note-cancel" style="height:36px">${esc(t("common.cancel"))}</button></div>`;
    const ta=body.querySelector("#note-input"); ta.focus();
    body.querySelector("#note-save").addEventListener("click",()=>{ pet.note=ta.value.trim(); save(); toast(t("detail.noteSaved"),"ok"); rerender(); });
    body.querySelector("#note-cancel").addEventListener("click",()=>rerender());
  });
  repairAvatars();
}
