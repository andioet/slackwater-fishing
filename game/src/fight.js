// The fight: reel to gain line, ease off when the fish surges.
// Tension past your line's limit snaps it; slack for long lets it slip
// the hook. Surges are telegraphed — read the fish, don't mash.
import { S, rand, rng, say } from './state.js';
import { WATER_Y, ANGLER } from './config.js';
import { reelMul, tensionMax } from './shop.js';
import { splash, ripple } from './cast.js';
import { sfx } from './audio.js';

export function startFight() {
  const h = S.hooked; if (!h) return;
  const dist = Math.max(90, (S.bobber ? S.bobber.x : 700) - ANGLER.x - 60);
  S.fight = {
    species: h.species, weight: h.weight, value: h.value,
    dist, startDist: dist, tension: 34, stamina: 100,
    surge: 0, surgeAt: S.t + rand(0.8, 1.6), slack: 0,
    x: ANGLER.x + 60 + dist, y: WATER_Y + 66, dir: 1, tickAt: 0,
  };
  S.phase = 'fight'; S.hooked = null; sfx.hook(); splash(S.fight.x, WATER_Y, 18, true);
  say(`Hooked a ${h.species.name}! Hold to reel — ease off on surges!`);
}

export function updateFight(dt, reeling) {
  const f = S.fight; if (!f) return;
  const power = f.species.fight * (0.45 + f.stamina / 130);
  // Surge cycle: calm -> telegraph shake -> run.
  if (S.t >= f.surgeAt && f.surge === 0) {
    f.surge = rand(0.7, 1.3); f.dir = rng() < 0.5 ? -1 : 1;
    sfx.splash(); splash(f.x, WATER_Y, 12);
  }
  if (f.surge > 0) {
    f.surge -= dt;
    f.dist += 46 * power * dt;
    f.tension += (reeling ? 62 : 14) * power * dt;
    if (f.surge <= 0) { f.surge = 0; f.surgeAt = S.t + rand(1.1, 2.4) * (1.6 - f.stamina / 160); }
  }
  if (reeling) {
    const gain = 95 * reelMul() * (f.surge > 0 ? 0.35 : 1);
    f.dist -= gain * dt;
    f.tension += (f.surge > 0 ? 30 : 17) * dt;
    f.stamina -= 7.5 * dt; f.slack = 0;
    if (S.t >= f.tickAt) { f.tickAt = S.t + 0.14; sfx.reelTick(); }
  } else {
    f.tension -= 46 * dt;
    f.dist += 9 * power * dt;
    f.stamina -= 1.6 * dt;
    if (f.tension < 9) f.slack += dt; else f.slack = Math.max(0, f.slack - dt * 2);
  }
  f.tension = Math.max(0, f.tension);
  f.stamina = Math.max(0, f.stamina);
  f.x = ANGLER.x + 60 + f.dist;
  f.y = WATER_Y + 58 + Math.sin(S.t * 3.1) * 16 + (f.surge > 0 ? -22 : 0);
  if (rng() < dt * 2.2) ripple(f.x);

  if (f.tension > tensionMax()) return endFight('snap');
  if (f.slack > 1.6) return endFight('slack');
  if (f.dist <= 6 || (f.stamina <= 0 && f.dist < 150)) return landFish();
  f.dist = Math.min(f.dist, 980);
}

function endFight(why) {
  const name = S.fight.species.name;
  if (why === 'snap') { sfx.snap(); say(`SNAP! The line broke — the ${name} is gone. Stronger line helps.`); }
  else say(`Too much slack — the ${name} slipped the hook. Keep gentle pressure on.`);
  splash(S.fight.x, WATER_Y, 20, true);
  S.fight = null; S.bobber = null; S.phase = 'idle';
}

function landFish() {
  const f = S.fight;
  const entry = { species: f.species, weight: f.weight, value: f.value, sold: false, hour: S.hour };
  S.log.push(entry); S.lastCatch = entry;
  S.score += f.value * 10 + Math.round(f.weight * 25);
  splash(ANGLER.x + 90, WATER_Y, 30, true); sfx.caught();
  S.fight = null; S.bobber = null; S.phase = 'caught';
  if (S.onCatch) S.onCatch(entry);
}
