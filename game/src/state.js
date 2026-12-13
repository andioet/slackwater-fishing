// Shared game state + seeded RNG (same seed, same day).
import { DAY_START } from './config.js';

let seed = 7;
export function setSeed(n) { seed = (n >>> 0) || 7; }
export function rng() { // mulberry32
  seed = (seed + 0x6D2B79F5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rand = (a, b) => a + rng() * (b - a);

export const S = {
  phase: 'menu', // menu idle charging flying waiting bite fight caught shop dayend
  paused: false, muted: false, t: 0,
  spot: 0, hour: DAY_START, coins: 40, earnedToday: 0, score: 0,
  log: [],            // {species, weight, value, sold, hour}
  gear: { rod: 0, reel: 0, line: 0, bait: 0 },
  power: 0, powerDir: 1, aim: -0.62,
  bobber: null,       // {x,y,vx,vy,zone}
  biteAt: 0, nibbleAt: 0, biteEnds: 0, hooked: null,
  fight: null,        // {species,weight,value,dist,tension,stamina,surge,surgeAt,slack,x,y}
  lastCatch: null, message: '', messageUntil: 0,
  splashes: [], ripples: [], onCatch: null, shot: null,
};
export function resetDay() {
  S.phase = 'idle'; S.paused = false; S.hour = DAY_START;
  S.coins = 40; S.earnedToday = 0; S.score = 0; S.log = [];
  S.gear = { rod: 0, reel: 0, line: 0, bait: 0 };
  S.bobber = null; S.fight = null; S.hooked = null; S.lastCatch = null;
  S.splashes = []; S.ripples = []; S.spot = 0;
}
export const catchCount = () => S.log.length;
export const unsoldValue = () => S.log.filter(c => !c.sold).reduce((a, c) => a + c.value, 0);
export function say(msg, secs = 2.6) {
  S.message = msg; S.messageUntil = S.t + secs;
  const el = document.getElementById('aria-status');
  if (el) el.textContent = msg;
}
