// The fish of Slackwater. Every species has its own drawn shape:
// body proportions, tail/fin style, pattern and colours, so a catch
// reads as a species, not a recolour. weight kg range, value coins/kg.
export const SPECIES = [
  { id:'minnow', name:'Reed Minnow', rarity:'common', spots:['dock','reeds'], zone:'near',
    w:[0.05,0.22], price:14, fight:0.35, len:64, tall:0.30, body:'#b8c9a3', belly:'#eef3d8',
    fin:'#7d9b63', tail:'fork', pattern:'stripe', hours:[5,20] },
  { id:'perch', name:'Sunperch', rarity:'common', spots:['dock','reeds','channel'], zone:'near',
    w:[0.18,0.65], price:22, fight:0.55, len:92, tall:0.48, body:'#e8a33d', belly:'#f7dd9a',
    fin:'#c75b2a', tail:'round', pattern:'bars', hours:[6,19] },
  { id:'dace', name:'Silver Dace', rarity:'common', spots:['dock','channel'], zone:'mid',
    w:[0.12,0.45], price:20, fight:0.6, len:86, tall:0.30, body:'#c7d6dd', belly:'#f4f8f9',
    fin:'#7fa3b5', tail:'fork', pattern:'shine', hours:[5,20] },
  { id:'carp', name:'Copper Carp', rarity:'uncommon', spots:['reeds','dock'], zone:'mid',
    w:[0.8,2.6], price:26, fight:0.95, len:138, tall:0.42, body:'#b06a35', belly:'#e8bd85',
    fin:'#7e4620', tail:'round', pattern:'scales', hours:[7,19] },
  { id:'mudcat', name:'Mudcat', rarity:'uncommon', spots:['reeds','channel'], zone:'mid',
    w:[0.7,2.2], price:30, fight:1.05, len:142, tall:0.34, body:'#5d5a4e', belly:'#a9a58f',
    fin:'#3e3c33', tail:'round', pattern:'whiskers', hours:[16,20] },
  { id:'pike', name:'Glass Pike', rarity:'uncommon', spots:['reeds','channel'], zone:'far',
    w:[0.9,3.0], price:38, fight:1.2, len:168, tall:0.26, body:'#5f8f6a', belly:'#dcebc9',
    fin:'#39543f', tail:'fork', pattern:'spots', hours:[5,10] },
  { id:'trout', name:'Moon Trout', rarity:'rare', spots:['channel','reeds'], zone:'far',
    w:[0.6,1.9], price:64, fight:1.35, len:132, tall:0.36, body:'#7d8fc9', belly:'#e6e2f5',
    fin:'#c96f9e', tail:'fork', pattern:'speckle', hours:[5,8] },
  { id:'bass', name:'Brass Bass', rarity:'rare', spots:['dock','channel'], zone:'mid',
    w:[1.0,3.4], price:52, fight:1.45, len:146, tall:0.44, body:'#8a8f4d', belly:'#ece5b8',
    fin:'#5c6132', tail:'round', pattern:'stripe', hours:[15,20] },
  { id:'sturgeon', name:'King Sturgeon', rarity:'epic', spots:['channel'], zone:'far',
    w:[3.5,9.0], price:78, fight:1.9, len:210, tall:0.30, body:'#6e7b85', belly:'#c9d2d6',
    fin:'#46525c', tail:'shark', pattern:'plates', hours:[17,20] },
  { id:'koi', name:'Gilded Koi', rarity:'legendary', spots:['reeds','channel','dock'], zone:'far',
    w:[1.2,3.2], price:240, fight:1.6, len:150, tall:0.40, body:'#f2b134', belly:'#fff0c4',
    fin:'#e07b2a', tail:'veil', pattern:'patches', hours:[5,7] },
];
export const RARITY_W = { common: 100, uncommon: 46, rare: 16, epic: 5, legendary: 1.6 };
export const RARITY_COLOR = { common:'#9fb4a8', uncommon:'#57b06e', rare:'#4d8fd1', epic:'#9a63d6', legendary:'#f2b134' };

// Pick who is biting: spot + landing zone + hour + bait luck all matter.
export function pickSpecies(rng, spot, zone, hour, rareMul) {
  const pool = SPECIES.filter(s => s.spots.includes(spot.id));
  let total = 0;
  const weighted = pool.map(s => {
    let w = RARITY_W[s.rarity];
    if (s.zone === zone) w *= 2.6; else if (zone === 'mid') w *= 0.8; else w *= 0.35;
    const inHours = hour >= s.hours[0] && hour <= s.hours[1];
    w *= inHours ? 1.8 : 0.25;
    if (s.rarity !== 'common') w *= spot.rareMul * rareMul;
    total += w; return [s, w];
  });
  let roll = rng() * total;
  for (const [s, w] of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[weighted.length - 1][0];
}
export function rollWeight(rng, s) {
  const t = Math.pow(rng(), 1.4); // big ones are rarer
  return +(s.w[0] + t * (s.w[1] - s.w[0])).toFixed(2);
}
