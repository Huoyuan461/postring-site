"use strict";
/* ============================================================
   My Reptile Care · share.js — canvas 分享图导出器
   输出 1080×1440 PNG（canvas.toBlob + a.click 下载）：
   ① 雨林分享图（当前主题背景 + 全部宠物卡片 + 眼睛水印）
   ② 单宠收藏卡（主题背景 + 单只宠物信息，照 App PetShareCard）
   ③ 时间线生长曲线分享图（体重/体长曲线 + 最新值/近 7 天变化）
   水印：App 同款——眼睛白线稿（eye-mark.png）装进收紧圆角框，
   雨林图放右下角，单宠/时间线图放左下角，180px、距角 48px。
   门禁：雨林主题免费，其余 6 个 Pro 主题先过 themeGateModal。
   图片路径按页面位置拼（assets/img/...），与 store.js 的
   shareThemeImg 一致；canvas 画图等图片 onload 再画。
   依赖：i18n.js → store.js → site.js（先加载）
   ============================================================ */
const SHARE_W = 1080, SHARE_H = 1440;
const SHARE_SANS = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
const SHARE_INK = "#20261F", SHARE_MUTED = "#5B655A";
const SHARE_CARD_FILL = "rgba(255,255,255,0.90)";
const SHARE_CELL_FILL = "#F3EEE1";
const SHARE_EYE = "assets/img/eye-mark.png";

/* ===== 小工具 ===== */
function loadImage(src){
  return new Promise((res,rej)=>{
    const img=new Image();
    img.onload=()=>res(img);
    img.onerror=()=>rej(new Error("image failed: "+src));
    img.src=src;
  });
}
function drawCover(ctx,img,x,y,w,h){
  const s=Math.max(w/img.naturalWidth,h/img.naturalHeight);
  const dw=img.naturalWidth*s, dh=img.naturalHeight*s;
  ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function rr(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function fitFont(ctx,text,maxW,px,weight,family){
  let s=px;
  ctx.font=weight+" "+s+"px "+family;
  while(s>18&&ctx.measureText(text).width>maxW){ s-=2; ctx.font=weight+" "+s+"px "+family; }
  return s;
}
/* 换行：含中文按字断，纯英文按词断（超长词再按字切） */
function wrapLines(ctx,text,maxW){
  const cjk=/[\u4e00-\u9fff]/.test(text);
  const units=cjk?[...text]:text.split(/(\s+)/).filter(Boolean);
  const lines=[]; let cur="";
  for(const u of units){
    if(ctx.measureText(cur+u).width<=maxW){ cur+=u; continue; }
    if(cur) lines.push(cjk?cur:cur.replace(/\s+$/,""));
    if(!cjk&&ctx.measureText(u).width>maxW){
      let rest=u;
      while(rest&&ctx.measureText(rest).width>maxW){
        let k=rest.length;
        while(k>1&&ctx.measureText(rest.slice(0,k)).width>maxW) k--;
        lines.push(rest.slice(0,k)); rest=rest.slice(k);
      }
      cur=rest;
    } else cur=cjk?u:u.replace(/^\s+/,"");
  }
  if(cur) lines.push(cjk?cur:cur.replace(/\s+$/,""));
  return lines;
}
function downloadCanvas(canvas,filename){
  return new Promise((res,rej)=>{
    canvas.toBlob(b=>{
      if(!b){ rej(new Error("toBlob failed")); return; }
      const url=URL.createObjectURL(b);
      const a=document.createElement("a");
      a.href=url; a.download=filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),4000);
      res();
    },"image/png");
  });
}
/* canvas 用得到页面引的 Google Fonts（Noto Sans SC）；等一会儿，超时就用系统字体画 */
async function preloadShareFonts(){
  try{
    await Promise.race([
      Promise.all([
        document.fonts.load('700 68px "Noto Sans SC"'),
        document.fonts.load('700 40px "Noto Sans SC"'),
        document.fonts.load('400 32px "Noto Sans SC"')
      ]),
      new Promise(r=>setTimeout(r,1500))
    ]);
  }catch(e){}
}
/* Pro 主题门禁：免费主题直接放行，Pro 主题且未解锁弹购买窗 */
function shareGateOK(){
  const th=shareThemeDef(shareTheme());
  if(th.pro&&!state.pro){ themeGateModal(); return false; }
  return true;
}
/* 眼睛水印：收紧圆角框（深色半透明）+ 白线眼睛 180px，距角 48px */
function drawWatermark(ctx,eye,trailing){
  const EYE=180, PAD=14, M=48, box=EYE+PAD*2;
  const bx=trailing?SHARE_W-M-box:M, by=SHARE_H-M-box;
  ctx.save();
  ctx.fillStyle="rgba(12,18,12,0.45)";
  rr(ctx,bx,by,box,box,26); ctx.fill();
  ctx.globalAlpha=0.9;
  ctx.drawImage(eye,bx+PAD,by+PAD,EYE,EYE);
  ctx.restore();
}
function safeName(s){
  return String(s||"pet").replace(/[^\w\-\u4e00-\u9fa5]+/g,"-").replace(/-+/g,"-").slice(0,40)||"pet";
}
function petStatLine(p){
  const u=speciesUnits(p.species);
  const w=currentWeight(p), l=currentLength(p);
  let v="—";
  if(u.weight&&w!=null) v=fmtWeight(w)+" "+uWeight();
  else if(l!=null) v=fmtLength(l)+" "+uLength();
  return petAgeMonths(p)+" "+t("unit.months")+" · "+v;
}

