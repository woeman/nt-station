// Bullwaddy Station linked to a wider economy (the OzBot hub).
//
// An add-on beside the game. The standalone game never needs this folder to play, so it plays exactly as before.
// A linked station is the same simulation (js/sim.js) with its private national economy switched off: the
// cash rate, inflation, the dollar, wages, confidence, the beef price, live export demand out of Darwin and the
// season all come from an Economy Snapshot the hub hands over each month, and the station hands back a monthly
// business report.
//
//   const station = openStation({ seed, name, economy: readEconomy(hubSnapshot) });   // the first March
//   const report = stepStation(station, readEconomy(hubSnapshot), { autopilot: true }); // every month after
//   const save = station.S;  loadStation(save)                                          // plain JSON either way
//
// No browser features are used here, so it runs under node and inside the hub's own bundle.
import { Game, newState, ACCT, clamp } from '../sim.js';
import { MONTHS_LONG, RAIN_MEAN, STATION_NAME, CLASSES } from '../data.js';
import { pilotBefore, pilotAfter } from './autopilot.js';

export const LINK_VERSION = 1;
export const SITE_ID = 'station';

// World prices the station starts from, read from a fresh state so this file never drifts from sim.js.
const PX_BASE = Object.fromEntries(Object.entries(newState(1).px).map(([k, p]) => [k, p.base]));
// Event cards that are national or world news. In a linked station that news comes from the hub, so these never
// draw. 'takeover' is here too: a linked station does not end by being sold from under the player.
const HUB_OWNED_EVENTS = ['lxban', 'permits', 'asiaboom', 'fuel', 'fxslump', 'recession', 'writeoff', 'takeover'];
const NEVER = 1e9;
// The gap between the cash rate and what a farm pays at the hub in normal times. Anything above it is bank stress.
const NORMAL_FARM_SPREAD = 3.4;
// The hub's pump price in a normal month, cents a litre.
const NORMAL_FUEL = 190;
// A normal year's output for this station in opening-year dollars, from long autopilot runs in a quiet economy.
// The hub reads `activity` as output against this. (cal)
export const NORMAL_OUTPUT = 6700000;

const ENSO = e => (e > 0.5 ? 'elnino' : e < -0.5 ? 'lanina' : 'neutral');
const num = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const round = (x, n = 0) => { const k = 10 ** n; return Math.round(x * k) / k; };

/**
 * Boil a hub Economy Snapshot for this site down to the few numbers the station uses.
 * `snap` is `economy.snapshot('station')`. `world` may carry the hub's full `commodity` table.
 */
export function readEconomy(snap, world = {}) {
  const n = snap.national || {}, r = snap.region || {}, w = r.weather || {};
  const c = { ...(world.commodity || {}), ...(snap.commodity || {}) };
  const lx = snap.trade?.liveExport || world.liveExport || {};
  const [y, mo] = String(snap.date).split('-').map(Number);
  return {
    date: snap.date, y, m: mo - 1,
    cash: num(n.cash, 3.6), cpi: num(n.cpi, 2.5), gap: num(n.outputGap, 0), aud: num(n.aud, 0.66),
    conf: (num(n.consumerConfidence, 100) + num(r.localConfidence, num(n.consumerConfidence, 100))) / 2,
    wage: num(n.wageGrowth, 3.5), award: num(snap.costs?.awardWageStep, null),
    farmRate: num(n.farmRate, num(n.cash, 3.6) + NORMAL_FARM_SPREAD), fuel: num(n.fuelPrice, NORMAL_FUEL),
    px: { beef: num(c.beef, 100) / 100 },
    lxDemand: num(lx.demand, 100), lxOpen: lx.open !== false,
    rain: clamp(num(w.rainfallAnomaly, 0), -1, 1), soil: num(w.soilMoisture, 0.5), fire: num(w.fireDanger, 0), enso: num(r.enso, 0),
    shocks: (snap.shocks || []).filter(s => s.stage === 'active').map(s => ({ id: String(s.id), severity: s.severity || 'major' })),
    programs: (snap.policy?.programs || []).slice(),
  };
}

