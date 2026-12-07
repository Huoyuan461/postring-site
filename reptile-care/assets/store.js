"use strict";
/* ============================================================
   My Reptile Care · store.js — 数据与计算层（无 DOM 依赖）
   逻辑原样继承自工作台版：数据模型 / 20 物种表 / 计算规则 / 种子数据
   ============================================================ */
const LS_KEY = "mrc.state.v1";
const FREE_LIMIT = 2;
const FREE_PHOTO_LIMIT = 10;
/* ===== 分享主题（与 App ShareTheme 对齐：雨林免费，其余 6 个 Pro） ===== */
/* 雨林主题复用网页现有的雨林场景图 img/scene.png；其余 6 张直接挪用 App 包里的
   Theme*.imageset/theme.png（1080×1440），转 JPEG 压到约 250–360KB/张，未改色、未滤镜。 */
const SHARE_THEMES = [
  {id:"rainforest", img:"scene.png", pro:false},
  {id:"dune", img:"theme-dune.jpg", pro:true},
  {id:"midnight", img:"theme-midnight.jpg", pro:true},
  {id:"nightRain", img:"theme-night-rain.jpg", pro:true},
  {id:"aurora", img:"theme-aurora.jpg", pro:true},
  {id:"neonJungle", img:"theme-neon-jungle.jpg", pro:true},
  {id:"midnightGarden", img:"theme-midnight-garden.jpg", pro:true}
];
const SHARE_THEME_IDS = new Set(SHARE_THEMES.map(x=>x.id));
function shareThemeDef(id){ return SHARE_THEMES.find(x=>x.id===id)||SHARE_THEMES[0]; }
/* 当前主题：读 settings.shareTheme，未知值回落雨林（老备份合并默认设置后即带该键） */
function shareTheme(){
  const id=state&&state.settings?state.settings.shareTheme:"rainforest";
  return SHARE_THEME_IDS.has(id)?id:"rainforest";
}
function shareThemeImg(id){ return "assets/img/"+shareThemeDef(id).img; }
/* --scene 变量由 site.css 的 .rf-scene::before 消费，url 按 CSS 文件位置解析，
   所以这里给相对 assets/ 的路径（img/...），与 :root 里 --scene 的写法一致；
   直接写 assets/img/... 会被解析成 assets/assets/img/... 而 404 */
