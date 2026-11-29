// Kurrajong Downs linked to a wider economy (the OzBot hub).
//
// An add-on beside the game. The standalone game never loads this folder, so it plays exactly as before.
// A linked farm is the same simulation (js/sim.js) with its private national economy switched off: the
// cash rate, inflation, the dollar, wages, confidence, world prices and the season all come from an
// Economy Snapshot the hub hands over each month, and the farm hands back a monthly business report.
//
//   const farm = openFarm({ seed, name, economy: readEconomy(hubSnapshot) });   // the first March
//   const report = stepFarm(farm, readEconomy(hubSnapshot), { autopilot: true }); // every month after
//   const save = farm.S;  loadFarm(save)                                          // plain JSON either way
//
// No browser features are used here, so it runs under node and inside the hub's own bundle.
import { Game, newState, ACCT, clamp } from '../sim.js';
import { MONTHS_LONG, CROPS, GRAINS, RAIN_MEAN } from '../data.js';
import { pilotBefore, pilotAfter } from './autopilot.js';

export const LINK_VERSION = 1;
export const SITE_ID = 'kurrajong';

// World prices the farm starts from (US dollars), read from a fresh state so this file never drifts from sim.js.
const PX_BASE = Object.fromEntries(Object.entries(newState(1).px).map(([k, p]) => [k, p.base]));
// Event cards that are national or world news. In a linked farm that news comes from the hub, so these never draw.
// 'takeover' is here too: a linked farm does not end by being sold from under the player.
const HUB_OWNED_EVENTS = ['fert-spike', 'corridor', 'bumper', 'tariff', 'strike', 'recession', 'oil', 'fxslump', 'writeoff', 'takeover'];
const NEVER = 1e9;
// The gap between the cash rate and what a farm pays at the hub in normal times. Anything above it is bank stress.
const NORMAL_FARM_SPREAD = 3.4;
// A normal year's output for this farm in opening-year dollars, from long autopilot runs in a quiet economy.
// The hub reads `activity` as output against this. (cal)
export const NORMAL_OUTPUT = 1600000;

const ENSO = e => (e > 0.5 ? 'elnino' : e < -0.5 ? 'lanina' : 'neutral');
const num = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const round = (x, n = 0) => { const k = 10 ** n; return Math.round(x * k) / k; };

/**
 * Boil a hub Economy Snapshot for this site down to the few numbers the farm uses.
 * `snap` is `economy.snapshot('kurrajong')`. `world` may carry the hub's full `commodity` table, since the
 * site snapshot lists only the farm's main commodities.
 */
