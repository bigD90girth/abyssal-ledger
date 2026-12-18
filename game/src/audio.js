// ABYSSAL LEDGER — sound with no assets: WebAudio synth sonar pings, card
// slides, reveal splashes and win/loss flourishes. Mute persists via save.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = !!value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.16, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur = 0.22, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, t);
  filter.frequency.exponentialRampToValueAtTime(180, t + dur);
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  select: () => tone(660, 0.08, 'sine', 0.06),
  commit: () => { tone(330, 0.12, 'triangle', 0.1, 220); noiseBurst(0.1, 0.04); },
  undo: () => tone(440, 0.1, 'triangle', 0.07, 300),
  hint: () => { tone(880, 0.14, 'sine', 0.07); tone(1318, 0.18, 'sine', 0.06, null, 0.09); },
  // The ping itself, then its echo coming back lower and later — the
  // rival heard that, and the sound says so.
  sonar: () => { tone(1568, 0.5, 'sine', 0.09, 1175); tone(784, 0.42, 'sine', 0.045, 659, 0.34); },
  shift: () => { tone(392, 0.16, 'triangle', 0.08, 587); noiseBurst(0.12, 0.03); },
  surface: () => { noiseBurst(0.4, 0.12); tone(196, 0.4, 'sine', 0.1, 392); },
  flip: (i = 0) => tone(520 + i * 90, 0.1, 'triangle', 0.08, 760 + i * 90, i * 0.07),
  hit: () => { tone(140, 0.24, 'sawtooth', 0.09, 70); noiseBurst(0.18, 0.08); },
  heal: () => { tone(523, 0.16, 'sine', 0.07); tone(784, 0.22, 'sine', 0.07, null, 0.1); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.16)),
  boon: () => { tone(740, 0.16, 'triangle', 0.09); tone(1108, 0.26, 'triangle', 0.09, null, 0.1); },
};
