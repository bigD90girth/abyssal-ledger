// ABYSSAL LEDGER — DOM rendering: title, campaign/codex, the duel table
// (three trenches, face-down commits, counter wheel, combo panel, hint
// banner, battle log), boon draft and win/loss screens. Pure string
// builders; main.js owns state and input.

import { CARDS, SUITS, SUIT_ORDER, KEYWORDS, creatureSvg, counters } from './cards.js';
import { LANES, COMBO_PANEL, scoreLane } from './engine.js';
import { RIVALS, DIFFICULTIES, rivalStats, isUnlocked } from './campaign.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const stars = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

// Trench backdrop: rock walls, coral fans, vent chimneys, drifting glow
// creatures and marine snow — the frame is never empty water.
export function backgroundHtml() {
  const snow = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 173) % 1280, y = (i * 97) % 800, r = 1 + (i % 3) * 0.7;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#c8f6ff" opacity="${0.12 + (i % 5) * 0.05}"/>`;
  }).join('');
  const coral = (x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${color}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8">
    <path d="M0 0 V-46 M0 -24 L-22 -44 M0 -30 L20 -52 M-22 -44 L-34 -60 M20 -52 L34 -66"/></g>`;
  return `<svg class="bg" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#07303c"/><stop offset=".55" stop-color="#04222e"/><stop offset="1" stop-color="#02141d"/>
    </linearGradient>
    <radialGradient id="glowA"><stop offset="0" stop-color="#2ee6d6" stop-opacity=".34"/><stop offset="1" stop-color="#2ee6d6" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowB"><stop offset="0" stop-color="#ffb84d" stop-opacity=".3"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
    <rect width="1280" height="800" fill="url(#sea)"/>
    <ellipse cx="240" cy="150" rx="380" ry="220" fill="url(#glowA)"/>
    <ellipse cx="1080" cy="620" rx="420" ry="260" fill="url(#glowB)"/>
    <path d="M0 800 L0 520 L90 610 L150 540 L230 660 L300 800Z" fill="#031a24"/>
    <path d="M1280 800 L1280 470 L1180 580 L1110 500 L1030 650 L960 800Z" fill="#031a24"/>
    <path d="M0 0 L1280 0 L1280 54 L980 30 L700 66 L420 26 L160 58 L0 34Z" fill="#02141d" opacity=".85"/>
    <path d="M330 800 L400 690 L470 800Z M820 800 L880 706 L950 800Z" fill="#04202c"/>
    <g opacity=".5" fill="#0a3644"><ellipse cx="150" cy="240" rx="90" ry="26"/><path d="M70 240 L30 214 L38 242 L30 268Z"/>
    <ellipse cx="1140" cy="180" rx="110" ry="30"/><path d="M1236 180 L1276 150 L1268 182 L1276 212Z"/></g>
    ${coral(70, 800, 1.5, '#ff7a5c')}${coral(1216, 800, 1.7, '#ffb84d')}${coral(180, 800, 1.1, '#3fe8e0')}
    ${coral(1106, 800, 1.2, '#ff7a5c')}${coral(640, 806, 1.0, '#8f7bff')}
    <g fill="#3fe8e0"><circle cx="120" cy="380" r="3"/><circle cx="160" cy="420" r="2.2"/><circle cx="1150" cy="360" r="3"/>
    <circle cx="1110" cy="410" r="2.2"/><circle cx="640" cy="96" r="2.6"/><circle cx="420" cy="70" r="2"/></g>
    ${snow}</svg>`;
}

// The counter wheel: Fang > Glow > Current > Shell > Fang, always on screen.
export function wheelHtml(size = 150) {
  const pos = { fang: [50, 16], glow: [84, 50], current: [50, 84], shell: [16, 50] };
  const nodes = SUIT_ORDER.map((suit) => {
    const s = SUITS[suit], [x, y] = pos[suit];
    return `<g><circle cx="${x}" cy="${y}" r="14.5" fill="${s.deep}" stroke="${s.color}" stroke-width="2.6"/>
      <text x="${x}" y="${y - 1}" text-anchor="middle" font-size="13" fill="${s.color}" font-weight="900">${s.glyph}</text>
      <text x="${x}" y="${y + 10}" text-anchor="middle" font-size="7.6" fill="#eafffb" font-weight="800">${s.name.toUpperCase()}</text></g>`;
  }).join('');
  const arrows = SUIT_ORDER.map((suit) => {
    const [x1, y1] = pos[suit], [x2, y2] = pos[SUITS[suit].counters];
    const mx = (x1 + x2) / 2 + (50 - (x1 + x2) / 2) * 0.34;
    const my = (y1 + y2) / 2 + (50 - (y1 + y2) / 2) * 0.34;
    return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" stroke="${SUITS[suit].color}" stroke-width="2.6" fill="none" marker-end="url(#arrow)" opacity=".95"/>`;
  }).join('');
  return `<div class="wheel" style="width:${size}px;height:${size}px" title="Counter wheel: Fang beats Glow, Glow beats Current, Current beats Shell, Shell beats Fang (+2)">
    <svg viewBox="0 0 100 100"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
    <path d="M0 0 L7 3.5 L0 7Z" fill="#eafffb"/></marker></defs>
    <circle cx="50" cy="50" r="47" fill="rgba(2,20,29,.72)" stroke="#155263" stroke-width="1.4"/>
    ${arrows}${nodes}<text x="50" y="54" text-anchor="middle" font-size="10.5" fill="#ffd76a" font-weight="900">+2</text></svg></div>`;
}

