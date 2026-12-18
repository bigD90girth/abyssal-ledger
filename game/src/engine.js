// ABYSSAL LEDGER — duel rules: trench scoring, counter wheel math, combos,
// pressure, keywords and round resolution. Pure functions, no DOM, so the
// Node test suite imports this file directly.

import { CARDS, CARD_BY_ID, SUIT_ORDER, counters } from './cards.js';

export const LANES = [
  { id: 'shelf', name: 'Lantern Shelf', depth: '200 m' },
  { id: 'smoker', name: 'Black Smoker', depth: '2,400 m' },
  { id: 'hadal', name: 'Hadal Floor', depth: '10,900 m' },
];

export const RULES = {
  startLife: 30,
  handSize: 6,
  baseOxygen: 5,
  maxOxygen: 8,
  counterBonus: 2,
  damageCap: 8,
};

// Deterministic RNG (mulberry32) so screenshot states and tests are stable.
export function makeRng(seed = 1) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A duelist's deck: all 48 cards, optionally weighted toward a favoured suit
// (the rival that reads you brings the counter suit more often).
export function buildDeck(rng, favouredSuit = null, royalBoost = 0) {
  let deck = [...CARDS];
  if (favouredSuit) {
    const extra = CARDS.filter((c) => c.suit === favouredSuit && c.value >= 5);
    deck = deck.concat(extra.slice(0, 6));
  }
  if (royalBoost > 0) deck = deck.concat(CARDS.filter((c) => c.royal).slice(0, royalBoost));
  return shuffle(deck, rng);
}

// The player's run deck, built by drafting between duels: card ids (extra
// copies of drafted cards included) shuffled into a draw pile.
export function buildDeckFromIds(deckIds, rng) {
  return shuffle(deckIds.map((id) => CARD_BY_ID[id]).filter(Boolean), rng);
}

// Pressure: each trench favours one suit, rotating every round. Cards of the
// favoured suit gain +1 in that trench. Written on the lane, always visible.
export function pressureForRound(round) {
  return LANES.map((_, i) => SUIT_ORDER[(round + i) % SUIT_ORDER.length]);
}

// Score one side of one trench against the opposing cards there.
// Returns the total plus a named breakdown the UI and log both read from.
export function scoreLane(cards, opposing, pressureSuit, opts = {}) {
  const counterBonus = opts.counterBonus ?? RULES.counterBonus;
  const parts = [];
  let total = 0;
  const base = cards.reduce((s, c) => s + c.value, 0);
  total += base;
  if (cards.length) parts.push({ label: 'values', amount: base });

  // Counter wheel: a card whose suit counters any opposing suit gains +2.
  const oppSuits = new Set(opposing.map((c) => c.suit));
  const countering = cards.filter((c) => [...oppSuits].some((s) => counters(c.suit, s)));
  if (countering.length) {
    const amt = countering.length * counterBonus;
    total += amt;
    parts.push({ label: `counter ×${countering.length}`, amount: amt });
  }

  // School: two or more of one suit swim together.
  const suitCounts = {};
  for (const c of cards) suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
  const school = Math.max(0, ...Object.values(suitCounts));
  if (school >= 2) {
    const amt = school >= 3 ? 4 : 2;
    total += amt;
    parts.push({ label: `School ×${school}`, amount: amt });
  }

  // Run: three consecutive values in one trench.
  const values = [...new Set(cards.map((c) => c.value))].sort((a, b) => a - b);
  let run = 1, bestRun = 1;
  for (let i = 1; i < values.length; i++) {
    run = values[i] === values[i - 1] + 1 ? run + 1 : 1;
    bestRun = Math.max(bestRun, run);
  }
  if (bestRun >= 3) {
    total += 3;
    parts.push({ label: 'Run of 3', amount: 3 });
  }

  // Royal Pair: two gold-framed royals in one trench.
  const royals = cards.filter((c) => c.royal).length;
  if (royals >= 2) {
    total += 4;
    parts.push({ label: 'Royal Pair', amount: 4 });
  }

  // Pressure: the trench itself favours a suit this round.
  const pressured = cards.filter((c) => c.suit === pressureSuit).length;
  if (pressured) {
    total += pressured;
    parts.push({ label: `pressure ×${pressured}`, amount: pressured });
  }

  // Keywords that change the trench total.
  const bulwarks = cards.filter((c) => c.keyword === 'BULWARK').length;
  if (bulwarks && opposing.length > cards.length) {
    total += bulwarks * 2;
    parts.push({ label: `BULWARK ×${bulwarks}`, amount: bulwarks * 2 });
  }
  const swifts = cards.filter((c) => c.keyword === 'SWIFT').length;
  if (swifts) {
    total += swifts;
    parts.push({ label: `SWIFT ×${swifts}`, amount: swifts });
  }

  return { total, parts, countering: countering.map((c) => c.id) };
}