export function readEconomy(snap, world = {}) {
  const n = snap.national || {}, r = snap.region || {}, w = r.weather || {};
  const c = { ...(world.commodity || {}), ...(snap.commodity || {}) };
  const ix = (...keys) => { const v = keys.map(k => c[k]).filter(x => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length / 100 : 1; };
  const [y, mo] = String(snap.date).split('-').map(Number);
  return {
    date: snap.date, y, m: mo - 1,
    cash: num(n.cash, 3.6), cpi: num(n.cpi, 2.5), gap: num(n.outputGap, 0), aud: num(n.aud, 0.66),
    conf: (num(n.consumerConfidence, 100) + num(r.localConfidence, num(n.consumerConfidence, 100))) / 2,
    wage: num(n.wageGrowth, 3.5), award: num(snap.costs?.awardWageStep, null),
    farmRate: num(n.farmRate, num(n.cash, 3.6) + NORMAL_FARM_SPREAD), fuel: num(n.fuelPrice, 185),
    px: {
      wheat: ix('wheat'), barley: ix('barley'), canola: ix('wheat', 'barley'), sorghum: ix('barley', 'barley', 'wheat'),
      wool: ix('wool'), lamb: ix('lamb'), beef: ix('beef'), cotton: ix('cotton'), urea: ix('lng', 'oil'),
    },
    rain: clamp(num(w.rainfallAnomaly, 0), -1, 1), soil: num(w.soilMoisture, 0.5), fire: num(w.fireDanger, 0), enso: num(r.enso, 0),
    shocks: (snap.shocks || []).filter(s => s.stage === 'active').map(s => ({ id: String(s.id), severity: s.severity || 'major' })),
    programs: (snap.policy?.programs || []).slice(),
  };
}

export class LinkedGame extends Game {
  get linked() { return true; }
  // A linked farm has no last month: it runs for as long as the hub does.
  get gameMonths() { return Infinity; }
  year(t = this.S.t) { return this.S.link.y0 + Math.floor((2 + t) / 12); }
  /** The hub month this farm is about to play, as "2027-03". */
  get nextDate() { return `${this.year()}-${String(this.moy() + 1).padStart(2, '0')}`; }

  setEconomy(eco) {
    if (eco.date !== this.nextDate) throw new Error(`The farm is at ${this.nextDate} but was handed the economy for ${eco.date}.`);
    this.S.link.eco = eco;
  }

  // ---------- Economy in ----------
  loanRate(l) {
    if (l.fixed && l.fixed.until > this.S.t) return l.fixed.rate;
    const e = this.S.link.eco, stress = e ? clamp(e.farmRate - e.cash - NORMAL_FARM_SPREAD, -0.5, 4) : 0;
    return this.S.macro.cash + l.margin + stress;
  }
  macroStep(m) {
    const S = this.S, M = S.macro, L = S.link, e = L.eco;
    const cash0 = M.cash, fx0 = M.fx;
    M.infl = e.cpi; M.gap = e.gap; M.conf = e.conf; M.cash = e.cash; M.fx = clamp(e.aud, 0.4, 1.1);
    // Farm costs rise with consumer prices, and lean on diesel harder than a household does.
    const fuelMove = L.fuel ? e.fuel / L.fuel - 1 : 0; L.fuel = e.fuel;
    M.costIdx *= 1 + M.infl / 1200 + 0.12 * clamp(fuelMove, -0.2, 0.2) + (S.mods.fuelShock > S.t ? 0.006 : 0);
    // The general price level since the farm opened. The hub's commodity indexes have no inflation in them, so
    // world prices are lifted by this, or a farm that runs for decades would be squeezed out by its own costs.
    L.level *= 1 + M.infl / 1200;
    if (Math.abs(M.cash - cash0) > 0.001 && S.t > 0) {
      const up = M.cash > cash0;
      this.news(`The Reserve Bank ${up ? 'raised' : 'cut'} the cash rate to ${M.cash.toFixed(2)}%. Inflation is running at ${M.infl.toFixed(1)}%.`);
      this.learnAll(['cash-rate', 'inflation']); if (up) this.learn('interest-rate-risk');
    }
    if (Math.abs(M.fx - fx0) > 0.022 && S.t > 0) {
      this.news(`The Australian dollar ${M.fx > fx0 ? 'jumped' : 'slid'} to US${M.fx.toFixed(3)}, ${M.fx > fx0 ? 'trimming' : 'lifting'} local grain and wool prices.`); this.learn('exchange-rate');
    }
    const grainIdx = (this.usd('wheat') / PX_BASE.wheat + this.usd('canola') / PX_BASE.canola + this.usd('wool') / PX_BASE.wool) / 3;
    M.landIdx *= 1 + 0.0026 + 0.02 * (grainIdx - 1) / 12 - 0.0012 * (M.cash - 3.6) + 0.004 * this.gauss() - (S.mods.drought > S.t ? 0.002 : 0);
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
      L.local[k] = Math.exp(0.8 * Math.log(L.local[k] || 1) + 0.015 * this.gauss());
      const p = S.px[k];
      p.base = PX_BASE[k] * (e.px[k] ?? 1) * L.level * (S.mods['trend_' + k] || 1) * L.local[k];
      p.shock *= 0.9; if (Math.abs(p.shock) < 0.004) p.shock = 0;
    }
    if (S.mods.drought > S.t) S.px.lamb.shock = Math.min(S.px.lamb.shock, -0.06);
  }

  // ---------- Season in ----------
  monthRain(m) {
    const S = this.S, t = S.t, e = S.link.eco;
    // The hub's rainfall anomaly for the district runs from -1 (very dry) to +1 (very wet).
    return Math.round(RAIN_MEAN[m] * Math.exp(0.8 * e.rain - 0.09) * Math.exp(0.22 * this.gauss() - 0.024) * (S.mods.dryspell > t ? 0.45 : 1) * (S.mods.wetspell > t ? 1.7 : 1));
  }
  setEnso() {
    const S = this.S, e = S.link && S.link.eco; if (!e) return super.setEnso();
    S.climate.enso = ENSO(e.enso);
    const truth = S.climate.enso, noise = () => this.rand() * 0.2;
    const el = truth === 'elnino' ? 0.45 + noise() : 0.12 + noise() * 0.8, la = truth === 'lanina' ? 0.45 + noise() : 0.12 + noise() * 0.8;
    S.climate.forecast = { el: Math.min(el, 0.9), la: Math.min(la, 0.9), issued: S.t, sharp: false };
    S.insRate = 0.027;
    this.learnAll(['expected-value']);
  }
  /** Carry the hub's season and shocks into the farm before the month runs. */
  beforeMonth() {
    const S = this.S, L = S.link, e = L.eco, t = S.t;
    S.climate.enso = ENSO(e.enso);
    const live = {};
    for (const s of e.shocks) {
      live[s.id] = 1; const fresh = !L.shocks[s.id];
      if (/drought/.test(s.id)) S.mods.dryspell = Math.max(S.mods.dryspell || 0, t + 1);
      else if (/flood|cyclone/.test(s.id)) S.mods.wetspell = Math.max(S.mods.wetspell || 0, t + 1);
      else if (/bushfire|fire/.test(s.id)) { if (fresh && !S.ev.pending.includes('fire')) S.ev.pending.push('fire'); }
      else if (/port|strike/.test(s.id)) S.mods.portStrike = Math.max(S.mods.portStrike || 0, t + 1);
      else if (/barley|trade_ban|china_trade/.test(s.id)) S.mods.barleyTariff = Math.max(S.mods.barleyTariff || 0, t + 1);
    }
    L.shocks = live;
  }

  // ---------- The month ----------
  advance() {
    const S = this.S, L = S.link;
    if (!L.eco || L.eco.date !== this.nextDate) throw new Error(`The farm needs the economy for ${this.nextDate} before it can play the month.`);
    this.beforeMonth();
    const R = super.advance();
    R.link = buildReport(this, R);
    L.last = R.link;
    if (S.ledger.years.length > 12) S.ledger.years.splice(0, S.ledger.years.length - 12);
    return R;
  }
}
// ---------- Business report out ----------
const SKIP = /^(Opening balances|Closing entries|Reversal of growing|Growing crops carried)/;
/** Money that moved in farm month `t`, read from the journal. */
export function monthFlows(g, t) {
  const f = { production: 0, receipts: 0, stockSales: 0, stockBought: 0, suppliers: 0, capex: 0, taxPaid: 0, borrowed: 0, repaid: 0, insurance: 0, harvest: {}, wool: 0 };
  for (const e of g.S.ledger.journal) {
    if (e.t !== t || SKIP.test(e.d)) continue;
    const cash = (e.l.find(([a]) => a === 'cash') || [0, 0])[1], other = (e.l.find(([a]) => a !== 'cash') || [''])[0];
    for (const [a, v] of e.l) {
      if (a === 'revCrop' || a === 'revWool' || a === 'revShop' || a === 'revOther') f.production += -v;
      if (a === 'revWool') f.wool += -v;
    }
    const hv = /^Harvested (\d+) t (\w+)/.exec(e.d); if (hv) f.harvest[hv[2]] = (f.harvest[hv[2]] || 0) + +hv[1];
    if (!cash) continue;
    const ty = ACCT[other] ? ACCT[other][0] : '';
    if (other === 'livestock') { if (cash > 0) f.stockSales += cash; else f.stockBought += -cash; }
    else if (other === 'loans') { if (cash > 0) f.borrowed += cash; else f.repaid += -cash; }
    else if (other === 'taxPay') f.taxPaid += -cash;
    else if (['mach', 'bld', 'land'].includes(other)) f.capex += -cash;
    else if (other === 'revIns') f.insurance += cash;
    else if (cash > 0 && (ty === 'R' || other === 'grain' || other === 'recv') && other !== 'revInt') f.receipts += cash;
    else if (cash < 0 && ty === 'X' && !['xWages', 'xInt', 'xTax'].includes(other)) f.suppliers += -cash;
  }
  return f;
}

