const POS_TH = {
  noun: "คำนาม", verb: "กริยา", adjective: "คุณศัพท์", adverb: "กริยาวิเศษณ์", pronoun: "สรรพนาม", preposition: "บุพบท",
  conjunction: "สันธาน", interjection: "อุทาน", article: "คำนำหน้านาม", determiner: "คำกำหนด",
};
const $app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const text = (params.get("q") || "").trim();
const pageUrl = params.get("u") || "";

const el = (tag, cls, t) => { const n = document.createElement(tag); if (cls) n.className = cls; if (t != null) n.textContent = t; return n; };
const ask = (msg) => new Promise((ok) => chrome.runtime.sendMessage(msg, (r) => ok(chrome.runtime.lastError ? null : r)));
const getWords = async () => { const { words } = await chrome.storage.local.get("words"); return Array.isArray(words) ? words : []; };

function starsEl(word) {
  const n = difficulty(word), s = el("span", "stars");
  s.title = "ระดับความยาก " + n + "/5";
  s.append("★".repeat(n), el("i", "", "★".repeat(5 - n)));
  return s;
}

async function rollKey(t) {
  const k = t.toLowerCase(), stars = difficulty(t);
  const { loot } = await chrome.storage.local.get("loot");
  const L = normLoot(loot);
  if (L.rolled.includes(k)) return 0;
  L.rolled.push(k);
  if (L.rolled.length > 3000) L.rolled.splice(0, L.rolled.length - 3000);
  const d = new Date(), today = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  if (L.day !== today) { L.day = today; L.n = 0; }
  let got = 0;
  if (L.n < KEY_DAILY_CAP && Math.random() < KEY_RATE[stars]) { L.keys[stars]++; L.n++; L.total++; got = stars; }
  await chrome.storage.local.set({ loot: L });
  return got;
}

async function sentenceMode() {
  $app.textContent = "";
  const src = el("div", "muted", text.length > 400 ? text.slice(0, 400) + "…" : text);
  const out = el("div", "tr-long", "กำลังแปล…");
  out.style.cssText = "white-space:pre-wrap;line-height:1.6;font-size:15px;margin:10px 0;max-height:340px;overflow:auto;";
  const acts = el("div", "actions");
  const spk = el("button", "", "🔊");
  spk.onclick = () => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  const copy = el("button", "primary", "📋 คัดลอกคำแปล"); copy.disabled = true;
  const close = el("button", "", "ปิด"); close.onclick = () => window.close();
  acts.append(copy, spk, close);
  $app.append(src, out, acts);
  const res = await ask({ type: "translate", text });
  if (!res || res.error || !res.translation) { out.className = "err"; out.textContent = "แปลไม่สำเร็จ ลองใหม่อีกครั้ง"; return; }
  out.textContent = res.translation;
  copy.disabled = false;
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(res.translation); copy.textContent = "คัดลอกแล้ว ✓"; } catch (_) { copy.textContent = "คัดลอกไม่ได้"; }
    setTimeout(() => { copy.textContent = "📋 คัดลอกคำแปล"; }, 1500);
  };
}