export const COMBO_PANEL = [
  { name: 'School', text: '2+ same suit: +2 (3+: +4)' },
  { name: 'Run', text: '3 consecutive values: +3' },
  { name: 'Royal Pair', text: '2 gold royals: +4' },
  { name: 'Pressure', text: 'favoured suit here: +1 each' },
  { name: 'Counter', text: 'beats suit opposite: +2 each' },
];

// ---------------------------------------------------------------- sonar ---
// SONAR PING, the signature decision: spend 1 Oxygen to flip one face-down
// rival card face-up, then optionally shift one of your committed cards to
// another trench. It is never free information — the ping echoes, so the
// rival gains +1 in the pinged trench at resolution (SONAR ECHO), and if
// the card you exposed is GLIMPSE the rival also draws +1 next round.
export const SONAR_COST = 1;
export const SONAR_ECHO = 1;

export function freshSonar() {
  return {
    armed: false, spent: 0,
    revealed: [[], [], []], // rival card indexes shown per trench
    echo: [0, 0, 0],        // rival +1s owed per trench at resolution
    shifts: 0,              // trench shifts earned, one per ping
    glimpseDraw: 0,         // rival +1 draws next round (pinged GLIMPSE)
    lastPing: null,         // { lane, index, card } of the latest ping
  };
}

// Oxygen still yours to spend: the pool minus commits minus sonar pings.
// Every commit check, hint budget and hand-dimming read goes through here.
export function oxygenLeft(oxygen, committed, sonarSpent = 0) {
  return oxygen - commitCost(committed) - sonarSpent;
}

export function isSonarRevealed(sonar, lane, index) {
  return !!sonar && sonar.revealed[lane].includes(index);
}

// The rival cards sonar has actually shown, per trench — the only hidden
// information the hint search is allowed to use exactly.
export function sonarRevealedCards(sonar, rivalLanes) {
  if (!sonar) return [[], [], []];
  return rivalLanes.map((cards, i) =>
    sonar.revealed[i].map((index) => cards[index]).filter(Boolean));
}

// Ping one trench: flips its first still-hidden rival card. Mutates the
// sonar state only on success, so a refused ping costs nothing.
export function sonarPing(sonar, rivalLanes, lane, oxygenAvailable) {
  if (!rivalLanes[lane]) return { ok: false, reason: 'lane' };
  if (oxygenAvailable < SONAR_COST) return { ok: false, reason: 'oxygen' };
  const index = rivalLanes[lane].findIndex((_, k) => !isSonarRevealed(sonar, lane, k));
  if (index < 0) return { ok: false, reason: 'empty' };
  const card = rivalLanes[lane][index];
  sonar.spent += SONAR_COST;
  sonar.revealed[lane].push(index);
  sonar.echo[lane] += SONAR_ECHO;
  sonar.shifts += 1;
  sonar.armed = false;
  const glimpse = card.keyword === 'GLIMPSE';
  if (glimpse) sonar.glimpseDraw += 1;
  sonar.lastPing = { lane, index, card };
  return { ok: true, card, lane, index, echo: SONAR_ECHO, glimpse };
}

