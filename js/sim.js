// Simulation engine for the station: the wet and the dry, grass, water, the herd, mustering, markets,
// macro, finance, staff and a double-entry ledger. State lives in plain JSON (this.S) so the game can be saved.
// The ledger, bank, tax and year-end rules are the same ones Kurrajong Downs uses.
import { PADDOCKS, LAND, WATER_KM2, CLASSES, SALE_CLASSES, SALE_NAMES, CHANNELS, EXPORT_SEASON, STAFF, OWNER_PACKAGE, CASUAL_WAGE, SUPP, INVEST,
  BORE_COST, DRY_HOLE_COST, DRY_HOLE_ODDS, CONCEPTS, RAIN_MEAN, RAIN_YEAR, WET_MONTHS, ROADS_CUT, MUSTER_MONTHS, ROUND_OF, MONTHS, MONTHS_LONG, STATION_NAME } from './data.js';
import { EVENTS, SCHED } from './events.js';
import { InsuranceMethods, defaultIns, migrate } from './insure.js';

export const ACCT = {
  cash: ['A', 'Cash at bank'], fmd: ['A', 'Farm Management Deposits'], livestock: ['A', 'Livestock (biological assets)'], prepaid: ['A', 'Prepaid insurance'],
  mach: ['A', 'Plant and machinery, at cost'], accMach: ['A', 'Less accumulated depreciation'], bld: ['A', 'Buildings, waters and improvements, at cost'],
  accBld: ['A', 'Less accumulated depreciation'], land: ['A', 'Pastoral lease, at cost'], recv: ['A', 'Trade receivables'],
  loans: ['L', 'Bank loans'], taxPay: ['L', 'Income tax payable'],
  capital: ['E', 'Share capital'], retained: ['E', 'Retained earnings'], invEq: ['E', 'Investor capital'],
  revStock: ['R', 'Livestock: natural increase, weight gain and value change'], revMkt: ['R', 'Forward contract gain (loss)'], revAgist: ['R', 'Agistment income'],
  revIns: ['R', 'Insurance recoveries'], revInt: ['R', 'Interest received'], revOther: ['R', 'Other income'],
  xMuster: ['X', 'Mustering'], xFreight: ['X', 'Cattle freight'], xSupp: ['X', 'Supplement and lick'], xStock: ['X', 'Animal health and husbandry'],
  xBore: ['X', 'Bore running and water'], xFire: ['X', 'Fire management'], xWages: ['X', 'Wages and salaries'], xIns: ['X', 'Insurance premiums'],
  xDep: ['X', 'Depreciation'], xInt: ['X', 'Interest expense'], xOver: ['X', 'Lease rent, rates, fuel and admin'], xRepairs: ['X', 'Repairs and maintenance'],
  xLease: ['X', 'Outstation lease rent'], xOther: ['X', 'Other costs and losses'], xLoss: ['X', 'Losses from fire, storm and accidents'],
  xYard: ['X', 'Homestead and yard upgrades'], xTax: ['X', 'Income tax expense'],
};
export const CF_LABELS = {
  'op:receipts': 'Receipts from customers', 'op:ins': 'Insurance recoveries received', 'op:payments': 'Payments to suppliers and staff',
  'op:interest': 'Interest paid', 'op:intrec': 'Interest received', 'op:tax': 'Income tax paid', 'op:stock': 'Cattle sales and purchases',
  'inv:assets': 'Purchase of property, plant and equipment', 'inv:fmd': 'Farm Management Deposits (net)',
  'fin:draw': 'Loan drawdowns', 'fin:repay': 'Loan principal repaid', 'fin:equity': 'Investor capital received', 'fin:dist': 'Distributions to owners and investor',
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const fmt = n => Math.round(n).toLocaleString('en-AU');
export const annuity = (pv, ratePct, n) => { const r = ratePct / 1200; if (n <= 0) return pv; if (r === 0) return pv / n; return pv * r / (1 - Math.pow(1 + r, -n)); };
export function npv(ratePct, cost, benefit, life) { const r = ratePct / 100; let v = -cost; for (let y = 1; y <= life; y++) v += benefit / Math.pow(1 + r, y); return v; }
export function irr(cost, benefit, life) { let lo = -0.99, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; let v = -cost; for (let y = 1; y <= life; y++) v += benefit / Math.pow(1 + m, y); if (v > 0) lo = m; else hi = m; } return (lo + hi) / 2 * 100; }

const GAME_MONTHS = 72;
// World prices in US dollars. beef: a kilo of store steer, liveweight. lx: how keen the live export trade is (1 = normal).
// diesel: a litre. lick: supplement, as an index.
const PX_BASE = { beef: 2.02, lx: 1, diesel: 1.22, lick: 1 };
const PX_SIG = { beef: 0.04, lx: 0.028, diesel: 0.05, lick: 0.04 };
// Liveweight gain in kilograms a month for a growing steer on good feed, January to December.
const GAIN = [26, 26, 24, 16, 10, 4, -1, -4, -5, -4, 6, 20];
const EAT = 0.3;            // tonnes of feed one adult equivalent uses in a month, trampling included
const SAFE_USE = 0.5;       // the share of a year's usable feed cattle can eat without running the country down
const RAIN_START = 20;      // millimetres in a month before grass responds (10 on buffel country)
const RAIN_EFF = RAIN_MEAN.reduce((s, r) => s + Math.max(0, r - RAIN_START), 0);
const MUSTER_RATE = 22;     // dollars a square kilometre for helicopters and contract musterers, on open country
const HEIFER = { heifers1: 1, heifers2: 1 };
const EMERGENCY_MAX = 2;    // emergency loans the bank will carry at once; after that a blown overdraft means receivers

export function newState(seed, name) {
  const S = {
    v: 1, game: 'station', seed, rng: seed | 0, t: 0, farmName: name || STATION_NAME, over: false, ended: null,
    cash: 0, odLimit: 2500000, loans: [], fmd: 0, fmdLog: [],
    tax: { payable: 0, lossCF: 0, dueT: null, lastTaxable: 0 },
    macro: { cash: 3.6, infl: 3.1, gap: 0.2, conf: 101, fx: 0.66, landIdx: 2300, costIdx: 1, wageIdx: 1, lastMove: 0 },
    px: {}, climate: { enso: 'neutral', forecast: null, rain: [3, 6, 14, 40, 66, 118, 96], station: [2, 8, 12, 44, 60, 124, 90], dam: 0.8 },
    paddocks: PADDOCKS.map(p => ({ id: p.id, owned: !p.neighbour, leased: false, waters: p.waters, down: 0, feed: 0, grown: 0, eaten: 0, carry: 0, cond: 72, ae: 0, breaks: -99, burnT: -99, fireT: -99, bare: 0, done: { 1: -99, 2: -99 }, useLast: null })),
    herd: { breeders: 10500, bulls: 370, calves: 6400, steers1: 0, steers2: 3050, steers3: 280, heifers1: 0, heifers2: 3050,
      w: { cows: 430, steers1: 185, steers2: 250, steers3: 425, heifers1: 175, heifers2: 232 },
      cond: 0.86, joinRate: 0.66, inCalf: 6930, target: 10500, cull: 0.13, supp: 1, dogs: true, weaned: 0, yearBreeders: 10500, lastBrand: null },
    plan: { muster: {} }, round: { n: 0, base: {}, sold: {}, handled: 0 },
    sell: { steers2: 'export', steers3: 'meatworks', heifers2: 'export', steers1: 'hold', heifers1: 'hold', culls: 'meatworks' },
    forwards: [], fwdId: 1, agist: null,
    staff: { hands: 6, headStockman: 1, boreRunner: 1, cook: 1, pilot: 0, casual: 0, morale: 70, training: false, injuredUntil: -1, lastReview: 0 },
    own: { solar: false, telemetry: false, yards: false, roadtrain: false, heli: false, fencing: false, genetics: false, quarters: false },
    fixed: [], rep: 55, ins: defaultIns(), ach: {}, newAch: [], visited: {}, tut: { on: true, i: 0, tips: {}, tour: false },
    stats: { musters: 0, fySold: {}, sold: 0, hedgeWins: 0, bestBrand: 0, droughtSurvived: false, droughtForced: false, inDrought: false, perished: 0 },
    cos: { active: { roof: 'galv', walls: 'white', ute: 'white', sign: 'classic' }, owned: {} },
    ledger: { bal: {}, cf: {}, journal: [], prev: null, years: [], openStock: 0 },
    ev: { pending: [], seen: {}, flags: {}, cooldown: {} },
    concepts: {}, newConcepts: [], hist: [], news: [], mods: {}, investor: null, carbon: null, outLease: null, notes: [], nw0: 0,
  };
  for (const k in PX_BASE) S.px[k] = { base: PX_BASE[k], shock: 0 };
  return S;
}

export class Game {
  constructor(S) { this.S = migrate(S); this.report = null; }
  static create(seed, name) {
    const g = new Game(newState(seed, name));
    g.openingCountry();
    g.openingBooks();
    g.setEnso();
    g.S.newConcepts = [];
    return g;
  }

