chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL("library.html") });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {

  if (msg && msg.type === "translate") {
    translate(msg.text)
      .then(sendResponse)
      .catch((e) => sendResponse({ error: String(e && e.message ? e.message : e) }));
    return true;
  }

  if (msg && msg.type === "related") {
    related(msg.text)
      .then((items) => sendResponse({ items }))
      .catch((e) => sendResponse({ items: [], error: String(e && e.message ? e.message : e) }));
    return true;
  }

  if (msg && msg.type === "testNotify") {
    sendReminder(true)
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: String(e && e.message ? e.message : e) }));
    return true;
  }
});

function chunkText(t, max = 350) {
  const out = [];
  let rest = t;
  while (rest.length > max) {
    let cut = -1;
    const win = rest.slice(0, max);
    const m = [...win.matchAll(/[.!?;:](?=\s)|,(?=\s)/g)];
    if (m.length) cut = m[m.length - 1].index + 1;
    if (cut < max * 0.4) { const sp = win.lastIndexOf(" "); cut = sp > 0 ? sp : max; }
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}
async function gtx(q, withDict) {
  const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=th&dt=t" + (withDict ? "&dt=bd" : "") + "&q=" + encodeURIComponent(q);
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}
async function translate(text) {
  text = String(text || "").slice(0, 1500);
  if (text.length <= 350) {
    const data = await gtx(text, true);
    const translation = (data[0] || []).map((x) => x[0]).filter(Boolean).join("");
    const meanings = (data[1] || []).slice(0, 3).map((g) => ({ pos: g[0], terms: (g[1] || []).slice(0, 4) }));
    return { translation, meanings };
  }
  const parts = await Promise.all(chunkText(text).map(async (c) => {
    const d = await gtx(c, false);
    return (d[0] || []).map((x) => x[0]).filter(Boolean).join("");
  }));
  return { translation: parts.join(" "), meanings: [] };
}

const REL_MIN_FREQ = 0.3, REL_MAX = 6;
const relCache = new Map();
const STRIP = [
  ["ing", ""], ["ing", "e"], ["ed", ""], ["ed", "e"], ["ied", "y"], ["ies", "y"], ["es", ""], ["s", ""],
  ["er", ""], ["er", "e"], ["or", ""], ["ers", ""], ["ly", ""], ["ily", "y"], ["ness", ""], ["ment", ""],
  ["ful", ""], ["less", ""], ["able", ""], ["able", "e"], ["ible", ""], ["ation", "e"], ["ation", ""],
  ["tion", "te"], ["tion", "t"], ["sion", "de"], ["sion", "d"], ["ssion", "t"], ["ion", ""], ["ion", "e"],
  ["ive", "e"], ["ive", ""], ["ity", ""], ["al", ""], ["ous", ""],
];
function baseCands(w) {
  const s = new Set();
  for (const [suf, rep] of STRIP) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) {
      const b = w.slice(0, -suf.length) + rep;
      s.add(b);
      if (b.length > 3 && b[b.length - 1] === b[b.length - 2]) s.add(b.slice(0, -1));
    }
  }
  s.delete(w);
  return [...s].filter((x) => x.length >= 3);
}
function derive(r) {
  const s = new Set();
  const e = r.endsWith("e"), y = /[^aeiou]y$/.test(r);
  const stem = e ? r.slice(0, -1) : y ? r.slice(0, -1) + "i" : r;
  const dbl = /[^aeiou][aeiou][^aeiouwxy]$/.test(r) && r.length <= 6 ? r + r.slice(-1) : r;
  s.add(e ? r + "d" : y ? stem + "ed" : dbl + "ed");
  s.add(e ? stem + "ing" : dbl + "ing");
  s.add(e ? r + "r" : dbl + "er"); s.add(r + "or");
  s.add(e ? stem + "ion" : r + "ion"); s.add(stem + "ation");
  if (/de$/.test(r)) { s.add(r.slice(0, -2) + "sion"); s.add(r.slice(0, -2) + "sive"); }
  if (/mit$/.test(r)) { s.add(r.slice(0, -1) + "ssion"); }
  if (!y) { s.add(stem + "ive"); s.add(r + "ive"); }
  s.add(r + "ment"); s.add(y ? stem + "ness" : r + "ness");
  s.add(e ? stem + "able" : r + "able"); s.add(r + "ful"); s.add(r + "less");
  s.add(y ? stem + "ly" : /le$/.test(r) ? r.slice(0, -1) + "y" : r + "ly");
  s.add(e ? stem + "al" : r + "al"); s.add(r + "ity"); s.add(r + "ous");
  ["un", "re", "dis", "mis"].forEach((p) => s.add(p + r));
  return [...s];
}
const POS_MAP = { n: "noun", v: "verb", adj: "adjective", adv: "adverb" };
async function checkWord(c) {
  try {
    const res = await fetch("https://api.datamuse.com/words?sp=" + encodeURIComponent(c) + "&md=pf&max=1");
    if (!res.ok) return null;
    const a = await res.json();
    if (!a[0] || a[0].word !== c) return null;
    const tags = a[0].tags || [];
    const f = tags.map((t) => /^f:/.test(t) ? parseFloat(t.slice(2)) : NaN).find((x) => !isNaN(x)) || 0;
    const p = tags.find((t) => POS_MAP[t]);
    return { word: c, freq: f, pos: p ? POS_MAP[p] : "" };
  } catch (_) { return null; }
}
async function translateBatch(list) {
  if (!list.length) return {};
  const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=th&dt=t&q=" + encodeURIComponent(list.join("\n"));
  const res = await fetch(url);
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json(), out = {};
  (data[0] || []).forEach((seg) => {
    if (!seg || !seg[0] || !seg[1]) return;
    const k = String(seg[1]).trim().toLowerCase();
    if (k && !out[k]) out[k] = String(seg[0]).trim();
  });
  return out;
}
async function related(text) {
  const w = String(text || "").trim().toLowerCase();
  if (!/^[a-z]{4,20}$/.test(w)) return [];
  if (relCache.has(w)) return relCache.get(w);

  const bases = (await Promise.all(baseCands(w).map(checkWord))).filter((x) => x && x.freq >= REL_MIN_FREQ);
  bases.sort((a, b) => b.freq - a.freq);
  const root = bases.length ? bases[0].word : w;

  const cands = new Set(derive(root));
  if (root !== w) { cands.add(root); derive(w).forEach((c) => cands.add(c)); }
  cands.delete(w);
  const ok = (await Promise.all([...cands].map(checkWord))).filter((x) => x && x.freq >= REL_MIN_FREQ);
  ok.sort((a, b) => (b.word === root) - (a.word === root) || b.freq - a.freq);
  const top = ok.slice(0, REL_MAX + 3);
  const tr = await translateBatch(top.map((x) => x.word));
  const items = top
    .map((x) => ({ word: x.word, pos: x.pos, translation: tr[x.word] || "" }))
    .filter((x) => /[\u0E00-\u0E7F]/.test(x.translation))
    .slice(0, REL_MAX);
  relCache.set(w, items);
  if (relCache.size > 200) relCache.delete(relCache.keys().next().value);
  return items;
}

