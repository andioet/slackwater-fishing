// Drawing Slackwater: sky mood by the hour, spot scenery, the angler,
// line and bobber, species-true fish, and the meters that make the
// bite and the fight readable at a glance.
import { S, catchCount, unsoldValue } from './state.js';
import { W, H, WATER_Y, ANGLER, SPOTS, clockText, phaseName } from './config.js';
import { rodTip } from './cast.js';
import { tensionMax } from './shop.js';

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function skyColors(hour) {
  // dawn -> morning -> midday -> dusk keyframes
  const keys = [
    [5.5, '#3d4a7a', '#f2a56b'], [7.5, '#7ec8e3', '#ffe9c4'],
    [12, '#5db4e8', '#dff3e8'], [17, '#6fa8d8', '#f7d9a0'],
    [19.5, '#43356e', '#f2795c'],
  ];
  for (let i = 0; i < keys.length - 1; i++) {
    const [h0, t0, b0] = keys[i], [h1, t1, b1] = keys[i + 1];
    if (hour <= h1) { const t = (hour - h0) / (h1 - h0); return [mix(t0, t1, t), mix(b0, b1, t)]; }
  }
  return [keys.at(-1)[1], keys.at(-1)[2]];
}

export function drawFish(ctx, x, y, sp, scale = 1, dir = 1, angle = 0, alpha = 1) {
  const L = sp.len * scale, T = L * sp.tall;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  if (sp.tail === 'fork') { ctx.moveTo(-L * .42, 0); ctx.lineTo(-L * .68, -T * .62); ctx.lineTo(-L * .58, 0); ctx.lineTo(-L * .68, T * .62); }
  else if (sp.tail === 'veil') { ctx.moveTo(-L * .4, 0); ctx.quadraticCurveTo(-L * .85, -T * .9, -L * .72, 0); ctx.quadraticCurveTo(-L * .85, T * .9, -L * .4, 0); }
  else if (sp.tail === 'shark') { ctx.moveTo(-L * .42, 0); ctx.lineTo(-L * .66, -T * .85); ctx.lineTo(-L * .6, T * .3); ctx.lineTo(-L * .68, T * .55); }
  else { ctx.moveTo(-L * .42, 0); ctx.quadraticCurveTo(-L * .72, -T * .55, -L * .66, 0); ctx.quadraticCurveTo(-L * .72, T * .55, -L * .42, 0); }
  ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -T / 2, 0, T / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L * .48, 0);
  ctx.quadraticCurveTo(-L * .1, -T * .62, L * .28, -T * .34);
  ctx.quadraticCurveTo(L * .52, -T * .08, L * .52, 0);
  ctx.quadraticCurveTo(L * .52, T * .16, L * .26, T * .4);
  ctx.quadraticCurveTo(-L * .12, T * .6, -L * .48, 0);
  ctx.fill();
  // patterns, clipped to body
  ctx.save(); ctx.clip();
  ctx.globalAlpha = alpha * 0.55;
  if (sp.pattern === 'bars') { ctx.fillStyle = '#7a3c14'; for (let i = 0; i < 4; i++) ctx.fillRect(-L * .25 + i * L * .17, -T / 2, L * .07, T); }
  if (sp.pattern === 'stripe') { ctx.fillStyle = sp.fin; ctx.fillRect(-L * .5, -T * .07, L, T * .14); }
  if (sp.pattern === 'spots' || sp.pattern === 'speckle') {
    ctx.fillStyle = sp.pattern === 'spots' ? '#e8f3d0' : '#f5c6dd';
    for (let i = 0; i < 16; i++) { const px = -L * .4 + (i * 37 % 80) / 100 * L, py = Math.sin(i * 2.7) * T * .28;
      ctx.beginPath(); ctx.arc(px, py, 3.2 * scale + 1, 0, 7); ctx.fill(); }
  }
  if (sp.pattern === 'scales' || sp.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(60,35,15,.5)'; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-L * .3 + i * L * .13, -T * .22 + r * T * .24, L * .07, 0.2, 2.9); ctx.stroke(); }
  }
  if (sp.pattern === 'patches') { ctx.fillStyle = '#fff6da';
    [[-.2,-.1,.16],[.12,.12,.13],[.3,-.14,.1]].forEach(([px,py,r]) => { ctx.beginPath(); ctx.arc(px*L, py*T, r*L, 0, 7); ctx.fill(); }); }
  if (sp.pattern === 'shine') { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-L * .5, -T * .3, L, T * .16); }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.globalAlpha = alpha; ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(-L * .12, -T * .42); ctx.quadraticCurveTo(L * .05, -T * .85, L * .22, -T * .36); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(L * .08, T * .18); ctx.quadraticCurveTo(L * .0, T * .62, L * .26, T * .34); ctx.closePath(); ctx.fill();
  if (sp.pattern === 'whiskers') { ctx.strokeStyle = sp.belly; ctx.lineWidth = 2.4 * scale;
    [[-14],[14]].forEach(([dy]) => { ctx.beginPath(); ctx.moveTo(L * .48, dy * scale * .4);
      ctx.quadraticCurveTo(L * .72, dy * scale, L * .8, dy * scale * 1.7); ctx.stroke(); }); }
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 2.4 * scale;
  ctx.beginPath(); ctx.arc(L * .3, 0, T * .34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * .38, -T * .12, Math.min(9, Math.max(3, L * .045)), 0, 7); ctx.fill();
  ctx.fillStyle = '#17202a'; ctx.beginPath(); ctx.arc(L * .395, -T * .12, Math.min(5, Math.max(1.8, L * .026)), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(L * .5, T * .06, L * .035, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function scenery(ctx, spot) {
  // hills + treeline
  ctx.fillStyle = mix(spot.hill, '#2c3e50', S.hour > 18 ? 0.45 : 0.08);
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, WATER_Y - 66 - Math.sin(x * 0.006 + S.spot * 2) * 42 - (x % 240 === 0 ? 26 : 0));
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(20,50,35,.55)';
  for (let i = 0; i < 26; i++) { const x = (i * 197 + S.spot * 61) % W, y = WATER_Y - 58 - ((i * 53) % 46);
    ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x - 11, y + 8); ctx.lineTo(x + 11, y + 8); ctx.closePath(); ctx.fill(); }
  if (spot.id === 'channel') { // old bridge silhouette, far bank
    ctx.strokeStyle = 'rgba(38,44,58,.85)'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(1010, WATER_Y - 6, 190, Math.PI, 0); ctx.stroke();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(820, WATER_Y - 6); ctx.lineTo(1200, WATER_Y - 6); ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(860 + i * 75, WATER_Y - 8); ctx.lineTo(860 + i * 75, WATER_Y - 78 - Math.sin(i) * 22); ctx.stroke(); }
  }
}

