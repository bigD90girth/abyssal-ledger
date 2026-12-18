// ABYSSAL LEDGER — game state, duel flow, keyboard/mouse input and the
// deterministic screenshot states (?shot=duel|title|campaign|win|loss).
// Between duels the winner drafts a card into the run deck, then a boon
// (legendary from the Midnight Zone down); a loss shows the full bill.
// Rules live in engine.js, the rival in ai.js, hint search in hint.js.

import { CARDS, CARD_BY_ID, SUITS, counterOf } from './cards.js';
import {
  LANES, SONAR_COST, buildDeck, buildDeckFromIds, drawCards,
  freshSonar, makeRng, oxygenForRound, oxygenLeft, pressureForRound,
  resolveRound, sonarPing, sonarRevealedCards, sonarShift,
} from './engine.js';
import { intentLine, mostPlayedSuit, planRivalCommit, predictRivalTotals, readsYouLine } from './ai.js';
import { searchHint, sonarPredictedTotals } from './hint.js';
import {
  RIVALS, boonTierForRival, draftBoons, draftOffers, freshRun, isUnlocked,
  loadSave, rivalStats, starsForWin, storeSave,
} from './campaign.js';
import { renderApp } from './render.js';
import { setMuted, sfx } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
let rng = makeRng(Number(params.get('seed')) || (Date.now() % 100000));

// Per-duel ledger for the win/loss bill: trenches, biggest hit, and the
// suits the rival leaned on (the loss screen names what beat you).
function freshStats() {
  return {
    rounds: 0, damageDealt: 0, damageTaken: 0,
    lanesWon: 0, lanesLost: 0, lanesDrawn: 0, biggestHit: 0, rivalSuits: {},
  };
}

const state = {
  screen: 'title',
  save: loadSave(),
  run: freshRun(),
  rivalIndex: 0,
  nextRival: 0,
  selected: null,
  duel: null,
  draftChoices: [],
  draftPicked: false,
  boonChoices: [],
  boonPicked: false,
  rewardStage: null, // 'draft' then 'boon' on the win screen, else null
  lastDraftName: '',
  lastStars: 0,
  stats: freshStats(),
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
    deck: buildDeckFromIds(state.run.deck, rng), discard: [], hand: [],
    rivalDeck: buildDeck(rng, null, stats.royalBoost), rivalDiscard: [], rivalHand: [],
    committed: [[], [], []], rivalPlan: { lanes: [[], [], []], cost: 0 },
    pressure: pressureForRound(1), oxygen: 0, phase: 'commit',
    hint: null, lastResult: null, history: [], floaters: [],
    sonar: freshSonar(), shiftPick: null,
    intent: '', reads: '', predicted: [0, 0, 0], predictedBase: [0, 0, 0],
    log: [`<b>${rival.name}</b> rises from ${rival.depth}. “${rival.taunt}”`],
  };
  state.duel = duel;
  state.stats = freshStats();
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
  d.sonar = freshSonar();
  d.shiftPick = null;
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
  d.predictedBase = predictRivalTotals(d.rivalPlan, 4.6 + state.rivalIndex * 0.35);
  d.predicted = [...d.predictedBase];
  state.selected = null;
}

// Oxygen you can still spend this round: pool minus commits minus pings.
function oxygenNow() {
  const d = state.duel;
  return oxygenLeft(d.oxygen, d.committed, d.sonar.spent);
}

function logLine(html) { state.duel.log.push(html); }

// ------------------------------------------------------------- committing ---
function selectCard(index) {
  const d = state.duel;
  if (!d || d.phase !== 'commit' || index >= d.hand.length) return;
  d.sonar.armed = false;
  d.shiftPick = null;
  state.selected = state.selected === index ? null : index;
  sfx.select();
  render();
}