  // ---------- RNG ----------
  rand() { let a = this.S.rng = (this.S.rng + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  gauss() { const u = Math.max(1e-9, this.rand()), v = this.rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  chance(p) { return this.rand() < p; }
  pick(a) { return a[Math.floor(this.rand() * a.length)]; }

  // ---------- Calendar: the station year starts in March, as the wet ends ----------
  get t() { return this.S.t; }
  moy(t = this.S.t) { return (((2 + t) % 12) + 12) % 12; }
  year(t = this.S.t) { return 2027 + Math.floor((2 + t) / 12); }
  label(t = this.S.t) { return `${MONTHS[this.moy(t)]} ${this.year(t)}`; }
  longLabel(t = this.S.t) { return `${MONTHS_LONG[this.moy(t)]} ${this.year(t)}`; }
  fyLabel(t = this.S.t) { const m = this.moy(t), y = this.year(t); return 'FY' + String((m >= 6 ? y + 1 : y) % 100).padStart(2, '0'); }
  get monthsLeft() { return this.gameMonths - this.S.t; }
  get gameMonths() { return GAME_MONTHS; }

  // ---------- Concepts ----------
  learn(id) { if (!CONCEPTS[id]) { console.warn('unknown concept', id); return; } if (this.S.concepts[id] === undefined) { this.S.concepts[id] = this.S.t; this.S.newConcepts.push(id); } }
  learnAll(ids) { (ids || []).forEach(i => this.learn(i)); }
  takeNewConcepts() { const n = this.S.newConcepts; this.S.newConcepts = []; return n; }

  // ---------- Ledger ----------
  bal(a) { return this.S.ledger.bal[a] || 0; }
  post(desc, lines, cf) {
    let sum = 0; const L = this.S.ledger;
    for (const [a, amt] of lines) { if (!ACCT[a]) throw new Error('acct ' + a); sum += amt; }
    if (Math.abs(sum) > 0.01) throw new Error('unbalanced: ' + desc + ' ' + sum);
    for (const [a, amt] of lines) {
      L.bal[a] = (L.bal[a] || 0) + amt;
      if (a === 'cash') { this.S.cash = L.bal.cash; if (cf) L.cf[cf] = (L.cf[cf] || 0) + amt; }
    }
    L.journal.push({ t: this.S.t, d: desc, l: lines.map(([a, v]) => [a, Math.round(v * 100) / 100]) });
    if (L.journal.length > 400) L.journal.splice(0, L.journal.length - 400);
  }
  pay(desc, x, amt, cf = 'op:payments') { if (amt > 0.5) this.post(desc, [[x, amt], ['cash', -amt]], cf); }
  earn(desc, r, amt, cf = 'op:receipts') { if (amt > 0.5) this.post(desc, [['cash', amt], [r, -amt]], cf); }

  openingCountry() {
    // March: the wet is ending. Each paddock carries the season's growth and is stocked at about 85% of what it can safely run.
    const S = this.S; let cap = 0;
    for (const p of this.active()) cap += this.capacity(p);
    const ae = this.herdAE();
    for (const p of this.active()) { const G = this.normalGrowth(p); p.ae = ae * this.capacity(p) / cap; p.feed = G; p.grown = G * 0.83; p.carry = G * 0.17; }
    S.round = { n: 0, base: {}, sold: {}, handled: 0 };
  }
  openingBooks() {
    const S = this.S;
    S.fixed = [
      { id: 'plant', name: 'Grader, trucks, utes, bikes and generators', kind: 'mach', cost: 3900000, acc: 2100000, life: 12 },
      { id: 'sheds', name: 'Homestead, quarters, sheds, yards, tanks and fences', kind: 'bld', cost: 7400000, acc: 3300000, life: 40 },
    ];
    const landCost = Math.round(this.landMarket() * 0.8), lv = this.herdValue();
    S.loans.push({ id: 'mortgage', name: 'Pastoral loan (variable)', bal: 9500000, margin: 2.4, months: 180, kind: 'mortgage' });
    let pre = 0; for (const k of ['property', 'liability', 'livestock']) { const P = S.ins.pol[k]; if (!P.on) continue; const q = this.quote(k); P.paid = q; P.prepaid = q * 4 / 12; pre += P.prepaid; }
    const lines = [['cash', 900000], ['prepaid', pre], ['mach', 3900000], ['accMach', -2100000], ['bld', 7400000], ['accBld', -3300000], ['land', landCost], ['livestock', lv], ['loans', -9500000]];
    const equity = lines.reduce((s, [, v]) => s + v, 0);
    lines.push(['capital', -20000000], ['retained', -(equity - 20000000)]);
    this.post('Opening balances brought forward', lines);
    S.ledger.cf = {}; S.ledger.openStock = lv;
    S.ledger.journal = [{ t: 0, d: 'Opening balances brought forward', l: lines }];
    S.nw0 = this.netWorthMarket();
    this.snapshot();
  }

  // ---------- Prices ----------
  usd(k) { const p = this.S.px[k]; return p.base * (1 + p.shock); }
  beefAUD() { return this.usd('beef') / this.S.macro.fx; }
  dieselAUD() { return this.usd('diesel') / this.S.macro.fx; }
  fuelF() { return 0.6 + 0.4 * this.dieselAUD() / (PX_BASE.diesel / 0.66); }
  roadsOpen(m = this.moy()) { return !ROADS_CUT.includes(m) && !(this.S.mods.roadsCut > this.S.t); }
  /** Why the Darwin boats are shut, or null when they are loading. */
  exportShut(m = this.moy()) {
    const S = this.S;
    if (S.mods.lxBan > S.t) return 'Live export is suspended.';
    if (S.mods.noBoats > S.t) return 'No boats are loading in Darwin this month.';
    if (!this.roadsOpen(m)) return 'The roads are cut by the wet.';
    return null;
  }
  /** Dollars a kilogram liveweight for a class through a channel. */
  priceKg(ch, cls, m = this.moy()) {
    const S = this.S, b = this.beefAUD(), heifer = HEIFER[cls] ? 1 : 0;
    if (ch === 'export') return b * 1.1 * this.usd('lx') * EXPORT_SEASON[m] * (heifer ? 0.9 : 1) * (cls === 'steers3' || cls === 'culls' ? 0.86 : 1);
    if (ch === 'south') return b * (cls === 'steers1' || cls === 'heifers1' ? 1.05 : cls === 'steers3' ? 0.93 : cls === 'culls' ? 0.7 : 0.98) * (heifer ? 0.92 : 1) * (S.mods.southDry > S.t ? 0.8 : 1) * (S.mods.southWet > S.t ? 1.12 : 1);
    if (ch === 'meatworks') return b * (cls === 'culls' ? 0.74 : cls === 'steers3' ? 0.9 : 0.8) * (S.mods.southDry > S.t ? 0.9 : 1);
    return 0;
  }
  freight(ch) { return CHANNELS[ch].freight * this.S.macro.costIdx * this.fuelF() * (this.S.own.roadtrain ? 0.6 : 1); }
  weight(cls) { return cls === 'culls' || cls === 'breeders' ? this.S.herd.w.cows : this.S.herd.w[cls] ?? CLASSES[cls].w0; }
  /** Share of a mob inside a channel's weight window. Weights in a mob spread about 30 kg either side of the average. */
  inSpec(ch, cls) { const [lo, hi] = CHANNELS[ch].spec, w = this.weight(cls); return clamp(Math.min((w + 30 - lo) / 60, (hi - (w - 30)) / 60), 0, 1); }
  /** What one head would bring today through a channel, after 5% shrink on the truck and freight. */
  netHead(ch, cls, m = this.moy()) { return this.priceKg(ch, cls, m) * this.weight(cls) * 0.95 - this.freight(ch); }
  /** The best open channel for a class right now. */
  bestChannel(cls) {
    let best = 'hold', bv = -1e9;
    for (const ch of ['export', 'south', 'meatworks']) { if (ch === 'export' && this.exportShut()) continue; if (!this.roadsOpen()) continue; const v = this.netHead(ch, cls) * (0.25 + 0.75 * this.inSpec(ch, cls)); if (v > bv) { bv = v; best = ch; } }
    return best;
  }
  /** Book value of one head. Uses the average cattle price over the past year or so, so the books do not lurch with every market wobble. */
  valueHead(cls) {
    const b = this.S.macro.beefAvg || this.beefAUD(), H = this.S.herd;
    if (cls === 'breeders') return H.w.cows * b * 0.74 * 1.3;
    if (cls === 'bulls') return 4300 * b / (PX_BASE.beef / 0.66);
    if (cls === 'calves') return 105 * b * 1.05;
    return this.weight(cls) * b * (HEIFER[cls] ? 0.9 : cls === 'steers3' ? 0.93 : 1);
  }
  herdValue() { const H = this.S.herd; let v = 0; for (const c in CLASSES) v += H[c] * this.valueHead(c); return v * 0.93; }
  head() { const H = this.S.herd; let n = 0; for (const c in CLASSES) n += H[c]; return n; }
  /** Adult equivalents eating the station's grass: your own cattle, plus any taken in on agistment, less any sent away. */
  herdAE() { const S = this.S, H = S.herd; let n = 0; for (const c in CLASSES) n += H[c] * CLASSES[c].ae; const away = S.mods.away && S.mods.away.until > S.t ? S.mods.away.ae : 0; return Math.max(0, n + (S.agist ? S.agist.ae : 0) - away); }

  // ---------- Country ----------
  pad(id) { return this.S.paddocks.find(p => p.id === id); }
  meta(id) { return PADDOCKS.find(p => p.id === id); }
  land(id) { return LAND[this.meta(id).land]; }
  active() { return this.S.paddocks.filter(p => p.owned || p.leased); }
  waters() { return this.active().reduce((s, p) => s + p.waters, 0); }
  wateredKm2(p) { return Math.min(this.meta(p.id).km2, Math.max(0, p.waters - p.down) * WATER_KM2); }
  condF(p) { return 0.55 + p.cond / 100 * 0.6; }
  /** Tonnes of feed a paddock grows in an average year, on the country cattle can reach. waters: try a different number. */
  normalGrowth(p, waters = p.waters) { const km2 = Math.min(this.meta(p.id).km2, waters * WATER_KM2); return RAIN_EFF * this.land(p.id).rue * this.condF(p) * km2 * 100 / 1000; }
  /** Adult equivalents a paddock can run year after year. */
  capacity(p, waters = p.waters) { return this.normalGrowth(p, waters) * SAFE_USE / (EAT * 12); }
  ratedCapacity(owned = true) { return this.S.paddocks.filter(p => (owned ? p.owned : p.owned || p.leased)).reduce((s, p) => s + this.capacity(p), 0); }
  feedMonths(p) { return p.ae > 1 ? p.feed / (p.ae * EAT) : 99; }
  use(p) { return p.grown + p.carry > 1 ? p.eaten / (p.grown + p.carry) : 0; }
  /** Extra cattle one more water would let a paddock run, and what that is worth a year. */
  boreCase(id) {
    const p = this.pad(id), meta = this.meta(id);
    const extra = p.waters >= meta.maxWaters ? 0 : this.capacity(p, p.waters + 1) - this.capacity(p);
    const cost = BORE_COST * (0.85 + 0.15 * this.S.macro.costIdx);
    return { extra, cost, benefit: extra * this.marginAE(), landGain: extra * this.S.macro.landIdx, full: p.waters >= meta.maxWaters };
  }
  /** A rough yearly margin for one more adult equivalent of cattle, at today's prices. */
  marginAE() { return Math.max(40, this.netHead('south', 'steers2') * 0.2 - 55 * this.S.macro.costIdx); }

  // ---------- Read-outs for the interface ----------
  labourNow() {
    const S = this.S, st = S.staff, m = this.moy();
    const planned = Object.keys(S.plan.muster).filter(id => S.plan.muster[id]).reduce((s, id) => s + this.pad(id).ae, 0);
    const need = this.labourNeed(planned / Math.max(1, this.herdAE()) * this.head(), m);
    return { need, supply: this.labourSupply() };
  }
  labourNeed(headHandled, m) {
    const S = this.S, st = S.staff;
    return 1.5 + this.waters() * (S.own.telemetry ? 0.018 : 0.03) * (S.own.solar ? 0.7 : 1) + (st.boreRunner ? 0 : 1.2) + headHandled / 1800
      + (S.herd.supp && (S.herd.supp === 2 || [5, 6, 7, 8, 9, 10].includes(m)) ? 0.6 : 0) + (S.own.roadtrain && MUSTER_MONTHS.includes(m) ? 0.5 : 0) + (S.mods.breaksWork === S.t ? 0.8 : 0);
  }
  labourSupply() {
    const st = this.S.staff, hands = st.injuredUntil > this.S.t ? Math.max(0, st.hands - 1) : st.hands;
    return 1 + hands * (0.75 + st.morale / 100 * 0.4) + st.headStockman * 1.4 + st.boreRunner * 1.3 + st.casual * 0.95;
  }
  musterCost(id) { const S = this.S; return this.meta(id).km2 * MUSTER_RATE * this.land(id).muster * S.macro.costIdx * (0.7 + 0.3 * this.fuelF()) * (S.own.heli && S.staff.pilot ? 0.5 : 1) * (S.own.yards ? 0.75 : 1); }
  /** Why a paddock can't be mustered this month, or null. */
  musterBlock(id, m = this.moy()) {
    const S = this.S, p = this.pad(id), r = ROUND_OF(m);
    if (!p || !(p.owned || p.leased)) return 'This paddock is not yours to muster.';
    if (!r) return 'Mustering runs from April to October. The wet shuts the country down.';
    if (m === 3 && S.mods.boggy > S.t) return 'The black soil is still too wet to get a camp in after a big March.';
    if (p.done[r] > S.t - 8) return `Already mustered in the ${r === 1 ? 'first' : 'second'} round.`;
    if (p.ae < 20) return 'There are no cattle in this paddock.';
    return null;
  }
  /** What the sale policy would do with each class this month. */
  saleQuote(cls) {
    let ch = this.S.sell[cls] || 'hold'; const want = ch; let note = '';
    if (ch === 'export' && this.exportShut()) { note = this.exportShut(); ch = 'hold'; }
    if (ch !== 'hold' && !this.roadsOpen()) { note = 'The roads are cut by the wet.'; ch = 'hold'; }
    const c = cls === 'culls' ? 'culls' : cls;
    return { want, ch, note, weight: this.weight(c), inSpec: ch === 'hold' ? 1 : this.inSpec(ch, c), priceKg: ch === 'hold' ? 0 : this.priceKg(ch, c), net: ch === 'hold' ? 0 : this.netHead(ch, c), freight: ch === 'hold' ? 0 : this.freight(ch) };
  }
  surplusHeifers() { const H = this.S.herd; const next = H.breeders * (1 - H.cull - 0.035); return Math.max(0, Math.round(H.heifers2 - clamp(H.target - next, 0, H.heifers2))); }
  brandingRate() { const H = this.S.herd; return H.yearBreeders > 0 ? H.weaned / H.yearBreeders : 0; }

  // ---------- Player actions ----------
  planMuster(id, on = true) { if (on) { const why = this.musterBlock(id); if (why) return why; } this.S.plan.muster[id] = !!on; if (on) this.learnAll(['labour-capacity', 'fixed-variable']); return null; }
  setSell(cls, ch) {
    if (!SALE_CLASSES.includes(cls) || !CHANNELS[ch]) return;
    // Moved off the boat while live export is suspended: remembered, so the to-do list can say when Darwin reopens.
    const S = this.S, banned = S.mods.lxBan > S.t;
    if (banned && S.sell[cls] === 'export' && ch !== 'export') S.ev.flags.banOff = 1; else if (!banned) delete S.ev.flags.banOff;
    S.sell[cls] = ch; this.learnAll(['price-taker', 'freight-costs']); if (ch === 'export') this.learn('quality'); if (ch === 'hold') this.learn('holding-costs');
  }
  setHerd(o) {
    const H = this.S.herd;
    if (o.target != null) { H.target = clamp(Math.round(o.target), 2000, 40000); this.learn('carrying-capacity'); }
    if (o.cull != null) H.cull = clamp(o.cull, 0.05, 0.3);
    if (o.supp != null) { H.supp = clamp(o.supp | 0, 0, 2); this.learnAll(['diminishing-returns', 'marginal-analysis']); }
    if (o.dogs != null) H.dogs = !!o.dogs;
  }
  /** Walk or truck cattle from one paddock to another. ae: adult equivalents to shift. */
  moveStock(from, to, ae) {
    const S = this.S, a = this.pad(from), b = this.pad(to), m = this.moy();
    if (!a || !b || a === b || !(b.owned || b.leased)) return 'Pick two of your own paddocks.';
    if (ROADS_CUT.includes(m) && !S.own.fencing) return 'Cattle can\'t be shifted across black soil in the wet. Laneways would let you.';
    ae = Math.min(Math.round(ae), Math.floor(a.ae)); if (ae < 1) return 'There are no cattle to move.';
    const cost = ae * (S.own.fencing ? 3 : 7) * S.macro.costIdx;
    this.pay(`Shifted about ${fmt(ae / this.aePerHead())} head from ${this.meta(from).name} to ${this.meta(to).name}`, 'xMuster', cost);
    a.ae -= ae; b.ae += ae; this.learnAll(['carrying-capacity', 'natural-capital']);
    return null;
  }
  aePerHead() { return this.herdAE() / Math.max(1, this.head()); }
  /** Sell cattle outside a muster, when the season or the bank forces it. A special gather costs more per head. */
  destock(cls, n, ch) {
    const S = this.S, H = S.herd, key = cls === 'culls' ? 'breeders' : cls;
    if (!this.roadsOpen()) return 'The roads are cut. Nothing leaves until they dry out.';
    if (ch === 'export' && this.exportShut()) return this.exportShut();
    n = Math.min(Math.round(n), H[key] - (key === 'breeders' ? 500 : 0)); if (n < 1) return key === 'breeders' && H.breeders > 0 ? 'The last 500 breeders cannot be sold.' : 'There are none to sell.';
    // Nothing is gathered, and nothing charged, for cattle no market would take: none inside the channel's weight
    // window and no second market for the rest (the same rule sellClass applies).
    const alt = ch === 'export' ? (this.weight(cls) > 350 ? 'south' : 'hold') : ch === 'meatworks' ? 'south' : 'hold';
    if (Math.round(n * this.inSpec(ch, cls)) < 1 && alt === 'hold') { const [lo, hi] = CHANNELS[ch].spec; return `${CHANNELS[ch].short} takes cattle from ${lo} to ${hi} kg, and these average ${Math.round(this.weight(cls))} kg. None were sold.`; }
    const gather = n * 14 * S.macro.costIdx * (S.own.yards ? 0.6 : 1);
    this.pay(`Special muster of ${fmt(n)} ${SALE_NAMES[cls].toLowerCase()}`, 'xMuster', gather);
    const cows = H.breeders, got = this.sellClass(cls, n, ch, null);
    // Cows sold outside the muster take their unborn calves with them.
    if (key === 'breeders' && cows > 0 && H.inCalf) H.inCalf *= H.breeders / cows;
    this.spreadStock(); this.learnAll(['opportunity-cost', 'sunk-cost']);
    return got > 0 ? null : 'They could not be sold through that channel.';
  }
  buyCattle(cls, n) {
    const S = this.S, H = S.herd; if (!['breeders', 'steers2', 'heifers2'].includes(cls)) return 'Only breeders, feeder steers and heifers can be bought in.';
    if (!this.roadsOpen()) return 'The roads are cut. Nothing arrives until they dry out.';
    n = Math.round(n); if (n < 1) return null;
    const w = this.weight(cls), pr = (cls === 'breeders' ? this.valueHead('breeders') * 1.06 : this.priceKg('south', cls) * w * 1.06) + this.freight('south'), cost = n * pr;
    if (S.cash - cost < -S.odLimit) return 'Not enough cash or overdraft headroom.';
    H[cls] += n; this.post(`Bought ${fmt(n)} ${CLASSES[cls].name.toLowerCase()} at $${pr.toFixed(0)} landed`, [['livestock', cost], ['cash', -cost]], 'op:stock');
    this.spreadStock(); this.learnAll(['biological-assets', 'carrying-capacity']);
    return null;
  }
  gradeBreaks() {
    const S = this.S, m = this.moy(); if (![3, 4, 5, 6].includes(m)) return 'Firebreaks are graded from April to July, once the country dries and before the grass cures.';
    if (this.active().every(p => p.breaks > S.t - 10)) return 'The breaks are already graded for this year.';
    const km = this.active().reduce((s, p) => s + Math.sqrt(this.meta(p.id).km2) * 4, 0), cost = km * 95 * S.macro.costIdx * this.fuelF();
    this.pay(`Graded ${fmt(km)} km of firebreaks and fence lines`, 'xFire', cost);
    for (const p of this.active()) p.breaks = S.t; S.mods.breaksWork = S.t; this.learnAll(['risk-register', 'expected-value']);
    return null;
  }
  earlyBurn(id) {
    const S = this.S, p = this.pad(id), m = this.moy(); if (![3, 4, 5].includes(m)) return 'Early burning is done from April to June, while the grass is still green enough to burn cool.';
    if (p.burnT > S.t - 10) return 'This paddock has already been burnt this year.';
    const cost = (2500 + this.meta(id).km2 * 4) * S.macro.costIdx;
    this.pay(`Early dry-season burn, ${this.meta(id).name}`, 'xFire', cost);
    p.feed *= 0.86; p.burnT = S.t; this.learnAll(['natural-capital', 'self-insurance']);
    return null;
  }
  drillBore(id) {
    const S = this.S, p = this.pad(id), meta = this.meta(id), c = this.boreCase(id);
    if (!p.owned) return 'You can only develop country you hold the lease on.';
    if (c.full) return 'Every worthwhile site in this paddock already has a water.';
    if (!this.roadsOpen()) return 'The drilling rig can\'t get in during the wet.';
    if (S.cash - c.cost < -S.odLimit) return 'Not enough cash or overdraft headroom.';
    this.learnAll(['marginal-analysis', 'capex-opex', 'npv', 'limiting-factor']);
    if (this.chance(DRY_HOLE_ODDS)) {
      const lost = DRY_HOLE_COST * S.macro.costIdx; this.pay(`Dry hole drilled in ${meta.name}`, 'xOther', lost); this.learn('sunk-cost');
      this.news(`The driller went to 180 metres in ${meta.name} and found nothing worth pumping. The hole cost $${fmt(lost)}.`); return 'dry';
    }
    let a = S.fixed.find(x => x.id === 'waters'); if (!a) { a = { id: 'waters', name: 'New bores, tanks and pipelines', kind: 'bld', cost: 0, acc: 0, life: 25 }; S.fixed.push(a); }
    a.cost += c.cost; this.post(`New bore, tank and troughs in ${meta.name}`, [['bld', c.cost], ['cash', -c.cost]], 'inv:assets');
    p.waters++; if (S.mods.writeOffWindow >= S.t) { S.mods.writeOff = { amt: (S.mods.writeOff?.amt || 0) + c.cost }; this.learn('fiscal-policy'); }
    this.learnAll(['carrying-capacity', 'depreciation']);
    return null;
  }
  /** Feeder steers on hand that are not already promised to a boat. */
  forwardRoom() { return Math.max(0, Math.floor(this.S.herd.steers2 - this.S.forwards.reduce((s, f) => s + f.n, 0))); }
  forwardPrice(m) { return this.priceKg('export', 'steers2', m) * 0.985; }
  /** Contract feeder steers to the exporter for a month later this dry season. */
  addForward(n, m) {
    const S = this.S; if (!MUSTER_MONTHS.includes(m)) return 'Boats are contracted for April to October.';
    let due = S.t; while (this.moy(due) !== m) due++; if (due - S.t > 8) return 'Too far ahead.';
    if (S.mods.lxBan > S.t) return 'No exporter is writing contracts while the trade is suspended.';
    n = Math.round(n); if (n < 100) return 'Exporters contract in lots of at least 100 head.';
    // An exporter signs only for cattle that can be loaded: the feeder steers on hand that are not already promised.
    const free = this.forwardRoom();
    if (n > free) return free >= 100 ? `You have ${fmt(free)} feeder steers that are not already under contract. The exporter will not sign for more than you can load.` : 'You have no feeder steers free to contract: the exporter signs only for cattle you have on hand.';
    const price = this.forwardPrice(m);
    S.forwards.push({ id: S.fwdId++, n, price, due, made: S.t });
    this.learnAll(['hedging', 'contracts']);
    this.news(`You contracted ${fmt(n)} feeder steers to the exporter at $${price.toFixed(2)}/kg for the ${MONTHS_LONG[m]} boat.`);
    return null;
  }

  loanRate(l) { if (l.fixed && l.fixed.until > this.S.t) return l.fixed.rate; return this.S.macro.cash + l.margin; }
  totalDebt() { return this.S.loans.reduce((s, l) => s + l.bal, 0); }
  bankCheck(extraDebt, extraAssets = 0) {
    const nwm = this.netWorthMarket(), am = this.assetsMarket() + extraAssets;
    const eqr = nwm / (am + extraDebt), lvr = (this.totalDebt() + extraDebt) / (this.landMarket() + extraAssets), ic = this.interestCover();
    const okE = eqr >= 0.5, okL = lvr <= 0.6, okI = ic === null || ic >= 1.5;
    return { eqr, lvr, ic, ok: okE && okL && okI, okE, okL, okI };
  }
  /** Which of the bank's three tests a check failed, each with its number and the mark it had to reach. */
  bankWhy(chk) {
    return [!chk.okE && `equity ratio ${Math.round(chk.eqr * 100)}% (the bank needs 50%)`, !chk.okL && `debt ${Math.round(chk.lvr * 100)}% of the lease value (the limit is 60%)`,
      !chk.okI && `interest cover ${chk.ic.toFixed(1)} times (the bank needs 1.5)`].filter(Boolean).join(', ');
  }
  borrow(amount, years, name = 'Term loan') {
    const chk = this.bankCheck(amount);
    this.learnAll(['credit-assessment', 'amortisation', 'tvm']);
    if (!chk.ok) return chk;
    this.S.loans.push({ id: 'L' + this.S.t + '_' + Math.floor(this.rand() * 1e4), name: `${name} (${years} yr)`, bal: amount, margin: 2.9, months: years * 12, kind: 'term' });
    this.post(`Drew down ${name.toLowerCase()}`, [['cash', amount], ['loans', -amount]], 'fin:draw');
    this.learn('leverage');
    return chk;
  }
  repay(id, amount) { const l = this.S.loans.find(x => x.id === id); if (!l) return; amount = Math.min(amount, l.bal, Math.max(0, this.S.cash + this.S.odLimit)); if (amount <= 0) return; l.bal -= amount; this.post(`Extra repayment on ${l.name}`, [['loans', amount], ['cash', -amount]], 'fin:repay'); if (l.bal < 1) this.S.loans = this.S.loans.filter(x => x !== l); this.learn('amortisation'); }
  fmdDeposit(x) { x = Math.min(x, Math.max(0, this.S.cash)); if (x < 1000) return; this.S.fmd += x; this.S.fmdLog.push({ t: this.S.t, amt: x }); this.S.tax.fmdIn = (this.S.tax.fmdIn || 0) + x; this.post('Deposited to Farm Management Deposit', [['fmd', x], ['cash', -x]], 'inv:fmd'); this.learnAll(['fmd', 'self-insurance']); }
  fmdAvailable() { const drought = this.S.mods.drought > this.S.t; return drought ? this.S.fmd : this.S.fmdLog.filter(d => this.S.t - d.t >= 12).reduce((s, d) => s + d.amt, 0); }
  fmdWithdraw(x) {
    x = Math.min(x, this.fmdAvailable(), this.S.fmd); if (x < 1) return;
    let rem = x; for (const d of this.S.fmdLog) { const take = Math.min(d.amt, rem); d.amt -= take; rem -= take; if (rem <= 0) break; }
    this.S.fmdLog = this.S.fmdLog.filter(d => d.amt > 0.5);
    this.S.fmd -= x; this.S.tax.fmdOut = (this.S.tax.fmdOut || 0) + x;
    this.post('Withdrew Farm Management Deposit', [['cash', x], ['fmd', -x]], 'inv:fmd'); this.learn('fmd');
  }
  hire(role) {
    const st = this.S.staff, r = STAFF[role]; if (!r) return 'Unknown role.';
    if (role === 'pilot' && !this.S.own.heli) return 'There is no helicopter for a pilot to fly.';
    if (role === 'hand') st.hands++; else if (st[r.key]) return 'That job is already filled.'; else st[r.key] = 1;
    this.pay(`Recruitment and travel, ${r.name.toLowerCase()}`, 'xWages', 3500); this.learnAll(['fixed-variable', 'labour-capacity']); return null;
  }
  fire(role) {
    const st = this.S.staff, r = STAFF[role]; if (!r) return;
    if (role === 'hand') { if (st.hands > 0) { st.hands--; st.morale -= 6; this.S.rep -= 1; this.pay('Redundancy payment and fares home', 'xWages', 12000); } } else if (st[r.key]) { st[r.key] = 0; st.morale -= 4; this.pay('Redundancy payment and fares home', 'xWages', 14000); }
    this.learn('turnover');
  }
  setCasual(n) { this.S.staff.casual = clamp(n | 0, 0, 12); this.learn('casual-permanent'); }
  payBonus(amt) { this.pay('Staff bonus', 'xWages', amt); this.S.staff.morale = clamp(this.S.staff.morale + amt / 2500, 0, 100); this.learn('morale'); }
  safetyTraining() { if (this.S.staff.training) return; this.S.staff.training = true; this.pay('Safety training, helmets and a fatigue plan for the camp', 'xOther', 18000); this.learn('whs'); this.S.rep += 1; }
  investBenefit(id) {
    const S = this.S, idx = S.macro.costIdx, w = this.waters();
    if (id === 'solar') return w * 330 * 12 * idx * this.fuelF();
    if (id === 'telemetry') return 45000 * idx + (S.staff.boreRunner ? 0 : 60000);
    if (id === 'yards') return this.yearMusterCost() * 0.25 + this.head() * 0.04 * 6 * 12;
    if (id === 'roadtrain') return this.yearTurnoff() * CHANNELS.export.freight * idx * this.fuelF() * 0.4 - 60000 * idx;
    if (id === 'heli') return this.yearMusterCost() * 0.5 - STAFF.pilot.wage * 12 * S.macro.wageIdx - 30000 * idx;
    if (id === 'fencing') return 110000 * idx;
    if (id === 'genetics') return S.herd.breeders * 0.04 * this.netHead('south', 'steers1') * 0.9 + (S.herd.steers2) * 12 * this.beefAUD();
    if (id === 'quarters') return 30000;
    return 0;
  }
  yearMusterCost() { return 2 * this.active().reduce((s, p) => s + this.meta(p.id).km2 * MUSTER_RATE * this.land(p.id).muster, 0) * this.S.macro.costIdx; }
  yearTurnoff() { const H = this.S.herd; return H.steers2 + H.steers3 + this.surplusHeifers() + H.breeders * H.cull; }
  investCost(id) { const i = INVEST.find(x => x.id === id); return i.cost * (0.85 + 0.15 * this.S.macro.costIdx); }
  invest(id, financing) {
    const inv = INVEST.find(x => x.id === id); if (this.S.own[id]) return 'Already done.';
    const cost = this.investCost(id);
    if (financing === 'loan') { const chk = this.borrow(cost, ['fencing', 'quarters', 'solar', 'yards'].includes(id) ? 10 : 7, inv.name); if (!chk.ok) return `The bank declined the loan: ${this.bankWhy(chk)}.`; }
    else if (this.S.cash - cost < -this.S.odLimit) return 'Not enough cash or overdraft headroom.';
    this.S.own[id] = true;
    if (this.S.mods.writeOffWindow >= this.S.t) { this.S.mods.writeOff = { amt: (this.S.mods.writeOff?.amt || 0) + cost }; this.learn('fiscal-policy'); }
    const kind = ['roadtrain', 'heli', 'telemetry', 'solar'].includes(id) ? 'mach' : 'bld';
    if (id !== 'genetics') { this.S.fixed.push({ id, name: inv.name, kind, cost, acc: 0, life: inv.life }); this.post(`Purchased ${inv.name.toLowerCase()}`, [[kind, cost], ['cash', -cost]], 'inv:assets'); }
    else { this.S.herd.bulls += 40; this.post('Bought fertility-tested bulls and set up pregnancy testing', [['livestock', cost], ['cash', -cost]], 'op:stock'); }
    if (id === 'quarters') { this.S.staff.morale = clamp(this.S.staff.morale + 10, 0, 100); this.S.rep += 2; }
    this.learnAll(inv.concepts.concat(['capex-opex', 'depreciation']));
    return null;
  }

  // ---------- Statements ----------
  sumType(t) { let s = 0; for (const a in ACCT) if (ACCT[a][0] === t) s += this.bal(a); return s; }
  profitYTD() { return -(this.sumType('R') + this.sumType('X')); }
  bookAssets() { return this.sumType('A') - Math.min(0, this.bal('cash')); }
  bookEquity() { return -(this.sumType('E')) + this.profitYTD(); }
  /** The lease is valued the way the market does it: by the cattle it can safely carry. */
  landMarket() { return this.ratedCapacity() * this.S.macro.landIdx; }
  assetsMarket() { return this.bookAssets() - this.bal('land') + this.landMarket(); }
  netWorthMarket() { return this.assetsMarket() - this.totalDebt() - this.bal('taxPay') - Math.max(0, -this.S.cash); }
  equityRatio() { const am = this.assetsMarket(); return this.netWorthMarket() / am; }
  ownerNetWorth() { const nw = this.netWorthMarket(); return this.S.investor ? nw * (1 - this.S.investor.share) : nw; }
  interestCover() {
    const h = this.S.hist.slice(-12); if (h.length < 12) return null;
    const ebit = h.reduce((s, x) => s + x.ebit, 0), int = h.reduce((s, x) => s + x.int, 0);
    return int > 0 ? ebit / int : 99;
  }
  incomeStatement(src) {
    const b = src || this.S.ledger.bal, R = [], X = [];
    for (const a in ACCT) { const v = b[a] || 0; if (ACCT[a][0] === 'R' && Math.abs(v) > 0.5) R.push([ACCT[a][1], -v]); if (ACCT[a][0] === 'X' && a !== 'xTax' && Math.abs(v) > 0.5) X.push([ACCT[a][1], v]); }
    const rev = R.reduce((s, x) => s + x[1], 0), exp = X.reduce((s, x) => s + x[1], 0), tax = b.xTax || 0;
    return { R, X, rev, exp, pbt: rev - exp, tax, np: rev - exp - tax };
  }
  balanceSheet() {
    const b = a => this.bal(a), cash = b('cash');
    const ca = [['Cash at bank', Math.max(0, cash)], ['Farm Management Deposits', b('fmd')], ['Prepaid insurance', b('prepaid')], ['Trade receivables', b('recv')]].filter(x => x[1] > 0.5);
    const nca = [['Livestock (biological assets)', b('livestock')], ['Plant and machinery (net)', b('mach') + b('accMach')], ['Buildings, waters and improvements (net)', b('bld') + b('accBld')], ['Pastoral lease, at cost', b('land')]];
    const cl = [['Bank overdraft', Math.max(0, -cash)], ['Income tax payable', -b('taxPay')]].filter(x => x[1] > 0.5);
    const ncl = [['Bank loans', -b('loans')]];
    const eq = [['Share capital', -b('capital')], ['Investor capital', -b('invEq')], ['Retained earnings', -b('retained')], ['Profit this year to date', this.profitYTD()]].filter(x => Math.abs(x[1]) > 0.5);
    const sum = a => a.reduce((s, x) => s + x[1], 0);
    return { ca, nca, cl, ncl, eq, ta: sum(ca) + sum(nca), tl: sum(cl) + sum(ncl), te: sum(eq) };
  }
  cashFlow(cf = this.S.ledger.cf) {
    const g = { op: [], inv: [], fin: [] };
    for (const k in cf) { const [sec] = k.split(':'); if (Math.abs(cf[k]) > 0.5) g[sec].push([CF_LABELS[k] || k, cf[k]]); }
    const s = a => a.reduce((x, y) => x + y[1], 0);
    return { ...g, opT: s(g.op), invT: s(g.inv), finT: s(g.fin) };
  }

  // ---------- News ----------
  news(text, tag = '') { this.S.news.unshift({ t: this.S.t, text, tag }); if (this.S.news.length > 60) this.S.news.length = 60; if (this.report && !this.report.closed) this.report.news.push(text); }

  // ---------- The month ----------
  advance() {
    const S = this.S, H = S.herd, m = this.moy(), t = S.t, st = S.staff;
    const R = this.report = { t, m, items: [], news: [], jobs: { muster: [], burn: [], fire: [] }, sales: [], weather: {}, cash0: S.cash, nw0: this.netWorthMarket(), profit0: this.profitYTD(), events: [], learned: [], deaths: 0 };
    const item = (text, amt) => R.items.push({ text, amt });
    // What the player did since the last month report (a loan drawn, a bore drilled, cattle sold or bought, last
    // month's cards answered) is already in the books when the month step starts. The report's cash and profit
    // headlines cover the whole month, the same period as its "Where the cash went" lines, so that part is measured here.
    R.pre = { cash: 0, profit: 0 };
    for (const e of S.ledger.journal) {
      if (e.t !== t || e.d.startsWith('Opening balances')) continue;
      for (const [a, v] of e.l) { if (a === 'cash') R.pre.cash += v; else if (ACCT[a][0] === 'R' || ACCT[a][0] === 'X') R.pre.profit -= v; }
    }

    if (m === 6) this.insRenew(R);
    // The Bureau's first outlook for the wet is out on 1 September: it is drawn as August closes, so it is on the
    // Weather tab, and in the price of rain cover, for the whole of September.
    if (m === 7 && t > 0) this.setEnso(t + 1);
    for (const s of (S.sched || []).filter(x => x.t <= t)) SCHED[s.type]?.(this, s);
    S.sched = (S.sched || []).filter(x => x.t > t);
    if (S.outLease && t >= S.outLease.until) { const op = this.pad('outstation'); const back = op.ae; op.leased = false; op.ae = 0; S.outLease = null; this.spreadStock(back); this.news('Your lease on Lancewood Outstation has ended. The cattle are back on your own country.'); }
    if (S.agist && t >= S.agist.until) { S.agist = null; this.spreadStock(); this.news('The agistment cattle have been trucked home.'); }
    if (m === 10) this.updateForecast();
    if (m === 2 && t > 0) this.newStationYear(R, item);

    // The season.
    const enso = S.climate.enso, rain = this.monthRain(m, enso);
    S.climate.rain.push(rain); if (S.climate.rain.length > 24) S.climate.rain.shift();
    S.climate.station.push(Math.round(rain * Math.exp(0.2 * this.gauss() - 0.02))); if (S.climate.station.length > 24) S.climate.station.shift();
    this.rainSettle(m, R);
    R.weather.rain = rain; R.weather.mean = RAIN_MEAN[m];
    const r12 = S.climate.rain.slice(-12), dryness = r12.reduce((a, b) => a + b, 0) / (RAIN_YEAR * r12.length / 12);
    R.weather.dryness = dryness;
    // A failed wet is called in March or April, once the season's rain is in the gauge.
    if ([2, 3].includes(m) && dryness < 0.62 && t > 2) { if (!(S.mods.drought > t)) { this.news('The wet has failed. The Barkly is drought-declared, with barely half its usual rain.'); this.learn('supply-shock'); } S.mods.drought = t + 11; S.stats.inDrought = true; }
    else if (S.stats.inDrought && !(S.mods.drought > t)) { if (!S.stats.droughtForced) S.stats.droughtSurvived = true; S.stats.inDrought = false; S.stats.droughtForced = false; this.news('A proper wet at last. The drought declaration has been lifted.'); }
    S.climate.dam = clamp(S.climate.dam + rain / 400 - (WET_MONTHS.includes(m) ? 0.02 : 0.07), 0.03, 1);
    R.weather.storm = rain > RAIN_MEAN[m] * 1.8 && rain > 60;
    if (m === 2 && rain > RAIN_MEAN[2] * 1.5) { S.mods.boggy = t + 2; item('A late burst of rain. The black soil will be too boggy to muster in April.'); }

    this.macroStep(m);
    this.pricesStep();

    // A new muster round opens: count what is there to draft.
    const round = ROUND_OF(m);
    if (round !== S.round.n) {
      if (S.round.n === 2 || (S.round.n === 1 && round === 0)) this.endOfMustering(R, item);
      S.round = { n: round, handled: 0, sold: {}, base: round ? { calves: H.calves, steers1: H.steers1, heifers1: H.heifers1, steers2: H.steers2, steers3: H.steers3, heifers2: this.surplusHeifers(), culls: round === 2 ? Math.round(H.breeders * H.cull) : 0 } : {} };
    }

    // Labour this month.
    const plan = Object.keys(S.plan.muster).filter(id => S.plan.muster[id] && !this.musterBlock(id, m));
    const headPlanned = plan.reduce((s, id) => s + this.pad(id).ae, 0) / Math.max(1, this.herdAE()) * this.head();
    const need = this.labourNeed(headPlanned, m), supply = this.labourSupply(), strain = need / supply;
    R.labour = { need, supply };
    if (strain > 1.02) this.learnAll(['labour-capacity', 'bottleneck']);

    this.pastureStep(m, rain, R, item);
    this.herdStep(m, R, item, strain);

    // Mustering.
    for (const id of Object.keys(S.plan.muster)) { if (S.plan.muster[id] && this.musterBlock(id, m)) item(`${this.meta(id).name} was not mustered: ${this.musterBlock(id, m)}`); }
    for (const id of plan) this.muster(id, m, R, item, strain);
    S.plan.muster = {};
    if (S.own.yards && round && !plan.length && this.roadsOpen(m)) this.draft(0.04, R, item, 'trap');
    this.deliverForwards(R, item);
    this.spreadStock();

    this.stationPerils(m, R, rain, item);
    this.perils(m, R, rain);

    // Staff costs, morale, safety.
    R.wages = this.monthlyWages();
    this.pay('Wages and salaries (incl. super and keep)', 'xWages', R.wages);
    if (st.casual) item(`${st.casual} contract musterer${st.casual > 1 ? 's' : ''} worked this month`, -st.casual * CASUAL_WAGE * S.macro.wageIdx);
    st.morale = clamp(st.morale + ((st.cook ? 70 : 52) + (S.own.quarters ? 8 : 0) - st.morale) * 0.1 - 12 * Math.max(0, strain - 1) + (S.rep - 55) * 0.02, 0, 100);
    if (st.hands > 0 && st.injuredUntil < t) {
      const pInj = (0.01 + 0.2 * Math.max(0, strain - 1.05) + (plan.length ? 0.012 : 0)) * (st.training ? 0.45 : 1) * (st.headStockman ? 0.8 : 1);
      if (this.chance(pInj)) { st.injuredUntil = t + 2; S.ev.pending.push('injury'); this.learn('whs'); }
    }
    if (st.hands > 0 && st.morale < 38 && this.chance(0.16)) { st.hands--; st.morale = 55; this.news('A station hand has pulled the pin and caught the mail plane out. Replacing them mid-season will take time and money.'); this.pay('Recruitment and fares for a replacement', 'xWages', 6000); this.learnAll(['turnover', 'morale']); S.rep -= 1; }
    st.casual = 0;

    // Overheads.
    const ci = S.macro.costIdx, w = this.waters();
    this.pay('Pastoral lease rent, rates, admin and accounting', 'xOver', 21000 * ci);
    this.pay('Station fuel, power and stores', 'xOver', 14500 * ci * this.fuelF());
    this.pay(`Bore running: fuel, parts and the bore run for ${w} waters`, 'xBore', w * (S.own.solar ? 190 : 520) * ci * (S.own.solar ? 1 : this.fuelF()));
    this.pay('General repairs and maintenance', 'xRepairs', 24000 * ci);
    this.pay('Animal health: vaccines, tags and dip', 'xStock', this.head() * 0.5 * ci);
    const supp = H.supp === 2 ? SUPP[2].cost : H.supp === 1 && [5, 6, 7, 8, 9, 10].includes(m) ? SUPP[1].cost : 0;
    if (supp > 0) this.pay(`Supplement: ${SUPP[H.supp].name.toLowerCase()}`, 'xSupp', supp * this.herdAE() * ci * this.usd('lick'));
    if (H.dogs && m === 4) this.pay('Wild dog baiting program', 'xStock', 46000 * ci);
    this.insMonthly(m, R);
    if (S.outLease) this.pay('Lease rent, Lancewood Outstation', 'xLease', S.outLease.rent / 12);
    if (S.agist) this.earn(`Agistment: ${fmt(S.agist.head)} head at $${S.agist.rate.toFixed(2)} a week`, 'revAgist', S.agist.head * S.agist.rate * 4.33);
    if (S.carbon && m === 5) this.carbonStep(item);

    this.financeStep(m, R, item);

    // Year end.
    if (m === 5) this.yearEnd(R, item);
    if (S.tax.dueT === t && S.tax.payable > 0) { const x = S.tax.payable; this.post('Income tax paid to the ATO', [['taxPay', x], ['cash', -x]], 'op:tax'); S.tax.payable = 0; item('Income tax paid', -x); }
    if (S.investor && m === 8 && S.investor.owed > 0) { const x = S.investor.owed; this.post('Distribution to investor', [['retained', x], ['cash', -x]], 'fin:dist'); S.investor.owed = 0; item('Profit share paid to your investor', -x); this.learn('debt-equity'); }

    this.revalueHerd(R);
    this.solvency(R, item);
    R.profitM = (m === 5 ? R.npBeforeClose : this.profitYTD()) - R.profit0;
    this.snapshot(R);
    this.checkAch(R);
    // The last month of the six years has no cards to answer: nothing decided now could be played out.
    const last = !S.over && S.t + 1 >= this.gameMonths;
    if (S.over || last) { S.ev.pending.length = 0; S.ev.open = []; } else this.drawEvents(m, R);
    if (last) this.settleAtEnd(item);

    if (S.cash < 0 && R.cash0 >= 0) this.learnAll(['working-capital']);
    S.t++;
    if (S.t >= this.gameMonths && !S.over) { S.over = true; S.ended = 'complete'; }
    R.cash1 = S.cash; R.nw1 = this.netWorthMarket();
    // The month's whole change in cash and its whole accrual profit, for the report's headlines.
    R.cashM = R.cash1 - R.cash0 + R.pre.cash; R.profitMonth = R.profitM + R.pre.profit;
    const LAB = { loans: 'Loan repayments and drawdowns', livestock: 'Cattle sales and purchases', fmd: 'Farm Management Deposits', mach: 'Plant purchases', bld: 'Buildings, waters and improvements', land: 'Pastoral lease', taxPay: 'Income tax', recv: 'Money from debtors', retained: 'Distributions', invEq: 'Investor capital' };
    const by = {};
    for (const e of S.ledger.journal) { if (e.t !== t || e.d.startsWith('Opening balances')) continue; const c = e.l.find(([a]) => a === 'cash'); if (!c) continue; const o = e.l.find(([a]) => a !== 'cash'); const k = LAB[o[0]] || ACCT[o[0]][1]; by[k] = (by[k] || 0) + c[1]; }
    R.cashBy = Object.entries(by).filter(([, v]) => Math.abs(v) > 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    R.learned = this.takeNewConcepts();
    R.closed = true;
    return R;
  }

  // This month's rain in mm. Its own method so a station linked to a wider world (js/linked/) can take its weather from there.
  monthRain(m, enso) {
    const S = this.S, t = S.t, wet = WET_MONTHS.includes(m) || m === 3;
    const ef = (wet ? { elnino: 0.7, lanina: 1.32, neutral: 1 } : { elnino: 0.9, lanina: 1.15, neutral: 1 })[enso];
    return Math.round(RAIN_MEAN[m] * ef * Math.exp(0.5 * this.gauss() - 0.125) * (S.mods.dryspell > t ? 0.4 : 1) * (S.mods.wetspell > t ? 1.8 : 1));
  }
  // The Pacific is read for 1 September, before the build-up, and firmed up in November.
  setEnso(issued) {
    const S = this.S, prev = S.climate.enso; const r = this.rand();
    const tr = { neutral: [0.24, 0.24], elnino: [0.35, 0.1], lanina: [0.12, 0.4] }[prev];
    S.climate.enso = r < tr[0] ? 'elnino' : r < tr[0] + tr[1] ? 'lanina' : 'neutral';
    if (S.t === 0) S.climate.enso = 'neutral';
    this.makeForecast(false, issued);
  }
  makeForecast(sharp, issued = this.S.t) {
    const S = this.S, truth = S.climate.enso, hi = sharp ? 0.7 : 0.45, lo = sharp ? 0.06 : 0.12, sp = sharp ? 0.12 : 0.16;
    const el = truth === 'elnino' ? hi + this.rand() * 0.2 : lo + this.rand() * sp, la = truth === 'lanina' ? hi + this.rand() * 0.2 : lo + this.rand() * sp;
    S.climate.forecast = { el: Math.min(el, 0.9), la: Math.min(la, 0.9), issued, sharp };
    this.learnAll(['expected-value']);
  }
  updateForecast() {
    this.makeForecast(true); const f = this.S.climate.forecast;
    if (f.el > 0.6) { this.news('The Bureau has declared an El Nino. A late, patchy wet is likely across the Top End and the Barkly.'); this.learn('adverse-selection'); }
    else if (f.la > 0.6) this.news('The Bureau has declared a La Nina. An early, heavy wet is likely, with flooding on the channels.');
    else this.news('The Bureau says the Pacific is neutral. Expect a near-average wet.');
  }

  macroStep(m) {
    const M = this.S.macro, S = this.S;
    M.infl = clamp(M.infl + 0.08 * (2.7 - M.infl) + 0.12 * this.gauss() + (S.mods.inflShock > S.t ? 0.12 : 0), 0.3, 7.5);
    M.gap = clamp(0.88 * M.gap + 0.32 * this.gauss() + (S.mods.recession > S.t ? -0.35 : 0), -4, 3);
    M.conf = 100 + 5 * M.gap - 2.2 * (M.cash - 3.5) + 2 * this.gauss();
    M.costIdx *= 1 + M.infl / 1200 + (S.mods.fuelShock > S.t ? 0.006 : 0);
    if ([1, 3, 4, 6, 7, 8, 10, 11].includes(m) && S.t > 0) {
      const target = 3.25 + 1.5 * (M.infl - 2.5) + 0.5 * M.gap;
      let mv = 0;
      if (target - M.cash > 0.35 && S.t - M.lastMove > 1) mv = 0.25; else if (target - M.cash < -0.35 && S.t - M.lastMove > 1) mv = -0.25;
      if (mv) { M.cash = Math.max(0.1, M.cash + mv); M.lastMove = S.t; this.news(`The Reserve Bank ${mv > 0 ? 'raised' : 'cut'} the cash rate to ${M.cash.toFixed(2)}%, citing inflation of ${M.infl.toFixed(1)}%.`); this.learnAll(['cash-rate', 'inflation']); if (mv > 0) this.learn('interest-rate-risk'); }
    }
    const beefIdx = this.usd('beef') / PX_BASE.beef;
    const fxT = 0.665 + 0.028 * (M.cash - 3.6) + 0.05 * (beefIdx - 1);
    const fx0 = M.fx;
    M.fx = clamp(Math.exp(Math.log(M.fx) + 0.07 * (Math.log(fxT) - Math.log(M.fx)) + 0.021 * this.gauss() + (S.mods.fxShock && S.mods.fxShock.until > S.t ? S.mods.fxShock.d : 0)), 0.52, 0.85);
    if (Math.abs(M.fx - fx0) > 0.022) { this.news(`The Australian dollar ${M.fx > fx0 ? 'jumped' : 'slid'} to US${(M.fx * 100).toFixed(1)}¢, ${M.fx > fx0 ? 'trimming' : 'lifting'} what export cattle are worth in Australian dollars.`); this.learn('exchange-rate'); }
    this.landStep(beefIdx);
    this.beefAvgStep();
    if (m === 6 && S.t > 1) {
      const rise = Math.round((M.infl + 0.4 + this.rand() * 0.5) * 4) / 4;
      M.wageIdx *= 1 + rise / 100; this.news(`The annual wage review lifted award wages ${rise.toFixed(2)}% from 1 July.`);
      if (rise < M.infl) this.learn('real-nominal');
    }
  }
  beefAvgStep() { const M = this.S.macro; M.beefAvg = M.beefAvg ? M.beefAvg + 0.08 * (this.beefAUD() - M.beefAvg) : this.beefAUD(); }
  landStep(beefIdx) { const M = this.S.macro, S = this.S; M.landIdx *= 1 + 0.0026 + 0.03 * (beefIdx - 1) / 12 - 0.0012 * (M.cash - 3.6) + 0.004 * this.gauss() - (S.mods.drought > S.t ? 0.002 : 0) - (S.mods.lxBan > S.t ? 0.004 : 0); }
  pricesStep() {
    const S = this.S;
    for (const k in S.px) {
      const p = S.px[k];
      p.base = Math.exp(Math.log(p.base) + 0.07 * (Math.log(PX_BASE[k] * (S.mods['trend_' + k] || 1)) - Math.log(p.base)) + PX_SIG[k] * this.gauss());
      p.shock *= 0.9; if (Math.abs(p.shock) < 0.004) p.shock = 0;
    }
  }

  // ---------- Grass and water ----------
  pastureStep(m, rain, R, item) {
    const S = this.S; let demand = 0, fed = 0, short = [];
    for (const p of this.active()) {
      const land = this.land(p.id), ha = this.wateredKm2(p) * 100;
      if (m === 10) { p.carry = p.feed * 0.5; p.feed = p.carry; p.grown = 0; p.eaten = 0; }   // old feed loses its goodness when the storms start
      // Light falls grow nothing. Buffel on the red country responds to less rain than the native grasses.
      let grow = Math.max(0, rain - (land === LAND.redsoil ? RAIN_START / 2 : RAIN_START)) * land.rue * this.condF(p) * ha / 1000;
      if (p.fireT > S.t - 3) grow *= 1.1;
      p.feed += grow; p.grown += grow;
      if (!WET_MONTHS.includes(m)) p.feed *= 0.93;
      const want = p.ae * EAT, got = Math.min(want, p.feed);
      // Cattle do well while there is enough feed in front of them to last until the next wet, and on green pick whenever it rains.
      const ahead = WET_MONTHS.includes(m) ? 3 : ((10 - m + 12) % 12) + 3;
      let adq = want > 0 ? clamp(p.feed / (want * ahead), 0, 1) ** 0.7 : 1;
      if (rain > 30 && WET_MONTHS.includes(m)) adq = Math.max(adq, 0.88);
      if (p.down > 0) adq *= clamp(1 - p.down / Math.max(1, p.waters), 0.5, 1);
      p.feed -= got; p.eaten += got; p.adq = adq;
      if (want > 0 && got < want * 0.98) { p.bare++; short.push(this.meta(p.id).name); }
      demand += p.ae; fed += p.ae * adq;
    }
    const adq = demand > 0 ? fed / demand : 1;
    R.pasture = { adq, short };
    if (short.length) { item(`Eaten out: ${short.join(', ')}. Cattle there are walking off condition.`); this.learnAll(['carrying-capacity', 'natural-capital']); }
    this.S.herd.adq = adq;
  }
  /** March: the cattle age a year, the country is scored on how hard it was used, and the muster rounds reset. */
  newStationYear(R, item) {
    const S = this.S, H = S.herd;
    for (const p of this.active()) {
      const u = this.use(p); p.useLast = u;
      let d = u < 0.3 ? 2 : u < 0.45 ? 0.5 : u < 0.55 ? -0.5 : -0.5 - Math.min(7.5, (u - 0.55) * 30);
      d -= Math.min(4, p.bare * 0.8); if (S.own.fencing) d += 1;
      if (p.burnT > S.t - 12) d += this.land(p.id).burnGain;
      if (p.fireT > S.t - 8) d -= 1.5 * this.land(p.id).fire / 1.8;
      p.cond = clamp(p.cond + d, 15, 95); p.bare = 0;
      if (d < -2) this.learn('natural-capital');
    }
    // Ages roll: last year's weaners are this year's sale cattle, and the kept heifers join the breeders.
    H.w.steers3 = H.steers3 + H.steers2 > 0 ? (H.w.steers3 * H.steers3 + H.w.steers2 * H.steers2) / (H.steers3 + H.steers2) : H.w.steers3;
    H.steers3 += H.steers2; H.steers2 = H.steers1; H.w.steers2 = H.w.steers1; H.steers1 = 0; H.w.steers1 = CLASSES.steers1.w0;
    const joined = H.heifers2; H.breeders += joined; H.heifers2 = H.heifers1; H.w.heifers2 = H.w.heifers1; H.heifers1 = 0; H.w.heifers1 = CLASSES.heifers1.w0;
    // Conception over the wet sets next summer's calf drop. Cows still rearing an unweaned calf mostly miss.
    const unweaned = (H.missed || 0) / Math.max(1, H.breeders); H.missed = 0;
    H.joinRate = clamp(0.44 + 0.42 * (H.cond - 0.6) / 0.4 + (S.own.genetics ? 0.04 : 0) + (S.staff.headStockman ? 0.015 : 0) + (H.supp === 2 ? 0.04 : 0)
      - 0.6 * unweaned - (H.bulls / Math.max(1, H.breeders) < 0.028 ? 0.06 : 0) + 0.02 * this.gauss(), 0.28, 0.86);
    H.inCalf = H.breeders * H.joinRate; H.yearBreeders = H.breeders; H.weaned = 0;
    item(`A new station year. ${fmt(joined)} heifers joined the breeders, which now number ${fmt(H.breeders)}.`);
    this.learnAll(['biological-assets']);
  }
  herdStep(m, R, item, strain) {
    const S = this.S, H = S.herd, adq = H.adq ?? 1, suppDry = H.supp >= 1 && [5, 6, 7, 8, 9, 10].includes(m), suppWet = H.supp === 2 && [11, 0, 1, 2, 3].includes(m);
    // Weight.
    let gain = GAIN[m] + (suppDry ? 6 : 0) + (suppWet ? 4 : 0); if (gain > 0 && S.own.genetics) gain *= 1.06;
    gain = gain * adq - (1 - adq) * 26;
    for (const c of ['steers1', 'steers2', 'steers3']) H.w[c] = clamp(H.w[c] + gain * (c === 'steers3' ? 0.8 : 1), 120, 640);
    for (const c of ['heifers1', 'heifers2']) H.w[c] = clamp(H.w[c] + gain * 0.9, 110, 480);
    H.w.cows = clamp(H.w.cows + (gain - 8) * 0.45 + (435 - H.w.cows) * 0.06, 330, 500);
    H.cond = clamp(H.cond + ((0.6 + 0.4 * adq + (suppDry ? 0.05 : 0) + (suppWet ? 0.03 : 0)) - H.cond) * 0.25, 0.55, 1);
    // Deaths: a few every month, many when the feed runs out late in the dry.
    const stress = 1 + 7 * Math.pow(1 - adq, 1.5) * ([7, 8, 9, 10, 11].includes(m) ? 1.5 : 1) * (H.supp ? 0.85 : 1);
    let dead = 0;
    const die = (c, r) => { const n = Math.min(H[c], Math.round(H[c] * r)); H[c] -= n; dead += n; };
    die('breeders', 0.0021 * stress); die('bulls', 0.003 * stress); die('calves', (H.dogs ? 0.005 : 0.013) * stress);
    for (const c of ['steers1', 'steers2', 'steers3', 'heifers1', 'heifers2']) die(c, 0.0012 * stress);
    R.deaths += dead;
    if (stress > 1.6) { item(`Poor feed cost about ${fmt(dead)} head this month.`); this.learn('natural-capital'); }
    // Calving peaks over the build-up and early wet. The drop is counted in January.
    if (m === 0) {
      // Without pregnancy testing, some of the cows culled in the second round were carrying a calf.
      const n = Math.round((H.inCalf ?? H.breeders * H.joinRate) * 0.94 * (S.own.genetics ? 1 : 1 - H.cull * 0.5)); H.calves += n;
      item(`Calving: about ${fmt(n)} calves on the ground, ${Math.round(n / Math.max(1, H.yearBreeders || H.breeders) * 100)} for every hundred cows joined last year.`);
      this.learnAll(['biological-assets', 'accrual-cash']);
    }
    // Bulls are replaced each May: a fifth of the bull herd, at about three to every hundred cows.
    if (m === 4) {
      const want = Math.round(H.breeders * 0.035), buy = Math.max(0, Math.round(want * 0.2 + Math.max(0, want * 0.8 - H.bulls))), old = Math.min(H.bulls, Math.round(H.bulls * 0.18));
      if (old > 0) { const amt = old * (680 * this.priceKg('meatworks', 'steers3') * 0.95 - this.freight('meatworks')); H.bulls -= old; if (amt > 0) this.post(`Sold ${old} old bulls to the meatworks`, [['cash', amt], ['livestock', -amt]], 'op:stock'); }
      if (buy > 0) { const pr = 5400 * S.macro.costIdx, cost = buy * pr; H.bulls += buy; this.post(`Bought ${buy} Brahman bulls at $${fmt(pr)}`, [['livestock', cost], ['cash', -cost]], 'op:stock'); item(`Bull replacements: ${buy} bought, ${old} old bulls sold`, -cost); }
    }
  }
  /** Share the herd across the paddocks in the proportions it is already in. extra: cattle coming back from somewhere else. */
  spreadStock(extra = 0) {
    const act = this.active(), total = this.herdAE(); let cur = act.reduce((s, p) => s + p.ae, 0);
    if (cur < 1) { let cap = 0; for (const p of act) cap += this.capacity(p); for (const p of act) p.ae = total * this.capacity(p) / cap; return; }
    for (const p of act) p.ae *= total / cur;
  }

  // ---------- Mustering and sales ----------
  muster(id, m, R, item, strain) {
    const S = this.S, p = this.pad(id), meta = this.meta(id), land = this.land(id), r = ROUND_OF(m);
    const cost = this.musterCost(id);
    this.pay(`Mustering ${meta.name}: helicopter and camp costs`, 'xMuster', cost);
    const clean = Math.min(0.985, land.clean * (S.staff.headStockman ? 1.03 : 1) * (strain > 1.15 ? 0.92 : 1) * (S.own.yards ? 1.02 : 1));
    const h = p.ae / Math.max(1, this.herdAE()) * clean;
    if (strain > 1.15) item(`The camp was short-handed in ${meta.name}. Cattle were missed.`);
    p.done[r] = S.t; S.stats.musters++; R.jobs.muster.push(id);
    item(`Mustered ${meta.name}: about ${fmt(p.ae / this.aePerHead() * clean)} head through the yards`, -cost);
    this.draft(h, R, item, 'muster');
    this.learnAll(['fixed-variable', 'make-buy']);
  }
  /** Brand, wean and draft the share h of the herd that is in the yards. */
  draft(h, R, item, how) {
    const S = this.S, H = S.herd, B = S.round.base, r = S.round.n; if (!r || h <= 0) return;
    S.round.handled += h;
    const fresh = { steers1: 0, heifers1: 0 };
    if (how === 'muster') {
      // Round one weans the older calves; round two takes the rest.
      const n = Math.min(H.calves, Math.round((B.calves || 0) * h * (r === 1 ? 0.72 : 1)));
      if (n > 0) {
        const w = r === 1 ? 168 + (this.moy() - 3) * 7 : 192, st = Math.round(n / 2), hf = n - st;
        H.w.steers1 = (H.w.steers1 * H.steers1 + w * st) / Math.max(1, H.steers1 + st); H.w.heifers1 = (H.w.heifers1 * H.heifers1 + (w - 10) * hf) / Math.max(1, H.heifers1 + hf);
        H.calves -= n; H.steers1 += st; H.heifers1 += hf; H.weaned += n; fresh.steers1 = st; fresh.heifers1 = hf;
        item(`Branded and weaned ${fmt(n)} calves at about ${Math.round(w)} kg`);
      }
    }
    for (const cls of SALE_CLASSES) {
      const ch = S.sell[cls] || 'hold'; if (ch === 'hold') continue;
      const key = cls === 'culls' ? 'breeders' : cls;
      // Weaners sold are the ones just taken off their mothers, plus this mob's share of any already weaned.
      let n = cls in fresh ? fresh[cls] + Math.round((H[cls] - fresh[cls]) * h) : Math.round((B[cls] || 0) * h);
      n = Math.min(n, H[key] - (key === 'breeders' ? 500 : 0));
      // Feeder steers promised to a later boat stay in the yards paddock: a muster does not sell them at today's price.
      // (A contract can be filled in its own month or the month before, so only later ones are held.)
      if (cls === 'steers2') {
        const later = S.forwards.filter(f => f.due > S.t + 1 && f.n > 0), keep = later.reduce((a, f) => a + f.n, 0), can = Math.max(0, H.steers2 - keep);
        if (n > can) { if (!R.heldFwd) { R.heldFwd = true; item(`${fmt(Math.min(keep, H.steers2))} feeder steers were held back for your boat ${later.length > 1 ? 'contracts' : 'contract'} (${[...new Set(later.map(f => MONTHS_LONG[this.moy(f.due)]))].join(', ')}).`); } n = can; }
      }
      if (n < 1) continue;
      if (ch === 'export' && this.exportShut()) { if (!R.noBoat) { R.noBoat = true; item(`${this.exportShut()} Cattle drafted for Darwin went back to the paddock.`); this.learn('sovereign-risk'); } continue; }
      this.sellClass(cls, n, ch, R);
    }
  }
  /** Sell n head of a class through a channel. Cattle outside the weight window go to the next best market. Returns head sold. */
  sellClass(cls, n, ch, R) {
    const S = this.S, H = S.herd, key = cls === 'culls' ? 'breeders' : cls;
    n = Math.min(Math.round(n), H[key]); if (n < 1 || ch === 'hold' || !this.roadsOpen()) return 0;
    const spec = this.inSpec(ch, cls); let inN = Math.round(n * spec), outN = n - inN, sold = 0;
    const one = (k, c) => {
      if (k < 1) return;
      const w = this.weight(cls), kg = w * 0.95; let pr = this.priceKg(c, cls), amt = k * kg * pr; const fr = k * this.freight(c);
      let fwdNote = '';
      if (c === 'export' && cls === 'steers2') for (const f of S.forwards.filter(x => x.due <= S.t + 1 && x.n > 0)) {
        const d = Math.min(k, f.n); if (d <= 0) continue;
        const gain = d * kg * (f.price - pr); f.n -= d; f.delivered = (f.delivered || 0) + d;
        if (Math.abs(gain) > 1) this.post(`Forward contract: ${fmt(d)} steers delivered at $${f.price.toFixed(2)}/kg`, [['cash', gain], ['revMkt', -gain]], 'op:receipts');
        if (f.price > pr) S.stats.hedgeWins++; fwdNote = ` (${fmt(d)} on contract at $${f.price.toFixed(2)})`;
        if (f.n < 1) S.forwards = S.forwards.filter(x => x !== f);
      }
      this.post(`Sold ${fmt(k)} ${SALE_NAMES[cls].toLowerCase()} to ${CHANNELS[c].short} at $${pr.toFixed(2)}/kg, ${Math.round(w)} kg`, [['cash', amt], ['livestock', -amt]], 'op:stock');
      this.pay(`Road trains to ${CHANNELS[c].short}: ${fmt(k)} head`, 'xFreight', fr);
      H[key] -= k; sold += k; S.stats.sold += k; S.stats.fySold[this.fyLabel()] = (S.stats.fySold[this.fyLabel()] || 0) + k;
      if (R) { R.sales.push({ cls, ch: c, n: k, w, pr, amt, fr }); R.items.push({ text: `Sold ${fmt(k)} ${SALE_NAMES[cls].toLowerCase()} to ${CHANNELS[c].short}: ${Math.round(w)} kg at $${pr.toFixed(2)}/kg${fwdNote}`, amt: amt - fr }); }
      // One load in four hundred rolls over.
      if (this.chance(Math.min(0.08, k / 160 / 400))) { const lost = Math.min(k, 60 + Math.floor(this.rand() * 100)); this.addLoss('livestock', 'transit', 'Road train rollover', `A trailer went over on the highway. ${lost} head were killed or had to be destroyed.`, lost * kg * pr, { acct: 'xLoss' }); }
    };
    one(inN, ch);
    if (outN > 0) {
      const alt = ch === 'export' ? (this.weight(cls) > 350 ? 'south' : 'hold') : ch === 'meatworks' ? 'south' : 'hold';
      if (alt === 'hold') { if (R) R.items.push({ text: `${fmt(outN)} ${SALE_NAMES[cls].toLowerCase()} were outside the ${CHANNELS[ch].short} weight window and went back to the paddock.` }); }
      else { if (R) R.items.push({ text: `${fmt(outN)} ${SALE_NAMES[cls].toLowerCase()} were over the boat's ${CHANNELS[ch].spec[1]} kg limit and went east instead.` }); one(outN, alt); }
      this.learn('quality');
    }
    this.learnAll(['price-taker', 'biological-assets', 'accrual-cash', 'freight-costs']);
    if (ch === 'export') this.learnAll(['exchange-rate', 'seasonality']);
    return sold;
  }
  deliverForwards(R, item) {
    const S = this.S, H = S.herd;
    // The boat's own month: contract steers the month's musters did not send are trucked from what is on hand.
    // Without a muster to draft them it takes a special gather, charged a head as any other special muster is.
    for (const f of S.forwards.filter(x => x.due === S.t && x.n > 0)) {
      if (this.exportShut()) break;
      const n = Math.min(f.n, H.steers2); if (n < 1) continue;
      const gather = n * 14 * S.macro.costIdx * (S.own.yards ? 0.6 : 1);
      this.pay(`Special muster of ${fmt(n)} contract steers for the boat`, 'xMuster', gather);
      const sold = this.sellClass('steers2', n, 'export', R);
      item(`${fmt(sold)} contract steers were gathered and trucked to the ${MONTHS_LONG[this.moy()]} boat${sold < n ? `; ${fmt(n - sold)} were outside the boat's weight window` : ''}`, -gather);
    }
    for (const f of S.forwards.slice()) {
      if (S.t <= f.due) continue;
      if (S.mods.lxBan > S.t) { item(`The suspension voided your contract for ${fmt(f.n)} steers. Nobody pays, nobody delivers.`); this.learn('sovereign-risk'); }
      else if (f.n > 0) { const spot = this.priceKg('export', 'steers2'), cost = f.n * (300 * Math.max(0, spot - f.price) + 28); this.pay(`Washout of ${fmt(f.n)} undelivered contract steers`, 'xOther', cost); item(`You couldn't fill a boat contract for ${fmt(f.n)} steers. The washout cost`, -cost); this.learn('contracts'); S.rep -= 1; }
      S.forwards = S.forwards.filter(x => x !== f);
    }
  }
  endOfMustering(R, item) {
    const S = this.S, H = S.herd; if (H.lastBrand && H.lastBrand.t > S.t - 6) return;
    const rate = this.brandingRate(); H.lastBrand = { t: S.t, rate, weaned: H.weaned };
    S.stats.bestBrand = Math.max(S.stats.bestBrand, rate); H.missed = H.calves;
    item(`Mustering is over for the year. ${fmt(H.weaned)} calves weaned: ${Math.round(rate * 100)} for every hundred breeders.${H.calves > H.yearBreeders * 0.1 ? ` About ${fmt(H.calves)} calves were missed and are still on their mothers.` : ''}`);
  }

  // ---------- Station perils: bores and grass fires ----------
  stationPerils(m, R, rain, item) {
    const S = this.S, t = S.t, ci = S.macro.costIdx;
    for (const p of this.active()) {
      const meta = this.meta(p.id);
      p.down = 0;
      const pFail = 1 - Math.pow(1 - (S.staff.boreRunner ? 0.011 : 0.03) * (S.own.solar ? 0.8 : 1), p.waters);
      if (this.chance(pFail)) {
        p.down = 1;
        const seen = S.staff.boreRunner || S.own.telemetry, hot = [8, 9, 10, 11, 0, 1].includes(m);
        this.addLoss('machinery', 'bore', `Bore down in ${meta.name}`, `A pump ${this.chance(0.5) ? 'engine seized' : 'column dropped down the hole'} on one of the waters in ${meta.name}. ${seen ? 'It was spotted on the bore run and the cattle were shifted to the next water.' : 'Nobody was checking the waters.'}`, (15000 + this.rand() * 30000) * ci, { acct: 'xRepairs' });
        if (!seen && hot && rain < 30) {
          const H = S.herd, n = Math.min(H.breeders - 500, Math.round(p.ae / Math.max(1, p.waters) / this.aePerHead() * (0.15 + this.rand() * 0.3)));
          if (n > 0) { H.breeders -= Math.round(n * 0.6); H.steers2 = Math.max(0, H.steers2 - Math.round(n * 0.2)); H.calves = Math.max(0, H.calves - Math.round(n * 0.2)); S.stats.perished += n; R.deaths += n;
            this.addLoss('livestock', 'perish', 'Cattle perished at a dry trough', `About ${n} head died of thirst around the failed bore in ${meta.name} before anyone found it.`, n * this.valueHead('breeders') * 0.8, { payLoss: false });
            this.news(`Cattle perished at a dry trough in ${meta.name}. A bore runner or water monitoring would have caught it.`); S.rep -= 3; this.learnAll(['risk-register', 'csr']); }
        }
      }
      // Grass fires in the late dry: lightning in the build-up, or a spark from the highway.
      if ([7, 8, 9, 10].includes(m) && p.feed > 50 && p.fireT < t - 6) {
        const land = this.land(p.id), fuel = p.feed / (this.wateredKm2(p) * 100 + 1);
        const odds = 0.028 * land.fire * clamp(fuel / 0.35, 0.3, 1.8) * (p.breaks > t - 10 ? 0.55 : 1) * (p.burnT > t - 10 ? 0.3 : 1) * (S.climate.enso === 'elnino' ? 1.25 : 1) * (S.mods.fireW || 1);
        if (this.chance(odds)) {
          const frac = (0.3 + this.rand() * 0.4) * (p.breaks > t - 10 ? 0.6 : 1), lost = p.feed * frac; p.feed -= lost; p.fireT = t; R.jobs.fire.push(p.id);
          this.addLoss('property', 'fire', `Grass fire in ${meta.name}`, `A fire ${m >= 9 ? 'lit by dry lightning' : 'that started near the highway'} burnt about ${Math.round(frac * 100)}% of the feed in ${meta.name}${p.breaks > t - 10 ? ' before it was pulled up on the graded breaks' : ''}. Fences and poly pipe need replacing. Grass is not insurable.`, meta.km2 * 55 * frac * ci, { cat: 0.02 });
          this.news(`Fire went through ${meta.name}, taking about ${Math.round(frac * 100)}% of the standing feed.`); this.learnAll(['risk-register', 'natural-capital']);
          if (frac > 0.5 && this.chance(0.4)) { const H = S.herd, n = Math.min(H.breeders - 500, 30 + Math.floor(this.rand() * 120)); if (n > 0) { H.breeders -= n; R.deaths += n; this.addLoss('livestock', 'fire', 'Cattle lost in the fire', `${n} breeders were caught against a fence by the fire front in ${meta.name}.`, n * this.valueHead('breeders'), { payLoss: false }); } }
        }
      }
    }
  }

  financeStep(m, R, item) {
    const S = this.S, M = S.macro;
    let int = 0;
    for (const l of S.loans.slice()) {
      const rate = this.loanRate(l), i = l.bal * rate / 1200;
      const pmt = l.io > S.t ? i : Math.min(l.bal + i, annuity(l.bal, rate, l.months));
      const princ = Math.max(0, pmt - i);
      this.post(`${l.name}: interest at ${rate.toFixed(2)}%`, [['xInt', i], ['cash', -i]], 'op:interest');
      if (princ > 0) this.post(`${l.name}: principal repayment`, [['loans', princ], ['cash', -princ]], 'fin:repay');
      l.bal -= princ; l.months--; int += i;
      if (l.bal < 1 || l.months <= 0) { S.loans = S.loans.filter(x => x !== l); this.news(`${l.name} is paid off.`); }
    }
    if (S.cash < 0) { const i = -S.cash * (M.cash + 4.25) / 1200; this.post(`Overdraft interest at ${(M.cash + 4.25).toFixed(2)}%`, [['xInt', i], ['cash', -i]], 'op:interest'); int += i; this.learn('working-capital'); }
    else if (S.cash > 0) { const i = S.cash * Math.max(0, M.cash - 2) / 1200; this.earn('Interest on cash balance', 'revInt', i, 'op:intrec'); }
    if (S.fmd > 0) { const i = S.fmd * Math.max(0, M.cash - 0.8) / 1200; S.fmd += i; this.post('Interest added to Farm Management Deposit', [['fmd', i], ['revInt', -i]]); if (S.fmdLog.length) S.fmdLog[S.fmdLog.length - 1].amt += i; }
    let dep = 0;
    for (const a of S.fixed) {
      const d = Math.min(a.cost / a.life / 12, a.cost - a.acc); if (d <= 0) continue;
      a.acc += d; dep += d;
      this.post(`Depreciation, ${a.name.toLowerCase()}`, [['xDep', d], [a.kind === 'mach' ? 'accMach' : 'accBld', -d]]);
    }
    if (dep > 0 && S.t > 0) this.learn('depreciation');
    R.interest = int; R.dep = dep;
  }

  revalueHerd(R) {
    const fv = this.herdValue(), cur = this.bal('livestock'), d = fv - cur;
    if (Math.abs(d) > 1) { this.post(d > 0 ? 'Livestock revalued to fair value (gain)' : 'Livestock revalued to fair value (loss)', [['livestock', d], ['revStock', -d]]); if (Math.abs(d) > 200000) this.learn('biological-assets'); }
    R.herdChange = d;
  }

  // The early burning trial: credits for cutting late dry-season fires with early burning on the scrub and spinifex country.
  carbonStep(item) {
    const S = this.S, burnt = this.active().filter(p => p.burnT > S.t - 6 && this.land(p.id).burnGain > 0), late = this.active().filter(p => p.fireT > S.t - 12 && this.land(p.id).burnGain > 0);
    const km2 = burnt.reduce((s, p) => s + this.meta(p.id).km2, 0) - late.reduce((s, p) => s + this.meta(p.id).km2, 0) * 0.5;
    const credits = Math.max(0, Math.round(km2 * 1.6));
    if (credits > 0) { const pr = 34 * S.macro.costIdx, amt = credits * pr; this.earn(`Sold ${fmt(credits)} carbon credits at $${pr.toFixed(0)}`, 'revOther', amt); item(`Early burning trial: ${fmt(credits)} credits issued for cooler, earlier fires`, amt); this.learn('carbon-markets'); }
    else item('The early burning trial earned no credits this year: no early burning was done, or late fires undid it.');
  }

  yearEnd(R, item) {
    const S = this.S, L = S.ledger;
    const is = this.incomeStatement();
    // Taxable income: the change in the herd's book value is not taxed until cattle are sold. FMDs shift income between years.
    const herdCh = this.bal('livestock') - (L.openStock || 0);
    let taxable = is.pbt - herdCh * 0.6 - (S.tax.fmdIn || 0) + (S.tax.fmdOut || 0);
    // How taxable income was reached from the profit, kept with the year so the annual report can show it.
    const work = { pbt: is.pbt, herdCh, herd: -herdCh * 0.6, fmdIn: S.tax.fmdIn || 0, fmdOut: S.tax.fmdOut || 0, writeOff: S.mods.writeOff ? S.mods.writeOff.amt : 0 };
    if (S.mods.writeOff) { taxable -= S.mods.writeOff.amt; S.mods.writeOff = null; }
    work.before = taxable;
    let used = 0;
    if (taxable < 0) { S.tax.lossCF += -taxable; taxable = 0; if (is.pbt < 0) this.learn('tax-losses'); }
    else { used = Math.min(S.tax.lossCF, taxable); S.tax.lossCF -= used; taxable -= used; if (used > 0) this.learn('tax-losses'); }
    const tax = Math.round(taxable * 0.25);
    if (tax > 0) { this.post(`Income tax expense for ${this.fyLabel()} at 25%`, [['xTax', tax], ['taxPay', -tax]]); S.tax.payable += tax; S.tax.dueT = S.t + 6; }
    S.tax.lastTaxable = taxable; S.tax.fmdIn = 0; S.tax.fmdOut = 0;
    const final = this.incomeStatement(), np = final.np;
    R.npBeforeClose = np; R.taxM = tax;
    if (S.investor && np > 0) S.investor.owed = np * S.investor.share;
    const lines = []; let net = 0;
    for (const a in ACCT) if (['R', 'X'].includes(ACCT[a][0]) && Math.abs(this.bal(a)) > 0.001) { lines.push([a, -this.bal(a)]); net += -this.bal(a); }
    lines.push(['retained', -net]);
    const snap = { fy: this.fyLabel(), is: final, cf: this.cashFlow(), bs: null, taxable, tax, used, taxWork: work, lossCF: S.tax.lossCF, nw: this.netWorthMarket(), ratios: this.ratios(final), sold: S.stats.fySold[this.fyLabel()] || 0, brand: S.herd.lastBrand ? S.herd.lastBrand.rate : null };
    this.post(`Closing entries for ${this.fyLabel()}: profit to retained earnings`, lines);
    snap.bs = this.balanceSheet();
    L.prev = snap; L.years.push(snap); L.cf = {}; L.openStock = this.bal('livestock');
    this.learnAll(['closing-entries', 'three-statements', 'double-entry']);
    S.ev.pending.push('annual');
    item(`${snap.fy} closed. Net profit after tax`, np);
  }
  ratios(is = this.incomeStatement()) {
    const am = this.assetsMarket(), nw = this.netWorthMarket();
    const ebit = is.pbt + (this.bal('xInt'));
    return { roa: ebit / am, roe: is.np / nw, eqr: nw / am, lvr: this.totalDebt() / this.landMarket(), margin: is.rev > 0 ? is.np / is.rev : 0 };
  }

  /** Emergency loans still being repaid. The bank grants at most EMERGENCY_MAX of them at a time. */
  emergencyLoans() { return this.S.loans.filter(l => String(l.id).startsWith('emerg')).length; }
  solvency(R, item) {
    const S = this.S, H = S.herd;
    if (S.cash < -S.odLimit) {
      // Say what the bank actually did: what it sold, whether it lent, or that there was nothing it could sell.
      const sold = [], roads = this.roadsOpen();
      if (roads) for (const cls of ['steers3', 'steers2', 'heifers2', 'steers1', 'heifers1', 'culls']) {
        if (S.cash >= -S.odLimit) break;
        const key = cls === 'culls' ? 'breeders' : cls, ch = cls === 'culls' || cls === 'steers3' ? 'meatworks' : 'south', net = this.netHead(ch, cls) * 0.9; if (net <= 0) continue;
        const n = Math.min(H[key] - (key === 'breeders' ? 2000 : 0), Math.ceil((-S.odLimit - S.cash) / net)); if (n < 1) continue;
        if (key === 'breeders' && H.inCalf) H.inCalf *= 1 - n / H.breeders;
        const amt = n * net; H[key] -= n; this.post(`Forced sale of ${fmt(n)} ${SALE_NAMES[cls].toLowerCase()}`, [['cash', amt], ['livestock', -amt]], 'op:stock');
        sold.push(`${fmt(n)} ${SALE_NAMES[cls].toLowerCase()}`);
      }
      this.spreadStock();
      const sales = sold.length ? `The bank forced the sale of ${sold.length > 1 ? sold.slice(0, -1).join(', ') + ' and ' + sold[sold.length - 1] : sold[0]}` : '';
      const nothing = roads ? 'There were no cattle left that the bank could sell quickly' : 'The roads are cut, so the bank could not sell any cattle';
      if (S.cash < -S.odLimit) {
        const amt = -S.odLimit - S.cash + 250000, had = this.emergencyLoans();
        if (this.equityRatio() > 0.4 && had < EMERGENCY_MAX) {
          S.loans.push({ id: 'emerg' + S.t, name: 'Emergency loan (3 yr)', bal: amt, margin: 6, months: 36, kind: 'term' }); this.post('Emergency loan from the bank', [['cash', amt], ['loans', -amt]], 'fin:draw');
          const left = EMERGENCY_MAX - had - 1;
          this.news(`The bank granted an emergency loan at a punishing rate. ${left > 0 ? 'It will do that once more at most.' : 'It will not grant another while these are being repaid.'}`);
          item(`You went past your overdraft limit. ${sales ? sales + ', and covered the rest with an emergency loan.' : nothing + ', and it covered the gap with an emergency loan.'} ${left > 0 ? 'It will grant one more at most.' : 'It will not grant another: next time it appoints receivers.'}`);
        } else {
          S.over = true; S.ended = 'receivership'; this.news(`Rural Bank has appointed receivers to ${S.farmName}.`);
          const why = had >= EMERGENCY_MAX ? `with ${had === 2 ? 'two' : had} emergency loans still unpaid the bank would not lend again` : 'with so little of the station still yours the bank would not lend more';
          item(`You went past your overdraft limit. ${sales ? sales + '. It was not enough, and' : nothing + ', and'} ${why}. It has appointed receivers.`);
        }
      } else item(`You went past your overdraft limit. ${sales} to bring you back inside it.`);
      S.rep -= 2; this.learnAll(['working-capital', 'covenants']); if (S.mods.drought > S.t) S.stats.droughtForced = true;
    }
    const eqr = this.equityRatio();
    // A station the receivers already have is not also warned about its covenant.
    if (S.over && S.ended === 'receivership') { /* nothing more to say */ }
    else if (eqr < 0.35 && !S.over) { S.over = true; S.ended = 'receivership'; this.news(`Rural Bank has appointed receivers to ${S.farmName}.`); item('Your share of the station fell below 35%, the floor in the loan covenant. The bank has appointed receivers.'); }
    else if (eqr < 0.5) { if (!S.ev.flags.covWarn || S.t - S.ev.flags.covWarn > 6) { S.ev.flags.covWarn = S.t; S.ev.pending.push('covenant'); } this.learn('covenants'); }
    S.rep = clamp(S.rep, 0, 100);
    // The receivers have the station: no more letters, visitors or bank warnings, and bills still open are theirs.
    if (S.over && S.ended === 'receivership') { S.ev.pending.length = 0; S.ins.queue.length = 0; }
  }

  snapshot(R) {
    const S = this.S, h = S.hist, ytd = this.profitYTD();
    const intM = R?.interest || 0, monthProfit = R ? R.profitM + (R.taxM || 0) : 0;
    h.push({ t: S.t, fy: this.fyLabel(), cash: S.cash, nw: this.netWorthMarket(), ytd, profit: monthProfit, int: intM, ebit: monthProfit + intM, fx: S.macro.fx, rate: S.macro.cash,
      beef: this.beefAUD(), boat: this.priceKg('export', 'steers2'), south: this.priceKg('south', 'steers2'), cow: this.priceKg('meatworks', 'culls'), diesel: this.dieselAUD(),
      head: this.head(), adq: S.herd.adq ?? 1, rain: S.climate.rain[S.climate.rain.length - 1] ?? 0 });
    if (h.length > 100) h.shift();
  }

  /** The six years are up: bills still waiting on a claim card are settled the cheaper way, so the appraisal counts them. */
  settleAtEnd(item) {
    const S = this.S;
    for (const c of S.ins.queue.slice()) {
      const lodge = c.covered && c.payout > 0.5, cost = (c.payLoss ? c.amount : 0) - (lodge ? c.payout : 0);
      this.settleClaim(c.id, lodge);
      item(`${c.title}: ${lodge ? `claimed on your ${c.policy} policy, which paid $${fmt(c.payout)}` : c.payLoss ? 'paid from the station account' : 'the loss is yours'}`, -cost);
    }
  }
  drawEvents(m, R) {
    const S = this.S, ctx = this;
    const due = S.ev.pending.splice(0);
    const elig = EVENTS.filter(e => !e.forced && !(e.once && S.ev.seen[e.id]) && !(S.ev.cooldown[e.id] > S.t) && (!e.when || e.when(ctx, m)));
    let n = 0;
    for (const e of elig.filter(e => e.scheduled)) { due.push(e.id); n++; }
    if (n === 0 && S.t > 0 && this.chance(0.6)) {
      const pool = elig.filter(e => !e.scheduled); const tw = pool.reduce((s, e) => s + (e.w || 1), 0);
      let r = this.rand() * tw; for (const e of pool) { r -= e.w || 1; if (r <= 0) { due.push(e.id); break; } }
    }
    for (const id of due) {
      const e = EVENTS.find(x => x.id === id); if (!e) continue;
      S.ev.seen[id] = (S.ev.seen[id] || 0) + 1; if (e.cool) S.ev.cooldown[id] = S.t + e.cool;
      if (e.fire) e.fire(ctx, m);
      R.events.push(id);
    }
    S.ev.open = R.events.slice();
  }
  resolveEvent(id, idx) {
    const e = EVENTS.find(x => x.id === id); if (!e) return null;
    const ch = e.choices ? e.choices(this)[idx] : null;
    let msg = null;
    if (ch && ch.act) msg = ch.act(this);
    this.learnAll(e.concepts); if (ch && ch.concepts) this.learnAll(ch.concepts);
    this.S.ev.open = (this.S.ev.open || []).filter(x => x !== id);
    return msg;
  }

  // Final appraisal at the end of the game, scored like a credit rating.
  // nw: score a different net worth with the same sum (the goal banner passes a twelve-month average, see ratingSoFar()).
  appraisal(o = {}) {
    const S = this.S, h0 = S.nw0 || 1, nw = o.nw ?? this.ownerNetWorth() + (S.ended === 'sold' ? (S.saleBonus || 0) : 0);
    const years = Math.max(1, S.t / 12), cagr = Math.pow(Math.max(0.01, nw / h0), 1 / years) - 1;
    const act = this.active(), country = act.reduce((s, p) => s + p.cond * this.meta(p.id).km2, 0) / act.reduce((s, p) => s + this.meta(p.id).km2, 0);
    const learned = Object.keys(S.concepts).length, total = Object.keys(CONCEPTS).length;
    let pts = clamp((cagr * 100 + 2) * 6, 0, 60) + clamp((country - 50) * 0.7, 0, 20) + clamp((S.rep - 40) * 0.35, 0, 15) + learned / total * 10;
    if (S.ended === 'receivership') pts = Math.min(pts, 8);
    const grade = pts >= 80 ? 'AAA' : pts >= 70 ? 'AA' : pts >= 60 ? 'A' : pts >= 50 ? 'BBB' : pts >= 40 ? 'BB' : pts >= 30 ? 'B' : pts >= 15 ? 'CCC' : 'D';
    return { nw, cagr, soil: country, country, rep: S.rep, learned, total, pts: Math.round(pts), grade, months: S.t };
  }
}

Object.assign(Game.prototype, InsuranceMethods);
/**
 * The bank's rating while the game is still running. Net worth has a season in it: cattle lose weight through the
 * dry, wages go out all year and the calves are only counted in January, so the month's own figure reads low every
 * October and high every March whatever the manager did. The running rating therefore scores the average of the
 * last twelve months, and gives no letter until there is a full year to average. The final appraisal is taken in
 * March, the month the game started, so it needs no such care. A read-out: it changes nothing.
 */
Game.prototype.ratingSoFar = function () {
  const S = this.S, share = S.investor ? 1 - S.investor.share : 1, h = S.hist.slice(-12);
  if (S.over || h.length < 12) return { ...this.appraisal(), rated: !!S.over };
  return { ...this.appraisal({ nw: h.reduce((s, x) => s + x.nw, 0) / h.length * share }), nwNow: this.ownerNetWorth(), rated: true };
};
export { GAME_MONTHS, PX_BASE, EAT, SAFE_USE, clamp };