async function main() {
  const wordLike = text && text.length <= 60 && /^[A-Za-z][A-Za-z0-9'’\-.,! ?]*$/.test(text);
  if (!wordLike) {
    const letters = text.match(/\p{L}/gu) || [], latin = text.match(/[A-Za-z]/g) || [];
    if (letters.length >= 3 && latin.length / letters.length >= 0.7) return sentenceMode();
    $app.textContent = "";
    $app.append(el("div", "word", text || "—"), el("div", "err", "เลือกเฉพาะข้อความภาษาอังกฤษ"));
    return;
  }
  const isWord = /^[A-Za-z]{4,20}$/.test(text);
  const relP = isWord ? ask({ type: "related", text: text.toLowerCase() }) : Promise.resolve(null);
  const res = await ask({ type: "translate", text });
  if (!res || res.error || !res.translation) {
    $app.textContent = "";
    $app.append(el("div", "word", text), el("div", "err", "แปลไม่สำเร็จ ลองใหม่อีกครั้ง"));
    return;
  }

  $app.textContent = "";
  const head = el("div", "row");
  const wd = el("span", "word", text); wd.append(starsEl(text));
  const spk = el("button", "", "🔊"); spk.title = "ฟังเสียง";
  spk.onclick = () => { const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  head.append(wd, el("span", "grow"), spk);

  const tr = el("input", "tr"); tr.type = "text"; tr.maxLength = 80; tr.value = res.translation; tr.setAttribute("aria-label", "คำแปล");
  const means = el("div");
  (res.meanings || []).forEach((m) => {
    const line = el("div", "line");
    line.append(el("span", "pos", POS_TH[m.pos] || m.pos));
    (m.terms || []).forEach((t) => {
      const c = el("button", "term", t); c.title = "ใช้เป็นคำแปลหลัก"; c.onclick = () => { tr.value = t; };
      line.append(c);
    });
    means.append(line);
  });

  const picked = new Map();
  const relBox = el("div");
  const saveBtn = el("button", "primary", "＋ เก็บเข้าคลังศัพท์");
  const note = el("div", "muted");
  let mainExists = false, saved = false;
  const refresh = () => {
    if (saved) return;
    const n = picked.size;
    if (mainExists) { saveBtn.disabled = !n; saveBtn.textContent = n ? "＋ เก็บรูปคำที่เลือก (" + n + ")" : "อยู่ในคลังแล้ว ✓"; }
    else { saveBtn.disabled = false; saveBtn.textContent = n ? "＋ เก็บเข้าคลังศัพท์ (+" + n + " รูปคำ)" : "＋ เก็บเข้าคลังศัพท์"; }
  };

  const inLib = (list, t) => list.some((w) => w.word.toLowerCase() === t.toLowerCase());
  const lib = await getWords();
  const ex = lib.find((w) => w.word.toLowerCase() === text.toLowerCase());
  if (ex) {
    mainExists = true;

    const now = Date.now();
    note.textContent = "อยู่ในคลังแล้ว ✓";
    if (!ex.lastMet || now - ex.lastMet > 10 * 60 * 1000) {
      ex.met = (ex.met || 0) + 1; ex.lastMet = now; ex.box = Math.max(0, (ex.box | 0) - 1); ex.due = now;
      await chrome.storage.local.set({ words: lib });
      note.textContent += " · เจอซ้ำ ×" + ex.met + " → เข้าคิวทวน";
    } else if (ex.met) note.textContent += " · เจอซ้ำ ×" + ex.met;
    tr.disabled = true;
  }

  if (isWord) {
    relP.then((r) => {
      const items = ((r && r.items) || []).filter((it) => it.word.toLowerCase() !== text.toLowerCase() && !inLib(lib, it.word));
      if (!items.length) return;
      relBox.append(el("div", "h", "รูปคำ / รากศัพท์ที่เกี่ยวข้อง · แตะเพื่อเลือกเก็บด้วย"));
      const chips = el("div", "chips");
      items.forEach((it) => {
        const c = el("button", "chip");
        c.append(el("b", "", it.word));
        if (it.pos) c.append(el("span", "pos", POS_TH[it.pos] || it.pos));
        c.append(el("span", "muted", it.translation));
        c.onclick = () => {
          if (saved) return;
          if (picked.has(it.word)) { picked.delete(it.word); c.classList.remove("on"); } else { picked.set(it.word, it); c.classList.add("on"); }
          refresh();
        };
        chips.append(c);
      });
      relBox.append(chips);
    });
  }

  saveBtn.onclick = async () => {
    if (saved) return;
    const t0 = tr.value.trim();
    if (!mainExists && !t0) { tr.focus(); return; }
    saveBtn.disabled = true;
    const words = await getWords(), now = Date.now(), newOnes = [];
    const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    let isNew = false, extra = 0;
    if (!inLib(words, text)) {
      words.unshift({ id: rid(), word: text, translation: t0, meanings: res.meanings || [], example: "", url: pageUrl, added: now, box: 0, due: now, seen: 0, met: 0, known: false });
      newOnes.push(text); isNew = true;
    }
    [...picked.values()].forEach((it, i) => {
      if (inLib(words, it.word)) return;
      words.unshift({ id: rid() + i, word: it.word, translation: it.translation, meanings: it.pos ? [{ pos: it.pos, terms: [it.translation] }] : [],
        example: "", url: pageUrl, added: now + i + 1, box: 0, due: now, seen: 0, met: 0, known: false });
      newOnes.push(it.word); extra++;
    });
    await chrome.storage.local.set({ words });
    if (newOnes.length) {
      try {
        const { coinQueue } = await chrome.storage.local.get("coinQueue");
        const q = Array.isArray(coinQueue) ? coinQueue : [];
        newOnes.forEach((w) => q.push({ word: w, ts: now }));
        await chrome.storage.local.set({ coinQueue: q.slice(-200) });
      } catch (_) {  }
    }
    let drop = 0;
    if (isNew) { try { drop = await rollKey(text); } catch (_) { drop = 0; } }
    saved = true;
    saveBtn.textContent = "เก็บแล้ว ✓" + (extra ? " · รูปคำ +" + extra : "") + (drop ? " · 🔑 ได้กุญแจ ★" + drop + "!" : "");
    relBox.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    tr.disabled = true;
  };
  tr.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); if (!saveBtn.disabled) saveBtn.click(); } };

  const acts = el("div", "actions"); acts.append(saveBtn);
  const close = el("button", "", "ปิด"); close.onclick = () => window.close(); acts.append(close);
  $app.append(head, tr, means, relBox, acts, note);
  refresh();
  if (!mainExists) { tr.focus(); tr.select(); }
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") window.close(); });
main();