export class LinkedGame extends Game {
  get linked() { return true; }
  // A linked station has no last month: it runs for as long as the hub does.
  get gameMonths() { return Infinity; }
  year(t = this.S.t) { return this.S.link.y0 + Math.floor((2 + t) / 12); }
  /** The hub month this station is about to play, as "2027-03". */
  get nextDate() { return `${this.year()}-${String(this.moy() + 1).padStart(2, '0')}`; }

  setEconomy(eco) {
    if (eco.date !== this.nextDate) throw new Error(`The station is at ${this.nextDate} but was handed the economy for ${eco.date}.`);
    this.S.link.eco = eco;
  }
  /**
   * Show the economy of the month about to be played. Between months the station's own figures are last month's, so
   * the page asks the hub for this month's and the cash rate, inflation and dollar on screen match the map. The
   * figures the month was last stepped with are kept in link.prev, so the month step still reports what changed.
   * Returns true if anything on screen moved. Only the page calls this: a station the hub runs itself never does.
   */
  previewEconomy(eco) {
    const S = this.S, M = S.macro, L = S.link;
    if (!eco || eco.date !== this.nextDate || S.over) return false;
    const fx = clamp(eco.aud, 0.4, 1.1);
    if (M.cash === eco.cash && M.infl === eco.cpi && M.fx === fx) return false;
    if (!L.prev) L.prev = { cash: M.cash, fx: M.fx };
    M.cash = eco.cash; M.infl = eco.cpi; M.fx = fx;
    return true;
  }

  // ---------- Economy in ----------
  loanRate(l) {
    if (l.fixed && l.fixed.until > this.S.t) return l.fixed.rate;
    const e = this.S.link.eco, stress = e ? clamp(e.farmRate - e.cash - NORMAL_FARM_SPREAD, -0.5, 4) : 0;
    return this.S.macro.cash + l.margin + stress;
  }
  macroStep(m) {
    const S = this.S, M = S.macro, L = S.link, e = L.eco;
    const cash0 = L.prev ? L.prev.cash : M.cash, fx0 = L.prev ? L.prev.fx : M.fx; delete L.prev;
    M.infl = e.cpi; M.gap = e.gap; M.conf = e.conf; M.cash = e.cash; M.fx = clamp(e.aud, 0.4, 1.1);
    // Station costs rise with consumer prices. Diesel has its own line (fuelF), so it is not counted twice here.
    M.costIdx *= 1 + M.infl / 1200;
    // The general price level since the station opened. The hub's commodity indexes have no inflation in them, so
    // cattle prices are lifted by this, or a station that runs for decades would be squeezed out by its own costs.
    L.level *= 1 + M.infl / 1200;
    if (Math.abs(M.cash - cash0) > 0.001 && S.t > 0) {
      const up = M.cash > cash0;
      this.news(`The Reserve Bank ${up ? 'raised' : 'cut'} the cash rate to ${M.cash.toFixed(2)}%. Inflation is running at ${M.infl.toFixed(1)}%.`);
      this.learnAll(['cash-rate', 'inflation']); if (up) this.learn('interest-rate-risk');
    }
    if (Math.abs(M.fx - fx0) > 0.022 && S.t > 0) {
      this.news(`The Australian dollar ${M.fx > fx0 ? 'jumped' : 'slid'} to US${(M.fx * 100).toFixed(1)}¢, ${M.fx > fx0 ? 'trimming' : 'lifting'} what export cattle are worth in Australian dollars.`); this.learn('exchange-rate');
    }
    // Lease values follow cattle prices in real terms, so the price level is taken back out here.
    this.landStep(this.usd('beef') / PX_BASE.beef / L.level);
    M.landIdx *= 1 + M.infl / 1200 - 0.0026;
    this.beefAvgStep();
    if (m === 6 && S.t > 1) {
      // 1 July: the national wage decision, as the hub publishes it.
      const rise = Math.round(clamp(e.award ?? e.wage, 0, 9) * 4) / 4;
      M.wageIdx *= 1 + rise / 100; this.news(`The annual wage review lifted award wages ${rise.toFixed(2)}% from 1 July.`);
      if (rise < M.infl) this.learn('real-nominal');
    }
  }
  pricesStep() {
    const S = this.S, L = S.link, e = L.eco;
    for (const k in S.px) {
      // World price from the hub, with a little local colour that fades back to nothing.
      L.local[k] = Math.exp(0.8 * Math.log(L.local[k] || 1) + 0.012 * this.gauss());
      const p = S.px[k], trend = S.mods['trend_' + k] || 1;
      if (k === 'beef') p.base = PX_BASE.beef * e.px.beef * L.level * trend * L.local[k];
      // Boat cattle trade at a premium or discount to beef that follows demand out of Darwin, less than one for one.
      else if (k === 'lx') p.base = PX_BASE.lx * clamp(Math.pow(Math.max(e.lxDemand, 20) / 100, 0.4), 0.6, 1.3) * trend * L.local[k];
      // Diesel follows the hub's pump price, turned back into the US dollars the game keeps its prices in.
      else if (k === 'diesel') p.base = PX_BASE.diesel * (e.fuel / NORMAL_FUEL) * (S.macro.fx / 0.66) * L.local[k];
      else p.base = PX_BASE[k] * L.level * trend * L.local[k];
      p.shock *= 0.9; if (Math.abs(p.shock) < 0.004) p.shock = 0;
    }
  }