function shareThemeSceneURL(id){ return 'url("img/'+shareThemeDef(id).img+'")'; }
const SPECIES = [
  {key:"leopard_gecko",   zh:"豹纹守宫", en:"Leopard Gecko",    group:"geckos", sheet:1, avatar:"0% 0%"},
  {key:"fat_tail_gecko",  zh:"肥尾守宫", en:"Fat-tailed Gecko", group:"geckos", sheet:2, avatar:"0% 0%"},
  {key:"crested_gecko",   zh:"睫角守宫", en:"Crested Gecko",    group:"geckos", sheet:2, avatar:"50% 0%"},
  {key:"bearded_dragon",  zh:"鬃狮蜥",   en:"Bearded Dragon",   group:"geckos", sheet:1, avatar:"50% 0%"},
  {key:"green_iguana",    zh:"绿鬣蜥",   en:"Green Iguana",     group:"geckos", sheet:2, avatar:"100% 0%"},
  {key:"corn_snake",      zh:"玉米蛇",   en:"Corn Snake",       group:"snakes", sheet:1, avatar:"100% 0%"},
  {key:"king_snake",      zh:"王蛇",     en:"King Snake",       group:"snakes", sheet:2, avatar:"0% 100%"},
  {key:"ball_python",     zh:"球蟒",     en:"Ball Python",      group:"snakes", sheet:2, avatar:"50% 100%"},
  {key:"burmese_python",  zh:"缅甸蟒",   en:"Burmese Python",   group:"snakes", sheet:2, avatar:"100% 100%"},
  {key:"red_eared_slider",zh:"巴西红耳龟",en:"Red-eared Slider",group:"cold",   sheet:1, avatar:"50% 100%"},
  {key:"sulcata_tortoise",zh:"苏卡达陆龟",en:"Sulcata Tortoise", group:"cold",   sheet:3, avatar:"0% 0%"},
  {key:"pacman_frog",     zh:"角蛙",     en:"Pacman Frog",      group:"cold",   sheet:1, avatar:"100% 100%"},
  {key:"oriental_newt",   zh:"东方蝾螈", en:"Oriental Newt",    group:"cold",   sheet:3, avatar:"33.333% 0%"},
  {key:"ranchu_goldfish", zh:"兰寿金鱼", en:"Ranchu Goldfish",  group:"cold",   sheet:1, avatar:"0% 100%"},
  {key:"chilean_rose_tarantula",     zh:"智利玫瑰捕鸟蛛", en:"Chilean Rose Tarantula",     group:"invert", sheet:3, avatar:"66.667% 0%"},
  {key:"emperor_scorpion",           zh:"帝王蝎",         en:"Emperor Scorpion",           group:"invert", sheet:3, avatar:"0% 100%"},
  {key:"dubian_millipede",           zh:"马达加斯加马陆", en:"Dubian Millipede",           group:"invert", sheet:3, avatar:"100% 0%"},
  {key:"less_spined_centipede",      zh:"少棘蜈蚣",       en:"Less-spined Centipede",      group:"invert", sheet:3, avatar:"33.333% 100%"},
  {key:"grey_white_hermit_crab",     zh:"灰白寄居蟹",     en:"Grey-white Hermit Crab",     group:"invert", sheet:3, avatar:"66.667% 100%"},
  {key:"madagascar_hissing_roach",   zh:"马达加斯加嘶声蟑螂", en:"Madagascar Hissing Cockroach", group:"invert", sheet:3, avatar:"100% 100%"}
];
const SPECIES_GROUPS = [
  {key:"geckos", zh:"守宫与蜥蜴", en:"GECKOS & LIZARDS"},
  {key:"snakes", zh:"蛇",         en:"SNAKES"},
  {key:"cold",   zh:"龟、蛙、螈与鱼", en:"TURTLES, FROGS & FISH"},
  {key:"invert", zh:"节肢与多足", en:"ARACHNIDS, MYRIPODS & INVERTEBRATES"}
];
const SP = Object.fromEntries(SPECIES.map(s=>[s.key,s]));
const INCUBATION = {corn_snake:60, ball_python:55, burmese_python:55, king_snake:60, green_iguana:90, red_eared_slider:70, sulcata_tortoise:90,
  chilean_rose_tarantula:45, dubian_millipede:30, less_spined_centipede:40, madagascar_hissing_roach:40, grey_white_hermit_crab:30};
const ARTHRO = new Set(["chilean_rose_tarantula","emperor_scorpion","dubian_millipede","less_spined_centipede","grey_white_hermit_crab","madagascar_hissing_roach"]);
const isArthro = k => ARTHRO.has(k);
const VIVIPAROUS = new Set(["emperor_scorpion"]);
const isViviparous = k => VIVIPAROUS.has(k);
const GESTATION_DAYS = {emperor_scorpion:240};
const incubationDays = k => INCUBATION[k] || 60;
/* per-species measurement rules for the 6 arthropods / myriapods */
const ARTHRO_RULES = {
  chilean_rose_tarantula:{measure:"头甲宽", measureEn:"Carapace", hint:"量头甲宽，不含腿", range:[1,8], weight:"optional"},
  emperor_scorpion:{measure:"体长", measureEn:"Length", hint:"从头到尾节末端", range:[3,20], weight:"optional"},
  dubian_millipede:{measure:"体长", measureEn:"Length", hint:"", range:[5,26], weight:"none"},
  less_spined_centipede:{measure:"体长", measureEn:"Length", hint:"", range:[8,25], weight:"none"},
  grey_white_hermit_crab:{measure:"壳高", measureEn:"Shell Height", hint:"量螺壳高度", range:[2,12], weight:"none"},
  madagascar_hissing_roach:{measure:"体长", measureEn:"Length", hint:"", range:[3,9], weight:"none"}
};
const LENGTH_PRIMARY = new Set(["ranchu_goldfish","red_eared_slider","sulcata_tortoise"]);
const AMPHIB = new Set(["pacman_frog","oriental_newt"]);
const EVENT_TYPES = {
  feeding:{zh:"喂食", en:"Feeding"},
  shed:{zh:"蜕皮", en:"Shed"},
  weigh:{zh:"称重", en:"Weigh"},
  length:{zh:"体长", en:"Length"},
  water:{zh:"换水", en:"Water"},
  mist:{zh:"喷雾", en:"Mist"},
  clean:{zh:"消毒", en:"Clean"}
};
/* 雨林标记坐标表（20 点位，不重叠；<900 压缩为 8 点位） */
const RF_POS = [[14,80],[34,62],[52,22],[68,55],[82,34],[26,78],[60,76],[44,44],[76,70],[12,56],[88,62],[50,58],[46,80],[70,26],[22,44],[58,38],[40,70],[64,20],[78,82],[86,50]];
const RF_POS_M = [[84,82],[46,60],[52,82],[30,76],[64,74],[84,50],[16,56],[50,44]];
const STATUS_COLORS = {ok:"#4E7C33", today:"#D0632C", soon:"#C99229", over:"#B8421F", none:"#8A9285", off:"#8A9285"};
/* AA-safe ink variants for small status TEXT on light paper (rings/markers keep the exact palette) */
const STATUS_INK = {ok:"#4E7C33", today:"#B85424", soon:"#94660E", over:"#B8421F", none:"#8A9285", off:"#8A9285"};
const statusInk = c => c.off?STATUS_INK.off:(STATUS_INK[c.kind]||c.color);

