const LOOT_WORD_SRC = [

  ["friend", "noun", "เพื่อน|มิตร"], ["house", "noun", "บ้าน|เรือน"], ["school", "noun", "โรงเรียน"], ["family", "noun", "ครอบครัว|ตระกูล"],
  ["morning", "noun", "ตอนเช้า|เช้า"], ["money", "noun", "เงิน|เงินทอง"], ["beautiful", "adjective", "สวย|งดงาม"], ["easy", "adjective", "ง่าย|สบาย"],
  ["music", "noun", "ดนตรี|เพลง"], ["question", "noun", "คำถาม|ปัญหา"], ["answer", "noun", "คำตอบ|เฉลย"], ["problem", "noun", "ปัญหา|โจทย์"],
  ["story", "noun", "เรื่องราว|นิทาน"], ["color", "noun", "สี|สีสัน"], ["river", "noun", "แม่น้ำ|แม่น้ำลำธาร"], ["tree", "noun", "ต้นไม้|ต้น"],
  ["rain", "noun", "ฝน|ฝนตก"], ["sleep", "verb", "นอนหลับ|หลับ"], ["learn", "verb", "เรียนรู้|เรียน"], ["listen", "verb", "ฟัง|รับฟัง"],

  ["ability", "noun", "ความสามารถ|ทักษะ"], ["advice", "noun", "คำแนะนำ|คำปรึกษา"], ["afraid", "adjective", "กลัว|หวาดกลัว"], ["attention", "noun", "ความสนใจ|ความเอาใจใส่"],
  ["avoid", "verb", "หลีกเลี่ยง|เลี่ยง"], ["borrow", "verb", "ยืม"], ["business", "noun", "ธุรกิจ|กิจการ"], ["choice", "noun", "ทางเลือก|การเลือก"],
  ["clever", "adjective", "ฉลาด|เฉลียวฉลาด"], ["culture", "noun", "วัฒนธรรม"], ["danger", "noun", "อันตราย|ภัย"], ["describe", "verb", "อธิบาย|บรรยาย"],
  ["enemy", "noun", "ศัตรู|ข้าศึก"], ["exercise", "noun", "การออกกำลังกาย|แบบฝึกหัด"], ["forgive", "verb", "ให้อภัย|อภัย"], ["honest", "adjective", "ซื่อสัตย์|จริงใจ"],
  ["imagine", "verb", "จินตนาการ|นึกภาพ"], ["journey", "noun", "การเดินทาง|ทริป"], ["mistake", "noun", "ความผิดพลาด|ข้อผิดพลาด"], ["opinion", "noun", "ความคิดเห็น|ทัศนะ"],
  ["polite", "adjective", "สุภาพ|มีมารยาท"], ["promise", "verb", "สัญญา|ให้คำมั่น"], ["protect", "verb", "ปกป้อง|คุ้มครอง"], ["secret", "noun", "ความลับ|ลับ"],
  ["suddenly", "adverb", "ทันใด|อย่างกะทันหัน"], ["surprise", "noun", "ความประหลาดใจ|เซอร์ไพรส์"],

  ["abandon", "verb", "ละทิ้ง|ทอดทิ้ง"], ["accurate", "adjective", "แม่นยำ|ถูกต้อง"], ["adapt", "verb", "ปรับตัว|ดัดแปลง"], ["ambition", "noun", "ความทะเยอทะยาน|ความมุ่งมั่น"],
  ["anxious", "adjective", "วิตกกังวล|กระวนกระวาย"], ["appreciate", "verb", "ซาบซึ้ง|เห็นคุณค่า"], ["attitude", "noun", "ทัศนคติ|ท่าที"], ["benefit", "noun", "ประโยชน์|สวัสดิการ"],
  ["challenge", "noun", "ความท้าทาย|ข้อท้าทาย"], ["concentrate", "verb", "มีสมาธิ|จดจ่อ"], ["consequence", "noun", "ผลที่ตามมา|ผลลัพธ์"], ["courage", "noun", "ความกล้าหาญ|ความกล้า"],
  ["curious", "adjective", "อยากรู้อยากเห็น|แปลกใหม่"], ["deserve", "verb", "สมควรได้รับ|คู่ควร"], ["determine", "verb", "ตัดสินใจ|กำหนด|ระบุ"], ["efficient", "adjective", "มีประสิทธิภาพ|คล่องแคล่ว"],
  ["generous", "adjective", "ใจกว้าง|เอื้อเฟื้อ"], ["hesitate", "verb", "ลังเล|ไม่แน่ใจ"], ["inspire", "verb", "สร้างแรงบันดาลใจ|ดลใจ"], ["maintain", "verb", "รักษา|ดูแล|คงไว้"],
  ["obvious", "adjective", "ชัดเจน|เห็นได้ชัด"],

  ["reluctant", "adjective", "ไม่เต็มใจ|ลังเล"], ["ambiguous", "adjective", "คลุมเครือ|กำกวม"], ["inevitable", "adjective", "หลีกเลี่ยงไม่ได้|ย่อมเกิดขึ้น"], ["mitigate", "verb", "บรรเทา|ลดความรุนแรง"],
  ["plausible", "adjective", "น่าเชื่อถือ|เป็นไปได้"], ["resilient", "adjective", "ยืดหยุ่น|ฟื้นตัวเร็ว"], ["scrutinize", "verb", "ตรวจสอบอย่างละเอียด|พินิจพิเคราะห์"], ["tedious", "adjective", "น่าเบื่อ|ยืดยาว"],
  ["vague", "adjective", "ไม่ชัดเจน|คลุมเครือ"], ["thrifty", "adjective", "ประหยัด|มัธยัสถ์"], ["eloquent", "adjective", "พูดจาฉะฉาน|มีวาทศิลป์"], ["lenient", "adjective", "ผ่อนปรน|ใจดี"],
  ["obsolete", "adjective", "ล้าสมัย|เลิกใช้แล้ว"], ["pragmatic", "adjective", "เน้นปฏิบัติ|ยึดความเป็นจริง"], ["notorious", "adjective", "ฉาวโฉ่|อื้อฉาว"], ["candid", "adjective", "ตรงไปตรงมา|เปิดเผย"],
  ["diligent", "adjective", "ขยันขันแข็ง|ขยัน"], ["skeptical", "adjective", "ไม่เชื่อง่าย|สงสัย"], ["ubiquitous", "adjective", "มีอยู่ทั่วไป|พบได้ทุกที่"], ["meticulous", "adjective", "พิถีพิถัน|ละเอียดรอบคอบ"],

  ["ephemeral", "adjective", "ชั่วคราว|ไม่ยั่งยืน"], ["serendipity", "noun", "โชคช่วยที่ได้ของดีโดยไม่คาดคิด|การค้นพบโดยบังเอิญ"], ["sophisticated", "adjective", "ซับซ้อน|ประณีต|มีรสนิยมสูง"],
  ["quintessential", "adjective", "เป็นแก่นแท้|เป็นตัวอย่างที่สมบูรณ์แบบ"], ["idiosyncrasy", "noun", "นิสัยเฉพาะตัว|ลักษณะเฉพาะ"], ["magnanimous", "adjective", "ใจกว้าง|ใจบุญ"],
  ["ostentatious", "adjective", "โอ้อวด|อวดร่ำรวย"], ["surreptitious", "adjective", "ลับๆ ล่อๆ|แอบทำ"], ["perfunctory", "adjective", "ทำพอเป็นพิธี|ขอไปที"],
  ["conscientious", "adjective", "ละเอียดรอบคอบ|มีมโนธรรม"], ["unequivocal", "adjective", "ชัดเจนไม่กำกวม|แน่นอน"], ["rhetoric", "noun", "วาทศิลป์|โวหาร"],
  ["euphemism", "noun", "ถ้อยคำสุภาพแทนคำตรง ๆ|คำพูดอ้อมค้อม"], ["aesthetic", "adjective", "เกี่ยวกับสุนทรียะ|ด้านความงาม"], ["mnemonic", "noun", "เทคนิคช่วยจำ|สูตรช่วยจำ"],
  ["diaphanous", "adjective", "โปร่งแสง|บางเบา"], ["rhapsody", "noun", "ความปลาบปลื้มเกินบรรยาย|บทเพลงราพโซดี"], ["juxtaposition", "noun", "การวางเคียงกัน|การเปรียบต่าง"],
  ["phlegmatic", "adjective", "เฉื่อยชา|นิ่งเฉย"],
];

