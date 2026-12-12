let words = [];
const $ = (id) => document.getElementById(id);
const mk = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

const DEFAULTS = { mode: "flash", count: 10, order: "due", dir: "en2th", autoSpeak: false };
let settings = { ...DEFAULTS };
let profile = { name: "", avatar: "", xp: 0, rpu: 0, days: {}, stats: {}, quests: null,
                coins: 0, owned: [], equipped: {}, inv: {}, frozen: {}, achv: {}, badges: {}, showcase: [], boxes: {}, pq: {} };
let loadedSettings = false;
let lastGame = null;
let trackDays = 7;
let loot = emptyLoot();
let lootBusy = false;
let notifCfg = { on: false, time: "19:00" };
let backupMeta = {};
let importing = false;

const XP_RIGHT = 5, XP_WRONG = 2, XP_FINISH = 20, QUEST_BONUS = 50;
const emptyStat = () => ({ games: 0, right: 0, total: 0 });
const isT = (m) => m === "type" || m === "cloze";
const isQ = (m) => m === "quiz" || m === "listen";

const RP_UNIT = 5;
const rpOf = (u) => u / RP_UNIT;
const fmtRp = (u) => rpOf(u).toFixed(1);

const weakOf = (w) => (typeof w.weak === "number" ? w.weak : (w.wrong || 0));

const DAY_MS = 86400000;
const SRS_DAYS = [0, 1, 3, 7, 14, 30], SRS_SLACK = 4 * 3600000, SRS_RELEARN = 10 * 60000;
const MASTERY = [
  { name: "ใหม่", icon: "🌱" }, { name: "คุ้นเคย", icon: "🌿" }, { name: "จำได้", icon: "🌳" }, { name: "ชำนาญ", icon: "⭐" },
];
const srsBox = (w) => Math.max(0, Math.min(5, w.box | 0));
const masteryOf = (w) => { const b = srsBox(w); return b === 0 ? 0 : b <= 2 ? 1 : b <= 4 ? 2 : 3; };
const dueOf = (w) => (typeof w.due === "number" ? w.due : (w.added || 0));
const isDue = (w, now = Date.now()) => dueOf(w) <= now;
function fmtIn(ms) {
  if (ms <= 0) return "ตอนนี้";
  const m = Math.ceil(ms / 60000);
  if (m < 60) return "อีก " + m + " นาที";
  const h = Math.round(ms / 3600000);
  if (h < 24) return "อีก " + h + " ชม.";
  return "อีก " + Math.round(ms / DAY_MS) + " วัน";
}
function srsUpdate(w, right) {
  const now = Date.now(), b = srsBox(w);
  w.seen = (w.seen || 0) + 1; w.last = now;
  if (right) {
    const nb = Math.min(5, b + 1);
    w.box = nb;
    w.due = now + SRS_DAYS[nb] * DAY_MS - SRS_SLACK;
  } else {
    w.box = Math.max(0, b - 2);
    w.due = now + SRS_RELEARN;
  }
  masteryReward(w);
  save();
  updateDueBadge();
}

const MASTERY_COIN = [0, 3, 5, 10];
function masteryReward(w) {
  const m = masteryOf(w), got = w.mrew || 0;
  if (m <= got) return;
  let c = 0;
  for (let l = got + 1; l <= m; l++) c += MASTERY_COIN[l];
  w.mrew = m;
  addActivity({ coins: c });
  toast(MASTERY[m].icon + " “" + w.word + "” ขึ้นเป็น " + MASTERY[m].name + " · +" + c + " 🪙");
}
const fmtSigned = (u) => (u < 0 ? "−" : "+") + Math.abs(rpOf(u)).toFixed(1);

const POS_TH = {
  noun: "คำนาม", verb: "กริยา", adjective: "คุณศัพท์", adverb: "กริยาวิเศษณ์",
  pronoun: "สรรพนาม", preposition: "บุพบท", conjunction: "สันธาน",
  interjection: "อุทาน", article: "คำนำหน้านาม", determiner: "คำกำหนด",
  abbreviation: "คำย่อ", "auxiliary verb": "กริยาช่วย", particle: "อนุภาค", prefix: "อุปสรรค",
};

async function load() {
  const data = await chrome.storage.local.get(["words", "studySettings", "profile", "loot", "notif", "backupMeta"]);
  words = Array.isArray(data.words) ? data.words : [];
  loot = normLoot(data.loot);
  notifCfg = { on: false, time: "19:00", ...(data.notif || {}) };
  backupMeta = data.backupMeta || {};
  if (!loadedSettings) {
    settings = { ...DEFAULTS, ...(data.studySettings || {}) };
    profile = { ...profile, ...(data.profile || {}) };
    if (!profile.days) profile.days = {};
    if (typeof profile.rpu !== "number") profile.rpu = 0;
    profile.coins = Number(profile.coins) || 0;
    if (!Array.isArray(profile.owned)) profile.owned = [];
    profile.equipped = profile.equipped || {};
    profile.inv = { freeze: 0, shield: 0, reroll: 0, ...(profile.inv || {}) };
    profile.frozen = profile.frozen || {};
    profile.achv = { redeem: 0, hard5: 0, maxCombo: 0, night: 0, perfect: 0, quests: 0, questDays: 0,
                     coinsEarned: 0, bought: 0, freezeUsed: 0, bestRp: 0, listenCombo: 0, pinned: 0, ...(profile.achv || {}) };
    profile.badges = profile.badges || {};
    profile.showcase = Array.isArray(profile.showcase) ? profile.showcase : [];
    profile.pq = profile.pq || {};
    profile.boxes = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, ...(profile.boxes || {}) };

    profile.achv.bestRp = Math.max(profile.achv.bestRp, profile.rpu);
    profile.achv.coinsEarned = Math.max(profile.achv.coinsEarned, profile.coins);
    profile.achv.bought = Math.max(profile.achv.bought, profile.owned.filter((id) => { const it = itemById(id); return it && !it.ach && !it.limited; }).length);

    let migrated = false;
    words.forEach((w) => {
      const n = weakOf(w);
      if ((w.wrong || 0) !== n || (w.weak !== undefined && w.weak !== n)) { w.wrong = n; w.weak = n; migrated = true; }
    });
    if (migrated) save();
    const st = profile.stats || {};
    profile.stats = { flash: { ...emptyStat(), ...(st.flash || {}) }, quiz: { ...emptyStat(), ...(st.quiz || {}) }, listen: { ...emptyStat(), ...(st.listen || {}) },
                     type: { ...emptyStat(), ...(st.type || {}) }, cloze: { ...emptyStat(), ...(st.cloze || {}) } };
    loadedSettings = true;
  }
  $("count").textContent = words.length;
  renderList();
  refreshSetup();
  drainCoinQueue();
  questTick({});
  applyFreezes();
  checkAchievements();
  checkBadges();
  applyEquip();
  renderProfile();
  if (!$("shopView").hidden) renderShop();
  updateLootTab();
  if (!$("lootView").hidden) renderLoot();
}
const save = () => (importing ? Promise.resolve() : chrome.storage.local.set({ words }));
const saveProfile = () => (importing ? Promise.resolve() : chrome.storage.local.set({ profile }));

function toast(msg) {
  const t = mk("div", "toast-item", msg);
  $("toast").append(t);
  setTimeout(() => t.remove(), 3800);
}

function starsEl(word) {
  const n = difficulty(word);
  const el = mk("span", "stars");
  el.title = "ระดับความยาก " + n + "/5 (ยิ่งเจอบ่อยยิ่งง่าย)";
  el.append("★".repeat(n));
  el.append(mk("i", "", "★".repeat(5 - n)));
  return el;
}

function shortMeanings(w) {
  const out = [], seen = new Set();
  const push = (t) => {
    t = (t || "").trim();
    const k = t.toLowerCase();
    if (t && !seen.has(k) && out.length < 3) { seen.add(k); out.push(t); }
  };
  push(w.translation);
  (w.meanings || []).forEach((m) => (m.terms || []).forEach(push));
  return out;
}
function posList(w) {
  return [...new Set((w.meanings || []).map((m) => m.pos).filter(Boolean))].slice(0, 3);
}

function listPass(w) {
  const f = $("listFilter").value;
  return f === "due" ? isDue(w) : f === "master" ? masteryOf(w) === 3 : f === "notmaster" ? masteryOf(w) < 3 : true;
}
function renderMasterySummary() {
  const c = [0, 0, 0, 0];
  words.forEach((w) => c[masteryOf(w)]++);
  const due = words.filter((w) => isDue(w)).length;
  const el = $("masterySum");
  el.textContent = "";
  if (!words.length) return;
  MASTERY.forEach((m, i) => el.append(mk("span", "", m.icon + " " + m.name + " " + c[i])));
  el.append(mk("span", due ? "due-now" : "", "⏰ ถึงเวลาทวน " + due));
}
function updateDueBadge() {
  const n = words.filter((w) => isDue(w)).length, b = $("dueBadge");
  b.hidden = n === 0;
  b.textContent = n > 99 ? "99+" : n;
}
function renderList() {
  const q = $("search").value.trim().toLowerCase();
  const shown = words
    .filter((w) => !q || w.word.toLowerCase().includes(q) || shortMeanings(w).join(" ").toLowerCase().includes(q))
    .filter(listPass)
    .sort((a, b) => weakOf(b) - weakOf(a) || (b.wrong || 0) - (a.wrong || 0));
  const list = $("list");
  list.textContent = "";
  $("empty").hidden = words.length > 0;

  shown.forEach((w) => {
    const li = mk("li", "item");
    const main = mk("div");
    const head = mk("div", "w");
    head.append(w.word, starsEl(w.word));
    posList(w).forEach((p) => head.append(mk("span", "pos-chip", POS_TH[p] || p)));
    const mi = masteryOf(w), mc = mk("span", "mast-chip m" + mi + (isDue(w) ? " due" : ""), MASTERY[mi].icon + " " + MASTERY[mi].name);
    mc.title = "ระดับความเชี่ยวชาญ: " + MASTERY[mi].name + " · ทวนครั้งถัดไป: " + (isDue(w) ? "ถึงเวลาทวนแล้ว" : fmtIn(dueOf(w) - Date.now())) + " · ถูกถามแล้ว " + (w.seen || 0) + " ครั้ง";
    head.append(mc);
    if (w.met > 0) { const mt = mk("span", "met-chip", "👀 ×" + w.met); mt.title = "ไปเจอคำนี้ซ้ำบนหน้าเว็บ " + w.met + " ครั้ง (ค้นซ้ำ = ยังจำไม่ได้ → ถูกดันเข้าคิวทวน)"; head.append(mt); }
    if (w.wrong > 0) {
      const c = mk("span", "wrong-chip", "ตอบผิด " + w.wrong + " ครั้ง");
      c.title = "ตอบผิด +1 / ตอบถูก −1 — คล่องแล้วตัวเลขจะลดจนหายไปเอง (ยิ่งสูงยิ่งอยู่บนสุดของรายการ)";
      head.append(c);
    }
    main.append(head, mk("div", "t", shortMeanings(w).join(", ")));

    const acts = mk("div", "item-actions");
    acts.append(
      btn("🔊", "ฟังเสียง", () => speak(w.word)),
      btn("🗑", "ลบ", async () => { words = words.filter((x) => x.id !== w.id); await save(); })
    );
    li.append(main, acts);
    list.append(li);
  });
  renderMasterySummary();
  updateDueBadge();
  renderBackupInfo();
}

function btn(label, title, onClick) {
  const b = mk("button", "ghost", label);
  b.title = title; b.onclick = onClick;
  return b;
}
function speak(text, rate) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  if (rate) u.rate = rate;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

const RANKS = [
  { min: 0   ,   name: "Rookie",       icon: "🌱" },
  { min: 20  ,   name: "Apprentice",   icon: "📖" },
  { min: 50  ,  name: "Iron",         icon: "🔩" },
  { min: 100 ,  name: "Bronze",       icon: "🥉" },
  { min: 170 ,  name: "Silver",       icon: "🥈" },
  { min: 260 ,  name: "Gold",         icon: "🥇" },
  { min: 380 ,  name: "Platinum",     icon: "💠" },
  { min: 530 ,  name: "Emerald",      icon: "🟢" },
  { min: 720 , name: "Sapphire",     icon: "🔷" },
  { min: 950 , name: "Ruby",         icon: "♦️" },
  { min: 1230, name: "Diamond",      icon: "💎" },
  { min: 1560, name: "Master",       icon: "🎖️" },
  { min: 1950, name: "Grandmaster",  icon: "🔥" },
  { min: 2400, name: "Champion",     icon: "🏆" },
  { min: 2950, name: "Legend",       icon: "👑" },
  { min: 3600, name: "Mythic",       icon: "🌌" },
];

const missMult = (ri) => 1 + 0.1 * ri;
const penaltyOf = (d, ri) => Math.max(d, Math.round(d * missMult(ri)));
const rankIdx = (rp) => { let k = 0; RANKS.forEach((r, i) => { if (rp >= r.min) k = i; }); return k; };

const lvlOf = (xp) => Math.floor(Math.sqrt(xp / 25)) + 1;
const lvlStart = (l) => 25 * (l - 1) * (l - 1);
const pad = (n) => String(n).padStart(2, "0");
const dkey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

function addActivity({ xp = 0, cards = 0, right = 0, wrong = 0, rp = 0, coins = 0 }) {
  const k = dkey(new Date());
  const d = profile.days[k] || (profile.days[k] = { cards: 0, xp: 0, right: 0, wrong: 0, rp: 0 });
  d.cards = (d.cards || 0) + cards;
  d.xp = (d.xp || 0) + xp;
  d.right = (d.right || 0) + right;
  d.wrong = (d.wrong || 0) + wrong;
  d.rp = (d.rp || 0) + rp;
  profile.xp += xp;
  profile.coins = (profile.coins || 0) + coins;
  if (coins > 0) profile.achv.coinsEarned += coins;
  saveProfile();
  if (cards > 0) streakRewards();
}

const STREAK_MS = { 3: 20, 7: 50, 14: 100, 30: 250, 60: 500, 100: 800, 180: 1500 };
function streakRewards() {
  const d = profile.days[dkey(new Date())];
  if (!d || !(d.cards > 0) || d.sdone) return;
  d.sdone = 1;
  const s = currentStreak();
  let c = 0;
  const msg = [];
  const daily = Math.min(5, Math.floor(s / 7));
  if (daily) { c += daily; msg.push("สตรีค " + s + " วัน +" + daily); }
  let got = Array.isArray(profile.smGot) ? profile.smGot : [];
  if (got.length && s < Math.max(...got)) got = [];
  Object.keys(STREAK_MS).map(Number).forEach((m) => {
    if (s >= m && !got.includes(m)) { got.push(m); c += STREAK_MS[m]; msg.push("🔥 ครบ " + m + " วัน +" + STREAK_MS[m]); }
  });
  profile.smGot = got;
  if (c) { profile.coins += c; profile.achv.coinsEarned += c; toast("🪙 " + msg.join(" · ")); }
  saveProfile();
}

