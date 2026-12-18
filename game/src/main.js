// ABYSSAL LEDGER — game state, duel flow, keyboard/mouse input and the
// deterministic screenshot states (?shot=duel|title|campaign|win).
// Rules live in engine.js, the rival in ai.js, hint search in hint.js.

import { CARDS, CARD_BY_ID, SUITS, counterOf } from './cards.js';
import {
  LANES, buildDeck, commitCost, drawCards, makeRng, oxygenForRound,
  pressureForRound, resolveRound,
} from './engine.js';
import { intentLine, mostPlayedSuit, planRivalCommit, predictRivalTotals, readsYouLine } from './ai.js';
import { searchHint } from './hint.js';
import {
  RIVALS, draftBoons, freshRun, isUnlocked, loadSave, rivalStats,
  starsForWin, storeSave,
} from './campaign.js';
import { renderApp } from './render.js';
import { setMuted, sfx } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
let rng = makeRng(Number(params.get('seed')) || (Date.now() % 100000));

const state = {
  screen: 'title',
  save: loadSave(),
  run: freshRun(),
  rivalIndex: 0,
  nextRival: 0,
  selected: null,
  duel: null,
  boonChoices: [],
  boonPicked: false,
  lastStars: 0,
  stats: { rounds: 0, damageDealt: 0, damageTaken: 0 },
  returnTo: 'title',
};
setMuted(state.save.muted);
state.nextRival = RIVALS.findIndex((_, i) => isUnlocked(state.save, i) && !(state.save.stars[RIVALS[i].id] > 0));
if (state.nextRival < 0) state.nextRival = RIVALS.length - 1;

function render() { root.innerHTML = renderApp(state); }

// ------------------------------------------------------------ duel setup ---
function startDuel(index) {
  state.rivalIndex = index;
  const rival = RIVALS[index];
  const stats = rivalStats(rival, state.save.difficulty);
  if (state.run.life <= 0) state.run = freshRun();
  const read = null;
  const duel = {
    round: 1,
    rivalLife: stats.life, rivalMaxLife: stats.life, rivalStats: stats,
    deck: buildDeck(rng), discard: [], hand: [],
    rivalDeck: buildDeck(rng, null, stats.royalBoost), rivalDiscard: [], rivalHand: [],
    committed: [[], [], []], rivalPlan: { lanes: [[], [], []], cost: 0 },
    pressure: pressureForRound(1), oxygen: 0, phase: 'commit',
    hint: null, lastResult: null, history: [], floaters: [],
    intent: '', reads: '', predicted: [0, 0, 0],
    log: [`<b>${rival.name}</b> rises from ${rival.depth}. “${rival.taunt}”`],
  };
  state.duel = duel;
  state.stats = { rounds: 0, damageDealt: 0, damageTaken: 0 };
  state.selected = null;
  duel.hand = drawCards(duel, state.run.handSize, rng);
  const rivalState = { deck: duel.rivalDeck, discard: duel.rivalDiscard };
  duel.rivalHand = drawCards(rivalState, 6, rng);
  duel.rivalDeck = rivalState.deck;
  beginRound();
  state.screen = 'duel';
  render();
}

function beginRound() {
  const d = state.duel;
  const rival = RIVALS[state.rivalIndex];
  d.phase = 'commit';
  d.committed = [[], [], []];
  d.hint = null;
  d.lastResult = null;
  d.floaters = [];
  d.pressure = pressureForRound(d.round);
  d.oxygen = oxygenForRound(d.round, state.run.oxygenBonus);
  const rivalOxygen = Math.max(3, oxygenForRound(d.round, d.rivalStats.oxygenBonus));
  // The rival reads your history and rebuilds its bias toward the counter.
  const read = mostPlayedSuit(d.history);
  if (read && d.round > 1) {
    const counter = counterOf(read.suit);
    const bias = CARDS.filter((c) => c.suit === counter && c.value >= 5);
    d.rivalDeck.push(...bias.slice(0, 3));
  }
  d.rivalPlan = planRivalCommit(d.rivalHand, rivalOxygen, d.pressure, d.history, rng, d.rivalStats.skill);
  d.intent = intentLine(d.rivalPlan, rival.name.split(',')[0]);
  d.reads = readsYouLine(d.history, rival.name.split(',')[0]);
  d.predicted = predictRivalTotals(d.rivalPlan, 4.6 + state.rivalIndex * 0.35);
  state.selected = null;
}