function headlineFor(g, R, f) {
  const S = g.S, name = S.farmName, n = x => Math.round(x).toLocaleString('en-AU');
  if (S.ended === 'receivership') return `${name} goes into receivership`;
  if (R.events.includes('fire')) return `Fire on the ridge at ${name}`;
  if (R.events.includes('flood')) return `The creek breaks its banks at ${name}`;
  if (R.news.some(x => /drought-declared/.test(x))) return `Drought declared around ${name}`;
  if (R.news.some(x => /drought declaration has been lifted/.test(x))) return `The drought breaks at ${name}`;
  const crops = Object.entries(f.harvest).sort((a, b) => b[1] - a[1]);
  if (crops.length && crops[0][1] >= 150) return `${name} brings in ${n(crops.reduce((s, c) => s + c[1], 0))} t of ${crops.map(c => c[0]).join(' and ')}`;
  if (f.wool > 20000) return `${name} sells its wool clip for $${n(f.wool)}`;
  return null;
}

/** What the farm looks like right now, for the hub's panel. Works before the first month too. */
export function describe(g) {
  const S = g.S, inGround = {};
  for (const p of S.paddocks) if (p.crop) inGround[p.crop.type] = (inGround[p.crop.type] || 0) + g.meta(p.id).ha;
  return {
    date: g.nextDate, farmName: S.farmName, over: !!S.over, ended: S.ended,
    cash: round(S.cash), debt: round(g.totalDebt()), netWorth: round(g.netWorthMarket()), equityRatio: round(g.equityRatio(), 3),
    landValue: round(g.landMarket()), mortgageRate: round(g.loanRate(S.loans.find(l => l.id === 'mortgage') || { margin: 2.55 }), 2),
    stock: { breeders: S.flock.ewes, young: S.flock.lambs, kind: 'sheep', breederName: 'Breeding ewes', youngName: 'Lambs', value: round(g.flockValue()) },
    grainStored: round(GRAINS.reduce((s, c) => s + S.silo[c].t, 0)),
    inGround: Object.entries(inGround).map(([c, ha]) => ({ crop: CROPS[c].name, ha })),
    pastureHa: g.active().filter(p => p.use === 'pasture').reduce((s, p) => s + g.meta(p.id).ha, 0), farmedHa: g.farmedHa(),
    staff: 1 + S.staff.farmhand + S.staff.agronomist + S.staff.manager,
    drought: S.mods.drought > S.t, enso: S.climate.enso, dam: round(S.climate.dam, 2),
    prices: { wheat: round(g.price('wheat')), barley: round(g.price('barley')), wool: round(g.woolPrice(), 2), lamb: round(g.lambPrice()) },
  };
}