const dayActive = (k) => !!(profile.days[k] && profile.days[k].cards > 0);

function currentStreak() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (!dayActive(dkey(d))) d.setDate(d.getDate() - 1);
  let cur = 0;
  for (;;) {
    const k = dkey(d);
    if (dayActive(k)) cur++;
    else if (!profile.frozen[k]) break;
    d.setDate(d.getDate() - 1);
  }
  return cur;
}

function longestStreak() {
  const keys = [...new Set([...Object.keys(profile.days).filter(dayActive), ...Object.keys(profile.frozen)])].sort();
  let best = 0, run = 0, prev = null;
  keys.forEach((k) => {
    const [y, m, dd] = k.split("-").map(Number);
    const t = Date.UTC(y, m - 1, dd), a = dayActive(k) ? 1 : 0;
    run = prev !== null && Math.round((t - prev) / 86400000) === 1 ? run + a : a;
    best = Math.max(best, run);
    prev = t;
  });
  return Math.max(best, currentStreak());
}

function applyFreezes() {
  const inv = profile.inv;
  if (!(inv.freeze > 0)) return;
  const covered = (k) => dayActive(k) || profile.frozen[k];
  const x = new Date();
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - 1);
  const gap = [];
  while (!covered(dkey(x)) && gap.length <= inv.freeze) { gap.push(dkey(x)); x.setDate(x.getDate() - 1); }
  if (!gap.length || gap.length > inv.freeze || !covered(dkey(x))) return;
  gap.forEach((k) => { profile.frozen[k] = true; });
  inv.freeze -= gap.length;
  profile.achv.freezeUsed += gap.length;
  saveProfile();
  toast("🧊 Streak Freeze ช่วยสตรีคไว้ " + gap.length + " วัน (เหลือ " + inv.freeze + ")");
}

const QUEST_COIN = [15, 25, 40], QUEST_BONUS_COIN = 30;
const QUEST_XP = [30, 50, 80];
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const QDEF = {
  answers: { icon: "🃏", targets: [60, 100, 160], text: (n) => "ตอบให้ครบ " + n + " ข้อ" },
  correct: { icon: "✅", targets: [45, 80, 130], text: (n) => "ตอบถูก " + n + " ข้อ" },
  games:   { icon: "🎮", targets: [3, 5, 8],    text: (n) => "เล่นเกมให้จบ " + n + " รอบ" },
  combo:   { icon: "🔥", targets: [12, 18, 25],  text: (n) => "ตอบถูกติดกัน " + n + " ข้อ", max: true },
  hard:    { icon: "💀", targets: [15, 25, 40],  text: (n) => "ตอบถูกคำยาก (★3 ขึ้นไป) " + n + " ข้อ",
             need: () => words.some((w) => difficulty(w.word) >= 3) },
  redeem:  { icon: "🩹", targets: [6, 10, 15],   text: (n) => "แก้มือคำที่เคยตอบผิดให้ถูก " + n + " ข้อ",
             need: () => words.some((w) => w.wrong > 0) },
  quiz:    { icon: "🎯", targets: [30, 50, 80],  text: (n) => "ตอบควิซ " + n + " ข้อ", need: () => words.length >= 4 },
  listen:  { icon: "🎧", targets: [30, 50, 80],  text: (n) => "ฟังเสียงเลือกคำแปล " + n + " ข้อ", need: () => words.length >= 4 },
  flash:   { icon: "🗂️", targets: [30, 50, 80],  text: (n) => "เล่นแฟลชการ์ด " + n + " ใบ" },
  newwords:{ icon: "📥", targets: [5, 8, 12],    text: (n) => "เก็บคำศัพท์ใหม่เข้าคลัง " + n + " คำ",
             calc: () => words.filter((w) => w.added >= startOfToday() && !w.fromBox).length },
};

function rngFor(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ensureQuests() {
  const k = dkey(new Date());
  if (profile.quests && profile.quests.date === k) return profile.quests;
  if (!words.length) return null;
  const rnd = rngFor("wordsnap:" + k);
  const pool = Object.keys(QDEF).filter((key) => !QDEF[key].need || QDEF[key].need());
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const items = pool.slice(0, 3).map((key) => {
    const t = Math.floor(rnd() * 3);
    return { key, target: QDEF[key].targets[t], xp: QUEST_XP[t], coins: QUEST_COIN[t], progress: 0, done: false };
  });
  profile.quests = { date: k, items, bonus: false };
  saveProfile();
  return profile.quests;
}

function questTick(ev) {
  periodBump(ev);
  const q = ensureQuests();
  if (!q) return;
  q.items.forEach((it) => {
    if (it.done) return;
    const def = QDEF[it.key];
    if (def.calc) it.progress = def.calc();
    else if (def.max) it.progress = Math.max(it.progress, ev[it.key] || 0);
    else it.progress += ev[it.key] || 0;
    if (it.progress >= it.target) {
      it.progress = it.target;
      it.done = true;
      profile.achv.quests++;
      const cn = coinOf(it);
      addActivity({ xp: it.xp, coins: cn });
      toast("✅ เควสสำเร็จ: " + def.text(it.target) + " · +" + it.xp + " XP · +" + cn + " 🪙");
      periodBump({ dailyq: 1 });
    }
  });
  if (!q.bonus && q.items.length && q.items.every((i) => i.done)) {
    q.bonus = true;
    profile.achv.questDays++;
    addActivity({ xp: QUEST_BONUS, coins: QUEST_BONUS_COIN });
    toast("🎁 ครบทุกเควสวันนี้! โบนัส +" + QUEST_BONUS + " XP · +" + QUEST_BONUS_COIN + " 🪙");
    periodBump({ allDaily: 1 });
  }
  saveProfile();
  renderQuests();
}

function renderQuests() {
  const box = $("questList");
  box.textContent = "";
  const q = ensureQuests();
  if (!q) {
    $("questCount").textContent = "";
    $("questBonus").textContent = "";
    box.append(mk("p", "muted", "เก็บคำศัพท์เข้าคลังก่อน แล้วเควสประจำวันจะปรากฏที่นี่"));
    return;
  }
  const doneN = q.items.filter((i) => i.done).length;
  $("questCount").textContent = doneN + "/" + q.items.length;
  q.items.forEach((it, qi) => {
    const def = QDEF[it.key];
    const row = mk("div", "quest" + (it.done ? " done" : ""));
    const qt = mk("div", "q-text", def.text(it.target));
    if (!it.done && profile.inv.reroll > 0) {
      const rb = mk("button", "ghost small reroll", "🔄");
      rb.title = "ใช้ตั๋วเปลี่ยนเควสข้อนี้ (มี " + profile.inv.reroll + ")";
      rb.onclick = () => rerollQuest(qi);
      qt.append(rb);
    }
    const bar = mk("div", "q-bar");
    const fill = mk("i");
    fill.style.width = Math.min(100, (it.progress / it.target) * 100) + "%";
    bar.append(fill);
    row.append(
      mk("div", "q-ic", def.icon),
      qt,
      mk("div", "q-reward", (it.done ? "✓ " : "") + "+" + it.xp + " XP · +" + coinOf(it) + " 🪙"),
      bar,
      mk("div", "q-prog", it.progress + "/" + it.target)
    );
    box.append(row);
  });
  $("questBonus").textContent = q.bonus
    ? "🎁 รับโบนัสครบทุกเควสแล้ว (+" + QUEST_BONUS + " XP · +" + QUEST_BONUS_COIN + " 🪙)"
    : "ทำครบทั้ง " + q.items.length + " เควส รับโบนัสเพิ่ม +" + QUEST_BONUS + " XP · +" + QUEST_BONUS_COIN + " 🪙";
}

function renderRanks(rp, cur) {
  const box = $("rankList");
  box.textContent = "";
  RANKS.forEach((r, i) => {
    const it = mk("div", "rank-item" + (i === cur ? " current" : "") + (rp < r.min ? " locked" : ""));
    it.append(mk("div", "ri", r.icon), mk("b", "", r.name), mk("div", "", r.min + " RP+"), mk("div", "", "ผิดหัก ×" + missMult(i).toFixed(1)));
    box.append(it);
  });
}

function renderLastGame() {
  const box = $("lastGame");
  if (!lastGame) { box.hidden = true; return; }
  const g = lastGame;
  box.hidden = false;
  box.textContent = "";
  const head = mk("div", "lg-title");
  head.append(mk("h2", "", "🏁 ผลรอบล่าสุด"));
  const close = mk("button", "ghost small", "ปิด");
  close.onclick = () => { lastGame = null; renderLastGame(); };
  head.append(close);
  const pct = g.attempts ? Math.round((g.right / g.attempts) * 100) : 0;
  box.append(
    head,
    mk("p", "", "ผ่านครบ " + g.unique + " คำ (" + (g.mode === "quiz" ? "ควิซ" : g.mode === "listen" ? "ฟังเสียง" : g.mode === "type" ? "พิมพ์คำตอบ" : g.mode === "cloze" ? "เติมคำในประโยค" : "แฟลชการ์ด") + ") · ตอบทั้งหมด " + g.attempts + " ครั้ง: ถูก " + g.right + " / ผิด " + g.wrong + " (" + pct + "%)"),
    mk("p", "", "🎖 RP " + fmtSigned(g.rp) + " → ตอนนี้ " + fmtRp(g.rpNow) + " RP · ⚡ +" + g.xp + " XP · 🪙 +" + (g.coins || 0))
  );
  if (g.badges && g.badges.length)
    box.append(mk("p", "up", "🏅 ปลดล็อกในรอบนี้: " + g.badges.map((b) => b.icon + " " + b.name).join(" · ")));
  if (g.rankAfter !== g.rankBefore) {
    const up = g.rankAfter > g.rankBefore, r = RANKS[g.rankAfter];
    box.append(mk("p", up ? "up" : "down", (up ? "🆙 เลื่อนขั้นเป็น " : "⬇️ ตกแรงค์เป็น ") + r.icon + " " + r.name));
  }
}

const RANK_COLORS = [
  ["#9ca3af", "#6b7280"], ["#d6d3d1", "#78716c"], ["#94a3b8", "#475569"], ["#f0b070", "#a8641f"],
  ["#f1f5f9", "#94a3b8"], ["#fde047", "#ca8a04"], ["#67e8f9", "#0e7490"], ["#4ade80", "#047857"],
  ["#60a5fa", "#1d4ed8"], ["#fb7185", "#b91c1c"], ["#a5f3fc", "#0ea5e9"], ["#c084fc", "#7e22ce"],
  ["#fb923c", "#c2410c"], ["#fcd34d", "#b45309"], ["#f0abfc", "#a21caf"], ["#f0abfc", "#6366f1"],
];
function renderRankEmblem(ri, frac) {
  const [c1, c2] = RANK_COLORS[ri] || RANK_COLORS[0];
  const em = $("rkEmblem"), hero = $("pfHero");
  em.style.setProperty("--rc", c1); em.style.setProperty("--rc2", c2);
  hero.style.setProperty("--rc", c1); hero.style.setProperty("--rc2", c2);
  $("rkPips").style.setProperty("--rc", c1);
  em.className = "rk-emblem" + (ri >= 8 ? " wing" : "") + (ri >= 11 ? " hi" : "") + (ri === RANKS.length - 1 ? " myth" : "");
  $("rankIcon").textContent = RANKS[ri].icon;
  const pips = $("rkPips"), lit = Math.min(4, Math.floor(frac * 5));
  pips.textContent = "";
  for (let i = 0; i < 5; i++) pips.append(mk("i", i < lit || (ri === RANKS.length - 1) ? "on" : ""));
  pips.title = "ความคืบหน้าไปแรงค์ถัดไป";
}

const EQUIP_SLOTS = [
  ["frame", "🖼️", "กรอบ", "frame"], ["title", "🏷️", "Title", "title"], ["theme", "🎨", "ธีม", "theme"], ["cardback", "🃏", "ลายการ์ด", "cardback"],
  ["flame", "🔥", "ไฟสตรีค", "fx"], ["finishfx", "✨", "เอฟเฟกต์", "fx"], ["sfx", "🔔", "เสียงถูก", "sound"], ["sfxwrong", "🔕", "เสียงผิด", "sound"],
];
function renderEquipStrip() {
  const box = $("equipStrip");
  box.textContent = "";
  EQUIP_SLOTS.forEach(([slot, ic, label, cat]) => {
    const it = equippedItem(slot);
    const c = mk("button", "eq-chip" + (it ? "" : " empty")); c.type = "button";
    c.title = label + (it ? ": " + it.name : " — ยังไม่ได้ใส่") + " · แตะเพื่อไปร้านค้า";
    if (it && slot === "cardback") c.append(mk("span", "prevcard cb-" + it.cls));
    else if (it && slot === "theme") { const sw = mk("span", "swatch"); sw.style.background = it.accent; c.append(sw); }
    else if (it && slot === "flame") c.append(mk("span", "eq-ic fl-" + it.cls, "🔥"));
    else c.append(mk("span", "eq-ic", it && it.icon && slot !== "title" ? it.icon : ic));
    c.append(mk("span", "eq-nm", it ? (slot === "title" ? it.text : it.name) : label));
    c.onclick = () => { shopCat = cat; setTab("shop"); };
    box.append(c);
  });
}

function renderProfile() {
  $("nameInput").value = profile.name || "";
  $("avatarImg").hidden = !profile.avatar;
  $("avatarFallback").hidden = !!profile.avatar;
  if (profile.avatar) $("avatarImg").src = profile.avatar;

  const lv = lvlOf(profile.xp), l0 = lvlStart(lv), l1 = lvlStart(lv + 1);
  $("lvl").textContent = lv;
  $("lvFill").style.width = ((profile.xp - l0) / (l1 - l0)) * 100 + "%";
  $("lvText").textContent = profile.xp + " XP · อีก " + (l1 - profile.xp) + " XP ถึง Lv." + (lv + 1);

  const rp = rpOf(profile.rpu), ri = rankIdx(rp), r = RANKS[ri], nx = RANKS[ri + 1];
  const frac = nx ? Math.max(0, Math.min(1, (rp - r.min) / (nx.min - r.min))) : 1;
  renderRankEmblem(ri, frac);
  $("rankName").textContent = r.name;
  $("rpVal").textContent = fmtRp(profile.rpu);
  $("rpFill").style.width = frac * 100 + "%";
  $("rpText").textContent = nx ? "อีก " + (nx.min - rp).toFixed(1) + " RP → " + nx.icon + " " + nx.name : "แรงค์สูงสุดแล้ว 👑";
  $("rpText").title = ri > 0 ? "ต่ำกว่า " + r.min + " RP จะตกเป็น " + RANKS[ri - 1].name : "";

  const cs = currentStreak();
  $("stStreak").textContent = cs;
  $("stBest").textContent = "สตรีค · สูงสุด " + Math.max(cs, longestStreak());
  $("stXp").textContent = profile.xp;
  $("stCoin").textContent = profile.coins;
  $("stWords").textContent = words.length;
  applyEquip();
  renderEquipStrip();
  renderStreakBanner();
  renderShowcase();
  renderBadges();
  renderLastGame();
  renderQuests();
  renderTracking();
  renderRanks(rp, ri);
}

function renderTracking() {
  document.querySelectorAll("#rangeChips .chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.days) === trackDays));
  const n = trackDays, today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const rec = profile.days[dkey(d)] || {};
    const right = rec.right || 0, wrong = rec.wrong || 0, cards = rec.cards || 0;
    rows.push({ d, cards, right, wrong, other: Math.max(0, cards - right - wrong), rp: rec.rp || 0, xp: rec.xp || 0, isToday: i === 0 });
  }
  const max = Math.max(1, ...rows.map((r) => r.cards));

  const chart = $("chart"), axis = $("chartAxis");
  chart.textContent = ""; axis.textContent = "";
  chart.style.gridTemplateColumns = axis.style.gridTemplateColumns = "repeat(" + n + ", 1fr)";
  const step = n <= 7 ? 1 : n <= 30 ? 5 : 15;
  rows.forEach((r, i) => {
    const col = mk("div", "bar-col" + (r.isToday ? " today" : ""));
    col.title = r.d.toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " · ตอบ " + r.cards + " ข้อ (ถูก " + r.right + " / ผิด " + r.wrong + ") · RP " + fmtSigned(r.rp) + " · " + r.xp + " XP";
    [["s-oth", r.other], ["s-bad", r.wrong], ["s-ok", r.right]].forEach(([cls, v]) => {
      if (!v) return;
      const seg = mk("i", cls);
      seg.style.height = (v / max) * 100 + "%";
      col.append(seg);
    });
    chart.append(col);
    const cell = mk("span");
    if ((n - 1 - i) % step === 0) {
      cell.append(mk("b", "", n <= 7
        ? r.d.toLocaleDateString("th-TH", { weekday: "short" })
        : r.d.getDate() + "/" + (r.d.getMonth() + 1)));
    }
    axis.append(cell);
  });

  const right = rows.reduce((s, r) => s + r.right, 0), wrong = rows.reduce((s, r) => s + r.wrong, 0);
  $("tkDays").textContent = rows.filter((r) => r.cards > 0).length + "/" + n;
  $("tkCards").textContent = rows.reduce((s, r) => s + r.cards, 0);
  $("tkAcc").textContent = right + wrong ? Math.round((right / (right + wrong)) * 100) + "%" : "–";
  $("tkRp").textContent = fmtSigned(rows.reduce((s, r) => s + r.rp, 0));
}
document.querySelectorAll("#rangeChips .chip").forEach((c) => {
  c.onclick = () => { trackDays = Number(c.dataset.days); renderTracking(); };
});

$("nameInput").onchange = (e) => { profile.name = e.target.value.trim().slice(0, 24); saveProfile(); };
$("avatarBtn").onclick = () => $("avatarFile").click();
$("avatarBtn").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("avatarFile").click(); } };
$("avatarFile").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const S = 160, c = document.createElement("canvas");
    c.width = c.height = S;
    const m = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
    profile.avatar = c.toDataURL("image/jpeg", 0.85);
    URL.revokeObjectURL(img.src);
    saveProfile(); renderProfile();
  };
  img.src = URL.createObjectURL(f);
  e.target.value = "";
};

