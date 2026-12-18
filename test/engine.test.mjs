// ABYSSAL LEDGER logic tests — run: node test/engine.test.mjs
// Asserts the counter wheel, every combo, keyword resolution, hint search
// picking the winning trench, campaign ramp monotonicity and the 48-card
// codex. Exits non-zero on the first failure.

import assert from 'node:assert/strict';
import { CARDS, CARD_BY_ID, SUIT_ORDER, counters, counterOf } from '../game/src/cards.js';
import {
  buildDeck, commitCost, drawCards, makeRng, oxygenForRound,
  pressureForRound, resolveRound, scoreLane,
} from '../game/src/engine.js';
import { intentLine, mostPlayedSuit, planRivalCommit, predictRivalTotals, readsYouLine } from '../game/src/ai.js';
import { searchHint } from '../game/src/hint.js';
import { BOONS, RIVALS, draftBoons, freshRun, rivalStats, starsForWin } from '../game/src/campaign.js';

let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`ok ${passed} - ${name}`); }
const card = (id) => CARD_BY_ID[id];

// ---- codex ---------------------------------------------------------------
check('48 unique cards, 12 per suit, 2 royals per suit', () => {
  assert.equal(CARDS.length, 48);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 48);
  assert.equal(new Set(CARDS.map((c) => c.name)).size, 48);
  for (const suit of SUIT_ORDER) {
    const ofSuit = CARDS.filter((c) => c.suit === suit);
    assert.equal(ofSuit.length, 12, suit);
    assert.equal(ofSuit.filter((c) => c.royal).length, 2, suit);
    assert.equal(ofSuit.filter((c) => c.leviathan).length, 1, suit);
  }
  for (const c of CARDS) {
    assert.ok(c.value >= 2 && c.value <= 10, c.id);
    assert.ok(c.cost >= 1 && c.cost <= 4, c.id);
    assert.ok(['STRIKE', 'MEND', 'GLIMPSE', 'BULWARK', 'SWIFT'].includes(c.keyword), c.id);
  }
});

// ---- counter wheel ---------------------------------------------------------
check('counter wheel Fang>Glow>Current>Shell>Fang', () => {
  assert.ok(counters('fang', 'glow'));
  assert.ok(counters('glow', 'current'));
  assert.ok(counters('current', 'shell'));
  assert.ok(counters('shell', 'fang'));
  assert.ok(!counters('glow', 'fang'));
  assert.ok(!counters('fang', 'fang'));
  assert.equal(counterOf('glow'), 'fang');
  assert.equal(counterOf('fang'), 'shell');
});

check('counter math: +2 per countering card', () => {
  // Two Fang cards opposite a Glow card: values 5+5, counter +4.
  const mine = [card('fang-6'), card('fang-7')]; // both value 5, Fang
  const theirs = [card('glow-6')];
  const scored = scoreLane(mine, theirs, 'current');
  assert.equal(scored.total, 10 + 4 + 2); // + School 2 (same suit pair)
  const part = scored.parts.find((p) => p.label.startsWith('counter'));
  assert.equal(part.amount, 4);
  // Reverse: Glow does not counter Fang.
  const reverse = scoreLane(theirs, mine, 'current');
  assert.ok(!reverse.parts.some((p) => p.label.startsWith('counter')));
});

// ---- combos ----------------------------------------------------------------
check('School combo: pair +2, trio +4', () => {
  const pair = scoreLane([card('glow-2'), card('glow-3')], [], 'fang');
  assert.equal(pair.parts.find((p) => p.label.startsWith('School')).amount, 2);
  const trio = scoreLane([card('glow-2'), card('glow-3'), card('glow-4')], [], 'fang');
  assert.equal(trio.parts.find((p) => p.label.startsWith('School')).amount, 4);
});

check('Run combo: 3 consecutive values +3', () => {
  // values 3,4,5 across suits so no School interferes
  const run = scoreLane([card('fang-2'), card('glow-4'), card('current-6')], [], 'shell');
  assert.equal(run.parts.find((p) => p.label === 'Run of 3').amount, 3);
  const noRun = scoreLane([card('fang-2'), card('glow-4'), card('current-9')], [], 'shell');
  assert.ok(!noRun.parts.some((p) => p.label === 'Run of 3'));
});