// One card face. Big value top-left, Oxygen cost top-right, creature art,
// name, keyword and effect text; suit colour is the border, royals gold.
export function cardHtml(card, opts = {}) {
  const s = SUITS[card.suit];
  const kw = KEYWORDS[card.keyword];
  const badges = [
    opts.hint ? '<span class="badge hint-badge">HINT</span>' : '',
    opts.counter ? '<span class="badge counter-badge">COUNTER</span>' : '',
    card.royal ? '<span class="badge royal-badge">ROYAL</span>' : '',
  ].join('');
  return `<div class="card ${opts.cls || ''} ${card.royal ? 'royal' : ''} ${opts.selected ? 'selected' : ''} ${opts.dim ? 'dim' : ''}"
    style="--suit:${s.color};--deep:${s.deep}" ${opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : ''}
    title="${esc(card.name)} — ${s.name} ${card.value}, cost ${card.cost} Oxygen. ${kw.name}: ${kw.text}">
    <div class="card-top"><span class="card-value">${card.value}</span>
      <span class="card-suit">${s.glyph} ${s.name}</span>
      <span class="card-cost" title="Oxygen cost">${card.cost}◍</span></div>
    <div class="card-art">${creatureSvg(card)}${badges}</div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-kw" style="color:${kw.color}">${kw.name}</div>
    <div class="card-text">${kw.text}</div>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
  </div>`;
}

export function cardBackHtml(cls = '') {
  return `<div class="card back ${cls}"><div class="back-mark">◍</div><div class="back-word">ABYSSAL<br>LEDGER</div></div>`;
}

function lifeBar(life, max, cls) {
  const pct = Math.max(0, Math.min(100, (life / max) * 100));
  return `<div class="life-wrap"><div class="life-num ${cls}">${Math.max(0, life)}<small>/${max}</small></div>
    <div class="life-bar"><i style="width:${pct}%"></i></div></div>`;
}

function topBar(state, right = '') {
  const d = state.duel;
  return `<header class="topbar">
    <div class="brand">◍ ABYSSAL LEDGER</div>
    <div class="topbar-mid">${d && state.screen === 'duel'
      ? `Duel ${state.rivalIndex + 1}/4 · ${esc(RIVALS[state.rivalIndex].name)} · Round ${d.round} · ${DIFFICULTIES[state.save.difficulty].name}`
      : 'a card duel of rival trenches · 48 illustrated deep-sea cards'}</div>
    <div class="topbar-btns">${right}
      <button data-action="campaign">Campaign</button>
      <button data-action="codex">Codex</button>
      <button data-action="howto">How to play</button>
      <button data-action="mute">${state.save.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
    </div></header>`;
}