const PRESET_COUNTS = ["5", "10", "20", "50", "0"];
let S = null, flipped = false;

function showScreen(name) {
  $("setupScreen").hidden = name !== "setup";
  $("playScreen").hidden = name !== "play";
}

function refreshSetup() {
  document.querySelectorAll(".chips[data-key]").forEach((g) => {
    g.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", String(settings[g.dataset.key]) === c.dataset.val));
  });
  const custom = !PRESET_COUNTS.includes(String(settings.count));
  $("customCount").value = custom ? settings.count : "";
  $("customCount").classList.toggle("active", custom);
  $("autoSpeak").checked = !!settings.autoSpeak;
  $("dirSetting").hidden = settings.mode !== "flash";
  $("notifOn").checked = !!notifCfg.on;
  $("notifTime").value = notifCfg.time || "19:00";
  updatePoolInfo();
}

function buildPool() {
  let pool = words.slice();
  if (settings.mode === "cloze") pool = pool.filter(hasCloze);
  const o = settings.order;
  return o === "due" ? pool.filter((w) => isDue(w)).sort((a, b) => dueOf(a) - dueOf(b) || weakOf(b) - weakOf(a))
       : o === "newest" ? pool.sort((a, b) => b.added - a.added)
       : o === "hardest" ? pool.sort((a, b) => difficulty(b.word) - difficulty(a.word))
       : o === "mostWrong" ? pool.sort((a, b) => weakOf(b) - weakOf(a) || (b.wrong || 0) - (a.wrong || 0))
       : shuffled(pool);
}
function updatePoolInfo() {
  const n = words.length, pool = buildPool();
  const play = settings.count > 0 ? Math.min(settings.count, pool.length) : pool.length;
  const quizShort = isQ(settings.mode) && n < 4;
  const dueN = words.filter((w) => isDue(w)).length;
  let msg = "", blocked = false;
  if (n === 0) { msg = "ยังไม่มีคำในคลัง เก็บคำศัพท์จากหน้าเว็บก่อนนะ"; blocked = true; }
  else if (quizShort) { msg = "โหมดนี้ต้องมีอย่างน้อย 4 คำในคลัง (ตอนนี้มี " + n + ")"; blocked = true; }
  else if (settings.mode === "cloze" && !words.some(hasCloze)) { msg = "โหมดเติมคำใช้ประโยคตัวอย่างที่เก็บมาจากหน้าเว็บ — ตอนนี้ยังไม่มีคำที่มีประโยคตัวอย่างพอ (ลองเก็บคำใหม่จากบทความ)"; blocked = true; }
  else if (!pool.length) {
    const next = Math.min(...words.map(dueOf));
    msg = "🎉 ตอนนี้ไม่มีคำที่ถึงเวลาทวน — คำถัดไปจะถึงเวลา" + fmtIn(next - Date.now()) + " · เลือกลำดับอื่นถ้าอยากเล่นต่อ";
    blocked = true;
  } else msg = "มี " + n + " คำในคลัง · ⏰ ถึงเวลาทวน " + dueN + " คำ · รอบนี้จะเล่น " + play + " คำ" + (settings.mode === "cloze" ? " (เฉพาะคำที่มีประโยคตัวอย่าง)" : "");
  $("poolInfo").textContent = msg;
  $("startBtn").disabled = blocked;
}
function saveSettings() { chrome.storage.local.set({ studySettings: settings }); refreshSetup(); }

document.querySelectorAll(".chips[data-key]").forEach((g) => {
  g.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    settings[g.dataset.key] = g.dataset.key === "count" ? parseInt(c.dataset.val, 10) : c.dataset.val;
    saveSettings();
  });
});
$("customCount").addEventListener("input", (e) => {
  const v = parseInt(e.target.value, 10);
  if (v > 0) {
    settings.count = Math.min(v, 999);
    chrome.storage.local.set({ studySettings: settings });
    document.querySelectorAll('.chips[data-key="count"] .chip').forEach((c) => c.classList.remove("active"));
    updatePoolInfo();
  }
});
$("autoSpeak").onchange = (e) => { settings.autoSpeak = e.target.checked; saveSettings(); };

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
$("startBtn").onclick = () => {
  let pool = buildPool();
  if (settings.count > 0) pool = pool.slice(0, settings.count);
  startSession(pool.map((w) => w.id));
};

function startSession(ids) {
  if (!ids.length) return;
  if (isQ(settings.mode) && words.length < 4) return;
  S = { mode: settings.mode, queue: ids.slice(), pending: new Set(ids), unique: ids.length, i: 0,
        attempts: 0, right: 0, wrong: 0, xp: 0, rp: 0, coins: 0, combo: 0, dir: "en2th",
        peeked: false, answered: false, selected: -1, options: [], correctIdx: -1, startRp: profile.rpu, srsDone: new Set(), blanks: [] };
  gameBadges = [];
  showScreen("play");
  $("rpFlash").className = "rp-flash"; $("rpFlash").textContent = "";
  renderStreakBanner();
  renderCard();
}
const byId = (id) => words.find((w) => w.id === id);

const QUIZ_ADV_RIGHT = 350, QUIZ_ADV_WRONG = 1200;
let advTimer = 0;
const clearAdv = () => { clearTimeout(advTimer); advTimer = 0; };

function renderCard() {
  clearAdv();
  while (S.i < S.queue.length && !byId(S.queue[S.i])) { S.pending.delete(S.queue[S.i]); S.i++; }
  if (S.i >= S.queue.length || !S.pending.size) return finish();

  const w = byId(S.queue[S.i]);
  S.peeked = false; S.answered = false; S.selected = -1;
  $("flashBlock").hidden = S.mode !== "flash";
  $("quizBlock").hidden = !isQ(S.mode);
  $("typeBlock").hidden = !isT(S.mode);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

  if (isQ(S.mode)) renderQuiz(w);
  else if (isT(S.mode)) renderType(w);
  else renderFlash(w);
  updateHud();
}

function renderFlash(w) {
  S.dir = settings.dir === "mixed" ? (Math.random() < 0.5 ? "en2th" : "th2en") : settings.dir;
  const en2th = S.dir === "en2th";
  const inner = $("cardInner");
  inner.classList.add("noanim");
  inner.classList.remove("flipped");
  void inner.offsetWidth;
  flipped = false;

  $("frontText").textContent = en2th ? w.word : w.translation;
  $("backText").textContent = en2th ? w.translation : w.word;
  $("backEx").textContent = w.example ? "“" + w.example + "”" : "";
  $("frontStars").textContent = "";
  $("frontStars").append(starsEl(w.word));
  $("frontSpeak").hidden = !en2th;
  $("backSpeak").hidden = en2th;
  $("peekNote").hidden = true;
  inner.classList.remove("noanim");

  $("nextBtn").textContent = "ถัดไป ↵";
  $("nextBtn").disabled = false;
  if (settings.autoSpeak && en2th) speak(w.word);
  $("flash").focus({ preventScroll: true });
}

const firstPos = (w) => (w.meanings && w.meanings[0] && w.meanings[0].pos) || "";

function renderQuiz(w) {
  const correct = w.translation;
  const seen = new Set([correct]);
  const pool = shuffled(words.filter((x) => x.id !== w.id && x.translation))
    .filter((x) => (seen.has(x.translation) ? false : (seen.add(x.translation), true)));
  const p0 = firstPos(w);
  pool.sort((a, b) => (firstPos(b) === p0) - (firstPos(a) === p0));
  S.options = shuffled([correct, ...pool.slice(0, 3).map((x) => x.translation)]);
  S.correctIdx = S.options.indexOf(correct);

  const listen = S.mode === "listen";
  $("quizSlow").hidden = !listen;
  $("quizKeys").innerHTML = "<kbd>1</kbd> – <kbd>4</kbd> ตอบทันที · กด <kbd>Space</kbd> ค้างไว้ = ดูเฉลย (นับว่าตอบผิด)" +
    (listen ? " · <kbd>R</kbd> ฟังอีกครั้ง" : "") + " · ตอบแล้วข้ามข้อเอง (<kbd>Enter</kbd> = ข้ามทันที)";
  if (listen) {
    $("quizWord").textContent = "🎧";
    $("quizStars").textContent = "ฟังเสียงแล้วเลือกคำแปลที่ถูกต้อง";
  } else {
    $("quizWord").textContent = w.word;
    $("quizStars").textContent = "";
    $("quizStars").append(starsEl(w.word));
  }
  $("quizEx").textContent = "";
  document.querySelectorAll("#opts .opt").forEach((b, k) => {
    b.className = "opt";
    b.hidden = k >= S.options.length;
    if (!b.hidden) b.querySelector(".opt-text").textContent = S.options[k];
  });
  $("nextBtn").textContent = "ถัดไป ↵";
  $("nextBtn").disabled = true;
  if (listen) speak(w.word); else if (settings.autoSpeak) speak(w.word);
}