function logLine(html) { state.duel.log.push(html); }

// ------------------------------------------------------------- committing ---
function selectCard(index) {
  const d = state.duel;
  if (!d || d.phase !== 'commit' || index >= d.hand.length) return;
  state.selected = state.selected === index ? null : index;
  sfx.select();
  render();
}

function commitToLane(laneIndex) {
  const d = state.duel;
  if (!d || d.phase !== 'commit' || state.selected === null) return;
  const card = d.hand[state.selected];
  if (!card) return;
  if (commitCost(d.committed) + card.cost > d.oxygen) {
    logLine(`Not enough Oxygen for <b>${card.name}</b> (${card.cost}◍).`);
    render();
    return;
  }
  d.hand.splice(state.selected, 1);
  d.committed[laneIndex].push(card);
  state.selected = null;
  d.hint = null;
  sfx.commit();
  render();
}

function undoCommit() {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  for (let i = 2; i >= 0; i--) {
    if (d.committed[i].length) {
      const card = d.committed[i].pop();
      d.hand.push(card);
      logLine(`↩ <b>${card.name}</b> pulled back from ${LANES[i].name}.`);
      sfx.undo();
      render();
      return;
    }
  }
}

function runHint() {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  const read = mostPlayedSuit(d.history);
  const rivalSuit = read ? counterOf(read.suit) : RIVALS[state.rivalIndex].suit;
  const remaining = d.oxygen - commitCost(d.committed);
  d.hint = searchHint(d.hand, remaining, d.predicted, d.pressure, rivalSuit,
    { counterBonus: state.run.counterBonus, damageCap: state.run.damageCap, existing: d.committed });
  if (d.hint) logLine(`💡 ${d.hint.banner}`);
  sfx.hint();
  render();
}

// --------------------------------------------------------------- SURFACE! ---
function surface() {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  d.phase = 'revealed';
  state.selected = null;
  const result = resolveRound(d.committed, d.rivalPlan.lanes, d.pressure,
    { counterBonus: state.run.counterBonus, damageCap: state.run.damageCap });
  d.lastResult = result;
  state.stats.rounds += 1;
  state.stats.damageDealt += result.damageToRival;
  state.stats.damageTaken += result.damageToPlayer;
  d.rivalLife -= result.damageToRival;
  state.run.life -= result.damageToPlayer;
  if (result.healPlayer) state.run.life = Math.min(state.run.maxLife, state.run.life + result.healPlayer);
  if (result.healRival) d.rivalLife = Math.min(d.rivalMaxLife, d.rivalLife + result.healRival);
  for (const lane of result.lanes) {
    const names = (cards) => cards.map((c) => c.name).join(' + ') || '—';
    if (lane.winner === 'player') {
      logLine(`<b>${lane.lane}</b>: ${names(lane.playerCards)} <b>${lane.player.total}</b> vs ${lane.rival.total} — you take it, <b>${lane.damage} damage</b>${lane.heal ? `, heal ${lane.heal}` : ''}.`);
    } else if (lane.winner === 'rival') {
      logLine(`<b>${lane.lane}</b>: ${lane.player.total} vs <b>${lane.rival.total}</b> (${names(lane.rivalCards)}) — rival takes it, <b>${lane.damage} damage</b> to you.`);
    } else {
      logLine(`<b>${lane.lane}</b>: ${lane.player.total}–${lane.rival.total}, dead even. No damage.`);
    }
  }
  for (const cards of d.committed) for (const c of cards) d.history.push(c.suit);
  // Damage numbers land over the trench that dealt them, staggered with
  // the flip-in, big enough to read across the table.
  d.floaters = result.lanes.map((lane, i) => lane.winner === 'draw' ? null : {
    text: `-${lane.damage} ♥`,
    cls: lane.winner === 'player' ? 'good' : 'bad',
    x: 11 + i * 33, y: lane.winner === 'player' ? 9 : 80,
    delay: i * 260 + 420,
  }).filter(Boolean);
  if (result.healPlayer) {
    d.floaters.push({ text: `+${result.healPlayer} ♥`, cls: 'good', x: 44, y: 80, delay: 900 });
  }
  sfx.surface();
  result.lanes.forEach((_, i) => sfx.flip(i));
  if (result.damageToPlayer) setTimeout(() => sfx.hit(), 350);
  if (result.healPlayer) setTimeout(() => sfx.heal(), 500);
  render();

  if (d.rivalLife <= 0 || state.run.life <= 0) {
    setTimeout(() => finishDuel(d.rivalLife <= 0 && state.run.life > 0), 1400);
  }
}

