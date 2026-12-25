// Rules changed after the playtest: what the month report adds up to, how far the bank will carry a station,
// boat contracts, sales outside the muster, the tax working, the outlook's date and the bank's reasons.
//   node --test tests/fixes.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/sim.js';
import { EVENTS } from '../js/events.js';

const settle = (g, R, pick = 0) => {
  while (g.S.ins.queue.length) g.settleClaim(g.S.ins.queue[0].id, true);
  for (const id of R.events) { const e = EVENTS.find(x => x.id === id), n = e.choices(g).length; g.resolveEvent(id, Math.min(pick, n - 1)); }
};
const step = (g, pick) => { const R = g.advance(); settle(g, R, pick); return R; };
// A plain manager: both muster rounds and a contract camp when short-handed.
const plain = g => {
  if ([4, 8].includes(g.moy())) for (const p of g.active()) g.planMuster(p.id);
  const lab = g.labourNow(); g.setCasual(lab.need > lab.supply ? Math.ceil((lab.need - lab.supply) / 0.95) : 0);
};

test('the month report\'s cash headline is the sum of its own lines, and counts what you did before finishing', () => {
  const g = Game.create(5); step(g); const last = g.advance(), c0 = last.cash1; settle(g, last);
  g.borrow(400000, 5); let tries = 0; const w0 = g.pad('desert').waters; while (g.pad('desert').waters === w0 && tries++ < 8) g.drillBore('desert');
  assert.notEqual(g.S.cash, c0, 'the loan and the bore moved cash before the month was finished');
  const R = g.advance(), lines = R.cashBy.reduce((s, [, v]) => s + v, 0);
  assert.ok(Math.abs(R.cashM - (R.cash1 - c0)) < 1, 'headline = cash now less cash at the last report');
  assert.ok(Math.abs(R.cashM - lines) < R.cashBy.length + 20, `headline ${Math.round(R.cashM)} against lines ${Math.round(lines)}`);
  assert.ok(Number.isFinite(R.profitMonth));
});

test('the bank carries a station through two emergency loans, then appoints receivers, and says what it did', () => {
  for (const seed of [3, 11, 29]) {
    const g = Game.create(seed); let most = 0, forcedLie = 0;
    for (let i = 0; i < 72 && !g.S.over; i++) {   // never musters, never sells
      const stock0 = g.head(), R = step(g); most = Math.max(most, g.emergencyLoans());
      const said = R.items.some(x => /forced cattle sales|bank forced/i.test(x.text || '')), sold = R.items.some(x => /Forced sale of/i.test(x.text || '')) || g.S.journal?.slice(-40).some(j => /Forced sale of/.test(j.d || j.desc || ''));
      if (said && !sold && g.head() >= stock0) forcedLie++;
    }
    assert.ok(most <= 2, `seed ${seed}: ${most} emergency loans at once`);
    assert.ok(g.S.over, `seed ${seed}: a station that never musters must fail inside six years`);
    assert.equal(g.S.ins.queue.length, 0, 'no claim cards after the receivers'); assert.equal((g.S.ev.pending || []).length, 0, 'no decision cards after the receivers');
    assert.equal(forcedLie, 0, 'the report never says cattle were sold when none were');
  }
});

test('a plainly run station never needs an emergency loan', () => {
  for (const seed of [3, 11, 29]) {
    const g = Game.create(seed); let most = 0;
    for (let i = 0; i < 72 && !g.S.over; i++) { plain(g); step(g, 9); most = Math.max(most, g.emergencyLoans()); }
    assert.equal(most, 0, `seed ${seed}`); assert.equal(g.S.t, 72);
  }
});

test('the last month deals no cards and leaves no claim unanswered', () => {
  const g = Game.create(7); let R;
  for (let i = 0; i < 72 && !g.S.over; i++) { plain(g); R = g.advance(); if (g.S.t < 72) settle(g, R, 9); }
  assert.equal(g.S.t, 72); assert.deepEqual(R.events, []); assert.equal(g.S.ins.queue.length, 0);
});

test('the bank\'s covenant card only offers a cattle sale that can happen', () => {
  const ev = EVENTS.find(e => e.id === 'covenant'), sale = g => ev.choices(g).find(c => /^Sell .* breeders/.test(c.label));
  const g = Game.create(5); step(g); step(g);
  assert.ok(g.roadsOpen()); assert.match(sale(g).label, /Sell 1,500 breeders/);
  g.S.herd.breeders = 560; assert.equal(sale(g), undefined, 'under 100 cows above the floor: no sale offered');
  const w = Game.create(5); w.S.herd.breeders = 9000; assert.ok(!w.roadsOpen()); assert.equal(sale(w), undefined, 'roads cut: no sale offered');
});

