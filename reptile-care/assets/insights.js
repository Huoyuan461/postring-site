"use strict";
/* ============================================================
   My Reptile Care · insights.js — 进阶生长洞察（Pro 功能，与 App 对齐）
   品种参考带数据移植自 App Models/GrowthReference.swift：
   爬宠饲养社区常见的粗略范围，不是兽医标准、不是饲养目标；
   没有把握的品种不给带子，只显示多宠对比。
   依赖 store.js / site.js / charts.js（曲线样式复用）；时间线页与工作台共用。
   ============================================================ */
/* 体重锚点（克）/ 体长锚点（厘米）：（月龄，下限，上限） */
const GROWTH_REF = {
  leopard_gecko:{w:[[0,3,5],[3,12,20],[6,25,40],[12,45,70],[18,55,85],[24,60,90]],l:[[0,7,9],[6,13,16],[12,17,21],[24,18,23]]},
  fat_tail_gecko:{w:[[0,3,5],[3,12,20],[6,25,40],[12,45,70],[18,55,85],[24,60,90]],l:[[0,7,9],[6,13,16],[12,17,21],[24,18,23]]},
  crested_gecko:{w:[[0,1.5,2.5],[3,5,9],[6,12,22],[12,25,40],[18,30,48],[24,35,55]],l:[[0,6,8],[6,10,13],[12,14,18],[24,16,20]]},
  corn_snake:{w:[[0,6,10],[3,20,40],[6,50,90],[12,130,250],[18,200,350],[24,250,450]],l:[[0,25,35],[6,45,60],[12,65,85],[24,80,110]]},
  king_snake:{w:[[0,6,10],[3,20,40],[6,50,90],[12,130,250],[18,200,350],[24,250,450]],l:[[0,25,35],[6,45,60],[12,65,85],[24,80,110]]},
  ball_python:{w:[[0,50,80],[3,150,250],[6,300,500],[12,700,1200],[18,1000,1600],[24,1300,2000]],l:[[0,35,45],[6,60,75],[12,80,100],[24,100,130]]},
  bearded_dragon:{w:[[0,3,5],[3,50,100],[6,150,280],[12,300,500],[18,350,550],[24,400,600]],l:[[0,10,13],[6,25,32],[12,35,45],[24,40,55]]},
  red_eared_slider:{w:[[0,5,10],[6,30,60],[12,60,120],[24,120,250]],l:[[0,3,4],[12,8,12],[24,12,18]]},
  ranchu_goldfish:{w:[[0,0.5,1],[3,5,12],[6,15,35],[12,40,90],[24,60,120]],l:[[0,2,3],[6,5,8],[12,8,12],[24,10,15]]},
  chilean_rose_tarantula:{w:[[0,0.5,1],[6,2,5],[12,5,12],[24,10,25]],l:[[0,2,3],[12,6,10],[24,10,15]]},
  dubian_millipede:{w:[[0,0.5,1],[6,2,4],[12,3,6],[24,4,8]],l:[[0,3,5],[12,8,12],[24,10,15]]},
  less_spined_centipede:{w:[[0,0.5,1],[6,2,4],[12,3,6],[24,4,8]],l:[[0,3,5],[12,8,12],[24,10,15]]}
};
const INS_COLORS=["#D0632C","#4E7C33","#3E6B8E","#8A5FA0","#B8860B","#A8451C"];
let insSpecies=null;

