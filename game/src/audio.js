// Tiny WebAudio synth: no assets, everything is an oscillator blip.
import { S } from './state.js';
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (S.muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  cast: () => tone(520, 0.28, 'sine', 0.07, 180),
  plop: () => { tone(240, 0.16, 'sine', 0.14, 90); tone(700, 0.08, 'triangle', 0.05, 400, 0.03); },
  nibble: () => tone(880, 0.07, 'triangle', 0.06),
  bite: () => { tone(1180, 0.12, 'square', 0.08); tone(1180, 0.14, 'square', 0.08, null, 0.15); },
  hook: () => tone(300, 0.2, 'sawtooth', 0.08, 720),
  splash: () => tone(180, 0.3, 'triangle', 0.12, 70),
  snap: () => tone(1400, 0.18, 'sawtooth', 0.12, 200),
  caught: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.11)),
  coin: () => { tone(1320, 0.1, 'square', 0.07); tone(1760, 0.18, 'square', 0.07, null, 0.08); },
  buy: () => [784, 988].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, null, i * 0.09)),
  click: () => tone(660, 0.06, 'triangle', 0.06),
  reelTick: () => tone(1500, 0.03, 'square', 0.025),
};
