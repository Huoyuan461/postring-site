"use strict";
/* ============================================================
   My Reptile Care · pay.js — 网页版 Pro 购买（PayPal / 支付宝）
   后端：手账后端 /api/pay/reptile（pixskill.online/journal-api）。
   价格（用户 2026-12-07 亲定）：PayPal $4.99 / 支付宝 ¥18，一次买断。
   与 App 内购互不通用：网页买了只解锁网页版。
   流程：建单 → 跳支付方 → 支付方回跳后端（后端验签/查单确认已付款后发
   激活码）→ 302 回主页 ?license=CODE&unlocked=1 → 本页调 /verify 校验
   激活码 → 写 localStorage 解锁 Pro → 展示激活码提醒保存 → 清掉地址栏参数。
   依赖 site.js（openModal / closeModal / toast / rerender / refreshRails）
   与 store.js（state / save）。各页在 site.js 之后加载本文件。
   ============================================================ */
const PAY_API_BASE = "https://pixskill.online/journal-api/pay/reptile";
const LS_USER_KEY = "mrc.userKey";
const LS_PENDING_ORDER = "mrc.pendingOrder";

function payUserKey(){
  try{
    let k = localStorage.getItem(LS_USER_KEY);
    if(!k){
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
      k = "web-" + hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
      localStorage.setItem(LS_USER_KEY, k);
    }
    return k;
  }catch(e){ return "web-anon"; }
}

