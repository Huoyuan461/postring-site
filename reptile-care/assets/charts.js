"use strict";
/* ============================================================
   My Reptile Care · charts.js — 时间线图表渲染（官网时间线页与桌面工作台共用）
   依赖 store.js / site.js（先加载）；逻辑自 timeline.html 原样抽出
   ============================================================ */
const TL_FILTERS=[["all","tl.all"],["feeding","ev.feeding"],["shed","ev.shed"],["weigh","ev.weigh"],["water","ev.water"]];
const qPet=new URLSearchParams(location.search).get("pet");
const ui={tlMonth:monthKey(todayStr()), tlPet:(qPet&&petById(qPet))?qPet:(activePets()[0]?.id||"all"), tlType:"all"};
function heatmapHTML(mk,petId,type){
  const [y,m]=mk.split("-").map(Number);
  const daysIn=new Date(y,m,0).getDate();
  const firstDow=(new Date(y,m-1,1).getDay()+6)%7;
  const evs=monthEvents(mk,petId,type);
  const byDay={};
  evs.forEach(e=>{ const d=Number(e.date.slice(8)); byDay[d]=(byDay[d]||0)+1; });
  const today=todayStr();
  const cells=[];
  for(let i=0;i<firstDow;i++) cells.push('<span class="hm-cell pad" aria-hidden="true"></span>');
  const weeks=Math.ceil((firstDow+daysIn)/7);
  for(let d=1;d<=daysIn;d++){
    const ds=mk+"-"+pad2(d);
    const n=byDay[d]||0;
    const future=ds>today;
    let bg;
    if(n===0)bg="rgba(26,33,28,0.07)";
    else if(n===1)bg="rgba(208,99,44,0.20)";
    else if(n===2)bg="rgba(208,99,44,0.38)";
    else if(n<=4)bg="#D0632C";
    else bg="#A8451C";
    const idx=firstDow+d-1;
    const delay=Math.floor(idx/7)*60+(idx%7)*30;
    cells.push(`<button class="hm-cell ${n>=3?"hot":""} ${future?"future":""}" style="background:${bg};animation-delay:${delay}ms" ${future?"disabled":""} title="${esc(t("tl.cellTitle",{date:ds,n}))}" aria-label="${esc(t("tl.cellTitle",{date:ds,n}))}">${d}</button>`);
  }
  const totalCells=weeks*7;
  for(let i=firstDow+daysIn;i<totalCells;i++) cells.push('<span class="hm-cell pad" aria-hidden="true"></span>');
  const dow=isEn()?["M","T","W","T","F","S","S"]:["一","二","三","四","五","六","日"];
  return `<div class="heatmap"><div class="hm-days" aria-hidden="true">${dow.map(d=>`<span>${d}</span>`).join("")}</div>
    <div class="hm-grid" role="img" aria-label="${esc(t("tl.hmAria",{month:tlMonthLabel(mk),n:evs.length}))}">${cells.join("")}</div></div>`;
}
function feedingBarsHTML(petId){
  /* last 8 ISO weeks; feeding always kept regardless of type filter */
  const thisMonday=mondayOf(todayStr());
  const weeks=[];
  for(let i=7;i>=0;i--){
    const start=addDays(thisMonday,-7*i);
    const end=addDays(start,6);
    let n=0;
    for(const e of state.events){
      if(e.type!=="feeding")continue;
      const p=petById(e.petId); if(!p||p.archived)continue;
      if(petId&&petId!=="all"&&e.petId!==petId)continue;
      if(e.date>=start&&e.date<=end)n++;
    }
    weeks.push({start,n});
  }
  const total=weeks.reduce((s,w)=>s+w.n,0);
  const max=Math.max(...weeks.map(w=>w.n),1);
  const stat=total===0?t("tl.noFeed8"):t("tl.feed8",{n:total,x:(56/total).toFixed(1)});
  const bars=weeks.map(w=>{
    const h=Math.round(w.n/max*100);
    return `<div class="bar-col ${w.n===max&&w.n>0?"max":""}" title="${esc(t("tl.barTitle",{date:dateDisp(w.start),n:w.n}))}"><span class="bar-n">${w.n}</span><div class="bar" style="height:${Math.max(h,2)}%"></div></div>`;
  }).join("");
  const xs=weeks.map(w=>`<span>${mdLabel(w.start)}</span>`).join("");
  return `<p class="sub" style="margin-bottom:12px">${stat}</p><div class="bars">${bars}</div><div class="bars-x" aria-hidden="true">${xs}</div>`;
}
function curveHTML(series,unit,emptyText,ariaName,kind){
  if(series.length<2){
    return `<div class="empty" style="padding:24px"><p>${esc(emptyText)}</p></div>`;
  }
  /* 显示层换算：数据本体保持公制 */
  const cv=v=>kind==="weight"?(isEn()?+(v/OZ_G).toFixed(2):v):kind==="length"?(isEn()?+(v/IN_CM).toFixed(1):v):v;
  const fv=v=>kind==="weight"?fmtWeight(v):kind==="length"?fmtLength(v):fmtNum(v);
  const vals=series.map(e=>cv(e.value));
  let vmin=Math.min(...vals), vmax=Math.max(...vals);
  if(vmin===vmax){ vmin-=1; vmax+=1; }
  const padY=(vmax-vmin)*0.1; vmin-=padY; vmax+=padY;
  const t0=parseDate(series[0].date).getTime(), t1=parseDate(series[series.length-1].date).getTime();
  const X=e=>t1===t0?320:((parseDate(e.date).getTime()-t0)/(t1-t0))*600+20;
  const Y=e=>180-((cv(e.value)-vmin)/(vmax-vmin))*160;
  const pts=series.map(e=>[X(e),Y(e)]);
  const line=pts.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
  const area=`M${pts[0][0].toFixed(1)},180 L`+line.split(" ").join(" L")+` L${pts[pts.length-1][0].toFixed(1)},180 Z`;
  const dots=pts.map((p,i)=>`<circle class="curve-dot" style="animation-delay:${i*120}ms" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#1A211C"/>`).join("");
  const latest=series[series.length-1];
  const delta=weekDelta(series);
  const deltaTxt=delta==null?"—":(delta>=0?"↑ ":"↓ ")+fv(Math.abs(delta))+" "+unit+" "+t("detail.perWeek");
  return `<div class="curve-wrap">
    <div class="curve-svg-box">
    <svg viewBox="0 0 640 200" preserveAspectRatio="xMidYMid meet" style="width:100%;height:180px" role="img" aria-label="${ariaName}">
      <title>${esc(ariaName)}</title><desc>${esc(t("tl.curveDesc",{d1:dateDisp(series[0].date),v1:fv(series[0].value),u:unit,d2:dateDisp(latest.date),v2:fv(latest.value),n:series.length}))}</desc>
      <path class="curve-area" d="${area}" fill="rgba(208,99,44,0.10)"/>
      <polyline class="curve-line" points="${line}" fill="none" stroke="#D0632C" stroke-width="2" vector-effect="non-scaling-stroke"/>
      ${dots}
      <text class="curve-lbl" x="${pts[0][0].toFixed(1)}" y="${(pts[0][1]-10).toFixed(1)}" font-size="12" font-family="Space Grotesk,sans-serif" fill="#5A6656">${fv(series[0].value)}</text>
      <text class="curve-lbl" x="${pts[pts.length-1][0].toFixed(1)}" y="${(pts[pts.length-1][1]-10).toFixed(1)}" text-anchor="end" font-size="12" font-family="Space Grotesk,sans-serif" fill="#5A6656">${fv(latest.value)}</text>
    </svg></div>
    <div class="curve-side"><div class="num-big">${fv(latest.value)}<span class="unit" style="font-size:15px"> ${unit}</span></div><p class="sub">${deltaTxt}</p></div>
  </div>`;
}

