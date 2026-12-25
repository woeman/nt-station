// Bullwaddy's part of the shared OzBot look (js/oz-ui.js, copied from the hub): the goal banner, the season and
// weather chip, and the radio. Nothing here changes a number in the game: it only reads the station's state.
//
//   goalState(game)      the station's real objective, scored the way the bank will score it at the end
//   seasonChip(S, m, wx) the Top End's season, the month and what the sky is doing, from the rain record
//   ambienceFor(...)     which weather bed (storm, rain, fire) should sit under the radio right now
//   stationRadio(...)    standalone: one station, "Top End Country", from this game's own music files.
//                        Framed by the hub: the hub's radio is the only music and the widget controls it.
import { RAIN_MEAN, SEASON, MONTHS_LONG, WET_MONTHS } from './data.js';
import { yearRain } from './country.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const money = v => { const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e6 ? `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M` : `${s}$${Math.round(a / 1000)}k`; };
const GRADES = ['D', 'CCC', 'B', 'BB', 'BBB', 'A', 'AA', 'AAA'];

// How long until the grass can grow again: the wet starts in November.
export function monthsToWet(m) { return WET_MONTHS.includes(m) ? 0 : ((10 - m) % 12 + 12) % 12; }

// The goal, from the same numbers the final appraisal uses (sim.js appraisal(), solvency()).
//   value   the bank's rating points so far, 0..1 (AAA starts at 80 of 100)
//   status  lost (receivership), won (finished A or better), bad (the bank or the herd is in trouble now),
//           warn (heading that way), ok
export function goalState(g) {
  // A is the rating so far: a twelve-month average, so it does not rise every wet and fall every dry (sim.js ratingSoFar()).
  const S = g.S, A = g.ratingSoFar ? g.ratingSoFar() : { ...g.appraisal(), rated: true }, m = g.moy(), eq = g.equityRatio(), adq = S.herd.adq ?? 1;
  const od = S.odLimit || 1, room = (S.cash + od) / od, nw = g.ownerNetWorth(), nw0 = S.nw0 || nw, growth = nw / nw0 - 1;
  const toWet = monthsToWet(m), left = Math.max(0, g.monthsLeft);
  const lost = S.ended === 'receivership', done = !!S.over && !lost;
  let status = 'ok';
  if (lost) status = 'lost';
  else if (done) status = GRADES.indexOf(A.grade) >= GRADES.indexOf('A') ? 'won' : GRADES.indexOf(A.grade) >= GRADES.indexOf('BB') ? 'ok' : 'warn';
  else if (eq < 0.5 || room < 0.15 || adq < 0.6) status = 'bad';
  else if (eq < 0.6 || S.cash < 0 || adq < 0.85 || A.country < 50) status = 'warn';
  const feed = adq >= 0.95 ? 'herd well fed' : adq >= 0.85 ? 'feed tightening' : adq >= 0.6 ? 'herd going hungry' : 'herd starving';
  const bank = eq < 0.5 ? `equity ${Math.round(eq * 100)}%: the bank is watching` : S.cash < 0 ? `overdraft ${money(-S.cash)} of ${money(od)}` : `cash ${money(S.cash)}`;
  const wet = toWet === 0 ? 'the wet is on' : toWet === 1 ? 'the wet is due next month' : `${toWet} months to the wet`;
  const label = lost ? 'Receivers appointed' : done ? `Final rating ${A.grade}` : A.rated ? `Rating so far ${A.grade} · ${feed}` : `First year, not yet rated · ${feed}`;
  const facts = `Worth ${money(nw)} (${growth >= 0 ? 'up' : 'down'} ${Math.abs(growth * 100).toFixed(0)}% on the day you started), ${bank}, country ${Math.round(A.country)}/100, ${wet}.`;
  const rule = g.linked ? 'The station trades in the national economy for as long as you keep it.' : `${left} of 72 months to go. The bank rates you AAA to D at the end: net worth counts most, then the country and your name.`;
  // Net worth dips every dry (cattle lose weight, wages go out, nothing is sold in the wet) and recovers by March.
  const how = lost || done ? '' : A.rated ? ' The rating so far uses your average net worth over the last twelve months, so it does not swing with the seasons.' : ' The first rating comes after a full year: net worth dips every dry and recovers in the wet, so one month says little.';
  const why = lost ? 'Equity fell under 35% or the overdraft ran out, and the bank took the station.' : `${facts} ${rule}${how} Under 35% equity, or past the overdraft limit with nothing left to sell, and the receivers come.`;
  return { value: clamp(A.pts / 100), label, status, why, rated: A.rated, grade: A.grade, pts: A.pts, eq, adq, room, toWet, growth, left };
}
export const GOAL = {
  kicker: 'Your goal · six years on the Barkly', icon: '★',
  title: 'Grow the station, keep the herd alive through the dry, and keep the bank onside',
};