function water(ctx, spot) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  const dusk = S.hour > 17.5 || S.hour < 6.5;
  g.addColorStop(0, mix(spot.water[0], '#e8845c', dusk ? 0.35 : 0));
  g.addColorStop(1, spot.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter + drifting sparkle
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + Math.sin(S.t * 0.7 + i) * 14 + W) % W;
    const y = WATER_Y + 12 + (i * 61) % (H - WATER_Y - 26);
    const len = 14 + (i * 29) % 44;
    ctx.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(S.t + i * 1.7));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // weeds / rocks below
  ctx.strokeStyle = 'rgba(46,110,74,.65)'; ctx.lineWidth = 4;
  const weeds = spot.id === 'reeds' ? 30 : spot.id === 'dock' ? 12 : 6;
  for (let i = 0; i < weeds; i++) {
    const x = 330 + (i * 131) % 900, sway = Math.sin(S.t * 1.3 + i) * 9;
    ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + sway, H - 70, x + sway * 1.8, H - 118 - (i % 4) * 22); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30,45,55,.5)';
  [[420, 672, 90], [760, 692, 130], [1080, 668, 80]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, 7); ctx.fill(); });
  // ambient fish shadows
  for (let i = 0; i < 5; i++) {
    const x = ((i * 331 + S.t * (14 + i * 5)) % 1050) + 300;
    const y = WATER_Y + 92 + (i * 57) % 150 + Math.sin(S.t * 2 + i) * 8;
    ctx.fillStyle = 'rgba(10,35,48,.34)';
    ctx.beginPath(); ctx.ellipse(x, y, 42, 11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 40, y); ctx.lineTo(x - 62, y - 13); ctx.lineTo(x - 62, y + 13); ctx.closePath(); ctx.fill();
  }
  // zone markers
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '700 15px system-ui';
  ctx.fillText('NEAR', 470, WATER_Y + 24); ctx.fillText('MID', 700, WATER_Y + 24); ctx.fillText('FAR', 1000, WATER_Y + 24);
  if (spot.id === 'channel') [[880], [1120]].forEach(([x]) => {
    ctx.fillStyle = '#d9534f'; ctx.beginPath(); ctx.arc(x, WATER_Y + 2 + Math.sin(S.t * 2 + x) * 3, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 9, WATER_Y - 1 + Math.sin(S.t * 2 + x) * 3, 18, 5); });
}

