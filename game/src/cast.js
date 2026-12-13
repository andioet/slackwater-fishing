// Casting and waiting: charge power, aim, fly, float, read the bite.
// Nibbles are lies; the real bite plunges the bobber and rings the water.
import { S, rng, rand, say } from './state.js';
import { SPOTS, WATER_Y, ANGLER, activityAt } from './config.js';
import { pickSpecies, rollWeight } from './species.js';
import { rodMul, baitMul, baitRare } from './shop.js';
import { sfx } from './audio.js';

export function rodTip() {
  const bend = S.phase === 'fight' && S.fight ? S.fight.tension / 260 : 0;
  const a = S.aim + bend;
  return { x: ANGLER.x + Math.cos(a) * 150, y: ANGLER.y - 62 + Math.sin(a) * 150 };
}
export function startCharge() {
  if (S.phase !== 'idle') return;
  S.phase = 'charging'; S.power = 0; S.powerDir = 1;
}
export function releaseCast() {
  if (S.phase !== 'charging') return;
  const tip = rodTip();
  const speed = (330 + S.power * 5.2) * rodMul();
  S.bobber = { x: tip.x, y: tip.y, vx: Math.cos(S.aim) * speed * 0.92,
               vy: Math.sin(S.aim) * speed - 60, zone: 'near', landed: false };
  S.phase = 'flying'; sfx.cast();
}
export function zoneOf(x) { return x < 560 ? 'near' : x < 880 ? 'mid' : 'far'; }

function landBobber() {
  const b = S.bobber;
  b.y = WATER_Y + 4; b.landed = true; b.zone = zoneOf(b.x);
  S.phase = 'waiting'; sfx.plop();
  splash(b.x, WATER_Y, 10); ripple(b.x);
  const spot = SPOTS[S.spot];
  const wait = rand(2.2, 6.5) / (activityAt(S.hour) * spot.biteMul * baitMul());
  S.biteAt = S.t + Math.max(1.1, wait);
  S.nibbleAt = S.t + rand(0.7, Math.max(0.9, wait * 0.7));
  say(`Cast into the ${b.zone} water at ${spot.name}. Watch the bobber…`);
}
export function splash(x, y, n = 14, big = false) {
  for (let i = 0; i < n; i++)
    S.splashes.push({ x, y, vx: rand(-70, 70) * (big ? 1.8 : 1), vy: rand(-190, -40) * (big ? 1.5 : 1), life: rand(0.35, 0.8) });
}
export function ripple(x, big = false) {
  S.ripples.push({ x, r: big ? 14 : 6, max: big ? 110 : 52, a: 0.8 });
}

// Pressing during waiting: only the real bite hooks. Early = scared fish.
export function tryHook() {
  if (S.phase === 'bite') return true;
  if (S.phase === 'waiting') {
    say('Too soon — you scared it off. Cast again.');
    S.phase = 'idle'; S.bobber = null; sfx.splash();
  }
  return false;
}

export function updateCast(dt) {
  if (S.phase === 'charging') {
    S.power += S.powerDir * dt * 95;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  }
  if (S.phase === 'flying' && S.bobber) {
    const b = S.bobber;
    b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x > 1245) { b.x = 1245; b.vx = 0; }
    if (b.y >= WATER_Y + 4 && b.vy > 0) landBobber();
  }
  if (S.phase === 'waiting') {
    if (S.t >= S.nibbleAt && S.t < S.biteAt - 0.4) {
      S.nibbleAt = S.t + rand(0.9, 2.2);
      if (rng() < 0.75) { sfx.nibble(); ripple(S.bobber.x); S.bobber.dip = 0.22; }
    }
    if (S.t >= S.biteAt) {
      const spot = SPOTS[S.spot];
      const species = pickSpecies(rng, spot, S.bobber.zone, S.hour, baitRare());
      const weight = rollWeight(rng, species);
      S.hooked = { species, weight, value: Math.max(2, Math.round(weight * species.price)) };
      S.phase = 'bite';
      S.biteEnds = S.t + 0.95 + S.gear.bait * 0.12;
      sfx.bite(); ripple(S.bobber.x, true); splash(S.bobber.x, WATER_Y, 8);
      say('BITE! Strike now — Space / click!');
    }
  }
  if (S.phase === 'bite' && S.t > S.biteEnds) {
    say('It spat the hook… cast again.');
    S.phase = 'idle'; S.bobber = null; S.hooked = null;
  }
  if (S.bobber && S.bobber.dip > 0) S.bobber.dip = Math.max(0, S.bobber.dip - dt);
}
