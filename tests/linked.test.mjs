// The linked station (js/linked/): the same simulation, fed by a hub economy and run by an autopilot.
//   node --test tests/linked.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { openStation, loadStation, stepStation, readEconomy, canOpen, describe, NORMAL_OUTPUT, SITE_ID } from '../js/linked/adapter.js';
import { ACCT } from '../js/sim.js';

// A stand-in for the OzBot hub: Economy Snapshots in the hub's own shape, month i counted from January 2027.
function hubSnapshot(i, o = {}) {
  const y = 2027 + Math.floor(i / 12), m = i % 12, cash = o.cash ?? 4.35;
  return {
    date: `${y}-${String(m + 1).padStart(2, '0')}`, month: i,
    national: { cash, farmRate: cash + 3.4 + (o.stress ?? 0), cpi: o.cpi ?? 2.6, outputGap: 0, aud: o.aud ?? 0.66, wageGrowth: 3.6, consumerConfidence: 100, fuelPrice: o.fuel ?? 190 },
    region: { state: 'NT', localConfidence: 98, enso: o.enso ?? 0, weather: { rainfallAnomaly: o.rain ?? 0.25 * Math.sin(i * 1.7), soilMoisture: 0.5, fireDanger: 0 } },
    commodity: { beef: o.beef ?? 100 }, trade: { liveExport: { demand: o.lx ?? 100, open: o.open ?? true } },
    costs: { awardWageStep: m === 6 ? 3.5 : null },
    policy: { programs: [] }, shocks: o.shocks ?? [], headlines: [],
  };
}
const eco = (i, o) => readEconomy(hubSnapshot(i, o));
const hash = S => crypto.createHash('sha256').update(JSON.stringify(S)).digest('hex').slice(0, 16);
const run = (st, from, months, o) => { let r; for (let i = from; i < from + months; i++) r = stepStation(st, eco(i, typeof o === 'function' ? o(i) : o)); return r; };

test('reads a hub snapshot', () => {
  const e = eco(2, { cash: 4.85, aud: 0.68, beef: 110, lx: 80, open: false });
  assert.equal(e.date, '2027-03'); assert.equal(e.m, 2); assert.equal(e.cash, 4.85); assert.equal(e.aud, 0.68);
  assert.ok(Math.abs(e.px.beef - 1.1) < 1e-9); assert.equal(e.lxDemand, 80); assert.equal(e.lxOpen, false);
  assert.equal(SITE_ID, 'station');
});

test('opens only in March, and refuses the wrong month', () => {
  assert.equal(canOpen(eco(0)), false); assert.equal(canOpen(eco(2)), true);
  assert.throws(() => openStation({ economy: eco(5) }));
  const st = openStation({ seed: 7, economy: eco(2) });
  assert.equal(st.nextDate, '2027-03');
  assert.throws(() => stepStation(st, eco(3)), /handed/);
  const r = stepStation(st, eco(2));
  assert.equal(r.date, '2027-03'); assert.equal(st.nextDate, '2027-04'); assert.equal(r.subgame, 'station');
});

test('the hub owns the economy: cash rate, dollar, beef price and world news', () => {
  const st = openStation({ seed: 11, economy: eco(2, { cash: 4.85 }) });
  assert.equal(st.S.macro.cash, 4.85);
  const boat0 = st.priceKg('export', 'steers2', 5);
  run(st, 2, 120, i => ({ cash: i < 40 ? 4.85 : 3.1, aud: 0.61, beef: 130 }));
  assert.equal(st.S.macro.cash, 3.1); assert.equal(st.S.macro.fx, 0.61);
  assert.ok(st.priceKg('export', 'steers2', 5) > boat0 * 1.3, 'dearer beef and a weaker dollar lift the boat price');
  for (const id of ['lxban', 'permits', 'asiaboom', 'recession', 'fuel', 'fxslump', 'takeover']) assert.ok(!st.S.ev.seen[id], id + ' must not draw in a linked station');
  assert.ok(st.S.news.every(x => !/citing inflation/.test(x.text)), 'the station\'s own Reserve Bank rule is off');
});

test('a suspension from the hub shuts Darwin, and the manager trucks cattle to Queensland instead', () => {
  const st = openStation({ seed: 5, economy: eco(2) });
  run(st, 2, 12);
  let south = 0, boat = 0;
  for (let i = 14; i < 22; i++) { const r = stepStation(st, eco(i, { open: false, lx: 10 })); south += r.output.volume.toQueensland; boat += r.output.volume.toDarwin; assert.notEqual(r.status.boats, 'Loading'); }
  assert.equal(boat, 0); assert.ok(south > 1000, `to Queensland during the ban: ${south}`);
  assert.ok(st.S.news.some(x => /suspended live cattle exports/.test(x.text)));
  const r = run(st, 22, 14);
  assert.ok(st.S.news.some(x => /resumed/.test(x.text)));
  assert.ok(st.S.sell.steers2 === 'export');
});

