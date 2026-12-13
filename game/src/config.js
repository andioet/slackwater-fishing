// Slackwater tuning: one day on the water, dawn to dusk.
export const W = 1280, H = 720;
export const WATER_Y = 430;          // surface line
export const ANGLER = { x: 215, y: 408 };
export const DAY_SECONDS = 240;      // real seconds for 05:30 -> 19:30
export const DAY_START = 5.5, DAY_END = 19.5;

export const SPOTS = [
  { id: 'dock', name: 'Old Dock', key: '1', blurb: 'Shallow planks, friendly perch',
    depth: 'shallow', biteMul: 1.15, rareMul: 0.7,
    sky: ['#7ec8e3', '#dff3e8'], hill: '#4a7c59', water: ['#2e7d9b', '#14425e'] },
  { id: 'reeds', name: 'Reedbed', key: '2', blurb: 'Weeds hide pike and carp',
    depth: 'weedy', biteMul: 1.0, rareMul: 1.15,
    sky: ['#8fd0c2', '#eef6d8'], hill: '#3d6b4f', water: ['#2b7a6e', '#123f42'] },
  { id: 'channel', name: 'Deep Channel', key: '3', blurb: 'Cold current, heavy fish',
    depth: 'deep', biteMul: 0.8, rareMul: 1.7,
    sky: ['#6fa8d8', '#d8ecf7'], hill: '#35586e', water: ['#25648f', '#0d2f4d'] },
];

// How lively each hour feels (dawn and dusk bite best, midday naps).
export function activityAt(hour) {
  if (hour < 7) return 1.5;
  if (hour < 9.5) return 1.2;
  if (hour < 15) return 0.65;
  if (hour < 17.5) return 1.05;
  return 1.6;
}
export function phaseName(hour) {
  if (hour < 7) return 'Dawn bite';
  if (hour < 9.5) return 'Morning';
  if (hour < 15) return 'Midday lull';
  if (hour < 17.5) return 'Afternoon';
  return 'Dusk frenzy';
}
export function clockText(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