const ALARM_DAILY = "pocab-daily", ALARM_BADGE = "pocab-badge";
const pad2 = (n) => String(n).padStart(2, "0");
const dayKey = (d) => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
const isDueWord = (w, now) => (typeof w.due === "number" ? w.due : (w.added || 0)) <= now;

async function getCfg() {
  const { notif } = await chrome.storage.local.get("notif");
  return { on: false, time: "19:00", ...(notif || {}) };
}
function nextFire(time) {
  const [h, m] = String(time || "19:00").split(":").map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  if (d.getTime() <= Date.now() + 1000) d.setDate(d.getDate() + 1);
  return d.getTime();
}
async function schedule() {
  await chrome.alarms.clear(ALARM_DAILY);
  const cfg = await getCfg();
  if (cfg.on) chrome.alarms.create(ALARM_DAILY, { when: nextFire(cfg.time) });
  chrome.alarms.create(ALARM_BADGE, { delayInMinutes: 1, periodInMinutes: 30 });
}
async function updateBadge() {
  const { words } = await chrome.storage.local.get("words");
  const now = Date.now();
  const n = (Array.isArray(words) ? words : []).filter((w) => isDueWord(w, now)).length;
  chrome.action.setBadgeText({ text: n ? (n > 99 ? "99+" : String(n)) : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
}

let iconCache = "";
async function notifIcon() {
  if (iconCache) return iconCache;
  try {
    const c = new OffscreenCanvas(128, 128), g = c.getContext("2d");
    g.fillStyle = "#1a1a1d"; g.beginPath(); g.roundRect(0, 0, 128, 128, 28); g.fill();
    g.font = "76px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("📚", 64, 70);
    const buf = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    iconCache = "data:image/png;base64," + btoa(bin);
  } catch (_) {
    iconCache = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  }
  return iconCache;
}

async function sendReminder(force) {
  const { words, profile, notifMeta } = await chrome.storage.local.get(["words", "profile", "notifMeta"]);
  const list = Array.isArray(words) ? words : [];
  const today = dayKey(new Date());
  if (!force) {
    if (!list.length) return;
    if (notifMeta && notifMeta.lastSent === today) return;
    const d = profile && profile.days && profile.days[today];
    if (d && d.cards > 0) return;
  }
  const due = list.filter((w) => isDueWord(w, Date.now())).length;
  let title, message;
  if (force) { title = "🔔 ทดสอบแจ้งเตือน Pocab"; message = "ทำงานปกติ · ตอนนี้มี " + due + " คำถึงเวลาทวน"; }
  else if (due > 0) { title = "📚 ถึงเวลาทวนศัพท์แล้ว"; message = "มี " + due + " คำรอทวน — ทวนสั้น ๆ ตอนนี้ จำได้นานกว่าปล่อยให้ลืมก่อน"; }
  else { title = "🔥 วันนี้ยังไม่ได้เล่น"; message = "เล่นสั้น ๆ รักษาสตรีคไว้ก่อนหมดวัน"; }
  await chrome.notifications.create("pocab-review", { type: "basic", iconUrl: await notifIcon(), title, message, priority: 1 });
  if (!force) await chrome.storage.local.set({ notifMeta: { lastSent: today } });
}

chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  chrome.tabs.create({ url: chrome.runtime.getURL("library.html") });
});
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === ALARM_DAILY) sendReminder(false).catch(() => {}).then(schedule);
  else if (a.name === ALARM_BADGE) updateBadge();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.notif) schedule();
  if (changes.words) updateBadge();
});
chrome.runtime.onInstalled.addListener(() => { schedule(); updateBadge(); makeMenu(); });
chrome.runtime.onStartup.addListener(() => { schedule(); updateBadge(); });

const MENU_ID = "pocab-translate";
function makeMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_ID, title: "📚 แปลด้วย Pocab: “%s”", contexts: ["selection"] });
  });
}
let quickWinId = null;
async function openQuick(raw, u) {
  const q = String(raw || "").normalize("NFKC").replace(/[\u00AD\u200B]/g, "").replace(/\s+/g, " ").trim().slice(0, 1500);
  if (!q) return;
  const url = chrome.runtime.getURL("quick.html") + "?q=" + encodeURIComponent(q) + "&u=" + encodeURIComponent(u || "");
  try { if (quickWinId != null) await chrome.windows.remove(quickWinId); } catch (_) {  }
  try {
    const w = await chrome.windows.create({ url, type: "popup", width: 400, height: 580, focused: true });
    quickWinId = w && w.id != null ? w.id : null;
  } catch (_) { chrome.tabs.create({ url }); }
}
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  openQuick(info.selectionText, info.pageUrl || (tab && tab.url) || "");
});

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "translate-selection") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id == null) return;
  let text = "";
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: () => String(getSelection() || "") });
    text = (r.map((x) => x.result).filter(Boolean).sort((a, b) => b.length - a.length)[0]) || "";
  } catch (_) {  }
  openQuick(text, tab.url || "");
});
