// The linked farm (js/linked/): the same simulation, fed by a hub economy and run by an autopilot.
// Headless, like the other tests. Usage: node tests/linked-test.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { openFarm, loadFarm, stepFarm, readEconomy, canOpen, describe, LinkedGame, NORMAL_OUTPUT } from '../js/linked/adapter.js';
import { ACCT } from '../js/sim.js';

// A stand-in for the OzBot hub: Economy Snapshots in the hub's own shape, month i counted from January 2027.
function hubSnapshot(i, o = {}) {
  const y = 2027 + Math.floor(i / 12), m = i % 12, cash = o.cash ?? 4.35;
  return {
    date: `${y}-${String(m + 1).padStart(2, '0')}`, month: i,
    national: { cash, farmRate: cash + 3.4 + (o.stress ?? 0), cpi: o.cpi ?? 2.6, outputGap: 0, aud: o.aud ?? 0.67, wageGrowth: 3.6, consumerConfidence: 100, fuelPrice: 185 },
    region: { state: 'QLD', localConfidence: 98, enso: o.enso ?? 0, weather: { rainfallAnomaly: o.rain ?? 0.2 * Math.sin(i * 1.7), soilMoisture: 0.5, fireDanger: 0 } },
    commodity: { beef: 100, wheat: o.wheat ?? 100, barley: 100, cotton: 100 },
    costs: { awardWageStep: m === 6 ? 3.5 : null },
    policy: { programs: [] }, shocks: o.shocks ?? [], headlines: [],
  };
}
const world = { commodity: { wool: 100, lamb: 100, oil: 100, lng: 100 } };
const eco = (i, o) => readEconomy(hubSnapshot(i, o), world);
const hash = S => crypto.createHash('sha256').update(JSON.stringify(S)).digest('hex').slice(0, 16);
const run = (farm, from, months, o) => { let r; for (let i = from; i < from + months; i++) r = stepFarm(farm, eco(i, typeof o === 'function' ? o(i) : o)); return r; };
let n = 0; const test = (name, f) => { f(); n++; console.log('ok  ' + name); };

test('reads a hub snapshot', () => {
  const e = eco(2, { cash: 4.85, aud: 0.68, wheat: 110 });
  assert.equal(e.date, '2027-03'); assert.equal(e.m, 2); assert.equal(e.cash, 4.85); assert.equal(e.aud, 0.68);
  assert.ok(Math.abs(e.px.wheat - 1.1) < 1e-9); assert.equal(e.px.wool, 1); assert.equal(e.px.lamb, 1);
});

test('opens only in March, and refuses the wrong month', () => {
  assert.equal(canOpen(eco(0)), false); assert.equal(canOpen(eco(2)), true);
  assert.throws(() => openFarm({ economy: eco(5) }));
  const farm = openFarm({ seed: 7, economy: eco(2) });
  assert.equal(farm.nextDate, '2027-03');
  assert.throws(() => stepFarm(farm, eco(3)), /out|handed/);
  const r = stepFarm(farm, eco(2));
  assert.equal(r.date, '2027-03'); assert.equal(farm.nextDate, '2027-04');
});

test('the hub owns the economy: cash rate, dollar and world news', () => {
  const farm = openFarm({ seed: 11, economy: eco(2, { cash: 4.85 }) });
  assert.equal(farm.S.macro.cash, 4.85);
  run(farm, 2, 120, i => ({ cash: i < 40 ? 4.85 : 3.1, aud: 0.61 }));
  assert.equal(farm.S.macro.cash, 3.1); assert.equal(farm.S.macro.fx, 0.61);
  for (const id of ['recession', 'oil', 'fxslump', 'tariff', 'strike', 'corridor', 'bumper', 'fert-spike', 'takeover']) assert.ok(!farm.S.ev.seen[id], id + ' must not draw in a linked farm');
  assert.ok(farm.S.news.every(x => !/citing inflation/.test(x.text)), 'the farm\'s own Reserve Bank rule is off');
});

test('runs for decades on autopilot with balanced books', () => {
  for (const seed of [1, 2, 3]) {
    const farm = openFarm({ seed, economy: eco(2) });
    const r = run(farm, 2, 300);
    assert.equal(farm.S.over, false, 'still trading'); assert.equal(farm.S.t, 300);
    const sum = Object.keys(ACCT).reduce((s, a) => s + farm.bal(a), 0);
    assert.ok(Math.abs(sum) < 1, 'ledger balances'); assert.ok(farm.S.flock.ewes > 600, 'the flock is kept up');
    for (const v of [r.activity, r.output.value, r.finance.cash, r.finance.debt, r.spending.local, r.spending.wages, r.jobs.staff]) assert.ok(Number.isFinite(v));
    assert.ok(r.activity >= -1 && r.activity <= 1);
    assert.ok(r.output.yearValue / farm.S.link.level > NORMAL_OUTPUT * 0.4 && r.output.yearValue / farm.S.link.level < NORMAL_OUTPUT * 2.2, 'output stays in a sane range');
    assert.ok(JSON.stringify(farm.S).length < 200000, 'the save stays small');
  }
});

test('a higher cash rate costs the farm interest', () => {
  const lo = openFarm({ seed: 5, economy: eco(2, { cash: 3 }) }), hi = openFarm({ seed: 5, economy: eco(2, { cash: 7 }) });
  let a = 0, b = 0; for (let i = 2; i < 26; i++) { a += stepFarm(lo, eco(i, { cash: 3 })).finance.interestPaid; b += stepFarm(hi, eco(i, { cash: 7 })).finance.interestPaid; }
  assert.ok(b > a * 1.4, `interest ${Math.round(a)} at 3% against ${Math.round(b)} at 7%`);
});

test('a lower dollar lifts farm-gate prices', () => {
  const a = openFarm({ seed: 5, economy: eco(2, { aud: 0.75 }) }), b = openFarm({ seed: 5, economy: eco(2, { aud: 0.58 }) });
  assert.ok(b.price('wheat') > a.price('wheat') * 1.2);
});

test('a hub drought dries the farm out', () => {
  const wet = openFarm({ seed: 9, economy: eco(2) }), dry = openFarm({ seed: 9, economy: eco(2) });
  const drought = [{ id: 'drought', stage: 'active', severity: 'major', region: 'national' }];
  let a = 0, b = 0; for (let i = 2; i < 14; i++) { a += stepFarm(wet, eco(i)).weather.rain; b += stepFarm(dry, eco(i, { shocks: drought, rain: -0.6 })).weather.rain; }
  assert.ok(b < a * 0.5, `rain ${a} mm against ${b} mm in drought`);
  assert.ok(dry.S.stats.inDrought || dry.S.mods.drought > 0, 'the district is drought-declared');
});

test('saves and loads mid-game without changing the outcome', () => {
  const a = openFarm({ seed: 21, economy: eco(2) }); run(a, 2, 30);
  const b = loadFarm(JSON.parse(JSON.stringify(a.S)));
  assert.ok(b instanceof LinkedGame);
  run(a, 32, 30); run(b, 32, 30);
  assert.equal(hash(a.S), hash(b.S));
  assert.throws(() => loadFarm({ v: 2, t: 3 }));
});

test('describes itself for the hub panel', () => {
  const farm = openFarm({ seed: 3, economy: eco(2) }), d = describe(farm);
  assert.equal(d.date, '2027-03'); assert.ok(d.netWorth > 3e6); assert.equal(d.stock.breeders, 1600); assert.ok(d.inGround.length >= 1);
});

console.log(`PASS linked (${n} tests)`);
