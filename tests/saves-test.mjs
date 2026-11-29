// Save slots: migration from the old single save, slots, the monthly autosave history, deleting, damaged saves and
// a full browser storage. Runs without a browser on a stand-in localStorage.
//   node tests/saves-test.mjs
class Store {
  constructor(limit = Infinity) { this.m = new Map(); this.limit = limit; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { v = String(v); const used = [...this.m].reduce((a, [kk, vv]) => a + (kk === k ? 0 : kk.length + vv.length), 0); if (used + k.length + v.length > this.limit) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } this.m.set(k, v); }
  removeItem(k) { this.m.delete(k); }
}
globalThis.localStorage = new Store();
const Saves = await import('../js/saves.js');
const { Game } = await import('../js/sim.js');

let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg); } };
const fresh = (limit) => { globalThis.localStorage = new Store(limit); };

// 1. The old single save moves into slot 1, and the old key goes only once slot 1 reads back the same.
fresh();
const g = Game.create(7, 'Old Farm'); g.advance(); g.advance();
const oldJson = JSON.stringify(g.S);
localStorage.setItem(Saves.LEGACY, oldJson);
localStorage.setItem('kurrajong-settings', '{"scale":1.1}');
Saves.migrate();
ok(localStorage.getItem(Saves.LEGACY) === null, 'legacy key removed after migration');
ok(localStorage.getItem('kurrajong-slot-1') === oldJson, 'slot 1 holds the old save byte for byte');
ok(Saves.current() === 1, 'migrated farm is the one to continue');
ok(Saves.read(1).sum === 'Old Farm, May 2027', 'summary of migrated farm: ' + Saves.read(1).sum);
ok(localStorage.getItem('kurrajong-settings') === '{"scale":1.1}', 'settings untouched');
ok(new Game(Saves.read(1).S).S.t === 2, 'migrated save starts a game');
Saves.migrate(); ok(localStorage.getItem('kurrajong-slot-1') === oldJson, 'migrating twice changes nothing');

// 2. Slots fill in order; the first free one is offered; a slot reads back.
ok(Saves.firstFree() === 2, 'slot 2 free');
const b = Game.create(9, 'Second'); Saves.save(2, b.S); Saves.setLast(2);
ok(Saves.firstFree() === 3 && Saves.current() === 2, 'slot 2 used and last played');
Saves.save(3, Game.create(11, 'Third').S);
ok(Saves.firstFree() === null, 'all slots full');

// 3. Monthly autosaves: one per month, the last HISTORY kept, newest first.
let now = 1e12;
for (let i = 0; i < 6; i++) { b.advance(); Saves.save(2, b.S); Saves.autosave(2, b.S, now += 1000); }
let r = Saves.read(2);
ok(r.autos.length === Saves.HISTORY, `history kept to ${Saves.HISTORY}: ${r.autos.length}`);
ok(r.autos.map(a => a.t).join() === '6,5,4', 'newest months kept, newest first: ' + r.autos.map(a => a.t).join());
Saves.autosave(2, b.S, now += 1000);
ok(Saves.read(2).autos.filter(a => a.t === 6).length === 1, 'the same month is saved once');
ok(Saves.read(1).autos.length === 0, "another slot's history is separate");
const back = Saves.readAuto(Saves.read(2).autos[2].key);
ok(back && back.t === 4 && new Game(back).S.t === 4, 'an earlier month loads');

// 4. Deleting one slot leaves the others; removeAll clears saves but not settings.
Saves.remove(2);
ok(!Saves.read(2).S && !Saves.read(2).autos.length && Saves.read(1).S && Saves.read(3).S, 'remove deletes one slot and its history only');
ok(Saves.current() === 1, 'continue falls back to another farm');
Saves.removeAll();
ok(!Saves.any() && localStorage.getItem('kurrajong-settings') !== null, 'removeAll clears farms, keeps settings');

// 5. A damaged slot is reported, not deleted, and its autosave is still there.
fresh();
const c = Game.create(13, 'Damaged'); c.advance(); Saves.autosave(1, c.S, 5);
localStorage.setItem('kurrajong-slot-1', '{"v":1,"t":3,"farmN');
r = Saves.read(1);
ok(r.damaged && !r.S && r.autos.length === 1 && localStorage.getItem('kurrajong-slot-1') !== null, 'damaged slot kept, autosave offered');
ok(Saves.firstFree() === 2, 'a damaged slot is not handed to a new farm');

// 6. Storage full: older autosaves give way so the farm itself still saves; the newest autosave of each slot goes last.
const d = Game.create(17, 'Full'); for (let i = 0; i < 24; i++) d.advance();
const size = JSON.stringify(d.S).length;
fresh(size * 4.6);
Saves.save(1, d.S);
for (let i = 0; i < 3; i++) Saves.autosave(1, d.S.t === i ? d.S : { ...d.S, t: i }, 10 + i);
ok(Saves.read(1).autos.length === 3, 'three autosaves fit');
d.advance();
ok(Saves.save(1, d.S), 'the farm saves when storage is full');
ok(JSON.parse(localStorage.getItem('kurrajong-slot-1')).t === d.S.t, 'slot holds the new month');
ok(Saves.read(1).autos.length >= 1 && Saves.read(1).autos[0].at === 12, 'newest autosave survived: ' + Saves.read(1).autos.map(a => a.at));
fresh(10);
ok(Saves.save(1, d.S) === false, 'a save that cannot fit reports failure');

// 7. No storage at all (some private windows): nothing throws.
globalThis.localStorage = undefined;
ok(Saves.save(1, d.S) === false && Saves.list().length === Saves.SLOTS && Saves.current() === null, 'no storage: quiet failure');

console.log(fails ? `${fails} FAILED` : 'PASS saves');
process.exit(fails ? 1 : 0);
