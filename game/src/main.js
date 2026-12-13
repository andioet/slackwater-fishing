// Slackwater entry point: input, the day clock, overlays
// (menu / caught card / shop / day-end), and screenshot staging.
import { S, resetDay, setSeed, say, catchCount, unsoldValue } from './state.js';
import { SPOTS, DAY_SECONDS, DAY_END, ANGLER, clockText, phaseName } from './config.js';
import { SPECIES, RARITY_COLOR } from './species.js';
import { startCharge, releaseCast, tryHook, updateCast } from './cast.js';
import { startFight, updateFight } from './fight.js';
import { shopHTML, sellAll, buyGear, logRowsHTML } from './shop.js';
import { draw, hudText } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const toast = document.getElementById('toast');
const hint = document.getElementById('hint');
const hud = document.getElementById('hud');
const params = new URLSearchParams(location.search);
let holding = false, dayCount = 1;

const HINTS = {
  menu: 'Press Enter or click Start', idle: 'Hold Space / mouse to charge a cast · 1-3 change spot · S shop',
  charging: 'Release to throw — farther water, rarer fish!',
  flying: '…', waiting: 'Watch the bobber. Nibbles lie — strike only on the plunge!',
  bite: 'BITE! Strike NOW — Space / click!',
  fight: 'Hold to reel · ease off when it surges · never let it go slack',
  caught: 'Counted in the log!', shop: 'Sell, upgrade, get back out there',
  dayend: 'Dusk. That is the day.',
};

function showOverlay(html) { overlay.innerHTML = html; overlay.classList.remove('hidden'); }
function hideOverlay() { overlay.classList.add('hidden'); overlay.innerHTML = ''; }

function showMenu() {
  S.phase = 'menu';
  showOverlay(`<div class="panel">
    <h1>🎣 SLACKWATER</h1>
    <p>One day, dawn to dusk. Three spots, ten species, one creaking rod.</p>
    <div class="how">
      🎯 <b>Cast:</b> hold <b>Space</b>/mouse to charge, aim with mouse or ←→, release to throw.
      Far water holds rarer fish.<br>
      👀 <b>Read the bite:</b> nibbles are lies. Strike only when the bobber plunges and rings.<br>
      🧵 <b>Fight:</b> hold to reel, <b>ease off on surges</b> or the line snaps; go slack too long and it slips free.<br>
      🕐 <b>Time matters:</b> dawn and dusk bite hard, midday naps. Species keep their own hours.<br>
      🧺 <b>Sell &amp; upgrade</b> (S): rod, reel, line and bait all change the next cast.
    </div>
    <button id="btn-start" class="big-btn">Start the day — 05:30, dawn bite</button>
    <p class="dim">Keys: 1-3 spots · S shop · P pause · M mute · ? help</p>
  </div>`);
  document.getElementById('btn-start').onclick = startDay;
}
function startDay() { resetDay(); hideOverlay(); sfx.click();
  say('Dawn at the Old Dock. The perch are waking up — cast!'); syncSpots(); }

S.onCatch = (entry) => {
  const sp = entry.species;
  showOverlay(`<div class="panel caught-card">
    <span class="rarity" style="background:${RARITY_COLOR[sp.rarity]}">${sp.rarity}</span>
    <div class="caught-name">${sp.name}</div>
    <p class="caught-stats">${entry.weight.toFixed(2)} kg · worth ${entry.value}¢</p>
    <p>Fish #${catchCount()} in today's log · basket now ${unsoldValue()}¢ unsold</p>
    <button id="btn-keep" class="big-btn">Keep fishing</button>
    <button id="btn-caught-shop" class="big-btn ghost">🧺 Shop / log</button>
  </div>`);
  document.getElementById('btn-keep').onclick = () => { hideOverlay(); S.phase = 'idle'; };
  document.getElementById('btn-caught-shop').onclick = openShop;
};

function openShop() {
  if (!['idle', 'caught', 'shop'].includes(S.phase)) { say('Finish this cast first — then the shop.'); return; }
  S.phase = 'shop'; showOverlay(shopHTML());
  document.getElementById('btn-sell').onclick = () => { sellAll(); openShop(); };
  document.getElementById('btn-close-shop').onclick = closeShop;
  overlay.querySelectorAll('[data-buy]').forEach(b =>
    b.onclick = () => { buyGear(b.dataset.buy); openShop(); });
}
function closeShop() { hideOverlay(); S.phase = 'idle'; }

