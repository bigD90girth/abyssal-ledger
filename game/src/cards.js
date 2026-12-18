// ABYSSAL LEDGER — the 48-card codex: four suits on a counter wheel,
// twelve illustrated deep-sea species per suit, royal leviathans in gold.
// Every creature is drawn as inline SVG shapes in this file: no images.

export const SUITS = {
  fang:    { id: 'fang',    name: 'Fang',    glyph: '▲', color: '#ff6a55', deep: '#5c1710', counters: 'glow',    blurb: 'Fang bites Glow' },
  glow:    { id: 'glow',    name: 'Glow',    glyph: '●', color: '#3fe8e0', deep: '#0a3d42', counters: 'current', blurb: 'Glow blinds Current' },
  current: { id: 'current', name: 'Current', glyph: '≈', color: '#8f7bff', deep: '#241a52', counters: 'shell',   blurb: 'Current cracks Shell' },
  shell:   { id: 'shell',   name: 'Shell',   glyph: '◆', color: '#ffb84d', deep: '#4d2c05', counters: 'fang',    blurb: 'Shell breaks Fang' },
};
export const SUIT_ORDER = ['fang', 'glow', 'current', 'shell'];

// Does suit `a` counter suit `b` on the wheel? Fang>Glow>Current>Shell>Fang.
export function counters(a, b) { return SUITS[a] && SUITS[a].counters === b; }
export function counterOf(suit) { return SUIT_ORDER.find((s) => counters(s, suit)); }

export const KEYWORDS = {
  STRIKE:  { name: 'STRIKE',  text: 'Win its trench: +2 damage', color: '#ff6a55' },
  MEND:    { name: 'MEND',    text: 'Win its trench: heal 2', color: '#5ee88a' },
  GLIMPSE: { name: 'GLIMPSE', text: 'On reveal: draw 1 card', color: '#3fe8e0' },
  BULWARK: { name: 'BULWARK', text: '+2 if outnumbered in trench', color: '#ffb84d' },
  SWIFT:   { name: 'SWIFT',   text: '+1 total, refund 1 Oxygen', color: '#8f7bff' },
};

// name, species-art key, keyword — values and costs are stamped below so the
// curve is identical in every suit and the counter wheel decides, not rarity.
const ROSTER = {
  fang: [
    ['Hatchetfish Pup', 'fish', 'SWIFT'], ['Stoplight Loosejaw', 'angler', 'GLIMPSE'],
    ['Lizardfish', 'eel', 'STRIKE'], ['Viperfish', 'fangfish', 'STRIKE'],
    ['Fangtooth', 'fangfish', 'BULWARK'], ['Black Swallower', 'angler', 'MEND'],
    ['Dragonfish', 'dragon', 'STRIKE'], ['Gulper Eel', 'gulper', 'GLIMPSE'],
    ['Wolf Eel', 'eel', 'BULWARK'], ['Goblin Shark', 'shark', 'STRIKE'],
    ['Frilled Shark', 'shark', 'SWIFT'], ['LEVIATHAN OF TEETH', 'leviathan', 'STRIKE'],
  ],
  glow: [
    ['Lanternfish', 'fish', 'GLIMPSE'], ['Firefly Squid', 'squid', 'SWIFT'],
    ['Crystal Jelly', 'jelly', 'MEND'], ['Flashlight Fish', 'fish', 'GLIMPSE'],
    ['Barreleye', 'barreleye', 'GLIMPSE'], ['Comb Jelly', 'jelly', 'BULWARK'],
    ['Atolla Jelly', 'jelly', 'MEND'], ['Siphonophore', 'siphon', 'SWIFT'],
    ['Vampire Squid', 'squid', 'BULWARK'], ['Anglerfish Matron', 'angler', 'STRIKE'],
    ['Glass Octopus', 'octopus', 'GLIMPSE'], ['LEVIATHAN OF LANTERNS', 'leviathan', 'MEND'],
  ],
  current: [
    ['Sea Pig', 'isopod', 'MEND'], ['Tripod Fish', 'fish', 'BULWARK'],
    ['Cusk Eel', 'eel', 'SWIFT'], ['Glass Squid', 'squid', 'SWIFT'],
    ['Grenadier', 'eel', 'GLIMPSE'], ['Pelican Eel', 'gulper', 'STRIKE'],
    ['Dumbo Octopus', 'octopus', 'MEND'], ['Oarfish Drifter', 'dragon', 'SWIFT'],
    ['Coffinfish', 'angler', 'BULWARK'], ['Sixgill Shark', 'shark', 'STRIKE'],
    ['Giant Squid', 'squid', 'STRIKE'], ['LEVIATHAN OF TIDES', 'leviathan', 'SWIFT'],
  ],
  shell: [
    ['Vent Mussel', 'shell', 'BULWARK'], ['Pompeii Worm', 'worm', 'MEND'],
    ['Chiton', 'isopod', 'BULWARK'], ['Squat Lobster', 'crab', 'SWIFT'],
    ['Sea Spider', 'spider', 'GLIMPSE'], ['Tube Worm Colony', 'worm', 'MEND'],
    ['Yeti Crab', 'crab', 'BULWARK'], ['Giant Isopod', 'isopod', 'BULWARK'],
    ['Vent Shrimp', 'shrimp', 'SWIFT'], ['Snailfish', 'fish', 'GLIMPSE'],
    ['King Crab', 'crab', 'STRIKE'], ['LEVIATHAN OF ARMOUR', 'leviathan', 'BULWARK'],
  ],
};

