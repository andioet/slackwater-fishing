// The tackle shop: sell the day's catch, buy gear that really
// changes the cast, the fight and what comes to the bait.
import { S, unsoldValue, say } from './state.js';
import { RARITY_COLOR } from './species.js';
import { sfx } from './audio.js';

export const GEAR = {
  rod:  { name: 'Rod',  icon: '🎣', tiers: ['Willow Stick', 'Split Cane', 'Carbon Arc', 'Tournament Feather'],
          prices: [0, 60, 150, 320], desc: ['Short casts', '+25% cast distance', '+55% cast, steadier aim', '+90% cast, feather aim'] },
  reel: { name: 'Reel', icon: '🧵', tiers: ['Hand Line', 'Tin Spinner', 'Sealed Drag', 'Silk Winch'],
          prices: [0, 55, 140, 300], desc: ['Slow retrieve', '+30% reel speed', '+65% reel, softer surges', '+110% reel speed'] },
  line: { name: 'Line', icon: '〰️', tiers: ['Twine', 'Braided Hemp', 'Glass Fibre', 'Spider Silk'],
          prices: [0, 50, 130, 280], desc: ['Snaps at 100 tension', 'Holds to 118', 'Holds to 138', 'Holds to 162'] },
  bait: { name: 'Bait', icon: '🪱', tiers: ['Bread Crumb', 'Worm Tin', 'Glow Grubs', 'Royal Roe'],
          prices: [0, 45, 120, 260], desc: ['Plain and patient', 'Bites 30% sooner', 'Rarer fish notice you', 'Legends come sniffing'] },
};
export const rodMul = () => [1, 1.25, 1.55, 1.9][S.gear.rod];
export const reelMul = () => [1, 1.3, 1.65, 2.1][S.gear.reel];
export const tensionMax = () => [100, 118, 138, 162][S.gear.line];
export const baitMul = () => [1, 1.3, 1.55, 1.9][S.gear.bait];       // bite speed
export const baitRare = () => [1, 1.15, 1.7, 2.6][S.gear.bait];      // rarity pull

export function sellAll() {
  const v = unsoldValue();
  if (v <= 0) { say('Nothing left to sell — the log is empty.'); return 0; }
  S.log.forEach(c => c.sold = true);
  S.coins += v; S.earnedToday += v; sfx.coin();
  say(`Sold the catch for ${v} coins.`);
  return v;
}
export function buyGear(kind) {
  const g = GEAR[kind], lvl = S.gear[kind];
  if (lvl >= 3) { say(`${g.name} is already top tier.`); return false; }
  const price = g.prices[lvl + 1];
  if (S.coins < price) { say(`Need ${price} coins for the ${g.tiers[lvl + 1]}.`); return false; }
  S.coins -= price; S.gear[kind]++; sfx.buy();
  say(`${g.tiers[lvl + 1]} bought — ${g.desc[lvl + 1].toLowerCase()}.`);
  return true;
}

export function logRowsHTML(limit = 8) {
  if (!S.log.length) return '<p class="dim">No fish yet. The water is waiting.</p>';
  return S.log.slice(-limit).reverse().map(c =>
    `<div class="log-row"><span class="dot" style="background:${RARITY_COLOR[c.species.rarity]}"></span>
     <b>${c.species.name}</b><span>${c.weight.toFixed(2)} kg</span>
     <span class="val">${c.sold ? 'sold' : ''} ${c.value}¢</span></div>`).join('');
}

export function shopHTML() {
  const cards = Object.entries(GEAR).map(([kind, g]) => {
    const lvl = S.gear[kind], maxed = lvl >= 3;
    const price = maxed ? null : g.prices[lvl + 1];
    return `<div class="gear-card">
      <div class="gear-head"><span>${g.icon} ${g.name}</span><span class="pips">${'●'.repeat(lvl + 1)}${'○'.repeat(3 - lvl)}</span></div>
      <b>${g.tiers[lvl]}</b><p class="dim">${g.desc[lvl]}</p>
      ${maxed ? '<button disabled>Top tier</button>'
        : `<button class="buy-btn" data-buy="${kind}" ${S.coins < price ? 'disabled' : ''}>
             Buy ${g.tiers[lvl + 1]} — ${price}¢</button>
           <p class="dim small">${g.desc[lvl + 1]}</p>`}
    </div>`;
  }).join('');
  return `<div class="panel shop-panel">
    <h2>🧺 Tackle Shop</h2>
    <p class="shop-top">Coins <b class="gold">${S.coins}¢</b> · Unsold catch <b>${unsoldValue()}¢</b>
       · Earned today <b class="gold">${S.earnedToday}¢</b> · Caught <b>${S.log.length}</b></p>
    <button id="btn-sell" class="big-btn">Sell all fish (+${unsoldValue()}¢)</button>
    <div class="gear-grid">${cards}</div>
    <h3>Today's log — what the day is worth</h3>
    <div class="log-list">${logRowsHTML(4)}</div>
    <button id="btn-close-shop" class="big-btn ghost">Back to the water (Esc)</button>
  </div>`;
}