/* ===== ① 雨林分享图 ===== */
async function exportRainforest(){
  if(!shareGateOK()) return;
  toast(t("share.downloading"),"ok");
  try{
    await preloadShareFonts();
    const theme=shareTheme();
    const [bg,eye]=await Promise.all([loadImage(shareThemeImg(theme)),loadImage(SHARE_EYE)]);
    const cv=document.createElement("canvas");
    cv.width=SHARE_W; cv.height=SHARE_H;
    const ctx=cv.getContext("2d");
    drawCover(ctx,bg,0,0,SHARE_W,SHARE_H);
    /* 上下压暗，保证标题与卡片区文字可读 */
    let g=ctx.createLinearGradient(0,0,0,320);
    g.addColorStop(0,"rgba(8,14,10,0.55)"); g.addColorStop(1,"rgba(8,14,10,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,SHARE_W,320);
    g=ctx.createLinearGradient(0,640,0,SHARE_H);
    g.addColorStop(0,"rgba(8,14,10,0)"); g.addColorStop(1,"rgba(8,14,10,0.62)");
    ctx.fillStyle=g; ctx.fillRect(0,640,SHARE_W,SHARE_H-640);
    /* 主题小 pill（右上） */
    const pillText=t("share.theme")+" · "+t("theme.name."+theme);
    ctx.font="500 30px "+SHARE_SANS;
    const pw=ctx.measureText(pillText).width+48;
    ctx.fillStyle="rgba(10,16,12,0.55)";
    rr(ctx,SHARE_W-48-pw,56,pw,56,28); ctx.fill();
    ctx.fillStyle="#fff"; ctx.textBaseline="middle";
    ctx.fillText(pillText,SHARE_W-48-pw+24,56+29);
    /* 标题 + 摘要 */
    ctx.textBaseline="alphabetic"; ctx.textAlign="left";
    ctx.font="700 66px "+SHARE_SANS; ctx.fillStyle="#fff";
    ctx.fillText(t("rf.title"),72,150);
    const s=rainforestSummary();
    ctx.font="400 32px "+SHARE_SANS; ctx.fillStyle="rgba(255,255,255,0.92)";
    ctx.fillText(t("rf.count",{n:s.n}),72,205);
    ctx.fillText(t("rf.month",{n:s.month})+" · "+(s.overs?t("rf.over",{n:s.overs}):t("rf.noOver")),72,250);
    /* 宠物卡片：两列，最多 12 只 */
    const all=activePets();
    const pets=all.slice(0,12);
    const y0=330, y1=1180, gap=24;
    if(!pets.length){
      ctx.font="400 32px "+SHARE_SANS; ctx.fillStyle="rgba(255,255,255,0.92)";
      wrapLines(ctx,t("rf.empty"),SHARE_W-144).forEach((ln,i)=>ctx.fillText(ln,72,400+i*46));
    }else{
      const rows=Math.ceil(pets.length/2);
      const cardH=Math.min(168,(y1-y0-(rows-1)*gap)/rows);
      const cardW=(SHARE_W-144-gap)/2;
      const three=cardH>=150;
      pets.forEach((p,i)=>{
        const cx=72+(i%2)*(cardW+gap), cy=y0+Math.floor(i/2)*(cardH+gap);
        ctx.fillStyle=SHARE_CARD_FILL;
        rr(ctx,cx,cy,cardW,cardH,22); ctx.fill();
        /* 喂食状态点（右上） */
        const c=feedStatus(p.id);
        ctx.fillStyle=c.color;
        ctx.beginPath(); ctx.arc(cx+cardW-34,cy+34,9,0,7); ctx.fill();
        ctx.fillStyle=SHARE_INK;
        fitFont(ctx,p.name,cardW-70,38,700,SHARE_SANS);
        ctx.fillText(p.name,cx+22,cy+(three?52:48));
        ctx.fillStyle=SHARE_MUTED;
        if(three){
          fitFont(ctx,spPair(p.species),cardW-44,26,400,SHARE_SANS);
          ctx.fillText(spPair(p.species),cx+22,cy+94);
          ctx.fillText(petStatLine(p),cx+22,cy+132);
        }else{
          fitFont(ctx,petStatLine(p),cardW-44,26,400,SHARE_SANS);
          ctx.fillText(petStatLine(p),cx+22,cy+90);
        }
      });
      if(all.length>12){
        ctx.font="400 28px "+SHARE_SANS; ctx.fillStyle="rgba(255,255,255,0.9)";
        ctx.fillText(t("share.more",{n:all.length-12}),72,1224);
      }
    }
    /* 左下品牌行 + 右下水印（App 雨林图同款：trailing） */
    ctx.font="400 26px "+SHARE_SANS; ctx.fillStyle="rgba(255,255,255,0.8)";
    ctx.fillText(isEn()?"My Reptile Care":"我的爬宠管理 · My Reptile Care",72,1390);
    drawWatermark(ctx,eye,true);
    await downloadCanvas(cv,"my-rainforest-"+theme+"-1080x1440.png");
    toast(t("share.saved"),"ok");
  }catch(e){ console.error(e); toast(t("share.failed"),"error"); }
}

/* ===== ② 单宠收藏卡（照 App PetShareCard） ===== */
async function exportPetCard(pet){
  if(!pet) return;
  if(!shareGateOK()) return;
  toast(t("share.downloading"),"ok");
  try{
    await preloadShareFonts();
    const theme=shareTheme();
    const [bg,eye]=await Promise.all([loadImage(shareThemeImg(theme)),loadImage(SHARE_EYE)]);
    const cv=document.createElement("canvas");
    cv.width=SHARE_W; cv.height=SHARE_H;
    const ctx=cv.getContext("2d");
    drawCover(ctx,bg,0,0,SHARE_W,SHARE_H);
    ctx.fillStyle="rgba(0,0,0,0.22)"; ctx.fillRect(0,0,SHARE_W,SHARE_H);
    const u=speciesUnits(pet.species);
    const w=currentWeight(pet), l=currentLength(pet);
    let lab1, val1;
    if(u.weight&&w!=null){ lab1=t("measure.weight"); val1=fmtWeight(w)+" "+uWeight(); }
    else if(l!=null){ lab1=measureName(u); val1=fmtLength(l)+" "+uLength(); }
    else { lab1=t("measure.weight"); val1="—"; }
    const sexSym=pet.sex==="male"?"♂":pet.sex==="female"?"♀":t("pet.sexUnknown");
    const cells=[
      {lab:lab1, val:val1},
      {lab:t("share.age"), val:petAgeMonths(pet)+" "+t("unit.months")},
      {lab:t("ev.shed"), val:eventCount(pet.id,"shed")+" "+t("unit.shed")},
      {lab:t("share.nextFeed"), val:feedStatus(pet.id).text}
    ];
    /* 卡片：白 0.88、圆角 32，内容高按固定行高算 */
    const cardX=72, cardW=936, pad=44;
    const gridH=2*118+16;
    const cardH=pad+78+14+46+30+gridH+pad;
    const cardY=Math.round((SHARE_H-cardH)/2);
    ctx.fillStyle="rgba(255,255,255,0.88)";
    rr(ctx,cardX,cardY,cardW,cardH,32); ctx.fill();
    let y=cardY+pad;
    ctx.textAlign="left"; ctx.textBaseline="alphabetic";
    ctx.fillStyle=SHARE_INK;
    fitFont(ctx,pet.name,cardW-pad*2,68,700,SHARE_SANS);
    ctx.fillText(pet.name,cardX+pad,y+68);
    y+=78+14;
    ctx.fillStyle=SHARE_MUTED;
    const sub=spPair(pet.species)+" · "+sexSym+(pet.archived?" · "+t("pet.archived"):"");
    fitFont(ctx,sub,cardW-pad*2,34,400,SHARE_SANS);
    ctx.fillText(sub,cardX+pad,y+34);
    y+=46+30;
    const cellW=(cardW-pad*2-16)/2;
    cells.forEach((c,i)=>{
      const cx=cardX+pad+(i%2)*(cellW+16), cy=y+Math.floor(i/2)*(118+16);
      ctx.fillStyle=SHARE_CELL_FILL;
      rr(ctx,cx,cy,cellW,118,16); ctx.fill();
      ctx.fillStyle=SHARE_MUTED; ctx.font="400 26px "+SHARE_SANS;
      ctx.fillText(c.lab,cx+20,cy+38);
      ctx.fillStyle=SHARE_INK;
      fitFont(ctx,c.val,cellW-40,38,700,SHARE_SANS);
      ctx.fillText(c.val,cx+20,cy+88);
    });
    drawWatermark(ctx,eye,false);
    await downloadCanvas(cv,"pet-"+safeName(pet.name)+"-share-1080x1440.png");
    toast(t("share.saved"),"ok");
  }catch(e){ console.error(e); toast(t("share.failed"),"error"); }
}

/* ===== ③ 时间线生长曲线分享图 ===== */
function timelineFocusPet(){
  let id=null;
  try{ if(typeof ui!=="undefined"&&ui.tlPet&&ui.tlPet!=="all") id=ui.tlPet; }catch(e){}
  if(id){ const p=petById(id); if(p) return p; }
  const pets=activePets();
  return pets.find(p=>weightSeries(p.id).length>=2||lengthSeries(p.id).length>=2)
      || pets.find(p=>weightSeries(p.id).length||lengthSeries(p.id).length)
      || null;
}
async function exportTimelineCurve(){
  if(!shareGateOK()) return;
  const pet=timelineFocusPet();
  if(!pet){ toast(t("share.noData"),"warn"); return; }
  const ws=weightSeries(pet.id), ls=lengthSeries(pet.id);
  let series, kind, unit;
  if(ws.length>=2){ series=ws; kind="weight"; unit=uWeight(); }
  else if(ls.length>=2){ series=ls; kind="length"; unit=uLength(); }
  else if(ws.length){ series=ws; kind="weight"; unit=uWeight(); }
  else if(ls.length){ series=ls; kind="length"; unit=uLength(); }
  else { toast(t("share.noData"),"warn"); return; }
  toast(t("share.downloading"),"ok");
  try{
    await preloadShareFonts();
    const theme=shareTheme();
    const [bg,eye]=await Promise.all([loadImage(shareThemeImg(theme)),loadImage(SHARE_EYE)]);
    const cv=document.createElement("canvas");
    cv.width=SHARE_W; cv.height=SHARE_H;
    const ctx=cv.getContext("2d");
    drawCover(ctx,bg,0,0,SHARE_W,SHARE_H);
    ctx.fillStyle="rgba(0,0,0,0.22)"; ctx.fillRect(0,0,SHARE_W,SHARE_H);
    const curveLabel=kind==="weight"?t("tl.weightCurve"):t("tl.lengthCurve");
    const cardX=72, cardW=936, pad=44;
    const chartH=360;
    const cardH=pad+62+12+40+26+chartH+18+40+pad;
    const cardY=Math.round((SHARE_H-cardH)/2);
    ctx.fillStyle="rgba(255,255,255,0.88)";
    rr(ctx,cardX,cardY,cardW,cardH,32); ctx.fill();
    let y=cardY+pad;
    ctx.textAlign="left"; ctx.textBaseline="alphabetic";
    ctx.fillStyle=SHARE_INK;
    fitFont(ctx,pet.name,cardW-pad*2,56,700,SHARE_SANS);
    ctx.fillText(pet.name,cardX+pad,y+56);
    y+=62+12;
    ctx.fillStyle=SHARE_MUTED;
    const sub=spPair(pet.species)+" · "+curveLabel;
    fitFont(ctx,sub,cardW-pad*2,30,400,SHARE_SANS);
    ctx.fillText(sub,cardX+pad,y+30);
    y+=40+26;
    /* 曲线区 */
    const labelW=72;
    const chX=cardX+pad+labelW, chW=cardX+cardW-pad-chX, chY=y, chH=chartH;
    const vals=series.map(e=>e.value);
    let vMin=Math.min(...vals), vMax=Math.max(...vals);
    if(vMin===vMax){ vMin-=1; vMax+=1; }
    const padV=(vMax-vMin)*0.12; vMin-=padV; vMax+=padV;
    const X=i=>chX+(series.length===1?chW/2:chW*i/(series.length-1));
    const Y=v=>chY+chH-(v-vMin)/(vMax-vMin)*chH;
    /* 网格 + y 轴刻度 */
    ctx.font="400 24px "+SHARE_SANS; ctx.textAlign="right";
    for(let gI=0; gI<=4; gI++){
      const v=vMin+(vMax-vMin)*gI/4, gy=Y(v);
      ctx.strokeStyle=gI===0?"rgba(32,38,31,0.35)":"rgba(32,38,31,0.12)";
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(chX,gy); ctx.lineTo(chX+chW,gy); ctx.stroke();
      ctx.fillStyle=SHARE_MUTED;
      ctx.fillText(fmtNum(+v.toFixed(1)),chX-12,gy+8);
    }
    ctx.textAlign="left";
    /* x 轴首末日期 */
    ctx.fillStyle=SHARE_MUTED; ctx.font="400 24px "+SHARE_SANS;
    ctx.fillText(mdLabel(series[0].date),chX,chY+chH+32);
    const lastD=mdLabel(series[series.length-1].date);
    ctx.fillText(lastD,chX+chW-ctx.measureText(lastD).width,chY+chH+32);
    /* 折线 + 点 */
    ctx.strokeStyle="#2E6B34"; ctx.lineWidth=5; ctx.lineJoin="round"; ctx.lineCap="round";
    ctx.beginPath();
    series.forEach((e,i)=>{ if(i===0) ctx.moveTo(X(i),Y(e.value)); else ctx.lineTo(X(i),Y(e.value)); });
    ctx.stroke();
    series.forEach((e,i)=>{
      ctx.beginPath(); ctx.arc(X(i),Y(e.value),7,0,7);
      ctx.fillStyle="#fff"; ctx.fill();
      ctx.strokeStyle="#2E6B34"; ctx.lineWidth=4; ctx.stroke();
    });
    y=chY+chH+32+18;
    /* 统计行：最新 / 近 7 天 / 记录数 */
    const latest=series[series.length-1].value;
    const d=weekDelta(series);
    const dStr=d==null?"—":(d>0?"+":"")+fmtNum(d)+" "+unit;
    const stats=t("share.latest")+" "+fmtNum(latest)+" "+unit+" · "+t("share.delta7")+" "+dStr+" · "+t("share.records",{n:series.length});
    ctx.fillStyle=SHARE_INK;
    fitFont(ctx,stats,cardW-pad*2,30,700,SHARE_SANS);
    ctx.fillText(stats,cardX+pad,y+30);
    drawWatermark(ctx,eye,false);
    await downloadCanvas(cv,"growth-"+safeName(pet.name)+"-share-1080x1440.png");
    toast(t("share.saved"),"ok");
  }catch(e){ console.error(e); toast(t("share.failed"),"error"); }
}