check('Royal Pair combo +4, pressure +1 each', () => {
  const royals = scoreLane([card('fang-11'), card('glow-12')], [], 'current');
  assert.equal(royals.parts.find((p) => p.label === 'Royal Pair').amount, 4);
  const pressured = scoreLane([card('fang-2'), card('fang-3')], [], 'fang');
  assert.equal(pressured.parts.find((p) => p.label.startsWith('pressure')).amount, 2);
});

check('BULWARK +2 only when outnumbered, SWIFT +1', () => {
  const bulwark = CARDS.find((c) => c.keyword === 'BULWARK');
  const alone = scoreLane([bulwark], [card('fang-2'), card('glow-2')], 'current');
  assert.ok(alone.parts.some((p) => p.label.startsWith('BULWARK')));
  const even = scoreLane([bulwark], [card('fang-2')], 'current');
  assert.ok(!even.parts.some((p) => p.label.startsWith('BULWARK')));
  const swift = CARDS.find((c) => c.keyword === 'SWIFT');
  const swiftScore = scoreLane([swift], [], 'current');
  assert.equal(swiftScore.total, swift.value + 1);
});

// ---- round resolution --------------------------------------------------------
check('resolveRound: lane winner deals capped difference, STRIKE/MEND apply', () => {
  const mine = [[card('fang-12')], [], []];          // Leviathan of Teeth, STRIKE, 10
  const theirs = [[card('glow-1')], [], []];          // Lanternfish 2, GLIMPSE
  const result = resolveRound(mine, theirs, ['current', 'fang', 'glow']);
  // 10 + counter 2 = 12 vs 2, diff 10 capped at 8, +2 STRIKE = 10
  assert.equal(result.lanes[0].winner, 'player');
  assert.equal(result.damageToRival, 10);
  assert.equal(result.damageToPlayer, 0);
  assert.equal(result.glimpseRival, 1);
  const draw = resolveRound([[card('fang-4')], [], []], [[card('glow-4')], [], []], ['shell', 'fang', 'glow']);
  // fang 4 counters glow: 4+2=6 vs 4 -> player; make a true draw instead:
  const trueDraw = resolveRound([[card('fang-5')], [], []], [[card('current-5')], [], []], ['shell', 'fang', 'glow']);
  assert.equal(trueDraw.lanes[0].winner, 'draw');
  assert.equal(trueDraw.damageToRival + trueDraw.damageToPlayer, 0);
  assert.equal(draw.lanes[0].winner, 'player');
});

check('pressure rotates, oxygen grows and caps, commit cost sums', () => {
  assert.notDeepEqual(pressureForRound(1), pressureForRound(2));
  assert.equal(pressureForRound(1).length, 3);
  assert.equal(oxygenForRound(1), 5);
  assert.ok(oxygenForRound(9) > oxygenForRound(1));
  assert.equal(oxygenForRound(99), 8);
  assert.equal(commitCost([[card('fang-12')], [card('glow-1')]]), card('fang-12').cost + 1);
});

check('draw reshuffles discard into deck', () => {
  const state = { deck: [card('fang-1')], discard: [card('glow-1'), card('shell-1')] };
  const drawn = drawCards(state, 3, makeRng(5));
  assert.equal(drawn.length, 3);
  assert.equal(state.reshuffled, true);
});

// ---- rival AI ----------------------------------------------------------------
check('READS YOU: most-played suit and its counter named', () => {
  const history = ['glow', 'glow', 'fang', 'glow'];
  assert.deepEqual(mostPlayedSuit(history), { suit: 'glow', count: 3 });
  const line = readsYouLine(history, 'Vex');
  assert.match(line, /READS YOU: 3× Glow/);
  assert.match(line, /brings Fang/);
});

