"use strict";
/* ============================================================
   My Reptile Care · settings.js — 设置视图渲染与绑定（官网设置页与桌面工作台共用）
   依赖 store.js / site.js（先加载）；逻辑自 settings.html 原样抽出
   页面各自提供 #set-slot 容器并调用 renderSettings()
   ============================================================ */
function stepperHTML(key,val,min,max,label){
  return `<span class="stepper" data-step="${key}" data-min="${min}" data-max="${max}">
    <button type="button" data-d="-1" aria-label="${esc(t("set.stepDec",{label}))}">−</button>
    <input type="number" min="${min}" max="${max}" step="1" value="${val}" inputmode="numeric" aria-label="${esc(label)}">
    <button type="button" data-d="1" aria-label="${esc(t("set.stepInc",{label}))}">+</button></span>`;
}
function envChipHTML(env){
  return `<span class="env-chip ${env.kind}">${env.kind==="ok"?'<span class="dot ok"></span>':""}${env.text}</span>`;
}
function renderSettings(slotSel){
  const target=$(slotSel||"#set-slot")||$("#wb-set-slot");
  if(!target) return;
  const s=state.settings;
  const env=envStatus();
  const n=activePets().length;
  const en=isEn();
  /* 温度滑块：英文档按整℉步进（77–113℉），内部仍按℃存（0.5℃粒度） */
  const tMin=en?cToFTick(25):25, tMax=en?cToFTick(45):45;
  const tVal=en?cToFTick(s.tempCeiling):s.tempCeiling;
  const tFill=((tVal-tMin)/(tMax-tMin)*100).toFixed(0), hFill=((s.humidityFloor-10)/70*100).toFixed(0);
  const envTVal=s.tempCurrent==null||s.tempCurrent===""?"":(en?fmtTemp(s.tempCurrent):s.tempCurrent);
  target.innerHTML=`
  <section class="set-sec" aria-label="${esc(t("set.rail.reminders"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("set.reminders"))}</h2>${en?"":'<span class="lbl">Reminders</span>'}</div>
    <div class="set-row"><div class="sr-txt"><b>${esc(t("set.master"))}</b>${en?"":'<span class="lbl">Enable Reminders</span>'}</div>
      <span class="sr-note">${esc(t("set.masterNote"))}</span>
      <input type="checkbox" role="switch" class="switch" id="sw-master" ${s.remindersMaster?"checked":""} aria-label="${esc(t("set.masterAria"))}"></div>
    <div class="set-row"><input type="checkbox" role="switch" class="switch" id="sw-feeding" ${s.feedingReminder?"checked":""} aria-label="${esc(t("set.feedingAria"))}">
      <div class="sr-txt"><b>${esc(t("set.feeding"))}</b>${en?"":'<span class="lbl">Feeding</span>'}</div>
      <span class="sub">${esc(t("set.every"))}</span>${stepperHTML("feedingIntervalDays",s.feedingIntervalDays,1,30,t("set.feedIntervalAria"))}<span class="sub">${esc(t("set.days"))}</span></div>
    <div class="set-row"><input type="checkbox" role="switch" class="switch" id="sw-water" ${s.waterReminder?"checked":""} aria-label="${esc(t("set.waterAria"))}">
      <div class="sr-txt"><b>${esc(t("set.water"))}</b>${en?"":'<span class="lbl">Water Change</span>'}</div>
      <span class="sub">${esc(t("set.every"))}</span>${stepperHTML("waterIntervalDays",s.waterIntervalDays,1,30,t("set.waterIntervalAria"))}<span class="sub">${esc(t("set.days"))}</span></div>
    <div class="set-row"><input type="checkbox" role="switch" class="switch" id="sw-shed" ${s.shedWatch?"checked":""} aria-label="${esc(t("set.shedAria"))}">
      <div class="sr-txt"><b>${esc(t("set.shed"))}</b>${en?"":'<span class="lbl">Shedding Watch</span>'}</div>
      <span class="sr-note">${esc(t("set.shedNote"))}</span></div>
    <div class="set-row"><input type="checkbox" role="switch" class="switch" id="sw-weigh" ${s.weighReminder?"checked":""} aria-label="${esc(t("set.weighAria"))}">
      <div class="sr-txt"><b>${esc(t("set.weigh"))}</b>${en?"":'<span class="lbl">Weighing</span>'}</div>
      <span class="sub">${esc(t("set.every"))}</span>${stepperHTML("weighIntervalDays",s.weighIntervalDays,1,60,t("set.weighIntervalAria"))}<span class="sub">${esc(t("set.days"))}</span></div>
    <p class="sub" style="margin-top:12px">${esc(t("set.remindNote"))}</p>
  </section>
  <section class="set-sec" aria-label="${esc(t("set.rail.env"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("set.env"))}</h2>${en?"":'<span class="lbl">Environment Thresholds</span>'}</div>
    <div class="slider-block">
      <div class="sb-top"><div><b style="font-weight:500">${esc(t("set.tempCeil"))}</b>${en?"":' <span class="lbl">Temperature Ceiling</span>'}</div><span class="num-big" id="temp-val">${fmtTemp(s.tempCeiling)} <span class="unit" style="font-size:15px">${uTemp()}</span></span></div>
      <input type="range" id="rg-temp" min="${tMin}" max="${tMax}" step="1" value="${tVal}" style="--fill:${tFill}%" aria-label="${esc(t("set.tempAria"))}">
      <div class="sb-scale"><span>${tMin}${uTemp()}</span><span>${tMax}${uTemp()}</span></div>
      ${en?`<p class="sub weak" style="font-size:12px;margin-top:6px">${esc(t("set.tempRounded"))}</p>`:""}
    </div>
    <div class="slider-block">
      <div class="sb-top"><div><b style="font-weight:500">${esc(t("set.humFloor"))}</b>${en?"":' <span class="lbl">Humidity Floor</span>'}</div><span class="num-big" id="hum-val">${s.humidityFloor} <span class="unit" style="font-size:15px">%</span></span></div>
      <input type="range" id="rg-hum" min="10" max="80" step="1" value="${s.humidityFloor}" style="--fill:${hFill}%" aria-label="${esc(t("set.humAria"))}">
      <div class="sb-scale"><span>10%</span><span>80%</span></div>
    </div>
    <div class="env-reads">
      <span class="er-f"><label for="env-t">${esc(t("set.tempNow"))}</label><input class="inp" type="number" id="env-t" value="${envTVal}" inputmode="numeric"> ${uTemp()}</span>
      <span class="er-f"><label for="env-h">${esc(t("set.humNow"))}</label><input class="inp" type="number" id="env-h" value="${s.humidityCurrent==null?"":s.humidityCurrent}" inputmode="numeric"> %</span>
      <span id="env-chip-slot">${envChipHTML(env)}</span>
    </div>
    <div id="env-explain-slot">${env.explains.map(x=>`<p class="env-explain">${esc(x)}</p>`).join("")}</div>
  </section>
  <section class="set-sec" aria-label="${esc(t("set.rail.units"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("set.units"))}</h2>${en?"":'<span class="lbl">Units</span>'}</div>
    <div class="set-row"><div class="sr-txt"><b>${esc(t("set.unitWeight"))}</b></div>
      <div class="radio-row" role="radiogroup" aria-label="${esc(t("set.unitWeight"))}">
        <label class="radio-pill ${(en?"oz":s.unitWeight)===(en?"oz":"g")?"on":""}"><input type="radio" name="uw" value="g" ${(en||s.unitWeight==="g")?"checked":""} ${en?"disabled":""}>${esc(t(en?"set.oz":"set.g"))}</label>
        ${en?"":`<label class="radio-pill ${s.unitWeight==="kg"?"on":""}"><input type="radio" name="uw" value="kg" ${s.unitWeight==="kg"?"checked":""}>千克 (kg)</label>`}
      </div></div>
    <div class="set-row"><div class="sr-txt"><b>${esc(t("set.unitLength"))}</b></div>
      <div class="radio-row" role="radiogroup" aria-label="${esc(t("set.unitLength"))}">
        <label class="radio-pill ${(en||s.unitLength==="cm")?"on":""}"><input type="radio" name="ul" value="cm" ${(en||s.unitLength==="cm")?"checked":""} ${en?"disabled":""}>${esc(t(en?"set.in":"set.cm"))}</label>
        ${en?"":`<label class="radio-pill ${s.unitLength==="mm"?"on":""}"><input type="radio" name="ul" value="mm" ${s.unitLength==="mm"?"checked":""}>毫米 (mm)</label>`}
      </div></div>
    <p class="sub">${esc(t("set.unitNote"))}</p>
  </section>
  <section class="set-sec" id="pro-section" aria-label="${esc(t("set.rail.pro"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("set.pro"))}</h2>${en?"":'<span class="lbl">One-time Purchase</span>'}</div>
    ${state.pro&&state.license?`
      <p style="display:flex;align-items:center;gap:8px"><span class="dot ok"></span>${esc(t("rail.quotaPro"))}</p>
      <p class="sub" style="margin-top:8px">${esc(t("pro.unlockedSub"))}</p>
      <p class="sub" style="margin-top:12px">${esc(t("pay.myCode"))}：<b style="letter-spacing:1px">${esc(state.license)}</b></p>
      <div style="margin-top:12px"><button class="btn btn-text" id="pro-copy">${esc(t("pay.copy"))}</button></div>
      <p class="pro-note">${esc(t("pay.saveCode"))}</p>`
    :state.pro?`
      <p style="display:flex;align-items:center;gap:8px"><span class="dot ok"></span>${esc(t("rail.quotaPro"))}</p>
      <p class="sub" style="margin-top:8px">${esc(t("pro.unlockedSub"))}</p>
      <div style="margin-top:12px"><button class="btn btn-text muted" id="pro-off">${esc(t("set.proOff"))}</button></div>`
    :`
      <p>${esc(t("pets.quotaFree",{limit:FREE_LIMIT,n}))}</p>
      <div class="pro-block"><ul><li>${esc(t("buy.1"))}</li><li>${esc(t("buy.2"))}</li><li>${esc(t("buy.3"))}</li><li>${esc(t("buy.4"))}</li><li>${esc(t("buy.5"))}</li></ul></div>
      <p class="pro-note" style="margin-top:-6px">${esc(t("buy.free"))}</p>
      <button class="btn btn-primary" id="pro-on">${esc(t("form.proUnlock"))}</button>
      <p class="pro-note">${esc(t("form.proNote"))}</p>`}
  </section>
  <section class="set-sec" id="theme-section" aria-label="${esc(t("set.rail.theme"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("theme.title"))}</h2>${en?"":'<span class="lbl">Share Themes</span>'}</div>
    <div class="theme-preview" style="background-image:url('${esc(shareThemeImg(shareTheme()))}')">
      ${(()=>{const fp=activePets()[0]; if(!fp) return `<div class="theme-preview-card"><div><b>${esc(t("theme.preview"))}</b></div></div>`;
        return `<div class="theme-preview-card">${avatarHTML(fp,56)}<div><b>${esc(fp.name)}</b><span class="sub">${esc(spName(fp.species))}</span></div></div>`;})()}
    </div>
    <div class="theme-list">
      ${SHARE_THEMES.map(th=>{const on=shareTheme()===th.id; return `<button type="button" class="theme-row${on?" on":""}" data-theme="${th.id}" aria-pressed="${on}">
        <img class="theme-thumb" src="assets/img/${th.img}" alt="" loading="lazy">
        <span class="theme-txt"><span class="theme-name">${esc(t("theme.name."+th.id))}${th.pro?'<span class="pro-badge">Pro</span>':""}</span>
        <span class="theme-desc">${esc(t("theme.desc."+th.id))}</span></span>
        ${on?'<span class="theme-check" aria-hidden="true">✓</span>':""}
      </button>`;}).join("")}
    </div>
  </section>
  <section class="set-sec" aria-label="${esc(t("set.rail.data"))}">
    <div class="set-head"><h2 class="t-panel">${esc(t("set.data"))}</h2>${en?"":'<span class="lbl">Local Data</span>'}</div>
    <p class="sub">${esc(t("set.dataNote"))}</p>
    <div class="data-ops">
      <button class="btn btn-text" id="data-export">${icon("down",18)}${esc(t("set.export"))}</button>
      <button class="btn btn-text" id="data-import">${icon("up",18)}${esc(t("set.import"))}</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
      <button class="btn btn-text" id="data-extended">${esc(t("set.extended"))}</button>
      <button class="btn btn-text danger" id="data-clear">${esc(t("set.clear"))}</button>
    </div>
    <p class="sub" style="margin-top:12px" id="storage-line">${esc(t("set.storage",{kb:stateSizeKB()}))}</p>
  </section>`;
  bindSettings();
}
function refreshEnvUI(){
  const env=envStatus();
  const cs=$("#env-chip-slot"), es=$("#env-explain-slot");
  if(cs) cs.innerHTML=envChipHTML(env);
  if(es) es.innerHTML=env.explains.map(x=>`<p class="env-explain">${x}</p>`).join("");
  const sz=$("#storage-line"); if(sz) sz.textContent=t("set.storage",{kb:stateSizeKB()});
}
function bindSettings(){
  const s=state.settings;
  const sw=(id,key)=>{ $(id).addEventListener("change",e=>{ s[key]=e.target.checked; save(); refreshEnvUI(); toast(t(e.target.checked?"set.on":"set.off"),"ok"); }); };
  sw("#sw-master","remindersMaster"); sw("#sw-feeding","feedingReminder"); sw("#sw-water","waterReminder"); sw("#sw-shed","shedWatch"); sw("#sw-weigh","weighReminder");
  document.querySelectorAll("[data-step]").forEach(st=>{
    const key=st.dataset.step, min=Number(st.dataset.min), max=Number(st.dataset.max);
    const inp=st.querySelector("input");
    const setVal=nv=>{
      nv=Math.min(max,Math.max(min,nv));
      if(nv===s[key]){ inp.value=s[key]; return; }
      s[key]=nv; save(); inp.value=nv; refreshEnvUI();
    };
    st.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>setVal(s[key]+Number(b.dataset.d))));
    inp.addEventListener("change",()=>{
      const n=Math.round(Number(inp.value));
      if(!Number.isFinite(n)){ inp.value=s[key]; return; }
      setVal(n);
    });
  });
  const rt=$("#rg-temp"), rh=$("#rg-hum");
  rt.addEventListener("input",()=>{
    /* 英文档滑块是℉：换算回℃并按 0.5℃ 粒度落存；中文档仍整℃ */
    const raw=Number(rt.value);
    s.tempCeiling=isEn()?Math.min(45,Math.max(25,Math.round(fToC(raw)*2)/2)):raw;
    save();
    const shown=isEn()?cToFTick(s.tempCeiling):s.tempCeiling;
    const lo=Number(rt.min), hi=Number(rt.max);
    rt.style.setProperty("--fill",((shown-lo)/(hi-lo)*100)+"%");
    $("#temp-val").innerHTML=fmtTemp(s.tempCeiling)+' <span class="unit" style="font-size:15px">'+uTemp()+'</span>';
    refreshEnvUI();
  });
  rh.addEventListener("input",()=>{
    s.humidityFloor=Number(rh.value); save();
    rh.style.setProperty("--fill",((s.humidityFloor-10)/70*100)+"%");
    $("#hum-val").innerHTML=s.humidityFloor+' <span class="unit" style="font-size:15px">%</span>';
    refreshEnvUI();
  });
  const et=$("#env-t"), eh=$("#env-h");
  et.addEventListener("input",()=>{ s.tempCurrent=et.value===""?null:(isEn()?Math.round(fToC(et.value)*2)/2:Number(et.value)); save(); refreshEnvUI(); });
  eh.addEventListener("input",()=>{ s.humidityCurrent=eh.value===""?null:Number(eh.value); save(); refreshEnvUI(); });
  document.querySelectorAll('input[name="uw"]').forEach(r=>r.addEventListener("change",()=>{
    s.unitWeight=r.value; save(); toast(t("set.unitToast"),"warn"); renderSettings();
  }));
  document.querySelectorAll('input[name="ul"]').forEach(r=>r.addEventListener("change",()=>{
    s.unitLength=r.value; save(); toast(t("set.unitToast"),"warn"); renderSettings();
  }));
  const pon=$("#pro-on");
  if(pon) pon.addEventListener("click",()=>{ if(typeof openProPurchaseModal==="function") openProPurchaseModal(); });
  /* 分享主题：免费点 Pro 主题弹购买窗（themeGateModal），Pro 解锁后可选；选中即换雨林场景背景 */
  document.querySelectorAll("[data-theme]").forEach(b=>b.addEventListener("click",()=>{
    const th=shareThemeDef(b.dataset.theme);
    if(th.pro&&!state.pro){ themeGateModal(); return; }
    if(shareTheme()===th.id) return;
    state.settings.shareTheme=th.id; save();
    toast(t("theme.picked",{name:t("theme.name."+th.id)}),"ok");
    renderSettings();
    if(typeof renderRF==="function"){ try{ renderRF(); }catch(e){} }
  }));
  const pcopy=$("#pro-copy");
  if(pcopy) pcopy.addEventListener("click", async ()=>{
    try{ await navigator.clipboard.writeText(state.license); toast(t("pay.copied"),"ok"); }
    catch(e){ toast(state.license,"ok"); }
  });
  const poff=$("#pro-off");
  if(poff) poff.addEventListener("click",()=>{
    state.pro=false; save();
    const n=activePets().length;
    if(n>FREE_LIMIT) toast(t("set.proOver",{n:n-FREE_LIMIT}),"warn");
    else toast(t("set.proRestored"),"ok");
    renderSettings();
  });
  $("#data-export").addEventListener("click",()=>{
    /* JSON 导出保持公制原值；首行以 "_units" 注释键标注单位，导入时被忽略 */
    const out=Object.assign({_units:"metric (g, cm, C) — converted for display only"},state);
    downloadFile("my-reptile-care-backup.json",JSON.stringify(out,null,2),"application/json");
    toast(t("set.exported"),"ok");
  });
  const fi=$("#import-file");
  $("#data-import").addEventListener("click",()=>fi.click());
  fi.addEventListener("change",()=>{
    const f=fi.files[0]; if(!f)return;
    const reader=new FileReader();
    reader.onload=()=>{
      let parsed=null;
      try{ parsed=JSON.parse(reader.result); }catch(e){}
      if(!validState(parsed)){ toast(t("set.importBad"),"error"); fi.value=""; return; }
      confirmModal({title:t("set.importTitle"),body:esc(t("set.importBody",{p:parsed.pets.length,e:parsed.events.length,r:parsed.pairs.length})),confirmText:t("set.importOk"),danger:false,onConfirm:()=>{
        delete parsed._units;
        const keepLang=getLang();
        state=parsed; state.settings=Object.assign(defaultSettings(),state.settings);
        state.settings.lang=keepLang;
        state.pets.forEach(p=>{if(p.archived==null)p.archived=false;});
        save();
        toast(t("set.imported"),"ok"); renderSettings();
      }});
      fi.value="";
    };
    reader.readAsText(f);
  });
  $("#data-extended").addEventListener("click",()=>{
    confirmModal({title:t("set.extTitle"),body:esc(t("set.extBody")),confirmText:t("set.extOk"),danger:false,onConfirm:()=>{
      const keepLang=getLang();
      state=extendSeed(seedBasic()); state.settings.lang=keepLang; save();
      toast(t("set.extDone"),"ok"); renderSettings();
    }});
  });
  $("#data-clear").addEventListener("click",()=>{
    confirmModal({title:t("set.clearTitle"),body:esc(t("set.clearBody")),confirmText:t("set.clear"),inputWord:t("set.clearWord"),onConfirm:()=>{
      state.pets=[]; state.events=[]; state.pairs=[]; state.seeded="cleared"; save();
      toast(t("set.clearDone"),"warn"); renderSettings();
    }});
  });
}
