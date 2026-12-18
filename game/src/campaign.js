// ABYSSAL LEDGER — campaign: four named leviathans in rising water, stars
// for clean wins, locked trenches, difficulty, a card draft and a boon
// draft between duels. Life, Oxygen, deck quality and AI skill all ramp
// monotonically down the descent ladder; the test suite asserts the ramp.

import { CARDS, CARD_BY_ID, SUIT_ORDER, counterOf } from './cards.js';

export const RIVALS = [
  {
    id: 'vex', name: 'Vex, the Lantern Widow', title: 'Keeper of the Lantern Shelf',
    zone: 'I · Shallows', depth: '200 m', life: 24, oxygenBonus: -1, skill: 0.45, royalBoost: 0,
    art: 'angler', suit: 'glow',
    taunt: 'Come closer, little light. The shelf is so dark without you.',
  },
  {
    id: 'brineback', name: 'Old Brineback', title: 'Warden of the Black Smoker',
    zone: 'II · Twilight', depth: '2,400 m', life: 28, oxygenBonus: 0, skill: 0.62, royalBoost: 1,
    art: 'isopod', suit: 'shell',
    taunt: 'I have outlived every trench that tried to bill me.',
  },
  {
    id: 'smoker', name: 'The Smoker Saint', title: 'Confessor of the Vent Fields',
    zone: 'III · Midnight', depth: '4,800 m', life: 33, oxygenBonus: 0, skill: 0.78, royalBoost: 2,
    art: 'squid', suit: 'current',
    taunt: 'Confess your favourite suit. I already know it.',
  },
  {
    id: 'hadal', name: 'Hadal, Keeper of the Ledger', title: 'The Last Entry, 10,900 m down',
    zone: 'IV · Hadal', depth: '10,900 m', life: 38, oxygenBonus: 1, skill: 0.92, royalBoost: 4,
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
// The pool deepens with the water: plain boons after the first two rivals,
// legendary boons after the Smoker Saint, for the Hadal duel.
export const BOONS = [
  { id: 'pressure-hull', tier: 'boon', name: 'Pressure Hull', icon: '◆', text: '+6 max Life and heal 6 now', apply: (run) => { run.maxLife += 6; run.life = Math.min(run.maxLife, run.life + 6); } },
  { id: 'oxygen-tanks', tier: 'boon', name: 'Twin Oxygen Tanks', icon: '●', text: '+1 Oxygen every round', apply: (run) => { run.oxygenBonus += 1; } },
  { id: 'wide-net', tier: 'boon', name: 'Wide Net', icon: '≈', text: 'Hand size +1 (draw one more)', apply: (run) => { run.handSize += 1; } },
  { id: 'sharper-fangs', tier: 'boon', name: 'Sharper Fangs', icon: '▲', text: 'Counter bonus +2 → +3', apply: (run) => { run.counterBonus += 1; } },
  { id: 'deep-pockets', tier: 'boon', name: 'Deep Pockets', icon: '✦', text: 'Damage cap 8 → 11 per trench', apply: (run) => { run.damageCap += 3; } },
  { id: 'second-wind', tier: 'boon', name: 'Second Wind', icon: '♥', text: 'Heal 10 now, +2 max Life', apply: (run) => { run.maxLife += 2; run.life = Math.min(run.maxLife, run.life + 10); } },
];

export const LEGENDARY_BOONS = [
  { id: 'leviathan-tithe', tier: 'legendary', name: "Leviathan's Tithe", icon: '▲', text: 'Counter bonus +2 more — every counter hits harder', apply: (run) => { run.counterBonus += 2; } },
  { id: 'abyssal-heart', tier: 'legendary', name: 'Abyssal Heart', icon: '♥', text: '+12 max Life and heal 12 now', apply: (run) => { run.maxLife += 12; run.life = Math.min(run.maxLife, run.life + 12); } },
  { id: 'blood-in-the-water', tier: 'legendary', name: 'Blood in the Water', icon: '≈', text: 'Heal 1 for every trench you win, every round', apply: (run) => { run.trenchMend += 1; } },
  { id: 'hadal-lungs', tier: 'legendary', name: 'Hadal Lungs', icon: '●', text: '+1 Oxygen every round and hand size +1', apply: (run) => { run.oxygenBonus += 1; run.handSize += 1; } },
];

// Which boon tier a beaten rival pays out: legendary from the Midnight
// Zone down (rival index 2), plain boons above it.
export function boonTierForRival(rivalIndex) {
  return rivalIndex >= 2 ? 'legendary' : 'boon';
}

export function draftBoons(rng, count = 3, tier = 'boon') {
  const pool = [...(tier === 'legendary' ? LEGENDARY_BOONS : BOONS)];
  const picks = [];
  while (picks.length < count && pool.length) {
    picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return picks;
}

// ------------------------------------------------------- card draft -------
// Between duels the winner drafts 1 of 3 cards into the run deck. The deck
// is real state: it starts as all 48, every drafted card is an extra copy
// that shuffles into later duels, so the composition the player builds is
// the composition they draw from. Offers always include a gold royal, and
// lean toward the suit that counters the next rival — the choice is about
// the duel ahead, not just the biggest number.
export function rarityOf(card) {
  if (card.royal) return 'ROYAL';
  if (card.value >= 7) return 'RARE';
  if (card.value >= 5) return 'UNCOMMON';
  return 'COMMON';
}

export function draftOffers(rng, nextRivalSuit = null, deckIds = []) {
  const counterSuit = nextRivalSuit ? counterOf(nextRivalSuit) : null;
  const copies = {};
  for (const id of deckIds) copies[id] = (copies[id] || 0) + 1;
  const weight = (card) => {
    let w = card.royal ? 3 : card.value >= 7 ? 4 : card.value >= 5 ? 3 : 1;
    if (card.suit === counterSuit) w *= 2.2;
    // A third copy of the same card is a worse offer than a new line.
    w /= 1 + Math.max(0, (copies[card.id] || 1) - 1);
    return w;
  };
  const pickWeighted = (pool, taken) => {
    const open = pool.filter((c) => !taken.has(c.id));
    let total = 0;
    for (const c of open) total += weight(c);
    let roll = rng() * total;
    for (const c of open) { roll -= weight(c); if (roll <= 0) return c; }
    return open[open.length - 1];
  };
  const taken = new Set();
  const offers = [];
  // Slot 1 is always a royal in its gold frame; slots 2–3 are value 5+.
  for (const pool of [CARDS.filter((c) => c.royal), CARDS.filter((c) => c.value >= 5), CARDS.filter((c) => c.value >= 5)]) {
    const card = pickWeighted(pool, taken);
    taken.add(card.id);
    offers.push(card);
  }
  return offers;
}

// What the draft screen shows about the deck being built: suit counts for
// the composition bar, royal count, average value and the value curve.
export function deckComposition(deckIds) {
  const suits = Object.fromEntries(SUIT_ORDER.map((s) => [s, 0]));
  let royals = 0, valueSum = 0;
  const curve = { low: 0, mid: 0, high: 0 };
  for (const id of deckIds) {
    const card = CARD_BY_ID[id];
    if (!card) continue;
    suits[card.suit] += 1;
    if (card.royal) royals += 1;
    valueSum += card.value;
    if (card.value <= 3) curve.low += 1;
    else if (card.value <= 6) curve.mid += 1;
    else curve.high += 1;
  }
  const total = deckIds.length;
  return {
    total, suits, royals, curve,
    avgValue: total ? Math.round((valueSum / total) * 10) / 10 : 0,
  };
}

export function freshRun() {
  return {
    life: 30, maxLife: 30, oxygenBonus: 0, handSize: 6,
    counterBonus: 2, damageCap: 8, trenchMend: 0, boons: [], beaten: 0,
    deck: CARDS.map((c) => c.id), drafted: [],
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
