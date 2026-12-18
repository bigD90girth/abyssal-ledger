// ABYSSAL LEDGER — hint search. Evaluates every placement of your hand
// across the three trenches within your Oxygen (4^6 = 4,096 lines) against
// the rival totals predicted from its telegraphed intent, and names the
// best play in a banner with projected trench scores.

import { LANES, RULES, scoreLane } from './engine.js';
import { SUITS, counters } from './cards.js';

// Score one candidate placement: damage dealt minus damage taken (capped
// the way the real resolution caps it), a bonus per trench won, and a
// small charge for Oxygen spent so cheap wins beat expensive ones.
export function evaluatePlacement(lanes, predicted, pressure, cost, opts = {}) {
  const cap = opts.damageCap ?? RULES.damageCap;
  const existing = opts.existing || [[], [], []];
  let score = 0;
  const projected = lanes.map((newCards, i) => {
    const cards = [...existing[i], ...newCards];
    const mine = scoreLane(cards, [], pressure[i], opts).total;
    const diff = mine - predicted[i];
    if (diff > 0) score += Math.min(diff, cap) + 2 + cards.filter((c) => c.keyword === 'STRIKE').length * 2;
    else if (diff < 0 && cards.length) score -= Math.min(-diff, cap);
    else if (diff < 0) score -= Math.min(-diff, cap) * 0.9;
    return { mine, theirs: predicted[i], diff };
  });
  score -= cost * 0.3;
  return { score, projected };
}

// The search itself. Returns the best placement plus everything the banner
// and the HINT / COUNTER card badges need.
export function searchHint(hand, oxygen, predicted, pressure, rivalSuit = null, opts = {}) {
  const n = hand.length;
  let best = null;
  const total = Math.pow(4, n);
  for (let mask = 0; mask < total; mask++) {
    let m = mask, cost = 0;
    const lanes = [[], [], []];
    for (let i = 0; i < n; i++) {
      const choice = m % 4; m = Math.floor(m / 4);
      if (choice > 0) { lanes[choice - 1].push(hand[i]); cost += hand[i].cost; }
    }
    if (cost > oxygen || cost === 0) continue;
    const { score, projected } = evaluatePlacement(lanes, predicted, pressure, cost, opts);
    if (!best || score > best.score) best = { lanes, cost, score, projected };
  }
  if (!best) return null;

  // Banner names the heaviest trench of the best line, winner-style.
  const weights = best.lanes.map((l, i) => ({ i, w: best.projected[i].mine }));
  const focus = weights.sort((a, b) => b.w - a.w)[0].i;
  const focusCards = best.lanes[focus];
  const existing = opts.existing || [[], [], []];
  const focusParts = scoreLane([...existing[focus], ...focusCards], [], pressure[focus], opts).parts
    .filter((p) => p.label !== 'values')
    .map((p) => `${p.label} +${p.amount}`);
  const names = focusCards.map((c) => c.name).join(' + ') || 'nothing';
  const p = best.projected[focus];
  const verdict = p.diff > 0 ? 'you take it' : p.diff === 0 ? 'dead even' : 'it holds — spread wider';
  const banner = `Hint: ${names} → ${LANES[focus].name}`
    + (focusParts.length ? ` (${focusParts.join(', ')})` : '')
    + `: ${p.mine} vs predicted ${p.theirs}, ${verdict}.`;

  const hintIds = new Set(best.lanes.flat().map((c) => c.id + ':' + hand.indexOf(c)));
  const hintCardIndexes = new Set();
  best.lanes.flat().forEach((c) => hintCardIndexes.add(hand.indexOf(c)));
  const counterIndexes = new Set();
  if (rivalSuit) hand.forEach((c, i) => { if (counters(c.suit, rivalSuit)) counterIndexes.add(i); });

  return {
    ...best, banner, focusLane: focus, hintIds,
    hintCardIndexes, counterIndexes,
    projectedLine: best.projected.map((pr, i) => `${LANES[i].name} ${pr.mine}–${pr.theirs}`).join(' · '),
    rivalSuitName: rivalSuit ? SUITS[rivalSuit].name : null,
  };
}