function showDayEnd() {
  S.phase = 'dayend'; S.fight = null; S.bobber = null;
  const best = S.log.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  const species = new Set(S.log.map(c => c.species.id)).size;
  showOverlay(`<div class="panel">
    <h2>🌇 Dusk — what the day was worth</h2>
    <div class="dayend-stats">
      🐟 ${catchCount()} fish caught · ${species} species<br>
      🪙 Earned selling: ${S.earnedToday}¢ · still in basket: ${unsoldValue()}¢<br>
      🏆 Best catch: ${best ? `${best.species.name}, ${best.weight.toFixed(2)} kg (${best.value}¢)` : 'the one that got away'}<br>
      ⭐ Score ${S.score} · coins in pocket ${S.coins}¢
    </div>
    <h3>Today's log</h3><div class="log-list">${logRowsHTML(6)}</div>
    <button id="btn-sell-end" class="big-btn">Sell the basket (+${unsoldValue()}¢)</button>
    <button id="btn-new-day" class="big-btn ghost">New day (R)</button>
  </div>`);
  document.getElementById('btn-sell-end').onclick = () => { sellAll(); showDayEnd(); };
  document.getElementById('btn-new-day').onclick = () => { dayCount++; setSeed(7 + dayCount * 131); startDay(); };
}

function press() {
  if (S.paused || S.shot) return;
  if (S.phase === 'idle') startCharge();
  else if (S.phase === 'waiting' || S.phase === 'bite') {
    if (tryHook()) startFight();
  }
}
function release() {
  if (S.phase === 'charging') releaseCast();
}
canvas.addEventListener('mousedown', e => { holding = true; press(); });
window.addEventListener('mouseup', () => { holding = false; release(); });
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width;
  const my = (e.clientY - r.top) * 720 / r.height;
  const a = Math.atan2(my - (ANGLER.y - 62), mx - ANGLER.x);
  S.aim = Math.max(-1.18, Math.min(-0.14, a));
});
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); holding = true; press(); }
  else if (k === 'enter' && S.phase === 'menu') startDay();
  else if (['1', '2', '3'].includes(k)) setSpot(+k - 1);
  else if (k === 's') S.phase === 'shop' ? closeShop() : openShop();
  else if (k === 'p' || k === 'escape') {
    if (S.phase === 'shop') closeShop();
    else if (!['menu', 'caught', 'dayend'].includes(S.phase)) { S.paused = !S.paused; say(S.paused ? 'Paused.' : 'Back to it.'); }
  }
  else if (k === 'm') toggleMute();
  else if (k === '?') showHelp();
  else if (k === 'r' && S.phase === 'dayend') document.getElementById('btn-new-day')?.click();
  else if (k === 'arrowleft') S.aim = Math.max(-1.18, S.aim - 0.06);
  else if (k === 'arrowright') S.aim = Math.min(-0.14, S.aim + 0.06);
});
window.addEventListener('keyup', e => {
  if (e.key === ' ') { holding = false; release(); }
});
function setSpot(i) {
  if (!['idle', 'menu'].includes(S.phase)) { say('Reel in first, then move spots.'); return; }
  S.spot = i; syncSpots(); sfx.click();
  say(`${SPOTS[i].name} — ${SPOTS[i].blurb}. ${phaseName(S.hour)} at ${clockText(S.hour)}.`);
}
function syncSpots() {
  document.querySelectorAll('.spot-btn').forEach((b, i) =>
    b.classList.toggle('active', i === S.spot));
}
function toggleMute() {
  S.muted = !S.muted;
  document.getElementById('btn-sound').textContent = S.muted ? '🔇' : '🔊';
}
function showHelp() {
  const back = S.phase;
  showOverlay(`<div class="panel"><h2>How to fish Slackwater</h2>
    <div class="how">
      🎯 Hold Space/mouse: charge the cast. Aim with mouse/←→. Release to throw — NEAR/MID/FAR zones hold different fish.<br>
      👀 Small dips are nibbles. The real bite plunges the bobber with a ring and a <b>!</b> — strike inside the window.<br>
      🧵 Fight: hold to reel. When the fish surges (splash + warning), let go or tension snaps the line.
      Total slack lets it slip the hook. Tire it out, bring it to the net.<br>
      🕐 Dawn (05:30) and dusk bite best; midday is slow. Moon Trout keep dawn hours, Mudcat wait for evening,
      the Gilded Koi only shows at first light in far water.<br>
      🧺 Shop (S): sell the basket; rod = distance, reel = retrieve speed, line = tension limit, bait = bite speed &amp; rarity.
    </div>
    <button id="btn-help-close" class="big-btn">Back</button></div>`);
  document.getElementById('btn-help-close').onclick = () => {
    hideOverlay(); if (back === 'menu') showMenu(); };
}
const spotsNav = document.getElementById('spots');
SPOTS.forEach((sp, i) => {
  const b = document.createElement('button');
  b.className = 'spot-btn'; b.id = `spot-${sp.id}`;
  b.textContent = `${sp.key} ${sp.name}`; b.title = sp.blurb;
  b.onclick = () => setSpot(i); spotsNav.appendChild(b);
});
document.getElementById('btn-shop').onclick = () =>
  S.phase === 'shop' ? closeShop() : openShop();
