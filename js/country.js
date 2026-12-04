// How the country looks and sounds this month, read from what the simulation already tracks (the rain record,
// the dams and the drought declaration). It never writes to the game or draws from its random numbers, so the
// books are unaffected.
//
// The Barkly has a monsoon climate: nearly all of the year's rain falls from November to March, and a dry
// season month with 3 mm in the gauge is normal, not a drought. So nothing here compares one dry month with its
// average. The measures are the rain over the last twelve months against a normal year (RAIN_YEAR), the rain of
// the current wet against what a wet usually brings, and the time of year.
//
// Everything presentational follows from it: the 3D world's light, colour and ground cover, which of a pair of
// dry and wet paintings shows, and (through the 'kd:country' event) the music.
import { RAIN_MEAN, RAIN_YEAR, SEASON } from './data.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Rain over the last n months against the long-run mean for those same months, summed first so that a run of
// dry-season months (a few millimetres each) can't blow the ratio up. The newest entry is last month.
function rainRatio(rain, m, n, floor = 40) {
  const k = Math.min(n, rain.length); if (!k) return 1;
  let got = 0, mean = 0;
  for (let j = 0; j < k; j++) { got += rain[rain.length - 1 - j]; mean += RAIN_MEAN[((m - 1 - j) % 12 + 12) % 12]; }
  return (got + floor * 0.5) / (mean + floor * 0.5);
}
// The year's rain against a normal year: about 1 in an average year, 0.6 after a failed wet, 1.5 after a big one.
export function yearRain(S, m) { const rain = (S.climate && S.climate.rain) || []; return rainRatio(rain, m, 12); }

// A normal year, month by month (January first): how green the grass is, how much dust and haze hangs in the
// air, and how far the country leans towards its dry look.
const GREEN = [0.95, 1, 0.92, 0.66, 0.42, 0.26, 0.17, 0.11, 0.07, 0.08, 0.28, 0.7];
const HAZE = [0, 0, 0, 0, 0.08, 0.2, 0.32, 0.48, 0.66, 0.78, 0.5, 0.12];
const LEAN = [-0.2, -0.22, -0.16, -0.06, 0.02, 0.08, 0.12, 0.17, 0.22, 0.22, 0.1, -0.08];
const HEAT = [0.35, 0.3, 0.2, 0, 0, 0, 0, 0.12, 0.5, 0.9, 1, 0.6];

// The country's dryness, from 0 (a big wet, green to the horizon) to 1 (a hard late dry, or a failed wet).
export function aridityOf(S, m) {
  const c = S.climate || {}, yr = yearRain(S, m);
  const dam = c.dam ?? 0.6, drought = !!(S.mods && S.mods.drought > S.t);
  return clamp(0.5 - 0.42 * (Math.min(1.7, yr) - 1) + LEAN[m] + 0.2 * (0.55 - dam) + (drought ? 0.18 : 0));
}

// How much of a dry/wet painting pair shows its wet twin: all of it in a wet run, none in a dry one, a blend between.
export const wetShare = arid => smoothstep(0.64, 0.36, arid);

// Everything the 3D world needs for the month: grass greenness, haze, cloud, aridity and the weather mood.
export function seasonLook(S, m) {
  const rain = (S.climate && S.climate.rain) || [], last = rain.length ? rain[rain.length - 1] : RAIN_MEAN[(m + 11) % 12];
  const yr = yearRain(S, m), wetNow = [10, 11, 0, 1, 2, 3].includes(m);
  // In the wet the grass answers the last few months of rain. Through the dry it stands on what the wet grew.
  const drive = wetNow ? 0.6 * rainRatio(rain, m, 3) + 0.4 * yr : yr;
  const green = clamp(GREEN[m] * (0.4 + 0.6 * Math.min(1.5, drive)), 0.04, 1);
  const dryness = clamp(HAZE[m] * (0.7 + 0.5 * clamp(1.3 - yr)) + clamp(0.8 - yr) * 0.5, 0, 0.8);
  const cloud = clamp(Math.max(last / 150, [9, 10, 11].includes(m) ? 0.45 : 0, wetNow ? 0.3 : 0.05));
  const arid = aridityOf(S, m), wx = weatherOf(S, m, arid);
  return { green, dryness, cloud, arid, wx, phase: phaseOf(S, m, wx), yearRain: yr, lastRain: last, season: SEASON[m] };
}