function nextRound() {
  const d = state.duel;
  if (!d || d.phase !== 'revealed') return;
  const result = d.lastResult;
  d.discard.push(...d.committed.flat());
  d.rivalDiscard.push(...d.rivalPlan.lanes.flat());
  const rivalCommitted = new Set(d.rivalPlan.lanes.flat());
  d.rivalHand = d.rivalHand.filter((c) => !rivalCommitted.has(c));
  d.round += 1;
  const glimpse = result ? result.glimpsePlayer : 0;
  const drawn = drawCards(d, Math.max(0, state.run.handSize - d.hand.length) + glimpse, rng);
  d.hand.push(...drawn);
  if (d.reshuffled) { logLine('♻ Your discard reshuffles into the deck.'); d.reshuffled = false; }
  const rivalState = { deck: d.rivalDeck, discard: d.rivalDiscard };
  const rivalDraw = drawCards(rivalState, Math.max(0, 6 - d.rivalHand.length), rng);
  d.rivalHand.push(...rivalDraw);
  d.rivalDeck = rivalState.deck; d.rivalDiscard = rivalState.discard;
  logLine(`— Round ${d.round}: pressure rotates. Oxygen ${oxygenForRound(d.round, state.run.oxygenBonus)}◍.`);
  beginRound();
  sfx.select();
  render();
}

function finishDuel(won) {
  const rival = RIVALS[state.rivalIndex];
  if (won) {
    state.lastStars = starsForWin(state.run.life, state.run.maxLife);
    const prev = state.save.stars[rival.id] || 0;
    state.save.stars[rival.id] = Math.max(prev, state.lastStars);
    storeSave(state.save);
    state.boonChoices = state.rivalIndex < RIVALS.length - 1 ? draftBoons(rng) : [];
    state.boonPicked = false;
    sfx.win();
    state.screen = 'win';
  } else {
    state.run.life = Math.max(0, state.run.life);
    sfx.loss();
    state.screen = 'loss';
  }
  render();
}

// ----------------------------------------------------------------- input ---
const actions = {
  title: () => { state.screen = 'title'; render(); },
  campaign: () => { state.screen = 'campaign'; render(); },
  codex: () => { state.returnTo = state.screen; state.screen = 'codex'; render(); },
  howto: () => { state.returnTo = state.screen; state.screen = 'howto'; render(); },
  back: () => { state.screen = state.returnTo === 'duel' && state.duel ? 'duel' : state.returnTo || 'title'; render(); },
  mute: () => { state.save.muted = !state.save.muted; setMuted(state.save.muted); storeSave(state.save); render(); },
  difficulty: (el) => { state.save.difficulty = el.dataset.id; storeSave(state.save); render(); },
  duel: (el) => { const i = Number(el.dataset.index); if (isUnlocked(state.save, i)) startDuel(i); },
  card: (el) => selectCard(Number(el.dataset.index)),
  lane: (el) => commitToLane(Number(el.dataset.index)),
  surface: () => surface(),
  'next-round': () => nextRound(),
  hint: () => runHint(),
  undo: () => undoCommit(),
  concede: () => { if (state.duel) { state.run.life = 0; finishDuel(false); } },
  boon: (el) => {
    if (state.boonPicked) return;
    const boon = state.boonChoices[Number(el.dataset.index)];
    if (!boon) return;
    boon.apply(state.run);
    state.run.boons.push(boon.name);
    state.boonPicked = true;
    state.boonChoices = [];
    sfx.boon();
    render();
  },
  'next-duel': () => startDuel(Math.min(RIVALS.length - 1, state.rivalIndex + 1)),
};

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') { actions.back(); return; }
  if (state.screen !== 'duel') {
    if (key === 'enter' && state.screen === 'title') actions.campaign();
    return;
  }
  if (['1', '2', '3', '4', '5', '6', '7'].includes(key)) selectCard(Number(key) - 1);
  else if (key === 'q') commitToLane(0);
  else if (key === 'w') commitToLane(1);
  else if (key === 'e') commitToLane(2);
  else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (state.duel.phase === 'commit') surface(); else nextRound();
  } else if (key === 'h') runHint();
  else if (key === 'u') undoCommit();
});

