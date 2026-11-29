// Simulation engine: weather, crops, livestock, markets, macro, finance, staff, shop and a
// double-entry ledger. State lives in plain JSON (this.S) so the game can be saved.
import { CROPS, GRAINS, PADDOCKS, STAFF, CASUAL_WAGE, INVEST, CONCEPTS, RAIN_MEAN, MONTHS, MONTHS_LONG } from './data.js';
import { EVENTS, SCHED } from './events.js';
import { InsuranceMethods, defaultIns, migrate } from './insure.js';

export const ACCT = {
  cash: ['A', 'Cash at bank'], fmd: ['A', 'Farm Management Deposits'], grain: ['A', 'Grain inventory'],
  livestock: ['A', 'Livestock (biological assets)'], growing: ['A', 'Growing crops, at cost'], prepaid: ['A', 'Prepaid insurance'], mach: ['A', 'Machinery and plant, at cost'],
  accMach: ['A', 'Less accumulated depreciation'], bld: ['A', 'Buildings and improvements, at cost'],
  accBld: ['A', 'Less accumulated depreciation'], land: ['A', 'Land, at cost'], recv: ['A', 'Trade receivables'],
  loans: ['L', 'Bank loans'], taxPay: ['L', 'Income tax payable'],
  capital: ['E', 'Share capital'], retained: ['E', 'Retained earnings'], invEq: ['E', 'Investor capital'],
  revCrop: ['R', 'Crop production at fair value'], revMkt: ['R', 'Grain marketing gain (loss)'], revWool: ['R', 'Wool sales'],
  revStock: ['R', 'Livestock natural increase and value change'], revShop: ['R', 'Farm shop sales'],
  revGrow: ['R', 'Growing crops carried forward, less reversal'], revIns: ['R', 'Insurance recoveries'], revInt: ['R', 'Interest received'], revOther: ['R', 'Other income'],
  xSeed: ['X', 'Seed, chemicals and fuel'], xFert: ['X', 'Fertiliser'], xContract: ['X', 'Contract harvesting'],
  xWages: ['X', 'Wages and salaries'], xIns: ['X', 'Insurance premiums'], xStock: ['X', 'Shearing and animal health'],
  xFeed: ['X', 'Supplementary feed'], xFreight: ['X', 'Grain storage and handling'], xShop: ['X', 'Shop cost of goods sold'],
  xMkt: ['X', 'Marketing'], xDep: ['X', 'Depreciation'], xInt: ['X', 'Interest expense'], xOver: ['X', 'Rates, power and admin'],
  xRepairs: ['X', 'Repairs and maintenance'], xLease: ['X', 'Lease rent'], xOther: ['X', 'Other costs and losses'],
  xWrite: ['X', 'Inventory write-downs'], xLoss: ['X', 'Losses from fire, storm and accidents'], xYard: ['X', 'Homestead and yard upgrades'], xTax: ['X', 'Income tax expense'],
};
export const CF_LABELS = {
  'op:receipts': 'Receipts from customers', 'op:ins': 'Insurance recoveries received', 'op:payments': 'Payments to suppliers and staff',
  'op:interest': 'Interest paid', 'op:intrec': 'Interest received', 'op:tax': 'Income tax paid', 'op:stock': 'Livestock sales and purchases',
  'inv:assets': 'Purchase of property, plant and equipment', 'inv:fmd': 'Farm Management Deposits (net)',
  'fin:draw': 'Loan drawdowns', 'fin:repay': 'Loan principal repaid', 'fin:equity': 'Investor capital received', 'fin:dist': 'Distributions to investor',
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const annuity = (pv, ratePct, n) => { const r = ratePct / 1200; if (n <= 0) return pv; if (r === 0) return pv / n; return pv * r / (1 - Math.pow(1 + r, -n)); };
export function npv(ratePct, cost, benefit, life) { const r = ratePct / 100; let v = -cost; for (let y = 1; y <= life; y++) v += benefit / Math.pow(1 + r, y); return v; }
export function irr(cost, benefit, life) { let lo = -0.99, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; let v = -cost; for (let y = 1; y <= life; y++) v += benefit / Math.pow(1 + m, y); if (v > 0) lo = m; else hi = m; } return (lo + hi) / 2 * 100; }

const GAME_MONTHS = 60;
const PX_BASE = { wheat: 240, barley: 205, canola: 480, sorghum: 212, wool: 6.1, lamb: 102, urea: 505 };
const PX_SIG = { wheat: 0.045, barley: 0.05, canola: 0.05, sorghum: 0.05, wool: 0.045, lamb: 0.05, urea: 0.06 };
const HARVEST_MONTH = { wheat: 10, barley: 9, canola: 9, sorghum: 2 };

export function newState(seed, farmName) {
  const S = {
    v: 2, seed, rng: seed | 0, t: 0, farmName: farmName || 'Kurrajong Downs', over: false, ended: null,
    cash: 0, odLimit: 650000, loans: [], fmd: 0, fmdLog: [],
    tax: { payable: 0, lossCF: 0, dueT: null, lastTaxable: 0 },
    macro: { cash: 3.6, infl: 3.1, gap: 0.2, conf: 101, fx: 0.66, landIdx: 3600, costIdx: 1, wageIdx: 1, lastMove: 0 },
    px: {}, climate: { enso: 'neutral', forecast: null, rain: [40, 40, 48, 50, 52, 55, 50], station: [42, 37, 50, 47, 55, 52, 49], dam: 0.62 },
    paddocks: PADDOCKS.map(p => ({ id: p.id, owned: !p.neighbour, leased: false, use: 'pasture', crop: null, order: null,
      soil: 55, moisture: 20, last: [], estab: 0, sinceHarvest: 99 })),
    flock: { ewes: 1600, lambs: 0, lambAge: 0, target: 1600, mulesFree: false, cond: 1 },
    silo: { cap: 600, wheat: { t: 0, v: 0, prem: 0 }, barley: { t: 0, v: 0, prem: 0 }, canola: { t: 0, v: 0, prem: 0 }, sorghum: { t: 0, v: 0, prem: 0 } },
    forwards: [], fwdId: 1,
    staff: { farmhand: 1, agronomist: 0, manager: 0, casual: 0, morale: 70, training: false, injuredUntil: -1, vacancyUntil: -1, lastReview: 0 },
    shop: { price: 6.5, mkt: 1500, aware: 12, hist: [], incentive: 'salary', rival: false, viral: 0, cap: 4200, lost: 0 },
    own: { header: false, silos: false, solar: false, shop: false, precision: false, shelter: false },
    fixed: [], rep: 55, ins: defaultIns(), ach: {}, newAch: [], visited: {}, tut: { on: true, i: 0, tips: {}, tour: false },
    stats: { harvests: 0, fyT: {}, lambsSold: 0, maxBags: 0, hedgeWins: 0, droughtSurvived: false, droughtForced: false, inDrought: false },
    cos: { active: { roof: 'galv', walls: 'white', ute: 'white', sign: 'classic' }, owned: {} }, harvestPolicy: { wheat: 'store', barley: 'store', canola: 'store', sorghum: 'store' },
    ledger: { bal: {}, cf: {}, journal: [], prev: null, years: [] },
    ev: { pending: [], seen: {}, flags: {}, cooldown: {} },
    concepts: {}, newConcepts: [], hist: [], news: [], mods: {}, investor: null, carbon: null, insRate: 0.027,
    fixedRate: null, kellyLease: null, notes: [],
  };
  for (const k in PX_BASE) S.px[k] = { base: PX_BASE[k], shock: 0 };
  // Opening paddock situation (March): one summer crop nearly ready, two stubble paddocks, the rest under pasture.
  const P = id => S.paddocks.find(p => p.id === id);
  P('redgum').use = 'crop'; P('redgum').crop = { type: 'sorghum', n: 60, ins: 'none', sownT: -5, stage: 0.6, rain: 200, moist0: 50, sowF: 1, damage: 1, rotF: 1, insY: 0, insPrice: 0, costs: 0 };
  P('redgum').last = ['wheat'];
  P('windmill').use = 'fallow'; P('windmill').last = ['wheat', 'canola']; P('windmill').moisture = 45; P('windmill').sinceHarvest = 3;
  P('back').use = 'fallow'; P('back').last = ['barley', 'wheat']; P('back').moisture = 40; P('back').sinceHarvest = 4;
  P('creek').use = 'fallow'; P('creek').last = ['wheat']; P('creek').moisture = 55; P('creek').soil = 62; P('creek').sinceHarvest = 4;
  P('tophill').soil = 58; P('stony').soil = 50; P('kelly').soil = 48;
  return S;
}

