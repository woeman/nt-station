// The goal banner, the season chip, the season's sky and the weather bed (js/oz-station.js, js/country.js):
// all read from the station's state, and none of them may change it.
//   node --test tests/polish.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/sim.js';
import { EVENTS } from '../js/events.js';
import { goalState, seasonChip, ambienceFor, monthsToWet, GOAL, TRACKS } from '../js/oz-station.js';
import { phaseOf, seasonLook } from '../js/country.js';
import { MANIFEST, GFX } from '../js/assets.js';
import fs from 'node:fs';

const months = (g, n) => { for (let i = 0; i < n && !g.S.over; i++) { const R = g.advance(); while (g.S.ins.queue.length) g.settleClaim(g.S.ins.queue[0].id, true); for (const id of R.events) g.resolveEvent(id, 0); } return g; };

test('the goal is the bank\'s own rating, and reading it changes nothing', () => {
  const g = Game.create(4242), before = JSON.stringify(g.S);
  const G = goalState(g), A = g.appraisal();
  assert.equal(JSON.stringify(g.S), before, 'goalState must not write to the game');
  assert.equal(G.grade, A.grade); assert.equal(G.value, Math.max(0, Math.min(1, A.pts / 100)));
  assert.equal(G.status, 'ok'); assert.match(G.label, /^First year, not yet rated/); assert.equal(G.rated, false); assert.match(G.why, /months to go/);
  assert.ok(GOAL.title.length > 20 && GOAL.kicker);
});
test('the rating so far is steady: a twelve-month average, not the month\'s own net worth', () => {
  // Net worth dips every dry and recovers every wet. Scored month by month it read B, CCC, BBB, A within a year.
  const g = Game.create(4242), raw = [], smooth = [];
  const settle = () => { while (g.S.ins.queue.length) g.settleClaim(g.S.ins.queue[0].id, true); };
  for (let i = 0; i < 60; i++) {
    // A plain manager: both muster rounds, a contract camp when short-handed, the quiet answer on every card.
    if ([4, 8].includes(g.moy())) for (const p of g.active()) g.planMuster(p.id);
    const lab = g.labourNow(); g.setCasual(lab.need > lab.supply ? Math.ceil((lab.need - lab.supply) / 0.95) : 0);
    const R = g.advance(); settle();
    for (const id of R.events) { const e = EVENTS.find(x => x.id === id), n = e.choices ? e.choices(g).length : 1; g.resolveEvent(id, id === 'lxban' ? 0 : n - 1); settle(); }
    assert.equal(g.S.over, false, `still trading in month ${i}`); raw.push(g.appraisal().grade); const G = goalState(g); smooth.push(G.rated ? G.grade : null); }
  assert.ok(smooth.slice(0, 10).every(x => x === null), 'no letter until there is a year to average');
  assert.ok(smooth.slice(11).every(x => x), 'a letter every month after that');
  assert.match(goalState(g).label, /^Rating so far /); assert.match(goalState(g).why, /average net worth over the last twelve months/);
  const changes = a => a.filter((x, i) => i && a[i - 1] && x !== a[i - 1]).length;
  assert.ok(changes(smooth) <= changes(raw) / 2, `the banner changed ${changes(smooth)} times, the raw figure ${changes(raw)}`);
  // The same sum as the ending, on the averaged figure; and the final appraisal itself is untouched.
  const R = g.ratingSoFar(), h = g.S.hist.slice(-12), avg = h.reduce((s, x) => s + x.nw, 0) / 12;
  assert.equal(R.grade, g.appraisal({ nw: avg }).grade);
  g.S.over = true; g.S.ended = 'complete'; assert.equal(goalState(g).grade, g.appraisal().grade);
});
test('the goal turns to warning, trouble and loss with the real numbers', () => {
  const g = Game.create(7);
  g.S.cash = -100000; assert.equal(goalState(g).status, 'warn'); assert.match(goalState(g).why, /overdraft/);
  g.S.cash = -g.S.odLimit * 0.9; assert.equal(goalState(g).status, 'bad');
  g.S.cash = 500000; g.S.herd.adq = 0.5; assert.equal(goalState(g).status, 'bad'); assert.match(goalState(g).label, /starving/);
  g.S.herd.adq = 1; g.S.over = true; g.S.ended = 'receivership';
  const L = goalState(g); assert.equal(L.status, 'lost'); assert.equal(L.label, 'Receivers appointed');
});
test('a finished game shows the final rating', () => {
  const g = months(Game.create(99), 80);
  if (g.S.ended !== 'receivership') { const G = goalState(g); assert.match(G.label, /^Final rating /); assert.ok(['won', 'ok', 'warn'].includes(G.status)); }
});
test('months to the wet count down to November', () => {
  assert.equal(monthsToWet(3), 7); assert.equal(monthsToWet(9), 1); assert.equal(monthsToWet(10), 0); assert.equal(monthsToWet(0), 0); assert.equal(monthsToWet(2), 0);
});
test('the season chip names the Top End season, the month and the gauge', () => {
  const g = Game.create(11), seen = new Set();
  for (let i = 0; i < 12; i++) { const m = g.moy(), c = seasonChip(g.S, m, seasonLook(g.S, m).wx); seen.add(c.key); assert.ok(c.html.includes(c.season) && c.html.includes(`${c.rain} mm`) && c.sky.length > 3); months(g, 1); }
  assert.deepEqual([...seen].sort(), ['buildup', 'dry', 'earlydry', 'latedry', 'wet']);
});
test('the season\'s sky follows the month and the rain record', () => {
  const S = (m, rain) => ({ t: 20, seed: 5, mods: {}, paddocks: [], climate: { rain, dam: 0.6 } });
  const yr = [112, 104, 62, 12, 6, 4, 3, 2, 5, 16, 36, 70];
  const upTo = (m, last) => { const r = []; for (let k = 12; k >= 1; k--) r.push(yr[((m - k) % 12 + 12) % 12]); if (last !== undefined) r[r.length - 1] = last; return r; };
  const jan = phaseOf(S(1, upTo(1)), 1), bigJan = phaseOf(S(1, upTo(1, 260)), 1), failed = phaseOf(S(1, upTo(1, 8)), 1);
  const may = phaseOf(S(4, upTo(4)), 4), jul = phaseOf(S(6, upTo(6)), 6), nov = phaseOf(S(10, upTo(10)), 10);
  assert.ok(jan.towers > 0.4 && jan.shafts > 0.3 && jan.wetGround > 0.6 && jan.burn === 0, 'the wet: towers, rain shafts, wet ground');
  assert.ok(bigJan.flood > 0.9 && bigJan.shafts === 1, 'a very big month floods');
  assert.ok(failed.shafts === 0 && failed.wetGround === 0 && failed.towers > 0.2, 'a failed wet: cloud but no rain on the ground');
  assert.ok(may.burn > 0.6 && may.towers === 0 && may.gold > 0.6, 'early dry: smoke and gold grass');
  assert.ok(jul.towers === 0 && jul.humid === 0 && jul.wetGround === 0 && jul.gold > 0.7, 'the dry: clear and golden');
  assert.ok(nov.towers > 0.8 && nov.humid > 0.6 && nov.gold === 0, 'the build-up: towering cloud and humidity');
  for (const p of [jan, bigJan, failed, may, jul, nov]) for (const k of ['towers', 'humid', 'shafts', 'wetGround', 'flood', 'burn', 'gold']) assert.ok(p[k] >= 0 && p[k] <= 1, k);
});
test('weather under the radio: fire first, then storm, then rain', () => {
  assert.equal(ambienceFor({ fire: 0.8, rain: 0.9, storm: 0.9 }).kind, 'fire');
  assert.equal(ambienceFor({ rain: 0.6, monthStorm: true }).kind, 'storm');
  assert.equal(ambienceFor({ rain: 0.6 }).kind, 'rain');
  assert.equal(ambienceFor({ storm: 0.7 }).kind, 'storm');
  assert.equal(ambienceFor({ storm: 0.2, rain: 0.05 }).kind, null);
  for (const a of [ambienceFor({ fire: 1 }), ambienceFor({ rain: 1, monthStorm: true })]) assert.ok(a.level > 0 && a.level <= 1);
});
test('every photo texture, weather bed and radio track the game names is in assets/', () => {
  for (const id of Object.keys(GFX)) assert.ok(fs.existsSync(new URL(`../assets/${MANIFEST['gfx:' + id].file}.webp`, import.meta.url)), id);
  for (const k of ['rain', 'storm', 'fire']) assert.ok(fs.existsSync(new URL(`../assets/${MANIFEST['ambience:' + k].file}.mp3`, import.meta.url)), k);
  for (const [id] of TRACKS) assert.ok(fs.existsSync(new URL(`../assets/${MANIFEST['music:' + id].file}.mp3`, import.meta.url)), id);
});
test('the shared kit is the hub\'s file, unchanged', () => {
  const src = fs.readFileSync(new URL('../js/oz-ui.js', import.meta.url), 'utf8');
  for (const name of ['theme', 'radio', 'goal', 'season', 'inFrame', 'framedByHub']) assert.ok(src.includes(name), name);
});