  // ---------- Season in ----------
  monthRain(m) {
    const S = this.S, t = S.t, e = S.link.eco;
    // The hub's rainfall anomaly for the Barkly runs from -1 (very dry) to +1 (very wet).
    return Math.round(RAIN_MEAN[m] * Math.exp(0.85 * e.rain - 0.06) * Math.exp(0.28 * this.gauss() - 0.04) * (S.mods.dryspell > t ? 0.4 : 1) * (S.mods.wetspell > t ? 1.8 : 1));
  }
  setEnso(issued) {
    const S = this.S, e = S.link && S.link.eco; if (!e) return super.setEnso(issued);
    S.climate.enso = ENSO(e.enso);
    this.makeForecast(false, issued);
  }
  /** Carry the hub's season, shocks and the state of the Darwin trade into the station before the month runs. */
  beforeMonth() {
    const S = this.S, L = S.link, e = L.eco, t = S.t;
    S.climate.enso = ENSO(e.enso);
    const live = {};
    for (const s of e.shocks) {
      live[s.id] = 1;
      if (/drought/.test(s.id)) S.mods.dryspell = Math.max(S.mods.dryspell || 0, t + 1);
      else if (/flood|cyclone/.test(s.id)) S.mods.wetspell = Math.max(S.mods.wetspell || 0, t + 1);
    }
    L.shocks = live;
    if (!e.lxOpen) {
      if (!L.lxShut) { this.news('Canberra has suspended live cattle exports. No boats are loading in Darwin until further notice.'); this.learn('sovereign-risk'); }
      S.mods.lxBan = t + 2; L.lxShut = true;
    } else if (L.lxShut) {
      L.lxShut = false; S.mods.lxBan = 0;
      this.news('Live cattle exports have resumed from Darwin. Orders will take months to recover.');
    }
  }

  // ---------- The month ----------
  advance() {
    const S = this.S, L = S.link;
    if (!L.eco || L.eco.date !== this.nextDate) throw new Error(`The station needs the economy for ${this.nextDate} before it can play the month.`);
    this.beforeMonth();
    const R = super.advance();
    R.link = buildReport(this, R);
    L.last = R.link;
    if (S.ledger.years.length > 12) S.ledger.years.splice(0, S.ledger.years.length - 12);
    return R;
  }
}

// ---------- Business report out ----------
const SKIP = /^(Opening balances|Closing entries)/;
/** Money that moved in station month `t`, read from the journal. */
export function monthFlows(g, t) {
  const f = { other: 0, receipts: 0, stockSales: 0, stockBought: 0, suppliers: 0, capex: 0, taxPaid: 0, borrowed: 0, repaid: 0, insurance: 0 };
  for (const e of g.S.ledger.journal) {
    if (e.t !== t || SKIP.test(e.d)) continue;
    const cash = (e.l.find(([a]) => a === 'cash') || [0, 0])[1], other = (e.l.find(([a]) => a !== 'cash') || [''])[0];
    for (const [a, v] of e.l) if (a === 'revAgist' || a === 'revOther' || a === 'revMkt') f.other += -v;
    if (!cash) continue;
    const ty = ACCT[other] ? ACCT[other][0] : '';
    if (other === 'livestock') { if (cash > 0) f.stockSales += cash; else f.stockBought += -cash; }
    else if (other === 'loans') { if (cash > 0) f.borrowed += cash; else f.repaid += -cash; }
    else if (other === 'taxPay') f.taxPaid += -cash;
    else if (['mach', 'bld', 'land'].includes(other)) f.capex += -cash;
    else if (other === 'revIns') f.insurance += cash;
    else if (cash > 0 && (ty === 'R' || other === 'recv') && other !== 'revInt') f.receipts += cash;
    else if (cash < 0 && ty === 'X' && !['xWages', 'xInt', 'xTax'].includes(other)) f.suppliers += -cash;
  }
  return f;
}