function foreground(ctx, spot) {
  if (spot.id === 'dock' || spot.id === 'channel') {
    ctx.fillStyle = '#6d4a2f';
    for (let i = 0; i < 7; i++) ctx.fillRect(28 + i * 46, 414, 42, 13);
    ctx.fillStyle = '#54371f';
    [56, 170, 300].forEach(x => ctx.fillRect(x, 414, 15, 120));
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(28, 424, 322, 4);
    // bucket + tackle box
    ctx.fillStyle = '#3f7f8c'; ctx.beginPath(); ctx.moveTo(96, 414); ctx.lineTo(104, 382); ctx.lineTo(140, 382); ctx.lineTo(148, 414); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5452f'; ctx.fillRect(288, 390, 52, 24); ctx.fillStyle = '#8c3220'; ctx.fillRect(288, 390, 52, 7);
  } else {
    ctx.fillStyle = '#5d7a45'; ctx.beginPath(); ctx.ellipse(150, 452, 260, 62, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3f6b3a'; ctx.lineWidth = 5;
    for (let i = 0; i < 34; i++) { const x = 16 + (i * 47) % 420, hgt = 90 + (i * 37) % 130;
      const sway = Math.sin(S.t * 1.4 + i * 0.8) * 8;
      ctx.beginPath(); ctx.moveTo(x, 470); ctx.quadraticCurveTo(x + sway, 470 - hgt * .6, x + sway * 1.7, 470 - hgt); ctx.stroke();
      if (i % 5 === 0) { ctx.fillStyle = '#7a5230'; ctx.fillRect(x + sway * 1.7 - 4, 470 - hgt, 8, 30); } }
  }
}

function angler(ctx) {
  const { x, y } = ANGLER, tip = rodTip();
  ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(x + 6, 420, 44, 8, 0, 0, 7); ctx.stroke();
  // legs, coat, head, hat
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 14, y + 14); ctx.moveTo(x, y - 6); ctx.lineTo(x + 18, y + 14); ctx.stroke();
  ctx.fillStyle = '#c65f33';
  ctx.beginPath(); ctx.moveTo(x - 20, y + 2); ctx.quadraticCurveTo(x - 24, y - 58, x, y - 66);
  ctx.quadraticCurveTo(x + 24, y - 58, x + 20, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(x + 3, y - 80, 15, 0, 7); ctx.fill();
  ctx.fillStyle = '#e3c878'; ctx.beginPath(); ctx.ellipse(x + 3, y - 90, 27, 7, -0.08, 0, 7); ctx.fill();
  ctx.fillRect(x - 11, y - 104, 28, 15);
  // arm to rod grip
  const grip = { x: x + 34, y: y - 44 };
  ctx.strokeStyle = '#c65f33'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 12, y - 52); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  // rod, bending under tension
  const bend = S.phase === 'fight' && S.fight ? S.fight.tension * 0.55 : S.phase === 'charging' ? -S.power * 0.22 : 0;
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 18, y - 30);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 + bend * 0.4, tip.x, tip.y + bend * 0.25);
  ctx.stroke();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(grip.x, grip.y + 9, 8, 0, 7); ctx.fill();
  return { x: tip.x, y: tip.y + bend * 0.25 };
}