/* ===== 工具条 / 图表区 / 记录流（依赖页面提供全局 ui = {tlMonth, tlPet, tlType}） ===== */
function renderToolbar(){
  const pets=activePets();
  if(ui.tlPet!=="all"&&!petById(ui.tlPet)) ui.tlPet=pets[0]?.id||"all";
  const canPrev=ui.tlMonth>earliestMonth();
  const canNext=ui.tlMonth<monthKey(todayStr());
  $("#tl-toolbar").innerHTML=`
    <div class="tl-month">
      <button class="btn-icon" id="month-prev" ${canPrev?"":"disabled"} aria-label="${esc(t("tl.prevMonth"))}">${icon("back",18)}</button>
      <span class="tm-label">${tlMonthLabel(ui.tlMonth)}</span>
      <button class="btn-icon" id="month-next" ${canNext?"":"disabled"} aria-label="${esc(t("tl.nextMonth"))}">${icon("fwd",18)}</button>
    </div>
    <select class="inp" id="tl-pet" aria-label="${esc(t("tl.petAria"))}">
      <option value="all" ${ui.tlPet==="all"?"selected":""}>${esc(t("tl.allPets"))}</option>
      ${pets.map(p=>`<option value="${p.id}" ${ui.tlPet===p.id?"selected":""}>${esc(p.name)}</option>`).join("")}
    </select>
    <div class="tl-chips" role="group" aria-label="${esc(t("tl.typeAria"))}">
      ${TL_FILTERS.map(([k,lk])=>`<button class="chip ${ui.tlType===k?"on":""}" data-tl-type="${k}" aria-pressed="${ui.tlType===k}">${esc(t(lk))}</button>`).join("")}
    </div>`;
  $("#month-prev").addEventListener("click",()=>{ if(ui.tlMonth>earliestMonth()){ ui.tlMonth=shiftMonth(ui.tlMonth,-1); renderAll(); } });
  $("#month-next").addEventListener("click",()=>{ if(ui.tlMonth<monthKey(todayStr())){ ui.tlMonth=shiftMonth(ui.tlMonth,1); renderAll(); } });
  $("#tl-pet").addEventListener("change",e=>{ ui.tlPet=e.target.value; renderAll(); });
  document.querySelectorAll("[data-tl-type]").forEach(b=>b.addEventListener("click",()=>{ ui.tlType=b.dataset.tlType; renderAll(); }));
}
function renderCharts(){
  const mk=ui.tlMonth;
  const monthN=monthEvents(mk,ui.tlPet,ui.tlType).length;
  const ws=ui.tlPet==="all"?avgWeightSeries():weightSeries(ui.tlPet);
  const ls=ui.tlPet==="all"?[]:lengthSeries(ui.tlPet);
  const wLabel=ui.tlPet==="all"?t("tl.avgWeight"):t("tl.weightCurve");
  const typeNote=ui.tlType!=="all"?t("tl.typeNote",{type:t(TL_FILTERS.find(f=>f[0]===ui.tlType)[1])}):"";
  const u=ui.tlPet!=="all"&&petById(ui.tlPet)?speciesUnits(petById(ui.tlPet).species):null;
  const lName=u&&u.measure?t("tl.measureCurve",{m:measureName(u)}):t("tl.lengthCurve");
  $("#tl-charts-slot").innerHTML=`
    <section class="tl-block" aria-label="${esc(t("tl.heatmap"))}">
      <div class="tb-head"><h2 class="t-panel">${esc(t("tl.heatmap"))}</h2>${isEn()?"":'<span class="lbl">Activity Heatmap</span>'}
        <div class="tb-right"><span>${esc(t("tl.monthCount",{n:monthN}))}${esc(typeNote)}</span>
        <span class="hm-legend">${esc(t("tl.less"))} <i style="background:rgba(26,33,28,0.07)"></i><i style="background:rgba(208,99,44,0.20)"></i><i style="background:rgba(208,99,44,0.38)"></i><i style="background:#D0632C"></i><i style="background:#A8451C"></i> ${esc(t("tl.more"))}</span></div></div>
      ${heatmapHTML(mk,ui.tlPet,ui.tlType)}
    </section>
    <section class="tl-block" aria-label="${esc(t("tl.feedFreq"))}">
      <div class="tb-head"><h2 class="t-panel">${esc(t("tl.feedFreq"))}</h2>${isEn()?"":'<span class="lbl">Feeding per Week</span>'}</div>
      ${feedingBarsHTML(ui.tlPet)}
    </section>
    <section class="tl-block" aria-label="${esc(wLabel)}">
      <div class="tb-head"><h2 class="t-panel">${esc(wLabel)}</h2>${isEn()?"":'<span class="lbl">Weight Curve</span>'}</div>
      ${curveHTML(ws,uWeight(),t("tl.weightEmpty"),wLabel,"weight")}
    </section>
    <section class="tl-block" aria-label="${esc(lName)}">
      <div class="tb-head"><h2 class="t-panel">${esc(lName)}</h2>${isEn()?"":'<span class="lbl">Length Curve</span>'}</div>
      ${ui.tlPet==="all"?`<div class="empty" style="padding:24px"><p>${esc(t("tl.pickOne"))}</p></div>`:curveHTML(ls,uLength(),t("tl.lengthEmpty"),lName,"length")}
    </section>`;
  /* 入视口各做一次生长动画 + 最新值滚动计数 */
  if(!reduceMotion&&"IntersectionObserver" in window){
    const io=new IntersectionObserver(entries=>{
      entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add("chart-anim"); if(typeof countUpNums==="function") countUpNums(en.target); io.unobserve(en.target); } });
    },{threshold:0.2});
    document.querySelectorAll("#tl-charts-slot .tl-block").forEach(b=>io.observe(b));
  }
}
function renderStream(){
  const pets=activePets();
  const evs=monthEvents(ui.tlMonth,ui.tlPet,ui.tlType).sort((a,b)=>a.date>b.date?-1:a.date<b.date?1:0);
  let lastDate=null;
  const stream=evs.map(e=>{
    const p=petById(e.petId);
    const showDate=e.date!==lastDate; lastDate=e.date;
    const unit=e.type==="weigh"?uWeight():e.type==="length"?uLength():"";
    const valTxt=e.type==="weigh"?fmtWeight(e.value):fmtLength(e.value);
    return `<div class="ts-item"><span class="ts-date">${showDate?mdLabel(e.date):"···"}</span>
      <span class="ts-ic">${icon(e.type,18)}</span>
      <div class="ts-main"><b>${esc(p?p.name:t("common.unknown"))}</b> · ${esc(evName(e.type))}${e.refused?` <span class="lbl" style="color:var(--soon-ink)">${esc(t("ev.refusedTag"))}</span>`:""}${e.value!=null?` <span class="num">${valTxt}</span> <span class="unit">${unit}</span>`:""}${e.note?`<div class="sub">${esc(e.note)}</div>`:""}</div>
      <button class="btn-icon" data-del-ev="${e.id}" aria-label="${esc(t("tl.delAria",{date:dateDisp(e.date),name:p?p.name:"",type:evName(e.type)}))}" style="width:36px;height:36px">${icon("trash",16)}</button></div>`;
  }).join("");
  $("#tl-stream").setAttribute("aria-label",t("tl.streamAria"));
  $("#tl-stream").innerHTML=`
    <div class="tl-stream-head"><span class="sub">${esc(t("tl.count",{n:evs.length}))}</span><button class="btn btn-text" id="export-csv">${esc(t("tl.export"))}</button></div>
    ${evs.length?stream:`<div class="empty"><p>${esc(pets.length?t("tl.monthEmpty"):t("tl.firstEntry"))}</p>${pets.length?`<button class="btn btn-primary" id="tl-add-inline">${icon("plus",18)}${esc(t("tl.logOne"))}</button>`:`<a class="btn btn-primary" href="pets.html#add">${icon("plus",18)}${esc(t("nav.add"))}</a>`}</div>`}`;
  document.querySelectorAll("#tl-stream [data-del-ev]").forEach(b=>b.addEventListener("click",()=>deleteEventConfirm(b.dataset.delEv)));
  const ta=$("#tl-add-inline");
  if(ta) ta.addEventListener("click",()=>recordFlow(ui.tlPet!=="all"?ui.tlPet:null));
  $("#export-csv").addEventListener("click",()=>{
    const list=monthEvents(ui.tlMonth,ui.tlPet,ui.tlType).sort((a,b)=>a.date<b.date?-1:1);
    const csvCell=v=>{ const s=String(v==null?"":v); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
    /* 导出永远公制原值 + 单位注释行，导入不受界面语言影响 */
    const unitOf=e=>e.type==="weigh"?"g":e.type==="length"?"cm":"";
    const rows=["# units: metric (g, cm, C) — converted for display only","date,pet,type,value,unit,note"].concat(list.map(e=>{
      const p=petById(e.petId);
      return [e.date,p?p.name:"",e.type,e.value==null?"":e.value,unitOf(e),e.refused?(e.note?e.note+" ":"")+t("ev.refusedTag"):(e.note||"")].map(csvCell).join(",");
    }));
    downloadFile("mrc-records-"+ui.tlMonth+".csv","\ufeff"+rows.join("\n"),"text/csv");
    toast(t("tl.exported",{n:list.length}),"ok");
  });
}