// The season chip: the Top End has two seasons and the turns between them. `phase` is what the sky and the
// country are doing (js/country.js seasonLook().phase), `wx` the month's weather mood.
const ICON = { wet: '☔', buildup: '⛈', earlydry: '🔥', dry: '☀', latedry: '🌫' };
const KEY = ['wet', 'wet', 'wet', 'earlydry', 'earlydry', 'dry', 'dry', 'dry', 'latedry', 'buildup', 'buildup', 'wet'];
export function seasonChip(S, m, wx = null) {
  const rain = (S.climate && S.climate.rain) || [], last = Math.round(rain.length ? rain[rain.length - 1] : RAIN_MEAN[(m + 11) % 12]);
  const key = KEY[m], yr = yearRain(S, m), drought = !!(S.mods && S.mods.drought > S.t);
  let sky;
  if (wx && wx.kind === 'dust') sky = 'Dust storm';
  else if (wx && wx.kind === 'storm') sky = key === 'buildup' ? 'Dry storms, lightning' : key === 'wet' ? 'Monsoon storms' : 'Storms about';
  else if (drought) sky = 'Drought declared';
  else if (key === 'wet') sky = last > RAIN_MEAN[(m + 11) % 12] * 1.3 ? 'Big rain, creeks up' : last < RAIN_MEAN[(m + 11) % 12] * 0.45 ? 'The wet is failing' : 'Rain about, grass growing';
  else if (key === 'buildup') sky = 'Humid, clouds towering';
  else if (key === 'earlydry') sky = 'Grass haying off, burning time';
  else if (key === 'dry') sky = yr < 0.7 ? 'Thin feed, cold nights' : 'Clear days, golden grass';
  else sky = wx && wx.heat > 0.55 ? 'Heat and haze, feed running down' : 'Smoke haze, feed running down';
  return { key, icon: ICON[key], season: SEASON[m], month: MONTHS_LONG[m], sky, rain: last, toWet: monthsToWet(m),
    html: `<span class="oz-chip wx-chip sky wx-${key}" title="${last} mm of rain last month"><i aria-hidden="true">${ICON[key]}</i><b>${SEASON[m]}</b><span>${sky}</span><em>${last} mm</em></span>` };
}

// The weather bed under the radio. `w` is what the 3D world is showing right now.
//   fire: a paddock burning (in the month's timelapse, or a fire event on screen)
//   storm: a wet-season storm month or lightning in the timelapse; rain: rain falling without thunder
export function ambienceFor({ fire = 0, storm = 0, rain = 0, monthStorm = false } = {}) {
  if (fire > 0.3) return { kind: 'fire', level: clamp(0.35 + fire * 0.65) };
  if (rain > 0.12 && (monthStorm || storm > 0.3)) return { kind: 'storm', level: clamp(0.4 + rain * 0.6) };
  if (rain > 0.12) return { kind: 'rain', level: clamp(0.3 + rain * 0.7) };
  if (storm > 0.42) return { kind: 'storm', level: clamp(storm * 0.5) };
  return { kind: null, level: 0 };
}

export const TRACKS = [
  ['long-paddock', 'Long Paddock'], ['seasons', 'Paddock Seasons'], ['empty-country', 'Empty Country'], ['first-rain', 'First Rain'], ['title', 'Station Theme'],
];
// Set the radio up and draw its widget into `host`. Returns { mode, widget }.
//   hub: the hub's radio (already configured there). own: this game's one station. silent: opened by a hub on
//   another site, which plays its own radio, so this page stays quiet and shows no widget.
export async function stationRadio(OzUI, host, { Art, linked = false } = {}) {
  const radio = OzUI.radio;
  if (OzUI.framedByHub) return { mode: 'hub', widget: host ? radio.mount(host) : null };
  if (linked) { host?.classList.add('hidden'); return { mode: 'silent', widget: null }; }
  const tracks = [];
  for (const [id, title] of TRACKS) { const urls = await Art.streamUrls(`music:${id}`); if (urls.length) tracks.push({ title, src: urls[0] }); }
  radio.configure({ stations: [{ id: 'topend', name: 'Top End Country', blurb: 'Slow country for the long paddock, from Darwin to the Barkly', tracks }] });
  const amb = {};
  for (const k of ['rain', 'storm', 'fire']) { const urls = await Art.streamUrls(`ambience:${k}`); if (urls.length) amb[k] = urls[0]; }
  radio.setAmbienceSources(amb);
  return { mode: 'own', widget: host ? radio.mount(host) : null };
}