/* ===== date helpers (local time zone) ===== */
const pad2 = n => String(n).padStart(2,"0");
function fmtDate(d){ return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate()); }
function parseDate(s){ const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); }
function todayStr(){ return fmtDate(new Date()); }
function addDays(s,n){ const d=parseDate(s); d.setDate(d.getDate()+n); return fmtDate(d); }
function diffDays(a,b){ return Math.round((parseDate(a)-parseDate(b))/86400000); }
function offsetDate(n){ return addDays(todayStr(),-n); }
function mdLabel(s){ const d=parseDate(s); return pad2(d.getMonth()+1)+"/"+pad2(d.getDate()); }
function zhDate(s){ const d=parseDate(s); return (d.getMonth()+1)+"月"+d.getDate()+"日"; }
function monthKey(s){ return s.slice(0,7); }
function monthDiff(a,b){ const A=parseDate(a),B=parseDate(b); let m=(A.getFullYear()-B.getFullYear())*12+(A.getMonth()-B.getMonth()); if(A.getDate()<B.getDate()) m--; return Math.max(0,m); }
function mondayOf(s){ const d=parseDate(s); const dow=(d.getDay()+6)%7; d.setDate(d.getDate()-dow); return fmtDate(d); }

/* ===== seed data ===== */
let uidN = 0;
const uid = p => p+"_"+Date.now().toString(36)+"_"+(uidN++).toString(36)+Math.floor(Math.random()*1e4).toString(36);
function defaultSettings(){
  return {lang:detectLang(),
    remindersMaster:true, feedingReminder:true, feedingIntervalDays:3,
    waterReminder:true, waterIntervalDays:3, shedWatch:true,
    weighReminder:true, weighIntervalDays:14,
    tempCeiling:35, tempCurrent:31, humidityFloor:30, humidityCurrent:45,
    unitWeight:"g", unitLength:"cm", shareTheme:"rainforest"};
}
function seedBasic(){
  const t = todayStr();
  const mkPet=(name,species,sex,ageMonths,weight,length,note)=>({id:uid("pet"),name,species,sex,ageMonths,weight,length,note,createdAt:t,archived:false});
  const p2=mkPet("岩岩","bearded_dragon","male",22,268,31.5,"补钙粉每周两次，沾在饲料上。");
  const p3=mkPet("赤尾","corn_snake","female",31,340,92,"解冻乳鼠一顿一根。");
  const events=[];
  const ev=(pet,type,off,value)=>events.push({id:uid("ev"),petId:pet.id,type,date:offsetDate(off),value:value==null?null:value,note:""});
  [1,3,5,7,9,11,13,15,17,19,21,23,25,27,29,31,33,35,37,39,41,43,45,47,49,51,53,55].forEach(o=>ev(p2,"feeding",o));
  [9,26,43,60,77,94,111].forEach(o=>ev(p2,"shed",o));
  [[0,268],[14,262],[28,257],[42,251],[56,246]].forEach(([o,v])=>ev(p2,"weigh",o,v));
  [[0,31.5],[56,30.8]].forEach(([o,v])=>ev(p2,"length",o,v));
  [1,4,7].forEach(o=>ev(p2,"water",o));
  ev(p2,"clean",20);
  [2,9,16,23,30,37,44,51,58].forEach(o=>ev(p3,"feeding",o));
  [6,20,34,48,62,76,90,104,118].forEach(o=>ev(p3,"shed",o));
  [[0,340],[28,334],[56,329]].forEach(([o,v])=>ev(p3,"weigh",o,v));
  [[0,92],[56,90.5]].forEach(([o,v])=>ev(p3,"length",o,v));
  [3,10,17].forEach(o=>ev(p3,"water",o));
  const mkEgg=(status,hatchOff)=>({id:uid("egg"),status,hatchDate:status==="hatched"?offsetDate(hatchOff):null});
  const pairs=[{id:uid("pair"),aPetId:p3.id,bPetId:null,mateDate:offsetDate(70),label:"墨墨",clutches:[
    {id:uid("cl"),laidDate:offsetDate(62),eggs:[mkEgg("hatched",2),mkEgg("hatched",0),mkEgg("infertile"),mkEgg("infertile")]},
    {id:uid("cl"),laidDate:offsetDate(22),eggs:[0,1,2,3,4,5].map(()=>mkEgg("incubating"))}
  ]},{id:uid("pair"),aPetId:p2.id,bPetId:null,mateDate:offsetDate(40),label:"焰焰",clutches:[
    {id:uid("cl"),laidDate:offsetDate(30),eggs:[mkEgg("hatched",4),mkEgg("hatched",2),mkEgg("incubating"),mkEgg("incubating")]}
  ]}];
  return {version:1,pro:false,seeded:"basic",settings:defaultSettings(),pets:[p2,p3],events,pairs};
}
function extendSeed(st){
  const t=todayStr();
  const mkPet=(name,species,sex,ageMonths,weight,length,note)=>({id:uid("pet"),name,species,sex,ageMonths,weight,length,note:note||"",createdAt:t,archived:false});
  const p4=mkPet("红红","ranchu_goldfish","female",6,null,9.0);
  const p5=mkPet("龟龟","red_eared_slider","male",48,412,16.8);
  const p6=mkPet("墨墨","corn_snake","male",28,385,96);
  const p7=mkPet("绒绒","chilean_rose_tarantula","female",24,null,5.2,"蜕皮前停食，别把饵料留在里面。");
  const p8=mkPet("铁甲","emperor_scorpion","female",30,null,12.4,"夜行，互动尽量在关灯后。");
  const p9=mkPet("滚滚","dubian_millipede","unknown",14,null,16.0,"受惊会分泌刺激性液体，摸完洗手。");
  const p10=mkPet("赤足","less_spined_centipede","unknown",18,null,14.5,"单独饲养，不混养。");
  const ev=(pet,type,off,value)=>st.events.push({id:uid("ev"),petId:pet.id,type,date:offsetDate(off),value:value==null?null:value,note:""});
  [0,2,4,6,8,10,12,14,16,18,20,22,24,26,28].forEach(o=>ev(p4,"feeding",o));
  [1,4,7,10].forEach(o=>ev(p4,"water",o));
  [[0,9.0],[28,8.6]].forEach(([o,v])=>ev(p4,"length",o,v));
  [1,5,9,13,17,21,25,29,33,37,41,45,49,53].forEach(o=>ev(p5,"feeding",o));
  [18,40,62,84].forEach(o=>ev(p5,"shed",o));
  [[0,412],[30,405],[60,398]].forEach(([o,v])=>ev(p5,"weigh",o,v));
  [[0,16.8],[60,16.1]].forEach(([o,v])=>ev(p5,"length",o,v));
  [0,2,4,6].forEach(o=>ev(p5,"water",o));
  ev(p5,"clean",15);
  [4,11,18,25,32,39,46,53,60].forEach(o=>ev(p6,"feeding",o));
  [8,22,36,50,64,78].forEach(o=>ev(p6,"shed",o));
  [[0,385],[30,379],[60,374]].forEach(([o,v])=>ev(p6,"weigh",o,v));
  [6,20,34,48,62].forEach(o=>ev(p7,"feeding",o));
  [10,52,96,140].forEach(o=>ev(p7,"shed",o));
  [[0,5.2],[62,4.9]].forEach(([o,v])=>ev(p7,"length",o,v));
  [0,1,2,3].forEach(o=>ev(p7,"mist",o));
  [4,11].forEach(o=>ev(p7,"water",o));
  [2,9,16,23,30,37,44,51,58].forEach(o=>ev(p8,"feeding",o));
  [24,70,116].forEach(o=>ev(p8,"shed",o));
  [[0,12.4],[70,12.0]].forEach(([o,v])=>ev(p8,"length",o,v));
  [5,12,19].forEach(o=>ev(p8,"water",o));
  [1,5,9,13,17,21,25,29,33,37,41,45,49,53].forEach(o=>ev(p9,"feeding",o));
  [15,45,75,105].forEach(o=>ev(p9,"shed",o));
  [[0,16.0],[45,15.4],[105,14.8]].forEach(([o,v])=>ev(p9,"length",o,v));
  [2,6,10,14].forEach(o=>ev(p9,"water",o));
  [3,10,17,24,31,38,45,52,59].forEach(o=>ev(p10,"feeding",o));
  [20,55,90,125].forEach(o=>ev(p10,"shed",o));
  [[0,14.5],[55,14.0]].forEach(([o,v])=>ev(p10,"length",o,v));
  [7,14,21].forEach(o=>ev(p10,"water",o));
  st.pets.push(p4,p5,p6,p7,p8,p9,p10);
  st.pro=true; st.seeded="extended";
  st.pairs.forEach(pr=>{ if(pr.label==="墨墨"&&!pr.bPetId){ pr.bPetId=p6.id; pr.label=""; } });
  /* 铁甲：卵胎生演示 —— 单亲配对 + 一窝 12 只待产幼蝎，不走孵化倒计时 */
  st.pairs.push({id:uid("pair"),aPetId:p8.id,bPetId:null,mateDate:offsetDate(160),label:"铁甲（单独饲养）",clutches:[
    {id:uid("cl"),laidDate:offsetDate(150),eggs:Array.from({length:12},()=>({id:uid("egg"),status:"incubating",hatchDate:null}))}
  ]});
  return st;
}

