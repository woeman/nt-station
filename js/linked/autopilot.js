// The manager who runs a linked Bullwaddy Station when nobody is playing it. Deliberately plain: muster every
// paddock in both rounds, send feeder cattle to whichever of Darwin or Queensland is open, keep the herd inside what
// the country carries, grade the firebreaks, hire a contract camp when the work needs it, let the owners draw most of
// the profit, renew worn-out plant, lodge every claim and take the cautious option on every card.
import { EVENTS } from '../events.js';

// Which option the manager takes on each card. Anything not listed gets the last option, which is the quiet one.
const CHOICE = {
  outlook: 0, annual: 1, injury: 0, covenant: 0, lxban: 0, dogs: 0, agistin: 0, outstation: 2, investor: 1, fixrate: 1, trader: 1,
  failedwet: 0, wageclaim: 0, fmdscare: 0, carbon: 0, pipeline: 1, buffel: 1, fire: 0, flood: 0, bankreview: 1, takeover: 1,
  droughtloan: g => (g.S.cash < 500000 ? 0 : 1),
};
const CASH_BUFFER = 3000000;
const STOCK_TO = 0.78;      // the share of rated carrying capacity the manager aims to run

export function pilotBefore(g) {
  const S = g.S, H = S.herd, m = g.moy(), t = S.t; if (S.over) return;
  const drought = S.mods.drought > t, banned = S.mods.lxBan > t;

  // Where the sale cattle go. Boat cattle go to Queensland while Darwin is shut. In a drought the weaners go too.
  const feeder = banned ? 'south' : 'export';
  const want = { steers2: feeder, heifers2: feeder, steers3: 'meatworks', culls: 'meatworks', steers1: drought ? 'south' : 'hold', heifers1: drought ? 'south' : 'hold' };
  for (const c in want) if (S.sell[c] !== want[c]) g.setSell(c, want[c]);

  // The herd. Each March the breeder target is nudged toward what the country can carry.
  if (m === 2) {
    const ratio = g.herdAE() / Math.max(1, g.ratedCapacity(false));
    g.setHerd({ target: H.target * Math.max(0.9, Math.min(1.1, STOCK_TO / Math.max(0.3, ratio))) });
  }
  g.setHerd({ cull: drought ? 0.2 : 0.13, supp: 1, dogs: true });

  // Mustering: every paddock, both rounds, as soon as the country will take a camp.
  if ([4, 5, 6, 8, 9].includes(m)) for (const p of g.active()) if (!S.plan.muster[p.id]) g.planMuster(p.id);
  // Firebreaks each May, before the grass cures.
  if (m === 4) g.gradeBreaks();

  // A contract camp when the month's work is more than the hands on the place.
  const lab = g.labourNow();
  g.setCasual(lab.need > lab.supply ? Math.ceil((lab.need - lab.supply) / 0.95) : 0);

  // Cash. Sales stop from November to March while the wages and the bore run do not, so the overdraft is deepest
  // late in the wet. When most of it is used the manager asks the bank for a term loan, as a player is told to,
  // rather than waiting for the bank to step in. (The bank grants only two emergency loans at a time.)
  if (S.cash < -S.odLimit * 0.6) {
    const need = Math.ceil((-S.cash + 250000) / 250000) * 250000;
    if (g.bankCheck(need).ok) g.borrow(need, 5, 'Working capital loan');
  }

  if (m === 6 && S.ledger.prev) {
    // Each July the owners draw most of last year's profit, and take anything far beyond the buffer off the place.
    // Without this a station left to itself for decades piles up cash no real station keeps.
    const draw = Math.max(Math.min(0.8 * S.ledger.prev.is.np, S.cash - CASH_BUFFER), S.cash - 3 * CASH_BUFFER);
    if (draw > 1000) g.post('Drawings by the owners', [['retained', draw], ['cash', -draw]], 'fin:dist');
    // Plant is renewed a quarter at a time, at today's prices, once it is mostly written off.
    for (const a of S.fixed.filter(x => x.kind === 'mach' && x.acc > x.cost * 0.6)) {
      const q = a.cost * 0.25, idx = a.idx || 1, cost = Math.round(q * S.macro.costIdx / idx);
      if (S.cash - cost < -S.odLimit / 2) continue;
      g.post(`Scrapped old ${a.name.toLowerCase()}`, [['accMach', q], ['mach', -q]]);
      g.post(`Renewed ${a.name.toLowerCase()}`, [['mach', cost], ['cash', -cost]], 'inv:assets');
      const kept = a.cost - q; a.idx = (kept + cost) / (kept / idx + cost / S.macro.costIdx); a.cost = kept + cost; a.acc -= q;
    }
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