// ---------------------------------------------------------------- title ---
export function titleHtml(state) {
  const fan = [CARDS[11], CARDS[17], CARDS[35], CARDS[41], CARDS[23]];
  const fanHtml = fan.map((c, i) =>
    `<div class="fan-card" style="transform:rotate(${(i - 2) * 11}deg) translateY(${Math.abs(i - 2) * 14}px)">${cardHtml(c)}</div>`).join('');
  const strip = RIVALS.map((r, i) => {
    const unlocked = isUnlocked(state.save, i);
    const st = state.save.stars[r.id] || 0;
    return `<button class="strip-rival ${unlocked ? '' : 'locked'}" data-action="duel" data-index="${i}" ${unlocked ? '' : 'disabled'}>
      <span class="strip-depth">${r.depth}</span><b>${unlocked ? esc(r.name) : '🔒 ' + esc(r.name)}</b>
      <span class="strip-stars">${stars(st)}</span></button>`;
  }).join('');
  return `${topBar(state)}<section class="title-screen">
    <div class="title-left">
      <div class="title-kicker">48 ILLUSTRATED DEEP-SEA CARDS · ROYAL LEVIATHANS · HINT SEARCH</div>
      <h1 class="logo">ABYSSAL<br><span>LEDGER</span></h1>
      <p class="tagline">Commit face-down in three trenches. Read the rival that reads you back.
      Then <b>SURFACE!</b> — counter wheel, combos and trench pressure settle every debt.</p>
      <div class="title-btns">
        <button class="big-btn primary" data-action="campaign">▶ Descend — Campaign</button>
        <button class="big-btn" data-action="duel" data-index="${state.nextRival}">Quick duel</button>
        <button class="big-btn" data-action="howto">How to play</button>
      </div>
      <div class="diff-row"><span>Difficulty</span>${Object.values(DIFFICULTIES).map((d) =>
        `<button class="diff ${state.save.difficulty === d.id ? 'on' : ''}" data-action="difficulty" data-id="${d.id}">${d.name}</button>`).join('')}
        <span class="keys-hint">Keys: 1–6 select · Q/W/E trench · Enter SURFACE · H hint · U undo</span></div>
      <div class="feature-chips">
        <span><b>3 trenches</b> face-down</span><span><b>Combos</b> School · Run · Royal Pair</span>
        <span><b>Pressure</b> rotates each round</span><span><b>Hint search</b> 4,096 lines</span>
        <span><b>4 leviathans</b> + boon draft</span><span><b>Codex</b> all 48 cards</span>
      </div>
    </div>
    <div class="title-right"><div class="fan">${fanHtml}</div>
      <div class="title-wheel">${wheelHtml(168)}<div class="wheel-caption">Fang &gt; Glow &gt; Current &gt; Shell &gt; Fang<br>countering card: <b>+2</b></div></div>
    </div>
    <div class="campaign-strip">${strip}</div>
  </section>`;
}

// ------------------------------------------------------------- campaign ---
export function codexGridHtml(compact = false) {
  const cells = CARDS.map((c) => {
    const s = SUITS[c.suit];
    return `<div class="codex-cell ${c.royal ? 'royal' : ''}" style="--suit:${s.color};--deep:${s.deep}"
      title="${esc(c.name)} — ${s.name} ${c.value}, ${c.cost}◍, ${c.keyword}: ${KEYWORDS[c.keyword].text}">
      <div class="codex-top"><b>${c.value}</b><span>${s.glyph}</span><i>${c.cost}◍</i></div>
      ${creatureSvg(c, 'codex-art')}
      <div class="codex-name">${esc(c.name)}</div>
      ${compact ? '' : `<div class="codex-kw">${c.keyword}</div>`}</div>`;
  }).join('');
  return `<div class="codex-grid ${compact ? 'compact' : ''}">${cells}</div>`;
}