/* POST 工具：网络失败时不抛错，返回 { status: 0, body: null }，调用方按失败处理 */
async function payPost(path, body){
  try{
    const r = await fetch(PAY_API_BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    let j = null;
    try{ j = await r.json(); }catch(e){}
    return { status: r.status, body: j };
  }catch(e){
    return { status: 0, body: null };
  }
}

function refreshProUI(){
  try{ if(typeof renderSettings === "function" && document.querySelector("#set-slot, #wb-set-slot")) renderSettings(); }catch(e){}
  try{ if(typeof rerender === "function") rerender(); }catch(e){}
  try{ if(typeof refreshRails === "function") refreshRails(); }catch(e){}
}

function unlockPro(code){
  state.pro = true;
  if(code) state.license = code;
  save();
  refreshProUI();
}

/* 激活码展示弹窗：码 + 保存提醒 + 复制按钮 */
function showLicenseModal(code){
  const m = openModal(`<h3>${esc(t("pay.unlocked"))}</h3>
    <p class="sub">${esc(t("pay.saveCode"))}</p>
    <p style="font-size:20px;letter-spacing:1px;text-align:center;margin:16px 0 4px"><b>${esc(code)}</b></p>
    <div class="m-actions"><button class="btn btn-outline" data-mclose>${esc(t("common.close"))}</button><button class="btn btn-primary" id="pp-copy">${esc(t("pay.copy"))}</button></div>`);
  const cp = m.querySelector("#pp-copy");
  if(cp) cp.addEventListener("click", async ()=>{
    try{ await navigator.clipboard.writeText(code); toast(t("pay.copied"), "ok"); }
    catch(e){
      const ta = document.createElement("textarea");
      ta.value = code; document.body.appendChild(ta); ta.select();
      try{ document.execCommand("copy"); toast(t("pay.copied"), "ok"); }catch(e2){ toast(code, "ok"); }
      document.body.removeChild(ta);
    }
  });
}

/* 购买弹窗：两个支付按钮 + 激活码输入框 */
function openProPurchaseModal(){
  const m = openModal(`<h3>${esc(t("pay.title"))}</h3>
    <p class="sub">${esc(t("pay.sub"))}</p>
    <div class="pro-block"><ul><li>${esc(t("buy.1"))}</li><li>${esc(t("buy.2"))}</li><li>${esc(t("buy.3"))}</li><li>${esc(t("buy.4"))}</li><li>${esc(t("buy.5"))}</li></ul></div>
    <p class="pro-note" style="margin-top:-6px">${esc(t("buy.free"))}</p>
    <div class="m-actions" style="flex-direction:column;align-items:stretch;gap:8px">
      <button class="btn btn-primary" id="pp-paypal">${esc(t("pay.paypal"))}</button>
      <button class="btn btn-primary" id="pp-alipay">${esc(t("pay.alipay"))}</button>
    </div>
    <p class="pro-note">${esc(t("pay.note"))}</p>
    <p class="sub" style="margin-top:14px"><b>${esc(t("pay.haveCode"))}</b></p>
    <div style="display:flex;gap:8px">
      <input class="inp" id="pp-code" placeholder="${esc(t("pay.codePh"))}" autocomplete="off" style="flex:1;min-width:0">
      <button class="btn btn-outline" id="pp-code-go">${esc(t("pay.codeBtn"))}</button>
    </div>
    <p class="sub" id="pp-code-err" style="color:#c0392b;display:none;margin-top:8px"></p>`);
  const ppBtn = m.querySelector("#pp-paypal");
  const aliBtn = m.querySelector("#pp-alipay");
  if(ppBtn) ppBtn.addEventListener("click", ()=>startPurchase("paypal", ppBtn));
  if(aliBtn) aliBtn.addEventListener("click", ()=>startPurchase("alipay", aliBtn));
  const codeInput = m.querySelector("#pp-code");
  const errEl = m.querySelector("#pp-code-err");
  const goBtn = m.querySelector("#pp-code-go");
  const submitCode = async ()=>{
    const code = (codeInput.value || "").trim();
    if(!code){ errEl.textContent = t("pay.codeBad"); errEl.style.display = "block"; return; }
    goBtn.disabled = true;
    const r = await payPost("/verify", { licenseCode: code });
    goBtn.disabled = false;
    if(r.body && r.body.valid){
      unlockPro(r.body.code);
      closeModal();
      toast(t("pay.codeOk"), "ok");
      showLicenseModal(r.body.code);
    }else{
      errEl.textContent = t("pay.codeBad");
      errEl.style.display = "block";
    }
  };
  if(goBtn) goBtn.addEventListener("click", submitCode);
  if(codeInput) codeInput.addEventListener("keydown", e=>{ if(e.key === "Enter"){ e.preventDefault(); submitCode(); } });
}

async function startPurchase(method, btn){
  if(btn) btn.disabled = true;
  try{
    const r = await payPost("/create", { method, userKey: payUserKey() });
    if(r.status !== 200 || !r.body || !(r.body.approveUrl || r.body.payUrl)){
      toast(t("pay.error"), "error");
      if(btn) btn.disabled = false;
      return;
    }
    try{ localStorage.setItem(LS_PENDING_ORDER, r.body.orderId); }catch(e){}
    location.href = r.body.approveUrl || r.body.payUrl;
  }catch(e){
    toast(t("pay.error"), "error");
    if(btn) btn.disabled = false;
  }
}

/* 回跳处理（主页）：?license=CODE&unlocked=1 / ?pay=<reason>。
   license 先校验再清地址栏（校验失败不清，刷新可重试）。 */
async function handlePayReturn(){
  let q;
  try{ q = new URLSearchParams(location.search); }catch(e){ return; }
  const license = q.get("license");
  const pay = q.get("pay");
  const cleanUrl = ()=>{
    try{
      const u = new URL(location.href);
      u.searchParams.delete("license"); u.searchParams.delete("unlocked"); u.searchParams.delete("pay");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }catch(e){}
  };
  if(license && q.get("unlocked") === "1"){
    const r = await payPost("/verify", { licenseCode: license });
    if(r.body && r.body.valid){
      try{ localStorage.removeItem(LS_PENDING_ORDER); }catch(e){}
      unlockPro(r.body.code);
      cleanUrl();
      showLicenseModal(r.body.code);
    }else{
      toast(t("pay.failed"), "error");
    }
    return;
  }
  if(pay){
    cleanUrl();
    if(pay === "cancelled") toast(t("pay.cancelled"), "warn");
    else if(pay === "pending") toast(t("pay.pending"), "warn");
    else toast(t("pay.failed"), "error");
  }
  checkPendingOrder();
}

/* 待付订单兜底：上次建单后没走回跳（关了支付页），回来时查一次状态；
   已付款就地解锁并展示激活码；过期清掉；还在等则留着，下次再查。 */
async function checkPendingOrder(){
  let orderId = null;
  try{ orderId = localStorage.getItem(LS_PENDING_ORDER); }catch(e){}
  if(!orderId) return;
  const r = await payPost("/status", { orderId });
  if(!r.body) return;
  if(r.body.status === "paid" && r.body.licenseCode){
    try{ localStorage.removeItem(LS_PENDING_ORDER); }catch(e){}
    unlockPro(r.body.licenseCode);
    showLicenseModal(r.body.licenseCode);
  }else if(r.body.status === "expired"){
    try{ localStorage.removeItem(LS_PENDING_ORDER); }catch(e){}
  }
}