function buildReport(g, R) {
  const S = g.S, L = S.link, f = monthFlows(g, R.t);
  const output = f.production + f.stockSales - f.stockBought;
  // Output is lumpy (one harvest, one wool clip), so the hub is told about the last twelve months, in opening-year dollars.
  L.out.push(round(output / L.level)); if (L.out.length > 12) L.out.shift();
  const year = L.out.reduce((a, b) => a + b, 0) * 12 / L.out.length;
  const activity = L.out.length < 12 ? 0 : clamp(year / NORMAL_OUTPUT - 1, -1, 1);
  const casual = Math.round((R.wages - 5500 - S.staff.farmhand * 5600 * S.macro.wageIdx - S.staff.agronomist * 1900 - S.staff.manager * 5100 * S.macro.wageIdx) / (7200 * S.macro.wageIdx));
  const report = {
    v: LINK_VERSION, subgame: SITE_ID, date: `${g.year(R.t)}-${String(R.m + 1).padStart(2, '0')}`, month: MONTHS_LONG[R.m],
    activity: round(activity, 3),
    output: { value: round(output), receipts: round(f.receipts + f.stockSales), yearValue: round(year * L.level), volume: { grainT: f.harvest, woolValue: round(f.wool) } },
    jobs: { staff: 1 + S.staff.farmhand + S.staff.agronomist + S.staff.manager, casual: Math.max(0, casual) },
    spending: { local: round(f.suppliers + f.stockBought), wages: round(R.wages), capex: round(f.capex) },
    finance: { cash: round(S.cash), debt: round(g.totalDebt()), borrowed: round(f.borrowed), interestPaid: round(R.interest || 0), netWorth: round(g.netWorthMarket()), equityRatio: round(g.equityRatio(), 3), defaulted: S.ended === 'receivership' },
    taxes: { company: round(f.taxPaid) },
    weather: { rain: R.weather.rain, normal: R.weather.mean, drought: S.mods.drought > S.t },
    profit: round(R.profitM || 0),
    story: { events: R.events.slice(), news: R.news.slice(0, 6) },
    requests: S.loans.some(l => l.id === 'drought' && !L.claimed.drought) ? [{ type: 'claim_program', program: 'drought_support', amount: 400000 }] : [],
    status: describe(g),
  };
  if (report.requests.length) L.claimed.drought = true;
  const h = headlineFor(g, R, f); if (h) report.headline = h;
  return report;
}