const LOOT_WORDS = LOOT_WORD_SRC.map(([word, pos, th]) => {
  const terms = th.split("|");
  return { word, tier: difficulty(word), translation: terms[0], meanings: [{ pos, terms }] };
});

const LIMITED = [

  { id: "lt_kraft",   cat: "frame", slot: "frame", cls: "kraft",  name: "กระดาษคราฟต์",   box: 1 },
  { id: "lt_t_rookie", cat: "title", slot: "title", name: "หัวไวใจสู้", text: "🌰 หัวไวใจสู้", box: 1 },
  { id: "lt_th_fog",  cat: "theme", slot: "theme", name: "ฟ้าหมอก", accent: "#94a3b8", ink: "#0b1220", box: 1 },
  { id: "lt_sf_bubble", cat: "sound", slot: "sfx", name: "ฟองสบู่", icon: "🫧", desc: "เสียงตอบถูก", wave: "sine", vol: 0.16, notes: [[500, 0, 0.07, 1100], [1100, 0.07, 0.1, 1500]], box: 1 },

  { id: "lt_dusk",    cat: "frame", slot: "frame", cls: "dusk",   name: "ย่ำสนธยา",       box: 2 },
  { id: "lt_cb_circuit", cat: "cardback", slot: "cardback", cls: "circuit", name: "แผงวงจร", box: 2 },
  { id: "lt_t_luck",  cat: "title", slot: "title", name: "ดวงดีมีชัย", text: "🍀 ดวงดีมีชัย", box: 2 },
  { id: "lt_sw_pluck", cat: "sound", slot: "sfxwrong", name: "ดีดสายเศร้า", icon: "🎻", desc: "เสียงตอบผิด", wave: "triangle", vol: 0.14, notes: [[330, 0, 0.16], [262, 0.16, 0.34]], box: 2 },

  { id: "lt_sakura",  cat: "frame", slot: "frame", cls: "sakura", name: "ซากุระร่วง",      box: 3 },
  { id: "lt_cb_sunset", cat: "cardback", slot: "cardback", cls: "sunset", name: "อาทิตย์อัสดง", box: 3 },
  { id: "lt_fx_petals", cat: "fx", slot: "finishfx", name: "ฝนกลีบซากุระ", icon: "🌸", emojis: ["🌸", "💮", "🌺", "✨"], desc: "กลีบดอกไม้ร่วงตอนจบเกม", box: 3 },
  { id: "lt_t_dragon", cat: "title", slot: "title", name: "มังกรแห่งคำศัพท์", text: "🐉 มังกรแห่งคำศัพท์", box: 3 },
  { id: "lt_th_peach", cat: "theme", slot: "theme", name: "พีชพาสเทล", accent: "#fdba74", ink: "#2a1304", box: 3 },

  { id: "lt_void",    cat: "frame", slot: "frame", cls: "void",   name: "ห้วงว่างเปล่า",   box: 4 },
  { id: "lt_cb_nebula", cat: "cardback", slot: "cardback", cls: "nebula", name: "เนบิวลา", box: 4 },
  { id: "lt_fx_meteor", cat: "fx", slot: "finishfx", name: "ฝนดาวตกเพลิง", icon: "☄️", emojis: ["☄️", "💫", "🌠", "🔥"], desc: "ดาวตกตอนจบเกม", box: 4 },
  { id: "lt_fl_gold", cat: "fx", slot: "flame", cls: "gold", name: "ไฟสตรีคสีทอง", icon: "🔥", desc: "เปลี่ยนสีไฟที่หน้าโปรไฟล์", box: 4 },
  { id: "lt_t_cosmos", cat: "title", slot: "title", name: "ผู้พิชิตจักรวาลคำ", text: "🌌 ผู้พิชิตจักรวาลคำ", box: 4 },
  { id: "lt_sf_fanfare", cat: "sound", slot: "sfx", name: "แตรชัยชนะ", icon: "🎺", desc: "เสียงตอบถูก", wave: "square", vol: 0.06, notes: [[523, 0, 0.1], [523, 0.12, 0.1], [659, 0.24, 0.1], [784, 0.36, 0.4]], box: 4 },

  { id: "lt_prism",   cat: "frame", slot: "frame", cls: "prism",  name: "ปริซึมรุ้ง",      box: 5 },
  { id: "lt_cb_holo", cat: "cardback", slot: "cardback", cls: "holo", name: "โฮโลแกรม", box: 5 },
  { id: "lt_fx_shiny", cat: "fx", slot: "finishfx", name: "พายุประกายเพชร", icon: "💎", emojis: ["💎", "✨", "👑", "🌈", "⭐"], desc: "ประกายร่วงตอนจบเกม", box: 5 },
  { id: "lt_fl_rainbow", cat: "fx", slot: "flame", cls: "rainbow", name: "ไฟสตรีคสายรุ้ง", icon: "🔥", desc: "เปลี่ยนสีไฟที่หน้าโปรไฟล์ (ไล่สี)", box: 5 },
  { id: "lt_t_shiny", cat: "title", slot: "title", name: "Shiny Hunter", text: "✨ Shiny Hunter", box: 5 },
  { id: "lt_sf_crit", cat: "sound", slot: "sfx", name: "คริติคอล!", icon: "⚡", desc: "เสียงตอบถูก", wave: "sawtooth", vol: 0.07, notes: [[220, 0, 0.05, 880], [1760, 0.06, 0.06], [2093, 0.12, 0.3]], box: 5 },

  { id: "lt_t_boxy",  cat: "title", slot: "title", name: "สายเปิดกล่อง", text: "📦 สายเปิดกล่อง", box: 1 },
  { id: "lt_sw_bonk", cat: "sound", slot: "sfxwrong", name: "ป๋อง!", icon: "🔨", desc: "เสียงตอบผิด", wave: "sine", vol: 0.3, notes: [[300, 0, 0.1, 120], [200, 0.12, 0.25, 60]], box: 1 },

  { id: "lt_glitch",  cat: "frame", slot: "frame", cls: "glitch", name: "กลิตช์ RGB", box: 2 },
  { id: "lt_cb_aurflow", cat: "cardback", slot: "cardback", cls: "auroraflow", name: "แสงเหนือพลิ้ว", box: 2 },
  { id: "lt_fx_firefly", cat: "fx", slot: "finishfx", name: "หิ่งห้อยยามค่ำ", icon: "🪲", emojis: ["✨", "🌟", "💛", "⭐"], anim: "rise", n: 45, desc: "ประกายหิ่งห้อยลอยขึ้นตอนจบเกม", box: 2 },
  { id: "lt_th_orchid", cat: "theme", slot: "theme", name: "ม่วงกล้วยไม้", accent: "#e879f9", ink: "#2a0630", box: 2 },

  { id: "lt_eclipse", cat: "frame", slot: "frame", cls: "eclipse", name: "สุริยุปราคา", box: 3 },
  { id: "lt_cb_galaxy", cat: "cardback", slot: "cardback", cls: "galaxy", name: "กาแล็กซีวน", box: 3 },
  { id: "lt_fx_goldfire", cat: "fx", slot: "finishfx", name: "พลุทองคำ", icon: "🎇", emojis: ["🎇", "💰", "✨", "🪙", "🎆"], anim: "firework", n: 85, desc: "พลุทอง + เหรียญแตกกลางจอตอนจบเกม", box: 3 },
  { id: "lt_fl_void", cat: "fx", slot: "flame", cls: "void", name: "ไฟสตรีคห้วงมืด", icon: "🔥", desc: "ไฟสีม่วงดำ เรืองแสงเต้นช้า ๆ", box: 3 },
  { id: "lt_t_eclipse", cat: "title", slot: "title", name: "ราชาแห่งเงามืด", text: "🌑 ราชาแห่งเงามืด", box: 3 },

  { id: "lt_phoenix", cat: "frame", slot: "frame", cls: "phoenix", name: "ฟีนิกซ์ลุกโชน", box: 4 },
  { id: "lt_fx_vortex", cat: "fx", slot: "finishfx", name: "พายุหมุนมิติ", icon: "🌀", emojis: ["🌀", "💫", "🔮", "✨", "🌌"], anim: "swirl", n: 70, desc: "ประกายวนเป็นเกลียวใหญ่ตอนจบเกม", box: 4 },
  { id: "lt_fl_nebula", cat: "fx", slot: "flame", cls: "nebula", name: "ไฟสตรีคเนบิวลา", icon: "🔥", desc: "ไฟไล่สีชมพูเรืองแสงวนไม่หยุด", box: 4 },
  { id: "lt_sf_choir", cat: "sound", slot: "sfx", name: "คอรัสสวรรค์", icon: "🪽", desc: "เสียงตอบถูก", wave: "sine", vol: 0.07, notes: [[523, 0, 0.7], [659, 0, 0.7], [784, 0, 0.7], [1047, 0.12, 0.7]], box: 4 },

  { id: "lt_cosmic",  cat: "frame", slot: "frame", cls: "cosmic", name: "จักรวาลคู่ขนาน", box: 5 },
  { id: "lt_cb_rift", cat: "cardback", slot: "cardback", cls: "rift", name: "รอยแยกมิติ", box: 5 },
  { id: "lt_fx_supernova", cat: "fx", slot: "finishfx", name: "ซูเปอร์โนวา", icon: "💥", emojis: ["👑", "💎", "🌟", "🎆", "💥", "✨"], anim: "firework", n: 100, desc: "พลุมงกุฎ+เพชรระเบิดเต็มจอตอนจบเกม", box: 5 },
  { id: "lt_t_chosen", cat: "title", slot: "title", name: "ผู้ถูกเลือก", text: "💠 ผู้ถูกเลือก", box: 5 },
];

LIMITED.forEach((it) => { it.limited = true; it.price = 0; SHOP_ITEMS.push(it); });