/* ===== storage =====
   UI 反馈通过 MRC_HOOKS 注入（site.js 挂 toast / banner），本层不触碰 DOM */
var MRC_HOOKS = { toast:function(){}, banner:function(){} };
let storageOK=true, loadFellBack=false;
function validState(s){
  return s && s.version===1 && Array.isArray(s.pets) && Array.isArray(s.events) && Array.isArray(s.pairs) && s.settings && typeof s.settings==="object";
}
function loadState(){
  try{
    const raw=localStorage.getItem(LS_KEY);
    if(raw==null){ const st=seedBasic(); persist(st); return st; }
    const s=JSON.parse(raw);
    if(!validState(s)) throw new Error("bad structure");
    s.settings=Object.assign(defaultSettings(),s.settings);
    s.pets.forEach(p=>{ if(p.archived==null)p.archived=false; if(!Array.isArray(p.photos))p.photos=[]; });
    return s;
  }catch(e){
    if(e && (e.name==="SecurityError")) { storageOK=false; return seedBasic(); }
    loadFellBack=true;
    const st=seedBasic(); persist(st); return st;
  }
}
function persist(st){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(st)); return true; }
  catch(e){
    if(e && e.name==="QuotaExceededError"){ MRC_HOOKS.toast(t("hook.quota"),"error"); }
    else { storageOK=false; MRC_HOOKS.banner(t("hook.blocked")); }
    return false;
  }
}
function save(){ persist(state); }