const TYPE_ADV_RIGHT = 700, TYPE_ADV_WRONG = 2400;
const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (word) => new RegExp("(?<![A-Za-z])" + escRe(word.trim()) + "(?![A-Za-z])", "gi");
function hasCloze(w) {
  if (!w.example || !w.word) return false;
  const re = wordRe(w.word), m = re.exec(w.example);
  if (!m) return false;
  return (w.example.slice(0, m.index) + " " + w.example.slice(m.index + m[0].length)).trim().split(/\s+/).length >= 3;
}
const normAns = (t) => String(t).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function checkTyped(w, val) {
  const a = normAns(val), b = normAns(w.word);
  if (!a) return null;
  if (a === b) return "ok";
  return b.length >= 5 && lev(a, b) <= 1 ? "near" : "bad";
}
function renderType(w) {
  const cloze = S.mode === "cloze", ans = w.word.trim();
  const inp = $("typeInput"), pr = $("typePrompt");
  inp.value = ""; inp.readOnly = false; inp.className = "";
  $("typeResult").textContent = ""; $("typeResult").className = "type-result";
  $("typeEx").textContent = "";
  $("typeSpeak").hidden = true;
  $("typeStars").textContent = ""; $("typeStars").append(starsEl(w.word));
  pr.textContent = ""; S.blanks = [];
  const info = ans.length + " ตัวอักษร · ขึ้นต้นด้วย “" + ans[0].toLowerCase() + "”";
  if (cloze) {
    pr.className = "big-text sentence";
    const re = wordRe(ans), ex = w.example;
    let last = 0, m;
    while ((m = re.exec(ex))) {
      pr.append(ex.slice(last, m.index));
      const b = mk("span", "cloze-blank", "\u00a0"); b.style.minWidth = Math.max(3, ans.length * 0.62) + "em";
      pr.append(b); S.blanks.push(b);
      last = m.index + m[0].length;
      if (!m[0].length) break;
    }
    pr.append(ex.slice(last));
    $("typeHint").textContent = "ความหมาย: " + shortMeanings(w).join(", ") + " · " + info;
  } else {
    pr.className = "big-text";
    pr.textContent = shortMeanings(w).join(" · ");
    const pos = posList(w).map((p) => POS_TH[p] || p).join(" / ");
    $("typeHint").textContent = (pos ? pos + " · " : "") + info;
  }
  $("nextBtn").textContent = "ถัดไป ↵";
  $("nextBtn").disabled = true;
  inp.focus({ preventScroll: true });
}
function submitType(giveUp) {
  if (!S || !isT(S.mode) || S.answered) return;
  const w = byId(S.queue[S.i]);
  if (!w) return;
  const inp = $("typeInput");
  const res = giveUp ? "giveup" : checkTyped(w, inp.value);
  if (!res) return;
  S.answered = true; inp.readOnly = true;
  const right = res === "ok";
  inp.className = right ? "ok" : "bad";
  const r = $("typeResult");
  r.className = "type-result " + (right ? "ok" : "bad");
  r.textContent = right ? "✅ ถูกต้อง!" : (res === "near" ? "❌ เกือบแล้ว สะกดผิดนิดเดียว · เฉลย: " : "❌ เฉลย: ") + w.word;
  S.blanks.forEach((b) => { b.textContent = w.word; b.classList.add(right ? "ok" : "bad"); });
  $("typeEx").textContent = S.mode === "cloze" ? "แปล: " + shortMeanings(w).join(", ") : (w.example ? "“" + w.example + "”" : "");
  $("typeSpeak").hidden = false;
  speak(w.word);
  recordResult(right, w);
  $("nextBtn").disabled = false;
  clearAdv();
  const g = S;
  advTimer = setTimeout(() => { if (S === g && g.answered && isT(g.mode)) next(); }, right ? TYPE_ADV_RIGHT : TYPE_ADV_WRONG);
}
$("typeInput").addEventListener("keydown", (e) => {
  if (e.isComposing) return;
  if (e.key === "Enter") { e.preventDefault(); if (e.repeat) return; if (S && S.answered) next(); else submitType(false); }
  else if (e.key === "Escape") { e.preventDefault(); submitType(true); }
});
$("typeGo").onclick = () => { if (S && S.answered) next(); else submitType(false); };
$("typeSpeak").onclick = () => { const w = S && byId(S.queue[S.i]); if (w) speak(w.word); };

function revealListen(w) {
  if (!w || S.mode !== "listen") return;
  $("quizWord").textContent = w.word;
  $("quizStars").textContent = "";
  $("quizStars").append(starsEl(w.word));
}

function updateHud() {
  const done = S.unique - S.pending.size;
  $("hudProgress").textContent = "ผ่านแล้ว " + done + " / " + S.unique;
  $("hudScore").textContent = "✓ " + S.right + " · ✗ " + S.wrong;
  $("hudRp").textContent = "🎖 " + fmtSigned(S.rp) + " RP";
  $("hudXp").textContent = "⚡ +" + S.xp + " XP";
  $("hudCoin").textContent = "🪙 +" + S.coins;
  $("barFill").style.width = (done / S.unique) * 100 + "%";
}

function recordResult(right, w) {
  if (new Date().getHours() < 5) profile.achv.night++;
  const st = profile.stats[S.mode];
  st.total++; if (right) st.right++;
  if (!S.srsDone.has(w.id)) { S.srsDone.add(w.id); srsUpdate(w, right); }

  const d = difficulty(w.word);
  const hadWrong = (w.wrong || 0) > 0;
  const rankBefore = rankIdx(rpOf(profile.rpu));
  const before = profile.rpu;
  let shielded = false;
  if (!right && profile.inv.shield > 0) { profile.inv.shield--; shielded = true; }
  profile.rpu = Math.max(0, before + (right ? d + (isT(S.mode) ? Math.ceil(d / 2) : 0) : (shielded ? 0 : -penaltyOf(d, rankBefore))));
  const rpDelta = profile.rpu - before;
  profile.achv.bestRp = Math.max(profile.achv.bestRp, profile.rpu);
  if (shielded) toast("🛡️ RP Shield ช่วยไว้! ไม่เสีย RP (เหลือ " + profile.inv.shield + ")");
  showRpFlash(right, rpDelta, shielded);

  const xp = right ? XP_RIGHT : XP_WRONG;
  if (right) { if (hadWrong) profile.achv.redeem++; if (d >= 5) profile.achv.hard5++; }
  addActivity({ xp, cards: 1, right: right ? 1 : 0, wrong: right ? 0 : 1, rp: rpDelta });
  S.attempts++; S.xp += xp; S.rp += rpDelta;
  if (right) { S.coins += gameCoins((d >= 4 ? 2 : 1) + (isT(S.mode) ? 1 : 0)); ding(); } else buzz();

  if (right) {
    S.right++; S.combo++;
    profile.achv.maxCombo = Math.max(profile.achv.maxCombo, S.combo);
    if (S.mode === "listen") profile.achv.listenCombo = Math.max(profile.achv.listenCombo, S.combo);
    S.pending.delete(w.id);
    const left = Math.max(0, (w.wrong || 0) - 1);
    if (left !== w.wrong || w.weak !== left) { w.wrong = left; w.weak = left; save(); }
  } else {
    S.wrong++; S.combo = 0;
    w.wrong = (w.wrong || 0) + 1;
    w.weak = w.wrong;
    save();
    S.queue.splice(Math.min(S.i + 4, S.queue.length), 0, w.id);
  }

  const rankAfter = rankIdx(rpOf(profile.rpu));
  if (rankAfter !== rankBefore) {
    const r = RANKS[rankAfter];
    toast((rankAfter > rankBefore ? "🆙 เลื่อนขั้นเป็น " : "⬇️ ตกแรงค์เป็น ") + r.icon + " " + r.name);
  }
  checkAchievements();
  questTick({
    answers: 1, correct: right ? 1 : 0,
    quiz: isQ(S.mode) ? 1 : 0, listen: S.mode === "listen" ? 1 : 0, flash: S.mode === "flash" ? 1 : 0,
    hard: right && d >= 3 ? 1 : 0, redeem: right && hadWrong ? 1 : 0, combo: S.combo,
  });
  checkBadges();
  renderStreakBanner();
  updateHud();
}

function showRpFlash(right, delta, shielded) {
  const el = $("rpFlash");
  const kind = delta > 0 ? "up" : delta < 0 ? "down" : "zero";
  el.className = "rp-flash " + kind;
  void el.offsetWidth;
  el.classList.add("pop");
  el.textContent = (right ? "✅ ถูก" : "❌ ผิด") + " · 🎖 RP " + fmtSigned(delta) + " → " + fmtRp(profile.rpu) + " RP" +
    (shielded ? " · 🛡️ Shield ช่วยไว้" : (!right && delta === 0 ? " · RP ไม่ต่ำกว่า 0" : ""));
}

function peek(on) {
  if (!S || S.mode !== "flash" || $("playScreen").hidden || on === flipped) return;
  flipped = on;
  $("cardInner").classList.toggle("flipped", on);
  if (on) {
    S.peeked = true;
    $("peekNote").hidden = false;
    const w = byId(S.queue[S.i]);
    if (w && settings.autoSpeak && S.dir === "th2en") speak(w.word);
  }
}

function selectQuiz(i) {
  if (!S || !isQ(S.mode) || S.answered || i >= S.options.length) return;
  S.selected = i;
  confirmQuiz();
}

function peekQuiz() {
  if (!S || !isQ(S.mode) || S.answered) return;
  S.answered = true; S.selected = -1;
  document.querySelectorAll("#opts .opt").forEach((b, k) => {
    b.classList.remove("selected");
    b.classList.add(k === S.correctIdx ? "correct" : "dim");
  });
  const w = byId(S.queue[S.i]);
  $("quizEx").textContent = w && w.example ? "“" + w.example + "”" : "";
  revealListen(w);
  if (w) recordResult(false, w);
  $("nextBtn").disabled = false;
}

function confirmQuiz() {
  if (!S || !isQ(S.mode) || S.answered || S.selected < 0) return;
  S.answered = true;
  const right = S.selected === S.correctIdx;
  document.querySelectorAll("#opts .opt").forEach((b, k) => {
    b.classList.remove("selected");
    if (k === S.correctIdx) b.classList.add("correct");
    else if (k === S.selected) b.classList.add("wrong");
    else b.classList.add("dim");
  });
  const w = byId(S.queue[S.i]);
  $("quizEx").textContent = w && w.example ? "“" + w.example + "”" : "";
  revealListen(w);
  if (w) recordResult(right, w);
  $("nextBtn").textContent = "ถัดไป ↵";
  $("nextBtn").disabled = false;
  clearAdv();
  const g = S;
  advTimer = setTimeout(() => { if (S === g && g.answered && isQ(g.mode)) next(); }, right ? QUIZ_ADV_RIGHT : QUIZ_ADV_WRONG);
}

function next() {
  if (!S) return;
  clearAdv();
  if (S.mode === "flash") {
    if (flipped) return;
    const w = byId(S.queue[S.i]);
    if (w) recordResult(!S.peeked, w);
  } else if (!S.answered) return;
  S.i++;
  renderCard();
}

function primary() {
  if (!S) return;
  if (isQ(S.mode) && !S.answered) return;
  next();
}

$("flash").addEventListener("pointerdown", (e) => { if (!e.target.closest("button")) peek(true); });
["pointerup", "pointercancel", "pointerleave"].forEach((t) => $("flash").addEventListener(t, () => peek(false)));
$("nextBtn").onclick = primary;
document.querySelectorAll("#opts .opt").forEach((b, k) => { b.onclick = () => { selectQuiz(k); b.blur(); }; });
$("frontSpeak").onclick = () => { const w = S && byId(S.queue[S.i]); if (w) speak(w.word); };
$("backSpeak").onclick = $("frontSpeak").onclick;
$("quizSpeak").onclick = () => { $("frontSpeak").onclick(); $("quizSpeak").blur(); };
$("quizSlow").onclick = () => { const w = S && byId(S.queue[S.i]); if (w) speak(w.word, 0.55); $("quizSlow").blur(); };
$("quitBtn").onclick = () => { clearAdv(); gameBadges = null; S = null; flipped = false; showScreen("setup"); refreshSetup(); renderProfile(); };

document.addEventListener("keydown", (e) => {
  if ($("studyView").hidden || $("playScreen").hidden || !S) return;
  if (e.target.matches("input,select,textarea") || e.target.id === "quitBtn") return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isT(S.mode)) {
    if (!S.answered && e.key.length === 1) $("typeInput").focus();
    else if (e.key === "Enter") { e.preventDefault(); if (!e.repeat) primary(); }
    return;
  }
  if (S.mode === "flash") {
    if (e.key === " ") { e.preventDefault(); if (!e.repeat) peek(true); }
    else if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); if (!e.repeat) next(); }
  } else {
    if (e.key >= "1" && e.key <= "4") { e.preventDefault(); selectQuiz(Number(e.key) - 1); }
    else if (e.key === "Enter") { e.preventDefault(); if (!e.repeat) primary(); }
    else if (e.key === " ") { e.preventDefault(); if (!e.repeat) peekQuiz(); }
    else if ((e.key === "r" || e.key === "R") && S.mode === "listen") { e.preventDefault(); $("quizSpeak").click(); }
  }
});
document.addEventListener("keyup", (e) => {
  if (e.key === " " && S && S.mode === "flash") { e.preventDefault(); peek(false); }
});
window.addEventListener("blur", () => peek(false));

function finish() {
  clearAdv();
  const g = S;
  profile.stats[g.mode].games++;
  if (g.wrong === 0 && g.unique >= 10) profile.achv.perfect++;
  addActivity({ xp: XP_FINISH });
  g.xp += XP_FINISH;
  g.coins += gameCoins(5);
  lastGame = {
    mode: g.mode, unique: g.unique, attempts: g.attempts, right: g.right, wrong: g.wrong,
    xp: g.xp, rp: g.rp, rpNow: profile.rpu, coins: g.coins,
    rankBefore: rankIdx(rpOf(g.startRp)), rankAfter: rankIdx(rpOf(profile.rpu)), badges: gameBadges || [],
  };
  S = null; flipped = false;
  showScreen("setup");
  refreshSetup();
  questTick({ games: 1, perfect: g.wrong === 0 && g.unique >= 10 ? 1 : 0 });
  checkBadges();
  gameBadges = null;
  setTab("profile");
  playFinishFx();
}

function setTab(name) {
  $("listView").hidden = name !== "list";
  $("studyView").hidden = name !== "study";
  $("profileView").hidden = name !== "profile";
  $("shopView").hidden = name !== "shop";
  $("lootView").hidden = name !== "loot";
  $("questView").hidden = name !== "quest";
  $("tabList").classList.toggle("active", name === "list");
  $("tabStudy").classList.toggle("active", name === "study");
  $("tabProfile").classList.toggle("active", name === "profile");
  $("tabShop").classList.toggle("active", name === "shop");
  $("tabLoot").classList.toggle("active", name === "loot");
  $("tabQuest").classList.toggle("active", name === "quest");
  if (name === "study" && !S) { showScreen("setup"); refreshSetup(); }
  if (name === "profile") renderProfile();
  if (name === "shop") renderShop();
  if (name === "loot") renderLoot();
  if (name === "quest") renderQuestView();
}
$("tabList").onclick = () => setTab("list");
$("tabStudy").onclick = () => setTab("study");
$("tabProfile").onclick = () => setTab("profile");
$("tabShop").onclick = () => setTab("shop");
$("tabLoot").onclick = () => setTab("loot");
$("tabQuest").onclick = () => setTab("quest");
$("search").oninput = renderList;

let previewSeq = 0;
function closePreview() { previewSeq++; $("addPreview").hidden = true; $("addPreview").textContent = ""; }

