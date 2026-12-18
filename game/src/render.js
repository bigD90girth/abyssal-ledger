// ABYSSAL LEDGER — DOM rendering: title with the descent ladder, campaign
// and codex, the duel table (three trenches, face-down commits, counter
// wheel, combo panel, hint banner, battle log), the card draft and boon
// draft between duels, and win/loss screens with the full bill. Pure
// string builders; main.js owns state and input.

import { CARDS, SUITS, SUIT_ORDER, KEYWORDS, creatureSvg, counters } from './cards.js';
import { LANES, COMBO_PANEL, freshSonar, scoreLane, sonarRevealedCards } from './engine.js';
import { RIVALS, DIFFICULTIES, deckComposition, rarityOf, rivalStats, isUnlocked } from './campaign.js';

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
  // A loose school crossing the mid-water, jelly bells near the roof,
  // bubble columns off the floor and two vent chimneys with plumes.
  const school = Array.from({ length: 26 }, (_, i) => {
    const x = 60 + ((i * 197) % 1160), y = 120 + ((i * 89) % 520), s = 0.55 + (i % 4) * 0.22;
    const flip = i % 3 === 0 ? -1 : 1;
    return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})" fill="#0d4256" opacity=".75">
      <ellipse cx="0" cy="0" rx="17" ry="6"/><path d="M-15 0 L-26 -8 L-23 0 L-26 8Z"/></g>`;
  }).join('');
  const jellies = [[300, 92, 1], [980, 76, 1.25], [640, 64, 0.8], [1180, 300, 0.9], [86, 330, 0.85]]
    .map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".5">
      <path d="M-26 0 Q-26 -30 0 -32 Q26 -30 26 0 Q13 7 0 7 Q-13 7 -26 0Z" fill="#155263"/>
      <path d="M-16 6 q-4 26 2 44 M0 7 q3 28 -2 48 M16 6 q4 26 -2 44" stroke="#1b6a7d" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`).join('');
  const bubbles = [210, 520, 760, 1040].map((x, c) => Array.from({ length: 9 }, (_, i) =>
    `<circle cx="${x + ((i * 13 + c * 7) % 22) - 11}" cy="${780 - i * 74 - c * 18}" r="${2 + (i % 3)}" fill="none" stroke="#7fd8de" stroke-width="1.3" opacity=".34"/>`).join('')).join('');
  const vent = (x, h) => `<g><path d="M${x - 34} 800 L${x - 13} ${800 - h} L${x + 13} ${800 - h} L${x + 36} 800Z" fill="#04202c"/>
    <ellipse cx="${x}" cy="${800 - h}" rx="15" ry="5" fill="#ffb84d" opacity=".55"/>
    ${[0, 1, 2, 3].map((i) => `<ellipse cx="${x + (i % 2 ? 12 : -9)}" cy="${800 - h - 26 - i * 34}" rx="${17 + i * 8}" ry="${12 + i * 5}" fill="#0a3644" opacity="${0.5 - i * 0.09}"/>`).join('')}</g>`;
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
    ${school}${jellies}${bubbles}
    ${vent(452, 96)}${vent(858, 74)}
    ${coral(70, 800, 1.5, '#ff7a5c')}${coral(1216, 800, 1.7, '#ffb84d')}${coral(180, 800, 1.1, '#3fe8e0')}
    ${coral(1106, 800, 1.2, '#ff7a5c')}${coral(640, 806, 1.0, '#8f7bff')}
    ${coral(330, 802, 0.85, '#ff7a5c')}${coral(960, 802, 0.9, '#3fe8e0')}${coral(540, 804, 0.7, '#ffb84d')}
    <g fill="#3fe8e0"><circle cx="120" cy="380" r="3"/><circle cx="160" cy="420" r="2.2"/><circle cx="1150" cy="360" r="3"/>
    <circle cx="1110" cy="410" r="2.2"/><circle cx="640" cy="96" r="2.6"/><circle cx="420" cy="70" r="2"/>
    <circle cx="300" cy="560" r="2.6"/><circle cx="900" cy="520" r="2.6"/><circle cx="700" cy="300" r="2.2"/></g>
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
    opts.sonar ? '<span class="badge sonar-badge">◎ SONAR</span>' : '',
    card.royal ? '<span class="badge royal-badge">ROYAL</span>' : '',
  ].join('');
  // A pinged card keeps its rings: three concentric circles breathing
  // out from the card the sonar flipped, readable across the table.
  const rings = opts.sonar ? '<span class="ping-rings" aria-hidden="true"><i></i><i></i><i></i></span>' : '';
  return `<div class="card ${opts.cls || ''} ${card.royal ? 'royal' : ''} ${opts.selected ? 'selected' : ''} ${opts.dim ? 'dim' : ''} ${opts.sonar ? 'sonar-revealed' : ''}"
    style="--suit:${s.color};--deep:${s.deep}${opts.delay ? `;animation-delay:${opts.delay}ms` : ''}" ${opts.action ? `data-action="${opts.action}" data-index="${opts.index}"${opts.lane !== undefined ? ` data-lane="${opts.lane}"` : ''}` : ''}
    title="${esc(card.name)} — ${s.name} ${card.value}, cost ${card.cost} Oxygen. ${kw.name}: ${kw.text}">
    ${rings}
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
  // The descent ladder: zone, depth, Life and skill climb left to right,
  // so the difficulty ramp reads before a single duel starts.
  const strip = RIVALS.map((r, i) => {
    const unlocked = isUnlocked(state.save, i);
    const st = state.save.stars[r.id] || 0;
    const stats = rivalStats(r, state.save.difficulty);
    return `<button class="strip-rival ${unlocked ? '' : 'locked'}" data-action="duel" data-index="${i}" ${unlocked ? '' : 'disabled'}>
      <span class="strip-depth">${esc(r.zone).toUpperCase()} · ${r.depth}</span><b>${unlocked ? esc(r.name) : '🔒 ' + esc(r.name)}</b>
      <span class="strip-stats">♥ Life <b>${stats.life}</b> · ◍ Oxygen <b>${stats.oxygenBonus >= 0 ? '+' : ''}${stats.oxygenBonus}</b> · Skill <b>${Math.round(stats.skill * 100)}%</b><span class="strip-stars">${stars(st)}</span></span></button>`;
  }).join('');
  return `${topBar(state)}<section class="title-screen">
    <div class="title-left">
      <div class="title-kicker">SONAR PING · 48 DEEP-SEA CARDS · DRAFT · LEGENDARY BOONS</div>
      <h1 class="logo">ABYSSAL<br><span>LEDGER</span></h1>
      <p class="tagline">Commit face-down in three trenches. Spend Oxygen on a <b>sonar ping</b> to flip
      one rival card and shift your line — but the echo answers back. Read the rival that reads you,
      then <b>SURFACE!</b></p>
      <div class="title-btns">
        <button class="big-btn primary" data-action="campaign">▶ Descend — Campaign</button>
        <button class="big-btn" data-action="duel" data-index="${state.nextRival}">Quick duel</button>
        <button class="big-btn" data-action="howto">How to play</button>
      </div>
      <div class="diff-row"><span>Difficulty</span>${Object.values(DIFFICULTIES).map((d) =>
        `<button class="diff ${state.save.difficulty === d.id ? 'on' : ''}" data-action="difficulty" data-id="${d.id}">${d.name}</button>`).join('')}
        <span class="keys-hint">Keys: 1–6 select · Q/W/E trench · P sonar · Enter SURFACE · H hint · U undo</span></div>
      <div class="feature-chips">
        <span><b>Sonar ping</b> flip a face-down card, then shift</span>
        <span><b>Combos</b> School · Run · Royal Pair</span><span><b>Pressure</b> rotates each round</span>
        <span><b>Hint search</b> 4,096 lines</span><span><b>Draft 1 of 3</b> cards between duels</span>
        <span><b>Legendary boons</b> at 4,800 m</span>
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
    return `<div class="rival-card ${unlocked ? '' : 'locked'}">
      <div class="rival-depth">DUEL ${i + 1} · ${esc(r.zone).toUpperCase()} · ${r.depth}</div>
      <div class="rival-art" style="--suit:${SUITS[r.suit].color};--deep:${SUITS[r.suit].deep}">${rivalPortraitHtml(r)}</div>
      <h3>${unlocked ? esc(r.name) : '🔒 ' + esc(r.name)}</h3>
      <div class="rival-title">${esc(r.title)}</div>
      <p class="rival-taunt">“${esc(r.taunt)}”</p>
      <div class="rival-stats"><span>♥ Life <b>${stats.life}</b></span><span>◍ Oxygen <b>${stats.oxygenBonus >= 0 ? '+' : ''}${stats.oxygenBonus}</b></span>
      <span>Skill <b>${Math.round(stats.skill * 100)}%</b></span><span>Royals <b>+${stats.royalBoost}</b></span></div>
      <div class="rival-stars">${stars(st)}</div>
      <button class="big-btn ${unlocked ? 'primary' : ''}" data-action="duel" data-index="${i}" ${unlocked ? '' : 'disabled'}>
        ${unlocked ? (st ? '↻ Duel again' : '▶ Duel') : 'Locked — beat the trench above'}</button>
    </div>`;
  }).join('');
  return `${topBar(state)}<section class="campaign-screen">
    <div class="screen-head"><h2>The Descent — four leviathans, rising water</h2>
      <div class="diff-row"><span>Difficulty</span>${Object.values(DIFFICULTIES).map((d) =>
        `<button class="diff ${state.save.difficulty === d.id ? 'on' : ''}" data-action="difficulty" data-id="${d.id}">${d.name}</button>`).join('')}
      <span class="run-line">Your ledger: ♥ ${state.run.life}/${state.run.maxLife} · deck ${state.run.deck.length} cards (${state.run.drafted.length} drafted) · boons ${state.run.boons.length ? state.run.boons.map(esc).join(', ') : 'none yet'}</span></div>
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
        heaviest — and it <b>READS YOU</b>: commit one suit often and it brings that suit's counter.</p>
        <h3>Sonar ping</h3><p>Press <b>P</b> (or the Sonar button), then click a trench: for
        <b>1◍</b> one face-down rival card there flips face-up, and you may <b>shift</b> one of your
        committed cards to another trench. The catch is the echo — the rival gains <b>+1</b> in the
        pinged trench, and if the card you exposed is GLIMPSE it draws +1 next round. Knowing is
        worth something. It is not worth everything.</p></div>
      <div class="panel"><h3>3 · SURFACE!</h3><p>Press the big button (Enter). Cards flip, trench totals
        count values, counter +2s, combos and pressure. The trench winner deals the difference as
        damage (cap 8). Draw both Life totals to zero to win the duel.</p>
        <h3>Combos</h3>${COMBO_PANEL.map((c) => `<p><b>${c.name}</b> — ${c.text}</p>`).join('')}</div>
      <div class="panel"><h3>Keywords</h3>${Object.values(KEYWORDS).map((k) =>
        `<p><b style="color:${k.color}">${k.name}</b> — ${k.text}</p>`).join('')}
        <h3>Hint search</h3><p>Press <b>H</b>: every placement of your hand is evaluated against the
        predicted rival, the best line is named in a banner and badged HINT / COUNTER on your cards.
        Ping first and the search uses the card you actually saw — exact score, real counter bonus,
        echo counted — instead of guessing at it.</p></div>
    </div>
    <div class="howto-foot">${wheelHtml(150)}
      <div><p><b>Campaign:</b> four named leviathans down the descent ladder — I Shallows 200 m to IV Hadal
      10,900 m, Life and skill rising at every step. Win a duel and you <b>draft 1 of 3 cards</b> into your
      deck (it shuffles into every later duel), then draft a boon; from the Midnight Zone down the boons
      turn <b>legendary</b>. Stars, locked trenches, Easy / Normal / Hard. Lose, and the bill names every
      trench that beat you. Pressure rotates each round — the favoured suit is written on every trench.</p>
      <button class="big-btn primary" data-action="campaign">▶ Descend</button>
      <button class="big-btn" data-action="back">← Back (Esc)</button></div>
    </div></section>`;
}