const fmt = x => Math.round(x).toLocaleString('en-AU');
function headlineFor(g, R, sold) {
  const S = g.S, name = S.farmName;
  if (S.ended === 'receivership') return `${name} goes into receivership`;
  if (R.jobs.fire.length >= 2) return `Grass fires burn across ${name}`;
  if (R.events.includes('flood')) return `Coolibah Creek comes down at ${name}`;
  if (R.news.some(x => /wet has failed/.test(x))) return `The wet fails on the Barkly: ${name} is drought-declared`;
  if (R.news.some(x => /drought declaration has been lifted/.test(x))) return `The drought breaks at ${name}`;
  if (sold.boat >= 1500) return `${name} trucks ${fmt(sold.boat)} cattle to the Darwin boats`;
  if (sold.head >= 2500) return `Road trains carry ${fmt(sold.head)} cattle off ${name}`;
  return null;
}

/** What the station looks like right now, for the hub's panel. Works before the first month too. */
export function describe(g) {
  const S = g.S, H = S.herd, act = g.active();
  const feed = act.reduce((s, p) => s + p.feed, 0), want = Math.max(1, g.herdAE() * 0.3);
  return {
    date: g.nextDate, farmName: S.farmName, over: !!S.over, ended: S.ended,
    cash: round(S.cash), debt: round(g.totalDebt()), netWorth: round(g.netWorthMarket()), equityRatio: round(g.equityRatio(), 3),
    landValue: round(g.landMarket()), mortgageRate: round(g.loanRate(S.loans.find(l => l.id === 'mortgage') || { margin: 2.4 }), 2),
    stock: { head: g.head(), breeders: H.breeders, young: H.calves, kind: 'cattle', breederName: 'Breeding cows', youngName: 'Calves', value: round(g.herdValue()) },
    herd: Object.fromEntries(Object.keys(CLASSES).map(c => [c, H[c]])),
    km2: round(act.reduce((s, p) => s + g.meta(p.id).km2, 0)), waters: act.reduce((s, p) => s + p.waters, 0),
    capacity: round(g.ratedCapacity()), stocking: round(g.herdAE() / Math.max(1, g.ratedCapacity()), 2),
    feedMonths: round(feed / want, 1), condition: round(act.reduce((s, p) => s + p.cond * g.meta(p.id).km2, 0) / Math.max(1, act.reduce((s, p) => s + g.meta(p.id).km2, 0))),
    branding: H.lastBrand ? round(H.lastBrand.rate, 2) : null,
    staff: 1 + S.staff.hands + S.staff.headStockman + S.staff.boreRunner + S.staff.cook + S.staff.pilot, casual: S.staff.casual,
    drought: S.mods.drought > S.t, enso: S.climate.enso, roadsOpen: g.roadsOpen(), boats: g.exportShut() || 'Loading',
    prices: { boat: round(g.priceKg('export', 'steers2'), 2), south: round(g.priceKg('south', 'steers2'), 2), cow: round(g.priceKg('meatworks', 'culls'), 2), diesel: round(g.dieselAUD(), 2) },
  };
}