$("addForm").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("addInput").value.trim().replace(/\s+/g, " ");
  if (!text) return;
  if (text.length > 60 || !/^[A-Za-z][A-Za-z0-9'’\-.,! ?]*$/.test(text)) { toast("พิมพ์เป็นคำ/วลีภาษาอังกฤษเท่านั้นนะ"); return; }
  const inLib = (t) => words.some((w) => w.word.toLowerCase() === t.toLowerCase());
  if (inLib(text)) {
    toast("มี “" + text + "” ในคลังแล้ว");
    $("search").value = text; renderList();
    return;
  }
  const my = ++previewSeq;
  const box = $("addPreview");
  box.hidden = false; box.textContent = "";
  box.append(mk("div", "muted", "กำลังแปล “" + text + "”…"));
  $("addBtn").disabled = true;
  const ask = (msg) => new Promise((ok) => chrome.runtime.sendMessage(msg, (r) => ok(chrome.runtime.lastError ? null : r)));
  const isWord = /^[A-Za-z]{4,20}$/.test(text);
  const relP = isWord ? ask({ type: "related", text: text.toLowerCase() }) : Promise.resolve(null);
  const res = await ask({ type: "translate", text });
  $("addBtn").disabled = false;
  if (my !== previewSeq) return;
  if (!res || res.error || !res.translation) { box.textContent = ""; box.append(mk("div", "err-note", "แปลไม่สำเร็จ ลองใหม่อีกครั้ง")); return; }

  box.textContent = "";

  const head = mk("div", "ap-head");
  const wd = mk("span", "ap-word", text); wd.append(starsEl(text));
  const spk = mk("button", "ghost small", "🔊"); spk.type = "button"; spk.title = "ฟังเสียง";
  spk.onclick = () => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  const x = mk("button", "ghost small", "✕"); x.type = "button"; x.title = "ปิด"; x.onclick = closePreview;
  head.append(wd, mk("span", "grow"), spk, x);

  const tr = mk("input", "ap-tr"); tr.type = "text"; tr.maxLength = 80; tr.value = res.translation; tr.setAttribute("aria-label", "คำแปล");
  const meanBox = mk("div", "ap-means");
  (res.meanings || []).forEach((m) => {
    const line = mk("div", "ap-line");
    line.append(mk("span", "pos-chip", POS_TH[m.pos] || m.pos));
    (m.terms || []).forEach((t) => {
      const c = mk("button", "term", t); c.type = "button"; c.title = "ใช้เป็นคำแปลหลัก";
      c.onclick = () => { tr.value = t; };
      line.append(c);
    });
    meanBox.append(line);
  });

  const picked = new Map();
  const relBox = mk("div", "ap-rel");
  const addBtn2 = mk("button", "primary", "＋ เพิ่มเข้าคลัง");
  const refresh = () => { addBtn2.textContent = "＋ เพิ่มเข้าคลัง" + (picked.size ? " (+" + picked.size + " รูปคำ)" : ""); };
  if (isWord) {
    relBox.append(mk("div", "muted", "กำลังหารูปคำอื่น…"));
    relP.then((r) => {
      if (my !== previewSeq) return;
      relBox.textContent = "";
      const items = ((r && r.items) || []).filter((it) => it.word.toLowerCase() !== text.toLowerCase() && !inLib(it.word));
      if (!items.length) { relBox.hidden = true; return; }
      relBox.append(mk("div", "ap-h", "รูปคำ / รากศัพท์ที่เกี่ยวข้อง · แตะเพื่อเลือกเพิ่มด้วย"));
      const chips = mk("div", "ap-chips");
      items.forEach((it) => {
        const c = mk("button", "rel-chip"); c.type = "button";
        c.append(mk("b", "", it.word));
        if (it.pos) c.append(mk("span", "pos-chip", POS_TH[it.pos] || it.pos));
        c.append(mk("span", "muted", it.translation));
        c.onclick = () => {
          if (picked.has(it.word)) { picked.delete(it.word); c.classList.remove("on"); }
          else { picked.set(it.word, it); c.classList.add("on"); }
          refresh();
        };
        chips.append(c);
      });
      relBox.append(chips);
    });
  } else relBox.hidden = true;

  let busy = false;
  const confirmAdd = async () => {
    if (busy) return;
    const t0 = tr.value.trim();
    if (!t0) { tr.focus(); return; }
    busy = true; addBtn2.disabled = true;
    const now = Date.now(), rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    let n = 0;
    if (!inLib(text)) {
      const meanings = (res.meanings || []).map((m) => ({ pos: m.pos, terms: (m.terms || []).slice() }));
      words.unshift({
        id: rid(), word: text, translation: t0, meanings,
        example: "", url: "", added: now, box: 0, due: now, seen: 0, met: 0, known: false,
      });
      n++;
    }
    let extra = 0;
    [...picked.values()].forEach((it, i) => {
      if (inLib(it.word)) return;
      words.unshift({
        id: rid() + i, word: it.word, translation: it.translation,
        meanings: it.pos ? [{ pos: it.pos, terms: [it.translation] }] : [],
        example: "", url: "", added: now + i + 1, box: 0, due: now, seen: 0, met: 0, known: false,
      });
      extra++;
    });
    await save();
    let cn = 0;
    if (n) cn += rewardNewWord(text);
    [...picked.values()].forEach((it) => { cn += rewardNewWord(it.word); });
    if (cn) saveProfile();
    $("addInput").value = "";
    closePreview();
    $("count").textContent = words.length;
    renderList(); refreshSetup();
    toast("＋ เพิ่ม “" + text + "” = " + t0 + (extra ? " · รูปคำ +" + extra : "") + (cn ? " · 🪙 +" + cn : ""));
    $("addInput").focus();
  };
  addBtn2.type = "button"; addBtn2.onclick = confirmAdd;
  tr.onkeydown = (ev) => { if (ev.key === "Enter") { ev.preventDefault(); confirmAdd(); } };
  const cancel = mk("button", "ghost", "ยกเลิก"); cancel.type = "button"; cancel.onclick = closePreview;
  const acts = mk("div", "ap-actions"); acts.append(addBtn2, cancel);

  box.append(head, tr, meanBox, relBox, acts);
  tr.focus(); tr.select();
};
$("addInput").addEventListener("input", () => { if (!$("addPreview").hidden) closePreview(); });
$("addInput").addEventListener("keydown", (e) => { if (e.key === "Escape") closePreview(); });
$("listFilter").onchange = renderList;

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || importing) return;
  if (changes.coinQueue && loadedSettings) drainCoinQueue();
  if (changes.words) load();
  else if (changes.loot) { loot = normLoot(changes.loot.newValue); updateLootTab(); if (!$("lootView").hidden) renderLoot(); }
});

const gameCap = () => Math.min(120, 48 + 2 * lvlOf(profile.xp));
const NEW_WORD_COIN = [0, 2, 2, 3, 4, 5], NEW_WORD_CAP = 20;
const todayNewCoins = () => { const d = profile.days[dkey(new Date())]; return d ? d.ncoins || 0 : 0; };

function rewardNewWord(word, ts) {
  const k = String(word).toLowerCase();
  if (!Array.isArray(profile.coinWords)) profile.coinWords = [];
  if (profile.coinWords.includes(k)) return 0;
  profile.coinWords.push(k);
  if (profile.coinWords.length > 4000) profile.coinWords.splice(0, profile.coinWords.length - 4000);
  const dk = dkey(new Date(ts || Date.now()));
  const d = profile.days[dk] || (profile.days[dk] = { cards: 0, xp: 0, right: 0, wrong: 0, rp: 0 });
  const had = d.ncoins || 0;
  const got = Math.max(0, Math.min(NEW_WORD_COIN[difficulty(word)] || 2, NEW_WORD_CAP - had));
  if (got > 0) { d.ncoins = had + got; profile.coins += got; profile.achv.coinsEarned += got; }
  return got;
}

let draining = false;
async function drainCoinQueue() {
  if (draining) return;
  draining = true;
  try {
    const { coinQueue } = await chrome.storage.local.get("coinQueue");
    const q = Array.isArray(coinQueue) ? coinQueue : [];
    if (!q.length) return;
    let sum = 0, n = 0;
    q.forEach((e) => { if (e && e.word) { sum += rewardNewWord(String(e.word), e.ts); n++; } });
    saveProfile();
    const cur = (await chrome.storage.local.get("coinQueue")).coinQueue;
    await chrome.storage.local.set({ coinQueue: (Array.isArray(cur) ? cur : []).slice(q.length) });
    if (sum) toast("🪙 +" + sum + " จากเก็บคำใหม่ " + n + " คำ");
    if (!$("profileView").hidden) renderProfile();
    if (!$("shopView").hidden) renderShop();
  } finally { draining = false; }
}
const itemById = (id) => SHOP_ITEMS.find((x) => x.id === id);
const owns = (id) => profile.owned.includes(id);
const coinOf = (it) => (it.coins != null ? it.coins : QUEST_COIN[Math.max(0, QUEST_XP.indexOf(it.xp))]);
let shopCat = "frame";

const todayGameCoins = () => { const d = profile.days[dkey(new Date())]; return d ? d.gcoins || 0 : 0; };

function gameCoins(n) {
  const k = dkey(new Date());
  const d = profile.days[k] || (profile.days[k] = { cards: 0, xp: 0, right: 0, wrong: 0, rp: 0 });
  const had = d.gcoins || 0;
  const got = Math.max(0, Math.min(n, gameCap() - had));
  if (got > 0) {
    d.gcoins = had + got;
    profile.coins += got;
    profile.achv.coinsEarned += got;
    saveProfile();
    if (had + got >= gameCap()) toast("🪙 วันนี้เก็บเหรียญจากเกมครบ " + gameCap() + " แล้ว (เควสยังได้เหรียญเพิ่มอยู่)");
  }
  return got;
}

const ACH = {
  streak7:    { cur: () => longestStreak(),   need: 14 },
  redeem20:   { cur: () => profile.achv.redeem, need: 80 },
  slayer10:   { cur: () => profile.achv.hard5,  need: 40 },
  collect100: { cur: () => words.length,        need: 250 },
};
function checkAchievements() {
  let changed = false;
  SHOP_ITEMS.forEach((it) => {
    if (!it.ach || owns(it.id)) return;
    const a = ACH[it.ach];
    if (a && a.cur() >= a.need) { profile.owned.push(it.id); changed = true; toast("🏅 ปลดล็อก Title: " + it.text); }
  });
  if (changed) saveProfile();
}

function equippedItem(slot) {
  const id = profile.equipped[slot];
  return id && owns(id) ? itemById(id) : null;
}
function setPrefixClass(el, prefix, cls) {
  [...el.classList].filter((c) => c.startsWith(prefix)).forEach((c) => el.classList.remove(c));
  if (cls) el.classList.add(prefix + cls);
}
function applyEquip() {
  const fr = equippedItem("frame");
  $("avatarWrap").className = "avatar-wrap" + (fr ? " fr-" + fr.cls : "");
  const ti = equippedItem("title");
  $("titleLine").hidden = !ti;
  $("titleLine").textContent = ti ? ti.text : "";
  const th = equippedItem("theme"), root = document.documentElement.style;
  if (th) { root.setProperty("--accent", th.accent); root.setProperty("--ink", th.ink); }
  else { root.removeProperty("--accent"); root.removeProperty("--ink"); }
  const cb = equippedItem("cardback");
  setPrefixClass($("cardInner"), "cb-", cb ? cb.cls : "");
  const fl = equippedItem("flame");
  $("flameIcon").className = fl ? "fl-" + fl.cls : "";
}

const reduceMotion = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

function burst(emojis, n, anim) {
  const box = mk("div", "fx-layer");
  const W = window.innerWidth, H = window.innerHeight, R = Math.random, E = (i) => emojis[i % emojis.length];
  let life = 4800;
  const ptc = (txt, size) => { const p = mk("span", "fx-p fx-w", txt); p.style.fontSize = size + "px"; box.append(p); return p; };
  const go = (p, kf, dur, delay, easing) => p.animate(kf, { duration: dur, delay, fill: "both", easing: easing || "linear" });
  const T = (x, y, r, sc, o) => ({ transform: "translate(" + x + "px," + y + "px) rotate(" + (r || 0) + "deg) scale(" + (sc == null ? 1 : sc) + ")", opacity: o == null ? 1 : o });

  if (anim === "rise") {
    for (let i = 0; i < n; i++) {
      const p = ptc(E(i), 16 + R() * 22), x = R() * W, sw = (R() - 0.5) * 120, d = 2600 + R() * 2200;
      go(p, [{ ...T(x, H + 40, 0, 0.6, 0) , offset: 0 }, { ...T(x + sw * 0.5, H * 0.7, 10, 1, 1), offset: 0.15 }, { ...T(x - sw * 0.4, H * 0.3, -10, 1.05, 1), offset: 0.7 }, { ...T(x + sw, -60, 15, 1.1, 0), offset: 1 }], d, R() * 900);
    }
    life = 6400;
  } else if (anim === "fountain") {
    for (let i = 0; i < n; i++) {
      const p = ptc(E(i), 16 + R() * 20), x0 = W / 2 + (R() - 0.5) * 60, vx = (R() - 0.5) * W * 0.75, peak = H * (0.4 + R() * 0.5), d = 1900 + R() * 1200;
      go(p, [{ ...T(x0, H + 20, 0, 0.7), offset: 0, easing: "cubic-bezier(.2,.75,.4,1)" },
             { ...T(x0 + vx * 0.5, H - peak, 180 * (R() - 0.5), 1.1), offset: 0.48, easing: "cubic-bezier(.55,0,.9,.5)" },
             { ...T(x0 + vx, H + 60, 360 * (R() - 0.5), 0.8, 0.9), offset: 1 }], d, R() * 1400);
    }
    life = 5200;
  } else if (anim === "firework") {
    const bursts = 5, per = Math.ceil(n / bursts);
    for (let b = 0; b < bursts; b++) {
      const cx = W * (0.15 + R() * 0.7), cy = H * (0.15 + R() * 0.4), base = 250 + b * 520;
      const ring = ptc("✦", 10); ring.style.cssText += ";color:#fff;text-shadow:0 0 18px #fff,0 0 40px #fde68a";
      go(ring, [T(cx, cy, 0, 0.2, 1), T(cx, cy, 0, 5, 0)], 520, base);
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + R() * 0.3, dist = 110 + R() * 150, p = ptc(E(b * per + i), 16 + R() * 14);
        const ex = cx + Math.cos(a) * dist, ey = cy + Math.sin(a) * dist;
        go(p, [{ ...T(cx, cy, 0, 0.3, 0), offset: 0 }, { ...T(ex, ey, 90, 1.15, 1), offset: 0.35, easing: "ease-in" }, { ...T(ex + (R() - 0.5) * 30, ey + 150, 200, 0.5, 0), offset: 1 }], 1500 + R() * 400, base + 80, "cubic-bezier(.1,.8,.3,1)");
      }
    }
    life = 4800;
  } else if (anim === "meteor") {
    for (let i = 0; i < n; i++) {
      const p = ptc(E(i), 18 + R() * 22), x = W * 0.25 + R() * W * 0.95, len = H * 1.15, d = 900 + R() * 900;
      go(p, [T(x, -60, 0, 1, 0), { ...T(x - len * 0.2, H * 0.2, 0, 1, 1), offset: 0.15 }, T(x - len, H + 60, 0, 0.8, 0.7)], d, R() * 2200, "cubic-bezier(.4,0,.8,.6)");
    }
    life = 5200;
  } else if (anim === "swirl") {
    const cx = W / 2, cy = H * 0.45;
    for (let i = 0; i < n; i++) {
      const p = ptc(E(i), 16 + R() * 20), a0 = R() * Math.PI * 2, turns = 1.2 + R() * 1.2, maxR = Math.min(W, H) * (0.25 + R() * 0.3), kf = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14, a = a0 + t * turns * Math.PI * 2, r = maxR * Math.sin(t * Math.PI * 0.5);
        kf.push({ ...T(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6, t * 360, 0.4 + Math.sin(t * Math.PI) * 0.9, t < 0.1 ? t * 10 : t > 0.8 ? (1 - t) * 5 : 1), offset: t });
      }
      go(p, kf, 2800 + R() * 900, R() * 900);
    }
    life = 5200;
  } else {
    for (let i = 0; i < n; i++) {
      const p = mk("span", "fx-p", E(i));
      p.style.left = R() * 100 + "vw";
      p.style.fontSize = 14 + R() * 18 + "px";
      p.style.animationDuration = 1.8 + R() * 1.8 + "s";
      p.style.animationDelay = R() * 0.7 + "s";
      box.append(p);
    }
  }
  document.body.append(box);
  setTimeout(() => box.remove(), life);
}
function playFinishFx() {
  const it = equippedItem("finishfx");
  if (it && !reduceMotion()) burst(it.emojis, it.n || 70, it.anim);
}
let audioCtx = null;