test('weak boat demand means a lower Darwin price', () => {
  const a = openStation({ seed: 3, economy: eco(2) }), b = openStation({ seed: 3, economy: eco(2) });
  run(a, 2, 6); run(b, 2, 6, { lx: 60 });
  assert.ok(b.priceKg('export', 'steers2') < a.priceKg('export', 'steers2') * 0.9);
  assert.ok(Math.abs(b.priceKg('meatworks', 'culls') / a.priceKg('meatworks', 'culls') - 1) < 0.1, 'the meatworks price is not the boat price');
});

test('a dry run of years from the hub is a drought on the station', () => {
  const st = openStation({ seed: 8, economy: eco(2) });
  let drought = false;
  for (let i = 2; i < 40; i++) { const r = stepStation(st, eco(i, { rain: -0.8 })); drought = drought || r.weather.drought; }
  assert.ok(drought, 'drought declared'); assert.equal(st.S.over, false);
});

test('runs for decades on autopilot with balanced books', () => {
  for (const seed of [1, 2, 3]) {
    const st = openStation({ seed, economy: eco(2) });
    const r = run(st, 2, 300);
    assert.equal(st.S.over, false, 'still trading'); assert.equal(st.S.t, 300);
    const sum = Object.keys(ACCT).reduce((s, a) => s + st.bal(a), 0);
    assert.ok(Math.abs(sum) < 1, 'ledger balances'); assert.ok(st.S.herd.breeders > 5000, 'the herd is kept up');
    for (const v of [r.activity, r.output.value, r.finance.cash, r.finance.debt, r.spending.local, r.spending.wages, r.jobs.staff]) assert.ok(Number.isFinite(v));
    assert.ok(r.activity >= -1 && r.activity <= 1);
    const real = r.output.yearValue / st.S.link.level;
    assert.ok(real > NORMAL_OUTPUT * 0.4 && real < NORMAL_OUTPUT * 2.2, `output stays in a sane range: ${Math.round(real)}`);
    assert.ok(r.status.stocking > 0.4 && r.status.stocking < 1.1, `stocking ${r.status.stocking}`);
    assert.ok(JSON.stringify(st.S).length < 900000, 'the save stays a sensible size');
  }
});

test('saves and loads as plain JSON, and replays the same', () => {
  const a = openStation({ seed: 21, economy: eco(2) }); run(a, 2, 20);
  const b = loadStation(JSON.parse(JSON.stringify(a.S)));
  run(a, 22, 15); run(b, 22, 15);
  assert.equal(hash(a.S), hash(b.S));
  assert.throws(() => loadStation({ t: 1 })); assert.throws(() => loadStation({ link: { v: 1 }, game: 'farm' }));
});

test('describe() works before the first month and after', () => {
  const st = openStation({ seed: 2, economy: eco(2) });
  const d0 = describe(st); assert.equal(d0.date, '2027-03'); assert.ok(d0.stock.head > 20000 && d0.km2 > 8000 && d0.waters > 30);
  run(st, 2, 5); const d = describe(st); assert.equal(d.stock.kind, 'cattle'); assert.ok(d.prices.boat > 1 && d.feedMonths > 0);
});

test('looking at the coming month\'s economy matches the map and does not change the month', () => {
  const a = openStation({ seed: 5, economy: eco(2) }), b = openStation({ seed: 5, economy: eco(2) });
  run(a, 2, 3); run(b, 2, 3);
  const next = eco(5, { cash: 4.85, cpi: 3.9, aud: 0.71 });
  assert.equal(a.previewEconomy(eco(6, { cash: 9 })), false, 'an economy for another month is ignored'); assert.equal(a.S.macro.cash, 4.35);
  assert.equal(a.previewEconomy(next), true);
  assert.equal(a.S.macro.cash, 4.85); assert.equal(a.S.macro.infl, 3.9); assert.equal(a.S.macro.fx, 0.71);
  assert.equal(a.previewEconomy(next), false, 'nothing moves the second time');
  // It survives the trip to the hub and back as plain JSON, and the month then plays exactly as it would have:
  // same books, and the report still says the Reserve Bank moved. (Played by hand: a sale the manager makes before
  // the month runs is priced at the dollar on screen.)
  const back = loadStation(JSON.parse(JSON.stringify(a.S)));
  stepStation(back, next, { autopilot: false }); stepStation(b, next, { autopilot: false });
  assert.equal(back.S.link.prev, undefined);
  assert.equal(hash(back.S), hash(b.S), 'looking first does not change the month');
  assert.ok(back.report.news.some(t => /Reserve Bank raised the cash rate to 4\.85%/.test(t)), 'the rise is still reported');
});