function buildReport(g, R) {
  const S = g.S, L = S.link, f = monthFlows(g, R.t);
  const sold = { head: 0, boat: 0, south: 0, meatworks: 0 };
  for (const s of R.sales) { sold.head += s.n; sold[s.ch === 'export' ? 'boat' : s.ch] = (sold[s.ch === 'export' ? 'boat' : s.ch] || 0) + s.n; }
  const output = f.stockSales - f.stockBought + f.other;
  // Output is lumpy (two muster rounds a year), so the hub is told about the last twelve months, in opening-year dollars.
  L.out.push(round(output / L.level)); if (L.out.length > 12) L.out.shift();
  const year = L.out.reduce((a, b) => a + b, 0) * 12 / L.out.length;
  const activity = L.out.length < 12 ? 0 : clamp(year / NORMAL_OUTPUT - 1, -1, 1);
  const staff = 1 + S.staff.hands + S.staff.headStockman + S.staff.boreRunner + S.staff.cook + S.staff.pilot;
  const report = {
    v: LINK_VERSION, subgame: SITE_ID, date: `${g.year(R.t)}-${String(R.m + 1).padStart(2, '0')}`, month: MONTHS_LONG[R.m],
    activity: round(activity, 3),
    output: { value: round(output), receipts: round(f.receipts + f.stockSales), yearValue: round(year * L.level), volume: { headSold: sold.head, toDarwin: sold.boat, toQueensland: sold.south, toMeatworks: sold.meatworks } },
    jobs: { staff, casual: S.staff.casual },
    spending: { local: round(f.suppliers + f.stockBought), wages: round(R.wages), capex: round(f.capex) },
    finance: { cash: round(S.cash), debt: round(g.totalDebt()), borrowed: round(f.borrowed), interestPaid: round(R.interest || 0), netWorth: round(g.netWorthMarket()), equityRatio: round(g.equityRatio(), 3), defaulted: S.ended === 'receivership' },
    taxes: { company: round(f.taxPaid) },
    weather: { rain: R.weather.rain, normal: R.weather.mean, drought: S.mods.drought > S.t },
    profit: round(R.profitM || 0),
    story: { events: R.events.slice(), news: R.news.slice(0, 6), mustered: R.jobs.muster.slice(), fires: R.jobs.fire.slice() },
    requests: S.loans.some(l => l.id === 'drought' && !L.claimed.drought) ? [{ type: 'claim_program', program: 'drought_support', amount: 2000000 }] : [],
    status: describe(g),
  };
  if (report.requests.length) L.claimed.drought = true;
  const h = headlineFor(g, R, sold); if (h) report.headline = h;
  return report;
}

// ---------- Opening, loading, stepping ----------
/** True when a new station can open its books this month. The station year starts in March, as the wet ends. */
export const canOpen = eco => eco.m === 2;

export function openStation({ seed = 20270301, name = STATION_NAME, economy }) {
  if (!canOpen(economy)) throw new Error('A linked station opens its books in March.');
  const S = newState(seed, name);
  S.link = { v: LINK_VERSION, y0: economy.y, eco: economy, level: 1, local: {}, shocks: {}, out: [], claimed: {}, last: null, pilot: {}, lxShut: false };
  const g = new LinkedGame(S), M = S.macro;
  M.cash = economy.cash; M.infl = economy.cpi; M.gap = economy.gap; M.conf = economy.conf; M.fx = clamp(economy.aud, 0.4, 1.1);
  for (const k in S.px) S.link.local[k] = 1;
  S.px.beef.base = PX_BASE.beef * economy.px.beef;
  g.openingCountry(); g.openingBooks(); g.setEnso(); S.newConcepts = [];
  for (const id of HUB_OWNED_EVENTS) S.ev.cooldown[id] = NEVER;
  S.tut = { on: false, i: 0, tips: {}, tour: false };
  return g;
}

export function loadStation(S) {
  if (!S || !S.link || S.game !== 'station') throw new Error('This is not a linked Bullwaddy Station save.');
  if (S.link.v > LINK_VERSION) throw new Error('This station was saved by a newer version of the game.');
  return new LinkedGame(typeof structuredClone === 'function' ? structuredClone(S) : JSON.parse(JSON.stringify(S)));
}

/** Play one month. With autopilot on, a manager makes the decisions. Returns the business report. */
export function stepStation(g, economy, { autopilot = true } = {}) {
  g.setEconomy(economy);
  if (g.S.over) return g.S.link.last;
  if (autopilot) pilotBefore(g);
  const R = g.advance();
  if (autopilot) pilotAfter(g, R);
  return R.link;
}

export { pilotBefore, pilotAfter };
