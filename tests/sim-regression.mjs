// Headless regression run of the simulation: identical seeds and scripted decisions must give identical books.
// Usage: node tests/sim-regression.mjs [gameRoot] [--story]
// --story also runs the narrative layer (standing, chronicle) alongside, to prove it never changes the books.
import path from 'path'; import crypto from 'crypto';
const root = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname)), '..'));
const STORY = process.argv.includes('--story');
const N = STORY ? await import(path.join(root, 'js/narrative.js')) : null;
const { EVENTS } = await import(path.join(root, 'js/events.js'));
const { Game } = await import(path.join(root, 'js/sim.js'));
const { CROPS } = await import(path.join(root, 'js/data.js'));
const results = [];
for (const seed of [20270301, 12345, 987654, 4242, 777]) {
  const g = Game.create(seed, 'Test Farm');
  let events = 0, claims = 0;
  while (!g.S.over) {
    for (const p of g.active()) {
      if (p.crop || p.order || p.use === 'pasture') continue;
      const opts = Object.keys(CROPS).filter(c => g.canSow(c)); if (!opts.length) continue;
      const c = opts.reduce((a, b) => g.gm(p, a, g.optimalN(p, a)) >= g.gm(p, b, g.optimalN(p, b)) ? a : b);
      g.orderSow(p.id, c, Math.min(120, g.optimalN(p, c)), g.S.t % 3 === 0 ? 'mpci' : 'none');
    }
    if (g.S.flock.lambs > 0 && g.S.flock.lambAge >= 4) g.sellLambs(Math.round(g.S.flock.lambs / 2));
    const before = STORY ? N.snapshot(g) : null;
    const R = g.advance();
    if (STORY) N.reviewMonth(g, R, before);
    while (g.S.ins.queue.length) { g.settleClaim(g.S.ins.queue[0].id, (claims++) % 2 === 0); }
    for (const id of R.events) { const i = (events++) % 2, res = g.resolveEvent(id, i); if (STORY) N.afterEvent(g, EVENTS.find(e => e.id === id), i, res, ''); while (g.S.ins.queue.length) g.settleClaim(g.S.ins.queue[0].id, true); }
  }
  const S = JSON.parse(JSON.stringify(g.S)); const chron = S.story ? S.story.chron.length : 0; delete S.story;
  const hash = crypto.createHash('sha256').update(JSON.stringify(S)).digest('hex').slice(0, 16);
  results.push({ seed, t: g.S.t, ended: g.S.ended, nw: Math.round(g.netWorthMarket()), cash: Math.round(g.S.cash), grade: g.appraisal().grade, events, hash, ...(STORY ? { chronicle: chron } : {}) });
}
console.log(JSON.stringify(results, null, 1));
// Compare with the books from the original, pre-overhaul build.
const fs = await import('fs'); const bp = path.join(root, 'tests/sim-baseline.json');
if (fs.existsSync(bp)) { const base = JSON.parse(fs.readFileSync(bp, 'utf8')); const same = base.every((b, i) => b.hash === results[i].hash); console.error(same ? 'PASS: identical books to the original build for all seeds.' : 'FAIL: the books differ from the original build.'); process.exitCode = same ? 0 : 1; }