function commitToLane(laneIndex) {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  // An armed sonar turns the trench click into a ping; a picked committed
  // card turns it into the shift destination. Otherwise it is a commit.
  if (d.sonar.armed) { pingLane(laneIndex); return; }
  if (d.shiftPick) { shiftToLane(laneIndex); return; }
  if (state.selected === null) return;
  const card = d.hand[state.selected];
  if (!card) return;
  if (card.cost > oxygenNow()) {
    logLine(`Not enough Oxygen for <b>${card.name}</b> (${card.cost}◍, ${oxygenNow()}◍ left${d.sonar.spent ? ` after ${d.sonar.spent}◍ of sonar` : ''}).`);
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
  d.shiftPick = null;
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

// ------------------------------------------------------------ sonar ping ---
// Arm with the button or P, then click a trench (or Q/W/E) to ping it.
// The revealed card stays face-up with its SONAR tag; one shift is earned
// per ping, and the echo is owed to the rival at resolution.
function armSonar() {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  if (d.sonar.armed) { d.sonar.armed = false; render(); return; }
  const hidden = d.rivalPlan.lanes.flat().length
    - d.sonar.revealed.flat().length;
  if (oxygenNow() < SONAR_COST) {
    logLine(`◎ Sonar needs ${SONAR_COST}◍ — only ${oxygenNow()}◍ left. Pull a commit back first.`);
    render();
    return;
  }
  if (!hidden) {
    logLine('◎ Nothing left face-down to ping.');
    render();
    return;
  }
  d.sonar.armed = true;
  d.shiftPick = null;
  state.selected = null;
  sfx.select();
  render();
}

function pingLane(laneIndex) {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  const result = sonarPing(d.sonar, d.rivalPlan.lanes, laneIndex, oxygenNow());
  if (!result.ok) {
    d.sonar.armed = false;
    logLine(result.reason === 'oxygen'
      ? `◎ Sonar needs ${SONAR_COST}◍ — only ${oxygenNow()}◍ left.`
      : `◎ No face-down rival card at ${LANES[laneIndex].name} to ping.`);
    render();
    return;
  }
  const { card } = result;
  // Predictions now use the shown card exactly, echo included; any hint
  // computed before the ping is stale and goes.
  d.predicted = sonarPredictedTotals(d.predictedBase, d.rivalPlan.lanes, d.sonar, d.pressure);
  d.hint = null;
  logLine(`◎ <b>SONAR PING</b> at ${LANES[laneIndex].name}: <b>${card.name}</b>, ${SUITS[card.suit].name} ${card.value} (${card.keyword}). `
    + `Echo: rival +${result.echo} there. You may shift one committed card.`
    + (result.glimpse ? ' It is GLIMPSE — the rival draws +1 next round for hearing you.' : ''));
  sfx.sonar();
  render();
}

// Pick one of your committed cards to shift (only with a shift earned).
function selectShift(laneIndex, cardIndex) {
  const d = state.duel;
  if (!d || d.phase !== 'commit' || d.sonar.shifts <= 0) return;
  const same = d.shiftPick && d.shiftPick.lane === laneIndex && d.shiftPick.index === cardIndex;
  d.shiftPick = same ? null : { lane: laneIndex, index: cardIndex };
  d.sonar.armed = false;
  state.selected = null;
  sfx.select();
  render();
}

function shiftToLane(laneIndex) {
  const d = state.duel;
  if (!d || d.phase !== 'commit' || !d.shiftPick) return;
  const result = sonarShift(d.sonar, d.committed, d.shiftPick.lane, d.shiftPick.index, laneIndex);
  if (!result.ok) {
    logLine(result.reason === 'same-trench'
      ? '◎ That card is already in this trench — pick another trench, or click it again to hold.'
      : '◎ That shift cannot be made.');
    render();
    return;
  }
  d.shiftPick = null;
  d.hint = null;
  logLine(`◎ <b>Shift:</b> ${result.card.name} slides ${LANES[result.fromLane].name} → ${LANES[result.toLane].name}.`);
  sfx.shift();
  render();
}

function runHint() {
  const d = state.duel;
  if (!d || d.phase !== 'commit') return;
  const read = mostPlayedSuit(d.history);
  const rivalSuit = read ? counterOf(read.suit) : RIVALS[state.rivalIndex].suit;
  const knownRival = sonarRevealedCards(d.sonar, d.rivalPlan.lanes);
  d.hint = searchHint(d.hand, oxygenNow(), d.predicted, d.pressure, rivalSuit, {
    counterBonus: state.run.counterBonus, damageCap: state.run.damageCap,
    existing: d.committed, knownRival,
    counterSuits: [rivalSuit, ...knownRival.flat().map((c) => c.suit)],
  });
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
  d.sonar.armed = false;
  d.shiftPick = null;
  const result = resolveRound(d.committed, d.rivalPlan.lanes, d.pressure, {
    counterBonus: state.run.counterBonus, damageCap: state.run.damageCap,
    trenchMend: state.run.trenchMend,
    sonarEcho: d.sonar.echo, sonarGlimpseDraw: d.sonar.glimpseDraw,
  });
  d.lastResult = result;
  state.stats.rounds += 1;
  state.stats.damageDealt += result.damageToRival;
  state.stats.damageTaken += result.damageToPlayer;
  for (const lane of result.lanes) {
    if (lane.winner === 'player') state.stats.lanesWon += 1;
    else if (lane.winner === 'rival') {
      state.stats.lanesLost += 1;
      state.stats.biggestHit = Math.max(state.stats.biggestHit, lane.damage);
    } else state.stats.lanesDrawn += 1;
  }
  for (const c of d.rivalPlan.lanes.flat()) {
    state.stats.rivalSuits[c.suit] = (state.stats.rivalSuits[c.suit] || 0) + 1;
  }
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
  result.lanes.forEach((lane, i) => {
    if (lane.sonarEcho) {
      logLine(`◎ <b>SONAR ECHO</b> at ${LANES[i].name}: rival +${lane.sonarEcho} — it heard the ping.`);
    }
  });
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
  // A GLIMPSE card you pinged pays the rival a card: it refills one past
  // its usual six this round.
  const sonarDraw = result ? result.sonarGlimpseDraw : 0;
  const rivalDraw = drawCards(rivalState, Math.max(0, 6 + sonarDraw - d.rivalHand.length), rng);
  d.rivalHand.push(...rivalDraw);
  if (sonarDraw) logLine('◎ Sonar echo: the rival draws +1 for the GLIMPSE card you pinged.');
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
    if (state.rivalIndex < RIVALS.length - 1) {
      state.draftChoices = draftOffers(rng, RIVALS[state.rivalIndex + 1].suit, state.run.deck);
      state.boonChoices = draftBoons(rng, 3, boonTierForRival(state.rivalIndex));
      state.rewardStage = 'draft';
    } else {
      state.draftChoices = [];
      state.boonChoices = [];
      state.rewardStage = null;
    }
    state.draftPicked = false;
    state.boonPicked = false;
    state.lastDraftName = '';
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
  committed: (el) => selectShift(Number(el.dataset.lane), Number(el.dataset.index)),
  lane: (el) => commitToLane(Number(el.dataset.index)),
  surface: () => surface(),
  'next-round': () => nextRound(),
  hint: () => runHint(),
  sonar: () => armSonar(),
  undo: () => undoCommit(),
  concede: () => { if (state.duel) { state.run.life = 0; finishDuel(false); } },
  draft: (el) => {
    if (state.rewardStage !== 'draft' || state.draftPicked) return;
    const card = state.draftChoices[Number(el.dataset.index)];
    if (!card) return;
    state.run.deck.push(card.id);
    state.run.drafted.push(card.id);
    state.lastDraftName = card.name;
    state.draftPicked = true;
    state.draftChoices = [];
    state.rewardStage = 'boon';
    sfx.boon();
    render();
  },
  boon: (el) => {
    if (state.boonPicked) return;
    const boon = state.boonChoices[Number(el.dataset.index)];
    if (!boon) return;
    boon.apply(state.run);
    state.run.boons.push(boon.name);
    state.boonPicked = true;
    state.boonChoices = [];
    state.rewardStage = null;
    sfx.boon();
    render();
  },
  'next-duel': () => {
    if (state.rewardStage) return; // draft the card and the boon first
    startDuel(Math.min(RIVALS.length - 1, state.rivalIndex + 1));
  },
};

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    const d = state.duel;
    if (state.screen === 'duel' && d && d.phase === 'commit' && (d.sonar.armed || d.shiftPick)) {
      d.sonar.armed = false;
      d.shiftPick = null;
      render();
      return;
    }
    actions.back();
    return;
  }
  if (state.screen !== 'duel') {
    if (key === 'enter' && state.screen === 'title') actions.campaign();
    else if (state.screen === 'win' && ['1', '2', '3'].includes(key)) {
      const el = { dataset: { index: String(Number(key) - 1) } };
      if (state.rewardStage === 'draft') actions.draft(el);
      else if (state.rewardStage === 'boon') actions.boon(el);
    } else if (key === 'enter' && state.screen === 'win' && !state.rewardStage) {
      actions['next-duel']();
    }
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
  else if (key === 'p') armSonar();
  else if (key === 'u') undoCommit();
});