function playNotes(it) {
  if (!it || !it.notes) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime, vol = it.vol || 0.12;
    it.notes.forEach(([f, st, du, f1]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = it.wave || "sine";
      o.frequency.setValueAtTime(f, t0 + st);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + st + du);
      g.gain.setValueAtTime(0.0001, t0 + st);
      g.gain.exponentialRampToValueAtTime(vol, t0 + st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + st + du);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0 + st);
      o.stop(t0 + st + du + 0.03);
    });
  } catch (_) {  }
}
const ding = () => playNotes(equippedItem("sfx"));
const buzz = () => playNotes(equippedItem("sfxwrong"));

function rerollQuest(i) {
  const q = profile.quests, it = q && q.items[i];
  if (!it || it.done || !(profile.inv.reroll > 0)) return;
  const used = new Set(q.items.map((x) => x.key));
  const pool = Object.keys(QDEF).filter((k) => !used.has(k) && (!QDEF[k].need || QDEF[k].need()));
  if (!pool.length) { toast("ไม่มีเควสอื่นให้เปลี่ยนแล้ว"); return; }
  const key = pool[Math.floor(Math.random() * pool.length)], t = Math.floor(Math.random() * 3);
  q.items[i] = { key, target: QDEF[key].targets[t], xp: QUEST_XP[t], coins: QUEST_COIN[t], progress: 0, done: false };
  profile.inv.reroll--;
  saveProfile();
  questTick({});
  toast("🔄 เปลี่ยนเควสแล้ว (เหลือตั๋ว " + profile.inv.reroll + ")");
}

function previewEl(it) {
  if (it.cat === "frame") {
    const w = mk("div", "avatar-wrap sm fr-" + it.cls), a = mk("div", "avatar static");
    if (profile.avatar) { const im = mk("img"); im.src = profile.avatar; im.alt = ""; a.append(im); }
    else a.append(mk("span", "", "🙂"));
    w.append(a);
    return w;
  }
  if (it.cat === "title") return mk("span", "title-pill", it.text);
  if (it.cat === "theme") { const s = mk("span", "swatch"); s.style.background = it.accent; return s; }
  if (it.cat === "cardback") return mk("div", "prevcard cb-" + it.cls);
  return mk("span", "shop-emoji" + (it.slot === "flame" ? " fl-" + it.cls : ""), it.icon);
}

function achProgress(it) {
  if (it.bd) { const bd = BADGES.find((x) => x.id === it.bd); return bd ? Math.min(Math.floor(bd.cur(badgeCtx())), bd.need) + "/" + bd.need : ""; }
  const a = ACH[it.ach];
  return a ? Math.min(a.cur(), a.need) + "/" + a.need : "";
}

function shopCard(it) {
  const own = owns(it.id), eq = !!it.slot && profile.equipped[it.slot] === it.id;
  const card = mk("div", "shop-item" + (eq ? " eq" : "") + ((it.ach || it.bd) && !own ? " locked" : ""));
  const prev = mk("div", "shop-prev");
  prev.append(previewEl(it));
  if (it.notes) {
    const pb = mk("button", "ghost small play", "▶ ฟัง");
    pb.title = "ฟังตัวอย่าง";
    pb.onclick = () => playNotes(it);
    prev.append(pb);
  }
  if (it.slot === "finishfx") {
    const pb = mk("button", "ghost small play", "▶ ลองดู");
    pb.title = "ดูตัวอย่างเอฟเฟกต์";
    pb.onclick = () => { if (!reduceMotion()) burst(it.emojis, Math.round((it.n || 70) * 0.7), it.anim); else toast("ปิดแอนิเมชันอยู่ (reduced motion)"); };
    prev.append(pb);
  }
  card.append(prev, mk("div", "shop-name", it.name));
  if (it.limited) { card.classList.add("limited", "lt-" + it.box); card.append(mk("span", "lt-tag", "LIMITED · " + boxOf(it.box).name)); }
  if (it.desc) card.append(mk("div", "muted shop-desc", it.desc));
  if (it.cat === "use") card.append(mk("div", "muted shop-desc", "มีอยู่ ×" + (profile.inv[it.inv] || 0)));

  let b;
  if ((it.ach || it.bd) && !own) {
    b = mk("button", "ghost small", "🔒 " + achProgress(it));
    b.disabled = true;
  } else if (it.cat !== "use" && own) {
    b = mk("button", eq ? "ghost small" : "primary small", eq ? "✓ ใช้อยู่ · ถอด" : "ใช้งาน");
    b.onclick = () => { profile.equipped[it.slot] = eq ? "" : it.id; saveProfile(); applyEquip(); renderShop(); };
  } else {
    const short = profile.coins < it.price;
    b = mk("button", "primary small", "ซื้อ 🪙 " + it.price);
    if (short) { b.disabled = true; b.title = "ขาดอีก " + (it.price - profile.coins) + " เหรียญ"; b.className = "ghost small"; }
    b.onclick = () => buy(it);
  }
  card.append(b);
  return card;
}

function buy(it) {
  if (it.cat !== "use" && owns(it.id)) return;
  if (profile.coins < it.price) { toast("เหรียญไม่พอ"); return; }
  if (it.price >= 500 && !confirm("ซื้อ “" + it.name + "” ราคา " + it.price + " เหรียญ?")) return;
  profile.coins -= it.price;
  profile.achv.bought++;
  if (it.cat === "use") profile.inv[it.inv] = (profile.inv[it.inv] || 0) + 1;
  else { profile.owned.push(it.id); profile.equipped[it.slot] = it.id; }
  saveProfile();
  checkBadges();
  applyEquip();
  renderShop();
  renderStreakBanner();
  toast("🛍️ ซื้อ " + it.name + " แล้ว" + (it.cat === "use" ? "" : " · ใส่ให้เรียบร้อย"));
}

function renderShop() {
  $("coinBal").textContent = profile.coins;
  $("shopSub").textContent = "หาเหรียญจาก: เควส · เกม (วันนี้ " + todayGameCoins() + "/" + gameCap() + " · เพดานโตตามเลเวล) · เก็บคำใหม่ (" +
    todayNewCoins() + "/" + NEW_WORD_CAP + ") · คำขึ้นระดับชำนาญ · สตรีค · Badge";
  const cats = $("shopCats");
  cats.textContent = "";
  SHOP_CATS.forEach((c) => {
    const b = mk("button", "chip" + (c.id === shopCat ? " active" : ""), c.label);
    b.onclick = () => { shopCat = c.id; renderShop(); };
    cats.append(b);
  });
  const inv = profile.inv;
  $("shopInv").textContent = "🎒 ของใช้ที่มี: 🧊 Streak Freeze ×" + inv.freeze + " · 🛡️ RP Shield ×" + inv.shield +
    " · 🔄 ตั๋วเปลี่ยนเควส ×" + inv.reroll;
  const grid = $("shopGrid");
  grid.textContent = "";
  SHOP_ITEMS.filter((it) => it.cat === shopCat && (!it.limited || owns(it.id))).forEach((it) => grid.append(shopCard(it)));
}

let badgeFilter = "all";

function badgeCtx() {
  let answers = 0, right = 0, activeDays = 0, maxDay = 0, flawless = 0;
  Object.values(profile.days).forEach((d) => {
    const c = d.cards || 0;
    answers += c; right += d.right || 0;
    if (c > 0) activeDays++;
    if (c > maxDay) maxDay = c;
    if (c >= 30 && !(d.wrong > 0)) flawless = 1;
  });
  const a = profile.achv, st = profile.stats;
  return {
    words: words.length, hardWords: words.filter((w) => difficulty(w.word) >= 4).length,
    answers, right, activeDays, maxDay, flawless,
    flash: st.flash.total, quiz: st.quiz.total + st.listen.total, games: st.flash.games + st.quiz.games + st.listen.games,
    maxCombo: a.maxCombo, streak: longestStreak(), quests: a.quests, questDays: a.questDays,
    redeem: a.redeem, hard5: a.hard5, lvl: lvlOf(profile.xp), bestRp: rpOf(Math.max(a.bestRp, profile.rpu)),
    bought: a.bought, me: (profile.name ? 1 : 0) + (profile.avatar ? 1 : 0),
    freezeUsed: a.freezeUsed, night: a.night, perfect: a.perfect, coinsEarned: a.coinsEarned,
    listen: st.listen.total, listenGames: st.listen.games, listenCombo: a.listenCombo,
    modes: ["flash", "quiz", "listen"].filter((m) => st[m].total > 0).length,
    pinned: a.pinned, owned: profile.owned.length, unlocked: Object.keys(profile.badges).length,
  };
}

let gameBadges = null;

function rewardOf(b) {
  const r = BADGE_REWARD[b.tier] || { coins: 0, xp: 0 };
  return { coins: r.coins, xp: r.xp, freeze: b.freeze || 0, shield: b.shield || 0 };
}
function rewardText(b) {
  const r = rewardOf(b), t = [];
  if (r.coins) t.push("+" + r.coins + " 🪙");
  if (r.xp) t.push("+" + r.xp + " XP");
  if (r.freeze) t.push("🧊×" + r.freeze);
  if (r.shield) t.push("🛡️×" + r.shield);
  const ti = SHOP_ITEMS.find((x) => x.bd === b.id);
  if (ti) t.push("🏷️ Title");
  return t.join(" · ");
}

function checkBadges() {
  const fresh = [];
  for (let round = 0; round < 6; round++) {
    const c = badgeCtx(), got = [];
    BADGES.forEach((b) => {
      if (profile.badges[b.id] || b.cur(c) < b.need) return;
      profile.badges[b.id] = Date.now();
      const r = rewardOf(b);
      addActivity({ xp: r.xp, coins: r.coins });
      if (r.freeze) profile.inv.freeze += r.freeze;
      if (r.shield) profile.inv.shield += r.shield;
      SHOP_ITEMS.filter((x) => x.bd === b.id && !owns(x.id)).forEach((x) => profile.owned.push(x.id));
      got.push(b);
    });
    if (!got.length) break;
    fresh.push(...got);
  }
  if (!fresh.length) return;
  saveProfile();
  if (gameBadges) gameBadges.push(...fresh);
  if (fresh.length > 3) toast("🏅 ปลดล็อก Badge/Trophy ใหม่ " + fresh.length + " อัน — ดูรางวัลที่หน้าโปรไฟล์");
  else fresh.forEach((b) => toast((b.kind === "trophy" ? "🏆 ได้รับ Trophy: " : "🏅 ปลดล็อก Badge: ") + b.icon + " " + b.name + " · " + rewardText(b)));
  applyEquip();
  renderStreakBanner();
  if (!$("profileView").hidden) { renderBadges(); renderShowcase(); renderProfile(); }
  if (!$("shopView").hidden) renderShop();
}

function togglePin(id) {
  const i = profile.showcase.indexOf(id);
  if (i >= 0) profile.showcase.splice(i, 1);
  else if (profile.showcase.length >= SHOWCASE_MAX) { toast("โชว์ได้สูงสุด " + SHOWCASE_MAX + " อัน — ถอดอันเก่าออกก่อน"); return; }
  else { profile.showcase.push(id); profile.achv.pinned = 1; }
  saveProfile(); renderShowcase(); renderBadges(); checkBadges();
}

function renderShowcase() {
  const box = $("showcase");
  box.textContent = "";
  const items = profile.showcase.map((id) => BADGES.find((b) => b.id === id)).filter((b) => b && profile.badges[b.id]);
  box.hidden = false;
  items.forEach((b) => {
    const el = mk("span", "sc-item bd-" + b.tier + " kind-" + b.kind, b.icon);
    el.title = (b.kind === "trophy" ? "🏆 " : "🏅 ") + b.name + " — " + b.desc;
    box.append(el);
  });
  for (let i = items.length; i < SHOWCASE_MAX; i++) {
    const e = mk("button", "sc-empty", "＋"); e.type = "button"; e.title = "ปัก Badge/Trophy ที่ปลดล็อกแล้วไว้โชว์ตรงนี้";
    e.onclick = () => { const g = $("badgeGrid"); if (g) g.scrollIntoView({ behavior: "smooth", block: "start" }); };
    box.append(e);
  }
}