// The Top End's year as the sky and the ground show it, each 0 to 1, from the month and the rain record:
//   towers   cumulus standing up on the horizon: the build-up (October to December) and through the wet
//   humid    milky, heavy air: the build-up most of all
//   shafts   rain curtains under the storm cells: only when rain is actually being recorded
//   wetGround dark soil, puddles and wheel ruts full of water: last month's gauge, with a little of the month before
//   flood    the creek out of its banks: a very big month
//   burn     smoke on the horizon from early-dry burning (April to July), more after a wet that grew a lot of grass,
//            and whenever one of the station's own paddocks has just been burnt
//   gold     hayed-off grass at its most golden (May to July) before it weathers grey-brown late in the dry
// In a normal year: January (towers, shafts, wet ground), April (smoke starts, gold coming), July (gold, clear
// air), September (grey-brown, haze), November (towers and humidity with dry ground). A failed wet shows as
// towers without shafts or puddles; a big one floods.
const TOWERS = [0.6, 0.55, 0.42, 0.14, 0, 0, 0, 0, 0.08, 0.5, 0.9, 0.78];
const HUMID = [0.55, 0.55, 0.4, 0.1, 0, 0, 0, 0, 0.08, 0.45, 0.85, 0.7];
const BURN = [0, 0, 0, 0.45, 0.9, 0.7, 0.38, 0.15, 0.08, 0, 0, 0];
const GOLD = [0, 0, 0.1, 0.45, 0.85, 1, 0.9, 0.55, 0.25, 0.1, 0, 0];
export function phaseOf(S, m, wx = null) {
  const rain = (S.climate && S.climate.rain) || [], pm = (m + 11) % 12, n = rain.length;
  const last = n ? rain[n - 1] : RAIN_MEAN[pm], prev = n > 1 ? rain[n - 2] : RAIN_MEAN[(m + 10) % 12];
  const yr = yearRain(S, m), wetNow = [10, 11, 0, 1, 2, 3].includes(m), rr = last / Math.max(25, RAIN_MEAN[pm]);
  const storm = wx ? wx.storm || 0 : 0;
  const towers = clamp(TOWERS[m] * (wetNow && m !== 10 ? 0.55 + 0.5 * Math.min(1.5, rr) : 1) + storm * 0.25);
  const humid = clamp(HUMID[m] * (0.7 + 0.3 * Math.min(1.4, rr)));
  const shafts = clamp(last > 35 && (wetNow || m === 9) ? (last - 35) / 140 + storm * 0.3 : storm * 0.35);
  const wetGround = clamp(last > 14 ? last / 115 + prev / 420 - 0.08 : 0);
  const flood = clamp((last - 120) / 130);
  const fresh = (S.paddocks || []).some(p => (p.owned || p.leased) && S.t - (p.burnT ?? -99) <= 1 && S.t - (p.burnT ?? -99) >= 0);
  const burn = clamp(Math.max(BURN[m] * (0.55 + 0.45 * Math.min(1.3, yr)), fresh ? 0.75 : 0) * (wx && wx.dust ? 0.4 : 1));
  const gold = clamp(GOLD[m] * (0.6 + 0.4 * Math.min(1.2, yr)));
  const key = ['wet', 'wet', 'wet', 'earlydry', 'earlydry', 'dry', 'dry', 'dry', 'latedry', 'buildup', 'buildup', 'wet'][m];
  return { key, towers, humid, shafts, wetGround, flood, burn, gold, rain: last };
}

// Tell the page (paintings, music) where the country stands.
export function announce(S, m, arid) {
  const wet = wetShare(arid);
  try { document.documentElement.style.setProperty('--kd-wet', wet.toFixed(3)); } catch { /* no document */ }
  const detail = { arid, wet, mood: arid > 0.6 ? 'outback' : arid < 0.4 ? 'farmland' : 'edge', drought: !!(S.mods && S.mods.drought > S.t), month: m, season: SEASON[m] };
  try { window.dispatchEvent(new CustomEvent('kd:country', { detail })); } catch { /* no window */ }
  if (typeof window !== 'undefined') window.__kdCountry = detail;
  return detail;
}

// The month's weather mood, for the look and sound of the place: wet-season storms and the dry lightning of the
// build-up, dust late in the dry, heat haze, and how hard the wind blows. Read from the rain record and the
// month. Whether a late-dry month brings a dust storm, or a build-up month a dry storm, is a hash of the game's
// seed and month, not a random draw, so it is the same every time the month is shown and never touches the
// game's random numbers.
const hash01 = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
export function weatherOf(S, m, arid) {
  const rain = (S.climate && S.climate.rain) || [], pm = (m + 11) % 12;
  const last = rain.length ? rain[rain.length - 1] : RAIN_MEAN[pm];
  const yr = yearRain(S, m), drought = !!(S.mods && S.mods.drought > S.t), roll = hash01(S.seed, S.t);
  const lateDry = [7, 8, 9, 10].includes(m), buildUp = [9, 10, 11].includes(m), wet = [11, 0, 1, 2, 3].includes(m);
  // Dust: only in the late dry, only when it hasn't rained, likelier after a poor wet.
  const chance = lateDry && last < 15 ? 0.22 + 0.45 * clamp(1.1 - yr) + (drought ? 0.15 : 0) : 0;
  const dust = S.t > 0 && roll < chance ? 0.5 + 0.5 * smoothstep(0.55, 0.95, arid) : 0;
  // Storms: a big month of rain in the wet, or the dry storms of the build-up (lightning and wind, little rain).
  let storm = 0;
  if (!dust && wet && last > 60 && last > RAIN_MEAN[pm] * 1.2) storm = clamp(0.45 + (last - Math.max(60, RAIN_MEAN[pm])) / 180);
  else if (!dust && buildUp && roll > 0.45) storm = 0.4 + 0.25 * roll;
  const heat = clamp(HEAT[m] * (0.6 + 0.6 * arid) * (storm ? 0.35 : 1) * (dust ? 0.4 : 1) * (last > 80 ? 0.4 : 1));
  const wind = clamp(Math.max(dust ? 0.82 + 0.18 * dust : 0, storm ? 0.72 : 0, 0.28 + 0.35 * arid * (lateDry || buildUp ? 1 : 0.6)));
  return { dust, storm, heat, wind, kind: dust ? 'dust' : storm ? 'storm' : heat > 0.55 ? 'heat' : 'calm' };
}