export function campaignHtml(state) {
  const cards = RIVALS.map((r, i) => {
    const unlocked = isUnlocked(state.save, i);
    const stats = rivalStats(r, state.save.difficulty);
    const st = state.save.stars[r.id] || 0;
    const fakeCard = { ...CARDS.find((c) => c.suit === r.suit && c.royal), art: r.art, name: r.name };
    return `<div class="rival-card ${unlocked ? '' : 'locked'}">
      <div class="rival-depth">DUEL ${i + 1} · ${r.depth}</div>
      <div class="rival-art" style="--suit:${SUITS[r.suit].color};--deep:${SUITS[r.suit].deep}">${creatureSvg(fakeCard)}</div>
      <h3>${unlocked ? esc(r.name) : '🔒 ' + esc(r.name)}</h3>
      <div class="rival-title">${esc(r.title)}</div>
      <p class="rival-taunt">“${esc(r.taunt)}”</p>
      <div class="rival-stats"><span>♥ Life <b>${stats.life}</b></span><span>◍ Oxygen <b>${stats.oxygenBonus >= 0 ? '+' : ''}${stats.oxygenBonus}</b></span>
      <span>Skill <b>${Math.round(stats.skill * 100)}%</b></span></div>
      <div class="rival-stars">${stars(st)}</div>
      <button class="big-btn ${unlocked ? 'primary' : ''}" data-action="duel" data-index="${i}" ${unlocked ? '' : 'disabled'}>
        ${unlocked ? (st ? '↻ Duel again' : '▶ Duel') : 'Locked — beat the trench above'}</button>
    </div>`;
  }).join('');
  return `${topBar(state)}<section class="campaign-screen">
    <div class="screen-head"><h2>The Descent — four leviathans, rising water</h2>
      <div class="diff-row"><span>Difficulty</span>${Object.values(DIFFICULTIES).map((d) =>
        `<button class="diff ${state.save.difficulty === d.id ? 'on' : ''}" data-action="difficulty" data-id="${d.id}">${d.name}</button>`).join('')}
      <span class="run-line">Your ledger: ♥ ${state.run.life}/${state.run.maxLife} · boons ${state.run.boons.length ? state.run.boons.map(esc).join(', ') : 'none yet'}</span></div>
    </div>
    <div class="rival-row">${cards}</div>
    <div class="codex-head"><h3>Codex — all 48 cards</h3>
      <span>${SUIT_ORDER.map((s) => `<b style="color:${SUITS[s].color}">${SUITS[s].glyph} ${SUITS[s].name}</b> beats ${SUITS[SUITS[s].counters].name}`).join(' · ')}</span></div>
    ${codexGridHtml(true)}
  </section>`;
}

export function codexHtml(state) {
  return `${topBar(state)}<section class="campaign-screen">
    <div class="screen-head"><h2>Codex — 48 illustrated deep-sea cards</h2>
    <button class="big-btn" data-action="back">← Back (Esc)</button></div>
    <div class="codex-head"><span>${SUIT_ORDER.map((s) => `<b style="color:${SUITS[s].color}">${SUITS[s].glyph} ${SUITS[s].name}</b> — ${SUITS[s].blurb} (+2)`).join(' · ')}</span>
    <span>Gold frame = royal. Value top-left, Oxygen cost top-right.</span></div>
    ${codexGridHtml(false)}
  </section>`;
}