const VALUES = [2, 3, 3, 4, 4, 5, 5, 6, 7, 7, 8, 10];

function buildCards() {
  const cards = [];
  for (const suit of SUIT_ORDER) {
    ROSTER[suit].forEach(([name, art, keyword], i) => {
      const value = VALUES[i];
      cards.push({
        id: `${suit}-${i + 1}`,
        name, art, keyword, suit, value,
        cost: Math.max(1, Math.ceil(value / 3)),
        royal: i >= 10, // top two of each suit wear the gold frame
        leviathan: i === 11,
      });
    });
  }
  return cards;
}

export const CARDS = buildCards();
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export function cardsOfSuit(suit) { return CARDS.filter((c) => c.suit === suit); }

// ---------------------------------------------------------------------------
// Creature art. Each species is a big readable silhouette built from paths,
// ellipses and strokes in the suit colour with a bioluminescent glow accent.
// ViewBox is 100x78; the card frame crops nothing important.
// ---------------------------------------------------------------------------
function eyes(x, y, glow, r = 3.2) {
  return `<circle cx="${x}" cy="${y}" r="${r + 2.6}" fill="${glow}" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="#eafffb"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#04141a"/>`;
}
function teeth(x, y, n, gap, len, flip = 1) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<path d="M${x + i * gap} ${y} l${gap * 0.42} ${len * flip} l${gap * 0.42} ${-len * flip} Z" fill="#f4fbff"/>`;
  return s;
}
function spots(pts, glow, r = 2.4) {
  return pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}" opacity=".9"/>`).join('');
}

