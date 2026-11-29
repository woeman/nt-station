// The manager who runs a linked Kurrajong Downs when nobody is playing it. Deliberately plain: sow what
// pays best, sell grain once the harvest glut has passed, keep the flock up to strength, keep a cash buffer, let the
// owners draw most of the profit, replace worn-out machinery, lodge every claim and take the cautious option on every card.
// It grew out of the scripted player in tests/sim-regression.mjs.
import { CROPS, GRAINS } from '../data.js';
import { EVENTS } from '../events.js';

// Which option the manager takes on each card. Anything not listed gets the last option, which is the quiet one.
const CHOICE = {
  outlook: 0, annual: 1, injury: 0, covenant: 0, locusts: 0, drift: 0, fire: 0, flood: 0,
  lambdeal: 1, mulesing: 1, carbon: 1, kelly: 2, investor: 1, fixrate: 1, contractor: 1, influencer: 1, rival: 2,
  incentive: 2, coldsnap: 1, wageclaim: 1, bankreview: 1, takeover: 1,
  droughtloan: g => (g.S.cash < 150000 ? 0 : 1),
};
const CASH_BUFFER = 250000;

export function pilotBefore(g) {
  const S = g.S; if (S.over) return;
  // Sowing: the best gross margin on offer this month, if it is worth the risk.
  const open = Object.keys(CROPS).filter(c => g.canSow(c));
  if (open.length) for (const p of g.active()) {
    if (p.crop || p.order || p.use === 'pasture') continue;
    let best = null, bv = -Infinity, bn = 0;
    for (const c of open) { const n = Math.min(120, g.optimalN(p, c)), v = g.gm(p, c, n); if (v > bv) { bv = v; best = c; bn = n; } }
    if (best && bv > 60) g.orderSow(p.id, best, bn, 'none');
  }
  // The flock: the game keeps ewe lambs as replacements and sells the rest as hoggets each April. If losses
  // have still left the flock well short after that, buy ewes in while there is cash to do it.
  const f = S.flock;
  if (g.moy() === 4 && f.ewes < f.target * 0.9 && S.cash > 60000) g.buyEwes(Math.min(f.target - f.ewes, Math.floor((S.cash - 30000) / (g.ewePrice() * 1.04))));
  // Grain: hold it through the harvest glut, then sell. Keep some barley back to feed the flock.
  for (const c of GRAINS) {
    const s = S.silo[c], keep = c === 'barley' ? 60 : 0;
    if (s.t > keep && (g.basis(c) === 0 || S.cash < 0)) g.sellGrain(c, s.t - keep);
  }
  // A casual when the month's work is more than the hands on the place.
  const lab = g.labourNow();
  if (lab.need > lab.supply * 1.05) g.setCasual(Math.ceil((lab.need - lab.supply) / 0.9));
  // Each July the owners draw most of last year's profit, as a family would, and take anything far beyond the
  // buffer off the farm. Without this a farm left to itself for decades piles up cash no real farm keeps.
  if (g.moy() === 6 && S.ledger.prev) {
    const draw = Math.max(Math.min(0.8 * S.ledger.prev.is.np, S.cash - CASH_BUFFER), S.cash - 3 * CASH_BUFFER);
    if (draw > 1000) g.post('Drawings by the owners', [['retained', draw], ['cash', -draw]], 'fin:dist');
  }
  // Worn-out machinery is replaced at today's prices once it is fully written off.
  for (const a of S.fixed.filter(x => x.kind === 'mach' && x.acc >= x.cost - 1)) {
    const cost = Math.round(a.cost0 ? a.cost0 * S.macro.costIdx : a.cost * 1.3);
    if (S.cash - cost < CASH_BUFFER - S.odLimit / 2) continue;
    g.post(`Scrapped ${a.name.toLowerCase()}`, [['accMach', a.cost], ['mach', -a.cost]]);
    g.post(`Replaced ${a.name.toLowerCase()}`, [['mach', cost], ['cash', -cost]], 'inv:assets');
    a.cost0 = a.cost0 || a.cost / 1.0; a.cost = cost; a.acc = 0;
  }
}

export function pilotAfter(g, R) {
  const S = g.S, claims = () => { while (S.ins.queue.length) g.settleClaim(S.ins.queue[0].id, true); };
  claims();
  for (const id of R.events) {
    const e = EVENTS.find(x => x.id === id); if (!e) continue;
    let n = 1; try { n = e.choices ? e.choices(g).length : 1; } catch { n = 1; }
    let i = CHOICE[id]; if (typeof i === 'function') i = i(g); if (i == null || i >= n) i = n - 1;
    g.resolveEvent(id, i);
    claims();
  }
}