export function howtoHtml(state) {
  return `${topBar(state)}<section class="howto-screen">
    <h2>How the ledger settles</h2>
    <div class="howto-cols">
      <div class="panel"><h3>1 · Commit face-down</h3><p>Each round you hold 6 cards and a pool of
        <b>Oxygen ◍</b>. Click a card (or press 1–6), then click a trench (Q / W / E) to commit it
        face-down. Total cost cannot pass your Oxygen. <b>U</b> undoes the last commit.</p>
        <h3>2 · Read the rival</h3><p>Its intent is telegraphed — how many cards, which trench is
        heaviest — and it <b>READS YOU</b>: commit one suit often and it brings that suit's counter.</p></div>
      <div class="panel"><h3>3 · SURFACE!</h3><p>Press the big button (Enter). Cards flip, trench totals
        count values, counter +2s, combos and pressure. The trench winner deals the difference as
        damage (cap 8). Draw both Life totals to zero to win the duel.</p>
        <h3>Combos</h3>${COMBO_PANEL.map((c) => `<p><b>${c.name}</b> — ${c.text}</p>`).join('')}</div>
      <div class="panel"><h3>Keywords</h3>${Object.values(KEYWORDS).map((k) =>
        `<p><b style="color:${k.color}">${k.name}</b> — ${k.text}</p>`).join('')}
        <h3>Hint search</h3><p>Press <b>H</b>: every placement of your hand is evaluated against the
        predicted rival, the best line is named in a banner and badged HINT / COUNTER on your cards.</p></div>
    </div>
    <div class="howto-foot">${wheelHtml(150)}
      <div><p><b>Campaign:</b> four named leviathans, stars, locked trenches, a boon draft between duels,
      Easy / Normal / Hard. Pressure rotates each round — the favoured suit is written on every trench.</p>
      <button class="big-btn primary" data-action="campaign">▶ Descend</button>
      <button class="big-btn" data-action="back">← Back (Esc)</button></div>
    </div></section>`;
}

// ----------------------------------------------------------------- duel ---
function laneHtml(state, i) {
  const d = state.duel;
  const lane = LANES[i];
  const pressureSuit = d.pressure[i];
  const ps = SUITS[pressureSuit];
  const revealed = d.phase === 'revealed';
  const rivalCards = d.rivalPlan.lanes[i];
  const myCards = d.committed[i];
  const result = revealed && d.lastResult ? d.lastResult.lanes[i] : null;
  const myScore = scoreLane(myCards, revealed ? rivalCards : [], pressureSuit, { counterBonus: state.run.counterBonus });
  const rivalScore = revealed ? scoreLane(rivalCards, myCards, pressureSuit, {}) : null;
  const predicted = d.predicted ? d.predicted[i] : 0;
  const mini = (c, cls) => cardHtml(c, { cls: `mini ${cls}` });
  const rivalRow = rivalCards.length
    ? rivalCards.map((c) => revealed ? mini(c, 'flip-in') : cardBackHtml('mini')).join('')
    : '<div class="lane-empty">no rival cards</div>';
  const myRow = myCards.length
    ? myCards.map((c) => mini(c, revealed ? 'flip-in' : '')).join('')
    : '<div class="lane-empty">commit here — click trench or press ' + 'QWE'[i] + '</div>';
  const breakdown = (score) => score.parts.map((p) => `${p.label} ${p.amount}`).join(' + ') || '—';
  const verdict = result
    ? (result.winner === 'player' ? `<span class="win-text">YOU TAKE IT · ${result.damage} dmg</span>`
      : result.winner === 'rival' ? `<span class="lose-text">RIVAL TAKES IT · ${result.damage} dmg</span>`
      : '<span class="draw-text">DEAD EVEN</span>')
    : `<span class="pred-text">predicted rival ≈ ${predicted}</span>`;
  return `<div class="lane ${state.selected !== null && !revealed ? 'targetable' : ''} ${result ? 'lane-' + result.winner : ''}"
      data-action="lane" data-index="${i}">
    <div class="lane-head"><div><b>${lane.name}</b><small>${lane.depth} · trench ${'QWE'[i]}</small></div>
      <div class="pressure" style="--suit:${ps.color}" title="Pressure: ${ps.name} cards gain +1 here this round">
        PRESSURE ${ps.glyph} ${ps.name} +1</div></div>
    <div class="lane-row rival-row-cards">${rivalRow}</div>
    <div class="lane-vs"><span class="vs-rival">${revealed ? rivalScore.total : '?'}</span>
      <span class="vs-mid">${verdict}</span><span class="vs-mine">${myCards.length ? myScore.total : 0}</span></div>
    <div class="lane-row my-row-cards">${myRow}</div>
    <div class="lane-break">${myCards.length ? 'you: ' + breakdown(myScore) : 'your trench total appears here'}${revealed && rivalCards.length ? '<br>rival: ' + breakdown(rivalScore) : ''}</div>
  </div>`;
}