check('rival plan respects oxygen, intent telegraphs count + heaviest lane', () => {
  const rng = makeRng(42);
  const hand = buildDeck(rng).slice(0, 6);
  const plan = planRivalCommit(hand, 6, pressureForRound(2), ['glow', 'glow'], rng, 0.8);
  assert.ok(plan.cost <= 6 && plan.cost > 0);
  const total = plan.lanes.flat().length;
  const line = intentLine(plan, 'Vex');
  assert.match(line, new RegExp(`commits ${total} card`));
  assert.match(line, /heaviest at/);
  const predicted = predictRivalTotals(plan, 5);
  assert.equal(predicted.length, 3);
  assert.ok(predicted.every((n) => n >= 0));
});

// ---- hint search ---------------------------------------------------------------
check('hint search picks the winning trench and respects oxygen', () => {
  // Predicted rival: strong at shelf (14), weak at hadal (3). Hand can win
  // hadal cheaply; dumping into shelf still loses, so hint must go hadal.
  const hand = [card('fang-8'), card('glow-4'), card('shell-3')]; // 7, 4, 3
  const hint = searchHint(hand, 3, [14, 12, 3], ['current', 'shell', 'fang'], 'fang');
  assert.ok(hint, 'hint exists');
  assert.ok(hint.cost <= 3);
  assert.equal(hint.focusLane, 2, `banner: ${hint.banner}`);
  assert.match(hint.banner, /Hadal Floor/);
  assert.match(hint.banner, /you take it/);
  assert.ok(hint.projected[2].mine > hint.projected[2].theirs);
  // COUNTER badge: Shell counters Fang, so shell-3 (index 2) is badged.
  assert.ok(hint.counterIndexes.has(2));
  assert.ok(hint.hintCardIndexes.size >= 1);
});

check('hint accounts for already-committed cards in projections', () => {
  const hand = [card('glow-11')]; // royal 8, cost 3
  const existing = [[card('glow-6'), card('glow-3')], [], []]; // 5+3, School
  const hint = searchHint(hand, 3, [13, 5, 5], ['glow', 'current', 'shell'], null, { existing });
  // Combined: values 16 + School trio 4 + pressure 3 = 23 vs predicted 13.
  assert.equal(hint.projected[0].mine, 23);
  assert.match(hint.banner, /23 vs predicted 13/);
});

// ---- campaign -------------------------------------------------------------------
check('campaign ramp is monotonic: life, skill, royals all rise', () => {
  assert.equal(RIVALS.length, 4);
  for (let i = 1; i < RIVALS.length; i++) {
    assert.ok(RIVALS[i].life > RIVALS[i - 1].life, `life ${i}`);
    assert.ok(RIVALS[i].skill > RIVALS[i - 1].skill, `skill ${i}`);
    assert.ok(RIVALS[i].royalBoost >= RIVALS[i - 1].royalBoost, `royals ${i}`);
  }
  const easy = rivalStats(RIVALS[3], 'easy');
  const hard = rivalStats(RIVALS[3], 'hard');
  assert.ok(hard.life > easy.life && hard.skill > easy.skill);
});

check('stars and boons: real effects on the run', () => {
  assert.equal(starsForWin(30, 30), 3);
  assert.equal(starsForWin(15, 30), 2);
  assert.equal(starsForWin(4, 30), 1);
  assert.equal(starsForWin(0, 30), 0);
  const run = freshRun();
  run.life = 20;
  for (const boon of BOONS) boon.apply(run);
  assert.ok(run.maxLife > 30 && run.oxygenBonus === 1 && run.handSize === 7);
  assert.ok(run.counterBonus === 3 && run.damageCap === 11);
  const draft = draftBoons(makeRng(9));
  assert.equal(draft.length, 3);
  assert.equal(new Set(draft.map((b) => b.id)).size, 3);
});

check('decks build at 48 and favoured-suit bias adds counter cards', () => {
  assert.equal(buildDeck(makeRng(1)).length, 48);
  const biased = buildDeck(makeRng(1), 'fang', 2);
  assert.ok(biased.length > 48);
  assert.ok(biased.filter((c) => c.suit === 'fang').length > 12);
});

console.log(`\n${passed} checks passed — ABYSSAL LEDGER engine is sound.`);
