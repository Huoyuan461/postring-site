/* 我的爬宠管理 · 网页版记账本
   Mirrors the iOS app (Swift + SwiftData): same species data, feeding rules,
   thresholds and backup format (v3). All data lives in this browser's
   localStorage — no account, no server. */
'use strict';
var RC = (function () {
  var D = window.RC_DATA;
  var LS_KEY = 'reptilecare-web-v1';
  var DAY = 86400000;

  /* ---------------- utils ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  }
  function startOfDay(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function addDays(d, n) { return new Date(new Date(d).getTime() + n * DAY); }
  function daysAgo(n) { return new Date(Date.now() - n * DAY); }
  function ageMonths(birthISO) {
    if (!birthISO) return 0;
    var b = new Date(birthISO), n = new Date();
    var m = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
    if (n.getDate() < b.getDate()) m -= 1;
    return Math.max(0, m);
  }
  function fmtDate(iso, withYear) {
    if (!iso) return '';
    var d = new Date(iso);
    var loc = state.lang === 'zh' ? 'zh-CN' : 'en-US';
    return d.toLocaleDateString(loc, withYear === false
      ? { month: 'numeric', day: 'numeric' }
      : { year: 'numeric', month: 'numeric', day: 'numeric' });
  }
  function fmtNum(n, digits) {
    if (n == null) return '';
    return Number(n).toLocaleString(state.lang === 'zh' ? 'zh-CN' : 'en-US',
      { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
  }
  /* Web-only strings (not in the iOS catalog) and web wordings that differ
     from the iOS keys — English translations for the EN toggle. */
  var WEB_I18N = {
    "%d 天": "%d days",
    "%s 体重下降超过 5%%（%s → %s）": "%s lost over 5%% of body weight (%s → %s)",
    "%s 连续拒食 %d 次": "%s refused food %d times in a row",
    "Pro 还包括：不限宠物只数。备份导出、温湿度趋势和生长曲线免费开放。": "Pro also includes: unlimited pets. Backup export, climate trends and growth curves are free for everyone.",
    "↑%d 只": "↑%d",
    "↓%d 只": "↓%d",
    "一次买断 ¥18，解锁：不限只数、繁殖与血统、兽医档案 PDF 导出、进阶生长洞察、不限生长照片与全部 7 个分享主题。": "One-time purchase ¥18, unlocks: unlimited pets, breeding & lineage, vet PDF health dossier, advanced growth insights, unlimited growth photos and all 7 share themes.",
    "上次换灯日期（可选）": "Last lamp change (optional)",
    "不限宠物只数": "Unlimited pets",
    "为什么这样设？": "Why these values?",
    "了解 Pro": "About Pro",
    "今天预计孵化": "Expected to hatch today",
    "今日代办": "Today's tasks",
    "住着 %d 只": "%d pets live here",
    "体重对比 · %s": "Weight comparison · %s",
    "体重记录（%d）": "Weight records (%d)",
    "体长对比 · %s": "Length comparison · %s",
    "先加一只宠物，再记喂食、蜕皮和体重。也可以先加载示例数据看看。": "Add a pet first, then log feedings, sheds and weight. Or load the demo data to have a look around.",
    "先在「我的爬宠」里登记宠物。": "Register a pet under \"My Pets\" first.",
    "全部记录（%d）": "All records (%d)",
    "共几只": "How many",
    "关于": "About",
    "兽医档案 PDF 导出": "Vet PDF health dossier",
    "分享图已下载": "Share image downloaded",
    "分享图生成失败，请重试。": "Could not generate the share image, please try again.",
    "删除宠物": "Delete pet",
    "删除这张照片": "Delete this photo",
    "到家日期": "Arrival date",
    "剂量": "Dose",
    "加载示例数据": "Load demo data",
    "医院": "Clinic",
    "卵数": "Eggs",
    "受精 %d 枚": "%d fertilized",
    "受精数": "Fertilized",
    "只看": "Show",
    "吃了 %d 只": "Ate %d",
    "吃了几只": "How many eaten",
    "品种平均带、多宠对比与预警。": "Species average bands, multi-pet comparison and alerts.",
    "品种平均带、多宠对比与预警，一次买断 ¥18 解锁。": "Species average bands, multi-pet comparison and alerts. One-time purchase ¥18.",
    "喂食已逾期 %d 天": "Feeding overdue by %d days",
    "喂食间隔（天）": "Feeding interval (days)",
    "喷湿躲避穴 · 上午": "Mist the hide · morning",
    "备份已下载": "Backup downloaded",
    "备份文件版本为 v%d，高于当前支持的 v3，请先更新再导入。": "Backup is v%d, newer than the supported v3. Please update first, then import.",
    "备份文件读不出来，请确认是本 App 导出的 JSON。": "Couldn't read this backup file. Please make sure it's a JSON exported by this app.",
    "孵化天数": "Incubation (days)",
    "孵化日期": "Hatch date",
    "完成蜕皮": "Finish shedding",
    "导入会把备份里的宠物加进来。选「替换」会先清空浏览器里的现有数据。": "Importing adds the pets from the backup. \"Replace\" clears the current browser data first.",
    "导入备份": "Import backup",
    "导出备份": "Export backup",
    "就诊原因": "Reason for visit",
    "就诊记录": "Vet visits",
    "已保存": "Saved",
    "已删除": "Deleted",
    "已孵化 %d 只": "%d hatched",
    "已完成": "Done",
    "已完成 · %s": "Done · %s",
    "已导入 %d 只宠物": "Imported %d pets",
    "已清空": "Cleared",
    "已转为宠物": "Converted to pet",
    "已过预计孵化日 %d 天": "%d days past expected hatch date",
    "当前共 %d 只": "Currently %d in total",
    "我的爬宠管理 · 网页版 1.0，与 App 共用同一份备份格式。": "My Reptile Care · Web 1.0. Uses the same backup format as the app.",
    "技术支持": "Support",
    "拌钙粉 · 喂食时": "Dust with calcium · at feeding",
    "按品种默认 %d 天，可改。": "Species default is %d days; you can change it.",
    "换水 %d 次": "%d water changes",
    "换水 · 今天": "Change water · today",
    "换水记录（%d）": "Water changes (%d)",
    "提醒用的是全局阈值：温度高于上限或湿度低于下限就提醒。每个品种在详情页里还有自己的适宜范围，超出时那一行会标出来。鬃狮蜥的热点 36–38°C 是正常的，但高于全局上限 35°C 也会提醒；北方冬天湿度常低于 30%，同样会提醒。觉得提醒太多，可以把上限调高、下限调低。": "Alerts use global thresholds: you get reminded when the temperature goes above the upper limit or humidity drops below the lower limit. Each species also has its own comfortable range shown on its detail page — a row outside that range is marked. A bearded dragon basking spot at 36–38°C is normal, but it is still above the global 35°C ceiling, so it triggers a reminder; in northern winters humidity is often below 30%, which also triggers one. If the reminders feel noisy, raise the temperature limit or lower the humidity limit.",
    "数据只保存在这个浏览器里，不上传到任何服务器。换浏览器或清掉网站数据会丢失，请定期导出备份。": "Your data stays in this browser only and is never uploaded to any server. Switching browsers or clearing site data will lose it — export a backup regularly.",
    "生长": "Growth",
    "数量对比 · %s": "Count comparison · %s",
    "数量（只）": "Count",
    "无变化": "No change",
    "无限生长照片与全部 7 个分享主题": "Unlimited growth photos and all 7 share themes",
    "暂无预警。": "No alerts.",
    "替换现有数据": "Replace current data",
    "最近 5 周，每天记录越多颜色越深。": "Last 5 weeks — darker means more records that day.",
    "本地存储已满，照片可能存不下，请先导出备份再清理。": "Local storage is full; photos may not save. Export a backup and free some space first.",
    "本机存储": "On-device storage",
    "查看": "View",
    "比如：1包": "e.g. 1 pack",
    "比如：年度体检": "e.g. annual checkup",
    "比如：换水一半": "e.g. half change",
    "比如：每天1次": "e.g. once a day",
    "比如：沙丘": "e.g. Dune",
    "比如：金鱼饲料": "e.g. goldfish food",
    "比如：面包虫": "e.g. mealworms",
    "浏览器拦截了新窗口，请允许弹出窗口后重试。": "The browser blocked the new window. Please allow pop-ups and try again.",
    "添加就诊": "Add vet visit",
    "添加用药": "Add medication",
    "清空": "Clear",
    "温度高于此值或湿度低于此值时提醒。": "Reminds you when temperature goes above this value or humidity drops below it.",
    "温湿度记录（%d）": "Climate records (%d)",
    "照片已保存": "Photo saved",
    "用药中": "In use",
    "用药记录": "Medications",
    "由我的爬宠管理生成": "Generated by My Reptile Care",
    "确定删除「%s」吗？它全部的记录都会一起删掉。": "Delete \"%s\"? All of its records will be deleted too.",
    "确定清空浏览器里的全部宠物和记录吗？建议先导出备份。": "Clear all pets and records in this browser? Export a backup first.",
    "示例数据已加载": "Demo data loaded",
    "称重 · 今天": "Weigh in · today",
    "编辑宠物": "Edit pet",
    "网页版暂不支持直接购买，请在 App 内解锁 Pro（App 正在审核，上架后可购买）。": "The web version does not support direct purchase yet. Please unlock Pro inside the app (it is in review; purchase will be available after launch).",
    "花费（元）": "Cost (¥)",
    "药品名": "Medication",
    "蜕皮 %d 次": "%d sheds",
    "解锁 Pro · ¥18 一次买断": "Unlock Pro · ¥18 one-time",
    "记一次体重": "Log weight",
    "记一次总数，曲线就是鱼群的变化。": "Log the total count; the curve is how the group changes.",
    "记录一窝": "Log a clutch",
    "记录幼体": "Log a hatchling",
    "超出适宜范围": "Outside the comfortable range",
    "近 8 周共喂食 %d 次": "%d feedings in the last 8 weeks",
    "还没有养这只。": "You don't keep this one yet.",
    "还没有喂食记录": "No feeding records yet",
    "还没有就诊记录": "No vet visits yet",
    "还没有换水记录": "No water changes yet",
    "还没有温湿度记录": "No climate records yet",
    "还没有温湿度记录。": "No climate records yet.",
    "还没有生长照片。": "No growth photos yet.",
    "还没有用药记录": "No medications yet",
    "还没有蜕皮记录": "No shedding records yet",
    "还没有记录": "No records yet",
    "还没有记录。": "No records yet.",
    "还没有足够的体重记录。": "Not enough weight records yet.",
    "还没有足够的体长记录。": "Not enough length records yet.",
    "还没有足够的生长记录。": "Not enough growth records yet.",
    "还没有配对。先在「我的爬宠」里登记一公一母，再回来配对。": "No pairs yet. Register one male and one female under \"My Pets\" first, then come back to pair them.",
    "这些功能是 Pro 的一部分": "These features are part of Pro",
    "进阶生长洞察是 Pro 功能": "Advanced growth insights are a Pro feature",
    "追加导入": "Append import",
    "适宜 %d–%d%%": "Comfortable: %d–%d%%",
    "适宜 %d–%d°C": "Comfortable: %d–%d°C",
    "适宜范围：%d–%d°C，湿度 %d–%d%%": "Comfortable range: %d–%d°C, humidity %d–%d%%",
    "配对、产卵、孵化倒计时、幼体一键转为宠物。": "Pairing, egg laying, hatch countdown, and one-tap conversion of hatchlings into pets.",
    "阴影带是爬宠饲养社区里常见的粗略范围，不是兽医标准。超出带子不等于有病，带子里也不等于没问题。": "The shaded bands are rough ranges commonly seen in the reptile-keeping community, not veterinary standards. Outside the band does not mean sick; inside does not mean fine.",
    "隐私政策": "Privacy Policy",
    "预警": "Alerts",
    "预计 %d 天后孵化": "Expected to hatch in %d days",
    "频率": "Frequency",
    "鱼类等群养品种填总数；生长按总数变化记录。": "For group-kept species like fish, enter the total count; growth is tracked by how the total changes."
  };
  function fmt(key) {
    var s = key;
    if (state.lang !== 'zh' && (WEB_I18N[key] || D.I18N[key])) s = WEB_I18N[key] || D.I18N[key];
    var args = Array.prototype.slice.call(arguments, 1);
    var i = 0;
    return s.replace(/%%|%(\d*\.?\d*)[dfs]|%@/g, function (m, f) {
      if (m === '%%') return '%';
      var a = args[i++];
      if (a == null) return '';
      if (f !== undefined && f !== '') return Number(a).toFixed(parseInt(f.split('.')[1] || '0', 10));
      return String(a);
    });
  }
  function t(key) { return fmt.apply(null, arguments); }

  /* ---------------- store ---------------- */
  function defaultSettings() {
    return { lang: (navigator.language || 'zh').toLowerCase().indexOf('zh') === 0 ? 'zh' : 'en',
      theme: 'rainforest', tempUpper: 35, humLower: 30, pro: false, doneTasks: {} };
  }
  var db = { pets: [], pairs: [], settings: defaultSettings() };
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); }
    catch (e) { toast(t('本地存储已满，照片可能存不下，请先导出备份再清理。')); }
  }
  function ensureIds() {
    db.pets.forEach(function (p) {
      ['feedings', 'sheds', 'measurements', 'climates', 'waterChanges', 'vetVisits', 'medications', 'photos'].forEach(function (k) {
        (p[k] || []).forEach(function (r) { if (!r.id) r.id = uid(); });
      });
    });
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.pets)) {
        db.pets = d.pets; db.pairs = d.pairs || [];
        db.settings = Object.assign(defaultSettings(), d.settings || {});
        ensureIds();
        return true;
      }
    } catch (e) { /* corrupted: start fresh */ }
    return false;
  }

  /* ---------------- state ---------------- */
  var state = {
    tab: 0, petId: null, tlKind: 'all', tlPetId: 'all',
    rfPetId: null, rfUnowned: null, pairId: null,
    lang: 'zh', theme: 'rainforest', pro: false
  };
  function syncStateFromSettings() {
    state.lang = db.settings.lang;
    state.theme = db.settings.theme || 'rainforest';
    state.pro = !!db.settings.pro;
  }

  /* ---------------- species helpers ---------------- */
  function spDef(species) { return D.SPECIES[species]; }
  function spName(species) {
    var d = spDef(species);
    if (!d) return species;
    return state.lang === 'zh' ? d.zh : (D.I18N[d.zh] || d.zh);
  }
  function colorOpt(pet) {
    var opts = spDef(pet.species).colors;
    var found = null;
    opts.forEach(function (o) { if (o.id === pet.color) found = o; });
    return found || opts[0];
  }
  function colorName(pet) {
    var o = colorOpt(pet);
    return state.lang === 'zh' ? o.name : (D.I18N[o.name] || o.name);
  }
  function sexName(sexRaw) {
    if (!sexRaw || sexRaw === '未知') return state.lang === 'zh' ? '未知' : 'Unknown';
    return state.lang === 'zh' ? sexRaw : (D.I18N[sexRaw] || sexRaw);
  }
  function paintingFor(pet) {
    var base = 'Painting' + pet.species.charAt(0).toUpperCase() + pet.species.slice(1);
    var suffix = colorOpt(pet).suffix;
    var names = [base + suffix, base];
    // default-color paintings live under their own names
    var known = { leopardGecko: 'leopardGecko', crestedGecko: 'crestedGecko', tortoise: 'tortoise',
      cornSnake: 'cornSnake', ballPython: 'ballPython', beardedDragon: 'beardedDragon',
      waterTurtle: 'waterTurtleGreen', ranchu: 'ranchuRed', smallFish: 'smallFishBlue',
      spider: 'spiderBlack', millipede: 'millipedeRed', treeFrog: 'treeFrog', toad: 'toad', bigFrog: 'bigFrog' };
    var file = known[pet.species] || pet.species;
    if (suffix) {
      var withSuffix = { cornSnakeBlack: 1 }[base + suffix] ? base + suffix : null;
      if (withSuffix) file = withSuffix.charAt(0).toLowerCase() + withSuffix.slice(1);
    }
    return 'img/paintings/' + file + '.jpg';
  }
  function petById(id) {
    var found = null;
    db.pets.forEach(function (p) { if (p.id === id) found = p; });
    return found;
  }
  function speciesPets(species) {
    return db.pets.filter(function (p) { return p.species === species; });
  }

  /* ---------------- feeding / lamp / water math (same rules as the app) ---------------- */
  function lastSuccessFeeding(pet) {
    var best = null;
    pet.feedings.forEach(function (f) {
      if (!f.refused && (!best || new Date(f.date) > new Date(best.date))) best = f;
    });
    return best;
  }
  function nextFeeding(pet) {
    var last = lastSuccessFeeding(pet);
    var base = last ? new Date(last.date) : new Date(pet.acquiredDate || pet.createdAt);
    return addDays(startOfDay(base), pet.feedingIntervalDays || spDef(pet.species).feedInterval);
  }
  function feedStatus(pet) {
    var next = nextFeeding(pet);
    var diff = Math.round((startOfDay(next) - startOfDay(new Date())) / DAY);
    if (diff < 0) return { kind: 'overdue', days: -diff, next: next };
    if (diff === 0) return { kind: 'today', days: 0, next: next };
    return { kind: 'in', days: diff, next: next };
  }
  function nextLamp(pet) {
    if (!pet.lampChangedDate) return null;
    return addDays(startOfDay(pet.lampChangedDate), pet.lampIntervalDays || 90);
  }
  function nextWater(pet) {
    var last = null;
    pet.waterChanges.forEach(function (w) {
      if (!last || new Date(w.date) > new Date(last.date)) last = w;
    });
    var base = last ? new Date(last.date) : new Date(pet.acquiredDate || pet.createdAt);
    return addDays(startOfDay(base), spDef(pet.species).waterInterval);
  }
  function sheddingNow(pet) {
    return pet.sheds.some(function (s) { return !s.completedAt; });
  }
  function latestMeasurement(pet) {
    var best = null;
    pet.measurements.forEach(function (m) {
      if (!best || new Date(m.date) > new Date(best.date)) best = m;
    });
    return best;
  }
  function latestClimate(pet) {
    var best = null;
    pet.climates.forEach(function (c) {
      if (!best || new Date(c.date) > new Date(best.date)) best = c;
    });
    return best;
  }

  /* ---------------- 今日代办 ---------------- */
  function todayTasks() {
    var list = [];
    db.pets.forEach(function (pet) {
      if (sheddingNow(pet)) list.push({ pet: pet, kind: 'shed' });
      var fs = feedStatus(pet);
      if (fs.kind !== 'in') list.push({ pet: pet, kind: 'feed' });
      var nw = nextWater(pet);
      if (startOfDay(nw) <= startOfDay(new Date())) list.push({ pet: pet, kind: 'water' });
    });
    if (new Date().getDay() === 0) list.push({ pet: null, kind: 'weigh' });
    var todayKey = new Date().toISOString().slice(0, 10);
    var done = db.settings.doneTasks[todayKey] || [];
    return list.filter(function (tk, i) { return done.indexOf(tk.kind + ':' + (tk.pet ? tk.pet.id : 'all')) < 0; });
  }
  function taskText(tk) {
    if (tk.kind === 'shed') return t('喷湿躲避穴 · 上午');
    if (tk.kind === 'feed') return t('拌钙粉 · 喂食时');
    if (tk.kind === 'water') return t('换水 · 今天');
    return t('称重 · 今天');
  }

  /* ---------------- toast + modal ---------------- */
  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'rc-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('show'); }, 10);
    setTimeout(function () { el.classList.remove('show'); setTimeout(function () { el.remove(); }, 300); }, 2600);
  }
  var modalSubmit = null;
  function openModal(title, bodyHTML, submitLabel, onSubmit) {
    closeModal();
    var wrap = document.createElement('div');
    wrap.className = 'rc-modal-wrap';
    wrap.id = 'rc-modal';
    wrap.innerHTML = '<div class="rc-modal-backdrop" data-action="close-modal"></div>' +
      '<div class="rc-modal" role="dialog"><div class="rc-modal-head"><h3>' + esc(title) + '</h3>' +
      '<button type="button" class="rc-x" data-action="close-modal">✕</button></div>' +
      '<form id="rc-form">' + bodyHTML +
      '<div class="rc-modal-foot"><button type="button" class="rc-btn rc-btn-ghost" data-action="close-modal">' + t('取消') + '</button>' +
      (submitLabel ? '<button type="submit" class="rc-btn rc-btn-primary">' + esc(submitLabel) + '</button>' : '') +
      '</div></form></div>';
    document.body.appendChild(wrap);
    modalSubmit = onSubmit || null;
    var first = wrap.querySelector('input, select, textarea');
    if (first) first.focus();
  }
  function closeModal() {
    var m = $('#rc-modal');
    if (m) m.remove();
    modalSubmit = null;
  }
  function field(label, inner, hint) {
    return '<label class="rc-field"><span>' + esc(label) + '</span>' + inner +
      (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>';
  }
  function confirmModal(title, body, okLabel, onOk) {
    openModal(title, '<p class="rc-confirm">' + body + '</p>', okLabel, function () { closeModal(); onOk(); });
  }

  /* ---------------- Pro ---------------- */
  function needPro(feature) {
    if (state.pro) return false;
    openModal(t('这些功能是 Pro 的一部分'),
      '<p>' + t('一次买断 ¥18，解锁：不限只数、繁殖与血统、兽医档案 PDF 导出、进阶生长洞察、不限生长照片与全部 7 个分享主题。') + '</p>' +
      '<p class="rc-muted">' + t('网页版暂不支持直接购买，请在 App 内解锁 Pro（App 正在审核，上架后可购买）。') + '</p>',
      t('知道了'), function () { closeModal(); });
    return true;
  }
  function freePetLimitReached() {
    return !state.pro && db.pets.length >= 2;
  }

  /* ---------------- render root ---------------- */
  function render() {
    syncStateFromSettings();
    var app = $('#app');
    if (!app) return;
    var html = '';
    html += tabBar();
    if (state.tab === 0) html += state.petId ? detailView(petById(state.petId)) : homeView();
    else if (state.tab === 1) html += rainforestView();
    else if (state.tab === 2) html += timelineView();
    else if (state.tab === 3) html += breedingView();
    else html += settingsView();
    app.innerHTML = html;
    drawCharts();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  }
  function tabBar() {
    var tabs = [t('我的爬宠'), t('雨林'), t('时间线'), t('繁殖'), t('设置')];
    var h = '<nav class="rc-tabs">';
    tabs.forEach(function (name, i) {
      var locked = (i === 3 && !state.pro);
      h += '<button type="button" data-action="tab" data-id="' + i + '" class="rc-tab' +
        (state.tab === i ? ' active' : '') + '">' + esc(name) +
        (locked ? ' 🔒' : '') + '</button>';
    });
    return h + '</nav>';
  }

  /* ---------------- home ---------------- */
  function homeView() {
    var h = '<div class="rc-page">';
    h += '<div class="rc-page-head"><h2>' + t('我的爬宠') + '</h2>' +
      '<button type="button" class="rc-btn rc-btn-primary" data-action="add-pet">' + t('添加宠物') + '</button></div>';
    var tasks = todayTasks();
    if (tasks.length) {
      h += '<div class="rc-tasks"><div class="rc-tasks-title">' + t('今日代办') + '</div>';
      tasks.slice(0, 2).forEach(function (tk) {
        h += '<div class="rc-task"><button type="button" class="rc-check" data-action="done-task" data-id="' +
          tk.kind + ':' + (tk.pet ? tk.pet.id : 'all') + '"></button><span>' +
          (tk.pet ? esc(tk.pet.name) + ' · ' : '') + esc(taskText(tk)) + '</span></div>';
      });
      if (tasks.length > 2) h += '<div class="rc-tasks-more">+' + (tasks.length - 2) + '</div>';
      h += '</div>';
    }
    if (!db.pets.length) {
      h += '<div class="rc-empty"><div class="rc-empty-title">' + t('还没有宠物') + '</div>' +
        '<p>' + t('先加一只宠物，再记喂食、蜕皮和体重。也可以先加载示例数据看看。') + '</p>' +
        '<button type="button" class="rc-btn rc-btn-primary" data-action="add-pet">' + t('添加宠物') + '</button> ' +
        '<button type="button" class="rc-btn" data-action="load-demo">' + t('加载示例数据') + '</button></div>';
    } else {
      h += '<div class="rc-pet-grid">';
      db.pets.forEach(function (pet) { h += petCard(pet); });
      h += '</div>';
    }
    return h + '</div>';
  }
  function petCard(pet) {
    var fs = feedStatus(pet);
    var feedLabel = fs.kind === 'today' ? t('今天喂食') : fs.kind === 'overdue'
      ? t('喂食已逾期 %d 天', fs.days) : t('%d 天后喂食', fs.days);
    var latest = latestMeasurement(pet);
    var isFish = spDef(pet.species).isFish;
    var stat1 = isFish
      ? (pet.count != null ? t('共 %d 只', pet.count) : '')
      : (latest && latest.weightGrams != null ? fmtNum(latest.weightGrams, 1) + ' g' : '—');
    var stat1Label = isFish ? t('数量') : t('体重');
    var stat2 = sheddingNow(pet) ? t('蜕皮中') : t('蜕皮 %d 次', pet.sheds.filter(function (s) { return s.completedAt; }).length);
    var stat3 = isFish ? t('换水 %d 次', pet.waterChanges.length) : feedLabel;
    return '<article class="rc-pet-card" data-action="open-pet" data-id="' + pet.id + '">' +
      '<img class="rc-pet-thumb" src="' + paintingFor(pet) + '" alt="" loading="lazy">' +
      '<div class="rc-pet-info"><div class="rc-pet-name">' + esc(pet.name) + '</div>' +
      '<div class="rc-pet-sub">' + esc(spName(pet.species)) + ' · ' + esc(colorName(pet)) + ' · ' + esc(sexName(pet.sex)) + '</div>' +
      '<div class="rc-pet-stats">' +
      '<span><b>' + esc(stat1) + '</b>' + esc(stat1Label) + '</span>' +
      '<span><b>' + esc(stat2) + '</b>' + esc(isFish ? t('换水') : t('蜕皮')) + '</span>' +
      '<span><b>' + esc(stat3) + '</b>' + esc(isFish ? t('换水') : t('喂食')) + '</span>' +
      '</div></div></article>';
  }

  /* ---------------- charts (canvas) ---------------- */
  function drawCharts() {
    $$('canvas[data-chart]').forEach(function (cv) {
      var kind = cv.getAttribute('data-chart');
      try {
        if (kind === 'line') drawLine(cv, JSON.parse(cv.getAttribute('data-series')), JSON.parse(cv.getAttribute('data-opts') || '{}'));
        else if (kind === 'bars') drawBars(cv, JSON.parse(cv.getAttribute('data-series')), JSON.parse(cv.getAttribute('data-opts') || '{}'));
      } catch (e) { /* malformed chart data: leave blank */ }
    });
  }
  function setupCanvas(cv) {
    var dpr = window.devicePixelRatio || 1;
    var w = cv.clientWidth || 300, h = cv.clientHeight || 160;
    cv.width = w * dpr; cv.height = h * dpr;
    var ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx: ctx, w: w, h: h };
  }
  function drawLine(cv, series, opts) {
    var s = setupCanvas(cv), ctx = s.ctx;
    var padL = 44, padR = 10, padT = 12, padB = 22;
    var allX = [], allY = [];
    series.forEach(function (sr) { sr.points.forEach(function (p) { allX.push(p[0]); allY.push(p[1]); }); });
    if (!allX.length) return;
    var minX = Math.min.apply(null, allX), maxX = Math.max.apply(null, allX);
    var minY = Math.min.apply(null, allY), maxY = Math.max.apply(null, allY);
    if (opts.band && opts.band.length) {
      opts.band.forEach(function (b) { minY = Math.min(minY, b[1]); maxY = Math.max(maxY, b[2]); });
    }
    if (maxX === minX) maxX = minX + 1;
    if (maxY === minY) maxY = minY + 1;
    var X = function (x) { return padL + (x - minX) / (maxX - minX) * (s.w - padL - padR); };
    var Y = function (y) { return s.h - padB - (y - minY) / (maxY - minY) * (s.h - padT - padB); };
    ctx.font = '11px -apple-system, sans-serif';
    ctx.fillStyle = '#9AA78F';
    ctx.strokeStyle = '#243528';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 3; g++) {
      var gy = minY + (maxY - minY) * g / 3, yy = Y(gy);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(s.w - padR, yy); ctx.stroke();
      ctx.fillText(fmtNum(gy, 0), 4, yy + 4);
    }
    if (opts.band && opts.band.length) {
      ctx.fillStyle = 'rgba(224,164,88,0.12)';
      ctx.beginPath();
      opts.band.forEach(function (b, i) { var x = X(b[0]), y = Y(b[2]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      for (var i = opts.band.length - 1; i >= 0; i--) ctx.lineTo(X(opts.band[i][0]), Y(opts.band[i][1]));
      ctx.closePath(); ctx.fill();
    }
    series.forEach(function (sr) {
      ctx.strokeStyle = sr.color || '#E0A458';
      ctx.lineWidth = 2;
      ctx.beginPath();
      sr.points.forEach(function (p, i) { i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); });
      ctx.stroke();
      ctx.fillStyle = sr.color || '#E0A458';
      sr.points.forEach(function (p) { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 3, 0, 7); ctx.fill(); });
    });
    ctx.fillStyle = '#9AA78F';
    ctx.fillText(fmtNum(minX, 0), padL, s.h - 6);
    ctx.fillText(fmtNum(maxX, 0), s.w - padR - 20, s.h - 6);
  }
  function drawBars(cv, series, opts) {
    var s = setupCanvas(cv), ctx = s.ctx;
    var padL = 30, padR = 8, padT = 10, padB = 20;
    var maxV = 1;
    series.values.forEach(function (v) { if (v > maxV) maxV = v; });
    var bw = (s.w - padL - padR) / series.values.length;
    ctx.font = '11px -apple-system, sans-serif';
    ctx.fillStyle = '#9AA78F';
    series.values.forEach(function (v, i) {
      var bh = (s.h - padT - padB) * v / maxV;
      ctx.fillStyle = '#E0A458';
      ctx.fillRect(padL + i * bw + 4, s.h - padB - bh, bw - 8, bh);
      if (v > 0) { ctx.fillStyle = '#F2EBDD'; ctx.fillText(String(v), padL + i * bw + bw / 2 - 3, s.h - padB - bh - 4); }
      if (series.labels && series.labels[i]) {
        ctx.fillStyle = '#9AA78F';
        ctx.fillText(series.labels[i], padL + i * bw + bw / 2 - 6, s.h - 6);
      }
    });
  }

  /* ---------------- pet detail ---------------- */
  function detailView(pet) {
    if (!pet) { state.petId = null; return homeView(); }
    var sp = spDef(pet.species), isFish = sp.isFish;
    var fs = feedStatus(pet);
    var latest = latestMeasurement(pet);
    var h = '<div class="rc-page rc-detail">';
    h += '<button type="button" class="rc-back" data-action="back-home">← ' + t('我的爬宠') + '</button>';
    h += '<div class="rc-detail-head"><img src="' + paintingFor(pet) + '" alt="">' +
      '<div><h2>' + esc(pet.name) + '</h2><div class="rc-muted">' +
      esc(spName(pet.species)) + ' · ' + esc(colorName(pet)) + ' · ' + esc(sexName(pet.sex)) +
      ' · ' + t('%d 个月', ageMonths(pet.birthDate)) +
      (pet.count > 1 ? ' · ' + t('共 %d 只', pet.count) : '') + '</div>' +
      '<div class="rc-detail-actions"><button type="button" class="rc-btn" data-action="edit-pet" data-id="' + pet.id + '">' + t('编辑') + '</button> ' +
      '<button type="button" class="rc-btn rc-btn-danger-ghost" data-action="delete-pet" data-id="' + pet.id + '">' + t('删除') + '</button></div></div></div>';
    h += '<div class="rc-stat-row">' +
      statCell(t('下次喂食'), fs.kind === 'today' ? t('今天') : fs.kind === 'overdue' ? t('已逾期 %d 天', fs.days) : fmtDate(fs.next.toISOString(), false)) +
      statCell(isFish ? t('数量') : t('体重'), isFish ? t('共 %d 只', pet.count) : (latest && latest.weightGrams != null ? fmtNum(latest.weightGrams, 1) + ' g' : '—')) +
      statCell(isFish ? t('换水') : t('蜕皮'), isFish ? t('%d 次', pet.waterChanges.length) : t('%d 次', pet.sheds.filter(function (s) { return s.completedAt; }).length)) +
      statCell(t('喂食间隔'), t('%d 天', pet.feedingIntervalDays || sp.feedInterval)) +
      '</div>';
    if (pet.notes) h += '<p class="rc-notes">' + esc(pet.notes) + '</p>';
    h += feedSection(pet);
    if (!isFish) h += shedSection(pet);
    h += measureSection(pet);
    h += climateSection(pet);
    h += waterSection(pet);
    h += photoSection(pet);
    h += healthSection(pet);
    return h + '</div>';
  }
  function statCell(label, value) {
    return '<div class="rc-stat"><div class="rc-stat-v">' + esc(value) + '</div><div class="rc-stat-l">' + esc(label) + '</div></div>';
  }
  function sectionHead(title, btnLabel, action, id) {
    return '<div class="rc-sec-head"><h3>' + esc(title) + '</h3>' +
      (btnLabel ? '<button type="button" class="rc-btn rc-btn-small" data-action="' + action + '" data-id="' + (id || '') + '">' + esc(btnLabel) + '</button>' : '') + '</div>';
  }
  function recList(items, renderItem, emptyText) {
    if (!items.length) return '<p class="rc-muted">' + esc(emptyText) + '</p>';
    return '<ul class="rc-rec-list">' + items.map(renderItem).join('') + '</ul>';
  }
  function delBtn(action, id) {
    return '<button type="button" class="rc-del" data-action="' + action + '" data-id="' + id + '" title="' + t('删除') + '">✕</button>';
  }
  function feedSummary(f, pet) {
    if (f.refused) return t('拒食');
    if (spDef(pet.species).isFish) return t('喂食');
    return t('吃了 %d 只', f.preyCount);
  }
  function feedSection(pet) {
    var h = '<section class="rc-sec">' + sectionHead(t('喂食记录（%d）', pet.feedings.length), t('记一次喂食'), 'add-feeding', pet.id);
    var items = pet.feedings.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 20);
    h += recList(items, function (f) {
      return '<li><span class="rc-rec-date">' + fmtDate(f.date) + '</span><span>' + esc(feedSummary(f, pet)) +
        (f.preyType ? ' · ' + esc(f.preyType) : '') + (f.supplement && f.supplement !== '无' ? ' · ' + esc(f.supplement) : '') +
        (f.note ? ' · ' + esc(f.note) : '') + '</span>' + delBtn('del-feeding', pet.id + '|' + f.id) + '</li>';
    }, t('还没有喂食记录')) + '</section>';
    return h;
  }
  function shedSection(pet) {
    var h = '<section class="rc-sec">' + sectionHead(t('蜕皮记录（%d）', pet.sheds.length), '', '', '');
    var inProg = pet.sheds.find(function (s) { return !s.completedAt; });
    h += '<div class="rc-sec-actions">';
    if (inProg) h += '<button type="button" class="rc-btn rc-btn-primary" data-action="finish-shed" data-id="' + pet.id + '">' + t('完成蜕皮') + '</button>';
    else h += '<button type="button" class="rc-btn rc-btn-primary" data-action="start-shed" data-id="' + pet.id + '">' + t('开始蜕皮') + '</button>';
    h += '</div>';
    var items = pet.sheds.slice().sort(function (a, b) { return new Date(b.startedAt) - new Date(a.startedAt); });
    h += recList(items, function (s) {
      return '<li><span class="rc-rec-date">' + fmtDate(s.startedAt) + '</span><span>' +
        (s.completedAt ? t('已完成 · %s', fmtDate(s.completedAt)) : t('蜕皮中')) +
        (s.note ? ' · ' + esc(s.note) : '') + '</span>' + delBtn('del-shed', pet.id + '|' + s.id) + '</li>';
    }, t('还没有蜕皮记录')) + '</section>';
    return h;
  }
  function measureSection(pet) {
    var isFish = spDef(pet.species).isFish;
    var title = isFish ? t('数量记录（%d）', pet.measurements.length) : t('体重记录（%d）', pet.measurements.length);
    var btnLabel = isFish ? t('记一次数量') : t('记一次体重');
    var h = '<section class="rc-sec">' + sectionHead(title, btnLabel, 'add-measure', pet.id);
    var pts = pet.measurements.slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    if (isFish) {
      var cps = pts.filter(function (m) { return m.count != null; })
        .map(function (m) { return [monthAge(pet, m.date), m.count]; });
      if (cps.length > 1) h += '<canvas class="rc-chart" data-chart="line" data-series=\'' +
        JSON.stringify([{ color: '#8FB573', points: cps }]) + '\'></canvas>';
      if (cps.length) {
        var last = cps[cps.length - 1][1], prev = cps.length > 1 ? cps[cps.length - 2][1] : null;
        h += '<p class="rc-muted">' + t('当前共 %d 只', last) + (prev != null ? ' · ' + (last > prev ? t('↑%d 只', last - prev) : last < prev ? t('↓%d 只', prev - last) : t('无变化')) : '') + '</p>';
      }
    } else {
      var wp = pts.filter(function (m) { return m.weightGrams != null; })
        .map(function (m) { return [monthAge(pet, m.date), m.weightGrams]; });
      var lp = pts.filter(function (m) { return m.lengthCm != null; })
        .map(function (m) { return [monthAge(pet, m.date), m.lengthCm]; });
      if (wp.length > 1) h += '<div class="rc-chart-label">' + t('体重（克）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' +
        JSON.stringify([{ color: '#E0A458', points: wp }]) + '\'></canvas>';
      if (lp.length > 1) h += '<div class="rc-chart-label">' + t('体长（厘米）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' +
        JSON.stringify([{ color: '#8FB573', points: lp }]) + '\'></canvas>';
    }
    h += recList(pts.slice().reverse().slice(0, 20), function (m) {
      var sum = isFish ? (m.count != null ? t('共 %d 只', m.count) : '') :
        ((m.weightGrams != null ? fmtNum(m.weightGrams, 1) + ' g' : '') +
        (m.lengthCm != null ? ' · ' + fmtNum(m.lengthCm, 1) + ' cm' : ''));
      return '<li><span class="rc-rec-date">' + fmtDate(m.date) + '</span><span>' + esc(sum) +
        (m.note ? ' · ' + esc(m.note) : '') + '</span>' + delBtn('del-measure', pet.id + '|' + m.id) + '</li>';
    }, t('还没有记录')) + '</section>';
    return h;
  }
  function monthAge(pet, dateISO) {
    return Math.max(0, (new Date(dateISO) - new Date(pet.birthDate)) / (30.4 * DAY));
  }
  function climateSection(pet) {
    var sp = spDef(pet.species);
    var h = '<section class="rc-sec">' + sectionHead(t('温湿度记录（%d）', pet.climates.length), t('记一次温湿度'), 'add-climate', pet.id);
    h += '<p class="rc-muted">' + t('适宜范围：%d–%d°C，湿度 %d–%d%%', sp.temp[0], sp.temp[1], sp.hum[0], sp.hum[1]) + '</p>';
    var pts = pet.climates.slice().sort(function (a, b) { return new Date(a.date) - new Date(b.date); }).slice(-30);
    var tp = pts.filter(function (c) { return c.temperatureC != null; })
      .map(function (c, i) { return [i, c.temperatureC]; });
    var hp = pts.filter(function (c) { return c.humidityPct != null; })
      .map(function (c, i) { return [i, c.humidityPct]; });
    if (tp.length > 1) h += '<div class="rc-chart-label">' + t('温度（°C）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' +
      JSON.stringify([{ color: '#E0A458', points: tp }]) + '\'></canvas>';
    if (hp.length > 1) h += '<div class="rc-chart-label">' + t('湿度（%）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' +
      JSON.stringify([{ color: '#8FB573', points: hp }]) + '\'></canvas>';
    h += recList(pts.slice().reverse().slice(0, 10), function (c) {
      var out = (c.temperatureC != null && (c.temperatureC < sp.temp[0] || c.temperatureC > sp.temp[1])) ||
        (c.humidityPct != null && (c.humidityPct < sp.hum[0] || c.humidityPct > sp.hum[1]));
      return '<li' + (out ? ' class="rc-out"' : '') + '><span class="rc-rec-date">' + fmtDate(c.date) + '</span><span>' +
        (c.temperatureC != null ? fmtNum(c.temperatureC, 1) + '°C' : '') +
        (c.humidityPct != null ? ' · ' + fmtNum(c.humidityPct, 0) + '%' : '') +
        (out ? ' · ' + t('超出适宜范围') : '') + (c.note ? ' · ' + esc(c.note) : '') + '</span>' +
        delBtn('del-climate', pet.id + '|' + c.id) + '</li>';
    }, t('还没有温湿度记录')) + '</section>';
    return h;
  }
  function waterSection(pet) {
    var h = '<section class="rc-sec">' + sectionHead(t('换水记录（%d）', pet.waterChanges.length), t('记一次换水'), 'add-water', pet.id);
    var items = pet.waterChanges.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    h += recList(items, function (w) {
      return '<li><span class="rc-rec-date">' + fmtDate(w.date) + '</span><span>' + esc(w.note || t('换水')) + '</span>' +
        delBtn('del-water', pet.id + '|' + w.id) + '</li>';
    }, t('还没有换水记录')) + '</section>';
    return h;
  }
  function photoSection(pet) {
    var h = '<section class="rc-sec">' + sectionHead(t('生长照片（%d）', pet.photos.length), t('添加照片'), 'add-photo', pet.id);
    if (!pet.photos.length) return h + '<p class="rc-muted">' + t('还没有生长照片。') + '</p></section>';
    h += '<div class="rc-photos">';
    pet.photos.forEach(function (ph, i) {
      h += '<figure class="rc-photo" data-action="view-photo" data-id="' + pet.id + '|' + i + '">' +
        '<img src="' + ph.data + '" alt="" loading="lazy"><figcaption>' + fmtDate(ph.date) + '</figcaption></figure>';
    });
    return h + '</div></section>';
  }
  function healthSection(pet) {
    var h = '<section class="rc-sec">' + sectionHead(t('健康档案'), '', '', '');
    h += '<div class="rc-sec-actions"><button type="button" class="rc-btn" data-action="add-vet" data-id="' + pet.id + '">' + t('添加就诊') + '</button> ' +
      '<button type="button" class="rc-btn" data-action="add-med" data-id="' + pet.id + '">' + t('添加用药') + '</button> ' +
      '<button type="button" class="rc-btn" data-action="export-health-pdf" data-id="' + pet.id + '">' + t('导出健康档案 PDF') + '</button></div>';
    h += '<h4>' + t('就诊记录') + '</h4>';
    h += recList(pet.vetVisits.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }), function (v) {
      return '<li><span class="rc-rec-date">' + fmtDate(v.date) + '</span><span>' + esc(v.clinic || '') +
        (v.reason ? ' · ' + esc(v.reason) : '') + (v.diagnosis ? ' · ' + esc(v.diagnosis) : '') +
        (v.cost ? ' · ¥' + fmtNum(v.cost, 0) : '') + '</span>' + delBtn('del-vet', pet.id + '|' + v.id) + '</li>';
    }, t('还没有就诊记录'));
    h += '<h4>' + t('用药记录') + '</h4>';
    h += recList(pet.medications, function (m) {
      var active = (!m.endDate || new Date(m.endDate) >= startOfDay(new Date()));
      return '<li><span class="rc-rec-date">' + fmtDate(m.startDate) + '</span><span>' + esc(m.name) +
        (m.dose ? ' · ' + esc(m.dose) : '') + (m.frequency ? ' · ' + esc(m.frequency) : '') +
        (active ? ' · ' + t('用药中') : '') + '</span>' + delBtn('del-med', pet.id + '|' + m.id) + '</li>';
    }, t('还没有用药记录')) + '</section>';
    return h;
  }

  /* ---------------- rainforest ---------------- */
  function themeName(theme) {
    var names = { rainforest: '雨林', dune: '沙丘', midnight: '深夜', nightRain: '夜雨林',
      aurora: '极光', neonJungle: '霓虹雨林', midnightGarden: '暗夜花园' };
    var zh = names[theme] || theme;
    return state.lang === 'zh' ? zh : (D.I18N[zh] || zh);
  }
  function themeDesc(theme) {
    var d = { rainforest: '雨林场景，免费默认', dune: '金色沙丘水彩场景', midnight: '月夜雨林水彩场景',
      nightRain: '雨夜雨林水彩场景，荧光菌菇与萤火虫', aurora: '极光夜空水彩场景',
      neonJungle: '霓虹雨林水彩场景', midnightGarden: '暗夜花园水彩场景' };
    return state.lang === 'zh' ? d[theme] : (D.I18N[d[theme]] || d[theme]);
  }
  function isProTheme(theme) { return theme !== 'rainforest'; }
  function rainforestView() {
    var theme = state.theme;
    var wide = window.innerWidth > 720;
    var sceneSrc = 'img/scenes/' + theme + (wide ? '-wide' : '') + '.jpg';
    var h = '<div class="rc-page rc-rain">';
    h += '<div class="rc-page-head"><h2>' + t('雨林') + '</h2>' +
      '<button type="button" class="rc-btn rc-btn-primary" data-action="share-rainforest">' + t('分享雨林') + '</button></div>';
    h += '<div class="rc-theme-chips">';
    D.THEMES.forEach(function (th) {
      var locked = isProTheme(th) && !state.pro;
      h += '<button type="button" data-action="pick-theme" data-id="' + th + '" class="rc-chip' +
        (theme === th ? ' active' : '') + '">' + esc(themeName(th)) + (locked ? ' 🔒' : '') + '</button>';
    });
    h += '</div>';
    h += '<div class="rc-scene" id="rc-scene"><img src="' + sceneSrc + '" alt="' + esc(themeName(theme)) + '">' +
      D.SPECIES_ORDER.map(function (sp) { return rainDot(sp); }).join('') + '</div>';
    h += '<p class="rc-muted rc-center">' + esc(themeDesc(theme)) + ' · ' +
      t('住着 %d 只', db.pets.length) + '</p>';
    if (state.rfPetId) h += rainInfoCard(petById(state.rfPetId));
    else if (state.rfUnowned) h += rainUnownedCard(state.rfUnowned);
    return h + '</div>';
  }
  function rainDot(species) {
    var dot = D.DOTS[state.theme][species];
    var pets = speciesPets(species);
    var owned = pets.length > 0;
    var cls = owned ? 'rc-dot owned' : 'rc-dot empty';
    var color = owned ? 'rgb(' + colorOpt(pets[0]).rgb.join(',') + ')' : 'transparent';
    var badge = owned && pets.length > 1 ? '<span class="rc-dot-n">×' + pets.length + '</span>' : '';
    return '<button type="button" class="' + cls + '" style="left:' + (dot[0] * 100) + '%;top:' + (dot[1] * 100) +
      '%;' + (owned ? 'background:' + color + ';' : '') + '" data-action="' + (owned ? 'rf-pet' : 'rf-unowned') +
      '" data-id="' + species + '" title="' + esc(spName(species)) + '">' + badge + '</button>';
  }
  function rainInfoCard(pet) {
    if (!pet) return '';
    var fs = feedStatus(pet);
    var latest = latestMeasurement(pet);
    var isFish = spDef(pet.species).isFish;
    return '<div class="rc-info-card"><button type="button" class="rc-x" data-action="rf-close">✕</button>' +
      '<img src="' + paintingFor(pet) + '" alt=""><div><h3>' + esc(pet.name) + '</h3>' +
      '<p class="rc-muted">' + esc(spName(pet.species)) + ' · ' + esc(colorName(pet)) + ' · ' + esc(sexName(pet.sex)) + '</p>' +
      '<p>' + (isFish ? t('共 %d 只', pet.count) : (latest && latest.weightGrams != null ? fmtNum(latest.weightGrams, 1) + ' g' : '—')) +
      ' · ' + (fs.kind === 'today' ? t('今天喂食') : fs.kind === 'overdue' ? t('喂食已逾期 %d 天', fs.days) : t('%d 天后喂食', fs.days)) + '</p>' +
      '<div><button type="button" class="rc-btn rc-btn-small" data-action="open-pet" data-id="' + pet.id + '">' + t('查看详情') + '</button> ' +
      '<button type="button" class="rc-btn rc-btn-small" data-action="share-pet" data-id="' + pet.id + '">' + t('分享') + '</button></div>' +
      '</div></div>';
  }
  function rainUnownedCard(species) {
    return '<div class="rc-info-card"><button type="button" class="rc-x" data-action="rf-close">✕</button>' +
      '<img src="' + paintingFor({ species: species, color: spDef(species).colors[0].id }) + '" alt=""><div><h3>' +
      esc(spName(species)) + '</h3><p class="rc-muted">' + t('还没有养这只。') + '</p>' +
      '<button type="button" class="rc-btn rc-btn-primary rc-btn-small" data-action="add-pet-species" data-id="' + species + '">' +
      t('添加这只') + '</button></div></div>';
  }

  /* ---------------- timeline ---------------- */
  var TL_KINDS = ['all', 'feeding', 'shed', 'measurement', 'climate', 'water'];
  function tlKindName(kind) {
    var m = { all: '全部', feeding: '喂食', shed: '蜕皮', measurement: '生长', climate: '温湿度', water: '换水' };
    return state.lang === 'zh' ? m[kind] : (WEB_I18N[m[kind]] || D.I18N[m[kind]] || m[kind]);
  }
  function tlPets() {
    return state.tlPetId === 'all' ? db.pets : db.pets.filter(function (p) { return p.id === state.tlPetId; });
  }
  function allRecords(pets) {
    var recs = [];
    pets.forEach(function (pet) {
      pet.feedings.forEach(function (f) { recs.push({ kind: 'feeding', date: f.date, pet: pet, data: f }); });
      pet.sheds.forEach(function (s) { recs.push({ kind: 'shed', date: s.startedAt, pet: pet, data: s }); });
      pet.measurements.forEach(function (m) { recs.push({ kind: 'measurement', date: m.date, pet: pet, data: m }); });
      pet.climates.forEach(function (c) { recs.push({ kind: 'climate', date: c.date, pet: pet, data: c }); });
      pet.waterChanges.forEach(function (w) { recs.push({ kind: 'water', date: w.date, pet: pet, data: w }); });
    });
    recs.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    return recs;
  }
  function timelineView() {
    if (state.insights) return insightsView();
    var pets = tlPets();
    var h = '<div class="rc-page">';
    h += '<div class="rc-page-head"><h2>' + t('时间线') + '</h2>' +
      '<button type="button" class="rc-btn rc-btn-primary" data-action="share-timeline">' + t('分享') + '</button></div>';
    h += '<div class="rc-pills">';
    TL_KINDS.forEach(function (k) {
      h += '<button type="button" data-action="tl-kind" data-id="' + k + '" class="rc-pill' +
        (state.tlKind === k ? ' active' : '') + '">' + esc(tlKindName(k)) + '</button>';
    });
    h += '</div>';
    h += '<div class="rc-focus"><label>' + t('只看') + ' <select data-change="tl-pet">' +
      '<option value="all"' + (state.tlPetId === 'all' ? ' selected' : '') + '>' + t('全部宠物') + '</option>' +
      db.pets.map(function (p) {
        return '<option value="' + p.id + '"' + (state.tlPetId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
      }).join('') + '</select></label></div>';
    var recs = allRecords(pets);
    var filtered = state.tlKind === 'all' ? recs : recs.filter(function (r) { return r.kind === state.tlKind; });
    h += '<div class="rc-sec"><h3>' + t('记录热力') + '</h3>' + heatmapHTML(recs) + '</div>';
    if (state.tlKind === 'all' || state.tlKind === 'feeding') h += feedingStatsCard(pets);
    if (state.tlKind === 'all' || state.tlKind === 'measurement') h += growthCard(pets);
    if (state.tlKind === 'all' || state.tlKind === 'climate') h += climateCard(pets);
    h += '<div class="rc-sec"><div class="rc-sec-head"><h3>' + t('生长洞察') + '</h3>' +
      '<button type="button" class="rc-btn rc-btn-small" data-action="open-insights">' + t('查看') + ' 🔒'.replace(' 🔒', state.pro ? '' : ' 🔒') + '</button></div>' +
      '<p class="rc-muted">' + t('品种平均带、多宠对比与预警。') + '</p></div>';
    h += '<div class="rc-sec"><h3>' + t('全部记录（%d）', filtered.length) + '</h3>';
    if (!filtered.length) h += '<p class="rc-muted">' + t('还没有记录。') + '</p>';
    else h += '<ul class="rc-rec-list">' + filtered.slice(0, 60).map(function (r) {
      return '<li><span class="rc-rec-date">' + fmtDate(r.date) + '</span><span><b>' + esc(r.pet.name) + '</b> · ' +
        esc(tlKindName(r.kind)) + ' · ' + esc(tlRecordSummary(r)) + '</span></li>';
    }).join('') + '</ul>';
    return h + '</div></div>';
  }
  function tlRecordSummary(r) {
    if (r.kind === 'feeding') return feedSummary(r.data, r.pet);
    if (r.kind === 'shed') return r.data.completedAt ? t('已完成') : t('蜕皮中');
    if (r.kind === 'measurement') {
      if (r.data.count != null) return t('共 %d 只', r.data.count);
      return ((r.data.weightGrams != null ? fmtNum(r.data.weightGrams, 1) + ' g' : '') +
        (r.data.lengthCm != null ? ' · ' + fmtNum(r.data.lengthCm, 1) + ' cm' : '')) || '—';
    }
    if (r.kind === 'climate') return (r.data.temperatureC != null ? fmtNum(r.data.temperatureC, 1) + '°C' : '') +
      (r.data.humidityPct != null ? ' · ' + fmtNum(r.data.humidityPct, 0) + '%' : '');
    return r.data.note || t('换水');
  }
  function heatmapHTML(recs) {
    var counts = {};
    recs.forEach(function (r) {
      var k = new Date(r.date).toISOString().slice(0, 10);
      counts[k] = (counts[k] || 0) + 1;
    });
    var cells = '';
    var today = startOfDay(new Date());
    /* Percentile shading: the demo seed logs every day, so daily counts sit
       in a tight band (e.g. 7..19) and any fixed or min-max 3-way split puts
       ~all cells in one shade. Quintile cutoffs from the actual values spread
       the cells across 5 shades so real variation stays visible. */
    var vals = [];
    for (var w0 = 4; w0 >= 0; w0--) for (var d0 = 6; d0 >= 0; d0--) {
      var day0 = new Date(today.getTime() - (w0 * 7 + d0) * DAY);
      vals.push(counts[day0.toISOString().slice(0, 10)] || 0);
    }
    vals.sort(function (a, b) { return a - b; });
    var cuts = [vals[7], vals[14], vals[21], vals[28]];
    for (var w = 4; w >= 0; w--) {
      for (var d = 6; d >= 0; d--) {
        var day = new Date(today.getTime() - (w * 7 + d) * DAY);
        var k = day.toISOString().slice(0, 10);
        var c = counts[k] || 0;
        var lvl = 0;
        if (c > 0) { lvl = 1; for (var ci = 0; ci < 4; ci++) if (c > cuts[ci]) lvl = ci + 2; }
        cells += '<span class="rc-heat lvl' + lvl + '" title="' + k + ' · ' + c + '"></span>';
      }
    }
    return '<div class="rc-heatmap">' + cells + '</div><p class="rc-muted">' + t('最近 5 周，每天记录越多颜色越深。') + '</p>';
  }
  function feedingStatsCard(pets) {
    var weeks = [];
    for (var i = 7; i >= 0; i--) {
      var end = startOfDay(new Date(Date.now() - i * 7 * DAY));
      var start = new Date(end.getTime() - 7 * DAY);
      var n = 0;
      pets.forEach(function (p) {
        p.feedings.forEach(function (f) {
          var d = new Date(f.date);
          if (!f.refused && d >= start && d < end) n++;
        });
      });
      weeks.push(n);
    }
    var total = weeks.reduce(function (a, b) { return a + b; }, 0);
    var labels = weeks.map(function (_, i) { return (i === 7 ? t('本周') : ''); });
    return '<div class="rc-sec"><h3>' + t('喂食统计') + '</h3>' +
      '<p class="rc-muted">' + t('近 8 周共喂食 %d 次', total) + '</p>' +
      '<canvas class="rc-chart" data-chart="bars" data-series=\'' +
      JSON.stringify({ values: weeks, labels: labels }) + '\'></canvas></div>';
  }
  function growthCard(pets) {
    var h = '<div class="rc-sec"><h3>' + t('生长曲线') + '</h3>';
    var fishPets = pets.filter(function (p) { return spDef(p.species).isFish; });
    var otherPets = pets.filter(function (p) { return !spDef(p.species).isFish; });
    if (fishPets.length) {
      var series = fishPets.map(function (p) {
        return { color: '#8FB573', points: p.measurements.filter(function (m) { return m.count != null; })
          .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })
          .map(function (m) { return [monthAge(p, m.date), m.count]; }) };
      }).filter(function (s) { return s.points.length > 1; });
      if (series.length) h += '<div class="rc-chart-label">' + t('数量（只）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify(series) + '\'></canvas>';
    }
    var wseries = otherPets.map(function (p, i) {
      return { color: ['#E0A458', '#8FB573', '#7FA8C9', '#D9B45C'][i % 4],
        points: p.measurements.filter(function (m) { return m.weightGrams != null; })
          .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })
          .map(function (m) { return [monthAge(p, m.date), m.weightGrams]; }) };
    }).filter(function (s) { return s.points.length > 1; });
    if (wseries.length) h += '<div class="rc-chart-label">' + t('体重（克）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify(wseries) + '\'></canvas>';
    if (!fishPets.length && !wseries.length) h += '<p class="rc-muted">' + t('还没有足够的生长记录。') + '</p>';
    return h + '</div>';
  }
  function climateCard(pets) {
    var h = '<div class="rc-sec"><h3>' + t('温湿度 30 天') + '</h3>';
    var all = [];
    pets.forEach(function (p) { p.climates.forEach(function (c) { all.push(c); }); });
    all.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
    var last30 = all.slice(-30);
    var tp = last30.filter(function (c) { return c.temperatureC != null; }).map(function (c, i) { return [i, c.temperatureC]; });
    var hp = last30.filter(function (c) { return c.humidityPct != null; }).map(function (c, i) { return [i, c.humidityPct]; });
    if (tp.length > 1) h += '<div class="rc-chart-label">' + t('温度（°C）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify([{ color: '#E0A458', points: tp }]) + '\'></canvas>';
    if (hp.length > 1) h += '<div class="rc-chart-label">' + t('湿度（%）') + '</div><canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify([{ color: '#8FB573', points: hp }]) + '\'></canvas>';
    if (!tp.length && !hp.length) h += '<p class="rc-muted">' + t('还没有温湿度记录。') + '</p>';
    return h + '</div>';
  }
  /* ---------------- growth insights (Pro) ---------------- */
  function insightsView() {
    var h = '<div class="rc-page"><button type="button" class="rc-back" data-action="close-insights">← ' + t('时间线') + '</button>';
    if (!state.pro) {
      return h + '<div class="rc-empty"><div class="rc-empty-title">' + t('进阶生长洞察是 Pro 功能') + '</div>' +
        '<p>' + t('品种平均带、多宠对比与预警，一次买断 ¥18 解锁。') + '</p>' +
        '<button type="button" class="rc-btn rc-btn-primary" data-action="pro-upsell">' + t('了解 Pro') + '</button></div></div>';
    }
    var species = state.insightSpecies || (db.pets[0] ? db.pets[0].species : 'leopardGecko');
    var sp = spDef(species);
    h += '<h2>' + t('生长洞察') + '</h2>';
    h += '<div class="rc-focus"><label>' + t('品种') + ' <select data-change="insight-species">' +
      D.SPECIES_ORDER.map(function (s) {
        return '<option value="' + s + '"' + (species === s ? ' selected' : '') + '>' + esc(spName(s)) + '</option>';
      }).join('') + '</select></label></div>';
    var pets = speciesPets(species);
    if (sp.isFish) {
      var series = pets.map(function (p) {
        return { color: '#8FB573', points: p.measurements.filter(function (m) { return m.count != null; })
          .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })
          .map(function (m) { return [monthAge(p, m.date), m.count]; }) };
      }).filter(function (s) { return s.points.length > 0; });
      h += '<div class="rc-sec"><h3>' + t('数量对比 · %s', spName(species)) + '</h3>';
      if (series.length && series.some(function (s) { return s.points.length > 1; })) {
        h += '<canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify(series) + '\'></canvas>';
      } else h += '<p class="rc-muted">' + t('这个品种还没有数量记录，在详情页记一次数量就能看到对比。') + '</p>';
      h += '<p class="rc-muted">' + t('横轴是月龄（出生到记录日的月数），纵轴是只数。每天记一次总数，曲线就是鱼群的变化。') + '</p></div>';
    } else {
      h += '<div class="rc-sec"><h3>' + t('体重对比 · %s', spName(species)) + '</h3>';
      var wseries = pets.map(function (p, i) {
        return { color: ['#E0A458', '#8FB573', '#7FA8C9'][i % 3],
          points: p.measurements.filter(function (m) { return m.weightGrams != null; })
            .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })
            .map(function (m) { return [monthAge(p, m.date), m.weightGrams]; }) };
      }).filter(function (s) { return s.points.length > 0; });
      if (wseries.length && wseries.some(function (s) { return s.points.length > 1; })) {
        h += '<canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify(wseries) +
          '\' data-opts=\'' + JSON.stringify({ band: sp.weightRef }) + '\'></canvas>';
      } else h += '<p class="rc-muted">' + t('还没有足够的体重记录。') + '</p>';
      h += '</div><div class="rc-sec"><h3>' + t('体长对比 · %s', spName(species)) + '</h3>';
      var lseries = pets.map(function (p, i) {
        return { color: ['#E0A458', '#8FB573', '#7FA8C9'][i % 3],
          points: p.measurements.filter(function (m) { return m.lengthCm != null; })
            .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })
            .map(function (m) { return [monthAge(p, m.date), m.lengthCm]; }) };
      }).filter(function (s) { return s.points.length > 0; });
      if (lseries.length && lseries.some(function (s) { return s.points.length > 1; })) {
        h += '<canvas class="rc-chart" data-chart="line" data-series=\'' + JSON.stringify(lseries) +
          '\' data-opts=\'' + JSON.stringify({ band: sp.lengthRef }) + '\'></canvas>';
      } else h += '<p class="rc-muted">' + t('还没有足够的体长记录。') + '</p>';
      h += '</div>';
    }
    h += '<div class="rc-sec"><h3>' + t('预警') + '</h3>' + alertsHTML(pets) + '</div>';
    h += '<p class="rc-muted">' + t('阴影带是爬宠饲养社区里常见的粗略范围，不是兽医标准。超出带子不等于有病，带子里也不等于没问题。') + '</p>';
    return h + '</div>';
  }
  function alertsHTML(pets) {
    var alerts = [];
    pets.forEach(function (p) {
      var ms = p.measurements.filter(function (m) { return m.weightGrams != null; })
        .sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
      for (var i = 1; i < ms.length; i++) {
        var drop = ms[i - 1].weightGrams - ms[i].weightGrams;
        if (drop >= 1 && drop / ms[i - 1].weightGrams > 0.05) {
          alerts.push(t('%s 体重下降超过 5%%（%s → %s）', p.name, fmtNum(ms[i - 1].weightGrams, 1) + ' g', fmtNum(ms[i].weightGrams, 1) + ' g'));
        }
      }
      var refusals = 0;
      var sorted = p.feedings.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
      for (var j = 0; j < sorted.length; j++) {
        if (sorted[j].refused) refusals++; else break;
      }
      if (refusals >= 2) alerts.push(t('%s 连续拒食 %d 次', p.name, refusals));
    });
    if (!alerts.length) return '<p class="rc-muted">' + t('暂无预警。') + '</p>';
    return '<ul class="rc-alerts">' + alerts.map(function (a) { return '<li>⚠️ ' + esc(a) + '</li>'; }).join('') + '</ul>';
  }

  /* ---------------- breeding ---------------- */
  function breedingView() {
    var h = '<div class="rc-page">';
    if (!state.pro) {
      return h + '<div class="rc-empty"><div class="rc-empty-title">' + t('繁殖与血统') + '</div>' +
        '<p>' + t('配对、产卵、孵化倒计时、幼体一键转为宠物。') + '</p>' +
        '<ul class="rc-benefits"><li>' + t('繁殖与血统') + '</li><li>' + t('兽医档案 PDF 导出') + '</li><li>' +
        t('进阶生长洞察') + '</li><li>' + t('无限生长照片与全部 7 个分享主题') + '</li></ul>' +
        '<button type="button" class="rc-btn rc-btn-primary" data-action="pro-upsell">' + t('解锁 Pro · ¥18 一次买断') + '</button>' +
        '<p class="rc-muted">' + t('Pro 还包括：不限宠物只数。备份导出、温湿度趋势和生长曲线免费开放。') + '</p></div></div>';
    }
    if (state.pairId) return h + pairDetail(db.pairs.find(function (x) { return x.id === state.pairId; })) + '</div>';
    h += '<div class="rc-page-head"><h2>' + t('繁殖') + '</h2>' +
      '<button type="button" class="rc-btn rc-btn-primary" data-action="add-pair">' + t('新建配对') + '</button></div>';
    if (!db.pairs.length) h += '<div class="rc-empty"><p>' + t('还没有配对。先在「我的爬宠」里登记一公一母，再回来配对。') + '</p></div>';
    else h += '<ul class="rc-pair-list">' + db.pairs.map(function (pr) {
      return '<li data-action="open-pair" data-id="' + pr.id + '"><b>' + esc(pr.sireName) + ' × ' + esc(pr.damName) + '</b><span class="rc-muted">' +
        fmtDate(pr.pairingDate) + ' · ' + t('%d 窝', pr.clutches.length) + '</span></li>';
    }).join('') + '</ul>';
    return h + '</div>';
  }
  function pairDetail(pr) {
    if (!pr) { state.pairId = null; return breedingView(); }
    var h = '<button type="button" class="rc-back" data-action="back-pairs">← ' + t('繁殖') + '</button>';
    h += '<h2>' + esc(pr.sireName) + ' × ' + esc(pr.damName) + '</h2><p class="rc-muted">' + fmtDate(pr.pairingDate) + (pr.notes ? ' · ' + esc(pr.notes) : '') + '</p>';
    h += '<div class="rc-sec-actions"><button type="button" class="rc-btn rc-btn-primary" data-action="add-clutch" data-id="' + pr.id + '">' + t('记录一窝') + '</button></div>';
    pr.clutches.forEach(function (cl) {
      var expected = addDays(cl.laidDate, cl.incubationDays);
      var daysLeft = Math.round((startOfDay(expected) - startOfDay(new Date())) / DAY);
      var hatched = cl.hatchlings.length;
      h += '<section class="rc-sec"><h3>' + fmtDate(cl.laidDate) + ' · ' + t('%d 枚卵', cl.eggCount) + '</h3>' +
        '<p>' + t('受精 %d 枚', cl.fertileCount) + ' · ' + t('已孵化 %d 只', hatched) + ' · ' +
        (daysLeft > 0 ? t('预计 %d 天后孵化', daysLeft) : daysLeft === 0 ? t('今天预计孵化') : t('已过预计孵化日 %d 天', -daysLeft)) + '</p>';
      if (cl.hatchlings.length) {
        h += '<ul class="rc-rec-list">' + cl.hatchlings.map(function (hl) {
          return '<li><span>' + esc(hl.name) + ' · ' + esc(sexName(hl.sex)) + ' · ' + fmtDate(hl.hatchDate) + '</span>' +
            (hl.linkedPetId ? '<span class="rc-muted">' + t('已转为宠物') + '</span>' :
              '<button type="button" class="rc-btn rc-btn-small" data-action="hatch-to-pet" data-id="' + pr.id + '|' + cl.id + '|' + hl.id + '">' + t('转为宠物') + '</button>') + '</li>';
        }).join('') + '</ul>';
      }
      h += '<button type="button" class="rc-btn rc-btn-small" data-action="add-hatchling" data-id="' + pr.id + '|' + cl.id + '">' + t('记录幼体') + '</button>';
      h += '</section>';
    });
    return h;
  }

  /* ---------------- settings ---------------- */
  function settingsView() {
    var totalRecords = 0;
    db.pets.forEach(function (p) {
      totalRecords += p.feedings.length + p.sheds.length + p.measurements.length +
        p.climates.length + p.waterChanges.length + p.vetVisits.length + p.medications.length;
    });
    var h = '<div class="rc-page"><h2>' + t('设置') + '</h2>';
    h += '<section class="rc-sec"><h3>Pro</h3>';
    if (state.pro) {
      h += '<p>✅ ' + t('Pro 已解锁：无限只数和繁殖与血统都开放了。') + '</p>';
    } else {
      h += '<ul class="rc-benefits"><li>' + t('不限宠物只数') + '</li><li>' + t('繁殖与血统') + '</li><li>' +
        t('兽医档案 PDF 导出') + '</li><li>' + t('进阶生长洞察') + '</li><li>' +
        t('无限生长照片与全部 7 个分享主题') + '</li></ul>' +
        '<p class="rc-muted">' + t('备份导出、温湿度趋势和生长曲线免费开放。') + '</p>' +
        '<button type="button" class="rc-btn rc-btn-primary" data-action="pro-upsell">' + t('解锁 Pro · ¥18 一次买断') + '</button>';
    }
    h += '</section>';
    h += '<section class="rc-sec"><h3>' + t('分享主题') + '</h3><div class="rc-theme-grid">';
    D.THEMES.forEach(function (th) {
      var locked = isProTheme(th) && !state.pro;
      h += '<button type="button" class="rc-theme-cell' + (state.theme === th ? ' active' : '') +
        '" data-action="pick-theme" data-id="' + th + '"><img src="img/themes/' + th + '.jpg" alt="">' +
        '<span>' + esc(themeName(th)) + (locked ? ' 🔒' : '') + '</span></button>';
    });
    h += '</div><p class="rc-muted">' + esc(themeDesc(state.theme)) + '</p></section>';
    h += '<section class="rc-sec"><h3>' + t('环境阈值') + '</h3>' +
      '<p class="rc-muted">' + t('温度高于此值或湿度低于此值时提醒。') + ' <button type="button" class="rc-link" data-action="threshold-info">' + t('为什么这样设？') + '</button></p>' +
      '<label class="rc-slider"><span>' + t('温度上限') + ' <b id="rc-temp-v">' + db.settings.tempUpper + '°C</b></span>' +
      '<input type="range" min="25" max="40" step="1" value="' + db.settings.tempUpper + '" data-setting="tempUpper"></label>' +
      '<label class="rc-slider"><span>' + t('湿度下限') + ' <b id="rc-hum-v">' + db.settings.humLower + '%</b></span>' +
      '<input type="range" min="20" max="60" step="5" value="' + db.settings.humLower + '" data-setting="humLower"></label>' +
      '</section>';
    h += '<section class="rc-sec"><h3>' + t('本机存储') + '</h3><p>' +
      t('本机存储 · %d 只宠物 · %d 条记录', db.pets.length, totalRecords) + '</p>' +
      '<p class="rc-muted">' + t('数据只保存在这个浏览器里，不上传到任何服务器。换浏览器或清掉网站数据会丢失，请定期导出备份。') + '</p>' +
      '<div class="rc-sec-actions"><button type="button" class="rc-btn" data-action="export-backup">' + t('导出备份') + '</button> ' +
      '<button type="button" class="rc-btn" data-action="import-backup">' + t('导入备份') + '</button> ' +
      '<button type="button" class="rc-btn" data-action="load-demo">' + t('加载示例数据') + '</button> ' +
      '<button type="button" class="rc-btn rc-btn-danger-ghost" data-action="clear-data">' + t('清空全部数据') + '</button></div>' +
      '<input type="file" id="rc-import-file" accept=".json,application/json" hidden>' +
      '</section>';
    h += '<section class="rc-sec"><h3>' + t('关于') + '</h3><p class="rc-muted">' + t('我的爬宠管理 · 网页版 1.0，与 App 共用同一份备份格式。') + '</p>' +
      '<p><a href="privacy-policy.html">' + t('隐私政策') + '</a> · <a href="support.html">' + t('技术支持') + '</a> · <a href="mailto:huoyuan461@qq.com">huoyuan461@qq.com</a></p></section>';
    return h + '</div>';
  }
  function thresholdInfoText() {
    return t('提醒用的是全局阈值：温度高于上限或湿度低于下限就提醒。每个品种在详情页里还有自己的适宜范围，超出时那一行会标出来。鬃狮蜥的热点 36–38°C 是正常的，但高于全局上限 35°C 也会提醒；北方冬天湿度常低于 30%，同样会提醒。觉得提醒太多，可以把上限调高、下限调低。');
  }

  /* ---------------- share (canvas → PNG download) ---------------- */
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }
  function downloadCanvas(cv, filename) {
    cv.toBlob(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    }, 'image/png');
  }
  function coverDraw(ctx, im, x, y, w, h) {
    var s = Math.max(w / im.width, h / im.height);
    var dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function drawWatermark(ctx, im, x, y, w) {
    var h = w * im.height / im.width;
    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.drawImage(im, x, y, w, h);
    ctx.restore();
  }
  function shareRainforest() {
    var theme = state.theme;
    Promise.all([loadImage('img/scenes/' + theme + '.jpg'), loadImage('img/eye-outline.png')])
      .then(function (imgs) {
        var scene = imgs[0], eye = imgs[1];
        var cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 2160;
        var ctx = cv.getContext('2d');
        coverDraw(ctx, scene, 0, 0, 1080, 2160);
        ctx.fillStyle = 'rgba(46,33,24,0.55)';
        roundRect(ctx, 40, 60, 560, 150, 24); ctx.fill();
        ctx.fillStyle = '#FFFDFA';
        ctx.font = '700 64px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(state.lang === 'zh' ? '我的雨林' : 'My Rainforest', 70, 135);
        ctx.font = '36px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#F7F1E6';
        ctx.fillText(fmt('住着 %d 只', db.pets.length), 70, 185);
        D.SPECIES_ORDER.forEach(function (sp) {
          var pets = speciesPets(sp);
          if (!pets.length) return;
          var dot = D.DOTS[theme][sp];
          var c = colorOpt(pets[0]).rgb;
          ctx.beginPath();
          ctx.arc(dot[0] * 1080, dot[1] * 2160, 26, 0, 7);
          ctx.fillStyle = 'rgba(' + c.join(',') + ',0.9)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(dot[0] * 1080, dot[1] * 2160, 11, 0, 7);
          ctx.fillStyle = '#fff';
          ctx.fill();
          if (pets.length > 1) {
            ctx.fillStyle = '#2E2118';
            ctx.font = '700 34px -apple-system, sans-serif';
            ctx.fillText('×' + pets.length, dot[0] * 1080 + 30, dot[1] * 2160 + 12);
          }
        });
        drawWatermark(ctx, eye, 1080 - 180 - 48, 2160 - 180 * eye.height / eye.width - 48, 180);
        downloadCanvas(cv, 'rainforest-share.png');
        toast(t('分享图已下载'));
      }).catch(function () { toast(t('分享图生成失败，请重试。')); });
  }
  function sharePet(petId) {
    var pet = petById(petId);
    if (!pet) return;
    var theme = state.theme;
    var isFish = spDef(pet.species).isFish;
    var latest = latestMeasurement(pet);
    var fs = feedStatus(pet);
    Promise.all([loadImage('img/themes/' + theme + '.jpg'), loadImage(paintingFor(pet)), loadImage('img/eye-outline.png')])
      .then(function (imgs) {
        var bg = imgs[0], painting = imgs[1], eye = imgs[2];
        var cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 1440;
        var ctx = cv.getContext('2d');
        coverDraw(ctx, bg, 0, 0, 1080, 1440);
        ctx.fillStyle = 'rgba(255,253,250,0.85)';
        roundRect(ctx, 60, 90, 960, 1260, 36); ctx.fill();
        var pw = 460, ph = pw * painting.height / painting.width;
        ctx.drawImage(painting, (1080 - pw) / 2, 140, pw, Math.min(ph, 560));
        ctx.fillStyle = '#2E2118';
        ctx.textAlign = 'center';
        ctx.font = '700 72px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(pet.name, 540, 800);
        ctx.font = '38px -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = '#8A7561';
        ctx.fillText(spName(pet.species) + ' · ' + colorName(pet) + ' · ' + sexName(pet.sex), 540, 860);
        var stats = [
          [isFish ? t('数量') : t('体重'), isFish ? t('共 %d 只', pet.count) : (latest && latest.weightGrams != null ? fmtNum(latest.weightGrams, 1) + ' g' : '—')],
          [t('月龄'), t('%d 个月', ageMonths(pet.birthDate))],
          [isFish ? t('换水') : t('蜕皮'), isFish ? t('%d 次', pet.waterChanges.length) : t('%d 次', pet.sheds.filter(function (s) { return s.completedAt; }).length)],
          [t('下次喂食'), fs.kind === 'today' ? t('今天') : fmtDate(fs.next.toISOString(), false)]
        ];
        ctx.font = '40px -apple-system, "PingFang SC", sans-serif';
        stats.forEach(function (st, i) {
          var x = 240 + (i % 2) * 600, y = 980 + Math.floor(i / 2) * 150;
          ctx.fillStyle = '#8A7561';
          ctx.fillText(st[0], x, y);
          ctx.fillStyle = '#2E2118';
          ctx.font = '700 52px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(st[1], x, y + 62);
          ctx.font = '40px -apple-system, "PingFang SC", sans-serif';
        });
        ctx.textAlign = 'left';
        drawWatermark(ctx, eye, 48, 1440 - 180 * eye.height / eye.width - 48, 180);
        downloadCanvas(cv, 'pet-share-' + pet.name + '.png');
        toast(t('分享图已下载'));
      }).catch(function () { toast(t('分享图生成失败，请重试。')); });
  }
  function shareTimeline() {
    var theme = state.theme;
    var pets = tlPets();
    var kind = state.tlKind;
    loadImage('img/themes/' + theme + '.jpg').then(function (bg) {
      var cv = document.createElement('canvas');
      cv.width = 1080; cv.height = 1440;
      var ctx = cv.getContext('2d');
      coverDraw(ctx, bg, 0, 0, 1080, 1440);
      ctx.fillStyle = 'rgba(255,253,250,0.82)';
      roundRect(ctx, 60, 90, 960, 1260, 36); ctx.fill();
      ctx.fillStyle = '#2E2118';
      ctx.textAlign = 'center';
      ctx.font = '700 64px -apple-system, "PingFang SC", sans-serif';
      var titles = { all: '时间线', feeding: '喂食统计', shed: '蜕皮记录', measurement: '生长曲线', climate: '温湿度 30 天', water: '换水记录' };
      ctx.fillText(state.lang === 'zh' ? titles[kind] : (D.I18N[titles[kind]] || titles[kind]), 540, 190);
      ctx.font = '36px -apple-system, "PingFang SC", sans-serif';
      ctx.fillStyle = '#8A7561';
      ctx.fillText(fmtDate(new Date().toISOString()), 540, 245);
      var y = 320;
      ctx.textAlign = 'left';
      function section(title, draw) {
        ctx.fillStyle = '#2E2118';
        ctx.font = '700 44px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(title, 110, y);
        y += 30;
        draw(y);
      }
      if (kind === 'all' || kind === 'feeding') {
        section(t('喂食统计'), function (top) {
          var weeks = [];
          for (var i = 7; i >= 0; i--) {
            var end = startOfDay(new Date(Date.now() - i * 7 * DAY));
            var start = new Date(end.getTime() - 7 * DAY);
            var n = 0;
            pets.forEach(function (p) {
              p.feedings.forEach(function (f) {
                var d = new Date(f.date);
                if (!f.refused && d >= start && d < end) n++;
              });
            });
            weeks.push(n);
          }
          var max = Math.max.apply(null, weeks.concat([1]));
          weeks.forEach(function (v, i) {
            var bh = 150 * v / max;
            ctx.fillStyle = '#BC5A28';
            ctx.fillRect(120 + i * 105, top + 170 - bh, 60, bh);
          });
        });
        y += 230;
      }
      if ((kind === 'all' || kind === 'measurement') && y < 1150) {
        section(t('生长曲线'), function (top) {
          var p0 = pets[0];
          if (!p0) return;
          var pts = p0.measurements.filter(function (m) { return m.weightGrams != null; })
            .sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
          if (pts.length < 2) { ctx.fillStyle = '#8A7561'; ctx.font = '36px sans-serif'; ctx.fillText(t('还没有足够的生长记录。'), 110, top + 80); return; }
          var xs = pts.map(function (m) { return monthAge(p0, m.date); });
          var ys = pts.map(function (m) { return m.weightGrams; });
          var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
          var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
          if (maxX === minX) maxX++;
          if (maxY === minY) maxY++;
          ctx.strokeStyle = '#BC5A28'; ctx.lineWidth = 4;
          ctx.beginPath();
          pts.forEach(function (m, i) {
            var x = 120 + (xs[i] - minX) / (maxX - minX) * 840;
            var yy = top + 170 - (ys[i] - minY) / (maxY - minY) * 150;
            i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
          });
          ctx.stroke();
        });
        y += 230;
      }
      loadImage('img/eye-outline.png').then(function (eye) {
        drawWatermark(ctx, eye, 48, 1440 - 180 * eye.height / eye.width - 48, 180);
        downloadCanvas(cv, 'timeline-share.png');
        toast(t('分享图已下载'));
      });
    }).catch(function () { toast(t('分享图生成失败，请重试。')); });
  }

  /* ---------------- backup (same v3 JSON as the iOS app) ---------------- */
  function buildPayload() {
    return {
      version: 3, exportedAt: new Date().toISOString(), appName: '我的爬宠管理',
      pets: db.pets.map(function (p) {
        return {
          name: p.name, speciesRaw: p.species, sexRaw: p.sex,
          birthDate: p.birthDate || null, acquiredDate: p.acquiredDate || null,
          notes: p.notes || '', photoBase64: p.photo ? p.photo.split(',')[1] : null,
          avatarRaw: null, colorRaw: p.color, feedingIntervalDays: p.feedingIntervalDays,
          lampChangedDate: p.lampChangedDate || null, lampIntervalDays: p.lampIntervalDays || null,
          count: p.count || 1, createdAt: p.createdAt,
          feedings: p.feedings.map(function (f) { return { date: f.date, preyCount: f.preyCount, preyType: f.preyType, refused: f.refused, supplementRaw: f.supplement, note: f.note || '' }; }),
          sheds: p.sheds.map(function (s) { return { startedAt: s.startedAt, completedAt: s.completedAt || null, note: s.note || '' }; }),
          measurements: p.measurements.map(function (m) { return { date: m.date, weightGrams: m.weightGrams != null ? m.weightGrams : null, lengthCm: m.lengthCm != null ? m.lengthCm : null, count: m.count != null ? m.count : null, note: m.note || '' }; }),
          climates: p.climates.map(function (c) { return { date: c.date, temperatureC: c.temperatureC != null ? c.temperatureC : null, humidityPct: c.humidityPct != null ? c.humidityPct : null, note: c.note || '' }; }),
          waterChanges: p.waterChanges.map(function (w) { return { date: w.date, note: w.note || '' }; })
        };
      })
    };
  }
  function exportBackup() {
    var blob = new Blob([JSON.stringify(buildPayload(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '我的爬宠管理-备份-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    toast(t('备份已下载'));
  }
  function importBackup(file, replace) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var payload = JSON.parse(reader.result);
        if (!payload || !Array.isArray(payload.pets)) throw new Error('bad file');
        if (payload.version > 3) { toast(t('备份文件版本为 v%d，高于当前支持的 v3，请先更新再导入。', payload.version)); return; }
        var imported = payload.pets.map(function (bp) {
          return {
            id: uid(), name: bp.name, species: bp.speciesRaw, sex: bp.sexRaw || '未知',
            color: bp.colorRaw || spDef(bp.speciesRaw).colors[0].id,
            birthDate: bp.birthDate || null, acquiredDate: bp.acquiredDate || null,
            notes: bp.notes || '', photo: bp.photoBase64 ? 'data:image/jpeg;base64,' + bp.photoBase64 : null,
            feedingIntervalDays: bp.feedingIntervalDays || spDef(bp.speciesRaw).feedInterval,
            count: bp.count || 1, lampChangedDate: bp.lampChangedDate || null,
            lampIntervalDays: bp.lampIntervalDays || null, createdAt: bp.createdAt || new Date().toISOString(),
            feedings: (bp.feedings || []).map(function (f) { return { date: f.date, preyCount: f.preyCount, preyType: f.preyType, refused: f.refused, supplement: f.supplementRaw || '无', note: f.note || '' }; }),
            sheds: (bp.sheds || []).map(function (s) { return { startedAt: s.startedAt, completedAt: s.completedAt || null, note: s.note || '' }; }),
            measurements: (bp.measurements || []).map(function (m) { return { date: m.date, weightGrams: m.weightGrams != null ? m.weightGrams : null, lengthCm: m.lengthCm != null ? m.lengthCm : null, count: m.count != null ? m.count : null, note: m.note || '' }; }),
            climates: (bp.climates || []).map(function (c) { return { date: c.date, temperatureC: c.temperatureC != null ? c.temperatureC : null, humidityPct: c.humidityPct != null ? c.humidityPct : null, note: c.note || '' }; }),
            waterChanges: (bp.waterChanges || []).map(function (w) { return { date: w.date, note: w.note || '' }; }),
            vetVisits: [], medications: [], photos: []
          };
        });
        if (replace) { db.pets = imported; db.pairs = []; }
        else db.pets = db.pets.concat(imported);
        ensureIds();
        state.petId = null; state.pairId = null;
        save(); render();
        toast(t('已导入 %d 只宠物', imported.length));
      } catch (e) { toast(t('备份文件读不出来，请确认是本 App 导出的 JSON。')); }
    };
    reader.readAsText(file);
  }

  /* ---------------- forms ---------------- */
  function inputDate(v) {
    if (!v) return '';
    return new Date(v).toISOString().slice(0, 10);
  }
  function petForm(pet, presetSpecies) {
    var isNew = !pet;
    pet = pet || { name: '', species: presetSpecies || 'leopardGecko', sex: '未知',
      color: '', birthDate: '', acquiredDate: '', feedingIntervalDays: '', count: 1,
      lampChangedDate: '', lampIntervalDays: 90, notes: '' };
    var sp = spDef(pet.species);
    var colors = sp.colors;
    var colorId = pet.color || colors[0].id;
    var body = field(t('名字'), '<input name="name" required maxlength="20" value="' + esc(pet.name) + '" placeholder="' + t('比如：沙丘') + '">') +
      field(t('品种'), '<select name="species" id="rc-pet-species">' + D.SPECIES_ORDER.map(function (s) {
        return '<option value="' + s + '"' + (pet.species === s ? ' selected' : '') + '>' + esc(spName(s)) + '</option>';
      }).join('') + '</select>') +
      field(t('颜色'), '<select name="color" id="rc-pet-color">' + colors.map(function (c) {
        return '<option value="' + c.id + '"' + (colorId === c.id ? ' selected' : '') + '>' +
          esc(state.lang === 'zh' ? c.name : (D.I18N[c.name] || c.name)) + '</option>';
      }).join('') + '</select>') +
      field(t('性别'), '<select name="sex">' + ['未知', '公', '母'].map(function (s) {
        return '<option value="' + s + '"' + (pet.sex === s ? ' selected' : '') + '>' + esc(sexName(s)) + '</option>';
      }).join('') + '</select>') +
      field(t('出生日期'), '<input type="date" name="birthDate" value="' + inputDate(pet.birthDate) + '">') +
      field(t('到家日期'), '<input type="date" name="acquiredDate" value="' + inputDate(pet.acquiredDate || pet.birthDate) + '">') +
      field(t('喂食间隔（天）'), '<input type="number" name="feedingIntervalDays" min="1" max="30" value="' + (pet.feedingIntervalDays || sp.feedInterval) + '">',
        t('按品种默认 %d 天，可改。', sp.feedInterval)) +
      field(t('共几只'), '<input type="number" name="count" min="1" max="999" value="' + (pet.count || 1) + '">',
        t('鱼类等群养品种填总数；生长按总数变化记录。')) +
      field(t('上次换灯日期（可选）'), '<input type="date" name="lampChangedDate" value="' + inputDate(pet.lampChangedDate) + '">') +
      field(t('备注'), '<textarea name="notes" rows="2">' + esc(pet.notes || '') + '</textarea>');
    openModal(isNew ? t('添加宠物') : t('编辑宠物'), body, t('保存'), function (fd) {
      var data = formData(fd);
      if (isNew && freePetLimitReached()) { needPro(); return; }
      var np = pet;
      np.name = data.name.trim();
      np.species = data.species; np.color = data.color; np.sex = data.sex;
      np.birthDate = data.birthDate ? new Date(data.birthDate + 'T12:00:00').toISOString() : null;
      np.acquiredDate = data.acquiredDate ? new Date(data.acquiredDate + 'T12:00:00').toISOString() : np.birthDate;
      np.feedingIntervalDays = parseInt(data.feedingIntervalDays, 10) || spDef(np.species).feedInterval;
      np.count = Math.max(1, parseInt(data.count, 10) || 1);
      np.lampChangedDate = data.lampChangedDate ? new Date(data.lampChangedDate + 'T12:00:00').toISOString() : null;
      np.lampIntervalDays = 90;
      np.notes = data.notes || '';
      if (isNew) {
        np.id = uid(); np.createdAt = new Date().toISOString();
        np.feedings = []; np.sheds = []; np.measurements = []; np.climates = [];
        np.waterChanges = []; np.vetVisits = []; np.medications = []; np.photos = []; np.photo = null;
        db.pets.push(np);
      }
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function formData(form) {
    var o = {};
    new FormData(form).forEach(function (v, k) { o[k] = v; });
    return o;
  }
  function feedingForm(pet) {
    var isFish = spDef(pet.species).isFish;
    var body = field(t('日期'), '<input type="date" name="date" required value="' + inputDate(new Date()) + '">') +
      field(t('食物种类'), '<input name="preyType" maxlength="30" placeholder="' + (isFish ? t('比如：金鱼饲料') : t('比如：面包虫')) + '">') +
      (isFish ? '' : field(t('吃了几只'), '<input type="number" name="preyCount" min="0" max="99" value="1">')) +
      field(t('补充'), '<select name="supplement">' + ['无', '钙粉', 'D3', '钙粉 + D3'].map(function (s) {
        return '<option value="' + s + '">' + esc(state.lang === 'zh' ? s : (D.I18N[s] || s)) + '</option>';
      }).join('') + '</select>') +
      '<label class="rc-check-row"><input type="checkbox" name="refused" value="1"> ' + t('拒食') + '</label>' +
      field(t('备注'), '<textarea name="note" rows="2"></textarea>');
    openModal(t('记一次喂食'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pet.feedings.push({ id: uid(), date: new Date(d.date + 'T12:00:00').toISOString(),
        preyCount: parseInt(d.preyCount, 10) || 0, preyType: d.preyType || '',
        refused: d.refused === '1', supplement: d.supplement || '无', note: d.note || '' });
      pet.feedings.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function measureForm(pet) {
    var isFish = spDef(pet.species).isFish;
    var body = field(t('日期'), '<input type="date" name="date" required value="' + inputDate(new Date()) + '">');
    if (isFish) {
      body += field(t('共几只'), '<input type="number" name="count" min="1" max="999" required value="' + (pet.count || 1) + '">',
        t('记一次总数，曲线就是鱼群的变化。'));
    } else {
      body += field(t('体重（克）'), '<input type="number" name="weightGrams" min="0" step="0.1" placeholder="62.4">') +
        field(t('体长（厘米）'), '<input type="number" name="lengthCm" min="0" step="0.1" placeholder="20.3">');
    }
    body += field(t('备注'), '<textarea name="note" rows="2"></textarea>');
    openModal(isFish ? t('记一次数量') : t('记一次体重'), body, t('保存'), function (fd) {
      var d = formData(fd);
      var m = { id: uid(), date: new Date(d.date + 'T12:00:00').toISOString(), weightGrams: null, lengthCm: null, count: null, note: d.note || '' };
      if (isFish) { m.count = Math.max(1, parseInt(d.count, 10) || 1); pet.count = m.count; }
      else {
        m.weightGrams = d.weightGrams !== '' ? parseFloat(d.weightGrams) : null;
        m.lengthCm = d.lengthCm !== '' ? parseFloat(d.lengthCm) : null;
      }
      pet.measurements.push(m);
      pet.measurements.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function climateForm(pet) {
    var sp = spDef(pet.species);
    var body = field(t('日期'), '<input type="date" name="date" required value="' + inputDate(new Date()) + '">') +
      field(t('温度（°C）'), '<input type="number" name="temperatureC" min="-10" max="50" step="0.1" placeholder="28">',
        t('适宜 %d–%d°C', sp.temp[0], sp.temp[1])) +
      field(t('湿度（%）'), '<input type="number" name="humidityPct" min="0" max="100" step="1" placeholder="40">',
        t('适宜 %d–%d%%', sp.hum[0], sp.hum[1])) +
      field(t('备注'), '<textarea name="note" rows="2"></textarea>');
    openModal(t('记一次温湿度'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pet.climates.push({ id: uid(), date: new Date(d.date + 'T12:00:00').toISOString(),
        temperatureC: d.temperatureC !== '' ? parseFloat(d.temperatureC) : null,
        humidityPct: d.humidityPct !== '' ? parseFloat(d.humidityPct) : null, note: d.note || '' });
      pet.climates.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function waterForm(pet) {
    var body = field(t('日期'), '<input type="date" name="date" required value="' + inputDate(new Date()) + '">') +
      field(t('备注'), '<input name="note" maxlength="40" placeholder="' + t('比如：换水一半') + '">');
    openModal(t('记一次换水'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pet.waterChanges.push({ id: uid(), date: new Date(d.date + 'T12:00:00').toISOString(), note: d.note || '' });
      pet.waterChanges.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function vetForm(pet) {
    var body = field(t('日期'), '<input type="date" name="date" required value="' + inputDate(new Date()) + '">') +
      field(t('医院'), '<input name="clinic" maxlength="40">') +
      field(t('就诊原因'), '<input name="reason" maxlength="40" placeholder="' + t('比如：年度体检') + '">') +
      field(t('诊断'), '<input name="diagnosis" maxlength="40">') +
      field(t('处理'), '<input name="treatment" maxlength="40">') +
      field(t('花费（元）'), '<input type="number" name="cost" min="0" step="1">');
    openModal(t('添加就诊'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pet.vetVisits.push({ id: uid(), date: new Date(d.date + 'T12:00:00').toISOString(), clinic: d.clinic || '',
        reason: d.reason || '', diagnosis: d.diagnosis || '', treatment: d.treatment || '',
        cost: d.cost !== '' ? parseFloat(d.cost) : null });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function medForm(pet) {
    var body = field(t('药品名'), '<input name="name" required maxlength="30">') +
      field(t('剂量'), '<input name="dose" maxlength="20" placeholder="' + t('比如：1包') + '">') +
      field(t('频率'), '<input name="frequency" maxlength="20" placeholder="' + t('比如：每天1次') + '">') +
      field(t('开始日期'), '<input type="date" name="startDate" required value="' + inputDate(new Date()) + '">') +
      field(t('结束日期'), '<input type="date" name="endDate" value="">') +
      field(t('备注'), '<textarea name="note" rows="2"></textarea>');
    openModal(t('添加用药'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pet.medications.push({ id: uid(), name: d.name, dose: d.dose || '', frequency: d.frequency || '',
        startDate: new Date(d.startDate + 'T12:00:00').toISOString(),
        endDate: d.endDate ? new Date(d.endDate + 'T12:00:00').toISOString() : null, note: d.note || '' });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function pairForm() {
    if (!db.pets.length) { toast(t('先在「我的爬宠」里登记宠物。')); return; }
    var opts = db.pets.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + ' · ' + esc(spName(p.species)) + '</option>';
    }).join('');
    var body = field(t('公'), '<select name="sireId">' + opts + '</select>') +
      field(t('母'), '<select name="damId">' + opts + '</select>') +
      field(t('配对日期'), '<input type="date" name="pairingDate" required value="' + inputDate(new Date()) + '">') +
      field(t('备注'), '<textarea name="notes" rows="2"></textarea>');
    openModal(t('新建配对'), body, t('保存'), function (fd) {
      var d = formData(fd);
      var sire = petById(d.sireId), dam = petById(d.damId);
      db.pairs.push({ id: uid(), sireId: d.sireId, damId: d.damId,
        sireName: sire ? sire.name : '', damName: dam ? dam.name : '',
        pairingDate: new Date(d.pairingDate + 'T12:00:00').toISOString(), notes: d.notes || '', clutches: [] });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function clutchForm(pair) {
    var sp = pair.sireId && petById(pair.sireId) ? spDef(petById(pair.sireId).species) : null;
    var body = field(t('产卵日期'), '<input type="date" name="laidDate" required value="' + inputDate(new Date()) + '">') +
      field(t('卵数'), '<input type="number" name="eggCount" min="1" max="99" required value="2">') +
      field(t('受精数'), '<input type="number" name="fertileCount" min="0" max="99" value="2">') +
      field(t('孵化天数'), '<input type="number" name="incubationDays" min="1" max="365" value="' + (sp ? sp.incubation : 60) + '">');
    openModal(t('记录一窝'), body, t('保存'), function (fd) {
      var d = formData(fd);
      pair.clutches.push({ id: uid(), laidDate: new Date(d.laidDate + 'T12:00:00').toISOString(),
        eggCount: parseInt(d.eggCount, 10) || 0, fertileCount: parseInt(d.fertileCount, 10) || 0,
        incubationDays: parseInt(d.incubationDays, 10) || 60, hatchlings: [] });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }
  function hatchlingForm(pair, clutch) {
    var body = field(t('名字'), '<input name="name" required maxlength="20">') +
      field(t('性别'), '<select name="sex"><option value="未知">' + t('未知') + '</option><option value="公">' + t('公') + '</option><option value="母">' + t('母') + '</option></select>') +
      field(t('孵化日期'), '<input type="date" name="hatchDate" required value="' + inputDate(new Date()) + '">');
    openModal(t('记录幼体'), body, t('保存'), function (fd) {
      var d = formData(fd);
      clutch.hatchlings.push({ id: uid(), name: d.name.trim(), sex: d.sex,
        hatchDate: new Date(d.hatchDate + 'T12:00:00').toISOString(), linkedPetId: null });
      save(); closeModal(); render();
      toast(t('已保存'));
    });
  }

  /* ---------------- health PDF (print window) ---------------- */
  function exportHealthPDF(pet) {
    if (needPro()) return;
    var w = window.open('', '_blank');
    if (!w) { toast(t('浏览器拦截了新窗口，请允许弹出窗口后重试。')); return; }
    var rows = function (title, items, fn) {
      return '<h2>' + esc(title) + '</h2>' + (items.length ? '<ul>' + items.map(fn).join('') + '</ul>' : '<p>—</p>');
    };
    w.document.write('<!DOCTYPE html><html lang="' + (state.lang === 'zh' ? 'zh-CN' : 'en') + '"><head><meta charset="utf-8"><title>' +
      esc(pet.name) + ' · ' + t('健康档案') + '</title><style>body{font-family:sans-serif;max-width:700px;margin:40px auto;color:#2E2118}h1{font-size:24px}h2{font-size:17px;margin-top:28px;border-bottom:1px solid #E9DFCE;padding-bottom:6px}li{margin:6px 0}</style></head><body>' +
      '<h1>' + esc(pet.name) + ' · ' + t('健康档案') + '</h1><p>' + esc(spName(pet.species)) + ' · ' + esc(colorName(pet)) + ' · ' + esc(sexName(pet.sex)) +
      ' · ' + t('%d 个月', ageMonths(pet.birthDate)) + '</p>' +
      rows(t('就诊记录'), pet.vetVisits, function (v) {
        return '<li>' + fmtDate(v.date) + ' · ' + esc(v.clinic || '') + (v.reason ? ' · ' + esc(v.reason) : '') +
          (v.diagnosis ? ' · ' + esc(v.diagnosis) : '') + (v.treatment ? ' · ' + esc(v.treatment) : '') +
          (v.cost ? ' · ¥' + fmtNum(v.cost, 0) : '') + '</li>';
      }) +
      rows(t('用药记录'), pet.medications, function (m) {
        return '<li>' + esc(m.name) + ' · ' + esc(m.dose || '') + ' · ' + esc(m.frequency || '') + ' · ' + fmtDate(m.startDate) +
          (m.endDate ? ' – ' + fmtDate(m.endDate) : '') + '</li>';
      }) +
      '<p style="color:#8A7561;margin-top:32px">' + t('由我的爬宠管理生成') + ' · ' + fmtDate(new Date().toISOString()) + '</p>' +
      '</body></html>');
    w.document.close();
    w.focus();
    setTimeout(function () { w.print(); }, 400);
  }

  /* ---------------- photos ---------------- */
  function addPhoto(pet) {
    if (!state.pro && pet.photos.length >= 10) { needPro(); return; }
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = function () {
      var file = input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var im = new Image();
        im.onload = function () {
          var max = 800, s = Math.min(1, max / Math.max(im.width, im.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          pet.photos.push({ id: uid(), date: new Date().toISOString(), data: cv.toDataURL('image/jpeg', 0.7) });
          save(); render();
          toast(t('照片已保存'));
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  /* ---------------- language (app + showcase) ---------------- */
  function applyLang(lang) {
    db.settings.lang = lang;
    save();
    syncStateFromSettings();
    document.querySelectorAll('[data-zh]').forEach(function (el) {
      el.textContent = lang === 'zh' ? el.dataset.zh : el.dataset.en;
    });
    document.querySelectorAll('img[data-src-zh]').forEach(function (im) {
      im.src = lang === 'zh' ? im.dataset.srcZh : im.dataset.srcEn;
      if (im.dataset.altZh) im.alt = lang === 'zh' ? im.dataset.altZh : im.dataset.altEn;
    });
    var titles = { zh: '我的爬宠管理 — 爬宠饲养记录，喂食蜕皮体重全掌握', en: 'My Reptile Care — Reptile care diary & tracker' };
    document.title = titles[lang];
    var bz = document.getElementById('btn-zh'), be = document.getElementById('btn-en');
    if (bz) bz.classList.toggle('active', lang === 'zh');
    if (be) be.classList.toggle('active', lang === 'en');
    render();
  }

  /* ---------------- global events ---------------- */
  function findPetFromComposite(id) {
    var parts = id.split('|');
    return { pet: petById(parts[0]), key: parts[1], extra: parts[2] };
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id') || '';
    var pet = null;
    if (action === 'tab') {
      if (id === '3' && !state.pro) { state.tab = 3; state.pairId = null; render(); return; }
      state.tab = parseInt(id, 10); state.petId = null; state.pairId = null; state.insights = false;
      render();
    } else if (action === 'add-pet') {
      if (freePetLimitReached()) { needPro(); return; }
      petForm(null);
    } else if (action === 'add-pet-species') {
      if (freePetLimitReached()) { needPro(); return; }
      state.rfUnowned = null;
      petForm(null, id);
    } else if (action === 'load-demo') {
      var seed = window.RC_SEED.build();
      db.pets = seed.pets; db.pairs = seed.pairs;
      ensureIds();
      state.petId = null; state.pairId = null;
      save(); render();
      toast(t('示例数据已加载'));
    } else if (action === 'open-pet') {
      state.tab = 0; state.petId = id; state.rfPetId = null;
      render();
      window.scrollTo(0, 0);
    } else if (action === 'back-home') {
      state.petId = null; render();
    } else if (action === 'edit-pet') {
      pet = petById(id); if (pet) petForm(pet);
    } else if (action === 'delete-pet') {
      pet = petById(id); if (!pet) return;
      confirmModal(t('删除宠物'), t('确定删除「%s」吗？它全部的记录都会一起删掉。', pet.name), t('删除'), function () {
        db.pets = db.pets.filter(function (p) { return p.id !== pet.id; });
        state.petId = null; save(); render();
        toast(t('已删除'));
      });
    } else if (action === 'done-task') {
      var todayKey = new Date().toISOString().slice(0, 10);
      var done = db.settings.doneTasks[todayKey] || [];
      done.push(id);
      db.settings.doneTasks[todayKey] = done;
      save(); render();
    } else if (action === 'add-feeding') {
      pet = petById(id); if (pet) feedingForm(pet);
    } else if (action === 'add-measure') {
      pet = petById(id); if (pet) measureForm(pet);
    } else if (action === 'add-climate') {
      pet = petById(id); if (pet) climateForm(pet);
    } else if (action === 'add-water') {
      pet = petById(id); if (pet) waterForm(pet);
    } else if (action === 'add-vet') {
      pet = petById(id); if (pet) vetForm(pet);
    } else if (action === 'add-med') {
      pet = petById(id); if (pet) medForm(pet);
    } else if (action === 'start-shed') {
      pet = petById(id);
      if (pet) { pet.sheds.push({ id: uid(), startedAt: new Date().toISOString(), completedAt: null, note: '' }); save(); render(); }
    } else if (action === 'finish-shed') {
      pet = petById(id);
      if (pet) {
        var s = pet.sheds.find(function (x) { return !x.completedAt; });
        if (s) s.completedAt = new Date().toISOString();
        save(); render();
      }
    } else if (action === 'add-photo') {
      pet = petById(id); if (pet) addPhoto(pet);
    } else if (action === 'view-photo') {
      var parts = id.split('|');
      pet = petById(parts[0]);
      var ph = pet && pet.photos[parseInt(parts[1], 10)];
      if (ph) {
        openModal(fmtDate(ph.date), '<img src="' + ph.data + '" style="width:100%;border-radius:12px">' +
          '<div class="rc-modal-foot"><button type="button" class="rc-btn rc-btn-danger-ghost" data-action="del-photo" data-id="' + id + '">' + t('删除这张照片') + '</button></div>', '', null);
      }
    } else if (action === 'del-photo') {
      var pp = id.split('|');
      pet = petById(pp[0]);
      if (pet) { pet.photos.splice(parseInt(pp[1], 10), 1); save(); closeModal(); render(); }
    } else if (action === 'export-health-pdf') {
      pet = petById(id); if (pet) exportHealthPDF(pet);
    } else if (action === 'del-feeding' || action === 'del-shed' || action === 'del-measure' ||
      action === 'del-climate' || action === 'del-water' || action === 'del-vet' || action === 'del-med') {
      var c = findPetFromComposite(id);
      pet = c.pet; if (!pet) return;
      var field2 = { 'del-feeding': 'feedings', 'del-shed': 'sheds', 'del-measure': 'measurements',
        'del-climate': 'climates', 'del-water': 'waterChanges', 'del-vet': 'vetVisits', 'del-med': 'medications' }[action];
      pet[field2] = pet[field2].filter(function (r) { return r.id !== c.key; });
      save(); render();
    } else if (action === 'pick-theme') {
      if (isProTheme(id) && !state.pro) { needPro(); return; }
      db.settings.theme = id; save(); render();
    } else if (action === 'rf-pet') {
      var pets = speciesPets(id);
      if (pets.length === 1) { state.rfPetId = pets[0].id; state.rfUnowned = null; }
      else if (pets.length > 1) { state.rfPetId = pets[0].id; state.rfUnowned = null; }
      render();
    } else if (action === 'rf-unowned') {
      state.rfUnowned = id; state.rfPetId = null; render();
    } else if (action === 'rf-close') {
      state.rfPetId = null; state.rfUnowned = null; render();
    } else if (action === 'share-rainforest') {
      shareRainforest();
    } else if (action === 'share-pet') {
      sharePet(id);
    } else if (action === 'share-timeline') {
      shareTimeline();
    } else if (action === 'tl-kind') {
      state.tlKind = id; render();
    } else if (action === 'open-insights') {
      if (!state.pro) { needPro(); return; }
      state.insights = true; render();
    } else if (action === 'close-insights') {
      state.insights = false; render();
    } else if (action === 'add-pair') {
      if (needPro()) return;
      pairForm();
    } else if (action === 'open-pair') {
      state.pairId = id; render();
    } else if (action === 'back-pairs') {
      state.pairId = null; render();
    } else if (action === 'add-clutch') {
      var pair = db.pairs.find(function (x) { return x.id === id; });
      if (pair) clutchForm(pair);
    } else if (action === 'add-hatchling') {
      var pc = id.split('|');
      var pr = db.pairs.find(function (x) { return x.id === pc[0]; });
      var cl = pr && pr.clutches.find(function (x) { return x.id === pc[1]; });
      if (cl) hatchlingForm(pr, cl);
    } else if (action === 'hatch-to-pet') {
      var hp = id.split('|');
      var pr2 = db.pairs.find(function (x) { return x.id === hp[0]; });
      var cl2 = pr2 && pr2.clutches.find(function (x) { return x.id === hp[1]; });
      var hl = cl2 && cl2.hatchlings.find(function (x) { return x.id === hp[2]; });
      if (hl) {
        if (freePetLimitReached()) { needPro(); return; }
        var sire = petById(pr2.sireId);
        var np = { id: uid(), name: hl.name, species: sire ? sire.species : 'leopardGecko',
          sex: hl.sex, color: sire ? sire.color : spDef(sire ? sire.species : 'leopardGecko').colors[0].id,
          birthDate: hl.hatchDate, acquiredDate: hl.hatchDate, notes: '',
          photo: null, feedingIntervalDays: sire ? sire.feedingIntervalDays : 3, count: 1,
          lampChangedDate: null, lampIntervalDays: null, createdAt: new Date().toISOString(),
          feedings: [], sheds: [], measurements: [], climates: [], waterChanges: [],
          vetVisits: [], medications: [], photos: [] };
        db.pets.push(np);
        hl.linkedPetId = np.id;
        save(); render();
        toast(t('已转为宠物'));
      }
    } else if (action === 'pro-upsell') {
      needPro();
    } else if (action === 'threshold-info') {
      openModal(t('环境阈值说明'), '<p>' + esc(thresholdInfoText()) + '</p>', t('知道了'), function () { closeModal(); });
    } else if (action === 'export-backup') {
      exportBackup();
    } else if (action === 'import-backup') {
      var fi = $('#rc-import-file');
      if (fi) fi.click();
    } else if (action === 'clear-data') {
      confirmModal(t('清空全部数据'), t('确定清空浏览器里的全部宠物和记录吗？建议先导出备份。'), t('清空'), function () {
        db.pets = []; db.pairs = []; state.petId = null; state.pairId = null;
        save(); render();
        toast(t('已清空'));
      });
    } else if (action === 'close-modal') {
      closeModal();
    }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.matches('select[data-change="tl-pet"]')) {
      state.tlPetId = el.value; render();
    } else if (el.matches('select[data-change="insight-species"]')) {
      state.insightSpecies = el.value; render();
    } else if (el.id === 'rc-import-file' && el.files[0]) {
      var file = el.files[0];
      openModal(t('导入备份'), '<p>' + t('导入会把备份里的宠物加进来。选「替换」会先清空浏览器里的现有数据。') + '</p>' +
        '<div class="rc-modal-foot"><button type="button" class="rc-btn" data-action="import-append">' + t('追加导入') + '</button> ' +
        '<button type="button" class="rc-btn rc-btn-danger" data-action="import-replace">' + t('替换现有数据') + '</button></div>', '', null);
      var appendBtn = document.querySelector('[data-action="import-append"]');
      var replaceBtn = document.querySelector('[data-action="import-replace"]');
      if (appendBtn) appendBtn.onclick = function () { closeModal(); importBackup(file, false); };
      if (replaceBtn) replaceBtn.onclick = function () { closeModal(); importBackup(file, true); };
      el.value = '';
    } else if (el.id === 'rc-pet-species') {
      var sp = spDef(el.value);
      var colorSel = $('#rc-pet-color');
      if (sp && colorSel) {
        colorSel.innerHTML = sp.colors.map(function (c) {
          return '<option value="' + c.id + '">' + esc(state.lang === 'zh' ? c.name : (D.I18N[c.name] || c.name)) + '</option>';
        }).join('');
      }
      var intInput = document.querySelector('#rc-form input[name="feedingIntervalDays"]');
      if (intInput && sp) intInput.value = sp.feedInterval;
    } else if (el.matches('input[data-setting]')) {
      var key = el.getAttribute('data-setting');
      db.settings[key] = parseInt(el.value, 10);
      save();
      var label = key === 'tempUpper' ? $('#rc-temp-v') : $('#rc-hum-v');
      if (label) label.textContent = el.value + (key === 'tempUpper' ? '°C' : '%');
    }
  });
  document.addEventListener('submit', function (ev) {
    if (ev.target && ev.target.id === 'rc-form') {
      ev.preventDefault();
      if (modalSubmit) modalSubmit(ev.target);
    }
  });
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.matches && el.matches('input[data-setting]')) {
      var label = el.getAttribute('data-setting') === 'tempUpper' ? $('#rc-temp-v') : $('#rc-hum-v');
      if (label) label.textContent = el.value + (el.getAttribute('data-setting') === 'tempUpper' ? '°C' : '%');
    }
  });

  /* ---------------- boot ---------------- */
  function boot() {
    load();
    syncStateFromSettings();
    applyLang(state.lang);
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();

  return { render: render, state: state, db: db, save: save, load: load, t: t, fmt: fmt,
    openModal: openModal, closeModal: closeModal, toast: toast, field: field,
    confirmModal: confirmModal, needPro: needPro, esc: esc, fmtDate: fmtDate, fmtNum: fmtNum,
    uid: uid, daysAgo: daysAgo, addDays: addDays, ageMonths: ageMonths, startOfDay: startOfDay,
    petById: petById, spName: spName, colorName: colorName, sexName: sexName,
    paintingFor: paintingFor, feedStatus: feedStatus, nextFeeding: nextFeeding,
    nextLamp: nextLamp, nextWater: nextWater, sheddingNow: sheddingNow,
    latestMeasurement: latestMeasurement, latestClimate: latestClimate,
    speciesPets: speciesPets, todayTasks: todayTasks, taskText: taskText,
    freePetLimitReached: freePetLimitReached, applyLang: applyLang };
})();