function refBandAt(anchors,age){
  if(!anchors||!anchors.length) return null;
  if(age<=anchors[0][0]) return [anchors[0][1],anchors[0][2]];
  const last=anchors[anchors.length-1];
  if(age>=last[0]) return [last[1],last[2]];
  for(let i=0;i<anchors.length-1;i++){
    const a=anchors[i], b=anchors[i+1];
    if(age>=a[0]&&age<=b[0]){ const k=(age-a[0])/Math.max(0.001,b[0]-a[0]); return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]; }
  }
  return [last[1],last[2]];
}
/* 某次记录时的月龄 = 登记时月龄 + 登记日到记录日的月数 */
function ageMonthsAt(pet,dateStr){
  return (pet.ageMonths||0)+monthDiff(dateStr,pet.createdAt||todayStr());
}
/* 生长预警（与 App GrowthAlert.all 一致）：相邻两次称重掉 5% 以上且 ≥1g；连续拒食 ≥2 次 */
function growthAlerts(){
  const out=[];
  for(const p of activePets()){
    const ws=weightSeries(p.id);
    for(let i=1;i<ws.length;i++){
      const prev=ws[i-1].value, cur=ws[i].value;
      if(prev>0&&cur<prev*0.95&&(prev-cur)>=1) out.push({kind:"drop",pet:p,from:prev,to:cur,date:ws[i].date});
    }
    const feedings=petEvents(p.id).filter(e=>e.type==="feeding").sort((a,b)=>a.date>b.date?-1:1);
    let streak=0;
    for(const f of feedings){ if(f.refused) streak++; else break; }
    if(streak>=2) out.push({kind:"refusal",pet:p,count:streak});
  }
  return out;
}
/* 多宠对比图：横轴月龄，纵轴数值；有参考带时画阴影带 */
function compareChartHTML(pets,kind,refAnchors){
  const fv=v=>kind==="weight"?fmtWeight(v):fmtLength(v);
  const unit=kind==="weight"?uWeight():uLength();
  const series=pets.map(p=>{
    const evs=(kind==="weight"?weightSeries(p.id):lengthSeries(p.id));
    return {pet:p,pts:evs.map(e=>({age:ageMonthsAt(p,e.date),v:e.value}))};
  }).filter(s=>s.pts.length);
  if(!series.length) return `<div class="empty" style="padding:24px"><p>${esc(t("ins.noData"))}</p></div>`;
  let maxAge=0, vals=[];
  series.forEach(s=>s.pts.forEach(pt=>{ if(pt.age>maxAge)maxAge=pt.age; vals.push(pt.v); }));
  let bandPts=null;
  if(refAnchors){
    const refMax=refAnchors[refAnchors.length-1][0];
    if(refMax>maxAge)maxAge=refMax;
    bandPts=[];
    for(let a=0;a<=maxAge;a+=Math.max(1,Math.round(maxAge/24))){
      const b=refBandAt(refAnchors,a);
      if(b) bandPts.push({age:a,low:b[0],high:b[1]});
    }
    const last=refBandAt(refAnchors,maxAge);
    if(last) bandPts.push({age:maxAge,low:last[0],high:last[1]});
    bandPts.forEach(bp=>{ vals.push(bp.low,bp.high); });
  }
  maxAge=Math.max(maxAge,1);
  let vmin=Math.min(...vals), vmax=Math.max(...vals);
  if(vmin===vmax){ vmin-=1; vmax+=1; }
  const padY=(vmax-vmin)*0.12; vmin-=padY; vmax+=padY;
  if(vmin<0) vmin=0; /* 体重/体长都是非负量，轴不画负数 */
  const X=age=>70+(age/maxAge)*550;
  const Y=v=>180-((v-vmin)/(vmax-vmin))*160;
  let bandSVG="";
  if(bandPts&&bandPts.length>1){
    const top=bandPts.map(bp=>X(bp.age).toFixed(1)+","+Y(bp.high).toFixed(1)).join(" ");
    const bot=bandPts.slice().reverse().map(bp=>X(bp.age).toFixed(1)+","+Y(bp.low).toFixed(1)).join(" ");
    bandSVG=`<polygon points="${top} ${bot}" fill="rgba(78,124,51,0.14)"/>`;
  }
  const lines=series.map((s,i)=>{
    const col=INS_COLORS[i%INS_COLORS.length];
    const line=s.pts.map(pt=>X(pt.age).toFixed(1)+","+Y(pt.v).toFixed(1)).join(" ");
    const dots=s.pts.map(pt=>`<circle cx="${X(pt.age).toFixed(1)}" cy="${Y(pt.v).toFixed(1)}" r="3.5" fill="${col}"/>`).join("");
    return (s.pts.length>1?`<polyline points="${line}" fill="none" stroke="${col}" stroke-width="2"/>`:"")+dots;
  }).join("");
  const legend=series.map((s,i)=>`<span class="ins-legend-item"><i style="background:${INS_COLORS[i%INS_COLORS.length]}"></i>${esc(s.pet.name)}</span>`).join("");
  const yTicks=[0,0.5,1].map(f=>{
    const v=vmin+(vmax-vmin)*f;
    return `<text x="64" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" font-size="11" fill="#8A9285">${fv(v)}</text>`;
  }).join("");
  return `<div class="ins-chart">
    <div class="ins-legend">${legend}</div>
    <svg viewBox="0 0 640 200" preserveAspectRatio="xMidYMid meet" style="width:100%;height:180px" role="img" aria-label="${esc(t(kind==="weight"?"ins.weightCmp":"ins.lengthCmp"))}">
      ${bandSVG}${lines}${yTicks}
      <text x="620" y="196" text-anchor="end" font-size="11" fill="#8A9285">${esc(isEn()?"age (months)":"月龄")}</text>
    </svg>
    <div class="ins-unit">${esc(unit)}</div>
  </div>`;
}
function lockCardHTML(title,lede,bullets,foot,unlockKey){
  return `<section class="tl-block lock-block" aria-label="${esc(t(title))}">
    <div class="tb-head"><h2 class="t-panel">${esc(t(title))}</h2></div>
    <p class="sub" style="margin-bottom:12px">${esc(t(lede))}</p>
    <div class="pro-block"><ul>${bullets.map(b=>`<li>${esc(t(b))}</li>`).join("")}</ul></div>
    <button class="btn btn-primary" data-ins-unlock>${esc(t(unlockKey))}</button>
    <p class="pro-note">${esc(t(foot))}</p>
  </section>`;
}
function renderInsights(slotSel){
  const slot=$(slotSel||"#tl-insights-slot");
  if(!slot) return;
  if(!state.pro){
    slot.innerHTML=lockCardHTML("ins.title","ins.lede",["ins.band1","ins.band2","ins.band3"],"ins.foot","ins.unlock");
    const un=slot.querySelector("[data-ins-unlock]");
    if(un) un.addEventListener("click",()=>{ if(typeof openProPurchaseModal==="function") openProPurchaseModal(); });
    return;
  }
  const pets=activePets();
  if(!pets.length){ slot.innerHTML=`<section class="tl-block"><div class="tb-head"><h2 class="t-panel">${esc(t("ins.title"))}</h2></div><p class="sub">${esc(t("ins.noPets"))}</p></section>`; return; }
  const species=[];
  for(const p of pets){ if(!species.includes(p.species)) species.push(p.species); }
  species.sort((a,b)=>SPECIES.findIndex(s=>s.key===a)-SPECIES.findIndex(s=>s.key===b));
  if(!species.includes(insSpecies)) insSpecies=species[0];
  const alerts=growthAlerts();
  const spPets=pets.filter(p=>p.species===insSpecies);
  const ref=GROWTH_REF[insSpecies]||null;
  slot.innerHTML=`
  <section class="tl-block" aria-label="${esc(t("ins.title"))}">
    <div class="tb-head"><h2 class="t-panel">${esc(t("ins.title"))}</h2><span class="lbl">Pro</span></div>
    <div class="ins-alerts">
      <div class="tb-head"><h3 class="t-panel" style="font-size:15px">${esc(t("ins.alertTitle"))}</h3></div>
      ${alerts.length?alerts.map(a=>a.kind==="drop"
        ?`<div class="ins-alert"><b>${esc(t("ins.weightDrop",{name:a.pet.name,a:fmtWeight(a.from)+" "+uWeight(),b:fmtWeight(a.to)+" "+uWeight()}))}</b><p class="sub">${esc(t("ins.weightDropD",{date:dateDisp(a.date)}))}</p></div>`
        :`<div class="ins-alert"><b>${esc(t("ins.refusal",{name:a.pet.name,n:a.count}))}</b><p class="sub">${esc(t("ins.refusalD"))}</p></div>`).join("")
      :`<p class="sub">${esc(t("ins.noAlert"))}</p>`}
    </div>
    <div class="tl-chips" role="group" aria-label="${esc(t("ins.species"))}" style="margin:16px 0 4px">
      ${species.map(sp=>`<button class="chip ${sp===insSpecies?"on":""}" data-ins-sp="${sp}" aria-pressed="${sp===insSpecies}">${esc(spName(sp))}</button>`).join("")}
    </div>
    <div class="tb-head" style="margin-top:16px"><h3 class="t-panel" style="font-size:15px">${esc(t("ins.weightCmp"))}</h3></div>
    ${compareChartHTML(spPets,"weight",ref?ref.w:null)}
    <div class="tb-head" style="margin-top:16px"><h3 class="t-panel" style="font-size:15px">${esc(t("ins.lengthCmp"))}</h3></div>
    ${compareChartHTML(spPets,"length",ref?ref.l:null)}
    <p class="sub weak" style="margin-top:8px">${esc(ref?t("ins.bandNote"):t("ins.noBand"))}</p>
  </section>`;
  slot.querySelectorAll("[data-ins-sp]").forEach(b=>b.addEventListener("click",()=>{ insSpecies=b.dataset.insSp; renderInsights(slotSel); }));
}