test('boat contracts: only for steers on hand, held back at the muster, and delivered in their month', () => {
  const g = Game.create(5); step(g);
  const room = g.forwardRoom(); assert.ok(room > 1000);
  assert.match(g.addForward(room + 100, 5), /will not sign for more than you can load/);
  assert.equal(g.addForward(500, 5), null); assert.equal(g.forwardRoom(), room - 500);
  for (const p of g.active()) g.planMuster(p.id);
  let R = step(g);   // April: the whole station is mustered, selling at spot
  assert.ok(g.S.herd.steers2 >= 495, `the contract steers stay in the paddock (${g.S.herd.steers2})`);
  assert.ok(R.items.some(x => /held back for your boat contract/.test(x.text)));
  step(g); R = step(g);   // June: the boat
  assert.ok(R.items.some(x => /on contract at/.test(x.text)), 'sold at the contract price');
  const left = g.S.forwards.reduce((s, f) => s + f.n, 0); assert.ok(left <= 5, `contract filled bar deaths (${left} short)`);
});

test('sell now: nothing is charged when no market would take them, and the cow floor is named', () => {
  const g = Game.create(5); step(g); step(g);
  g.S.herd.w.steers2 = 200; const c0 = g.S.cash, n0 = g.S.herd.steers2;
  assert.match(g.destock('steers2', 50, 'export'), /takes cattle from \d+ to \d+ kg.*None were sold/);
  assert.equal(g.S.cash, c0); assert.equal(g.S.herd.steers2, n0);
  g.S.herd.breeders = 500; assert.equal(g.destock('culls', 10, 'south'), 'The last 500 breeders cannot be sold.');
});

test('cows sold outside the muster take their unborn calves with them', () => {
  const g = Game.create(5); step(g); step(g);
  const H = g.S.herd, cows = H.breeders, inCalf = H.inCalf;
  assert.equal(g.destock('culls', Math.round(cows / 2), 'south'), null);
  assert.ok(Math.abs(H.inCalf / inCalf - H.breeders / cows) < 1e-9);
  // The January calf drop is reported against the cows that were joined.
  let line; for (let i = 0; i < 12 && !line; i++) { plain(g); line = step(g, 9).items.find(x => /^Calving:/.test(x.text)); }
  const per = +line.text.match(/(\d+) for every hundred cows joined/)[1]; assert.ok(per > 10 && per < 60, `sold half the cows: ${per} per hundred joined`);
});

test('the year\'s tax working is kept, and explains tax in a loss year', () => {
  const g = Game.create(4242); for (let i = 0; i < 5; i++) { plain(g); step(g, 9); }
  const yr = g.S.ledger.years[0], w = yr.taxWork;
  assert.ok(w, 'working stored with the year'); for (const k of ['pbt', 'herdCh', 'herd', 'before']) assert.ok(Number.isFinite(w[k]), k);
  assert.ok(Math.abs(w.before - (w.pbt + w.herd + (w.fmdOut || 0) - (w.fmdIn || 0) - (w.writeOff || 0))) < 1, 'the lines add to the taxable figure');
  assert.equal(yr.tax, Math.round(Math.max(0, w.before - yr.used) * 0.25));
});

test('the first outlook is on the desk for September', () => {
  const g = Game.create(5); let R; while (g.moy() !== 7) { plain(g); step(g, 9); }
  plain(g); R = g.advance();   // August closes
  assert.ok(R.events.includes('outlook')); assert.equal(g.moy(), 8); assert.equal(g.S.climate.forecast.issued, g.S.t);
});

test('a sale policy moved off the boats during a ban is remembered until it is reviewed', () => {
  const g = Game.create(5); step(g); step(g); g.S.sell.steers2 = 'export';
  g.S.mods.lxBan = g.S.t + 3; g.setSell('steers2', 'south'); assert.equal(g.S.ev.flags.banOff, 1);
  g.S.mods.lxBan = 0; g.setSell('steers2', 'export'); assert.equal(g.S.ev.flags.banOff, undefined);
});

test('a refusal from the bank names the test that failed and its number', () => {
  const g = Game.create(5); step(g);
  const big = g.bankCheck(60e6); assert.equal(big.ok, false);
  assert.match(g.bankWhy(big), /equity ratio \d+% \(the bank needs 50%\)/); assert.match(g.bankWhy(big), /debt \d+% of the lease value \(the limit is 60%\)/);
  assert.equal(g.borrow(60e6, 5).ok, false); assert.equal(g.bankWhy(g.bankCheck(0)), '');
});