function lineAndBobber(ctx, tip) {
  let target = null;
  if (S.phase === 'fight' && S.fight) {
    const sc = Math.min(1.5, 0.9 + S.fight.weight * 0.11);
    target = { x: S.fight.x - S.fight.species.len * sc * 0.5, y: S.fight.y - 4 };
  }
  else if (S.bobber) target = { x: S.bobber.x, y: S.bobber.y };
  if (!target) { // idle lure dangling
    target = { x: tip.x + 16, y: tip.y + 52 + Math.sin(S.t * 2) * 4 };
  }
  const slack = S.phase === 'fight' && S.fight ? Math.max(0, 46 - S.fight.tension * 0.5) : 34;
  ctx.strokeStyle = S.phase === 'fight' && S.fight && S.fight.tension > tensionMax() * 0.82 ? '#ff5a4e' : 'rgba(240,248,255,.9)';
  ctx.lineWidth = S.phase === 'fight' ? 2.6 : 1.8;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + slack, target.x, target.y);
  ctx.stroke();
  if (S.bobber && S.phase !== 'fight') {
    const b = S.bobber;
    const dip = S.phase === 'bite' ? 13 : (b.dip > 0 ? 6 : 0);
    const bob = b.landed ? Math.sin(S.t * 2.6) * 3 : 0;
    ctx.fillStyle = '#e33f33'; ctx.beginPath(); ctx.arc(b.x, b.y + bob + dip, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.arc(b.x, b.y + bob + dip, 11, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(b.x, b.y + bob + dip, 11, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e33f33'; ctx.fillRect(b.x - 2, b.y + bob + dip - 24, 4, 14);
    if (S.phase === 'bite') {
      const pulse = 1 + Math.sin(S.t * 14) * 0.14;
      ctx.save(); ctx.translate(b.x, b.y - 62); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#40260a'; ctx.font = '900 40px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('!', 0, 14); ctx.restore(); ctx.textAlign = 'left';
    }
  }
}

function meters(ctx) {
  if (S.phase === 'charging') {
    ctx.fillStyle = 'rgba(10,25,35,.78)'; roundRect(ctx, 440, 596, 400, 62, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 19px system-ui';
    ctx.fillText('CAST POWER — release to throw!', 462, 622);
    ctx.fillStyle = '#274b5c'; roundRect(ctx, 462, 632, 356, 16, 8); ctx.fill();
    const g = ctx.createLinearGradient(462, 0, 818, 0);
    g.addColorStop(0, '#57b06e'); g.addColorStop(0.7, '#ffb020'); g.addColorStop(1, '#e33f33');
    ctx.fillStyle = g; roundRect(ctx, 462, 632, 356 * S.power / 100, 16, 8); ctx.fill();
  }
  if (S.phase === 'fight' && S.fight) {
    const f = S.fight, max = tensionMax();
    ctx.fillStyle = 'rgba(10,25,35,.82)'; roundRect(ctx, 340, 78, 600, 104, 16); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 25px system-ui';
    ctx.fillText(f.surge > 0 ? '⚠ SURGE — EASE OFF!' : 'LINE TENSION — hold to reel', 366, 112);
    ctx.fillStyle = '#274b5c'; roundRect(ctx, 366, 124, 548, 24, 12); ctx.fill();
    const frac = Math.min(1, f.tension / max);
    ctx.fillStyle = frac > 0.82 ? '#ff5a4e' : frac > 0.58 ? '#ffb020' : '#57d977';
    roundRect(ctx, 366, 124, 548 * frac, 24, 12); ctx.fill();
    ctx.fillStyle = '#ffd9d4'; ctx.font = '800 16px system-ui';
    ctx.fillText(`snap ${max}`, 838, 120);
    ctx.fillStyle = '#cfe8f2'; ctx.font = '700 17px system-ui';
    ctx.fillText(`${Math.max(0, Math.round(f.dist / 14))} m to the net · fish stamina ${Math.round(f.stamina)}% · caught ${catchCount()}`, 366, 170);
    if (f.slack > 0.35) { ctx.fillStyle = '#ffb020'; ctx.font = '900 20px system-ui';
      ctx.fillText('TOO SLACK — reel gently!', 520, 204); }
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function draw(ctx) {
  const spot = SPOTS[S.spot];
  const [top, bot] = skyColors(S.hour);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  // sun arc 05:30 -> 19:30
  const dayFrac = (S.hour - 5.5) / 14;
  const sunX = 120 + dayFrac * 1040, sunY = WATER_Y - 36 - Math.sin(dayFrac * Math.PI) * 300;
  const sunG = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 92);
  sunG.addColorStop(0, 'rgba(255,214,120,.95)'); sunG.addColorStop(0.35, 'rgba(255,170,80,.55)');
  sunG.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = sunG; ctx.beginPath(); ctx.arc(sunX, sunY, 92, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 6; i++) { const x = ((i * 263 + S.t * 7) % 1400) - 60, y = 56 + (i * 47) % 130;
    ctx.beginPath(); ctx.ellipse(x, y, 62, 17, 0, 0, 7); ctx.ellipse(x + 38, y + 5, 44, 13, 0, 0, 7); ctx.fill(); }
  // birds at dawn/dusk
  if (S.hour < 8 || S.hour > 17) { ctx.strokeStyle = 'rgba(40,45,70,.7)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) { const x = 700 + i * 66 + Math.sin(S.t + i) * 8, y = 110 + (i % 3) * 26;
      ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.quadraticCurveTo(x, y - 8, x + 1, y);
      ctx.quadraticCurveTo(x + 8, y - 8, x + 15, y); ctx.stroke(); } }
  scenery(ctx, spot);
  water(ctx, spot);
  // ripples + splashes
  S.ripples.forEach(r => { ctx.strokeStyle = `rgba(255,255,255,${r.a})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, WATER_Y + 6, r.r, r.r * 0.24, 0, 0, 7); ctx.stroke(); });
  S.splashes.forEach(p => { ctx.fillStyle = 'rgba(235,248,255,.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill(); });
  foreground(ctx, spot);
  // hooked fish, big and readable, thrashing on the line
  if (S.phase === 'fight' && S.fight) {
    const f = S.fight;
    const scale = Math.min(1.5, 0.9 + f.weight * 0.11);
    const thrash = Math.sin(S.t * 9) * 0.16 * (f.surge > 0 ? 1.7 : 1);
    drawFish(ctx, f.x, f.y, f.species, scale, -1, thrash, 0.96);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '900 21px system-ui';
    ctx.fillText(`${f.species.name} · ${f.weight.toFixed(2)} kg`, Math.min(980, f.x - 90), f.y + 86);
  }
  if (S.phase === 'caught' && S.lastCatch) {
    const jump = Math.abs(Math.sin(S.t * 2.4)) * 46;
    drawFish(ctx, 1085, 305 - jump, S.lastCatch.species, 1.25, -1, -0.32 + Math.sin(S.t * 2.4) * 0.14);
  }
  const tip = angler(ctx);
  lineAndBobber(ctx, tip);
  meters(ctx);
  // day clock chip (also in DOM topbar; canvas keeps screenshots honest)
  ctx.fillStyle = 'rgba(10,25,35,.72)'; roundRect(ctx, 1046, 70, 208, 56, 13); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 24px system-ui';
  ctx.fillText(`🕐 ${clockText(S.hour)}`, 1066, 98);
  ctx.font = '700 15px system-ui'; ctx.fillStyle = '#bfe0ee';
  ctx.fillText(`${phaseName(S.hour)} · ${spot.name}`, 1066, 118);
  if (S.paused) { ctx.fillStyle = 'rgba(5,15,22,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = '900 54px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2); ctx.textAlign = 'left'; }
}
export function hudText() {
  return `🐟 Caught ${catchCount()} · 🪙 ${S.coins}¢ · basket ${unsoldValue()}¢ · score ${S.score}`;
}
