// Insurance, perils, claims, achievements and cosmetics, added onto the Game class.
import { POLICIES, COSMETICS, ACHIEVEMENTS, CONCEPTS, RAIN_MEAN, STAFF, CASUAL_WAGE } from './data.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const POL_KEYS = ['property', 'liability', 'machinery', 'livestock', 'bi'];
const money = n => '$' + Math.round(n).toLocaleString('en-AU');
const LOADING = 1.32;   // insurer's costs, capital and profit on top of expected loss
const RAIN_STRIKE = 170, RAIN_LIMIT = 100;

export function defaultIns() {
  const p = o => ({ paid: 0, prepaid: 0, ncb: 0, claims: [], ...o });
  return {
    pol: {
      property: p({ on: true, excess: 10000, sum: 1, flood: false, ncb: 1 }), liability: p({ on: true }), workers: p({ on: true }),
      machinery: p({ on: false, excess: 10000 }), livestock: p({ on: false, excess: 5000 }), bi: p({ on: false }),
    },
    market: 1, queue: [], log: [], rain: null, nextId: 1, lastIncident: 0, book: { prem: {}, paid: {} },
  };
}
// Fill in anything a save from the first version lacks.
export function migrate(S) {
  if (!S.ins) S.ins = defaultIns();
  if (!S.ins.book) S.ins.book = { prem: {}, paid: {} };
  S.stats = S.stats || { harvests: 0, fyT: {}, lambsSold: 0, maxBags: 0, hedgeWins: 0, droughtSurvived: false, droughtForced: false, inDrought: false };
  S.cos = S.cos || { active: { roof: 'galv', walls: 'white', ute: 'white', sign: 'classic' }, owned: {} };
  S.ach = S.ach || {}; S.newAch = S.newAch || []; S.visited = S.visited || {};
  if (!S.tut) S.tut = { on: S.t === 0, i: 0, tips: {}, tour: false };
  if (!S.climate.station) S.climate.station = S.climate.rain.slice();
  delete S.propIns; S.v = 2;
  return S;
}

