// The station's rules (js/sim.js), played headless by a plain scripted manager.
//   node --test tests/station.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, ACCT, GAME_MONTHS } from '../js/sim.js';
import { EVENTS } from '../js/events.js';
import { CONCEPTS } from '../js/concepts.js';
import { PADDOCKS, CLASSES, MUSTER_MONTHS } from '../js/data.js';

function play(seed, months = GAME_MONTHS, each) {
  const g = Game.create(seed);
  while (!g.S.over && g.S.t < months) {
    const m = g.moy();
    if ([4, 8].includes(m)) for (const p of g.active()) g.planMuster(p.id);
    if (m === 4) g.gradeBreaks();
    const lab = g.labourNow(); g.setCasual(lab.need > lab.supply ? Math.ceil((lab.need - lab.supply) / 0.95) : 0);
    const R = g.advance();
    const claims = () => { while (g.S.ins.queue.length) g.settleClaim(g.S.ins.queue[0].id, true); };
    claims();
    for (const id of R.events) { const e = EVENTS.find(x => x.id === id); const n = e.choices ? e.choices(g).length : 1; g.resolveEvent(id, id === 'lxban' ? 0 : n - 1); claims(); }
    each?.(g, R);
  }
  return g;
}
const ledgerSum = g => Object.keys(ACCT).reduce((s, a) => s + g.bal(a), 0);

test('the station opens as a big place: country, cattle and books', () => {
  const g = Game.create(1);
  const km2 = PADDOCKS.filter(p => !p.neighbour).reduce((s, p) => s + p.km2, 0);
  assert.ok(km2 > 8000, 'more than 8,000 square kilometres');
  assert.ok(g.head() > 20000 && g.S.herd.breeders > 9000);
  assert.ok(g.netWorthMarket() > 50e6 && g.equityRatio() > 0.7);
  assert.ok(Math.abs(ledgerSum(g)) < 1);
  assert.ok(g.herdAE() < g.ratedCapacity(), 'stocked inside what the waters carry');
});

test('six years on four seeds: the books balance every month and nothing goes negative', () => {
  for (const seed of [3, 11, 20270301, 77]) {
    let sold = 0, mustered = 0;
    const g = play(seed, GAME_MONTHS, (g, R) => {
      assert.ok(Math.abs(ledgerSum(g)) < 1, `ledger balances, seed ${seed} month ${R.t}`);
      for (const c in CLASSES) assert.ok(g.S.herd[c] >= 0 && Number.isFinite(g.S.herd[c]), `${c} head, seed ${seed}`);
      for (const p of g.S.paddocks) { assert.ok(p.feed >= 0 && p.ae >= -1e-6 && p.cond >= 0 && p.cond <= 100, `paddock ${p.id}, seed ${seed}`); }
      for (const s of R.sales) sold += s.n; mustered += R.jobs.muster.length;
      if (R.jobs.muster.length) assert.ok(MUSTER_MONTHS.includes(R.m), 'musters only in the dry');
      assert.ok(Number.isFinite(g.S.cash) && Number.isFinite(g.netWorthMarket()));
    });
    assert.equal(g.S.ended, 'complete', `seed ${seed} finishes`);
    assert.ok(sold > 15000 && sold < 70000, `cattle sold over six years: ${sold}`);
    assert.ok(mustered >= 60, `musters: ${mustered}`);
    assert.ok(g.head() > 9000, 'still a herd at the end');
    assert.ok(g.S.ledger.years.length >= 6);
  }
});

test('the same seed plays the same game', () => {
  const a = play(42, 30), b = play(42, 30);
  assert.equal(JSON.stringify(a.S), JSON.stringify(b.S));
});

test('a new bore lifts what a paddock carries, and the lease is worth more for it', () => {
  const g = Game.create(5); g.advance(); g.advance();   // the rig can't get in until the roads dry out
  const p = g.pad('desert'), cap0 = g.capacity(p), land0 = g.landMarket(), w0 = p.waters;
  let tries = 0; while (p.waters === w0 && tries++ < 8) g.drillBore('desert');
  assert.equal(p.waters, w0 + 1); assert.ok(g.capacity(p) > cap0 * 1.2); assert.ok(g.landMarket() > land0);
});

test('the wet shuts the roads and a ban shuts the boats', () => {
  const g = Game.create(5);
  assert.ok(g.exportShut(0), 'January: roads cut'); assert.equal(g.exportShut(5), null);
  g.S.mods.lxBan = g.S.t + 3; assert.match(g.exportShut(5), /suspended/);
  assert.match(g.planMuster('house') || '', /April to October|wet/);
});

test('boat cattle have a weight window', () => {
  const g = Game.create(5);
  g.S.herd.w.steers2 = 300; const inside = g.inSpec('export', 'steers2');
  g.S.herd.w.steers2 = 395; const over = g.inSpec('export', 'steers2');
  assert.ok(inside > 0.8 && over < 0.3, `in window ${inside}, overweight ${over}`);
});

test('every concept the rules teach is in the almanac, and every card can be answered', () => {
  const g = play(9, 40);
  for (const id in g.S.concepts) assert.ok(CONCEPTS[id], id);
  for (const e of EVENTS) { const c = e.choices ? e.choices(g) : []; assert.ok(Array.isArray(c), e.id); for (const x of c) assert.ok(x.label, e.id); }
});