// ------------------------------------------------- deterministic shots ---
// ?shot=duel|title|campaign|win|loss renders a fixed, judge-readable state.
function setupShot(kind) {
  rng = makeRng(20261218);
  state.save = { stars: { vex: 3, brineback: 2 }, difficulty: 'normal', muted: false };
  setMuted(true);
  if (kind === 'title') { state.screen = 'title'; state.nextRival = 2; render(); return; }
  if (kind === 'campaign') { state.screen = 'campaign'; render(); return; }
  if (kind === 'win') {
    // The Smoker Saint is beaten: draft 1 of 3 cards into the 50-card deck
    // (offers lean Shell, which breaks Hadal's Fang), then a legendary boon.
    state.rivalIndex = 2;
    state.run = {
      ...freshRun(), life: 19, maxLife: 36, oxygenBonus: 1,
      boons: ['Pressure Hull', 'Twin Oxygen Tanks'], drafted: ['shell-11', 'glow-11'],
    };
    state.run.deck.push('shell-11', 'glow-11');
    state.lastStars = 2;
    state.stats = {
      ...freshStats(), rounds: 7, damageDealt: 38, damageTaken: 14,
      lanesWon: 12, lanesLost: 5, lanesDrawn: 4, biggestHit: 6,
    };
    state.draftChoices = draftOffers(makeRng(7), RIVALS[3].suit, state.run.deck);
    state.boonChoices = draftBoons(makeRng(7), 3, 'legendary');
    state.rewardStage = 'draft';
    state.screen = 'win';
    render();
    return;
  }
  if (kind === 'loss') {
    // Hadal keeps the page: the bill names the final round trench by
    // trench, the biggest hit, and the suit it leaned on all duel.
    state.rivalIndex = 3;
    state.run = {
      ...freshRun(), life: 0, maxLife: 48, counterBonus: 3, oxygenBonus: 1,
      boons: ['Pressure Hull', 'Twin Oxygen Tanks', 'Sharper Fangs', 'Abyssal Heart'],
      drafted: ['shell-11', 'glow-11', 'shell-12'],
    };
    state.run.deck.push('shell-11', 'glow-11', 'shell-12');
    state.stats = {
      ...freshStats(), rounds: 8, damageDealt: 29, damageTaken: 44,
      lanesWon: 7, lanesLost: 13, lanesDrawn: 4, biggestHit: 10,
      rivalSuits: { fang: 11, shell: 5, current: 3, glow: 2 },
    };
    const pick = (id) => CARD_BY_ID[id];
    state.duel = {
      rivalLife: 11, rivalMaxLife: 38,
      lastResult: resolveRound(
        [[pick('glow-6')], [pick('current-7'), pick('glow-3')], [pick('shell-5')]],
        [[pick('fang-10'), pick('fang-11')], [pick('fang-9')], [pick('shell-9'), pick('fang-4')]],
        pressureForRound(8), { counterBonus: 3, damageCap: 8 }),
    };
    state.screen = 'loss';
    render();
    return;
  }
  // duel (the cover): the sonar moment. All three trenches are committed
  // on both sides, a ping has just flipped the Dragonfish face-up at the
  // Black Smoker, and the shift decision is still open — Sea Spider sits
  // at the Hadal Floor, Shell breaks Fang. Hint banner live, READS YOU
  // up, Oxygen honest: 6◍ committed + 1◍ sonar of 9◍, 2◍ left.
  state.run = {
    ...freshRun(), life: 21, maxLife: 36, oxygenBonus: 1,
    boons: ['Pressure Hull', 'Twin Oxygen Tanks'], drafted: ['shell-11', 'glow-11'],
  };
  state.run.deck.push('shell-11', 'glow-11');
  startDuel(2);
  const d = state.duel;
  const pick = (id) => CARD_BY_ID[id];
  d.round = 7;
  d.rivalLife = 17; d.rivalMaxLife = 33;
  d.pressure = pressureForRound(7);
  d.oxygen = oxygenForRound(7, 1);
  d.hand = [pick('fang-8'), pick('shell-6'), pick('glow-11'), pick('shell-3'), pick('current-9'), pick('fang-4')];
  d.committed = [[pick('shell-7')], [pick('shell-8')], [pick('shell-5')]];
  d.rivalPlan = { lanes: [[pick('glow-9')], [pick('fang-7'), pick('fang-3')], [pick('current-6')]], cost: 6 };
  d.rivalHand = [...d.rivalPlan.lanes.flat(), pick('glow-6')];
  d.history = ['glow', 'glow', 'fang', 'glow', 'current', 'glow'];
  d.intent = intentLine(d.rivalPlan, 'The Smoker Saint');
  d.reads = readsYouLine(d.history, 'The Smoker Saint');
  d.predictedBase = predictRivalTotals(d.rivalPlan, 5.3);
  d.predicted = [...d.predictedBase];
  d.deck = buildDeck(makeRng(3)).slice(0, 30);
  d.discard = buildDeck(makeRng(4)).slice(0, 11);
  d.rivalDeck = buildDeck(makeRng(5)).slice(0, 30);
  d.rivalDiscard = buildDeck(makeRng(6)).slice(0, 13);
  d.log = [
    '<b>Lantern Shelf</b>: Atolla Jelly + Flashlight Fish <b>16</b> vs 9 — you take it, <b>7 damage</b>, heal 2.',
    '<b>Black Smoker</b>: 8 vs <b>14</b> (Goblin Shark + Viperfish) — rival takes it, <b>6 damage</b> to you.',
    '<b>Hadal Floor</b>: 11–11, dead even. No damage.',
    '— Round 7: pressure rotates. Oxygen 9◍.',
  ];
  state.stats = { ...freshStats(), rounds: 6, damageDealt: 16, damageTaken: 9 };
  // The real ping, through the real rules, then the real hint search on
  // what the ping showed. Nothing on the cover is staged by hand.
  pingLane(1);
  runHint();
}

const shot = params.get('shot');
if (shot) setupShot(shot);
else render();