function renderBadges() {
  $("scMax").textContent = SHOWCASE_MAX;
  document.querySelectorAll("#badgeFilter .chip").forEach((c) => c.classList.toggle("active", c.dataset.f === badgeFilter));
  const c = badgeCtx(), got = (b) => !!profile.badges[b.id], ratio = (b) => Math.min(1, b.cur(c) / b.need);
  const nB = BADGES.filter((b) => b.kind === "badge"), nT = BADGES.filter((b) => b.kind === "trophy");
  $("badgeCount").textContent = BADGES.filter(got).length + "/" + BADGES.length +
    " · 🏅 " + nB.filter(got).length + "/" + nB.length + " · 🏆 " + nT.filter(got).length + "/" + nT.length;

  const list = BADGES
    .filter((b) => badgeFilter === "all" || (badgeFilter === "done" ? got(b) : b.kind === badgeFilter))
    .sort((a, b) => (got(b) - got(a)) || (got(a) ? profile.badges[b.id] - profile.badges[a.id] : ratio(b) - ratio(a)));
  const grid = $("badgeGrid");
  grid.textContent = "";
  if (!list.length) grid.append(mk("p", "muted", "ยังไม่มีรายการในหมวดนี้ — เล่นเกมต่อเพื่อปลดล็อกนะ"));
  list.forEach((b) => {
    const own = got(b), cur = Math.min(Math.floor(b.cur(c)), b.need);
    const card = mk("div", "bd-card bd-" + b.tier + " kind-" + b.kind + (own ? " got" : ""));
    card.append(
      mk("span", "bd-kind", b.kind),
      mk("div", "bd-ic", b.icon),
      mk("div", "bd-name", b.name),
      mk("div", "bd-desc", b.desc)
    );
    if (own) {
      card.append(mk("div", "bd-date", "✓ ได้เมื่อ " + new Date(profile.badges[b.id]).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" })));
      const pin = profile.showcase.includes(b.id);
      const pb = mk("button", "ghost bd-pin" + (pin ? " on" : ""), pin ? "📌 โชว์อยู่" : "📌 โชว์");
      pb.onclick = () => togglePin(b.id);
      card.append(pb);
    } else {
      const bar = mk("div", "bd-bar"), fill = mk("i");
      fill.style.width = ratio(b) * 100 + "%";
      bar.append(fill);
      card.append(bar, mk("div", "bd-prog", "🔒 " + cur.toLocaleString() + " / " + b.need.toLocaleString() + " " + b.unit), mk("div", "bd-reward", "🎁 " + rewardText(b)));
    }
    grid.append(card);
  });
}
document.querySelectorAll("#badgeFilter .chip").forEach((ch) => {
  ch.onclick = () => { badgeFilter = ch.dataset.f; renderBadges(); };
});

const msToMidnight = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; };
const fmtHMS = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60);
};
let bannerDay = dkey(new Date());

function renderStreakBanner() {
  const b = $("streakBanner"), k = dkey(new Date());
  const streak = currentStreak(), active = dayActive(k), frozen = !!profile.frozen[k];
  const left = profile.inv.freeze || 0, fb = $("sbFreeze"), tm = $("sbTime");
  b.hidden = false;
  b.classList.remove("urgent", "critical", "frozen", "safe");
  tm.hidden = false; fb.hidden = true;

  if (active) {
    b.dataset.state = "safe"; b.classList.add("safe");
    $("sbIcon").textContent = "🔥";
    $("sbTitle").textContent = "สตรีค " + streak + " วัน";
    $("sbSub").textContent = "วันนี้เล่นแล้ว สตรีคปลอดภัย";
    tm.textContent = "ปลอดภัย ✓";
  } else if (frozen && streak) {
    b.dataset.state = "frozen"; b.classList.add("frozen");
    $("sbIcon").textContent = "🧊";
    $("sbTitle").textContent = "สตรีค " + streak + " วัน · ใช้ Freeze แล้ว";
    $("sbSub").textContent = "วันนี้ไม่ต้องรีบเล่น พรุ่งนี้อย่าลืมกลับมาต่อสตรีค";
    tm.textContent = "ปลอดภัย ✓";
  } else if (streak) {
    b.dataset.state = "risk";
    $("sbIcon").textContent = "🔥";
    $("sbTitle").textContent = "สตรีค " + streak + " วัน จะดับในอีก";
    $("sbSub").textContent = "ตอบอย่างน้อย 1 ข้อก่อนเที่ยงคืน หรือกันไว้ด้วย Freeze";
    fb.hidden = false;
    if (left > 0) { fb.textContent = "🧊 ใช้ Freeze (มี " + left + ")"; fb.className = "primary small"; fb.onclick = useFreezeToday; }
    else { fb.textContent = "🛒 ซื้อ Freeze"; fb.className = "ghost small"; fb.onclick = () => { shopCat = "use"; setTab("shop"); }; }
    tickBanner();
  } else {
    b.dataset.state = "none";
    $("sbIcon").textContent = "🔥";
    $("sbTitle").textContent = "ยังไม่มีสตรีค";
    $("sbSub").textContent = "ตอบ 1 ข้อวันนี้เพื่อเริ่มนับสตรีค";
    tm.hidden = true;
  }
}

function tickBanner() {
  const k = dkey(new Date());
  if (k !== bannerDay) { bannerDay = k; load(); return; }
  const b = $("streakBanner");
  if (b.hidden || b.dataset.state !== "risk") return;
  const ms = msToMidnight();
  $("sbTime").textContent = fmtHMS(ms);
  b.classList.toggle("urgent", ms < 3 * 3600e3);
  b.classList.toggle("critical", ms < 3600e3);
}
setInterval(tickBanner, 1000);

function useFreezeToday() {
  const k = dkey(new Date());
  if (!(profile.inv.freeze > 0) || profile.frozen[k] || dayActive(k)) return;
  if (!confirm("ใช้ Streak Freeze 1 อัน เพื่อกันสตรีควันนี้?\n(จะเหลือ " + (profile.inv.freeze - 1) + " อัน)")) return;
  profile.frozen[k] = true;
  profile.inv.freeze--;
  profile.achv.freezeUsed++;
  saveProfile();
  toast("🧊 ใช้ Streak Freeze แล้ว — สตรีควันนี้ปลอดภัย (เหลือ " + profile.inv.freeze + ")");
  checkBadges();
  renderProfile();
  if (!$("shopView").hidden) renderShop();
}

const BACKUP_KEYS = ["words", "profile", "loot", "studySettings", "notif"];
function renderBackupInfo() {
  const el = $("backupInfo");
  if (!words.length && !backupMeta.at) { el.textContent = ""; return; }
  const days = backupMeta.at ? Math.floor((Date.now() - backupMeta.at) / DAY_MS) : null;
  el.className = "muted backup-info" + ((days === null && words.length >= 10) || (days !== null && days >= 7) ? " warn" : "");
  el.textContent = days === null ? "⚠️ ยังไม่เคยสำรองข้อมูล — ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์นี้ที่เดียว ถ้าถอนส่วนเสริมหรือล้างข้อมูลจะหาย"
    : "💾 สำรองล่าสุด " + new Date(backupMeta.at).toLocaleDateString("th-TH") + (days > 0 ? " (" + days + " วันที่แล้ว" + (days >= 7 ? " — ควรสำรองใหม่" : "") + ")" : " (วันนี้)");
}
async function exportData() {
  const data = await chrome.storage.local.get(BACKUP_KEYS);
  const payload = { app: "pocab", format: 1, exportedAt: new Date().toISOString(), data };
  const a = mk("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: "application/json" }));
  a.download = "pocab-backup-" + dkey(new Date()) + ".json";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  backupMeta = { at: Date.now(), words: words.length };
  chrome.storage.local.set({ backupMeta });
  renderBackupInfo();
  toast("⬇ สำรองข้อมูลแล้ว (" + words.length + " คำ) — เก็บไฟล์ไว้ที่ปลอดภัยนะ");
}
const cleanWords = (arr) => (Array.isArray(arr) ? arr : [])
  .filter((w) => w && typeof w.word === "string" && w.word.trim())
  .map((w) => ({ ...w, id: w.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), translation: typeof w.translation === "string" ? w.translation : "" }));

function importDialog(p) {
  const d = p.data, inc = cleanWords(d.words);
  const m = mk("div", "loot-modal"), dlg = mk("div", "loot-dialog");
  m.append(dlg);
  dlg.append(mk("h2", "rv-title", "⬆ นำเข้าข้อมูล"));
  dlg.append(mk("p", "muted", "ไฟล์นี้ส่งออกเมื่อ " + (p.exportedAt ? new Date(p.exportedAt).toLocaleString("th-TH") : "ไม่ทราบ") +
    " · มี " + inc.length + " คำ" + (d.profile ? " · 🪙 " + (Number(d.profile.coins) || 0) + " · ⚡ " + (Number(d.profile.xp) || 0) + " XP" : "")));
  const close = () => m.remove();
  const row = (label, hint, cls, fn) => {
    const b = mk("button", cls, label);
    b.onclick = async () => { b.disabled = true; try { await fn(); } catch (e) { toast("นำเข้าไม่สำเร็จ: " + (e && e.message || e)); } close(); };
    dlg.append(b, mk("p", "muted", hint));
  };
  row("➕ รวมคำศัพท์", "เพิ่มเฉพาะคำที่ยังไม่มี (คำที่มีทั้งสองฝั่งเก็บอันที่ทวนมากกว่า) · เหรียญ/ไอเทม/โปรไฟล์ปัจจุบันไม่เปลี่ยน", "primary", async () => {
    const { words: cw = [], loot: cl } = await chrome.storage.local.get(["words", "loot"]);
    const map = new Map(cw.map((w) => [w.word.toLowerCase(), w]));
    let added = 0;
    inc.forEach((w) => {
      const k = w.word.toLowerCase(), e = map.get(k);
      if (!e) { map.set(k, w); added++; } else if ((w.seen || 0) > (e.seen || 0)) map.set(k, { ...w, id: e.id });
    });
    const L = normLoot(cl), R = normLoot(d.loot).rolled;
    L.rolled = [...new Set([...L.rolled, ...R])].slice(-3000);
    await chrome.storage.local.set({ words: [...map.values()], loot: L });
    toast("➕ รวมแล้ว เพิ่มคำใหม่ " + added + " คำ");
  });
  row("♻️ แทนที่ทุกอย่าง", "เขียนทับข้อมูลปัจจุบันทั้งหมด (คำศัพท์ โปรไฟล์ เหรียญ ไอเทม กล่อง) ด้วยข้อมูลในไฟล์ — ย้อนกลับไม่ได้", "ghost", async () => {
    if (!confirm("แทนที่ข้อมูลทั้งหมดด้วยข้อมูลในไฟล์? ข้อมูลปัจจุบันจะหายถ้าไม่ได้สำรองไว้")) return;
    importing = true;
    const keep = {};
    BACKUP_KEYS.forEach((k) => { if (d[k] !== undefined) keep[k] = k === "words" ? inc : d[k]; });
    await chrome.storage.local.remove(BACKUP_KEYS);
    await chrome.storage.local.set({ ...keep, backupMeta });
    location.reload();
  });
  const cancel = mk("button", "ghost", "ยกเลิก");
  cancel.onclick = close;
  dlg.append(cancel);
  m.onclick = (e) => { if (e.target === m) close(); };
  document.body.append(m);
}
$("exportBtn").onclick = exportData;
$("importBtn").onclick = () => $("importFile").click();
$("importFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const p = JSON.parse(await f.text());
    if (!p || p.app !== "pocab" || !p.data || typeof p.data !== "object") throw new Error("ไม่ใช่ไฟล์สำรองของ Pocab");
    importDialog(p);
  } catch (err) { toast("อ่านไฟล์ไม่ได้: " + (err && err.message || err)); }
};