/* ===== derived computations ===== */
const activePets = () => state.pets.filter(p=>!p.archived);
const petById = id => state.pets.find(p=>p.id===id);
const petEvents = id => state.events.filter(e=>e.petId===id);
function lastEvent(id,type){
  let best=null;
  for(const e of state.events){ if(e.petId===id&&e.type===type&&(!best||e.date>best.date)) best=e; }
  return best;
}
/* 拒食不重置喂食周期（与 App 一致）：喂食倒计时只看最近一次真正吃到的记录 */
function lastFedEvent(petId){
  let best=null;
  for(const e of state.events){ if(e.petId===petId&&e.type==="feeding"&&!e.refused&&(!best||e.date>best.date)) best=e; }
  return best;
}
function eventCount(id,type){ return state.events.filter(e=>e.petId===id&&e.type===type).length; }
function remindersOff(type){
  const s=state.settings;
  if(!s.remindersMaster) return true;
  if(type==="feeding") return !s.feedingReminder;
  if(type==="weigh") return !s.weighReminder;
  if(type==="water") return !s.waterReminder;
  return false;
}
/* countdown status for feeding / weigh / water */
function countdown(petId,type){
  const s=state.settings;
  const interval = type==="feeding"?s.feedingIntervalDays : type==="weigh"?s.weighIntervalDays : s.waterIntervalDays;
  const pet=petById(petId);
  const weighNA = type==="weigh"&&!!pet&&ARTHRO_RULES[pet.species]&&ARTHRO_RULES[pet.species].weight==="none";
  const last = type==="feeding" ? lastFedEvent(petId) : lastEvent(petId,type);
  const off=remindersOff(type)||weighNA;
  if(weighNA) return {kind:"off", color:STATUS_COLORS.off, text:t("cd.na"), daysLeft:null, interval, off:true, na:true};
  if(!last) return {kind:"none", color:STATUS_COLORS.none, text:t("cd.none."+type), daysLeft:null, interval, off};
  const next=addDays(last.date,interval);
  const daysLeft=diffDays(next,todayStr());
  let kind,text;
  if(daysLeft<0){ kind="over"; text=t("cd.over",{n:-daysLeft}); }
  else if(daysLeft===0){ kind="today"; text=t("cd.today."+type); }
  else { kind=daysLeft<=2?"soon":"ok"; text=t("cd.left."+type,{n:daysLeft}); }
  return {kind, color:off?STATUS_COLORS.off:STATUS_COLORS[kind], text, daysLeft, interval, off, lastDate:last.date};
}
function feedStatus(petId){ return countdown(petId,"feeding"); }
function shedInfo(petId){
  const last=lastEvent(petId,"shed");
  const count=eventCount(petId,"shed");
  const daysSince=last?diffDays(todayStr(),last.date):null;
  const windowOn = state.settings.remindersMaster && state.settings.shedWatch && daysSince!=null && daysSince>=state.settings.feedingIntervalDays*7;
  return {count, daysSince, windowOn};
}
function petAgeMonths(p){
  return (p.ageMonths||0)+monthDiff(todayStr(),p.createdAt||todayStr());
}
function ageLabel(p){
  const m=petAgeMonths(p);
  const en = m>=12 ? Math.floor(m/12)+" yr"+(m%12?" "+(m%12)+" mo":"") : m+" mo";
  return {zh:m+" 个月", en};
}
function ageDisp(p){ return isEn()?ageLabel(p).en:ageLabel(p).zh; }
function weightSeries(petId){
  return state.events.filter(e=>e.petId===petId&&e.type==="weigh"&&e.value!=null).sort((a,b)=>a.date<b.date?-1:1);
}
function lengthSeries(petId){
  return state.events.filter(e=>e.petId===petId&&e.type==="length"&&e.value!=null).sort((a,b)=>a.date<b.date?-1:1);
}
function currentWeight(p){
  const s=weightSeries(p.id);
  return s.length?s[s.length-1].value:p.weight;
}
function currentLength(p){
  const s=lengthSeries(p.id);
  return s.length?s[s.length-1].value:p.length;
}
/* week-over-week delta of a series: latest value minus latest value >=7 days before it */
function weekDelta(series){
  if(series.length<2) return null;
  const latest=series[series.length-1];
  const cutoff=addDays(latest.date,-7);
  let prev=null;
  for(const e of series){ if(e.date<=cutoff) prev=e; }
  if(!prev) return null;
  return +(latest.value-prev.value).toFixed(1);
}
function monthEvents(mkey, petId, type){
  return state.events.filter(e=>{
    if(monthKey(e.date)!==mkey) return false;
    const p=petById(e.petId);
    if(!p||p.archived) return false;
    if(petId&&petId!=="all"&&e.petId!==petId) return false;
    if(type&&type!=="all"&&e.type!==type) return false;
    return true;
  });
}
function monthCount(mkey){ return monthEvents(mkey,null,null).length; }
function envStatus(){
  const s=state.settings;
  const t_=s.tempCurrent, h=s.humidityCurrent;
  if((t_==null||t_==="")&&(h==null||h==="")) return {kind:"none", text:t("env.none"), explains:[]};
  const explains=[];
  if(t_!=null&&t_!==""&&Number(t_)>s.tempCeiling) explains.push(t("env.tempOver",{t:fmtTemp(t_),c:fmtTemp(s.tempCeiling)}));
  if(h!=null&&h!==""&&Number(h)<s.humidityFloor) explains.push(t("env.humUnder",{h:h,f:s.humidityFloor}));
  return explains.length?{kind:"bad",text:t("env.bad"),explains}:{kind:"ok",text:t("env.ok"),explains:[]};
}
function todayTasks(){
  const tasks=[];
  for(const p of activePets()){
    const u=speciesUnits(p.species);
    for(const ty of ["feeding","weigh","water"]){
      if(ty==="weigh"&&!u.weight) continue;
      const c=countdown(p.id,ty);
      if(!c.off&&c.daysLeft!=null&&c.daysLeft<=0) tasks.push({pet:p,type:ty,c});
    }
  }
  return tasks;
}
function overdueItems(petId){
  const out=[];
  const pets=petId?[petById(petId)].filter(Boolean):activePets();
  for(const p of pets){
    const u=speciesUnits(p.species);
    for(const ty of ["feeding","weigh","water"]){
      if(ty==="weigh"&&!u.weight) continue;
      const c=countdown(p.id,ty);
      if(!c.off&&c.daysLeft!=null&&c.daysLeft<0) out.push({pet:p,type:ty,c});
    }
  }
  return out;
}
function speciesUnits(key){
  const r=ARTHRO_RULES[key];
  if(r) return {primary:"length", weight:r.weight==="optional", length:true, measure:r.measure, measureEn:r.measureEn, hint:r.hint, range:r.range};
  if(LENGTH_PRIMARY.has(key)) return {primary:"length", weight:!AMPHIB.has(key), length:true};
  if(AMPHIB.has(key)) return {primary:"weight", weight:true, length:false};
  return {primary:"weight", weight:true, length:true};
}
function pairCounts(pair){
  let eggs=0,hatched=0,incubating=[];
  for(const cl of pair.clutches){ for(const eg of cl.eggs){ eggs++; if(eg.status==="hatched")hatched++; if(eg.status==="incubating")incubating.push({cl,eg}); } }
  return {clutches:pair.clutches.length, eggs, hatched, incubating};
}
function pairSpecies(pair){
  const a=petById(pair.aPetId);
  return a?a.species:"corn_snake";
}
function clutchDays(pair,cl){
  const sp=pairSpecies(pair);
  if(cl&&cl.incDays!=null&&Number(cl.incDays)>0) return Number(cl.incDays);
  return incubationDays(sp);
}
function clutchEta(pair,cl){
  const days=clutchDays(pair,cl);
  const expected=addDays(cl.laidDate,days);
  const left=diffDays(expected,todayStr());
  return {expected,left,days};
}
function fmtNum(v){
  if(v==null) return "—";
  const n=Number(v);
  return Number.isInteger(n)?String(n):String(+n.toFixed(1));
}
function stateSizeKB(){
  try{ return (new Blob([JSON.stringify(state)]).size/1024).toFixed(1); }catch(e){ return "—"; }
}
/* ===== timeline / rainforest derivations ===== */
function rainforestSummary(){
  const pets=activePets();
  const mk=monthKey(todayStr());
  const overs=overdueItems().length;
  const sheds=pets.reduce((s,p)=>s+eventCount(p.id,"shed"),0);
  return {n:pets.length, month:monthCount(mk), overs, sheds};
}
function tlMonthLabel(mk){ return monthLabelL(mk); }
function shiftMonth(mk,d){ const [y,m]=mk.split("-").map(Number); const dt=new Date(y,m-1+d,1); return dt.getFullYear()+"-"+pad2(dt.getMonth()+1); }
function earliestMonth(){
  let min=monthKey(todayStr());
  for(const e of state.events){ const k=monthKey(e.date); if(k<min)min=k; }
  return min;
}
function avgWeightSeries(){
  /* all pets average weight per weigh date */
  const byDate={};
  for(const e of state.events){
    if(e.type!=="weigh"||e.value==null)continue;
    const p=petById(e.petId); if(!p||p.archived)continue;
    (byDate[e.date]=byDate[e.date]||[]).push(e.value);
  }
  return Object.keys(byDate).sort().map(d=>({date:d,value:+(byDate[d].reduce((a,b)=>a+b,0)/byDate[d].length).toFixed(1)}));
}

/* ===== runtime state（各页加载时读同一份 localStorage） ===== */
let state = loadState();