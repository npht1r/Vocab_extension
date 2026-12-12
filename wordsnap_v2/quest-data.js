const PQ_WEEK_COUNT = 10;

const PQ_REWARD = {
  week:  { xp: 80,  rp: 5,  coins: 25, mult: [1, 1.5, 2], bonus: { xp: 400,  rp: 25,  coins: 150 } },
  month: { xp: 200, rp: 12, coins: 60, mult: [1, 1.5, 2], bonus: { xp: 1500, rp: 100, coins: 500 } },
};

const PQ_METRICS = {
  answers:  { icon: "🃏", text: (n) => "ตอบให้ครบ " + n + " ข้อ" },
  correct:  { icon: "✅", text: (n) => "ตอบถูก " + n + " ข้อ" },
  games:    { icon: "🎮", text: (n) => "เล่นเกมให้จบ " + n + " รอบ" },
  quiz:     { icon: "🎯", text: (n) => "ตอบโหมด 4 ตัวเลือก (ควิซ/ฟังเสียง) " + n + " ข้อ" },
  listen:   { icon: "🎧", text: (n) => "ฟังเสียงเลือกคำแปล " + n + " ข้อ" },
  flash:    { icon: "🗂️", text: (n) => "เล่นแฟลชการ์ด " + n + " ใบ" },
  hard:     { icon: "💀", text: (n) => "ตอบถูกคำยาก (★3 ขึ้นไป) " + n + " ข้อ" },
  redeem:   { icon: "🩹", text: (n) => "แก้มือคำที่เคยตอบผิดให้ถูก " + n + " ข้อ" },
  combo:    { icon: "🔥", text: (n) => "ตอบถูกติดกัน " + n + " ข้อ (ในเกมเดียว)" },
  perfect:  { icon: "💯", text: (n) => "จบเกมโดยไม่ตอบผิดเลย (≥10 คำ) " + n + " รอบ" },
  days:     { icon: "📆", text: (n) => "เล่นให้ครบ " + n + " วัน" },
  run:      { icon: "🕯️", text: (n) => "เล่นติดกัน " + n + " วันในรอบนี้" },
  newwords: { icon: "📥", text: (n) => "เก็บคำศัพท์ใหม่จากหน้าเว็บ " + n + " คำ" },
  xp:       { icon: "⚡", text: (n) => "สะสม " + n.toLocaleString() + " XP" },
  dailyq:   { icon: "📅", text: (n) => "ทำเควสประจำวันสำเร็จ " + n + " ข้อ" },
  allDaily: { icon: "🎁", text: (n) => "ทำเควสประจำวันครบทุกข้อ " + n + " วัน" },
};

const PQ_WEEK = [
  { id: "w_answers",  m: "answers",  target: 600, tier: 0 },
  { id: "w_correct",  m: "correct",  target: 420, tier: 0 },
  { id: "w_games",    m: "games",    target: 30,  tier: 0 },
  { id: "w_quiz",     m: "quiz",     target: 240,  tier: 1, need: () => words.length >= 4 },
  { id: "w_listen",   m: "listen",   target: 200,  tier: 1, need: () => words.length >= 4 },
  { id: "w_flash",    m: "flash",    target: 240,  tier: 0 },
  { id: "w_hard",     m: "hard",     target: 160,  tier: 1, need: () => words.some((w) => difficulty(w.word) >= 3) },
  { id: "w_redeem",   m: "redeem",   target: 50,  tier: 1 },
  { id: "w_combo",    m: "combo",    target: 35,  tier: 2 },
  { id: "w_perfect",  m: "perfect",  target: 8,   tier: 2 },
  { id: "w_days",     m: "days",     target: 6,   tier: 1 },
  { id: "w_newwords", m: "newwords", target: 30,  tier: 0 },
  { id: "w_xp",       m: "xp",       target: 2500, tier: 1 },
  { id: "w_dailyq",   m: "dailyq",   target: 18,  tier: 1 },
  { id: "w_allDaily", m: "allDaily", target: 6,   tier: 2 },
  { id: "w_run",      m: "run",      target: 7,   tier: 2 },
];

const PQ_MONTH = [
  { id: "m_answers",  m: "answers",  target: 3000,  tier: 0 },
  { id: "m_correct",  m: "correct",  target: 2100,  tier: 0 },
  { id: "m_games",    m: "games",    target: 120,   tier: 0 },
  { id: "m_quiz",     m: "quiz",     target: 1000,  tier: 1 },
  { id: "m_listen",   m: "listen",   target: 800,  tier: 1 },
  { id: "m_flash",    m: "flash",    target: 1000,  tier: 0 },
  { id: "m_hard",     m: "hard",     target: 700,  tier: 1 },
  { id: "m_redeem",   m: "redeem",   target: 200,   tier: 1 },
  { id: "m_combo",    m: "combo",    target: 60,   tier: 2 },
  { id: "m_perfect",  m: "perfect",  target: 30,   tier: 2 },
  { id: "m_days",     m: "days",     target: 26,   tier: 1 },
  { id: "m_newwords", m: "newwords", target: 120,   tier: 0 },
  { id: "m_xp",       m: "xp",       target: 10000, tier: 1 },
  { id: "m_dailyq",   m: "dailyq",   target: 75,   tier: 1 },
  { id: "m_allDaily", m: "allDaily", target: 26,   tier: 2 },
  { id: "m_run",      m: "run",      target: 25,   tier: 2 },
  { id: "m_answers2", m: "answers",  target: 6000, tier: 2 },
  { id: "m_hard2",    m: "hard",     target: 1500,  tier: 2 },
  { id: "m_xp2",      m: "xp",       target: 20000, tier: 2 },
  { id: "m_days2",    m: "days",     target: 28,   tier: 2 },
];