export function duelHtml(state) {
  const d = state.duel;
  const rival = RIVALS[state.rivalIndex];
  const spent = d.committed.flat().reduce((s, c) => s + c.cost, 0);
  const hint = d.hint;
  const handHtml = d.hand.map((c, i) => cardHtml(c, {
    cls: 'hand-card', action: 'card', index: i, key: String(i + 1),
    selected: state.selected === i,
    dim: spent + c.cost > d.oxygen && state.selected !== i,
    hint: hint && hint.hintCardIndexes.has(i),
    counter: hint && hint.counterIndexes.has(i),
  })).join('');
  const logHtml = d.log.slice(-7).map((line) => `<div class="log-line">${line}</div>`).join('');
  const floaters = (d.floaters || []).map((f) =>
    `<div class="floater ${f.cls}" style="left:${f.x}%;top:${f.y}%">${f.text}</div>`).join('');
  return `${topBar(state)}<main class="duel">
    <section class="table">
      <div class="rival-strip">
        <div class="rival-avatar" style="--suit:${SUITS[rival.suit].color};--deep:${SUITS[rival.suit].deep}">
          ${creatureSvg({ ...CARDS.find((c) => c.suit === rival.suit && c.royal), art: rival.art })}</div>
        <div class="rival-meta"><b>${esc(rival.name)}</b><small>${esc(rival.title)} · deck ${d.rivalDeck.length} · discard ${d.rivalDiscard.length} · hand ${d.rivalHand.length}</small>
          <div class="intent">⚠ ${esc(d.intent)}</div>
          <div class="reads">👁 ${esc(d.reads)}</div></div>
        ${lifeBar(d.rivalLife, d.rivalMaxLife, 'rival-life')}
      </div>
      <div class="lanes">${LANES.map((_, i) => laneHtml(state, i)).join('')}</div>
      <div class="hand-zone">
        <div class="hand-head">
          <div class="player-meta"><b>YOU — keeper of the shallow ledger</b>
            <small>deck ${d.deck.length} · discard ${d.discard.length} · round ${d.round}</small></div>
          ${lifeBar(state.run.life, state.run.maxLife, 'player-life')}
          <div class="oxygen" title="Oxygen: your commit budget this round">◍ Oxygen <b>${d.oxygen - spent}</b><small>/${d.oxygen} left</small>
            <span class="oxygen-pips">${'●'.repeat(Math.max(0, d.oxygen - spent))}${'○'.repeat(Math.min(spent, d.oxygen))}</span></div>
        </div>
        <div class="hand">${handHtml || '<div class="lane-empty">hand empty — SURFACE to draw</div>'}</div>
      </div>
      ${floaters}
    </section>
    <aside class="sidebar">
      <div class="wheel-combo">${wheelHtml(134)}
        <div class="combo-panel"><h3>COMBOS</h3>
          ${COMBO_PANEL.map((c) => `<div class="combo-row"><b>${c.name}</b><span>${c.text}</span></div>`).join('')}
        </div></div>
      <div class="hint-banner ${hint ? 'on' : ''}">${hint
        ? `💡 ${esc(hint.banner)}<div class="hint-proj">${esc(hint.projectedLine)} · cost ${hint.cost}◍</div>`
        : '💡 Press <b>H</b> for hint search — every placement of your hand, evaluated against the predicted rival.'}</div>
      ${d.phase === 'revealed'
        ? `<button class="surface-btn next" data-action="next-round">NEXT ROUND ▸<small>Enter</small></button>`
        : `<button class="surface-btn" data-action="surface">SURFACE!<small>reveal all trenches · Enter</small></button>`}
      <div class="side-btns">
        <button data-action="hint">💡 Hint <kbd>H</kbd></button>
        <button data-action="undo">↩ Undo commit <kbd>U</kbd></button>
        <button data-action="concede">Concede</button>
      </div>
      <div class="log-panel"><h3>BATTLE LOG</h3>${logHtml}</div>
      <div class="keys-line">1–6 select card · Q/W/E commit to trench · Enter SURFACE · H hint · U undo · Esc back</div>
    </aside>
  </main>`;
}