export class Game {
  constructor(S) { this.S = migrate(S); this.report = null; }
  static create(seed, name) {
    const g = new Game(newState(seed, name));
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

  // ---------- Calendar ----------
  get t() { return this.S.t; }
  moy(t = this.S.t) { return (((2 + t) % 12) + 12) % 12; }
  year(t = this.S.t) { return 2027 + Math.floor((2 + t) / 12); }
  label(t = this.S.t) { return `${MONTHS[this.moy(t)]} ${this.year(t)}`; }
  longLabel(t = this.S.t) { return `${MONTHS_LONG[this.moy(t)]} ${this.year(t)}`; }
  fyLabel(t = this.S.t) { const m = this.moy(t), y = this.year(t); return 'FY' + String((m >= 6 ? y + 1 : y) % 100).padStart(2, '0'); }
  get monthsLeft() { return this.gameMonths - this.S.t; }
  get gameMonths() { return GAME_MONTHS; }

  // ---------- Concepts ----------
  learn(id) { if (!CONCEPTS[id]) { console.warn('unknown concept', id); return; } if (!this.S.concepts[id]) { this.S.concepts[id] = this.S.t; this.S.newConcepts.push(id); } }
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
  // Convenience: pay an expense in cash, or receive revenue in cash.
  pay(desc, x, amt, cf = 'op:payments') { if (amt > 0.5) this.post(desc, [[x, amt], ['cash', -amt]], cf); }
  earn(desc, r, amt, cf = 'op:receipts') { if (amt > 0.5) this.post(desc, [['cash', amt], [r, -amt]], cf); }

  openingBooks() {
    const S = this.S;
    S.fixed = [
      { id: 'plant', name: 'Tractor, seeder, sprayer and ute', kind: 'mach', cost: 820000, acc: 440000, life: 12 },
      { id: 'sheds', name: 'Homestead, sheds, woolshed and small silos', kind: 'bld', cost: 650000, acc: 310000, life: 40 },
    ];
    const ownedHa = this.ownedHa();
    const landCost = ownedHa * 1450;
    const lv = this.flockValue();
    S.loans.push({ id: 'mortgage', name: 'Rural mortgage (variable)', bal: 1650000, margin: 2.55, months: 180, kind: 'mortgage' });
    // Insurance for the current policy year (July to June) was paid last July: four months remain prepaid.
    let pre = 0; for (const k of ['property', 'liability']) { const P = S.ins.pol[k], q = this.quote(k); P.paid = q; P.prepaid = q * 4 / 12; pre += P.prepaid; }
    const lines = [['cash', 240000], ['prepaid', pre], ['mach', 820000], ['accMach', -440000], ['bld', 650000], ['accBld', -310000], ['land', landCost], ['livestock', lv], ['loans', -1650000]];
    const equity = lines.reduce((s, [, v]) => s + v, 0);
    lines.push(['capital', -1000000], ['retained', -(equity - 1000000)]);
    this.post('Opening balances brought forward', lines);
    S.ledger.cf = {};
    S.ledger.journal = [{ t: 0, d: 'Opening balances brought forward', l: lines }];
    this.snapshot();
  }

  // ---------- Prices ----------
  usd(k) { const p = this.S.px[k]; return p.base * (1 + p.shock); }
  basis(c, m = this.moy()) {
    const winterHarvest = [9, 10, 11, 0].includes(m) && c !== 'sorghum';
    const summerHarvest = [2, 3, 4].includes(m) && c === 'sorghum';
    return (winterHarvest || summerHarvest ? 13 : 0) + (this.S.mods.portStrike > this.S.t ? 26 : 0);
  }
  price(c, m) { // AUD per tonne at the farm gate
    let p = this.usd(c) / this.S.macro.fx - 32 - this.basis(c, m);
    if (c === 'barley' && this.S.mods.barleyTariff > this.S.t) p *= 0.8;
    return Math.max(60, p);
  }
  woolPrice() { return this.usd('wool') / this.S.macro.fx * (this.S.flock.mulesFree ? 1.12 : 1); }
  lambPrice() { return this.usd('lamb') / this.S.macro.fx * (1 + (this.S.mods.lambDemand || 0)); }
  ewePrice() { return this.lambPrice() * 1.06; }
  nPrice() { return (this.usd('urea') / this.S.macro.fx) / 460 + 0.1; }
  ageFactor() { const a = this.S.flock.lambAge; return clamp(0.35 + a * 0.11, 0.35, 1); }
  flockValue() { const f = this.S.flock; return (f.ewes * this.ewePrice() + f.lambs * this.lambPrice() * this.ageFactor()) * 0.96; }
  dse() { const f = this.S.flock; return f.ewes * 1.5 + f.lambs * (f.lambAge < 3 ? 0.4 : 0.8); }

  // ---------- Paddocks ----------
  pad(id) { return this.S.paddocks.find(p => p.id === id); }
  meta(id) { return PADDOCKS.find(p => p.id === id); }
  active() { return this.S.paddocks.filter(p => p.owned || p.leased); }
  ownedHa() { return this.S.paddocks.filter(p => p.owned).reduce((s, p) => s + this.meta(p.id).ha, 0); }
  farmedHa() { return this.active().reduce((s, p) => s + this.meta(p.id).ha, 0); }
  canSow(c, m = this.moy()) { return CROPS[c].sow.includes(m); }
  sowF(c, m = this.moy()) { const i = CROPS[c].sow.indexOf(m); return [1, 0.96, 0.88][i] ?? 0.85; }
  rotF(p, c) {
    const last = p.last[0], prev = p.last[1], cr = CROPS[c];
    if (p.use === 'pasture' || last === 'pasture') return 1.1;
    if (!last) return 1;
    if (c === 'canola' && last === 'canola') return 0.8;
    if (cr.cereal && last === 'canola') return 1.12;
    if (cr.cereal && CROPS[last]?.cereal) return CROPS[prev]?.cereal ? 0.85 : 0.92;
    return 1;
  }
  nFactor(soil, n, W) { return 1 - 0.55 * Math.exp(-0.028 * (soil * 0.4 + n * Math.min(1, W))); }
  waterFactor(W) { return Math.min(1.12, (1 - Math.exp(-1.8 * W)) / (1 - Math.exp(-1.8))); }
  ensoW() { const f = this.S.climate.forecast; if (!f) return 1; return 1 - 0.3 * f.el + 0.25 * f.la; }
  expYield(p, c, n, W = 1, m = this.moy()) {
    const cr = CROPS[c], meta = this.meta(p.id);
    const sf = meta.fert * (0.85 + p.soil / 100 * 0.3);
    return cr.yPot * this.waterFactor(W) * this.nFactor(p.soil, n, W) * sf * this.rotF(p, c) * (this.canSow(c, m) ? this.sowF(c, m) : 1)
      * (this.S.staff.agronomist ? 1.04 : 1) * (this.S.own.precision ? 1.02 : 1);
  }
  cropCost(c) { return CROPS[c].cost * this.S.macro.costIdx * (this.S.own.precision ? 0.94 : 1); }
  harvestCostHa() { return this.S.own.header ? 35 * this.S.macro.costIdx : 85 * this.S.macro.costIdx; }
  // Gross margin per hectare at a given nitrogen rate, using the expected price at harvest.
  gm(p, c, n, W = this.ensoW()) {
    const y = this.expYield(p, c, n, W);
    const pr = this.price(c, HARVEST_MONTH[c]);
    return y * pr - this.cropCost(c) - n * this.nPrice() * (this.S.own.precision ? 0.94 : 1) - this.harvestCostHa();
  }
  optimalN(p, c) { let best = 0, bv = -1e9; for (let n = 0; n <= 160; n += 5) { const v = this.gm(p, c, n); if (v > bv) { bv = v; best = n; } } return best; }
  breakEvenYield(c, n) { const pr = this.price(c, HARVEST_MONTH[c]); return (this.cropCost(c) + n * this.nPrice() + this.harvestCostHa()) / pr; }
  insPremium(p, c, n, kind) {
    const ha = this.meta(p.id).ha, ey = this.expYield(p, c, n, 1), pr = this.price(c, HARVEST_MONTH[c]);
    if (kind === 'mpci') return 0.7 * ey * ha * pr * this.S.insRate;
    if (kind === 'hail') return ey * ha * pr * 0.016;
    return 0;
  }

  // ---------- Read-outs for the interface ----------
  estYieldNow(p) {
    const c = p.crop, cr = CROPS[c.type], meta = this.meta(p.id);
    let remain = 0; const left = Math.max(0, Math.round((1 - c.stage) * cr.grow));
    for (let i = 1; i <= left; i++) remain += RAIN_MEAN[(this.moy() + i - 1) % 12] * this.ensoW();
    const W = (c.rain + c.moist0 + remain) / cr.water;
    return { y: cr.yPot * this.waterFactor(W) * this.nFactor(p.soil, c.n, W) * meta.fert * (0.85 + p.soil / 100 * 0.3) * c.rotF * c.sowF * c.damage * (this.S.staff.agronomist ? 1.04 : 1) * (this.S.own.precision ? 1.02 : 1), W, left };
  }
  pastureNow() {
    const m = this.moy(), growth = [0.55, 0.55, 0.75, 0.8, 0.7, 0.55, 0.55, 0.7, 1.25, 1.4, 1.15, 0.7][m];
    const rr = this.S.climate.rain.slice(-3), r3 = rr.reduce((a, b) => a + b, 0), m3 = [1, 2, 3].reduce((s, i) => s + RAIN_MEAN[(m - i + 12) % 12], 0);
    const rf = Math.pow(clamp(r3 / m3, 0.25, 1.4), 0.8); let cap = 0;
    for (const p of this.active()) { const ha = this.meta(p.id).ha; if (p.use === 'pasture') cap += ha * 7 * growth * rf * (0.7 + p.soil / 100 * 0.6) * (p.estab > 0 ? 0.3 : 1); else if (!p.crop && p.sinceHarvest < 5) cap += ha * 1.8 * rf; }
    return { cap, demand: this.dse() };
  }
  labourNow() {
    const S = this.S, m = this.moy(), st = S.staff;
    const sowHa = S.paddocks.filter(p => p.order).reduce((s, p) => s + this.meta(p.id).ha, 0);
    const inGround = S.paddocks.filter(p => p.crop).reduce((s, p) => s + this.meta(p.id).ha, 0);
    const toHarvest = S.paddocks.filter(p => p.crop && p.crop.stage + 1 / CROPS[p.crop.type].grow >= 0.999).reduce((s, p) => s + this.meta(p.id).ha, 0);
    const need = 0.4 + S.flock.ewes / 1000 * 0.22 + sowHa / 750 + inGround / 4000 + toHarvest * (S.own.header ? 1 / 700 : 1 / 2600) + (m === 7 ? S.flock.ewes / 1000 * 0.45 : 0) + (m === 8 ? 0.25 : 0) + (S.flock.mulesFree && [10, 11, 0, 1].includes(m) ? 0.18 : 0);
    const fh = st.injuredUntil >= S.t ? Math.max(0, st.farmhand - 1) : st.farmhand;
    return { need, supply: 1 + fh * (0.75 + st.morale / 100 * 0.4) + st.casual * 0.9 };
  }
  expectedTonnes(c) { return this.S.paddocks.filter(p => p.crop && p.crop.type === c).reduce((s, p) => s + this.estYieldNow(p).y * this.meta(p.id).ha, 0) + this.S.paddocks.filter(p => p.order && p.order.crop === c).reduce((s, p) => s + this.expYield(p, c, p.order.n, this.ensoW()) * this.meta(p.id).ha, 0); }

  // ---------- Player actions ----------
  orderSow(id, c, n, ins) {
    const p = this.pad(id); if (!p || p.crop || !(p.owned || p.leased)) return 'This paddock is not available.';
    if (!this.canSow(c)) return `${CROPS[c].name} can't be sown in ${MONTHS_LONG[this.moy()]}.`;
    p.order = { kind: 'sow', crop: c, n, ins };
    this.learnAll(['diminishing-returns', 'opportunity-cost', 'gross-margin']);
    if (this.meta(id).fert < 0.85) this.learn('comparative-advantage');
    if (ins !== 'none') this.learn('insurance');
    if (ins === 'mpci') this.learn('moral-hazard');
    return null;
  }
  orderPasture(id) { const p = this.pad(id); if (p.crop) return 'Harvest the crop first.'; p.order = { kind: 'pasture' }; this.learn('comparative-advantage'); return null; }
  orderFallow(id) { const p = this.pad(id); if (p.crop) return 'Harvest the crop first.'; p.order = { kind: 'fallow' }; return null; }
  cancelOrder(id) { this.pad(id).order = null; }

  sellGrain(c, tonnes) {
    const s = this.S.silo[c]; tonnes = Math.min(tonnes, s.t); if (tonnes <= 0) return 0;
    const pr = this.price(c) + s.prem, proceeds = tonnes * pr, carry = s.v * tonnes / s.t;
    s.v -= carry; s.t -= tonnes; if (s.t < 0.01) { s.t = 0; s.v = 0; s.prem = 0; }
    this.post(`Sold ${Math.round(tonnes)} t ${c} from storage at $${pr.toFixed(0)}/t`, [['cash', proceeds], ['grain', -carry], ['revMkt', -(proceeds - carry)]], 'op:receipts');
    this.learnAll(['price-taker', 'seasonality']);
    return proceeds;
  }
  forwardPrice(c) { const due = this.nextHarvestT(c); const months = Math.max(1, due - this.S.t); return this.price(c, HARVEST_MONTH[c]) * (1 + 0.003 * months) - 6; }
  nextHarvestT(c) { const hm = HARVEST_MONTH[c]; let t = this.S.t + 1; while (this.moy(t) !== hm) t++; return t; }
  addForward(c, tonnes) {
    const due = this.nextHarvestT(c), price = this.forwardPrice(c);
    this.S.forwards.push({ id: this.S.fwdId++, crop: c, t: tonnes, price, due, made: this.S.t });
    this.learnAll(['hedging', 'contracts']);
    this.news(`You forward-sold ${tonnes} t of ${c} at $${price.toFixed(0)}/t for ${this.label(due)} delivery.`);
  }
  buyEwes(n) { const pr = this.ewePrice() * 1.04, cost = n * pr; this.S.flock.ewes += n; this.post(`Bought ${n} ewes at $${pr.toFixed(0)}`, [['livestock', cost], ['cash', -cost]], 'op:stock'); this.learnAll(['biological-assets']); }
  sellEwes(n) { const f = this.S.flock; n = Math.min(n, f.ewes); const pr = this.ewePrice() * 0.96, amt = n * pr; f.ewes -= n; this.post(`Sold ${n} ewes at $${pr.toFixed(0)}`, [['cash', amt], ['livestock', -amt]], 'op:stock'); this.learn('biological-assets'); }
  lambSalePrice() { const lc = this.S.mods.lambContract; return lc && lc.until > this.S.t ? lc.price : this.lambPrice() * 0.96; }
  sellLambs(n) { const f = this.S.flock; n = Math.min(n, f.lambs); if (n <= 0) return; const pr = this.lambSalePrice() * this.ageFactor(), amt = n * pr; f.lambs -= n; this.S.stats.lambsSold += n; this.post(`Sold ${n} lambs at $${pr.toFixed(0)}`, [['cash', amt], ['livestock', -amt]], 'op:stock'); this.learnAll(['biological-assets', 'accrual-cash']); }

  loanRate(l) { if (l.fixed && l.fixed.until > this.S.t) return l.fixed.rate; return this.S.macro.cash + l.margin; }
  totalDebt() { return this.S.loans.reduce((s, l) => s + l.bal, 0); }
  bankCheck(extraDebt, extraAssets = 0) {
    const nwm = this.netWorthMarket(), am = this.assetsMarket() + extraAssets;
    const eqr = nwm / (am + extraDebt);
    const lvr = (this.totalDebt() + extraDebt) / (this.landMarket());
    const ic = this.interestCover();
    const okE = eqr >= 0.5, okL = lvr <= 0.6, okI = ic === null || ic >= 1.5;
    return { eqr, lvr, ic, ok: okE && okL && okI, okE, okL, okI };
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
  hire(role) { if (role === 'farmhand') this.S.staff.farmhand++; else this.S.staff[role] = 1; this.pay(`Recruitment costs, ${STAFF[role].name.toLowerCase()}`, 'xWages', 1500); this.learnAll(['fixed-variable', 'labour-capacity']); }
  fire(role) { const s = this.S.staff; if (role === 'farmhand') { if (s.farmhand > 0) { s.farmhand--; s.morale -= 10; this.S.rep -= 1.5; this.pay('Redundancy payment', 'xWages', 11000); } } else s[role] = 0; this.learn('turnover'); }
  setCasual(n) { this.S.staff.casual = clamp(n, 0, 4); this.learn('casual-permanent'); }
  payBonus(amt) { this.pay('Staff bonus', 'xWages', amt); this.S.staff.morale = clamp(this.S.staff.morale + amt / 400, 0, 100); this.learn('morale'); }
  safetyTraining() { if (this.S.staff.training) return; this.S.staff.training = true; this.pay('Safety training and fatigue management plan', 'xOther', 6500); this.learn('whs'); this.S.rep += 1; }
  setShop(price, mkt) { this.S.shop.price = clamp(price, 2.5, 14); this.S.shop.mkt = clamp(mkt, 0, 12000); this.learnAll(['four-ps', 'elasticity', 'market-structure']); }
  croppedHa() { return this.active().filter(p => p.use !== 'pasture').reduce((s, p) => s + this.meta(p.id).ha, 0); }
  // Estimated yearly cash benefit for an investment, based on the farm as it stands.
  investBenefit(id) {
    const ha = this.croppedHa(), idx = this.S.macro.costIdx;
    if (id === 'header') return (50 * idx + 6) * ha - 9000;
    if (id === 'silos') return 3000 * 14 - 3000 * 1.5 * 4;
    if (id === 'solar') return 1650 * 12 * idx;
    if (id === 'precision') return ha * (0.06 * (400 * idx + 70 * this.nPrice()) + 0.02 * 1050);
    if (id === 'shelter') return 6000 + this.S.flock.ewes * 0.9 * this.lambPrice() * 0.05 * 0.2;
    if (id === 'shop') return 30000;
    return 0;
  }
  investCost(id) { const i = INVEST.find(x => x.id === id); return i.cost * (0.85 + 0.15 * this.S.macro.costIdx); }
  invest(id, financing) {
    const inv = INVEST.find(x => x.id === id); if (this.S.own[id]) return 'Already built.';
    const cost = this.investCost(id);
    if (financing === 'loan') { const chk = this.borrow(cost, id === 'silos' || id === 'shelter' ? 10 : 7, inv.name); if (!chk.ok) return 'The bank declined the loan.'; }
    else if (this.S.cash - cost < -this.S.odLimit) return 'Not enough cash or overdraft headroom.';
    this.S.own[id] = true;
    if (this.S.mods.writeOffWindow >= this.S.t) { this.S.mods.writeOff = { amt: (this.S.mods.writeOff?.amt || 0) + cost }; this.learn('fiscal-policy'); }
    const kind = ['header', 'precision'].includes(id) ? 'mach' : 'bld';
    this.S.fixed.push({ id, name: inv.name, kind, cost, acc: 0, life: inv.life });
    this.post(`Purchased ${inv.name.toLowerCase()}`, [[kind, cost], ['cash', -cost]], 'inv:assets');
    if (id === 'silos') this.S.silo.cap += 3000;
    if (id === 'shelter') this.S.rep += 4;
    this.learnAll(inv.concepts.concat(['capex-opex', 'depreciation']));
    return null;
  }

  // ---------- Statements ----------
  sumType(t) { let s = 0; for (const a in ACCT) if (ACCT[a][0] === t) s += this.bal(a); return s; }
  profitYTD() { return -(this.sumType('R') + this.sumType('X')); }
  bookAssets() { return this.sumType('A') - Math.min(0, this.bal('cash')); }
  bookEquity() { return -(this.sumType('E')) + this.profitYTD(); }
  landMarket() { return this.ownedHa() * this.S.macro.landIdx; }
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
    const ca = [['Cash at bank', Math.max(0, cash)], ['Farm Management Deposits', b('fmd')], ['Grain inventory', b('grain')], ['Growing crops, at cost', b('growing')], ['Prepaid insurance', b('prepaid')], ['Trade receivables', b('recv')]].filter(x => x[1] > 0.5);
    const nca = [['Livestock (biological assets)', b('livestock')], ['Machinery and plant (net)', b('mach') + b('accMach')], ['Buildings and improvements (net)', b('bld') + b('accBld')], ['Land, at cost', b('land')]];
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
    const S = this.S, m = this.moy(), t = S.t;
    const R = this.report = { t, m, items: [], news: [], jobs: { sow: [], harvest: [], pasture: [] }, weather: {}, cash0: S.cash, nw0: this.netWorthMarket(), profit0: this.profitYTD(), events: [], learned: [] };
    const item = (text, amt) => R.items.push({ text, amt });

    // Climate: ENSO for the coming winter is set each March.
    if (m === 6) this.insRenew(R);
    if (m === 2 && t > 0) this.setEnso();
    for (const s of (S.sched || []).filter(x => x.t <= t)) SCHED[s.type]?.(this, s);
    S.sched = (S.sched || []).filter(x => x.t > t);
    if (S.kellyLease && t >= S.kellyLease.until && !this.pad('kelly').crop) { const kp = this.pad('kelly'); kp.leased = false; S.kellyLease = null; this.news("Your lease on Kelly's Block has ended."); }
    if (m === 4) this.updateForecast();
    const enso = S.climate.enso;
    const rain = this.monthRain(m, enso);
    S.climate.rain.push(rain); if (S.climate.rain.length > 24) S.climate.rain.shift();
    S.climate.station.push(Math.round(rain * Math.exp(0.16 * this.gauss() - 0.0128))); if (S.climate.station.length > 24) S.climate.station.shift();
    this.rainSettle(m, R);
    R.weather.rain = rain; R.weather.mean = RAIN_MEAN[m];
    const r6 = S.climate.rain.slice(-6), mean6 = Array.from({ length: r6.length }, (_, i) => RAIN_MEAN[(m - r6.length + 1 + i + 12) % 12]);
    const dryness = r6.reduce((a, b) => a + b, 0) / mean6.reduce((a, b) => a + b, 0);
    R.weather.dryness = dryness;
    if (dryness < 0.55 && t > 4) { if (!(S.mods.drought > t)) this.news('The district is officially drought-declared after months of below-average rain.'); S.mods.drought = t + 3; S.stats.inDrought = true; }
    else if (S.stats.inDrought && !(S.mods.drought > t)) { if (!S.stats.droughtForced) S.stats.droughtSurvived = true; S.stats.inDrought = false; S.stats.droughtForced = false; this.news('The drought declaration has been lifted.'); }
    const evap = [0, 1, 11].includes(m) ? 0.09 : [5, 6, 7].includes(m) ? 0.02 : 0.05;
    S.climate.dam = clamp(S.climate.dam + rain / RAIN_MEAN[m] * 0.05 - evap, 0.03, 1);
    R.weather.frost = false; R.weather.hail = null; R.weather.storm = rain > RAIN_MEAN[m] * 1.8;

    this.macroStep(m);
    this.pricesStep();

    // Labour available this month.
    const st = S.staff;
    const sowHa = S.paddocks.filter(p => p.order).reduce((s, p) => s + this.meta(p.id).ha, 0);
    const inGround = S.paddocks.filter(p => p.crop).reduce((s, p) => s + this.meta(p.id).ha, 0);
    const toHarvest = S.paddocks.filter(p => p.crop && p.crop.stage >= 0.999).reduce((s, p) => s + this.meta(p.id).ha, 0);
    let need = 0.4 + S.flock.ewes / 1000 * 0.22 + sowHa / 750 + inGround / 4000 + toHarvest * (S.own.header ? 1 / 700 : 1 / 2600) + (m === 7 ? S.flock.ewes / 1000 * 0.45 : 0) + (m === 8 ? 0.25 : 0) + (S.flock.mulesFree && [10, 11, 0, 1].includes(m) ? 0.18 : 0);
    const fh = st.injuredUntil > t ? Math.max(0, st.farmhand - 1) : st.farmhand;
    let supply = 1 + fh * (0.75 + st.morale / 100 * 0.4) + st.casual * 0.9;
    R.labour = { need, supply };
    const strain = need / supply;
    if (strain > 1.02) this.learnAll(['labour-capacity', 'bottleneck']);

    // Orders: sowing, pasture establishment, fallow.
    let labourBudget = Math.max(0, supply - (need - sowHa / 750));
    for (const p of S.paddocks.filter(q => q.order)) {
      const o = p.order, meta = this.meta(p.id), ha = meta.ha;
      if (o.kind === 'sow') {
        const needP = ha / 750;
        if (labourBudget < needP * 0.6 && strain > 1.05) { item(`Not enough hands to sow ${meta.name}. It carries over to next month.`); this.learn('labour-capacity'); if (!this.canSow(o.crop, (m + 1) % 12)) { item(`The ${CROPS[o.crop].name.toLowerCase()} sowing window has closed for ${meta.name}.`); p.order = null; } continue; }
        labourBudget -= needP;
        const kgN = o.n * ha * (S.own.precision ? 0.94 : 1), pre = Math.min(S.mods.nPrepaid || 0, kgN); S.mods.nPrepaid = (S.mods.nPrepaid || 0) - pre;
        const seed = this.cropCost(o.crop) * ha, fert = (kgN - pre) * this.nPrice();
        this.pay(`Sowing ${meta.name}: seed, chemicals, fuel`, 'xSeed', seed);
        this.pay(`Sowing ${meta.name}: ${o.n} kg/ha nitrogen`, 'xFert', fert);
        const prem = this.insPremium(p, o.crop, o.n, o.ins);
        if (prem > 0) { this.pay(`${o.ins === 'mpci' ? 'Multi-peril' : 'Hail'} crop insurance, ${meta.name}`, 'xIns', prem); this.book('prem', o.ins, prem); }
        const ey = this.expYield(p, o.crop, o.n, 1);
        p.crop = { type: o.crop, n: o.n, ins: o.ins, sownT: t, stage: 0, rain: 0, moist0: p.moisture, sowF: this.sowF(o.crop), damage: 1, insPrice: this.price(o.crop, HARVEST_MONTH[o.crop]), insY: ey, rotF: this.rotF(p, o.crop), costs: seed + fert + prem };
        p.moisture = 0; p.use = 'crop'; p.order = null; p.estab = 0;
        R.jobs.sow.push(p.id);
        item(`Sowed ${meta.name} to ${CROPS[o.crop].name.toLowerCase()}`, -(seed + fert + prem));
      } else if (o.kind === 'pasture') {
        const cost = 165 * ha * S.macro.costIdx; this.pay(`Pasture establishment, ${meta.name}`, 'xSeed', cost);
        p.use = 'pasture'; p.estab = 3; p.order = null; R.jobs.pasture.push(p.id); item(`Sowed ${meta.name} down to pasture`, -cost);
      } else if (o.kind === 'fallow') { if (p.use === 'pasture') p.last.unshift('pasture'); p.use = 'fallow'; p.order = null; item(`${meta.name} is now fallow, storing moisture`); }
    }

    // Weather damage and crop growth.
    const frostP = [7, 8].includes(m) ? (enso === 'elnino' ? 0.32 : 0.18) : 0;
    const frostHit = this.chance(frostP);
    const hailP = [9, 10].includes(m) ? 0.1 : 0;
    const hailHit = this.chance(hailP);
    const standing = S.paddocks.filter(p => p.crop);
    if (hailHit && standing.length) {
      const p = this.pick(standing); const loss = 0.2 + this.rand() * 0.35; p.crop.damage *= 1 - loss; p.crop.hail = (p.crop.hail || 0) + loss;
      R.weather.hail = p.id; this.news(`Hail tore through ${this.meta(p.id).name}, stripping an estimated ${Math.round(loss * 100)}% of the crop.`); this.learn('insurance');
    }
    for (const p of standing) {
      const c = p.crop, cr = CROPS[c.type];
      if (c.stage >= 0.999 || c.sownT === this.S.t) continue;
      c.stage = Math.min(1, c.stage + 1 / cr.grow);
      c.rain += rain * ([11, 0, 1].includes(m) ? 0.75 : 1);
      if (frostHit && cr.frost > 0 && c.stage > 0.5 && c.stage < 0.9) {
        const loss = (0.06 + this.rand() * 0.22) * cr.frost * (this.meta(p.id).frostProne ? 1.6 : 0.6) * (S.staff.agronomist ? 0.7 : 1);
        c.damage *= 1 - loss; R.weather.frost = true; c.frostLoss = (c.frostLoss || 0) + loss;
      }
    }
    if (R.weather.frost) { this.news('A hard frost settled across the valley on flowering crops. Low-lying paddocks took the worst of it.'); this.learn('sunk-cost'); }
    if (frostHit && !R.weather.frost && [7, 8].includes(m)) R.weather.frost = true;

    // Harvest.
    const ready = S.paddocks.filter(p => p.crop && p.crop.stage >= 0.999 && p.crop.sownT < t);
    if (ready.length) {
      let late = false;
      if (!S.own.header) {
        late = this.chance(0.16 + (rain > RAIN_MEAN[m] * 1.3 ? 0.14 : 0) + (S.mods.contractorShort > t ? 0.35 : 0));
        if (late && !ready.some(p => p.crop.delayed)) { item('The harvest contractor is running late. Your crops wait another month in the paddock.'); this.learnAll(['make-buy', 'bottleneck']); ready.forEach(p => { p.crop.delayed = true; p.crop.damage *= 0.96; }); }
        else late = false;
      } else if (strain > 1.25 && this.chance(0.3)) { late = true; item('Not enough hands to run the header. Some harvest slips a month.'); ready.forEach(p => { p.crop.delayed = true; p.crop.damage *= 0.97; }); }
      if (!late) for (const p of ready) this.harvest(p, rain, m, R, item);
    }

    // Paddock soil and moisture.
    for (const p of this.active()) {
      if (!p.crop) p.sinceHarvest++;
      if (p.use === 'fallow' || (!p.crop && p.use !== 'pasture')) { p.moisture = clamp(p.moisture * 0.97 + rain * 0.22, 0, 110); p.soil -= p.sinceHarvest > 6 ? 0.15 : 0.05; }
      if (p.use === 'pasture') { p.soil += 0.33; if (p.estab > 0) p.estab--; }
      if (S.own.shelter) p.soil += 0.08;
      p.soil = clamp(p.soil, 10, 95);
    }

    this.livestockStep(m, R, item, rain, dryness, strain);
    if (S.own.shop && S.staff.manager && S.mods.shopClosed > t) item('The farm shop is closed for storm repairs.');
    else if (S.own.shop && S.staff.manager) this.shopStep(m, R, item);
    else if (S.own.shop && !S.staff.manager && m === 2) item('The farm shop sits closed without a manager.');
    this.perils(m, R, rain);

    // Staff costs, morale, safety.
    R.wages = 5500 + st.farmhand * STAFF.farmhand.wage * S.macro.wageIdx + st.agronomist * STAFF.agronomist.wage + st.manager * STAFF.manager.wage * S.macro.wageIdx + st.casual * CASUAL_WAGE * S.macro.wageIdx;
    this.pay('Wages and salaries (incl. super)', 'xWages', R.wages);
    if (st.casual) item(`${st.casual} casual${st.casual > 1 ? 's' : ''} worked this month`, -st.casual * CASUAL_WAGE * S.macro.wageIdx);
    st.morale = clamp(st.morale + (70 - st.morale) * 0.1 - 12 * Math.max(0, strain - 1) + (S.rep - 55) * 0.02, 0, 100);
    if (st.farmhand > 0 && st.injuredUntil < t) {
      const pInj = (0.008 + 0.2 * Math.max(0, strain - 1.05)) * (st.training ? 0.45 : 1);
      if (this.chance(pInj)) { st.injuredUntil = t + 2; S.ev.pending.push('injury'); this.learn('whs'); }
    }
    if (st.farmhand > 0 && st.morale < 38 && this.chance(0.14)) { st.farmhand--; st.morale = 55; this.news('Your farmhand has quit, worn down by the workload. Recruiting a replacement will take time.'); this.pay('Recruitment advertising', 'xWages', 3000); this.learnAll(['turnover', 'morale']); S.rep -= 1; }
    st.casual = 0;

    // Overheads.
    this.pay('Council rates, admin and accounting', 'xOver', 2400 * S.macro.costIdx);
    this.pay('Electricity', 'xOver', S.own.solar ? 250 : 1900 * S.macro.costIdx);
    this.pay('General repairs and maintenance', 'xRepairs', 2800 * S.macro.costIdx);
    this.insMonthly(m, R);
    if (S.kellyLease) this.pay("Lease rent, Kelly's Block", 'xLease', S.kellyLease.rent / 12);
    if (S.carbon && m === 5) this.carbonStep(item);

    // Grain storage.
    let stored = 0; for (const c of GRAINS) stored += S.silo[c].t;
    if (stored > 0) this.pay(`Storage, aeration and insurance on ${Math.round(stored)} t`, 'xFreight', stored * 1.5);
    for (const c of GRAINS) { const s = S.silo[c]; if (s.t > 0) { const nrv = s.t * (this.price(c) + s.prem); if (nrv < s.v - 1) { const w = s.v - nrv; s.v = nrv; this.post(`Write-down of ${c} inventory to net realisable value`, [['xWrite', w], ['grain', -w]]); this.learn('lcnrv'); item(`Stored ${c} written down to market value`, -w); } } }

    this.financeStep(m, R, item);

    // Forward contracts past their due month.
    for (const f of S.forwards.slice()) {
      if (t > f.due + 1) {
        const s = S.silo[f.crop]; const fromSilo = Math.min(s.t, f.t);
        if (fromSilo > 0) { const carry = s.v * fromSilo / s.t; s.v -= carry; s.t -= fromSilo; const pr = f.price * fromSilo; this.post(`Delivered ${Math.round(fromSilo)} t ${f.crop} from storage on forward contract`, [['cash', pr], ['grain', -carry], ['revMkt', -(pr - carry)]], 'op:receipts'); f.t -= fromSilo; }
        if (f.t > 0.5) { const spot = this.price(f.crop) + 8; const cost = f.t * (Math.max(0, spot - f.price) + 10); this.pay(`Washout of ${Math.round(f.t)} t undelivered ${f.crop} contract`, 'xOther', cost); item(`You couldn't deliver ${Math.round(f.t)} t on a forward contract. The washout cost`, -cost); this.learn('contracts'); }
        S.forwards = S.forwards.filter(x => x !== f);
      }
    }

    // Year end.
    if (m === 5) this.yearEnd(R, item);
    if (S.tax.dueT === t && S.tax.payable > 0) { const x = S.tax.payable; this.post('Income tax paid to the ATO', [['taxPay', x], ['cash', -x]], 'op:tax'); S.tax.payable = 0; item('Income tax paid', -x); }
    if (S.investor && m === 8 && S.investor.owed > 0) { const x = S.investor.owed; this.post('Distribution to investor', [['retained', x], ['cash', -x]], 'fin:dist'); S.investor.owed = 0; item('Profit share paid to your investor', -x); this.learn('debt-equity'); }

    // Market value of the flock.
    this.revalueFlock(R);
    this.solvency(R, item);
    R.profitM = (m === 5 ? R.npBeforeClose : this.profitYTD()) - R.profit0;
    this.snapshot(R);
    this.checkAch(R);
    this.drawEvents(m, R);

    if (S.cash < 0 && R.cash0 >= 0) this.learnAll(['working-capital']);
    S.t++;
    if (S.t >= this.gameMonths && !S.over) { S.over = true; S.ended = 'complete'; }
    R.cash1 = S.cash; R.nw1 = this.netWorthMarket();
    const LAB = { loans: 'Loan repayments and drawdowns', livestock: 'Livestock sales and purchases', grain: 'Grain sales', fmd: 'Farm Management Deposits', mach: 'Machinery purchases', bld: 'Buildings and improvements', land: 'Land', taxPay: 'Income tax', recv: 'Money from debtors', retained: 'Investor distribution', invEq: 'Investor capital' };
    const by = {};
    for (const e of S.ledger.journal) { if (e.t !== t || e.d.startsWith('Opening balances')) continue; const c = e.l.find(([a]) => a === 'cash'); if (!c) continue; const o = e.l.find(([a]) => a !== 'cash'); const k = LAB[o[0]] || ACCT[o[0]][1]; by[k] = (by[k] || 0) + c[1]; }
    R.cashBy = Object.entries(by).filter(([, v]) => Math.abs(v) > 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    R.learned = this.takeNewConcepts();
    R.closed = true;
    return R;
  }

  // This month's rain in mm. Its own method so a farm linked to a wider world (js/linked/) can take its weather from there.
  monthRain(m, enso) {
    const S = this.S, t = S.t;
    const ef = ([5, 6, 7, 8, 9, 10, 11].includes(m) ? { elnino: 0.62, lanina: 1.38, neutral: 1 } : [0, 1, 2].includes(m) ? { elnino: 0.85, lanina: 1.18, neutral: 1 } : { elnino: 0.9, lanina: 1.1, neutral: 1 })[enso];
    return Math.round(RAIN_MEAN[m] * ef * Math.exp(0.62 * this.gauss() - 0.19) * (S.mods.dryspell > t ? 0.45 : 1) * (S.mods.wetspell > t ? 1.7 : 1));
  }

  setEnso() {
    const S = this.S, prev = S.climate.enso; const r = this.rand();
    const tr = { neutral: [0.24, 0.24], elnino: [0.35, 0.1], lanina: [0.12, 0.4] }[prev];
    S.climate.enso = r < tr[0] ? 'elnino' : r < tr[0] + tr[1] ? 'lanina' : 'neutral';
    if (S.t === 0) S.climate.enso = 'neutral';
    const truth = S.climate.enso, noise = () => this.rand() * 0.2;
    const el = truth === 'elnino' ? 0.45 + noise() : 0.12 + noise() * 0.8, la = truth === 'lanina' ? 0.45 + noise() : 0.12 + noise() * 0.8;
    S.climate.forecast = { el: Math.min(el, 0.9), la: Math.min(la, 0.9), issued: S.t, sharp: false };
    S.insRate = 0.027;
    this.learnAll(['expected-value']);
  }
  updateForecast() {
    const S = this.S, truth = S.climate.enso;
    const el = truth === 'elnino' ? 0.7 + this.rand() * 0.2 : 0.06 + this.rand() * 0.12, la = truth === 'lanina' ? 0.7 + this.rand() * 0.2 : 0.06 + this.rand() * 0.12;
    S.climate.forecast = { el, la, issued: S.t, sharp: true };
    if (el > 0.6) { S.insRate = 0.042; this.news('The Bureau has declared an El Nino. Insurers have lifted multi-peril crop premiums by half.'); this.learn('adverse-selection'); }
    else if (la > 0.6) this.news('The Bureau has declared a La Nina. A wet winter and spring are likely.');
    else this.news('The Bureau says the Pacific is neutral. Expect a near-average season.');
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
    const grainIdx = (this.usd('wheat') / PX_BASE.wheat + this.usd('canola') / PX_BASE.canola + this.usd('wool') / PX_BASE.wool) / 3;
    const fxT = 0.665 + 0.028 * (M.cash - 3.6) + 0.07 * (grainIdx - 1);
    const fx0 = M.fx;
    M.fx = clamp(Math.exp(Math.log(M.fx) + 0.07 * (Math.log(fxT) - Math.log(M.fx)) + 0.021 * this.gauss() + (S.mods.fxShock && S.mods.fxShock.until > S.t ? S.mods.fxShock.d : 0)), 0.52, 0.85);
    if (Math.abs(M.fx - fx0) > 0.022) { this.news(`The Australian dollar ${M.fx > fx0 ? 'jumped' : 'slid'} to US${M.fx.toFixed(3)}, ${M.fx > fx0 ? 'trimming' : 'lifting'} local grain and wool prices.`); this.learn('exchange-rate'); }
    M.landIdx *= 1 + 0.0026 + 0.02 * (grainIdx - 1) / 12 - 0.0012 * (M.cash - 3.6) + 0.004 * this.gauss() - (S.mods.drought > S.t ? 0.002 : 0);
    if (m === 6 && S.t > 1) {
      const rise = Math.round((M.infl + 0.4 + this.rand() * 0.5) * 4) / 4;
      M.wageIdx *= 1 + rise / 100; this.news(`The annual wage review lifted award wages ${rise.toFixed(2)}% from 1 July.`);
      if (rise < M.infl) this.learn('real-nominal');
    }
  }
  pricesStep() {
    const S = this.S, common = this.gauss();
    for (const k in S.px) {
      const p = S.px[k], g = ['wheat', 'barley', 'canola', 'sorghum'].includes(k) ? 0.65 * common + 0.76 * this.gauss() : this.gauss();
      p.base = Math.exp(Math.log(p.base) + 0.07 * (Math.log(PX_BASE[k] * (S.mods['trend_' + k] || 1)) - Math.log(p.base)) + PX_SIG[k] * g);
      p.shock *= 0.9; if (Math.abs(p.shock) < 0.004) p.shock = 0;
    }
    if (S.mods.drought > S.t) S.px.lamb.shock = Math.min(S.px.lamb.shock, -0.06);
  }

  harvest(p, rain, m, R, item) {
    const S = this.S, c = p.crop, cr = CROPS[c.type], meta = this.meta(p.id), ha = meta.ha;
    const W = (c.rain + c.moist0) / cr.water;
    let y = cr.yPot * this.waterFactor(W) * this.nFactor(p.soil, c.n, W) * meta.fert * (0.85 + p.soil / 100 * 0.3) * c.rotF * c.sowF * c.damage
      * (S.staff.agronomist ? 1.04 : 1) * (S.own.precision ? 1.02 : 1) * (1 + 0.06 * this.gauss());
    if (W < 0.6 && c.n > 100) { y *= 0.93; R.items.push({ text: `${meta.name} hayed off: heavy nitrogen in a dry finish cost yield.` }); this.learn('limiting-factor'); }
    if (W < 0.7 && c.n > 70) this.learn('limiting-factor');
    y = Math.max(0.15, y);
    const tonnes = y * ha;
    const wet = c.delayed && rain > RAIN_MEAN[m] * 1.2;
    let grade = '', prem = 0;
    if (c.type === 'wheat') {
      const prot = 9.2 + c.n * 0.028 + (W < 0.65 ? 1.3 : 0) - (W > 1.25 ? (W - 1.25) * 3 : 0) + 0.4 * this.gauss();
      [grade, prem] = prot >= 13 ? ['APH', 42] : prot >= 11.5 ? ['H2', 18] : prot >= 10.5 ? ['APW', 0] : prot >= 9.5 ? ['ASW', -14] : ['Feed', -55];
      if (wet && this.chance(0.55)) { grade = 'Feed (weather damaged)'; prem = -55; }
      grade += `, ${prot.toFixed(1)}% protein`;
    } else if (c.type === 'barley') {
      const prot = 8.8 + c.n * 0.02 + (W < 0.65 ? 1 : 0) + 0.4 * this.gauss();
      [grade, prem] = prot >= 9 && prot <= 12 && !wet ? ['Malt 1', 32] : ['Feed', 0];
    } else if (c.type === 'canola') { [grade, prem] = W > 1 ? ['High oil', 12] : W < 0.65 ? ['Low oil', -10] : ['CAN1', 0]; }
    else grade = 'SOR1';
    this.learn('quality');
    const harvestCost = this.harvestCostHa() * ha;
    if (S.own.header) this.pay(`Header fuel and running costs, ${meta.name}`, 'xRepairs', harvestCost);
    else { this.pay(`Contract harvesting, ${meta.name}`, 'xContract', harvestCost); this.learn('make-buy'); }
    const price = this.price(c.type, m) + prem, fv = tonnes * price;
    this.post(`Harvested ${Math.round(tonnes)} t ${c.type} from ${meta.name} at fair value`, [['grain', fv], ['revCrop', -fv]]);
    this.learnAll(['biological-assets', 'price-taker']);
    S.stats.harvests++; S.stats.fyT[this.fyLabel()] = (S.stats.fyT[this.fyLabel()] || 0) + tonnes;
    // Deliver forward contracts first.
    let left = tonnes;
    for (const f of S.forwards.filter(x => x.crop === c.type && x.due <= S.t + 1)) {
      const d = Math.min(left, f.t); if (d <= 0) continue;
      const carry = d * price, cashIn = d * (f.price + prem);
      this.post(`Delivered ${Math.round(d)} t ${c.type} on forward contract at $${f.price.toFixed(0)}`, [['cash', cashIn], ['grain', -carry], ['revMkt', -(cashIn - carry)]], 'op:receipts');
      if (f.price > price - prem) S.stats.hedgeWins++;
      f.t -= d; left -= d; R.items.push({ text: `Forward contract: ${Math.round(d)} t delivered at $${f.price.toFixed(0)}/t ${f.price > price - prem ? 'beating' : 'below'} today's $${(price - prem).toFixed(0)}`, amt: cashIn });
      if (f.t < 0.5) S.forwards = S.forwards.filter(x => x !== f);
    }
    // Store or sell what remains.
    const free = S.silo.cap - GRAINS.reduce((s, k) => s + S.silo[k].t, 0);
    const store = S.harvestPolicy[c.type] === 'store' ? Math.min(left, Math.max(0, free)) : 0;
    const sell = left - store;
    if (store > 0) { const s = S.silo[c.type]; s.prem = (s.prem * s.t + prem * store) / (s.t + store); s.t += store; s.v += store * price; this.learn('holding-costs'); }
    if (sell > 0) { const amt = sell * price; this.post(`Sold ${Math.round(sell)} t ${c.type} at harvest`, [['cash', amt], ['grain', -amt]], 'op:receipts'); if (S.harvestPolicy[c.type] === 'store') this.learn('seasonality'); }
    // Insurance.
    let payout = 0;
    if (c.ins === 'mpci') { const cover = 0.7 * c.insY * ha * c.insPrice, actual = tonnes * c.insPrice; payout = Math.max(0, cover - actual); }
    else if (c.ins === 'hail' && c.hail) payout = c.insY * ha * c.insPrice * Math.min(0.9, c.hail) * 0.9;
    if (payout > 1) { this.book('paid', c.ins, payout); this.earn(`Crop insurance claim, ${meta.name}`, 'revIns', payout, 'op:ins'); R.items.push({ text: `Insurance paid out on ${meta.name}`, amt: payout }); this.learn('insurance'); }
    // Soil and rotation.
    p.soil -= cr.cereal ? 2.5 : 1.5; if (cr.cereal && CROPS[p.last[0]]?.cereal) p.soil -= 1; if (c.n > 110) p.soil -= 0.6;
    p.last.unshift(c.type); p.last.length = Math.min(p.last.length, 4);
    p.crop = null; p.use = 'fallow'; p.moisture = 5; p.sinceHarvest = 0;
    R.jobs.harvest.push(p.id);
    R.items.push({ text: `${meta.name}: ${Math.round(tonnes).toLocaleString()} t ${c.type} (${y.toFixed(2)} t/ha), ${grade}`, amt: fv });
    if (c.frostLoss > 0.15 || c.hail > 0.25) this.learn('sunk-cost');
    if (y < this.breakEvenYield(c.type, c.n)) this.learn('break-even');
    if (S.harvestPolicy[c.type] === 'sell' || sell > 0) this.learn('seasonality');
    p.lastHarvest = { t: S.t, type: c.type, y, grade, tonnes };
  }

  livestockStep(m, R, item, rain, dryness, strain) {
    const S = this.S, f = S.flock;
    const growth = [0.55, 0.55, 0.75, 0.8, 0.7, 0.55, 0.55, 0.7, 1.25, 1.4, 1.15, 0.7][m];
    const r3 = S.climate.rain.slice(-3).reduce((a, b) => a + b, 0), m3 = [0, 1, 2].reduce((s, i) => s + RAIN_MEAN[(m - i + 12) % 12], 0);
    const rf = Math.pow(clamp(r3 / m3, 0.25, 1.4), 0.8);
    let cap = 0;
    for (const p of this.active()) {
      const ha = this.meta(p.id).ha;
      if (p.use === 'pasture') cap += ha * 7 * growth * rf * (0.7 + p.soil / 100 * 0.6) * (p.estab > 0 ? 0.3 : 1);
      else if (!p.crop && p.sinceHarvest < 5) cap += ha * 1.8 * rf;
    }
    if (S.mods.burnt > S.t) cap *= 0.45;
    const demand = this.dse();
    const deficit = Math.max(0, demand - cap);
    R.pasture = { cap, demand };
    if (deficit > 0) {
      let tFeed = deficit * 0.011; const own = Math.min(S.silo.barley.t, tFeed);
      let cost = 0;
      if (own > 0) { const s = S.silo.barley, carry = s.v * own / s.t; s.t -= own; s.v -= carry; this.post(`Fed ${own.toFixed(0)} t of your own barley to sheep`, [['xFeed', carry], ['grain', -carry]]); cost += carry; this.learn('opportunity-cost'); tFeed -= own; }
      if (tFeed > 0) { const c2 = tFeed * (this.price('barley') + 60); this.pay(`Bought ${tFeed.toFixed(0)} t feed grain and hay`, 'xFeed', c2); cost += c2; }
      if (deficit > demand * 0.25) { for (const p of this.active()) if (p.use === 'pasture') p.soil -= 0.5; this.learn('natural-capital'); }
      if (cost > 4000) item(`Hand-feeding: pasture fed ${Math.round(cap / demand * 100)}% of the flock's needs`, -cost);
    }
    f.cond = clamp(f.cond + (deficit > demand * 0.3 ? -0.03 : 0.02), 0.82, 1);
    if (S.climate.dam < 0.15) { this.pay('Carting stock water', 'xFeed', 2600); item('The dam is nearly dry. You are carting water for stock.', -2600); }
    this.pay('Animal health and husbandry', 'xStock', f.ewes * 0.55 * S.macro.costIdx);
    if (f.mulesFree && [10, 11, 0, 1, 2].includes(m)) this.pay('Flystrike prevention (non-mulesed flock)', 'xStock', f.ewes * 1.2);
    // Deaths.
    const deaths = Math.round(f.ewes * 0.0035 * (deficit > demand * 0.3 ? 2 : 1));
    f.ewes -= deaths;
    if (f.lambs > 0) { f.lambAge++; f.lambs = Math.round(f.lambs * 0.995); }
    // Lambing.
    if (m === 7) {
      let rate = 0.95 * f.cond * (S.own.shelter ? 1.05 : 1) * (strain > 1.1 ? 0.93 : 1) * (S.mods.coldSnap === S.t ? (S.mods.coldSnapCover === S.t ? 0.97 : S.own.shelter ? 0.95 : 0.88) : 1);
      f.lambs = Math.round(f.ewes * rate); f.lambAge = 0;
      item(`Lambing: ${f.lambs.toLocaleString()} lambs on the ground (${Math.round(rate * 100)}%)`);
      this.learnAll(['biological-assets', 'accrual-cash']);
    }
    // Shearing.
    if (m === 8) {
      const kg = f.ewes * 5.6 * (S.mods.drought > S.t ? 0.93 : 1), pr = this.woolPrice(), amt = kg * pr;
      this.earn(`Wool clip: ${Math.round(kg).toLocaleString()} kg at $${pr.toFixed(2)}/kg`, 'revWool', amt);
      const shear = f.ewes * 9.5 * S.macro.costIdx; this.pay('Shearing contractor', 'xStock', shear);
      item(`Wool clip sold at auction: ${Math.round(kg / 1000)} t at $${pr.toFixed(2)}/kg greasy`, amt - shear);
      this.learnAll(['exchange-rate', 'price-taker']);
    }
    // Culling for age (February) and selling or retaining the lamb drop (April).
    if (m === 1) { const n = Math.round(f.ewes * 0.18); if (n > 0) { const pr = this.ewePrice() * 0.62, amt = n * pr; this.post(`Sold ${n} cull-for-age ewes`, [['cash', amt], ['livestock', -amt]], 'op:stock'); f.ewes -= n; item(`Sold ${n} older ewes as culls`, amt); } }
    if (m === 3 && f.lambs > 0) {
      const ewesLambs = Math.round(f.lambs * 0.48), keep = clamp(f.target - f.ewes, 0, ewesLambs);
      f.ewes += keep; f.lambs -= keep;
      const pr = this.lambSalePrice(), amt = f.lambs * pr;
      S.stats.lambsSold += f.lambs;
      if (f.lambs > 0) { this.post(`Sold ${f.lambs} remaining lambs as hoggets`, [['cash', amt], ['livestock', -amt]], 'op:stock'); item(`Kept ${keep} ewe lambs as replacements and sold ${f.lambs} hoggets`, amt); }
      f.lambs = 0;
    }
  }

  shopStep(m, R, item) {
    const S = this.S, sh = S.shop, M = S.macro;
    sh.aware = clamp(sh.aware * 0.88 + 9 * Math.log(1 + sh.mkt / 1500), 0, 100);
    const seas = [0.85, 0.9, 1, 1.02, 1.05, 1.1, 1.12, 1.05, 1, 1, 1.05, 1.35][m];
    let q = 2400 * (0.25 + sh.aware / 100) * (M.conf / 100) * seas * Math.pow(sh.price / 6, -1.7) * (0.85 + S.rep / 100 * 0.3) * (0.85 + S.staff.morale / 100 * 0.3) * (sh.rival ? 0.8 : 1) * (1 + sh.viral) * (sh.incentive === 'commission' ? 1.08 : sh.incentive === 'profit' ? 1.04 : 1) * Math.exp(0.07 * this.gauss());
    if (S.mods.priceWar > S.t) q *= 0.82;
    sh.viral *= 0.4;
    const sold = Math.round(Math.min(q, sh.cap)); sh.lost = Math.max(0, Math.round(q - sold));
    if (sh.lost > 200) { item(`The mill couldn't keep up: about ${sh.lost.toLocaleString()} bags of demand went unmet`); this.learn('word-of-mouth'); }
    const wheatT = sold * 1.33 / 1000;
    const s = S.silo.wheat; const own = Math.min(s.t, wheatT); let wheatCost = 0;
    if (own > 0) { const carry = s.v * own / s.t; s.t -= own; s.v -= carry; this.post('Wheat transferred from silo to the mill', [['xShop', carry], ['grain', -carry]]); wheatCost += carry; }
    if (wheatT - own > 0) { const c = (wheatT - own) * (this.price('wheat') + 40); this.pay('Wheat bought in for milling', 'xShop', c); wheatCost += c; }
    const rev = sold * sh.price;
    const mill = sold * 1.35 * M.costIdx * (sh.incentive === 'profit' ? 0.92 : 1) + rev * 0.015;
    this.earn(`Farm shop sales: ${sold.toLocaleString()} bags at $${sh.price.toFixed(2)}`, 'revShop', rev);
    this.pay('Milling, packaging and card fees', 'xShop', mill);
    if (sh.mkt > 0) this.pay('Shop marketing and promotion', 'xMkt', sh.mkt);
    let bonus = 0;
    if (sh.incentive === 'commission') bonus = rev * 0.05; else if (sh.incentive === 'profit') bonus = Math.max(0, rev - mill - wheatCost - sh.mkt - STAFF.manager.wage) * 0.12;
    if (bonus > 0) this.pay('Shop manager incentive pay', 'xWages', bonus);
    const profit = rev - mill - wheatCost - sh.mkt - STAFF.manager.wage * M.wageIdx - bonus;
    sh.hist.push({ t: S.t, p: sh.price, q: sold, d: Math.round(q), pr: Math.round(profit) }); if (sh.hist.length > 36) sh.hist.shift();
    S.stats.maxBags = Math.max(S.stats.maxBags, sold);
    R.items.push({ text: `Farm shop: ${sold.toLocaleString()} bags sold, contribution after manager`, amt: profit });
    R.shop = { sold, rev, profit };
    if (sh.hist.length >= 3) this.learn('demand-estimation');
    this.learnAll(['adstock', 'income-elasticity', 'vertical-integration', 'generic-strategies']);
    if (own > 0) this.learn('opportunity-cost');
  }

  financeStep(m, R, item) {
    const S = this.S, M = S.macro;
    let int = 0;
    for (const l of S.loans.slice()) {
      const rate = this.loanRate(l), i = l.bal * rate / 1200;
      const pmt = Math.min(l.bal + i, annuity(l.bal, rate, l.months));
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

  revalueFlock(R) {
    const fv = this.flockValue(), cur = this.bal('livestock'), d = fv - cur;
    if (Math.abs(d) > 1) { this.post(d > 0 ? 'Livestock revalued to fair value (gain)' : 'Livestock revalued to fair value (loss)', [['livestock', d], ['revStock', -d]]); if (Math.abs(d) > 20000) this.learn('biological-assets'); }
    R.flockChange = d;
  }

  carbonStep(item) {
    const S = this.S, c = S.carbon, avg = this.active().reduce((s, p) => s + p.soil, 0) / this.active().length;
    const gain = Math.max(0, avg - c.base); const credits = Math.round(gain * this.farmedHa() * 0.09);
    c.base = Math.max(c.base, avg);
    if (credits > 0) { const pr = 34 * S.macro.costIdx, amt = credits * pr; this.earn(`Sold ${credits} carbon credits at $${pr.toFixed(0)}`, 'revOther', amt); item(`Carbon project: ${credits} credits issued for soil carbon gains`, amt); this.learn('carbon-markets'); }
    else if (avg < c.base - 3) { const amt = 9000; this.pay('Carbon project: credits relinquished for soil carbon loss', 'xOther', amt); item('Soil carbon fell. You must hand back credits.', -amt); }
  }

  yearEnd(R, item) {
    const S = this.S, L = S.ledger;
    // Matching: costs of crops still in the ground are carried forward as an asset (AASB 141 allows cost
    // when little biological transformation has happened). Reversed on 1 July so harvest value is not double counted.
    const growing = S.paddocks.filter(p => p.crop).reduce((s, p) => s + (p.crop.costs || 0), 0);
    if (growing > 1) { this.post('Growing crops carried forward at cost (30 June)', [['growing', growing], ['revGrow', -growing]]); this.learn('matching'); }
    const is = this.incomeStatement();
    // Taxable income: exclude unrealised livestock value changes and grain held at year end, adjust for FMDs.
    const openGrain = L.openGrain || 0;
    let taxable = is.pbt - (L.bal.revStock ? -L.bal.revStock : 0) + (L.bal.revGrow || 0) - (this.bal('grain') - openGrain) - (S.tax.fmdIn || 0) + (S.tax.fmdOut || 0);
    if (S.mods.writeOff) { taxable -= S.mods.writeOff.amt; S.mods.writeOff = null; }
    let used = 0;
    if (taxable < 0) { S.tax.lossCF += -taxable; taxable = 0; if (is.pbt < 0) this.learn('tax-losses'); }
    else { used = Math.min(S.tax.lossCF, taxable); S.tax.lossCF -= used; taxable -= used; if (used > 0) this.learn('tax-losses'); }
    const tax = Math.round(taxable * 0.25);
    if (tax > 0) { this.post(`Income tax expense for ${this.fyLabel()} at 25%`, [['xTax', tax], ['taxPay', -tax]]); S.tax.payable += tax; S.tax.dueT = S.t + 6; }
    S.tax.lastTaxable = taxable; S.tax.fmdIn = 0; S.tax.fmdOut = 0;
    const final = this.incomeStatement();
    const np = final.np;
    R.npBeforeClose = np; R.taxM = tax;
    if (S.investor && np > 0) { S.investor.owed = np * S.investor.share; }
    // Closing entries.
    const lines = []; let net = 0;
    for (const a in ACCT) if (['R', 'X'].includes(ACCT[a][0]) && Math.abs(this.bal(a)) > 0.001) { lines.push([a, -this.bal(a)]); net += -this.bal(a); }
    lines.push(['retained', -net]);
    const snap = { fy: this.fyLabel(), is: final, cf: this.cashFlow(), bs: null, taxable, tax, used, lossCF: S.tax.lossCF, nw: this.netWorthMarket(), ratios: this.ratios(final) };
    this.post(`Closing entries for ${this.fyLabel()}: profit to retained earnings`, lines);
    snap.bs = this.balanceSheet();
    if (growing > 1) this.post('Reversal of growing crops carried forward (1 July)', [['revGrow', growing], ['growing', -growing]]);
    L.prev = snap; L.years.push(snap); L.cf = {}; L.openGrain = this.bal('grain');
    this.learnAll(['closing-entries', 'three-statements', 'double-entry']);
    S.ev.pending.push('annual');
    item(`${snap.fy} closed. Net profit after tax`, np);
  }
  ratios(is = this.incomeStatement()) {
    const am = this.assetsMarket(), nw = this.netWorthMarket();
    const ebit = is.pbt + (this.bal('xInt'));
    return { roa: ebit / am, roe: is.np / nw, eqr: nw / am, lvr: this.totalDebt() / this.landMarket(), margin: is.rev > 0 ? is.np / is.rev : 0 };
  }

  solvency(R, item) {
    const S = this.S;
    if (S.cash < -S.odLimit) {
      item('You hit your overdraft limit. The bank forced sales to cover it.');
      for (const c of GRAINS) { if (S.cash >= -S.odLimit) break; const s = S.silo[c]; if (s.t > 0) { const need = (-S.odLimit - S.cash) / (this.price(c) * 0.94); const tt = Math.min(s.t, need + 1); const carry = s.v * tt / s.t, pr = tt * this.price(c) * 0.94; s.t -= tt; s.v -= carry; this.post(`Forced sale of ${Math.round(tt)} t ${c}`, [['cash', pr], ['grain', -carry], ['revMkt', -(pr - carry)]], 'op:receipts'); } }
      if (S.cash < -S.odLimit && S.flock.ewes > 400) { const n = Math.min(S.flock.ewes - 300, Math.ceil((-S.odLimit - S.cash) / (this.ewePrice() * 0.88))); const pr = this.ewePrice() * 0.88, amt = n * pr; S.flock.ewes -= n; this.post(`Forced sale of ${n} ewes`, [['cash', amt], ['livestock', -amt]], 'op:stock'); }
      if (S.cash < -S.odLimit) {
        const amt = -S.odLimit - S.cash + 50000;
        if (this.equityRatio() > 0.4) { S.loans.push({ id: 'emerg' + S.t, name: 'Emergency loan (3 yr)', bal: amt, margin: 6, months: 36, kind: 'term' }); this.post('Emergency loan from the bank', [['cash', amt], ['loans', -amt]], 'fin:draw'); this.news('The bank granted an emergency loan at a punishing rate.'); }
        else { S.over = true; S.ended = 'receivership'; }
      }
      S.rep -= 2; this.learnAll(['working-capital', 'covenants']); if (S.mods.drought > S.t) S.stats.droughtForced = true;
    }
    const eqr = this.equityRatio();
    if (eqr < 0.35 && !S.over) { S.over = true; S.ended = 'receivership'; }
    else if (eqr < 0.5) { if (!S.ev.flags.covWarn || S.t - S.ev.flags.covWarn > 6) { S.ev.flags.covWarn = S.t; S.ev.pending.push('covenant'); } this.learn('covenants'); }
    S.rep = clamp(S.rep, 0, 100);
  }

  snapshot(R) {
    const S = this.S, h = S.hist, ytd = this.profitYTD();
    const intM = R?.interest || 0;
    const monthProfit = R ? R.profitM + (R.taxM || 0) : 0;
    h.push({ t: S.t, fy: this.fyLabel(), cash: S.cash, nw: this.netWorthMarket(), ytd, profit: monthProfit, int: intM, ebit: monthProfit + intM, fx: S.macro.fx, rate: S.macro.cash,
      wheat: this.price('wheat'), canola: this.price('canola'), barley: this.price('barley'), sorghum: this.price('sorghum'), wool: this.woolPrice(), lamb: this.lambPrice(), rain: S.climate.rain[S.climate.rain.length - 1] ?? 0 });
    if (h.length > 80) h.shift();
  }

  drawEvents(m, R) {
    const S = this.S, ctx = this;
    const due = S.ev.pending.splice(0);
    const elig = EVENTS.filter(e => !e.forced && !(e.once && S.ev.seen[e.id]) && !(S.ev.cooldown[e.id] > S.t) && (!e.when || e.when(ctx, m)));
    let n = 0;
    for (const e of elig.filter(e => e.scheduled)) { due.push(e.id); n++; }
    if (n === 0 && S.t > 0 && this.chance(0.62)) {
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
  appraisal() {
    const S = this.S, h0 = 4392800, nw = this.ownerNetWorth() + (S.ended === 'sold' ? (S.saleBonus || 0) : 0);
    const years = Math.max(1, S.t / 12), cagr = Math.pow(Math.max(0.01, nw / h0), 1 / years) - 1;
    const soil = this.active().reduce((s, p) => s + p.soil, 0) / this.active().length;
    const learned = Object.keys(S.concepts).length, total = Object.keys(CONCEPTS).length;
    let pts = clamp((cagr * 100 + 2) * 6, 0, 60) + clamp((soil - 40) * 0.6, 0, 20) + clamp((S.rep - 40) * 0.35, 0, 15) + learned / total * 10;
    if (S.ended === 'receivership') pts = Math.min(pts, 8);
    const grade = pts >= 80 ? 'AAA' : pts >= 70 ? 'AA' : pts >= 60 ? 'A' : pts >= 50 ? 'BBB' : pts >= 40 ? 'BB' : pts >= 30 ? 'B' : pts >= 15 ? 'CCC' : 'D';
    return { nw, cagr, soil, rep: S.rep, learned, total, pts: Math.round(pts), grade };
  }
}

Object.assign(Game.prototype, InsuranceMethods);
export { HARVEST_MONTH, GAME_MONTHS, clamp };
