const KEY_RATE = [0, 0.02, 0.035, 0.05, 0.08, 0.12];
const KEY_DAILY_CAP = 2;

const BOXES = [
  { tier: 1, id: "common",   name: "Common",   icon: "📦", color: "#9ca3af", price: 40,   words: 2, wordTiers: [[1, 70], [2, 30]],           itemChance: 0.03, pity: 30 },
  { tier: 2, id: "rare",     name: "Rare",     icon: "🎁", color: "#38bdf8", price: 100,  words: 3, wordTiers: [[2, 60], [3, 40]],           itemChance: 0.05, pity: 20 },
  { tier: 3, id: "legend",   name: "Legend",   icon: "💼", color: "#a78bfa", price: 240,  words: 3, wordTiers: [[3, 55], [4, 45]],           itemChance: 0.08, pity: 14 },
  { tier: 4, id: "mythical", name: "Mythical", icon: "🧰", color: "#f472b6", price: 560,  words: 4, wordTiers: [[4, 55], [5, 45]],           itemChance: 0.12, pity: 10 },
  { tier: 5, id: "shiny",    name: "Shiny",    icon: "💎", color: "#facc15", price: 1260, words: 5, wordTiers: [[5, 100]],                   itemChance: 0.20, pity: 6  },
];

const emptyLoot = () => ({ keys: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, rolled: [], day: "", n: 0, total: 0, opened: 0, pity: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
function normLoot(l) {
  const b = emptyLoot(), s = l || {};
  return {
    keys: { ...b.keys, ...(s.keys || {}) },
    rolled: Array.isArray(s.rolled) ? s.rolled : [],
    day: s.day || "", n: Number(s.n) || 0, total: Number(s.total) || 0, opened: Number(s.opened) || 0,
    pity: { ...b.pity, ...(s.pity || {}) },
  };
}