// Spend one earned shift: move one committed card to another trench.
export function sonarShift(sonar, committed, fromLane, cardIndex, toLane) {
  if (!sonar || sonar.shifts <= 0) return { ok: false, reason: 'no-shift' };
  if (!committed[fromLane] || !committed[toLane]) return { ok: false, reason: 'lane' };
  if (fromLane === toLane) return { ok: false, reason: 'same-trench' };
  const card = committed[fromLane][cardIndex];
  if (!card) return { ok: false, reason: 'no-card' };
  committed[fromLane].splice(cardIndex, 1);
  committed[toLane].push(card);
  sonar.shifts -= 1;
  return { ok: true, card, fromLane, toLane };
}

// Resolve a full round. `mine`/`theirs` are arrays of 3 card arrays.
// Returns per-lane results and the life/heal/draw consequences; the caller
// applies them so this stays pure and testable. opts.sonarEcho is the
// per-trench echo the rival is owed for pings; opts.sonarGlimpseDraw is
// the extra rival draw a pinged GLIMPSE card earns next round.
export function resolveRound(mine, theirs, pressure, opts = {}) {
  const cap = opts.damageCap ?? RULES.damageCap;
  const lanes = LANES.map((lane, i) => {
    const a = scoreLane(mine[i], theirs[i], pressure[i], opts);
    const echo = (opts.sonarEcho && opts.sonarEcho[i]) || 0;
    const scored = scoreLane(theirs[i], mine[i], pressure[i], opts);
    const b = echo
      ? { ...scored, total: scored.total + echo, parts: [...scored.parts, { label: 'SONAR ECHO', amount: echo }] }
      : scored;
    const diff = a.total - b.total;
    const winner = diff > 0 ? 'player' : diff < 0 ? 'rival' : 'draw';
    let damage = Math.min(Math.abs(diff), cap);
    const winCards = winner === 'player' ? mine[i] : winner === 'rival' ? theirs[i] : [];
    const strikes = winCards.filter((c) => c.keyword === 'STRIKE').length;
    if (winner !== 'draw') damage += strikes * 2;
    const mends = winCards.filter((c) => c.keyword === 'MEND').length;
    return {
      lane: lane.name, player: a, rival: b, winner, damage,
      strikes, heal: mends * 2, sonarEcho: echo,
      playerCards: mine[i], rivalCards: theirs[i],
    };
  });
  const sum = (side, key) => lanes.filter((l) => l.winner === side).reduce((s, l) => s + l[key], 0);
  // Blood in the Water (legendary boon): heal per trench won this round.
  const trenchMendHeal = (opts.trenchMend || 0) * lanes.filter((l) => l.winner === 'player').length;
  return {
    lanes,
    damageToRival: sum('player', 'damage'),
    damageToPlayer: sum('rival', 'damage'),
    healPlayer: sum('player', 'heal') + trenchMendHeal,
    trenchMendHeal,
    healRival: sum('rival', 'heal'),
    glimpsePlayer: mine.flat().filter((c) => c.keyword === 'GLIMPSE').length,
    glimpseRival: theirs.flat().filter((c) => c.keyword === 'GLIMPSE').length
      + (opts.sonarGlimpseDraw || 0),
    sonarGlimpseDraw: opts.sonarGlimpseDraw || 0,
    sonarEcho: lanes.reduce((s, l) => s + l.sonarEcho, 0),
    swiftRefundPlayer: mine.flat().filter((c) => c.keyword === 'SWIFT').length,
    swiftRefundRival: theirs.flat().filter((c) => c.keyword === 'SWIFT').length,
  };
}

// Oxygen for a round: grows as the duel deepens, capped, plus boon bonus.
export function oxygenForRound(round, bonus = 0) {
  return Math.min(RULES.maxOxygen, RULES.baseOxygen + Math.floor((round - 1) / 2)) + bonus;
}

export function commitCost(committed) {
  return committed.flat().reduce((s, c) => s + c.cost, 0);
}

// Draw up to `n`, reshuffling the discard into the deck when it runs dry.
export function drawCards(state, n, rng) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (!state.deck.length) {
      if (!state.discard.length) break;
      state.deck = shuffle(state.discard, rng);
      state.discard = [];
      state.reshuffled = true;
    }
    drawn.push(state.deck.pop());
  }
  return drawn;
}
