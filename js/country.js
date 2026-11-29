// The edge country's mood: one value, from 0 (a wet run, the farm reads as green farmland) to 1 (a dry run,
// the outback walks in across the property). It is read from what the simulation already tracks (rainfall
// against the long-run mean, the dam and the drought declaration) and never writes to the game or draws
// from its random numbers, so the books are unaffected.
//
// Everything presentational follows it: the 3D world's light, colour and ground cover, which of a pair of
// dry and wet paintings shows, and (through the 'kd:country' event) the music.
import { RAIN_MEAN } from './data.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Rain over the last n months against the mean for those months. The newest entry is last month.
function rainRatio(rain, m, n) {
  const k = Math.min(n, rain.length); if (!k) return 1;
  let got = 0, mean = 0;
  for (let j = 0; j < k; j++) { got += rain[rain.length - 1 - j]; mean += RAIN_MEAN[((m - 1 - j) % 12 + 12) % 12]; }
  return got / Math.max(1, mean);
}

// Seasonal lean: summers read a little more like the outback, winters a little more like farmland.
const SEASON_LEAN = [0.1, 0.1, 0.05, 0, -0.04, -0.08, -0.1, -0.08, -0.06, -0.02, 0.04, 0.08];

export function aridityOf(S, m) {
  const c = S.climate || {}, rain = c.rain || [];
  const r6 = rainRatio(rain, m, 6), r12 = rainRatio(rain, m, 12), r2 = rainRatio(rain, m, 2);
  const dam = c.dam ?? 0.6, drought = S.mods && S.mods.drought > S.t;
  const a = 0.5 - 0.5 * (Math.min(1.8, r6) - 1) - 0.22 * (Math.min(1.8, r12) - 1) - 0.12 * (Math.min(2.5, r2) - 1)
    + 0.3 * (0.55 - dam) + (drought ? 0.22 : 0) + SEASON_LEAN[m];
  return clamp(a);
}

// How much of a dry/wet painting pair shows its wet twin: all of it in a wet run, none in a dry one, a blend between.
export const wetShare = arid => smoothstep(0.64, 0.36, arid);

// Tell the page (paintings, music) where the country stands.
export function announce(S, m, arid) {
  const wet = wetShare(arid);
  try { document.documentElement.style.setProperty('--kd-wet', wet.toFixed(3)); } catch { /* no document */ }
  const detail = { arid, wet, mood: arid > 0.6 ? 'outback' : arid < 0.4 ? 'farmland' : 'edge', drought: !!(S.mods && S.mods.drought > S.t), month: m };
  try { window.dispatchEvent(new CustomEvent('kd:country', { detail })); } catch { /* no window */ }
  if (typeof window !== 'undefined') window.__kdCountry = detail;
  return detail;
}

// The month's weather mood, for the look and sound of the place: a dust storm, storm light, heat haze, and how
// hard the wind blows. Read from the rainfall record, the edge country's dryness and the month. Whether a dry
// month brings a dust storm is a hash of the game's seed and month, not a random draw, so it is the same every
// time the month is shown and never touches the game's random numbers.
const hash01 = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
export function weatherOf(S, m, arid) {
  const rain = (S.climate && S.climate.rain) || [], pm = (m + 11) % 12;
  const last = rain.length ? rain[rain.length - 1] : RAIN_MEAN[pm], ratio = last / Math.max(1, RAIN_MEAN[pm]);
  const warm = [9, 10, 11, 0, 1, 2].includes(m), summer = [11, 0, 1].includes(m) ? 1 : [10, 2].includes(m) ? 0.65 : 0;
  const drought = !!(S.mods && S.mods.drought > S.t);
  const chance = smoothstep(0.52, 0.85, arid) * (ratio < 0.6 ? 1 : 0.15) * (warm ? 1 : 0.45) * 0.62 + (drought && ratio < 0.8 ? 0.12 : 0);
  const dust = S.t > 0 && hash01(S.seed, S.t) < chance ? 0.55 + 0.45 * smoothstep(0.6, 0.95, arid) : 0;
  const storm = !dust && warm && ratio > 1.5 ? clamp(0.45 + (ratio - 1.5) * 0.5) : 0;
  const heat = clamp(summer * (0.2 + 0.95 * arid) * (storm ? 0.25 : 1) * (dust ? 0.4 : 1));
  const wind = clamp(Math.max(dust ? 0.82 + 0.18 * dust : 0, storm ? 0.72 : 0, 0.28 + 0.4 * arid * (warm ? 1 : 0.6)));
  return { dust, storm, heat, wind, kind: dust ? 'dust' : storm ? 'storm' : heat > 0.55 ? 'heat' : 'calm' };
}