const saveNotif = () => chrome.storage.local.set({ notif: notifCfg });
$("notifOn").onchange = (e) => { notifCfg.on = e.target.checked; saveNotif(); toast(notifCfg.on ? "🔔 เปิดแจ้งเตือนทุกวัน " + notifCfg.time : "🔕 ปิดแจ้งเตือนแล้ว"); };
$("notifTime").onchange = (e) => { if (e.target.value) { notifCfg.time = e.target.value; saveNotif(); } };
$("notifTest").onclick = () => chrome.runtime.sendMessage({ type: "testNotify" }, (r) => {
  toast(r && r.ok ? "🔔 ส่งแจ้งเตือนทดสอบแล้ว — ถ้าไม่เห็น เช็กการตั้งค่าแจ้งเตือนของระบบ/เบราว์เซอร์" : "ส่งแจ้งเตือนไม่สำเร็จ: " + ((r && r.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || ""));
});

setInterval(() => { updateDueBadge(); if (!$("studyView").hidden && !$("setupScreen").hidden) updatePoolInfo(); }, 60000);

load();

const boxOf = (t) => BOXES[t - 1];
const keyTotal = () => Object.values(loot.keys).reduce((a, b) => a + b, 0);
const todayKeys = () => (loot.day === dkey(new Date()) ? loot.n : 0);
function updateLootTab() {
  const n = keyTotal();
  $("tabLoot").textContent = "🎁 กล่อง" + (n ? " · 🔑" + n : "");
}

function buyBox(t) {
  const B = boxOf(t);
  if (profile.coins < B.price) { toast("เหรียญไม่พอ"); return; }
  if (B.price >= 500 && !confirm("ซื้อกล่อง " + B.name + " ราคา " + B.price + " เหรียญ?")) return;
  profile.coins -= B.price;
  profile.boxes[t] = (profile.boxes[t] || 0) + 1;
  saveProfile();
  renderLoot();
  toast("🛒 ซื้อกล่อง " + B.name + " แล้ว — ใช้กุญแจ ★" + t + " เปิดได้เลย");
}

function pickWeighted(pairs) {
  let r = Math.random() * pairs.reduce((a, p) => a + p[1], 0);
  for (const [v, w] of pairs) { r -= w; if (r < 0) return v; }
  return pairs[0][0];
}

function pickWords(B, cur) {
  const have = new Set(cur.map((w) => w.word.toLowerCase()));
  const byTier = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  LOOT_WORDS.forEach((e) => { if (!have.has(e.word.toLowerCase())) byTier[e.tier].push(e); });
  const out = [];
  for (let i = 0; i < B.words; i++) {
    const t = pickWeighted(B.wordTiers);
    const tt = [t, t - 1, t + 1, t - 2, t + 2].find((x) => x >= 1 && x <= 5 && byTier[x].length);
    if (!tt) break;
    out.push(byTier[tt].splice(Math.floor(Math.random() * byTier[tt].length), 1)[0]);
  }
  return out;
}

function rollItem(B, L) {
  const pool = SHOP_ITEMS.filter((it) => it.limited && it.box === B.tier && !owns(it.id));
  if (!pool.length) return null;
  L.pity[B.tier] = (L.pity[B.tier] || 0) + 1;
  if (L.pity[B.tier] >= B.pity || Math.random() < B.itemChance) {
    L.pity[B.tier] = 0;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return null;
}

async function openBox(t) {
  if (lootBusy) return;
  const B = boxOf(t);
  if (!(profile.boxes[t] > 0)) { toast("ยังไม่มีกล่อง " + B.name + " — ซื้อก่อนนะ"); return; }
  lootBusy = true;
  try {
    const d = await chrome.storage.local.get(["loot", "words"]);
    const L = normLoot(d.loot), cur = Array.isArray(d.words) ? d.words : [];
    if (!(L.keys[t] > 0)) { toast("ไม่มีกุญแจ ★" + t + " — เก็บคำใหม่จากหน้าเว็บเพื่อลุ้นกุญแจ"); return; }
    L.keys[t]--; L.opened++;
    const got = pickWords(B, cur);
    const item = rollItem(B, L);
    const missing = B.words - got.length;
    const coins = missing > 0 ? missing * Math.round(B.price * 0.1) : 0;
    const now = Date.now();
    const fresh = got.map((e, i) => ({
      id: now.toString(36) + Math.random().toString(36).slice(2, 6) + i,
      word: e.word, translation: e.translation, meanings: e.meanings,
      example: "", url: "", added: now + i, known: false, fromBox: true,
    }));
    got.forEach((e) => { const k = e.word.toLowerCase(); if (!L.rolled.includes(k)) L.rolled.push(k); });
    profile.boxes[t]--;
    if (item) profile.owned.push(item.id);
    if (coins) { profile.coins += coins; profile.achv.coinsEarned += coins; }
    words = [...fresh, ...cur];
    loot = L;
    await chrome.storage.local.set({ loot: L, profile, words });
    checkAchievements(); checkBadges(); applyEquip();
    updateLootTab(); renderLoot();
    if (!$("shopView").hidden) renderShop();
    showReveal(B, fresh, item, coins);
  } finally { lootBusy = false; }
}

function showReveal(B, fresh, item, coins) {
  const m = mk("div", "loot-modal"), d = mk("div", "loot-dialog");
  m.style.setProperty("--c", B.color);
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, true);
  m.onclick = (e) => { if (e.target === m) close(); };
  d.append(mk("div", "muted", "กำลังเปิดกล่อง " + B.name + "…"), mk("div", "bx-open", B.icon));
  m.append(d);
  document.body.append(m);
  setTimeout(() => {
    if (!m.isConnected) return;
    d.textContent = "";
    d.append(mk("h3", "rv-title", B.icon + " " + B.name + " Box"));
    if (item) {
      const box = mk("div", "rv-limited");
      box.append(mk("span", "lt-tag", "✨ LIMITED ✨"), previewEl(item), mk("b", "", item.name));
      if (item.desc) box.append(mk("div", "muted", item.desc));
      d.append(box);
    }
    fresh.forEach((w, i) => {
      const row = mk("div", "rv-item"), left = mk("div"), head = mk("div", "rv-w");
      head.append(w.word, starsEl(w.word));
      posList(w).forEach((p) => head.append(mk("span", "pos-chip", POS_TH[p] || p)));
      left.append(head, mk("div", "rv-t", shortMeanings(w).join(", ")));
      row.style.animationDelay = 0.25 + i * 0.15 + "s";
      row.append(left, btn("🔊", "ฟังเสียง", () => speak(w.word)));
      d.append(row);
    });
    if (fresh.length) d.append(mk("div", "muted", "📥 เพิ่มเข้าคลังศัพท์แล้ว " + fresh.length + " คำ"));
    if (coins) d.append(mk("div", "muted", "🪙 +" + coins + " (คำศัพท์ในกล่องหมดแล้ว ชดเชยเป็นเหรียญ)"));
    if (!item) d.append(mk("div", "muted", "ไม่ได้ไอเทม Limited รอบนี้ — ครั้งหน้าลุ้นใหม่!"));
    const acts = mk("div", "rv-actions");
    if (item) {
      const eq = mk("button", "primary", "ใส่เลย");
      eq.onclick = () => { profile.equipped[item.slot] = item.id; saveProfile(); applyEquip(); toast("ใส่ " + item.name + " แล้ว"); close(); };
      acts.append(eq);
    }
    const ok = mk("button", item ? "ghost" : "primary", "ปิด");
    ok.onclick = close;
    acts.append(ok);
    d.append(acts);
    if (item && !reduceMotion()) burst(item.emojis || ["✨", "⭐", "💫"], item.n ? Math.round(item.n * 0.6) : 40, item.anim);
  }, reduceMotion() ? 50 : 1150);
}

function renderLoot() {
  $("lootCoins").textContent = profile.coins;
  const rates = KEY_RATE.slice(1).map((r, i) => "★" + (i + 1) + " " + Math.round(r * 100) + "%").join(" · ");
  $("lootInfo").textContent = "กุญแจไม่มีขาย — ได้จากการเก็บคำใหม่จากหน้าเว็บ (โอกาสต่อคำ: " + rates + ") · สูงสุด " + KEY_DAILY_CAP +
    " ดอก/วัน (วันนี้ " + todayKeys() + "/" + KEY_DAILY_CAP + ")";
  const kr = $("lootKeys");
  kr.textContent = "";
  BOXES.forEach((B) => kr.append(mk("span", "key-chip" + (loot.keys[B.tier] > 0 ? " has" : ""), "🔑 ★" + B.tier + " ×" + loot.keys[B.tier])));

  const grid = $("boxGrid");
  grid.textContent = "";
  BOXES.forEach((B) => {
    const nBox = profile.boxes[B.tier] || 0, nKey = loot.keys[B.tier] || 0;
    const ready = nBox > 0 && nKey > 0;
    const card = mk("div", "box-card" + (ready ? " ready" : ""));
    card.style.setProperty("--c", B.color);
    const tiers = B.wordTiers.map((p) => p[0]);
    const lim = SHOP_ITEMS.filter((it) => it.limited && it.box === B.tier);
    const limOwned = lim.filter((it) => owns(it.id)).length;
    card.append(
      mk("div", "bx-icon", B.icon), mk("div", "bx-name", B.name),
      mk("div", "bx-need", "ใช้กุญแจ ★" + B.tier),
      mk("div", "bx-info", "คำศัพท์ " + B.words + " คำ (★" + Math.min(...tiers) + (Math.max(...tiers) > Math.min(...tiers) ? "–" + Math.max(...tiers) : "") + ")\n" +
        "ไอเทม Limited " + Math.round(B.itemChance * 100) + "% · การันตีทุก " + B.pity + " กล่อง\nสะสมแล้ว " + limOwned + "/" + lim.length),
      mk("div", "bx-own", "📦 มีกล่อง ×" + nBox + " · 🔑 ×" + nKey)
    );
    card.querySelector(".bx-info").style.whiteSpace = "pre-line";
    const btns = mk("div", "bx-btns");
    const buyB = mk("button", profile.coins >= B.price ? "ghost" : "ghost", "ซื้อ 🪙 " + B.price);
    buyB.disabled = profile.coins < B.price;
    if (buyB.disabled) buyB.title = "ขาดอีก " + (B.price - profile.coins) + " เหรียญ";
    buyB.onclick = () => buyBox(B.tier);
    const openB = mk("button", ready ? "primary" : "ghost", "เปิดกล่อง");
    openB.disabled = !ready;
    if (!ready) openB.title = nBox <= 0 ? "ยังไม่มีกล่อง — ซื้อก่อน" : "ยังไม่มีกุญแจ ★" + B.tier;
    openB.onclick = () => openBox(B.tier);
    btns.append(buyB, openB);
    card.append(btns);
    grid.append(card);
  });

  const all = SHOP_ITEMS.filter((it) => it.limited).sort((a, b) => a.box - b.box);
  $("ltCount").textContent = all.filter((it) => owns(it.id)).length + "/" + all.length;
  const lg = $("ltGrid");
  lg.textContent = "";
  all.forEach((it) => {
    const own = owns(it.id), B = boxOf(it.box);
    const c = mk("div", "lt-cell lt-" + it.box + (own ? "" : " locked"));
    c.append(own ? previewEl(it) : mk("span", "shop-emoji", "❓"), mk("b", "", own ? it.name : "???"), mk("span", "lt-tag", B.name));
    lg.append(c);
  });
}

let questKind = "day";

function weekStartOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
function periodInfo(kind) {
  const now = new Date();
  if (kind === "week") {
    const s = weekStartOf(now), e = new Date(s), next = new Date(s);
    e.setDate(e.getDate() + 6); next.setDate(next.getDate() + 7);
    return { key: dkey(s), s: dkey(s), e: dkey(e), startMs: s.getTime(), next };
  }
  const s = new Date(now.getFullYear(), now.getMonth(), 1), e = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { key: s.getFullYear() + "-" + pad(s.getMonth() + 1), s: dkey(s), e: dkey(e), startMs: s.getTime(), next: new Date(now.getFullYear(), now.getMonth() + 1, 1) };
}
const pqDefs = (kind) => (kind === "week" ? PQ_WEEK : PQ_MONTH);

function ensurePeriod(kind) {
  profile.pq = profile.pq || {};
  const info = periodInfo(kind), cur = profile.pq[kind];
  if (cur && cur.key === info.key) return cur;
  let ids;
  if (kind === "month") ids = PQ_MONTH.map((q) => q.id);
  else {
    const rnd = rngFor("pocab-week:" + info.key);
    const pool = PQ_WEEK.filter((q) => !q.need || q.need());
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    ids = pool.slice(0, PQ_WEEK_COUNT).map((q) => q.id);
  }
  profile.pq[kind] = { key: info.key, ids, c: {}, claimed: {}, bonus: false };
  saveProfile();
  return profile.pq[kind];
}

function pqValue(m, p, info) {
  const days = Object.keys(profile.days).filter((k) => k >= info.s && k <= info.e).sort();
  const sum = (f) => days.reduce((a, k) => a + (f(profile.days[k]) || 0), 0);
  switch (m) {
    case "answers": return sum((d) => d.cards);
    case "correct": return sum((d) => d.right);
    case "xp": return sum((d) => d.xp);
    case "days": return days.filter((k) => profile.days[k].cards > 0).length;
    case "run": {
      let best = 0, run = 0, prev = null;
      days.filter((k) => profile.days[k].cards > 0).forEach((k) => {
        const t = new Date(k + "T00:00:00");
        run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
        best = Math.max(best, run); prev = t;
      });
      return best;
    }
    case "newwords": return words.filter((w) => w.added >= info.startMs && !w.fromBox).length;
    default: return p.c[m] || 0;
  }
}

function pqReward(kind, tier) {
  const R = PQ_REWARD[kind], k = R.mult[tier] || 1;
  return { xp: Math.round(R.xp * k), rp: Math.round(R.rp * k), coins: Math.round(R.coins * k) };
}
const pqRewardText = (r) => "+" + r.xp + " XP · +" + fmtRp(r.rp) + " RP · +" + r.coins + " 🪙";

function grantQuestReward(r) {
  const before = rankIdx(rpOf(profile.rpu));
  profile.rpu += r.rp;
  profile.achv.bestRp = Math.max(profile.achv.bestRp, profile.rpu);
  addActivity({ xp: r.xp, coins: r.coins, rp: r.rp });
  const after = rankIdx(rpOf(profile.rpu));
  if (after > before) toast("🆙 เลื่อนขั้นเป็น " + RANKS[after].icon + " " + RANKS[after].name);
}

function checkPeriod(kind) {
  const info = periodInfo(kind), defs = pqDefs(kind), label = kind === "week" ? "สัปดาห์" : "เดือน";
  let any = false;
  for (let pass = 0; pass < 3; pass++) {
    const p = ensurePeriod(kind);
    let changed = false;
    p.ids.forEach((id) => {
      const q = defs.find((x) => x.id === id);
      if (!q || p.claimed[id] || pqValue(q.m, p, info) < q.target) return;
      p.claimed[id] = Date.now();
      const r = pqReward(kind, q.tier);
      grantQuestReward(r);
      toast("🏁 เควสประจำ" + label + "สำเร็จ: " + PQ_METRICS[q.m].text(q.target) + " · " + pqRewardText(r));
      changed = true;
    });
    if (!p.bonus && p.ids.length && p.ids.every((id) => p.claimed[id])) {
      p.bonus = true;
      const b = PQ_REWARD[kind].bonus;
      grantQuestReward(b);
      toast("🎊 ครบทุกเควสประจำ" + label + "! โบนัส " + pqRewardText(b));
      changed = true;
    }
    if (!changed) break;
    any = true;
  }
  if (any) {
    saveProfile();
    if (!$("questView").hidden) renderQuestView();
    if (!$("profileView").hidden) renderProfile();
  }
}

function periodBump(ev) {
  ["week", "month"].forEach((kind) => {
    const p = ensurePeriod(kind);
    Object.keys(ev || {}).forEach((k) => {
      const v = ev[k] || 0;
      if (k === "combo") p.c.combo = Math.max(p.c.combo || 0, v);
      else p.c[k] = (p.c[k] || 0) + v;
    });
    checkPeriod(kind);
  });
}

function resetText(kind) {
  const ms = periodInfo(kind).next - new Date();
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  return "รีเซ็ตใน " + (d > 0 ? d + " วัน " : "") + h + " ชม.";
}

function renderPeriod(kind) {
  const p = ensurePeriod(kind), info = periodInfo(kind), defs = pqDefs(kind);
  const box = $(kind + "List");
  box.textContent = "";
  const rows = p.ids.map((id) => defs.find((x) => x.id === id)).filter(Boolean).map((q) => {
    const val = Math.min(q.target, Math.floor(pqValue(q.m, p, info)));
    return { q, val, done: !!p.claimed[q.id] };
  });
  rows.sort((a, b) => a.done - b.done || b.val / b.q.target - a.val / a.q.target);
  const doneN = rows.filter((r) => r.done).length;
  $(kind + "Count").textContent = doneN + "/" + rows.length;
  $(kind + "Reset").textContent = resetText(kind);
  rows.forEach(({ q, val, done }) => {
    const M = PQ_METRICS[q.m];
    const row = mk("div", "quest" + (done ? " done" : ""));
    const bar = mk("div", "q-bar"), fill = mk("i");
    fill.style.width = Math.min(100, (val / q.target) * 100) + "%";
    bar.append(fill);
    row.append(
      mk("div", "q-ic", M.icon), mk("div", "q-text", M.text(q.target)),
      mk("div", "q-reward", (done ? "✓ " : "") + pqRewardText(pqReward(kind, q.tier))),
      bar, mk("div", "q-prog", val.toLocaleString() + "/" + q.target.toLocaleString())
    );
    box.append(row);
  });
  const b = PQ_REWARD[kind].bonus;
  $(kind + "Bonus").textContent = p.bonus
    ? "🎊 รับโบนัสครบทุกเควสแล้ว (" + pqRewardText(b) + ")"
    : "ทำครบทั้ง " + rows.length + " เควส รับโบนัสเพิ่ม " + pqRewardText(b);
}

function renderQuestView() {
  document.querySelectorAll("#questKinds .chip").forEach((c) => c.classList.toggle("active", c.dataset.k === questKind));
  $("qpDay").hidden = questKind !== "day";
  $("qpWeek").hidden = questKind !== "week";
  $("qpMonth").hidden = questKind !== "month";
  if (questKind === "day") renderQuests();
  else renderPeriod(questKind);
}
document.querySelectorAll("#questKinds .chip").forEach((c) => { c.onclick = () => { questKind = c.dataset.k; renderQuestView(); }; });