// ----------------------------------------------------------------- duel ---
// Each trench is a place, not a flat panel: the Lantern Shelf hangs its
// lamps over coral ledges, the Black Smoker breathes through vent
// chimneys, the Hadal Floor is cracked rock and old bones. The scene sits
// behind the cards, so empty lane space still reads as somewhere.
function laneSceneHtml(i) {
  const particles = Array.from({ length: 22 }, (_, k) =>
    `<circle cx="${(k * 61 + i * 37) % 289}" cy="${(k * 83 + i * 29) % 380}" r="${1 + (k % 3) * 0.6}" fill="#c8f6ff" opacity="${0.1 + (k % 4) * 0.05}"/>`).join('');
  const coralFan = (x, y, s, color) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${color}" stroke-width="4.4" fill="none" stroke-linecap="round" opacity=".85">
    <path d="M0 0 V-40 M0 -20 L-19 -38 M0 -26 L17 -45 M-19 -38 L-29 -52 M17 -45 L29 -57"/></g>`;
  const scenes = [
    // Lantern Shelf: hanging lamps, coral ledges, small fish in the light.
    `<rect width="289" height="380" fill="url(#laneSea0)"/>
     <ellipse cx="144" cy="120" rx="170" ry="130" fill="#2ee6d6" opacity=".13"/>
     ${[[38, 74, '#ffb84d'], [92, 46, '#3fe8e0'], [150, 84, '#ffb84d'], [208, 40, '#3fe8e0'], [254, 78, '#ffb84d'], [66, 150, '#3fe8e0'], [232, 158, '#ffb84d'], [258, 238, '#3fe8e0'], [222, 300, '#ffb84d']]
       .map(([x, y, c]) => `<path d="M${x} 0 V${y - 9}" stroke="#155263" stroke-width="2"/>
         <circle cx="${x}" cy="${y}" r="15" fill="${c}" opacity=".22"/><circle cx="${x}" cy="${y}" r="6.5" fill="${c}"/>
         <circle cx="${x}" cy="${y}" r="2.6" fill="#fff7e0"/>`).join('')}
     <path d="M0 380 L0 322 L64 300 L118 330 L176 306 L238 334 L289 314 L289 380Z" fill="#052633"/>
     <path d="M0 380 L0 348 L80 330 L160 352 L289 338 L289 380Z" fill="#031a24"/>
     ${coralFan(34, 352, 1.05, '#ff7a5c')}${coralFan(252, 358, 1.2, '#ffb84d')}${coralFan(140, 366, 0.8, '#3fe8e0')}
     ${[[70, 210], [196, 196], [120, 252], [240, 258]].map(([x, y]) =>
       `<g transform="translate(${x} ${y})" fill="#0d4256" opacity=".8"><ellipse rx="15" ry="5.4"/><path d="M-13 0 L-23 -7 L-20 0 L-23 7Z"/></g>`).join('')}`,
    // Black Smoker: vent chimneys, a rising plume, embers over lit cracks.
    `<rect width="289" height="380" fill="url(#laneSea1)"/>
     <ellipse cx="144" cy="330" rx="180" ry="90" fill="#ff7a3c" opacity=".2"/><ellipse cx="144" cy="150" rx="150" ry="120" fill="#ffb84d" opacity=".07"/>
     ${[[52, 150], [144, 196], [238, 132]].map(([x, h]) => `
       <path d="M${x - 30} 380 L${x - 11} ${380 - h} L${x + 11} ${380 - h} L${x + 32} 380Z" fill="#1c2534"/>
       <path d="M${x - 30} 380 L${x - 11} ${380 - h} L${x - 2} ${380 - h} L${x - 8} 380Z" fill="#2c3a4f"/>
       <ellipse cx="${x}" cy="${380 - h}" rx="13" ry="4.6" fill="#ffb84d"/>
       ${[0, 1, 2, 3].map((k) => `<ellipse cx="${x + (k % 2 ? 13 : -10)}" cy="${380 - h - 24 - k * 36}" rx="${15 + k * 8}" ry="${11 + k * 5}" fill="#3d4c66" opacity="${0.78 - k * 0.13}"/>`).join('')}`).join('')}
     <path d="M8 362 L64 348 L104 364 L168 346 L224 362 L282 350" stroke="#ff8a3c" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>
     <path d="M40 376 L110 366 L196 378 L262 368" stroke="#ffb84d" stroke-width="2.2" fill="none" opacity=".6" stroke-linecap="round"/>
     ${Array.from({ length: 18 }, (_, k) => `<circle cx="${(k * 47) % 289}" cy="${300 - (k * 37) % 220}" r="${1.4 + (k % 3) * 0.7}" fill="#ffb84d" opacity="${0.35 + (k % 4) * 0.14}"/>`).join('')}`,
    // Hadal Floor: slab rock, glowing cracks, a ribcage half-buried.
    `<rect width="289" height="380" fill="url(#laneSea2)"/>
     <ellipse cx="144" cy="90" rx="160" ry="110" fill="#8f7bff" opacity=".14"/><circle cx="238" cy="66" r="30" fill="#aef7ff" opacity=".13"/><circle cx="238" cy="66" r="17" fill="#eafffb" opacity=".16"/>
     <path d="M0 380 L0 300 L58 326 L112 292 L172 324 L228 296 L289 322 L289 380Z" fill="#0a0d20"/>
     <path d="M0 380 L0 344 L76 328 L150 350 L289 334 L289 380Z" fill="#05071a"/>
     <path d="M22 120 L70 168 L58 224 L104 272" stroke="#3fe8e0" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/>
     <path d="M262 96 L222 152 L238 210 L196 262" stroke="#b3a4ff" stroke-width="3" fill="none" opacity=".85" stroke-linecap="round"/>
     <path d="M30 356 L92 342 L138 358 L206 340 L266 354" stroke="#3fe8e0" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/>
     ${[0, 1, 2, 3].map((k) => `<path d="M${96 + k * 30} 368 Q${104 + k * 30} ${316 - k * 4} ${128 + k * 30} 364" stroke="#d8e6ea" stroke-width="5" fill="none" opacity="${0.72 - k * 0.09}" stroke-linecap="round"/>`).join('')}
     ${Array.from({ length: 14 }, (_, k) => `<circle cx="${(k * 71) % 289}" cy="${40 + (k * 53) % 260}" r="${1.3 + (k % 3) * 0.6}" fill="#aef7ff" opacity="${0.3 + (k % 4) * 0.13}"/>`).join('')}`,
  ];
  return `<svg class="lane-scene" viewBox="0 0 289 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="laneSea0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a4250"/><stop offset="1" stop-color="#04222e"/></linearGradient>
      <linearGradient id="laneSea1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141824"/><stop offset="1" stop-color="#0a0c12"/></linearGradient>
      <linearGradient id="laneSea2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131038"/><stop offset="1" stop-color="#05071a"/></linearGradient>
    </defs>${scenes[i]}${particles}</svg>`;
}

// One portrait treatment per rival: the Widow keeps her lanterns, Old
// Brineback sits under a barnacled arch, the Saint wears a halo over his
// vents, and Hadal gets a crown of teeth over the ledger's ruled lines.
function rivalPortraitHtml(rival) {
  const s = SUITS[rival.suit];
  const motifs = {
    vex: `<circle cx="60" cy="40" r="34" fill="none" stroke="#ffb84d" stroke-width="2" stroke-dasharray="3 7" opacity=".8"/>
      ${[[26, 22], [94, 22], [18, 52], [102, 52], [60, 8]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="9" fill="#ffb84d" opacity=".25"/><circle cx="${x}" cy="${y}" r="3.6" fill="#ffd76a"/>`).join('')}
      <path d="M14 78 Q30 30 60 26 Q90 30 106 78" stroke="#3fe8e0" stroke-width="2.4" fill="none" opacity=".45"/>`,
    brineback: `<path d="M8 78 L14 30 Q60 2 106 30 L112 78 L96 78 L92 40 Q60 20 28 40 L24 78Z" fill="#2a1c08" opacity=".9"/>
      ${[[24, 34], [44, 20], [66, 16], [88, 24], [100, 42], [16, 54]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="4.4" fill="#ffb84d" opacity=".75"/><circle cx="${x}" cy="${y}" r="1.8" fill="#4d2c05"/>`).join('')}
      <path d="M0 78 L34 68 L66 76 L120 66 L120 78Z" fill="#1c1206"/>`,
    smoker: `<ellipse cx="60" cy="15" rx="27" ry="8" fill="none" stroke="#ffd76a" stroke-width="3.4" opacity=".95"/>
      <ellipse cx="60" cy="15" rx="27" ry="8" fill="none" stroke="#ffb84d" stroke-width="8" opacity=".22"/>
      ${[[16, 44], [104, 38]].map(([x, h]) => `<path d="M${x - 13} 78 L${x - 5} ${78 - h} L${x + 5} ${78 - h} L${x + 14} 78Z" fill="#0b0f16"/>
        <ellipse cx="${x}" cy="${78 - h}" rx="6.4" ry="2.4" fill="#ffb84d"/>
        <ellipse cx="${x + 4}" cy="${78 - h - 12}" rx="9" ry="6" fill="#232b3a" opacity=".7"/>`).join('')}
      <path d="M6 72 L40 66 L76 73 L114 65" stroke="#ff8a3c" stroke-width="2.4" fill="none" opacity=".75" stroke-linecap="round"/>`,
    hadal: `<path d="M28 26 L36 6 L47 22 L60 2 L73 22 L84 6 L92 26 Q60 16 28 26Z" fill="#ffd76a"/>
      ${[34, 46, 58, 70].map((y) => `<path d="M8 ${y} H112" stroke="#8f7bff" stroke-width="1.6" opacity=".4"/>`).join('')}
      <path d="M12 78 L34 58 L28 44 M108 78 L88 56 L96 40" stroke="#ff6a55" stroke-width="2.6" fill="none" opacity=".8" stroke-linecap="round"/>`,
  };
  const fakeCard = { ...CARDS.find((c) => c.suit === rival.suit && c.royal), art: rival.art, name: rival.name };
  return `<svg class="portrait-bg" viewBox="0 0 120 78" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="120" height="78" fill="${s.deep}"/>${motifs[rival.id] || ''}</svg>
    <div class="portrait-creature">${creatureSvg(fakeCard)}</div>`;
}

function laneHtml(state, i) {
  const d = state.duel;
  const lane = LANES[i];
  const pressureSuit = d.pressure[i];
  const ps = SUITS[pressureSuit];
  const revealed = d.phase === 'revealed';
  const sonar = d.sonar || freshSonar();
  const rivalCards = d.rivalPlan.lanes[i];
  const myCards = d.committed[i];
  const result = revealed && d.lastResult ? d.lastResult.lanes[i] : null;
  const knownRival = sonarRevealedCards(sonar, d.rivalPlan.lanes)[i];
  // Before SURFACE your total already counts counter bonuses against any
  // card sonar has shown here — that information was paid for.
  const myScore = scoreLane(myCards, revealed ? rivalCards : knownRival, pressureSuit, { counterBonus: state.run.counterBonus });
  const rivalScore = revealed && d.lastResult ? d.lastResult.lanes[i].rival
    : revealed ? scoreLane(rivalCards, myCards, pressureSuit, {}) : null;
  const predicted = d.predicted ? d.predicted[i] : 0;
  const pingedHere = sonar.lastPing && sonar.lastPing.lane === i ? sonar.lastPing.card : null;
  // Reveal flips stagger trench by trench, card by card, rival side first.
  // A sonar card is already face-up before that, rings and tag showing.
  const mini = (c, cls, delay, extra = {}) =>
    cardHtml(c, { ...extra, cls: `mini ${cls} ${extra.cls || ''}`, delay });
  const rivalRow = rivalCards.length
    ? rivalCards.map((c, k) => {
      const shown = sonar.revealed[i].includes(k);
      if (revealed) return mini(c, 'flip-in', i * 260 + k * 110, { sonar: shown });
      return shown ? mini(c, '', 0, { sonar: true }) : cardBackHtml('mini');
    }).join('')
    : '<div class="lane-empty">no rival cards</div>';
  const shiftable = !revealed && sonar.shifts > 0;
  const myRow = myCards.length
    ? myCards.map((c, k) => mini(c, revealed ? 'flip-in' : '', revealed ? i * 260 + 140 + k * 110 : 0, {
      action: shiftable ? 'committed' : undefined, lane: i, index: k,
      selected: !!(d.shiftPick && d.shiftPick.lane === i && d.shiftPick.index === k),
      cls: shiftable ? 'shiftable' : '',
    })).join('')
    : '<div class="lane-empty">commit here — click trench or press ' + 'QWE'[i] + '</div>';
  const breakdown = (score) => score.parts.map((p) => `${p.label} ${p.amount}`).join(' + ') || '—';
  const verdict = result
    ? (result.winner === 'player' ? `<span class="win-text">YOU TAKE IT · ${result.damage} dmg</span>`
      : result.winner === 'rival' ? `<span class="lose-text">RIVAL TAKES IT · ${result.damage} dmg</span>`
      : '<span class="draw-text">DEAD EVEN</span>')
    : pingedHere
      ? `<span class="sonar-text">◎ SONAR · echo +${sonar.echo[i]}</span>`
      : `<span class="pred-text">predicted rival ≈ ${predicted}</span>`;
  const targetable = !revealed && (state.selected !== null || sonar.armed || d.shiftPick);
  return `<div class="lane ${targetable ? 'targetable' : ''} ${sonar.armed && !revealed ? 'sonar-target' : ''} ${result ? 'lane-' + result.winner : ''}"
      data-action="lane" data-index="${i}" style="--pop-delay:${i * 260 + 380}ms">
    ${laneSceneHtml(i)}
    <div class="lane-head"><div><b>${lane.name}</b><small>${lane.depth} · trench ${'QWE'[i]}</small></div>
      <div class="pressure" style="--suit:${ps.color}" title="Pressure: ${ps.name} cards gain +1 here this round">
        PRESSURE ${ps.glyph} ${ps.name} +1</div></div>
    <div class="lane-row rival-row-cards">${rivalRow}</div>
    <div class="lane-vs"><span class="vs-rival">${revealed ? rivalScore.total : pingedHere ? '≈' + predicted : '?'}</span>
      <span class="vs-mid ${result ? 'verdict-pop' : ''}">${verdict}</span><span class="vs-mine">${myCards.length ? myScore.total : 0}</span></div>
    <div class="lane-row my-row-cards">${myRow}</div>
    <div class="lane-break">${myCards.length ? 'you: ' + breakdown(myScore) : 'your trench total appears here'}${revealed && rivalCards.length ? '<br>rival: ' + breakdown(rivalScore) : ''}</div>
  </div>`;
}

// The sonar banner: what the ping showed, the shift decision it opened,
// and what the echo costs. Idle, it teaches the mechanic instead.
function sonarBannerHtml(state) {
  const d = state.duel;
  const sonar = d.sonar || freshSonar();
  if (d.phase === 'revealed') {
    return `<div class="sonar-banner">${sonar.lastPing
      ? `◎ SONAR showed <b>${esc(sonar.lastPing.card.name)}</b> at ${LANES[sonar.lastPing.lane].name} — the echo is counted in the rival total.`
      : '◎ <b>SONAR PING</b> — next round, 1◍ flips a face-down rival card and earns a shift. The echo gives the rival +1 there.'}</div>`;
  }
  if (sonar.armed) {
    return `<div class="sonar-banner armed">◎ <b>SONAR ARMED</b> — click a trench (Q/W/E) to ping it for 1◍. `
      + `One rival card flips face-up, you earn a shift, the rival gains +1 echo there.</div>`;
  }
  if (sonar.lastPing && sonar.shifts > 0) {
    const { card, lane } = sonar.lastPing;
    // Name the best shift on the table: a committed card whose suit
    // counters the revealed card, taken from the trench that needs it
    // least. No such card, no invented advice.
    let suggestion = null;
    d.committed.forEach((cards, from) => {
      if (from === lane) return;
      const need = scoreLane(cards, [], d.pressure[from]).total - (d.predicted ? d.predicted[from] : 0);
      cards.forEach((c) => {
        if (counters(c.suit, card.suit) && (!suggestion || need < suggestion.need)) {
          suggestion = { card: c, from, need };
        }
      });
    });
    const decision = suggestion
      ? `Shift <b>${esc(suggestion.card.name)}</b> in from ${LANES[suggestion.from].name} — ${SUITS[suggestion.card.suit].name} breaks ${SUITS[card.suit].name} — or hold.`
      : 'Shift one of your committed cards — click it, then a trench — or hold.';
    return `<div class="sonar-banner on">◎ <b>SONAR:</b> ${esc(card.name)}, ${SUITS[card.suit].name} ${card.value}, at ${LANES[lane].name}. `
      + `${decision} Echo: rival +${sonar.echo[lane]} here.</div>`;
  }
  if (sonar.lastPing) {
    const { card, lane } = sonar.lastPing;
    return `<div class="sonar-banner on">◎ <b>SONAR</b> showed ${esc(card.name)} (${SUITS[card.suit].name} ${card.value}) at ${LANES[lane].name}. `
      + `Shift spent. Echo +${sonar.echo[lane]} stands.</div>`;
  }
  return `<div class="sonar-banner">◎ <b>SONAR PING</b> <kbd>P</kbd> — spend 1◍ to flip a face-down rival card, `
    + `then shift one committed card. The echo gives the rival +1 in that trench.</div>`;
}

export function duelHtml(state) {
  const d = state.duel;
  const rival = RIVALS[state.rivalIndex];
  const sonar = d.sonar || freshSonar();
  const commitSpent = d.committed.flat().reduce((s, c) => s + c.cost, 0);
  const spent = commitSpent + sonar.spent;
  const oxygenLeftNow = d.oxygen - spent;
  const hint = d.hint;
  const handHtml = d.hand.map((c, i) => cardHtml(c, {
    cls: 'hand-card', action: 'card', index: i, key: String(i + 1),
    selected: state.selected === i,
    dim: spent + c.cost > d.oxygen && state.selected !== i,
    hint: hint && hint.hintCardIndexes.has(i),
    counter: hint && hint.counterIndexes.has(i),
  })).join('');
  const logHtml = d.log.slice(-5).map((line) => `<div class="log-line">${line}</div>`).join('');
  const floaters = (d.floaters || []).map((f) =>
    `<div class="floater ${f.cls}" style="left:${f.x}%;top:${f.y}%;animation-delay:${f.delay || 0}ms">${f.text}</div>`).join('');
  return `${topBar(state)}<main class="duel">
    <section class="table">
      <div class="rival-strip">
        <div class="rival-avatar" style="--suit:${SUITS[rival.suit].color};--deep:${SUITS[rival.suit].deep}">
          ${rivalPortraitHtml(rival)}</div>
        <div class="rival-meta"><b>${esc(rival.name)}</b><small>${esc(rival.title)} · deck ${d.rivalDeck.length} · discard ${d.rivalDiscard.length} · hand ${d.rivalHand.length}</small>
          <div class="intent">⚠ ${esc(d.intent)}</div>
          <div class="reads">👁 ${esc(d.reads)}</div></div>
        ${lifeBar(d.rivalLife, d.rivalMaxLife, 'rival-life')}
      </div>
      <div class="lanes">${LANES.map((_, i) => laneHtml(state, i)).join('')}</div>
      <div class="hand-zone">
        <div class="hand-head">
          <div class="player-meta"><b>YOU — keeper of the shallow ledger</b>
            <small>deck ${d.deck.length} · discard ${d.discard.length} · round ${d.round} · drafted ${state.run.drafted.length} · boons ${state.run.boons.length}</small></div>
          ${lifeBar(state.run.life, state.run.maxLife, 'player-life')}
          <div class="oxygen" title="Oxygen: commits and sonar pings both draw on this pool">◍ Oxygen <b>${oxygenLeftNow}</b><small>/${d.oxygen} left${sonar.spent ? ` · sonar −${sonar.spent}◍` : ''}</small>
            <span class="oxygen-pips">${'●'.repeat(Math.max(0, oxygenLeftNow))}${'○'.repeat(Math.min(spent, d.oxygen))}</span></div>
        </div>
        <div class="hand">${handHtml || '<div class="lane-empty">hand empty — SURFACE to draw</div>'}</div>
      </div>
      ${floaters}
    </section>
    <aside class="sidebar">
      <div class="wheel-combo">${wheelHtml(118)}
        <div class="combo-panel"><h3>COMBOS</h3>
          ${COMBO_PANEL.map((c) => `<div class="combo-row"><b>${c.name}</b><span>${c.text}</span></div>`).join('')}
        </div></div>
      ${sonarBannerHtml(state)}
      <div class="hint-banner ${hint ? 'on' : ''}">${hint
        ? `💡 ${esc(hint.banner)}<div class="hint-proj">${esc(hint.projectedLine)} · cost ${hint.cost}◍</div>`
        : '💡 Press <b>H</b> for hint search — every placement of your hand, evaluated against the predicted rival.'}</div>
      ${d.phase === 'revealed'
        ? `<button class="surface-btn next" data-action="next-round">NEXT ROUND ▸<small>Enter</small></button>`
        : `<button class="surface-btn" data-action="surface">SURFACE!<small>reveal all trenches · Enter</small></button>`}
      <div class="side-btns">
        <button data-action="hint">💡 Hint <kbd>H</kbd></button>
        <button data-action="sonar" class="sonar-btn ${sonar.armed ? 'armed' : ''}">◎ Sonar <kbd>P</kbd></button>
        <button data-action="undo">↩ Undo <kbd>U</kbd></button>
        <button data-action="concede">Concede</button>
      </div>
      <div class="log-panel"><h3>BATTLE LOG</h3>${logHtml}</div>
      <div class="keys-line">1–6 select · Q/W/E trench · P sonar · H hint · U undo · Enter SURFACE</div>
    </aside>
  </main>`;
}

// ------------------------------------------------------------ win / loss ---
// Deck composition bar for the draft screen: suit segments sized by count,
// so the deck being built reads at a glance next to the three offers.
function deckCompHtml(run) {
  const comp = deckComposition(run.deck);
  const segments = SUIT_ORDER.map((suit) => {
    const n = comp.suits[suit];
    return `<i style="width:${(n / comp.total) * 100}%;background:${SUITS[suit].color}" title="${SUITS[suit].name} ${n}"></i>`;
  }).join('');
  const legend = SUIT_ORDER.map((suit) =>
    `<span style="color:${SUITS[suit].color}">${SUITS[suit].glyph} ${SUITS[suit].name} <b>${comp.suits[suit]}</b></span>`).join('');
  return `<div class="deck-comp">
    <div class="comp-head"><b>YOUR DECK — ${comp.total} cards</b>
      <span>avg value ${comp.avgValue} · ${comp.royals} royals · curve ${comp.curve.low} low / ${comp.curve.mid} mid / ${comp.curve.high} high · ${run.drafted.length} drafted</span></div>
    <div class="comp-bar">${segments}</div>
    <div class="comp-legend">${legend}</div>
  </div>`;
}

// Reward stage 1: draft 1 of 3 cards into the run deck. Offers lean toward
// the suit that counters the next rival, and the screen says so.
function draftHtml(state) {
  const next = RIVALS[state.rivalIndex + 1];
  const counterSuit = SUIT_ORDER.find((suit) => counters(suit, next.suit));
  const picks = state.draftChoices.map((card, i) => `
    <div class="draft-pick" data-action="draft" data-index="${i}">
      ${cardHtml(card, { cls: 'draft-card', key: String(i + 1) })}
      <span class="rarity-tag ${card.royal ? 'royal' : ''}">${rarityOf(card)}${card.suit === counterSuit ? ' · COUNTERS ' + SUITS[next.suit].name.toUpperCase() : ''}</span>
    </div>`).join('');
  return `<h3 class="boon-head">DRAFT — pick 1 of 3 cards for your deck</h3>
    <div class="reward-sub">Offers lean <b style="color:${SUITS[counterSuit].color}">${SUITS[counterSuit].glyph} ${SUITS[counterSuit].name}</b> — it breaks ${esc(next.name.split(',')[0])}'s ${SUITS[next.suit].name}. The card you take shuffles into every later duel. Keys 1–3.</div>
    <div class="draft-row">${picks}</div>
    ${deckCompHtml(state.run)}`;
}

// Reward stage 2: the boon draft. From the Midnight Zone down the pool is
// legendary — gold frames, bigger effects, named as such.
function boonHtml(state) {
  const legendary = state.boonChoices.some((b) => b.tier === 'legendary');
  return `<h3 class="boon-head ${legendary ? 'legendary' : ''}">${legendary ? '✦ LEGENDARY BOON — pick 1 of 3 ✦' : 'Draft a boon before the next trench'}</h3>
    ${state.lastDraftName ? `<div class="reward-sub">Drafted <b>${esc(state.lastDraftName)}</b> — your deck is ${state.run.deck.length} cards now.</div>` : ''}
    <div class="boon-row">${state.boonChoices.map((b, i) => `
      <button class="boon-card ${b.tier === 'legendary' ? 'legendary' : ''}" data-action="boon" data-index="${i}">
        ${b.tier === 'legendary' ? '<span class="boon-tier">LEGENDARY</span>' : ''}
        <span class="boon-icon">${b.icon}</span><b>${esc(b.name)}</b><span>${esc(b.text)}</span>
        <span class="boon-key">key ${i + 1}</span>
      </button>`).join('')}</div>`;
}

// The loss bill: the final round trench by trench with the cards that beat
// you named, then the duel autopsy — trenches, biggest hit, the suit the
// rival leaned on and what breaks it. No bare "you lose".
function billHtml(state) {
  const rival = RIVALS[state.rivalIndex];
  const result = state.duel && state.duel.lastResult;
  const rows = result ? result.lanes.map((lane) => {
    const names = lane.rivalCards.map((c) => c.name).join(' + ') || '—';
    const parts = lane.rival.parts.map((part) => `${part.label} ${part.amount}`).join(' + ');
    const verdict = lane.winner === 'rival' ? `<b class="lose-text">−${lane.damage} ♥</b>`
      : lane.winner === 'player' ? `<b class="win-text">you took it</b>` : '<b class="draw-text">even</b>';
    return `<div class="bill-row">
      <span class="bill-lane">${esc(lane.lane)}</span>
      <span class="bill-score">${lane.player.total} <small>vs</small> <b>${lane.rival.total}</b></span>
      <span class="bill-cards">${esc(names)}<small>${esc(parts)}</small></span>
      <span class="bill-verdict">${verdict}</span>
    </div>`;
  }).join('') : '';
  const leaned = Object.entries(state.stats.rivalSuits || {}).sort((a, b) => b[1] - a[1])[0];
  const autopsy = leaned
    ? `${esc(rival.name.split(',')[0])} leaned on <b style="color:${SUITS[leaned[0]].color}">${SUITS[leaned[0]].glyph} ${SUITS[leaned[0]].name}</b> — ${leaned[1]} commits. ${SUITS[SUIT_ORDER.find((suit) => counters(suit, leaned[0]))].name} breaks it; draft for that.`
    : '';
  return `<div class="bill">
    <div class="bill-head"><span>THE BILL — final round</span>
      <span>${esc(rival.name)} still holds <b>${state.duel ? Math.max(0, state.duel.rivalLife) : '?'}/${state.duel ? state.duel.rivalMaxLife : '?'} ♥</b></span></div>
    ${rows}
    ${autopsy ? `<div class="bill-autopsy">👁 ${autopsy}</div>` : ''}
  </div>`;
}

export function endHtml(state, won) {
  const rival = RIVALS[state.rivalIndex];
  const isFinal = state.rivalIndex === RIVALS.length - 1;
  const reward = won && !isFinal
    ? (state.rewardStage === 'draft' ? draftHtml(state)
      : state.rewardStage === 'boon' ? boonHtml(state)
      : `<div class="reward-sub done">✓ Drafted <b>${esc(state.lastDraftName)}</b> · deck ${state.run.deck.length} cards · boons ${state.run.boons.map(esc).join(', ')}</div>`)
    : '';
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
        <span>Trenches <b>${state.stats.lanesWon}W–${state.stats.lanesLost}L–${state.stats.lanesDrawn}D</b></span>
        <span>Damage dealt <b>${state.stats.damageDealt}</b></span>
        <span>Damage taken <b>${state.stats.damageTaken}</b></span>
        ${won ? `<span>Your Life <b>${Math.max(0, state.run.life)}/${state.run.maxLife}</b></span>`
              : `<span>Biggest hit <b>−${state.stats.biggestHit} ♥</b></span>`}
        <span>Deck <b>${state.run.deck.length} cards</b> (${state.run.drafted.length} drafted)</span>
      </div>
      ${won ? reward : billHtml(state)}
      <div class="title-btns center">
        ${won && !isFinal ? `<button class="big-btn primary" data-action="next-duel" ${state.rewardStage ? 'disabled' : ''}>▶ Next trench: ${esc(RIVALS[state.rivalIndex + 1].name)}</button>` : ''}
        ${won && isFinal ? `<button class="big-btn primary" data-action="campaign">🏆 Campaign complete</button>` : ''}
        ${!won ? `<button class="big-btn primary" data-action="duel" data-index="${state.rivalIndex}">↻ Retry this duel</button>` : ''}
        <button class="big-btn" data-action="campaign">Campaign</button>
        <button class="big-btn" data-action="title">Title</button>
      </div>
    </div>
    ${won && isFinal ? `<div class="end-fan">${[CARDS[11], CARDS[23], CARDS[35], CARDS[47]].map((c, i) =>
      `<div class="fan-card" style="transform:rotate(${(i - 1.5) * 10}deg)">${cardHtml(c)}</div>`).join('')}</div>` : ''}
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
