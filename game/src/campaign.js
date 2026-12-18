// ABYSSAL LEDGER — campaign: four named leviathans in rising water, stars
// for clean wins, locked trenches, difficulty, and a boon draft between
// duels. Life, Oxygen, deck quality and AI skill all ramp monotonically;
// the test suite asserts the ramp.

export const RIVALS = [
  {
    id: 'vex', name: 'Vex, the Lantern Widow', title: 'Keeper of the Lantern Shelf',
    depth: '200 m', life: 24, oxygenBonus: -1, skill: 0.45, royalBoost: 0,
    art: 'angler', suit: 'glow',
    taunt: 'Come closer, little light. The shelf is so dark without you.',
  },
  {
    id: 'brineback', name: 'Old Brineback', title: 'Warden of the Black Smoker',
    depth: '2,400 m', life: 28, oxygenBonus: 0, skill: 0.62, royalBoost: 1,
    art: 'isopod', suit: 'shell',
    taunt: 'I have outlived every trench that tried to bill me.',
  },
  {
    id: 'smoker', name: 'The Smoker Saint', title: 'Confessor of the Vent Fields',
    depth: '4,800 m', life: 33, oxygenBonus: 0, skill: 0.78, royalBoost: 2,
    art: 'squid', suit: 'current',
    taunt: 'Confess your favourite suit. I already know it.',
  },
  {
    id: 'hadal', name: 'Hadal, Keeper of the Ledger', title: 'The Last Entry, 10,900 m down',
    depth: '10,900 m', life: 38, oxygenBonus: 1, skill: 0.92, royalBoost: 4,
    art: 'leviathan', suit: 'fang',
    taunt: 'Every debt sinks to me eventually. Yours is due.',
  },
];

export const DIFFICULTIES = {
  easy:   { id: 'easy',   name: 'Easy',   lifeScale: 0.8,  skillDelta: -0.18, oxygenDelta: -1 },
  normal: { id: 'normal', name: 'Normal', lifeScale: 1.0,  skillDelta: 0,     oxygenDelta: 0 },
  hard:   { id: 'hard',   name: 'Hard',   lifeScale: 1.2,  skillDelta: 0.12,  oxygenDelta: 1 },
};

// Rival stats for a duel at a difficulty — the visible ramp on the cards.
export function rivalStats(rival, difficultyId = 'normal') {
  const d = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
  return {
    life: Math.round(rival.life * d.lifeScale),
    oxygenBonus: rival.oxygenBonus + d.oxygenDelta,
    skill: Math.max(0.1, Math.min(0.98, rival.skill + d.skillDelta)),
    royalBoost: rival.royalBoost,
  };
}

// Stars for a win: 1 for surviving, 2 for a comfortable margin, 3 for a
// near-untouched ledger. A loss earns none.
export function starsForWin(playerLife, playerMaxLife) {
  if (playerLife <= 0) return 0;
  const frac = playerLife / playerMaxLife;
  return frac >= 0.75 ? 3 : frac >= 0.45 ? 2 : 1;
}

// Boon draft between duels: pick 1 of 3, every effect is real and run-wide.
export const BOONS = [
  { id: 'pressure-hull', name: 'Pressure Hull', icon: '◆', text: '+6 max Life and heal 6 now', apply: (run) => { run.maxLife += 6; run.life = Math.min(run.maxLife, run.life + 6); } },
  { id: 'oxygen-tanks', name: 'Twin Oxygen Tanks', icon: '●', text: '+1 Oxygen every round', apply: (run) => { run.oxygenBonus += 1; } },
  { id: 'wide-net', name: 'Wide Net', icon: '≈', text: 'Hand size +1 (draw one more)', apply: (run) => { run.handSize += 1; } },
  { id: 'sharper-fangs', name: 'Sharper Fangs', icon: '▲', text: 'Counter bonus +2 → +3', apply: (run) => { run.counterBonus += 1; } },
  { id: 'deep-pockets', name: 'Deep Pockets', icon: '✦', text: 'Damage cap 8 → 11 per trench', apply: (run) => { run.damageCap += 3; } },
  { id: 'second-wind', name: 'Second Wind', icon: '♥', text: 'Heal 10 now, +2 max Life', apply: (run) => { run.maxLife += 2; run.life = Math.min(run.maxLife, run.life + 10); } },
];

export function draftBoons(rng, count = 3) {
  const pool = [...BOONS];
  const picks = [];
  while (picks.length < count && pool.length) {
    picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return picks;
}

export function freshRun() {
  return {
    life: 30, maxLife: 30, oxygenBonus: 0, handSize: 6,
    counterBonus: 2, damageCap: 8, boons: [], beaten: 0,
  };
}

// Progress persists between visits: stars per rival, difficulty, mute.
const SAVE_KEY = 'abyssal-ledger-save-v1';
export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { stars: {}, difficulty: 'normal', muted: false, ...JSON.parse(raw) };
  } catch { /* private mode: play unsaved */ }
  return { stars: {}, difficulty: 'normal', muted: false };
}
export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* unsaved */ }
}
export function isUnlocked(save, index) {
  return index === 0 || (save.stars[RIVALS[index - 1].id] || 0) > 0;
}
