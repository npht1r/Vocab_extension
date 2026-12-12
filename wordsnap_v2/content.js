(() => {
  const POS_TH = {
    noun: "คำนาม", verb: "กริยา", adjective: "คุณศัพท์", adverb: "กริยาวิเศษณ์",
    pronoun: "สรรพนาม", preposition: "บุพบท", conjunction: "สันธาน",
    interjection: "อุทาน", article: "คำนำหน้านาม", determiner: "คำกำหนด",
  };

  const CSS = `
    :host { all: initial; }
    .card {
      font: 14px/1.45 system-ui, -apple-system, "Segoe UI", "Noto Sans Thai", sans-serif;
      width: 280px; box-sizing: border-box; padding: 12px 14px;
      background: #131315; color: #ededee; border: 1px solid #28282c; border-radius: 12px;
      box-shadow: 0 8px 28px rgba(0,0,0,.6);
    }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .word { font-weight: 700; font-size: 16px; word-break: break-word; }
    .tr { font-size: 18px; margin: 6px 0 4px; font-weight: 600; color: #fff; word-break: break-word; }
    .pos { font-size: 12px; color: #9a9aa0; margin: 2px 0; }
    .pos b { font-weight: 600; margin-right: 4px; }
    .muted { color: #85858c; font-size: 13px; }
    .err { color: #d33; font-size: 13px; }
    .actions { display: flex; gap: 8px; margin-top: 10px; }
    button {
      font: inherit; cursor: pointer; border-radius: 8px; padding: 6px 10px; border: 1px solid transparent;
    }
    .save { background: #f2f2f3; color: #08080a; flex: 1; font-weight: 600; }
    .save:hover { background: #fff; }
    .save[disabled] { background: #3a3a3f; color: #ededee; cursor: default; }
    .ghost { background: transparent; border-color: #34343a; color: #cfcfd4; }
    .ghost:hover { background: rgba(120,130,160,.15); }
    .rel { margin-top: 8px; }
    .rel-h { font-size: 11px; color: #85858c; }
    .rel-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    .rchip {
      font-size: 12px; padding: 2px 8px; border-radius: 999px; line-height: 1.5; max-width: 100%;
      background: transparent; border: 1px solid #34343a; color: #cfcfd4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .rchip:hover { background: rgba(120,130,160,.15); }
    .rchip.on { background: #f2f2f3; border-color: #f2f2f3; color: #08080a; font-weight: 600; }
    .rchip .th { opacity: .65; font-weight: 400; }
  `;

  let host = null;
  let seq = 0;

  function removeUI() {
    if (host) { host.remove(); host = null; }
    seq++;
  }

  document.addEventListener("mousedown", (e) => {
    if (host && !e.composedPath().includes(host)) removeUI();
  }, true);

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") removeUI(); }, true);

  document.addEventListener("mouseup", (e) => {
    if (host && e.composedPath().includes(host)) return;
    setTimeout(handleSelection, 10);
  });

  function handleSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const text = sel.toString().trim().replace(/\s+/g, " ");
    if (!text || text.length > 1500) return;
    const isWord = text.length <= 60 && /^[A-Za-z][A-Za-z0-9'’\-.,! ?]*$/.test(text);
    if (!isWord) {

      const letters = text.match(/\p{L}/gu) || [];
      const latin = text.match(/[A-Za-z]/g) || [];
      if (letters.length < 3 || latin.length / letters.length < 0.7) return;
    }

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;
    if (!isWord) { showSentenceCard(text, rect); return; }
    const context = getContext(sel, text);
    showCard(text, rect, context);
  }

  function showSentenceCard(text, rect) {
    removeUI();
    const mySeq = seq;
    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;left:0;top:0;";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS + `
      .card.long { width: 380px; max-width: calc(100vw - 16px); }
      .src { font-size: 12px; color: #9a9aa0; max-height: 64px; overflow: auto; margin-bottom: 6px; word-break: break-word; }
      .scroll { max-height: min(46vh, 340px); overflow: auto; padding-right: 2px; }
      .scroll .tr { font-size: 16px; font-weight: 500; line-height: 1.6; white-space: pre-wrap; margin-top: 2px; }
      .tools { display: flex; gap: 6px; margin-top: 8px; justify-content: flex-end; }
      .cnt { font-size: 11px; color: #85858c; align-self: center; margin-right: auto; }
    `;
    const card = document.createElement("div");
    card.className = "card long";
    shadow.append(style, card);

    const src = el("div", "src", text.length > 220 ? text.slice(0, 220) + "…" : text);
    const body = el("div", "muted", "กำลังแปล…");
    const scroll = el("div", "scroll");
    scroll.append(body);
    const tools = el("div", "tools");
    tools.append(el("span", "cnt", text.length + " ตัวอักษร"));
    const speak = el("button", "ghost", "🔊");
    speak.title = "ฟังเสียงต้นฉบับ";
    speak.onclick = () => {
      const u = new SpeechSynthesisUtterance(text); u.lang = "en-US";
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    };
    const copy = el("button", "ghost", "📋 คัดลอกคำแปล");
    copy.disabled = true;
    tools.append(speak, copy);
    card.append(src, scroll, tools);

    document.documentElement.appendChild(host);
    place(host, rect, 380);

    chrome.runtime.sendMessage({ type: "translate", text }, (res) => {
      if (mySeq !== seq || !host) return;
      if (chrome.runtime.lastError || !res || res.error || !res.translation) {
        body.className = "err"; body.textContent = "แปลไม่สำเร็จ ลองใหม่อีกครั้ง"; return;
      }
      body.className = ""; body.textContent = "";
      body.append(el("div", "tr", res.translation));
      copy.disabled = false;
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(res.translation); copy.textContent = "คัดลอกแล้ว ✓"; }
        catch (_) { copy.textContent = "คัดลอกไม่ได้"; }
        setTimeout(() => { copy.textContent = "📋 คัดลอกคำแปล"; }, 1500);
      };
      place(host, rect, 380);
    });
  }

  function getContext(sel, word) {
    try {
      const node = sel.anchorNode;
      let t = ((node && node.textContent) || "").replace(/\s+/g, " ").trim();
      const i = t.toLowerCase().indexOf(word.toLowerCase());
      if (i < 0) return "";
      let s = t.lastIndexOf(". ", i);
      s = s < 0 ? 0 : s + 2;
      let e = t.indexOf(". ", i + word.length);
      e = e < 0 ? t.length : e + 1;
      return t.slice(s, e).trim().slice(0, 300);
    } catch (_) { return ""; }
  }

  function showCard(text, rect, context) {
    removeUI();
    const mySeq = seq;

    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;left:0;top:0;";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    const card = document.createElement("div");
    card.className = "card";
    shadow.append(style, card);

    const head = el("div", "row");
    head.append(el("span", "word", text));
    const speakBtn = el("button", "ghost", "🔊");
    speakBtn.title = "ฟังเสียง";
    speakBtn.onclick = () => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    };
    head.append(speakBtn);
    const body = el("div", "muted", "กำลังแปล…");
    card.append(head, body);

    document.documentElement.appendChild(host);
    place(host, rect);

    chrome.runtime.sendMessage({ type: "translate", text }, (res) => {
      if (mySeq !== seq || !host) return;
      if (chrome.runtime.lastError || !res || res.error || !res.translation) {
        body.className = "err";
        body.textContent = "แปลไม่สำเร็จ ลองใหม่อีกครั้ง";
        return;
      }
      body.className = "";
      body.textContent = "";
      body.append(el("div", "tr", res.translation));
      (res.meanings || []).forEach((m) => {
        const line = el("div", "pos");
        line.append(el("b", "", POS_TH[m.pos] || m.pos), document.createTextNode((m.terms || []).join(", ")));
        body.append(line);
      });

      const actions = el("div", "actions");
      const saveBtn = el("button", "save", "＋ เก็บเข้าคลังศัพท์");
      actions.append(saveBtn);
      body.append(actions);
      place(host, rect);

      let mainExists = false, mainNote = "", relItems = [], picked = new Set(), saved = false;

      function refreshSave() {
        if (saved) return;
        const n = picked.size;
        if (mainExists) {
          if (n) { saveBtn.disabled = false; saveBtn.textContent = "＋ เก็บรูปคำที่เลือก (" + n + ")"; }
          else markSaved(saveBtn, mainNote);
        } else {
          saveBtn.disabled = false;
          saveBtn.textContent = n ? "＋ เก็บเข้าคลังศัพท์ (+" + n + " รูปคำ)" : "＋ เก็บเข้าคลังศัพท์";
        }
      }

      getWords().then(async (words) => {
        const ex = words.find((w) => w.word.toLowerCase() === text.toLowerCase());
        if (!ex) return;
        const now = Date.now();
        let note = "อยู่ในคลังแล้ว ✓";
        if (!ex.lastMet || now - ex.lastMet > 10 * 60 * 1000) {
          ex.met = (ex.met || 0) + 1; ex.lastMet = now;
          ex.box = Math.max(0, (ex.box | 0) - 1);
          ex.due = now;
          await chrome.storage.local.set({ words });
          note += " · เจอซ้ำ ×" + ex.met + " → เข้าคิวทวน";
        } else if (ex.met) note += " · เจอซ้ำ ×" + ex.met;
        mainExists = true; mainNote = note;
        refreshSave();
      });

      if (/^[A-Za-z]{4,20}$/.test(text)) {
        chrome.runtime.sendMessage({ type: "related", text }, async (r) => {
          if (mySeq !== seq || !host || chrome.runtime.lastError || !r || !r.items || !r.items.length) return;
          const have = new Set((await getWords()).map((w) => w.word.toLowerCase()));
          relItems = r.items.filter((it) => !have.has(it.word.toLowerCase()));
          if (mySeq !== seq || !host || !relItems.length) return;
          const box = el("div", "rel");
          box.append(el("div", "rel-h", "รูปคำอื่น · แตะเพื่อเลือกเก็บด้วย"));
          const chips = el("div", "rel-chips");
          relItems.forEach((it) => {
            const th = it.translation.length > 14 ? it.translation.slice(0, 13) + "…" : it.translation;
            const c = el("button", "rchip");
            c.append(document.createTextNode(it.word), el("span", "th", " · " + th));
            c.title = (POS_TH[it.pos] ? POS_TH[it.pos] + " · " : "") + it.translation;
            c.onclick = () => {
              if (saved) return;
              if (picked.has(it.word)) { picked.delete(it.word); c.classList.remove("on"); }
              else { picked.add(it.word); c.classList.add("on"); }
              refreshSave();
            };
            chips.append(c);
          });
          box.append(chips);
          body.insertBefore(box, actions);
          place(host, rect);
        });
      }

      saveBtn.onclick = async () => {
        const words = await getWords();
        let drop = 0, extra = 0;
        const newOnes = [];
        const has = (t) => words.some((w) => w.word.toLowerCase() === t.toLowerCase());
        const now = Date.now();
        const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        if (!has(text)) {
          words.unshift({
            id: rid(),
            word: text,
            translation: res.translation,
            meanings: res.meanings || [],
            example: context,
            url: location.href,
            added: now,
            box: 0, due: now, seen: 0, met: 0,
            known: false,
          });
          drop = -1;
          newOnes.push(text);
        }

        relItems.filter((it) => picked.has(it.word) && !has(it.word)).forEach((it, i) => {
          words.unshift({
            id: rid() + i, word: it.word, translation: it.translation,
            meanings: it.pos ? [{ pos: it.pos, terms: [it.translation] }] : [],
            example: "", url: location.href, added: now + i + 1,
            box: 0, due: now, seen: 0, met: 0, known: false,
          });
          newOnes.push(it.word);
          extra++;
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
        if (drop === -1) { try { drop = await rollKey(text); } catch (_) { drop = 0;  } }
        saved = true;
        let label = "เก็บแล้ว ✓" + (extra ? " · รูปคำ +" + extra : "");
        if (drop > 0) label += " · 🔑 ได้กุญแจ ★" + drop + "!";
        markSaved(saveBtn, label);
        box_disable();
      };
      function box_disable() {
        const rb = body.querySelectorAll(".rchip");
        rb.forEach((b) => { b.disabled = true; b.style.cursor = "default"; });
      }
    });
  }

  async function rollKey(text) {
    const k = text.toLowerCase(), stars = difficulty(text);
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

  function markSaved(btn, label) {
    btn.textContent = label;
    btn.disabled = true;
  }

  async function getWords() {
    const { words } = await chrome.storage.local.get("words");
    return Array.isArray(words) ? words : [];
  }

  function place(node, rect, width) {
    const w = Math.min(width || 280, window.innerWidth - 16), margin = 8;
    const h = node.getBoundingClientRect().height || 120;
    let left = Math.min(Math.max(margin, rect.left), window.innerWidth - w - margin);
    let top = rect.bottom + 8;
    if (top + h > window.innerHeight - margin) top = Math.max(margin, rect.top - h - 8);
    node.style.left = left + "px";
    node.style.top = top + "px";
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
})();
