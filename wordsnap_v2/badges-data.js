const BADGE_REWARD = {
  bronze: { coins: 10,  xp: 15 },
  silver: { coins: 20,  xp: 30 },
  gold:   { coins: 50,  xp: 60 },
  plat:   { coins: 80,  xp: 100 },
  myth:   { coins: 150, xp: 200 },
};

const BADGES = [

  { id: "b_first",   kind: "badge", tier: "bronze", icon: "🌱", name: "คำแรก",          desc: "เก็บคำศัพท์เข้าคลังคำแรก",                  need: 1,   unit: "คำ",  cur: (c) => c.words },
  { id: "b_w25",     kind: "badge", tier: "bronze", icon: "📥", name: "นักเก็บคำ",      desc: "มีคำในคลังครบ 60 คำ",                        need: 60,  unit: "คำ",  cur: (c) => c.words },
  { id: "b_w50",     kind: "badge", tier: "silver", icon: "📦", name: "คลังเริ่มหนา",   desc: "มีคำในคลังครบ 150 คำ",                        need: 150,  unit: "คำ",  cur: (c) => c.words },
  { id: "b_hardlib", kind: "badge", tier: "silver", icon: "🏹", name: "นักล่าคำยาก",    desc: "มีคำยาก (★4 ขึ้นไป) ในคลัง 30 คำ",           need: 30,  unit: "คำ",  cur: (c) => c.hardWords },

  { id: "b_ans50",   kind: "badge", tier: "bronze", icon: "🏃", name: "วอร์มอัพ",       desc: "ตอบคำถามสะสมครบ 300 ข้อ",                    need: 300,  unit: "ข้อ", cur: (c) => c.answers },
  { id: "b_ans500",  kind: "badge", tier: "silver", icon: "💪", name: "ชำนาญ",          desc: "ตอบคำถามสะสมครบ 3,000 ข้อ",                   need: 3000, unit: "ข้อ", cur: (c) => c.answers },
  { id: "b_right100",kind: "badge", tier: "bronze", icon: "✅", name: "แม่นยำ",         desc: "ตอบถูกสะสมครบ 1,000 ข้อ",                     need: 1000, unit: "ข้อ", cur: (c) => c.right },
  { id: "b_game1",   kind: "badge", tier: "bronze", icon: "🎮", name: "เปิดเกม",        desc: "เล่นเกมท่องศัพท์จบ 1 รอบ",                  need: 1,   unit: "รอบ", cur: (c) => c.games },
  { id: "b_game10",  kind: "badge", tier: "silver", icon: "🕹️", name: "นักเล่นตัวยง",   desc: "เล่นเกมท่องศัพท์จบ 50 รอบ",                 need: 50,  unit: "รอบ", cur: (c) => c.games },
  { id: "b_flash100",kind: "badge", tier: "silver", icon: "🃏", name: "สายแฟลช",        desc: "เล่นแฟลชการ์ดสะสม 600 ใบ",                  need: 600, unit: "ใบ",  cur: (c) => c.flash },
  { id: "b_quiz100", kind: "badge", tier: "silver", icon: "🎯", name: "สายควิซ",        desc: "ตอบควิซสะสม 600 ข้อ",                       need: 600, unit: "ข้อ", cur: (c) => c.quiz },
  { id: "b_combo5",  kind: "badge", tier: "bronze", icon: "🔥", name: "ติดลมบน",        desc: "ตอบถูกติดกัน 12 ข้อ",                        need: 12,   unit: "ข้อ", cur: (c) => c.maxCombo },
  { id: "b_combo15", kind: "badge", tier: "silver", icon: "⚡", name: "ฟ้าผ่า",         desc: "ตอบถูกติดกัน 30 ข้อ",                       need: 30,  unit: "ข้อ", cur: (c) => c.maxCombo },

  { id: "b_streak3", kind: "badge", tier: "bronze", icon: "🕯️", name: "ไฟติด",          desc: "เล่นติดกัน 7 วัน",                          need: 7,   unit: "วัน", cur: (c) => c.streak },
  { id: "b_streak14",kind: "badge", tier: "silver", icon: "🌋", name: "ไฟลุกท่วม",      desc: "เล่นติดกัน 30 วัน",                         need: 30,  unit: "วัน", freeze: 1, cur: (c) => c.streak },
  { id: "b_q1",      kind: "badge", tier: "bronze", icon: "📅", name: "เควสแรก",        desc: "ทำเควสประจำวันสำเร็จ 1 ข้อ",                need: 1,   unit: "ข้อ", cur: (c) => c.quests },
  { id: "b_q20",     kind: "badge", tier: "silver", icon: "🗒️", name: "นักผจญภัย",      desc: "ทำเควสประจำวันสำเร็จสะสม 80 ข้อ",           need: 80,  unit: "ข้อ", cur: (c) => c.quests },
  { id: "b_redeem10",kind: "badge", tier: "bronze", icon: "🩹", name: "แก้มือ",         desc: "แก้มือคำที่เคยตอบผิดให้ถูก 60 ครั้ง",        need: 60,  unit: "ครั้ง", cur: (c) => c.redeem },

  { id: "b_lv5",     kind: "badge", tier: "bronze", icon: "⭐", name: "ก้าวสู่ Lv.5",   desc: "ถึงเลเวล 5",                                need: 5,   unit: "Lv.", cur: (c) => c.lvl },
  { id: "b_rbronze", kind: "badge", tier: "silver", icon: "🥉", name: "Rank Bronze",    desc: "มี RP ถึง 100 (Rank Bronze)",               need: 100, unit: "RP",  shield: 1, cur: (c) => c.bestRp },
  { id: "b_rgold",   kind: "badge", tier: "gold",   icon: "🥇", name: "Rank Gold",      desc: "มี RP ถึง 260 (Rank Gold)",                 need: 260, unit: "RP",  shield: 2, cur: (c) => c.bestRp },

  { id: "b_shop3",   kind: "badge", tier: "bronze", icon: "🛍️", name: "นักช้อป",        desc: "ซื้อของในร้านค้าครบ 10 ชิ้น",                need: 10,   unit: "ชิ้น", cur: (c) => c.bought },
  { id: "b_me",      kind: "badge", tier: "bronze", icon: "🪪", name: "ตัวตนของฉัน",    desc: "ตั้งชื่อและเปลี่ยนรูปโปรไฟล์",              need: 2,   unit: "/ 2", cur: (c) => c.me },
  { id: "b_freeze",  kind: "badge", tier: "bronze", icon: "🧊", name: "รอดหวุดหวิด",    desc: "ใช้ Streak Freeze ช่วยสตรีค 1 ครั้ง",        need: 1,   unit: "ครั้ง", cur: (c) => c.freezeUsed },
  { id: "b_night",   kind: "badge", tier: "silver", icon: "🦉", name: "นกฮูกยามดึก",    desc: "ตอบคำถามช่วงเที่ยงคืน–ตี 5 รวม 100 ข้อ",     need: 100,  unit: "ข้อ", cur: (c) => c.night },

  { id: "b_l1",      kind: "badge", tier: "bronze", icon: "🎧", name: "เปิดหู",          desc: "เล่นโหมดฟังเสียงจบ 1 รอบ",                  need: 1,   unit: "รอบ", cur: (c) => c.listenGames },
  { id: "b_l100",    kind: "badge", tier: "silver", icon: "👂", name: "หูไว",            desc: "ตอบโหมดฟังเสียงสะสม 600 ข้อ",               need: 600, unit: "ข้อ", cur: (c) => c.listen },
  { id: "b_lcombo10",kind: "badge", tier: "silver", icon: "🔊", name: "ฟังแม่น",         desc: "ตอบถูกติดกัน 20 ข้อในโหมดฟังเสียง",          need: 20,  unit: "ข้อ", cur: (c) => c.listenCombo },
  { id: "b_modes",   kind: "badge", tier: "silver", icon: "🧭", name: "ครบทุกโหมด",      desc: "เคยเล่นครบ 3 โหมด (แฟลชการ์ด / ควิซ / ฟังเสียง)", need: 3, unit: "/ 3", cur: (c) => c.modes },
  { id: "b_pin",     kind: "badge", tier: "bronze", icon: "📌", name: "นักโชว์",         desc: "ปักโชว์ Badge/Trophy ใต้ชื่อโปรไฟล์",        need: 1,   unit: "/ 1", cur: (c) => c.pinned },

  { id: "t_w300",    kind: "trophy", tier: "gold",  icon: "🏛️", name: "หอสมุดส่วนตัว",   desc: "มีคำในคลังครบ 600 คำ",                      need: 600,  unit: "คำ",  cur: (c) => c.words },
  { id: "t_streak30",kind: "trophy", tier: "gold",  icon: "🔥", name: "ไฟนิรันดร์",      desc: "เล่นติดกัน 60 วัน",                         need: 60,   unit: "วัน", freeze: 2, cur: (c) => c.streak },
  { id: "t_streak100",kind:"trophy", tier: "myth",  icon: "👑", name: "ศตวรรษแห่งไฟ",    desc: "เล่นติดกัน 180 วัน",                        need: 180,  unit: "วัน", freeze: 3, cur: (c) => c.streak },
  { id: "t_right2000",kind:"trophy", tier: "gold",  icon: "🎓", name: "ศาสตราจารย์",     desc: "ตอบถูกสะสมครบ 10,000 ข้อ",                   need: 10000, unit: "ข้อ", cur: (c) => c.right },
  { id: "t_lv10",    kind: "trophy", tier: "gold",  icon: "🌟", name: "ผู้ช่ำชอง",       desc: "ถึงเลเวล 30",                               need: 30,   unit: "Lv.", cur: (c) => c.lvl },
  { id: "t_diamond", kind: "trophy", tier: "plat",  icon: "💎", name: "Rank Diamond",    desc: "มี RP ถึง 1,230 (Rank Diamond)",            need: 1230, unit: "RP",  cur: (c) => c.bestRp },
  { id: "t_legend",  kind: "trophy", tier: "myth",  icon: "🏆", name: "Rank Legend",     desc: "มี RP ถึง 2,950 (Rank Legend)",             need: 2950, unit: "RP",  cur: (c) => c.bestRp },
  { id: "t_perfect3",kind: "trophy", tier: "gold",  icon: "💯", name: "ไร้ที่ติ",         desc: "เล่นจบเกมโดยไม่ตอบผิดเลย (≥10 คำ) 10 รอบ",    need: 10,    unit: "รอบ", cur: (c) => c.perfect },
  { id: "t_combo30", kind: "trophy", tier: "plat",  icon: "🌩️", name: "สายฟ้าฟาด",       desc: "ตอบถูกติดกัน 60 ข้อ",                       need: 60,   unit: "ข้อ", cur: (c) => c.maxCombo },
  { id: "t_slayer50",kind: "trophy", tier: "plat",  icon: "💀", name: "เพชฌฆาตคำยาก",    desc: "ตอบถูกคำ ★5 ครบ 200 ครั้ง",                  need: 200,   unit: "ครั้ง", cur: (c) => c.hard5 },
  { id: "t_marathon",kind: "trophy", tier: "gold",  icon: "🏅", name: "มาราธอน",         desc: "ตอบให้ได้ 300 ข้อในวันเดียว",               need: 300,  unit: "ข้อ", cur: (c) => c.maxDay },
  { id: "t_qmaster", kind: "trophy", tier: "gold",  icon: "🎁", name: "เควสมาสเตอร์",    desc: "ทำเควสครบทุกข้อในวันนั้น 30 วัน",           need: 30,   unit: "วัน", cur: (c) => c.questDays },
  { id: "t_rich",    kind: "trophy", tier: "gold",  icon: "💰", name: "เศรษฐีเหรียญ",    desc: "หาเหรียญสะสมได้ 10,000 🪙",                  need: 10000, unit: "🪙",  cur: (c) => c.coinsEarned },
  { id: "t_flawless",kind: "trophy", tier: "plat",  icon: "✨", name: "วันไร้รอยตำหนิ",  desc: "ตอบ ≥30 ข้อใน 1 วันโดยไม่ผิดสักข้อ",        need: 1,    unit: "วัน", cur: (c) => c.flawless },
  { id: "t_l500",     kind: "trophy", tier: "gold",  icon: "🦻", name: "โสตประสาทเทพ",    desc: "ตอบโหมดฟังเสียงสะสม 2,500 ข้อ",               need: 2500,  unit: "ข้อ", cur: (c) => c.listen },
  { id: "t_lcombo25",kind: "trophy", tier: "plat",  icon: "🎼", name: "หูทิพย์",          desc: "ตอบถูกติดกัน 40 ข้อในโหมดฟังเสียง",          need: 40,   unit: "ข้อ", cur: (c) => c.listenCombo },
  { id: "t_collector",kind:"trophy", tier: "gold",  icon: "🧺", name: "นักสะสมตัวจริง",   desc: "มีของในร้านค้า (ซื้อ/ปลดล็อก) 35 ชิ้น",      need: 35,   unit: "ชิ้น", cur: (c) => c.owned },
  { id: "t_freeze5", kind: "trophy", tier: "gold",  icon: "❄️", name: "เจ้าแห่งน้ำแข็ง",  desc: "ใช้ Streak Freeze ช่วยสตรีคครบ 5 ครั้ง",     need: 5,    unit: "ครั้ง", cur: (c) => c.freezeUsed },
  { id: "t_meta20",  kind: "trophy", tier: "plat",  icon: "🎖️", name: "นักสะสมเหรียญตรา", desc: "ปลดล็อก Badge/Trophy อื่นครบ 30 อัน",        need: 30,   unit: "อัน", cur: (c) => c.unlocked },
  { id: "t_active60",kind: "trophy", tier: "plat",  icon: "📆", name: "ตัวจริงเสียงจริง", desc: "มีวันที่เล่นรวมครบ 120 วัน",                 need: 120,   unit: "วัน", cur: (c) => c.activeDays },
];

const SHOWCASE_MAX = 5;