document.getElementById('btn-pause').onclick = () => { S.paused = !S.paused; };
document.getElementById('btn-sound').onclick = toggleMute;
document.getElementById('btn-help').onclick = showHelp;

// ---- screenshot staging: real state, frozen mid-moment ----
function entry(id, weight, sold) {
  const species = SPECIES.find(s => s.id === id);
  return { species, weight, value: Math.max(2, Math.round(weight * species.price)), sold, hour: S.hour };
}
function stageShot(name) {
  S.shot = name; resetDay(); hideOverlay();
  if (name === 'cover') {
    S.spot = 2; S.hour = 18.55; S.coins = 132; S.earnedToday = 96; S.score = 1480;
    S.log = [entry('perch', .52, true), entry('dace', .38, true), entry('carp', 1.84, true),
      entry('pike', 2.21, false), entry('trout', 1.12, false), entry('bass', 2.4, false), entry('mudcat', 1.67, false)];
    const sp = SPECIES.find(s => s.id === 'sturgeon');
    S.fight = { species: sp, weight: 6.84, value: 534, dist: 470, startDist: 620, tension: 76,
      stamina: 58, surge: 0.8, surgeAt: 1e9, slack: 0, x: ANGLER.x + 60 + 470, y: 492, dir: 1, tickAt: 0 };
    S.phase = 'fight';
  } else if (name === 'caught') {
    S.spot = 1; S.hour = 7.15; S.coins = 74; S.earnedToday = 58; S.score = 920;
    S.log = [entry('minnow', .18, true), entry('perch', .44, true), entry('carp', 1.52, false),
      entry('pike', 1.96, false)];
    const e = entry('bass', 2.41, false); S.log.push(e); S.lastCatch = e; S.phase = 'caught';
    S.onCatch(e);
  } else if (name === 'shop') {
    S.spot = 0; S.hour = 16.4; S.coins = 148; S.earnedToday = 212; S.score = 1730;
    S.gear = { rod: 1, reel: 0, line: 1, bait: 1 };
    S.log = [entry('perch', .58, true), entry('carp', 2.05, true), entry('dace', .41, true),
      entry('trout', 1.34, false), entry('pike', 2.63, false), entry('bass', 1.88, false)];
    S.phase = 'idle'; openShop();
  } else if (name === 'dusk') {
    S.spot = 1; S.hour = 18.85; S.coins = 96; S.earnedToday = 140; S.score = 1210;
    S.log = [entry('perch', .5, true), entry('carp', 1.7, true), entry('mudcat', 1.9, false), entry('bass', 2.2, false)];
    S.phase = 'charging'; S.power = 68; S.aim = -0.72;
  }
  syncSpots();
}

setSeed(+(params.get('seed') || 7));
if (params.get('shot')) stageShot(params.get('shot'));
else showMenu();
syncSpots();

// QA / debugging handle (also handy in devtools).
window.__slack = { S, startDay, openShop, closeShop,
  forceBite: () => { if (S.phase === 'waiting') S.biteAt = S.t; } };

let last = performance.now(), lastHint = '';
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  S.t += dt;
  // particles always drift
  S.splashes = S.splashes.filter(p => (p.life -= dt) > 0);
  S.splashes.forEach(p => { p.vy += 540 * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
  S.ripples = S.ripples.filter(r => (r.r += dt * 46) < r.max && (r.a -= dt * 0.55) > 0);
  if (!S.paused && !S.shot && !['menu', 'shop', 'caught', 'dayend'].includes(S.phase)) {
    S.hour += dt / DAY_SECONDS * 14;
    updateCast(dt);
    if (S.phase === 'fight') updateFight(dt, holding);
    if (S.hour >= DAY_END && S.phase !== 'fight') { S.hour = DAY_END; showDayEnd(); }
  }
  draw(ctx);
  hud.textContent = hudText();
  const h = HINTS[S.phase] || '';
  if (h !== lastHint) { hint.textContent = h; lastHint = h; }
  if (S.message && S.t < S.messageUntil) { toast.textContent = S.message; toast.classList.remove('hidden'); }
  else toast.classList.add('hidden');
}
requestAnimationFrame(frame);