// ------------------------------------------------------------ win / loss ---
export function endHtml(state, won) {
  const rival = RIVALS[state.rivalIndex];
  const isFinal = state.rivalIndex === RIVALS.length - 1;
  const boons = won && !isFinal && state.boonChoices.length
    ? `<h3 class="boon-head">Draft a boon before the next trench</h3>
       <div class="boon-row">${state.boonChoices.map((b, i) => `
         <button class="boon-card" data-action="boon" data-index="${i}">
           <span class="boon-icon">${b.icon}</span><b>${esc(b.name)}</b><span>${esc(b.text)}</span>
         </button>`).join('')}</div>` : '';
  return `${topBar(state)}<section class="end-screen ${won ? 'won' : 'lost'}">
    <div class="end-panel">
      <div class="end-kicker">${won ? (isFinal ? 'THE LEDGER IS SETTLED' : 'TRENCH TAKEN') : 'THE LEDGER CLAIMS YOU'}</div>
      <h1 class="end-title">${won ? '🏆 VICTORY' : '💀 DEFEAT'}</h1>
      <p class="end-line">${won
        ? `${esc(rival.name)} sinks back into the black, its page torn from the ledger.`
        : `${esc(rival.name)} keeps your page. The trench remembers every debt.`}</p>
      ${won ? `<div class="end-stars">${stars(state.lastStars)}</div>` : ''}
      <div class="end-stats">
        <span>Rounds <b>${state.stats.rounds}</b></span>
        <span>Damage dealt <b>${state.stats.damageDealt}</b></span>
        <span>Damage taken <b>${state.stats.damageTaken}</b></span>
        <span>Your Life <b>${Math.max(0, state.run.life)}/${state.run.maxLife}</b></span>
        <span>Boons <b>${state.run.boons.length ? state.run.boons.map(esc).join(', ') : 'none'}</b></span>
      </div>
      ${boons}
      <div class="title-btns center">
        ${won && !isFinal ? `<button class="big-btn primary" data-action="next-duel">▶ Next trench: ${esc(RIVALS[state.rivalIndex + 1].name)}</button>` : ''}
        ${won && isFinal ? `<button class="big-btn primary" data-action="campaign">🏆 Campaign complete</button>` : ''}
        ${!won ? `<button class="big-btn primary" data-action="duel" data-index="${state.rivalIndex}">↻ Retry this duel</button>` : ''}
        <button class="big-btn" data-action="campaign">Campaign</button>
        <button class="big-btn" data-action="title">Title</button>
      </div>
    </div>
    <div class="end-fan">${[CARDS[11], CARDS[23], CARDS[35], CARDS[47]].map((c, i) =>
      `<div class="fan-card" style="transform:rotate(${(i - 1.5) * 10}deg)">${cardHtml(c)}</div>`).join('')}</div>
  </section>`;
}

export function renderApp(state) {
  const screens = {
    title: titleHtml, campaign: campaignHtml, codex: codexHtml,
    howto: howtoHtml, duel: duelHtml,
    win: (s) => endHtml(s, true), loss: (s) => endHtml(s, false),
  };
  return backgroundHtml() + (screens[state.screen] || titleHtml)(state);
}
