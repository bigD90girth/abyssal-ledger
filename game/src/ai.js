// ABYSSAL LEDGER — the rival that reads you back. It tracks the suit you
// commit most, brings that suit's counter, commits face-down, and telegraphs
// its intent honestly: how many cards, and which trench is heaviest.

import { SUITS, counterOf } from './cards.js';
import { LANES, scoreLane } from './engine.js';

// The suit the player has committed most so far this duel (null if none yet).
export function mostPlayedSuit(history) {
  const counts = {};
  for (const suit of history) counts[suit] = (counts[suit] || 0) + 1;
  let best = null, bestN = 0;
  for (const [suit, n] of Object.entries(counts)) if (n > bestN) { best = suit; bestN = n; }
  return best ? { suit: best, count: bestN } : null;
}

// READS YOU line, shown before you commit: what it saw, what it brings.
export function readsYouLine(history, rivalName) {
  const read = mostPlayedSuit(history);
  if (!read) return `${rivalName} is watching your first move…`;
  const counter = counterOf(read.suit);
  return `READS YOU: ${read.count}× ${SUITS[read.suit].name} committed, so it brings ${SUITS[counter].name} — ${SUITS[counter].blurb.toLowerCase()}.`;
}

// Choose the rival's face-down commit. Greedy search over placements of its
// hand within its Oxygen, biased toward the counter suit it read from you,
// and toward concentrating in one trench so its intent reads clearly.
// skill 0..1: how often it takes the best line instead of a loose one.
export function planRivalCommit(hand, oxygen, pressure, history, rng, skill = 0.7) {
  const read = mostPlayedSuit(history);
  const counterSuit = read ? counterOf(read.suit) : null;
  const options = [];
  const n = hand.length;
  // Each card: stay in hand, or go to trench 0/1/2. Hand is small (<=7).
  const total = Math.pow(4, n);
  for (let mask = 0; mask < total; mask++) {
    let m = mask, cost = 0;
    const lanes = [[], [], []];
    for (let i = 0; i < n; i++) {
      const choice = m % 4; m = Math.floor(m / 4);
      if (choice > 0) { lanes[choice - 1].push(hand[i]); cost += hand[i].cost; }
    }
    if (cost > oxygen || cost === 0) continue;
    // Score against an empty trench plus the read-you counter bias: cards of
    // the counter suit are worth extra because they expect your favourite.
    let score = 0;
    for (let i = 0; i < 3; i++) {
      score += scoreLane(lanes[i], [], pressure[i]).total;
      if (counterSuit) score += lanes[i].filter((c) => c.suit === counterSuit).length * 2.5;
    }
    score -= cost * 0.35; // do not dump the whole hand for nothing
    const heaviest = Math.max(...lanes.map((l) => l.length));
    score += heaviest * 0.6; // concentration makes intent legible
    options.push({ lanes, cost, score });
  }
  if (!options.length) return { lanes: [[], [], []], cost: 0 };
  options.sort((a, b) => b.score - a.score);
  const pick = rng() < skill
    ? options[Math.floor(rng() * Math.min(3, options.length))]
    : options[Math.floor(rng() * Math.min(24, options.length))];
  return pick;
}

// Honest telegraph of a planned commit: card count + heaviest trench.
export function intentLine(plan, rivalName) {
  const counts = plan.lanes.map((l) => l.length);
  const total = counts.reduce((s, n) => s + n, 0);
  if (!total) return `${rivalName} commits nothing this round.`;
  const heaviest = counts.indexOf(Math.max(...counts));
  return `${rivalName} commits ${total} card${total === 1 ? '' : 's'} face-down, heaviest at ${LANES[heaviest].name}.`;
}

// What the hint search is allowed to know: predicted trench totals built
// only from the telegraphed intent (count + heaviest trench) and the suit
// the rival is bringing — never the actual hidden cards.
export function predictRivalTotals(plan, avgValue = 5) {
  const counts = plan.lanes.map((l) => l.length);
  const heaviest = counts.indexOf(Math.max(...counts));
  return counts.map((n, i) => Math.round(n * avgValue + (i === heaviest && n > 1 ? 2 : 0)));
}