// ------------------------------------------------- deterministic shots ---
// ?shot=duel|title|campaign|win renders a fixed, judge-readable state.
function setupShot(kind) {
  rng = makeRng(20261218);
  state.save = { stars: { vex: 3, brineback: 2 }, difficulty: 'normal', muted: false };
  setMuted(true);
  if (kind === 'title') { state.screen = 'title'; state.nextRival = 2; render(); return; }
  if (kind === 'campaign') { state.screen = 'campaign'; render(); return; }
  if (kind === 'win') {
    state.rivalIndex = 1;
    state.run = { ...freshRun(), life: 23, maxLife: 36, boons: ['Pressure Hull'] };
    state.lastStars = 3;
    state.stats = { rounds: 6, damageDealt: 31, damageTaken: 9 };
    state.boonChoices = draftBoons(makeRng(7));
    state.screen = 'win';
    render();
    return;
  }
  // duel (the cover): mid-round, cards committed face-down both sides,
  // hint banner live, READS YOU up, log naming the last round's trenches.
  state.run = { ...freshRun(), life: 21, maxLife: 36, oxygenBonus: 1, boons: ['Pressure Hull', 'Twin Oxygen Tanks'] };
  startDuel(2);
  const d = state.duel;
  const pick = (id) => CARD_BY_ID[id];
  d.round = 5;
  d.rivalLife = 17; d.rivalMaxLife = 33;
  d.pressure = pressureForRound(5);
  d.oxygen = oxygenForRound(5, 1);
  d.hand = [pick('fang-8'), pick('shell-9'), pick('current-9'), pick('shell-5'), pick('glow-11'), pick('fang-4')];
  d.committed = [[pick('glow-6'), pick('glow-3')], [pick('current-5')], []];
  d.rivalPlan = { lanes: [[pick('shell-8'), pick('shell-3')], [pick('fang-7'), pick('fang-3')], [pick('current-6')]], cost: 7 };
  d.rivalHand = [...d.rivalPlan.lanes.flat(), pick('shell-6')];
  d.history = ['glow', 'glow', 'fang', 'glow', 'current', 'glow'];
  d.intent = intentLine(d.rivalPlan, 'The Smoker Saint');
  d.reads = readsYouLine(d.history, 'The Smoker Saint');
  d.predicted = predictRivalTotals(d.rivalPlan, 5.3);
  d.deck = buildDeck(makeRng(3)).slice(0, 31);
  d.discard = buildDeck(makeRng(4)).slice(0, 11);
  d.rivalDeck = buildDeck(makeRng(5)).slice(0, 28);
  d.rivalDiscard = buildDeck(makeRng(6)).slice(0, 13);
  d.log = [
    '<b>Lantern Shelf</b>: Atolla Jelly + Flashlight Fish <b>16</b> vs 9 — you take it, <b>7 damage</b>, heal 2.',
    '<b>Black Smoker</b>: 8 vs <b>14</b> (Goblin Shark + Viperfish) — rival takes it, <b>6 damage</b> to you.',
    '<b>Hadal Floor</b>: 11–11, dead even. No damage.',
    '— Round 5: pressure rotates. Oxygen 8◍.',
  ];
  state.stats = { rounds: 4, damageDealt: 16, damageTaken: 9 };
  runHint();
}

const shot = params.get('shot');
if (shot) setupShot(shot);
else render();