const ART = {
  fish: (c, g) => `
    <path d="M8 39 Q34 12 66 20 Q92 27 94 39 Q92 51 66 58 Q34 66 8 39Z" fill="${c}"/>
    <path d="M10 39 L-2 22 L2 39 L-2 56 Z" fill="${c}" opacity=".75" transform="translate(6 0)"/>
    <path d="M40 22 Q52 8 66 16 Q54 24 46 28Z" fill="${g}" opacity=".8"/>
    <path d="M44 56 Q56 70 68 62 Q56 54 48 50Z" fill="${g}" opacity=".65"/>
    ${spots([[30, 46], [42, 50], [54, 52], [66, 50]], g)}${eyes(78, 34, g)}`,
  fangfish: (c, g) => `
    <path d="M6 44 Q26 18 58 20 Q90 22 96 40 Q88 58 56 60 Q24 62 6 44Z" fill="${c}"/>
    <path d="M12 40 L0 24 L6 42 L0 58 Z" fill="${c}" opacity=".7" transform="translate(4 0)"/>
    <path d="M58 44 Q80 40 96 40 Q82 52 60 54Z" fill="#160a08"/>
    ${teeth(62, 45, 5, 6.4, 9)}${teeth(64, 52, 4, 6.4, 7, -1)}
    <path d="M34 22 Q46 6 60 14 Q48 22 40 28Z" fill="${g}" opacity=".85"/>${eyes(72, 32, g, 3.8)}`,
  angler: (c, g) => `
    <path d="M50 16 Q56 2 72 4" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="75" cy="6" r="7" fill="${g}" opacity=".3"/><circle cx="75" cy="6" r="3.6" fill="${g}"/>
    <ellipse cx="48" cy="46" rx="38" ry="27" fill="${c}"/>
    <path d="M14 46 L0 30 L4 47 L0 62Z" fill="${c}" opacity=".7" transform="translate(4 0)"/>
    <path d="M52 52 Q74 44 88 50 Q76 64 54 64Z" fill="#12060a"/>
    ${teeth(56, 54, 5, 6, 8)}${teeth(58, 61, 4, 6, 6, -1)}
    <path d="M30 66 Q40 78 52 72 Q42 64 34 60Z" fill="${g}" opacity=".7"/>${eyes(66, 38, g, 3.6)}`,
  eel: (c, g) => `
    <path d="M4 62 Q26 62 34 44 Q42 26 62 26 Q84 26 94 38" stroke="${c}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M4 62 Q26 62 34 44 Q42 26 62 26 Q84 26 94 38" stroke="${g}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".65" stroke-dasharray="2 9"/>
    <path d="M86 30 Q98 34 97 44 Q88 50 80 44Z" fill="${c}"/>${teeth(86, 44, 3, 4.6, 6)}
    <path d="M30 34 Q20 22 30 14 Q38 24 38 34Z" fill="${g}" opacity=".8"/>${eyes(88, 37, g, 3)}`,
  gulper: (c, g) => `
    <path d="M88 52 Q98 66 92 76" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="92" cy="76" r="3.4" fill="${g}"/>
    <ellipse cx="44" cy="42" rx="40" ry="30" fill="${c}"/>
    <path d="M44 30 Q78 22 86 40 Q78 60 44 58 Q30 44 44 30Z" fill="#10060c"/>
    ${teeth(50, 34, 6, 5.6, 7)}${spots([[22, 30], [16, 44], [24, 58]], g)}${eyes(38, 26, g, 3.4)}`,
  dragon: (c, g) => `
    <path d="M2 58 Q30 58 40 40 Q50 22 74 20 Q92 19 97 32" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M36 34 L24 12 L46 24Z" fill="${g}" opacity=".85"/>
    <path d="M56 26 L50 4 L68 18Z" fill="${g}" opacity=".7"/>
    <path d="M84 24 Q99 26 98 38 Q90 46 80 40Z" fill="${c}"/>${teeth(85, 39, 3, 4.6, 7)}
    ${spots([[22, 52], [38, 42], [56, 28]], g)}${eyes(89, 31, g, 3.2)}`,
  shark: (c, g) => `
    <path d="M4 42 Q34 18 68 24 Q92 28 97 40 Q90 54 62 58 Q28 62 4 42Z" fill="${c}"/>
    <path d="M8 40 L-4 20 L2 41 L-4 60Z" fill="${c}" opacity=".75" transform="translate(8 0)"/>
    <path d="M44 24 L54 4 L64 24Z" fill="${c}"/>
    <path d="M46 56 L38 74 L60 60Z" fill="${c}" opacity=".85"/>
    <path d="M70 48 Q86 44 95 42 Q86 54 72 55Z" fill="#0d0a12"/>${teeth(74, 49, 4, 5, 6)}
    <path d="M64 32 q3 8 0 16 M70 32 q3 8 0 16" stroke="${g}" stroke-width="2.4" fill="none" opacity=".8"/>${eyes(82, 36, g, 3)}`,
  squid: (c, g) => `
    <path d="M50 2 Q72 16 70 40 Q68 54 50 54 Q32 54 30 40 Q28 16 50 2Z" fill="${c}"/>
    <path d="M32 14 L14 26 L32 30Z M68 14 L86 26 L68 30Z" fill="${c}" opacity=".8"/>
    ${[34, 43, 52, 61].map((x, i) => `<path d="M${x} 52 Q${x - 6 + i * 3} 66 ${x - 2} 76" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
    ${spots([[42, 24], [58, 24], [50, 36]], g, 2.8)}${eyes(41, 44, g, 3.4)}${eyes(59, 44, g, 3.4)}`,
  octopus: (c, g) => `
    <path d="M22 46 Q20 12 50 8 Q80 12 78 46 Q64 56 50 56 Q36 56 22 46Z" fill="${c}"/>
    <path d="M24 22 Q8 10 4 24 Q14 36 26 34Z M76 22 Q92 10 96 24 Q86 36 74 34Z" fill="${g}" opacity=".85"/>
    ${[28, 40, 52, 64].map((x, i) => `<path d="M${x} 54 Q${x - 8} 68 ${x + (i % 2 ? 6 : -4)} 76" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}
    ${spots([[38, 24], [62, 24], [50, 16]], g)}${eyes(39, 42, g, 3.6)}${eyes(61, 42, g, 3.6)}`,
  jelly: (c, g) => `
    <path d="M16 40 Q16 6 50 4 Q84 6 84 40 Q68 48 50 48 Q32 48 16 40Z" fill="${c}" opacity=".92"/>
    <path d="M24 34 Q26 14 44 10 M76 34 Q74 14 56 10" stroke="${g}" stroke-width="3" fill="none" opacity=".8"/>
    ${[28, 40, 52, 64, 74].map((x, i) => `<path d="M${x} 46 Q${x + (i % 2 ? 7 : -7)} 60 ${x} 76" stroke="${i % 2 ? g : c}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/>`).join('')}
    ${spots([[38, 26], [50, 20], [62, 26]], g, 3)}`,
  barreleye: (c, g) => `
    <path d="M8 46 Q30 24 62 28 Q90 31 94 44 Q88 58 58 60 Q28 62 8 46Z" fill="${c}"/>
    <path d="M12 44 L0 28 L5 45 L0 60Z" fill="${c}" opacity=".7" transform="translate(4 0)"/>
    <path d="M58 30 Q58 12 76 14 Q90 17 88 32 Q74 40 62 36Z" fill="${g}" opacity=".4"/>
    <circle cx="72" cy="26" r="6" fill="${g}"/><circle cx="72" cy="26" r="2.6" fill="#04141a"/>
    <path d="M40 58 Q50 72 62 64 Q52 56 44 52Z" fill="${g}" opacity=".7"/>${spots([[28, 48], [40, 52]], g)}`,
  siphon: (c, g) => `
    <path d="M6 20 Q36 6 62 18 Q88 30 94 52" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${[[16, 16], [32, 12], [48, 14], [64, 22], [78, 34], [88, 48]].map(([x, y], i) =>
      `<circle cx="${x}" cy="${y}" r="${7 - i * 0.4}" fill="${i % 2 ? g : c}" opacity=".95"/><path d="M${x} ${y + 6} q${i % 2 ? 6 : -6} 12 0 22" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('')}`,
  isopod: (c, g) => `
    <ellipse cx="50" cy="42" rx="42" ry="27" fill="${c}"/>
    ${[-28, -17, -6, 5, 16, 27].map((dx) => `<path d="M${50 + dx} 18 Q${50 + dx + 4} 42 ${50 + dx} 66" stroke="${g}" stroke-width="2.6" fill="none" opacity=".55"/>`).join('')}
    ${[22, 36, 50, 64, 78].map((x) => `<path d="M${x} 64 l-6 12 M${x} 64 l6 12" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`).join('')}
    <path d="M86 30 Q98 22 100 12 M88 38 Q100 36 104 28" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round" transform="translate(-4 0)"/>${eyes(82, 36, g, 3.2)}`,
  crab: (c, g) => `
    <ellipse cx="50" cy="46" rx="30" ry="19" fill="${c}"/>
    <circle cx="14" cy="28" r="13" fill="${c}"/><circle cx="86" cy="28" r="13" fill="${c}"/>
    <path d="M8 20 L20 30 M92 20 L80 30" stroke="#0a1418" stroke-width="4" stroke-linecap="round"/>
    ${[24, 38, 62, 76].map((x, i) => `<path d="M${x} 60 Q${x + (i < 2 ? -16 : 16)} 68 ${x + (i < 2 ? -20 : 20)} 76" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}
    <path d="M42 30 v-10 M58 30 v-10" stroke="${c}" stroke-width="4" stroke-linecap="round"/>${eyes(42, 17, g, 3)}${eyes(58, 17, g, 3)}
    ${spots([[40, 46], [50, 50], [60, 46]], g)}`,
  worm: (c, g) => `
    ${[24, 42, 60, 78].map((x, i) => `
      <path d="M${x - 7} 78 L${x - 4} ${34 + (i % 2) * 8} L${x + 4} ${34 + (i % 2) * 8} L${x + 7} 78Z" fill="${c}" opacity="${0.75 + i * 0.08}"/>
      <circle cx="${x}" cy="${28 + (i % 2) * 8}" r="10" fill="${g}" opacity=".32"/>
      ${[-7, 0, 7].map((dx) => `<path d="M${x} ${34 + (i % 2) * 8} q${dx} -14 ${dx * 1.6} -20" stroke="${g}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`).join('')}`).join('')}`,
  shell: (c, g) => `
    <path d="M50 6 Q86 22 88 52 Q86 72 50 74 Q14 72 12 52 Q14 22 50 6Z" fill="${c}"/>
    ${[-26, -14, 0, 14, 26].map((dx) => `<path d="M50 10 Q${50 + dx} 40 ${50 + dx * 1.25} 70" stroke="${g}" stroke-width="3" fill="none" opacity=".6"/>`).join('')}
    <path d="M18 52 Q50 64 82 52" stroke="#0a1418" stroke-width="4" fill="none" opacity=".5"/>${spots([[50, 34]], g, 4)}`,
  spider: (c, g) => `
    ${[0, 1, 2, 3].map((i) => `<path d="M44 ${38 + i * 4} Q18 ${26 + i * 12} 6 ${52 + i * 8}" stroke="${c}" stroke-width="4.4" fill="none" stroke-linecap="round"/>
      <path d="M56 ${38 + i * 4} Q82 ${26 + i * 12} 94 ${52 + i * 8}" stroke="${c}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`).join('')}
    <ellipse cx="50" cy="44" rx="15" ry="19" fill="${c}"/>${spots([[50, 36], [50, 48]], g, 3)}${eyes(45, 28, g, 2.8)}${eyes(55, 28, g, 2.8)}`,
  shrimp: (c, g) => `
    <path d="M16 58 Q14 26 48 18 Q80 12 90 34 Q96 52 78 60" stroke="${c}" stroke-width="14" fill="none" stroke-linecap="round"/>
    ${[30, 44, 58, 72].map((x, i) => `<path d="M${x} ${22 + i * 3} v16" stroke="${g}" stroke-width="2.6" opacity=".6"/>`).join('')}
    <path d="M86 30 Q100 16 104 4 M90 38 Q104 34 108 24" stroke="${c}" stroke-width="3.4" fill="none" stroke-linecap="round" transform="translate(-6 2)"/>
    ${[34, 48, 62].map((x) => `<path d="M${x} 58 l-4 14" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`).join('')}${eyes(84, 36, g, 3.4)}`,
  leviathan: (c, g) => `
    <path d="M2 48 Q22 14 58 16 Q90 18 98 38 Q92 62 54 64 Q20 66 2 48Z" fill="${c}"/>
    <path d="M8 44 L-6 18 L2 46 L-6 70Z" fill="${c}" opacity=".8" transform="translate(8 0)"/>
    <path d="M34 18 L44 -2 L54 18Z M56 16 L68 -2 L76 18Z" fill="${g}" opacity=".9" transform="translate(0 4)"/>
    <path d="M40 62 L30 78 L56 66Z" fill="${c}"/>
    <path d="M62 48 Q82 42 97 40 Q88 58 64 58Z" fill="#140806"/>
    ${teeth(66, 48, 5, 6, 9)}${teeth(68, 55, 4, 6, 7, -1)}
    ${spots([[24, 40], [36, 48], [48, 52]], g, 3)}${eyes(76, 32, g, 4.2)}`,
};

// Full inline SVG for a card's illustration panel. The creature is scaled
// up past the frame edges so the art fills its panel instead of floating
// in empty water; behind it sit light rays, a rock floor and plankton in
// the suit colour, so no card face is ever a flat void.
export function creatureSvg(card, cls = '') {
  const suit = SUITS[card.suit];
  const draw = ART[card.art] || ART.fish;
  return `<svg class="creature ${cls}" viewBox="0 0 100 78" aria-hidden="true">`
    + `<polygon points="6,0 30,0 12,78 -8,78" fill="#eafffb" opacity=".05"/>`
    + `<polygon points="58,0 74,0 62,78 44,78" fill="#eafffb" opacity=".04"/>`
    + `<path d="M0 78 L0 68 L18 62 L34 70 L52 63 L70 71 L86 64 L100 69 L100 78Z" fill="#02141d" opacity=".55"/>`
    + `<circle cx="14" cy="16" r="2.2" fill="${suit.color}" opacity=".55"/><circle cx="88" cy="64" r="2.8" fill="#bffbff" opacity=".45"/>`
    + `<circle cx="72" cy="10" r="1.8" fill="#bffbff" opacity=".5"/><circle cx="30" cy="8" r="1.5" fill="${suit.color}" opacity=".5"/>`
    + `<circle cx="92" cy="30" r="1.6" fill="${suit.color}" opacity=".45"/><circle cx="8" cy="44" r="1.7" fill="#bffbff" opacity=".4"/>`
    + `<g transform="translate(-7 -6) scale(1.14)">`
    + draw(suit.color, card.royal ? '#ffd76a' : '#aef7ff') + `</g></svg>`;
}
