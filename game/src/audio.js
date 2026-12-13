// audio.js — every sound is synthesised: steel, bowstring, ember, and
// the soft chime of a lantern being relit. No audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 1200, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.12, 0.04, 500); },
  sword() { noise(0.16, 0.14, 2600); tone(1180, 0.12, 'square', 0.03, 420); },
  bow() { tone(300, 0.14, 'sawtooth', 0.05, 90); noise(0.08, 0.06, 1800, 0.05); },
  fire() { noise(0.35, 0.16, 700); tone(160, 0.3, 'sawtooth', 0.05, 60); },
  heal() { tone(523, 0.25, 'sine', 0.08); tone(784, 0.35, 'sine', 0.08, null, 0.12); },
  miss() { noise(0.14, 0.07, 900); },
  crit() { tone(196, 0.3, 'square', 0.12, 98); noise(0.25, 0.16, 2000); },
  death() { tone(220, 0.6, 'triangle', 0.12, 55); },
  turnPlayer() { tone(440, 0.18, 'triangle', 0.09); tone(659, 0.28, 'triangle', 0.09, null, 0.14); },
  turnEnemy() { tone(233, 0.3, 'triangle', 0.1); tone(175, 0.4, 'triangle', 0.1, null, 0.16); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.16)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.1, null, i * 0.2)); },
};