// ---------- Opening, loading, stepping ----------
/** True when a new farm can open its books this month. The farm's story starts in March. */
export const canOpen = eco => eco.m === 2;

export function openFarm({ seed = 20270301, name = 'Kurrajong Downs', economy }) {
  if (!canOpen(economy)) throw new Error('A linked farm opens its books in March.');
  const S = newState(seed, name);
  S.link = { v: LINK_VERSION, y0: economy.y, eco: economy, fuel: economy.fuel, level: 1, local: {}, shocks: {}, out: [], claimed: {}, last: null, pilot: {} };
  const g = new LinkedGame(S), M = S.macro;
  M.cash = economy.cash; M.infl = economy.cpi; M.gap = economy.gap; M.conf = economy.conf; M.fx = clamp(economy.aud, 0.4, 1.1);
  for (const k in S.px) { S.link.local[k] = 1; S.px[k].base = PX_BASE[k] * (economy.px[k] ?? 1); }
  g.openingBooks(); g.setEnso(); S.newConcepts = [];
  for (const id of HUB_OWNED_EVENTS) S.ev.cooldown[id] = NEVER;
  S.tut = { on: false, i: 0, tips: {}, tour: false };
  return g;
}

export function loadFarm(S) {
  if (!S || !S.link) throw new Error('This is not a linked Kurrajong Downs save.');
  if (S.link.v > LINK_VERSION) throw new Error('This farm was saved by a newer version of the game.');
  return new LinkedGame(typeof structuredClone === 'function' ? structuredClone(S) : JSON.parse(JSON.stringify(S)));
}

/** Play one month. With autopilot on, a manager makes the decisions. Returns the business report. */
export function stepFarm(g, economy, { autopilot = true } = {}) {
  g.setEconomy(economy);
  if (g.S.over) return g.S.link.last;
  if (autopilot) pilotBefore(g);
  const R = g.advance();
  if (autopilot) pilotAfter(g, R);
  return R.link;
}

export { pilotBefore, pilotAfter };