export const InsuranceMethods = {
  policyMonthsLeft(m = this.moy()) { return ((5 - m + 12) % 12) + 1; },
  propertyRV() { return (this.S.fixed.filter(a => a.kind === 'bld').reduce((s, a) => s + a.cost, 0) + 250000) * this.S.macro.costIdx; },
  machValue() { return this.S.fixed.filter(a => a.kind === 'mach').reduce((s, a) => s + a.cost, 0) * 0.55 * this.S.macro.costIdx; },
  monthlyWages() { const S = this.S, st = S.staff, wi = S.macro.wageIdx; return 5500 + st.farmhand * STAFF.farmhand.wage * wi + st.agronomist * STAFF.agronomist.wage + st.manager * STAFF.manager.wage * wi + st.casual * CASUAL_WAGE * wi; },
  // Each policy's perils as [events per year, loss low, loss high] (uniform), matching perils() below.
  perilTable(k) {
    const S = this.S, sc = this.propertyRV() / 900000, ci = S.macro.costIdx, ewe = this.ewePrice() * 0.96, e = S.flock.ewes, shop = S.own.shop && S.staff.manager;
    if (k === 'property') return [[0.045, 120000 * sc, 420000 * sc], [0.15, 12000 * sc, 55000 * sc]];
    if (k === 'flood') return [[0.1, 15000 * sc, 40000 * sc]];
    if (k === 'liability') { const f = 12 * 0.0015, fs = shop ? 12 * 0.0025 : 0; return [[0.06, 22000, 22000], [f * 0.88 + fs * 0.9, 20000, 90000], [f * 0.12, 400000, 1400000], [fs * 0.1, 250000, 800000]]; }
    if (k === 'machinery') return [[1.5 * 0.1 + 12 * 0.015, 15000 * ci, 40000 * ci]].concat(S.own.header ? [[0.15, 20000 * ci, 50000 * ci]] : []);
    if (k === 'livestock') return [[0.3, 60 * ewe, 180 * ewe], [0.12, 10 * ewe, 40 * ewe], [0.045, 0.08 * e * ewe, 0.25 * e * ewe]];
    if (k === 'bi') return S.own.shop ? [[0.045, 2 * Math.max(3000, this.shopProfitEst()), 2 * Math.max(3000, this.shopProfitEst()) + 1]] : [];
    return [];
  },
  // Expected yearly loss to you if uninsured.
  eal(k) {
    if (k === 'workers') return this.monthlyWages() * 12 * 0.022;
    return this.perilTable(k).reduce((s, [f, a, b]) => s + f * (a + b) / 2, 0);
  },
  // Expected yearly payout by the insurer, after the excess and any average clause.
  insuredLoss(k, excess = 0, sum = 1) {
    const ex = (a, b, e) => e <= a ? (a + b) / 2 - e : e >= b ? 0 : (b - e) ** 2 / (2 * (b - a));
    return this.perilTable(k).reduce((s, [f, a, b]) => s + f * ex(a * sum, b * sum, excess), 0);
  },
  quote(k, o = {}) {
    const S = this.S, P = { ...S.ins.pol[k], ...o };
    const recent = P.claims.filter(t => S.t - t < 36).length + (o.extraClaim ? 1 : 0);
    const load = 1 + 0.2 * recent, ncb = ['property', 'machinery', 'livestock'].includes(k) ? 1 - 0.1 * Math.min(3, o.extraClaim ? 0 : P.ncb) : 1;
    if (k === 'workers') return this.monthlyWages() * 12 * 0.03 * (S.staff.training ? 0.8 : 1) * (1 + 0.25 * recent);
    let base;
    if (k === 'property') base = this.insuredLoss('property', P.excess, P.sum) + (P.flood ? this.insuredLoss('flood', P.excess, P.sum) : 0);
    else base = this.insuredLoss(k, P.excess ?? (k === 'liability' ? 1000 : 0));
    return Math.max(250, base * LOADING * load * ncb * S.ins.market);
  },
  book(kind, k, amt) { const b = this.S.ins.book[kind]; b[k] = (b[k] || 0) + amt; },
  totalPremiums() { return POL_KEYS.reduce((s, k) => s + (this.S.ins.pol[k].on ? this.S.ins.pol[k].paid : 0), 0) + this.quote('workers'); },

  // Taking out, cancelling or changing a policy mid-year is charged or refunded pro rata.
  setPolicy(k, on) {
    const S = this.S, P = S.ins.pol[k], n = this.policyMonthsLeft();
    if (POLICIES[k].compulsory) return 'Workers compensation is compulsory.';
    if (k === 'bi' && on && !S.own.shop) return 'You need a farm shop first.';
    if (on && !P.on) {
      const q = this.quote(k), due = q * n / 12;
      if (S.cash - due < -S.odLimit) return 'Not enough cash or overdraft headroom.';
      P.on = true; P.paid = q; P.prepaid += due; this.book('prem', k, due);
      this.post(`${POLICIES[k].name} cover taken out, ${n} months paid in advance`, [['prepaid', due], ['cash', -due]], 'op:payments');
      this.learnAll(['insurance', 'prepayments', 'premium-pricing']);
    } else if (!on && P.on) {
      const refund = P.prepaid * 0.9, fee = P.prepaid - refund;
      this.book('prem', k, -refund);
      if (P.prepaid > 0.5) this.post(`${POLICIES[k].name} cover cancelled: refund less 10% fee`, [['cash', refund], ['xIns', fee], ['prepaid', -P.prepaid]], 'op:payments');
      P.on = false; P.prepaid = 0; P.paid = 0;
      this.learnAll(['self-insurance', 'risk-aversion']);
    }
    return null;
  },
  setPolicyOpt(k, field, value) {
    const S = this.S, P = S.ins.pol[k];
    if (!P.on) { P[field] = value; return null; }
    const n = this.policyMonthsLeft(), q2 = this.quote(k, { [field]: value }), diff = (q2 - P.paid) * n / 12;
    if (diff > 0.5) this.post(`${POLICIES[k].name}: cover changed, extra premium`, [['prepaid', diff], ['cash', -diff]], 'op:payments');
    else if (diff < -0.5) { const r = Math.min(P.prepaid, -diff); this.post(`${POLICIES[k].name}: cover changed, premium refunded`, [['cash', r], ['prepaid', -r]], 'op:payments'); P.prepaid -= r; }
    if (diff > 0.5) { P.prepaid += diff; this.book('prem', k, diff); } else if (diff < -0.5) this.book('prem', k, -Math.min(P.prepaid, -diff));
    P[field] = value; P.paid = q2;
    if (field === 'excess') this.learn('excess'); if (field === 'sum' && value < 1) this.learn('underinsurance'); if (field === 'flood') this.learn('exclusions');
    return null;
  },
  insRenew(R) {
    const S = this.S; let total = 0;
    for (const k of POL_KEYS) {
      const P = S.ins.pol[k]; if (!P.on) continue;
      if (k === 'bi' && !S.own.shop) { P.on = false; continue; }
      if (['property', 'machinery', 'livestock'].includes(k)) P.ncb = P.claims.some(t => S.t - t <= 12) ? 0 : Math.min(3, P.ncb + 1);
      const q = this.quote(k); P.paid = q; P.prepaid += q; total += q; this.book('prem', k, q);
    }
    if (total > 0.5) { this.post('Insurance renewed for the year, paid in advance', [['prepaid', total], ['cash', -total]], 'op:payments'); R.items.push({ text: `Insurance renewed for the year${S.ins.market > 1.08 ? ' in a hard market' : ''}, paid upfront`, amt: -total }); }
    this.learnAll(['prepayments', 'premium-pricing']);
    if (S.ins.market > 1.1) this.learnAll(['underwriting-cycle', 'reinsurance']);
  },
  insMonthly(m, R) {
    const S = this.S, n = this.policyMonthsLeft(m); let amort = 0;
    for (const k of POL_KEYS) { const P = S.ins.pol[k]; if (P.prepaid > 0.5) { const a = P.prepaid / n; P.prepaid -= a; amort += a; } }
    if (amort > 0.5) this.post('Insurance expense for the month, from prepaid premiums', [['xIns', amort], ['prepaid', -amort]]);
    const wc = this.quote('workers') / 12; this.pay('Workers compensation premium', 'xIns', wc); this.book('prem', 'workers', wc);
    const before = S.ins.market; S.ins.market = 1 + (S.ins.market - 1) * 0.96;
    if (before >= 1.15 && S.ins.market < 1.15) this.news('Rural insurance premiums are easing as the market softens again.');
  },

  // ---------- Perils and claims ----------
  addLoss(policy, peril, title, desc, amount, o = {}) {
    const S = this.S, P = S.ins.pol[policy]; let covered = !!(P && P.on), excluded = false, reason = '';
    if (!covered) reason = `You don't hold ${POLICIES[policy].name.toLowerCase()} cover.`;
    if (covered && policy === 'property' && peril === 'flood' && !P.flood) { covered = false; excluded = true; reason = 'Your farm property policy excludes flood, and you did not add the flood extension.'; }
    if (policy === 'livestock' && peril === 'disease') { covered = false; excluded = true; reason = 'Livestock policies exclude disease and flystrike, so this was never insurable.'; }
    const avg = policy === 'property' ? P.sum : 1, excess = P.excess ?? (policy === 'liability' ? 1000 : 0);
    const payout = covered ? Math.max(0, amount * avg - excess) : 0;
    const c = { id: S.ins.nextId++, t: S.t, policy, peril, title, desc, amount, covered, excluded, reason, avg, excess, payout, payLoss: o.payLoss !== false, acct: o.acct || 'xLoss' };
    S.ins.queue.push(c);
    if (o.cat) { const before = S.ins.market; S.ins.market = Math.min(1.5, S.ins.market + o.cat); if (before < 1.15 && S.ins.market >= 1.15) this.news('Insurers are lifting rural premiums after a run of fires, floods and storms, and as global reinsurance costs climb.'); }
    this.learn('risk-register');
    return c;
  },
  claimImpact(c) { return c.covered ? (this.quote(c.policy, { extraClaim: true }) - this.quote(c.policy)) * 3 : 0; },
  settleClaim(id, lodge) {
    const S = this.S, i = S.ins.queue.findIndex(c => c.id === id); if (i < 0) return;
    const c = S.ins.queue.splice(i, 1)[0];
    if (c.payLoss && c.amount > 0.5) this.pay(`${c.title}: costs`, c.acct, c.amount);
    const claimed = lodge && c.covered && c.payout > 0.5;
    if (claimed) {
      this.earn(`Insurance claim paid: ${c.title.toLowerCase()}`, 'revIns', c.payout, 'op:ins');
      const P = S.ins.pol[c.policy]; P.claims.push(S.t); P.ncb = 0; S.ins.lastIncident = S.t; this.book('paid', c.policy, c.payout);
      this.learnAll(['excess', 'ncb']); if (c.avg < 1) this.learn('underinsurance');
    } else if (c.covered && c.payout > 0) this.learnAll(['ncb', 'self-insurance']);
    if (!c.covered) this.learn(c.excluded ? 'exclusions' : 'self-insurance');
    if (c.covered && c.payout <= 0) this.learn('excess');
    this.learnAll(['insurance', 'risk-aversion']);
    S.ins.log.unshift({ t: S.t, title: c.title, amount: c.amount, payout: claimed ? c.payout : 0, lodged: claimed, covered: c.covered });
    if (S.ins.log.length > 30) S.ins.log.length = 30;
  },
  shopProfitEst() { const h = this.S.shop.hist.slice(-3); return h.length ? h.reduce((s, x) => s + (x.pr || 0), 0) / h.length : 0; },
  perils(m, R, rain) {
    const S = this.S, f = S.flock, t = S.t, ci = S.macro.costIdx, drought = S.mods.drought > t, scale = this.propertyRV() / 900000;
    if ([11, 0, 1].includes(m) && this.chance(drought ? 0.08 : 0.05)) S.ev.pending.push('fire');
    if (rain > RAIN_MEAN[m] * 2.1 && !(S.ev.cooldown.flood > t) && this.chance(S.climate.enso === 'lanina' ? 0.75 : 0.4)) { S.ev.pending.push('flood'); S.ev.cooldown.flood = t + 12; }
    if ([9, 10, 11, 0, 1].includes(m) && this.chance(0.03)) {
      this.addLoss('property', 'storm', 'Storm damage', 'A violent storm cell peeled sheets off the machinery shed roof and flattened a run of boundary fence.', (12000 + this.rand() * 43000) * scale, { cat: 0.03 });
      R.weather.storm = true; this.news('A severe storm tore across the valley, lifting roofs and dropping trees on fences.');
      if (S.own.shop && S.staff.manager && this.chance(0.3)) { S.mods.shopClosed = t + 2; this.addLoss('bi', 'storm', 'Shop closed for repairs', 'The storm also damaged the farm shop. It will be shut for about two months, and the lost profit is the loss here.', 2 * Math.max(3000, this.shopProfitEst()), { payLoss: false }); }
    }
    if (f.ewes > 400 && this.chance(0.025)) {
      const n = Math.min(f.ewes - 300, 60 + Math.floor(this.rand() * 120)); f.ewes -= n;
      this.addLoss('livestock', 'theft', 'Stock theft', `${n} ewes vanished from a back paddock overnight. Police think a truck and dogs were used.`, n * this.ewePrice() * 0.96, { payLoss: false });
    }
    if ([10, 11, 0, 1].includes(m) && f.ewes > 100 && this.chance(0.03)) {
      const n = 10 + Math.floor(this.rand() * 30); f.ewes -= n;
      this.addLoss('livestock', 'lightning', 'Lightning strike', `A dry lightning strike killed ${n} ewes sheltering under a lone tree.`, n * this.ewePrice() * 0.96, { payLoss: false });
    }
    const header = R.jobs.harvest.length > 0 && S.own.header, sowing = R.jobs.sow.length > 0;
    if (this.chance(header ? 0.1 : sowing ? 0.1 : 0.015)) {
      const what = header ? ['Header breakdown', 'The header threw a rotor bearing mid-paddock. Parts are coming from Melbourne.'] : sowing ? ['Tractor breakdown', "The tractor's gearbox failed halfway through sowing. The dealer's mechanic has it in pieces."] : ['Tractor breakdown', 'The tractor blew a hydraulic pump and cracked a manifold. It is off to the dealer.'];
      this.addLoss('machinery', 'breakdown', what[0], what[1], (header ? 20000 + this.rand() * 30000 : 15000 + this.rand() * 25000) * ci, { acct: 'xRepairs' });
    }
    const shopOpen = S.own.shop && S.staff.manager;
    if (this.chance(shopOpen ? 0.004 : 0.0015)) {
      const inShop = shopOpen && this.chance(0.62), serious = this.chance(inShop ? 0.1 : 0.12);
      const amt = serious ? (inShop ? 250000 + this.rand() * 550000 : 400000 + this.rand() * 1000000) : 20000 + this.rand() * 70000;
      const desc = serious ? (inShop ? 'A customer fell down the shop steps and suffered a serious spinal injury. Her lawyers are claiming lost earnings for life.' : 'A contract shearer was badly hurt when a rotten woolshed floorboard gave way. He may never work again, and his lawyers are suing the farm.')
        : (inShop ? 'A customer slipped on spilt flour in the shop and broke her wrist. Her lawyer has written to you.' : 'A delivery driver fell from the loading ramp at the woolshed and is suing for his injuries.');
      this.addLoss('liability', 'visitor', serious ? 'A serious injury claim' : inShop ? 'A customer was hurt' : 'A visitor was hurt', desc, amt);
    }
    if ([10, 11, 0, 1, 2].includes(m) && rain > RAIN_MEAN[m] * 1.3 && f.ewes > 100 && this.chance(f.mulesFree ? 0.3 : 0.16)) {
      const n = 15 + Math.floor(this.rand() * 40), treat = f.ewes * 0.8; f.ewes -= n;
      this.pay('Flystrike treatment for the flock', 'xStock', treat);
      this.addLoss('livestock', 'disease', 'Flystrike outbreak', `Warm, wet weather brought on flystrike. ${n} ewes died before treatment took hold, and treating the flock cost ${money(treat)}.`, n * this.ewePrice() * 0.96, { payLoss: false });
    }
  },

  // ---------- Rainfall index cover ----------
  rainWindow(m = this.moy()) { return [2, 3, 4].includes(m); },
  rainQuote(tick) {
    const S = this.S, f = S.climate.forecast || { el: 0.25, la: 0.25 };
    let a = (S.t * 7919 + tick) | 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
    let sum = 0; const N = 700;
    for (let i = 0; i < N; i++) {
      const u = r(), ef = u < f.el ? 0.62 : u < f.el + f.la ? 1.38 : 1; let season = 0;
      for (const mm of [5, 6, 7, 8, 9]) season += RAIN_MEAN[mm] * ef * Math.exp(0.62 * g() - 0.19) * Math.exp(0.16 * g() - 0.0128);
      sum += tick * clamp(RAIN_STRIKE - season, 0, RAIN_LIMIT);
    }
    const eal = sum / N; return { eal, premium: eal * 1.22 * S.ins.market, max: tick * RAIN_LIMIT, strike: RAIN_STRIKE };
  },
  buyRain(tick) {
    const S = this.S; if (!this.rainWindow() || S.ins.rain) return 'Rainfall cover is sold from March to May.';
    const q = this.rainQuote(tick); if (S.cash - q.premium < -S.odLimit) return 'Not enough cash or overdraft headroom.';
    this.pay('Rainfall index cover, June to October', 'xIns', q.premium); this.book('prem', 'rain', q.premium);
    S.ins.rain = { tick, strike: RAIN_STRIKE, limit: RAIN_LIMIT, premium: q.premium, bought: S.t };
    this.learnAll(['parametric', 'premium-pricing', 'basis-risk']);
    return null;
  },
  rainSettle(m, R) {
    const S = this.S; if (m !== 9 || !S.ins.rain) return;
    const st = S.climate.station.slice(-5).reduce((a, b) => a + b, 0), farm = S.climate.rain.slice(-5).reduce((a, b) => a + b, 0);
    const c = S.ins.rain, short = clamp(c.strike - st, 0, c.limit), pay = short * c.tick;
    if (pay > 0) { this.book('paid', 'rain', pay); this.earn(`Rainfall index cover: ${Math.round(short)} mm short at the station`, 'revIns', pay, 'op:ins'); R.items.push({ text: `Rainfall cover paid out: the station recorded ${Math.round(st)} mm against a ${c.strike} mm trigger`, amt: pay }); }
    else R.items.push({ text: `Rainfall cover expired: the station recorded ${Math.round(st)} mm, above the ${c.strike} mm trigger, so nothing is paid` });
    if (Math.abs(st - farm) > 0.12 * Math.max(1, farm)) { R.items.push({ text: `Your farm had ${Math.round(farm)} mm over the same months. That gap is basis risk.` }); this.learn('basis-risk'); }
    this.learn('parametric'); S.ins.rain = null;
  },

  // ---------- Achievements and cosmetics ----------
  achProgress(id) {
    const S = this.S, n = Object.keys(S.concepts).length, fy = Math.max(0, ...Object.values(S.stats.fyT));
    const bestNp = Math.max(0, ...S.ledger.years.map(y => y.is.np));
    return {
      'first-harvest': [S.stats.harvests, 1], 'big-harvest': [Math.round(fy), 3000], 'concepts-15': [n, 15], 'concepts-35': [n, 35], 'concepts-60': [n, 60],
      'profit-300': [Math.round(bestNp), 300000], 'nw-5m': [Math.round(this.netWorthMarket()), 5000000], 'lambs-1000': [S.stats.lambsSold, 1000],
      'equity-80': [Math.round(this.equityRatio() * 100), 80], 'rep-70': [Math.round(S.rep), 70], 'shop-3000': [S.stats.maxBags, 3000],
      'hedge-win': [S.stats.hedgeWins, 1], 'drought': [S.stats.droughtSurvived ? 1 : 0, 1], 'safe-year': [Math.min(12, S.t - S.ins.lastIncident), 12],
    }[id];
  },
  checkAch(R) {
    const S = this.S;
    for (const id in ACHIEVEMENTS) { if (S.ach[id] !== undefined) continue; const [a, b] = this.achProgress(id); if (a >= b) { S.ach[id] = S.t; S.newAch.push(id); if (R) R.items.push({ text: `Achievement: ${ACHIEVEMENTS[id][0]}. A new upgrade is ready in Homestead.` }); } }
  },
  takeNewAch() { const a = this.S.newAch; this.S.newAch = []; return a; },
  buyCos(id, opt) {
    const S = this.S, c = COSMETICS.find(x => x.id === id); if (!c) return 'Unknown upgrade.';
    if (S.ach[c.ach] === undefined) return 'That upgrade is still locked.';
    const cost = c.cost * S.macro.costIdx;
    if (c.options) {
      if (S.cos.active[id] === opt) return null;
      if (S.cash - cost < -S.odLimit) return 'Not enough cash or overdraft headroom.';
      if (cost > 0) this.pay(`${c.name}: ${c.options.find(o => o[0] === opt)[1].toLowerCase()}`, 'xYard', cost);
      S.cos.active[id] = opt;
    } else {
      if (S.cos.active[id]) { S.cos.active[id] = false; return null; }
      if (!S.cos.owned[id]) { if (S.cash - cost < -S.odLimit) return 'Not enough cash or overdraft headroom.'; if (cost > 0) this.pay(`Homestead upgrade: ${c.name.toLowerCase()}`, 'xYard', cost); S.cos.owned[id] = true; }
      S.cos.active[id] = true;
    }
    this.learn('discretionary');
    return null;
  },
};
