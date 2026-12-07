"use strict";
/* ============================================================
   My Reptile Care · breeding.js — 繁育视图渲染与表单（官网繁育页与桌面工作台共用）
   依赖 store.js / site.js（先加载）；逻辑自 breeding.html 原样抽出
   页面各自提供 #br-slot 容器并调用 renderBreeding()
   ============================================================ */
function eggSVG(status,kind){
  if(kind==="scorpion"){
    const d="M10 8.6c1.9 0 3.2 1.3 3.2 3.2S11.9 15 10 15s-3.2-1.3-3.2-3.2S8.1 8.6 10 8.6z";
    const limbs='<path d="M7.2 10.2 4.6 8.8M7 12.4l-2.8.6M12.8 10.2l2.6-1.4M13 12.4l2.8.6M10 8.6V6.4M10 6.4 8.4 4.6M10 6.4l1.6-1.8M8.6 14.6l-1.2 2.4M11.4 14.6l1.2 2.4" fill="none" stroke-width="1.2" stroke-linecap="round"/>';
    if(status==="hatched") return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><g stroke="#4E7C33"><path d="${d}" fill="#4E7C33" stroke-width="1.2"/>${limbs}</g></svg>`;
    if(status==="incubating") return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><g stroke="#D0632C"><path d="${d}" fill="none" stroke-width="1.5"/>${limbs}</g></svg>`;
    return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><g stroke="rgba(26,33,28,0.35)"><path d="${d}" fill="rgba(26,33,28,0.18)" stroke-width="1.2"/>${limbs}</g></svg>`;
  }
  const d="M10 2.5c3 0 5.5 4.4 5.5 8.5a5.5 5.5 0 0 1-11 0c0-4.1 2.5-8.5 5.5-8.5z";
  if(status==="incubating") return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="#D0632C" stroke-width="1.5"/></svg>`;
  if(status==="hatched") return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="#4E7C33"/></svg>`;
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="rgba(26,33,28,0.18)"/></svg>`;
}
function eggStatusName(st,vivi){ return t(vivi?("egg.v"+st.charAt(0).toUpperCase()+st.slice(1)):("egg."+st)); }
function pairPartnerHTML(pair){
  const a=petById(pair.aPetId), b=petById(pair.bPetId);
  const solo=!!pair.aPetId&&!pair.bPetId&&!!a;
  const fallbackH=speciesAvatarHTML(a?a.species:(b?b.species:pairSpecies(pair)),44,(pair.label||t("common.external")));
  const aH=a?avatarHTML(a,44):fallbackH;
  const bH=solo?"":(b?avatarHTML(b,44):fallbackH);
  const aN=a?esc(a.name):(pair.label?esc(pair.label):esc(t("common.external")));
  const bN=b?esc(b.name):(pair.label?esc(pair.label):esc(t("common.external")));
  const ext=(!a||!b)?`<span class="lbl" style="color:var(--accent)">${esc(t("br.external"))}</span>`:"";
  return {aH,bH,aN,bN,ext,solo};
}
function renderBreeding(slotSel){
  const slot=($(slotSel||"#br-slot")||$("#wb-br-slot"));
  if(!state.pro){
    slot.innerHTML=`<div class="lock-card">
      <h2 class="t-panel">${esc(t("br.lockTitle"))}</h2>
      <p class="sub">${esc(t("br.lockLede"))}</p>
      <div class="pro-block"><ul><li>${esc(t("br.lock1"))}</li><li>${esc(t("br.lock2"))}</li><li>${esc(t("br.lock3"))}</li><li>${esc(t("br.lock4"))}</li></ul></div>
      <button class="btn btn-primary" id="br-unlock">${esc(t("br.unlock"))}</button>
      <p class="pro-note">${esc(t("br.lockFoot"))}</p>
    </div>`;
    const un=slot.querySelector("#br-unlock");
    if(un) un.addEventListener("click",()=>{ if(typeof openProPurchaseModal==="function") openProPurchaseModal(); });
    bindAddPairGate();
    repairAvatars();
    return;
  }
  const cards=state.pairs.map(pair=>{
    const {aH,bH,aN,bN,ext,solo}=pairPartnerHTML(pair);
    const c=pairCounts(pair);
    const spKey=pairSpecies(pair);
    const vivi=isViviparous(spKey);
    const arthro=isArthro(spKey);
    const young=t(vivi?"br.youngKind":"br.eggKind");
    const unitWord=t(vivi?"br.youngUnit":"br.eggsUnit");
    const incDays=incubationDays(spKey);
    const spSub=vivi?`${esc(spName(spKey))} · ${esc(t("br.viviRef",{d:GESTATION_DAYS[spKey],sp:spName(spKey)}))}`
      :arthro?esc(t("br.arthroSub",{sp:spName(spKey),d:incDays}))
      :esc(t("br.normSub",{sp:spName(spKey),d:incDays}));
    let hatchTxt,hatchDone=false;
    if(vivi){
      const pending=c.eggs-c.hatched;
      if(pending>0){ hatchTxt=t("br.viviPending",{n:pending}); }
      else { hatchTxt=t("br.viviDone"); hatchDone=true; }
    } else if(c.incubating.length){
      const etas=c.incubating.map(({cl})=>clutchEta(pair,cl));
      const nearest=etas.reduce((a,b)=>a.left<b.left?a:b);
      hatchTxt=nearest.left>=0?t("br.hatchIn",{n:nearest.left}):t("br.hatchOver",{n:-nearest.left});
    } else { hatchTxt=t("br.done"); hatchDone=true; }
    const clutches=pair.clutches.map((cl,ci)=>{
      const eta=clutchEta(pair,cl);
      const hasInc=cl.eggs.some(e=>e.status==="incubating");
      const incInput=arthro&&!vivi?`<label class="cl-inc">${esc(t("br.incubDays"))}<input class="inp" type="number" min="1" max="365" step="1" inputmode="numeric" data-inc-days="${pair.id}:${cl.id}" value="${clutchDays(pair,cl)}" aria-label="${esc(t("br.incubAria",{n:ci+1}))}">${esc(t("br.daysSuffix"))}</label>`:"";
      const etaLine=vivi?`<span class="weak" style="font-size:13px">${esc(t("br.viviRef",{d:GESTATION_DAYS[spKey],sp:spName(spKey)}))}</span>`
        :`<div class="cl-eta ${hasInc?"":"done"}">${esc(hasInc?(eta.left>=0?t("br.etaIn",{date:dateDisp(eta.expected),n:eta.left}):t("br.etaOver",{date:dateDisp(eta.expected),n:-eta.left})):t("br.done"))}</div>`;
      const refNote=arthro&&!vivi?`<p class="sub weak" style="font-size:13px;margin-top:4px">${esc(t("br.arthroRef",{sp:spName(spKey),d:incDays}))}</p>`:"";
      return `<div class="clutch">
        <div class="cl-head"><span class="cl-title">${esc(t("br.clutch",{n:ci+1}))}</span><span>${esc(t(vivi?"br.birth":"br.laid"))} <span class="num">${dateDisp(cl.laidDate)}</span></span><span><span class="num">${cl.eggs.length}</span> ${esc(unitWord)}</span>${incInput}
          <button class="btn btn-text muted cl-del" data-del-clutch="${pair.id}:${cl.id}">${esc(t("common.delete"))}</button></div>
        <div class="eggs">${cl.eggs.map(eg=>`<button class="egg-btn" data-egg="${pair.id}:${cl.id}:${eg.id}" aria-label="${esc(t("br.eggAria",{kind:young,status:eggStatusName(eg.status,vivi)}))}" title="${esc(eggStatusName(eg.status,vivi)+(eg.hatchDate?" · "+dateDisp(eg.hatchDate):""))}">${eggSVG(eg.status,vivi?"scorpion":null)}</button>`).join("")}</div>
        ${etaLine}${refNote}
      </div>`;
    }).join("");
    const namesLabel=aN+(solo?"":" × "+bN);
    return `<article class="pair-card" data-pair-id="${pair.id}" aria-label="${esc(t("br.pairAria",{names:namesLabel}))}">
      <div class="pc-head">${aH}${solo?"":`<span class="pc-x" aria-hidden="true">×</span>${bH}`}
        <div class="pc-pairnames"><b>${aN}${solo?"":" × "+bN}</b> ${ext}<div class="sub">${spSub}</div></div>
        <div class="pc-meta">${esc(t("br.mateDate"))} <span class="num">${dateDisp(pair.mateDate)}</span><br>
          <button class="btn btn-text muted" data-edit-pair="${pair.id}">${esc(t("common.edit"))}</button><button class="btn btn-text danger" data-del-pair="${pair.id}">${esc(t("common.delete"))}</button></div>
      </div>
      <div class="pc-stats"><span class="ps-count">${esc(t("br.clutches",{n:c.clutches}))} · ${esc(t(vivi?"br.young":"br.eggs",{n:c.eggs}))} · ${esc(t(vivi?"br.dropped":"br.hatched",{n:c.hatched}))}</span>
        <span class="ps-hatch ${hatchDone?"done":""}">${esc(hatchTxt)}</span></div>
      ${clutches}
      <button class="btn btn-text" data-add-clutch="${pair.id}">${esc(t("br.addClutch"))}</button>
    </article>`;
  }).join("");
  ($(slotSel||"#br-slot")||$("#wb-br-slot")).innerHTML=state.pairs.length?cards:`<div class="empty"><p>${esc(t("br.empty"))}</p><button class="btn btn-primary" data-add-pair>${icon("plus",18)}${esc(t("br.addPair"))}</button></div>`;
  bindBreeding();
  repairAvatars();
}
function bindAddPairGate(){
  document.querySelectorAll("[data-add-pair]").forEach(b=>{ if(!b.dataset.bound){ b.dataset.bound="1"; b.addEventListener("click",()=>{
    if(!state.pro){ if(typeof openProPurchaseModal==="function") openProPurchaseModal(); return; }
    pairFormModal(null);
  }); } });
}
function bindBreeding(){
  bindAddPairGate();
  document.querySelectorAll("[data-edit-pair]").forEach(b=>b.addEventListener("click",()=>pairFormModal(state.pairs.find(p=>p.id===b.dataset.editPair))));
  document.querySelectorAll("[data-del-pair]").forEach(b=>b.addEventListener("click",()=>{
    const pair=state.pairs.find(p=>p.id===b.dataset.delPair);
    const c=pairCounts(pair);
    confirmModal({title:t("br.delPairTitle"),body:esc(t("br.delPairBody",{c:c.clutches,e:c.eggs,unit:t(isViviparous(pairSpecies(pair))?"br.unitYoungFull":"br.unitEggsFull")})),confirmText:t("common.delete"),onConfirm:()=>{
      state.pairs=state.pairs.filter(p=>p.id!==pair.id); save(); toast(t("br.pairDeleted"),"warn"); rerender();
    }});
  }));
  document.querySelectorAll("[data-del-clutch]").forEach(b=>b.addEventListener("click",()=>{
    const [pid,cid]=b.dataset.delClutch.split(":");
    const pair=state.pairs.find(p=>p.id===pid); const cl=pair.clutches.find(c=>c.id===cid);
    confirmModal({title:t("br.delClutchTitle"),body:esc(t("br.delClutchBody",{n:cl.eggs.length,unit:t(isViviparous(pairSpecies(pair))?"br.unitYoungFull":"br.unitEggsFull")})),confirmText:t("common.delete"),onConfirm:()=>{
      pair.clutches=pair.clutches.filter(c=>c.id!==cid); save(); toast(t("br.clutchDeleted"),"warn"); rerender();
    }});
  }));
  document.querySelectorAll("[data-egg]").forEach(b=>b.addEventListener("click",()=>{
    const [pid,cid,eid]=b.dataset.egg.split(":");
    eggMenu(pid,cid,eid);
  }));
  document.querySelectorAll("[data-add-clutch]").forEach(b=>b.addEventListener("click",()=>clutchFormModal(b.dataset.addClutch)));
  document.querySelectorAll("[data-inc-days]").forEach(inp=>inp.addEventListener("change",()=>{
    const [pid,cid]=inp.dataset.incDays.split(":");
    const pair=state.pairs.find(p=>p.id===pid); const cl=pair&&pair.clutches.find(c=>c.id===cid);
    if(!cl) return;
    const n=Math.round(Number(inp.value));
    if(!Number.isFinite(n)||n<1||n>365){ toast(t("br.incRange"),"warn"); inp.value=clutchDays(pair,cl); return; }
    cl.incDays=n; save(); toast(t("br.incChanged",{n}),"ok"); rerender();
  }));
}
function eggMenu(pid,cid,eid){
  const pair=state.pairs.find(p=>p.id===pid);
  const cl=pair.clutches.find(c=>c.id===cid);
  const eg=cl.eggs.find(e=>e.id===eid);
  const vivi=isViviparous(pairSpecies(pair));
  const kind=vivi?"scorpion":null;
  const S={incubating:eggStatusName("incubating",vivi),hatched:eggStatusName("hatched",vivi),infertile:eggStatusName("infertile",vivi)};
  const m=openModal(`<h3>${esc(t(vivi?"br.youngMenuTitle":"br.eggMenuTitle"))}</h3><p class="sub" style="margin-bottom:12px">${esc(t("br.current",{s:S[eg.status]}))}</p>
    <div class="egg-menu">
      <button data-s="incubating">${eggSVG("incubating",kind)}${esc(S.incubating)}</button>
      <button data-s="hatched">${eggSVG("hatched",kind)}${esc(S.hatched)}</button>
      <button data-s="infertile">${eggSVG("infertile",kind)}${esc(S.infertile)}</button>
    </div>`);
  m.querySelectorAll("[data-s]").forEach(b=>b.addEventListener("click",()=>{
    const s=b.dataset.s;
    if(s==="hatched"){
      closeModal();
      const mm=openModal(`<h3>${esc(t(vivi?"br.markDropped":"br.markHatched"))}</h3>
        <form id="hatch-form"><div class="field"><label for="hf-date">${esc(t(vivi?"br.dropDate":"br.hatchDate"))}</label><input class="inp" type="date" id="hf-date" value="${todayStr()}" max="${todayStr()}" min="${cl.laidDate}"><span class="ferr">${esc(t(vivi?"br.birthDateErr":"br.hatchDateErr"))}</span></div>
        <div class="m-actions"><button type="button" class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button type="submit" class="btn btn-primary" id="hf-ok">${esc(t("common.confirm"))}</button></div></form>`);
      const di=mm.querySelector("#hf-date"), ok=mm.querySelector("#hf-ok");
      const val=()=>{ const good=di.value&&di.value<=todayStr()&&di.value>=cl.laidDate; di.closest(".field").classList.toggle("bad",!good); ok.disabled=!good; return good; };
      di.addEventListener("input",val); val();
      mm.querySelector("#hatch-form").addEventListener("submit",e=>{
        e.preventDefault(); if(!val())return;
        eg.status="hatched"; eg.hatchDate=di.value; save(); closeModal(); toast(t(vivi?"br.markedDrop":"br.markedHatch"),"ok"); rerender();
      });
    } else {
      eg.status=s; eg.hatchDate=null; save(); closeModal(); toast(t("br.marked",{s:S[s]}),"ok"); rerender();
    }
  }));
}
function pairFormModal(existing){
  const isEdit=!!existing;
  const pets=activePets();
  if(!pets.length&&!isEdit){ toast(t("br.addFirst"),"warn"); return; }
  const p=existing||{aPetId:pets[0]?.id,bPetId:"",mateDate:todayStr(),label:""};
  const m=openModal(`<h3>${esc(t(isEdit?"br.editPair":"br.addPair"))}</h3>
  <form id="pair-form" novalidate>
    <div class="field"><label for="pr-a">${esc(t("br.pairA"))}</label><select class="inp" id="pr-a">${pets.map(x=>`<option value="${x.id}" ${x.id===p.aPetId?"selected":""}>${esc(x.name)} · ${esc(spName(x.species))}</option>`).join("")}</select></div>
    <div class="field"><label for="pr-b">${esc(t("br.pairB"))}</label><select class="inp" id="pr-b"><option value="">${esc(t("br.extOption"))}</option>${pets.map(x=>`<option value="${x.id}" ${x.id===p.bPetId?"selected":""}>${esc(x.name)} · ${esc(spName(x.species))}</option>`).join("")}</select></div>
    <div class="field" data-ext-field style="display:none"><label for="pr-label">${esc(t("br.extName"))}</label><input class="inp" id="pr-label" maxlength="12" value="${esc(p.label||"")}" placeholder="${esc(t("br.extPh"))}"><span class="ferr">${esc(t("br.extNameErr"))}</span></div>
    <div class="field"><label for="pr-date">${esc(t("br.mateDateLabel"))}</label><input class="inp" type="date" id="pr-date" value="${p.mateDate}" max="${todayStr()}"><span class="ferr">${esc(t("ev.dateErr"))}</span></div>
    <div class="m-actions"><button type="button" class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button type="submit" class="btn btn-primary" id="pr-ok">${esc(t(isEdit?"common.save":"common.add"))}</button></div>
  </form>`);
  const aI=m.querySelector("#pr-a"), bI=m.querySelector("#pr-b"), lI=m.querySelector("#pr-label"), dI=m.querySelector("#pr-date"), ok=m.querySelector("#pr-ok");
  const ef=m.querySelector("[data-ext-field]");
  function sync(){ ef.style.display=bI.value?"none":""; }
  bI.addEventListener("change",()=>{sync();val(false);}); sync();
  function val(show){
    let good=true;
    const lBad=!bI.value&&!lI.value.trim(); lI.closest(".field").classList.toggle("bad",show&&lBad); if(lBad)good=false;
    const dBad=!dI.value||dI.value>todayStr(); dI.closest(".field").classList.toggle("bad",show&&dBad); if(dBad)good=false;
    const sameBad=bI.value&&bI.value===aI.value; if(sameBad)good=false;
    ok.disabled=!good; return good;
  }
  m.querySelector("#pair-form").addEventListener("input",()=>val(true));
  val(false);
  m.querySelector("#pair-form").addEventListener("submit",e=>{
    e.preventDefault(); if(!val(true))return;
    const data={aPetId:aI.value,bPetId:bI.value||null,label:bI.value?"":lI.value.trim(),mateDate:dI.value};
    if(isEdit){ Object.assign(existing,data); toast(t("br.pairSaved"),"ok"); }
    else{ state.pairs.push(Object.assign({id:uid("pair"),clutches:[]},data)); toast(t("br.pairAdded"),"ok"); }
    save(); closeModal(); rerender();
  });
}
function clutchFormModal(pid){
  const pair=state.pairs.find(p=>p.id===pid);
  const spKey=pairSpecies(pair);
  const days=incubationDays(spKey);
  const arthro=isArthro(spKey), vivi=isViviparous(spKey);
  const nLabel=t(vivi?"br.youngCount":"br.eggCount");
  const note=vivi?t("br.viviRef",{d:GESTATION_DAYS[spKey],sp:spName(spKey)})
    :arthro?t("br.arthroRef",{sp:spName(spKey),d:days})
    :t("br.normRef",{sp:spName(spKey),d:days});
  const m=openModal(`<h3>${esc(t("br.addClutchTitle"))}</h3>
  <form id="cl-form" novalidate>
    <div class="field"><label for="cl-date">${esc(t(vivi?"br.birthDate":"br.laidDate"))} *</label><input class="inp" type="date" id="cl-date" value="${todayStr()}" max="${todayStr()}"><span class="ferr">${esc(t("ev.dateErr"))}</span></div>
    ${arthro&&!vivi?`<div class="field"><label for="cl-inc">${esc(t("br.incLabel",{d:days}))}</label><input class="inp" type="number" id="cl-inc" min="1" max="365" step="1" value="${days}" inputmode="numeric"><span class="ferr">${esc(t("br.incErr"))}</span></div>`:""}
    <div class="field"><label for="cl-n">${esc(t("br.countLabel",{label:nLabel}))}</label><input class="inp" type="number" id="cl-n" min="1" max="30" step="1" value="4" inputmode="numeric"><span class="ferr">${esc(t("br.countErr"))}</span></div>
    <p class="sub ${arthro?"weak":""}" style="${arthro?"font-size:13px":""}">${esc(note)}</p>
    <div class="m-actions"><button type="button" class="btn btn-outline" data-mclose>${esc(t("common.cancel"))}</button><button type="submit" class="btn btn-primary" id="cl-ok">${esc(t("common.add"))}</button></div>
  </form>`);
  const dI=m.querySelector("#cl-date"), nI=m.querySelector("#cl-n"), incI=m.querySelector("#cl-inc"), ok=m.querySelector("#cl-ok");
  function val(show){
    let good=true;
    const dBad=!dI.value||dI.value>todayStr(); dI.closest(".field").classList.toggle("bad",show&&dBad); if(dBad)good=false;
    const n=Number(nI.value); const nBad=!Number.isInteger(n)||n<1||n>30; nI.closest(".field").classList.toggle("bad",show&&nBad); if(nBad)good=false;
    if(incI){ const dn=Number(incI.value); const iBad=!Number.isInteger(dn)||dn<1||dn>365; incI.closest(".field").classList.toggle("bad",show&&iBad); if(iBad)good=false; }
    ok.disabled=!good; return good;
  }
  m.querySelector("#cl-form").addEventListener("input",()=>val(true)); val(false);
  m.querySelector("#cl-form").addEventListener("submit",e=>{
    e.preventDefault(); if(!val(true))return;
    const n=Number(nI.value);
    const cl={id:uid("cl"),laidDate:dI.value,eggs:Array.from({length:n},()=>({id:uid("egg"),status:"incubating",hatchDate:null}))};
    if(incI) cl.incDays=Number(incI.value);
    pair.clutches.push(cl);
    save(); closeModal(); toast(t("br.clutchAdded",{n,unit:t(vivi?"br.youngUnit":"br.eggsUnit")}),"ok"); rerender();
  });
}
