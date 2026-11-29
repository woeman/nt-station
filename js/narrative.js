// The people and institutions of the Barkly, how each event is staged, and the station's story.
// This layer is presentation only: it never touches the economy or the random number stream,
// so the simulation gives identical books with or without it. Its own state lives in S.story.
import { chainCharacter, chainScene } from './assets.js';

const $ = n => (n < 0 ? '−$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-AU');
const n0 = n => Math.round(n).toLocaleString('en-AU');
const pc = x => Math.round(x * 100) + '%';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Cast ----------
// Openers vary with standing: [warm, even, cool]. Standing never changes prices, odds or outcomes.
export const CAST = {
  tom: { name: 'Tom', role: 'Head stockman', org: 'Bullwaddy Station', c: ['#5B5A44', '#33332A'], env: 'machinery-shed', blurb: 'Runs the stock camp. Grew up on the Barkly, reads cattle better than paperwork, and works until the job is done.',
    open: ['Tom catches you at the workshop door, hat in hand.', 'Tom finds you at the yards.', 'Tom keeps it short. He has been short with you lately.'] },
  diane: { name: 'Diane Kowalski', role: 'Bank manager', org: 'Rural Bank, Tennant Creek', c: ['#4B5463', '#2A2F37'], env: 'bank-office', blurb: 'Has carried Barkly stations through failed wets and a live export ban. Fair, careful, and she reads every page.',
    open: ['Diane closes the office door and pours two cups of tea.', 'Diane has your file open on the desk.', 'Diane does not offer tea this time. The file is already open.'] },
  priya: { name: 'Priya', role: 'Accountant', org: 'Paterson Street, Tennant Creek', c: ['#4E5A4C', '#2C332B'], env: 'accountant-office', blurb: 'Does the books for half the stations on the tableland. Patient with questions, impatient with shoeboxes of receipts.',
    open: ['Priya has the kettle on and the spreadsheets printed.', 'Priya rings to walk you through the numbers.', 'Priya emails first, then rings to make sure you read it.'] },
  craig: { name: 'Craig', role: 'Stock and station agent', org: 'Barkly Stock and Station', c: ['#4F5A47', '#2D3328'], env: 'saleyards', blurb: 'Sells cattle, leases and gossip from Camooweal to Katherine. Has a ute full of brochures and a long memory.',
    open: ["Craig rings early. He has heard something, and he's told you first.", 'Craig drops in on his way down the highway.', 'Craig rings, though you suspect you are not the first call.'] },
  leanne: { name: 'Leanne Ho', role: 'Insurance broker', org: 'Territory Rural Insurance Brokers', c: ['#4D5559', '#2B3033'], env: 'kitchen', blurb: 'Places cover for most of the stations on the Barkly and has stood in a lot of burnt yards.',
    open: ['Leanne flies in with her clipboard and an assessor.', 'Leanne rings about the claim.', 'Leanne sends the paperwork ahead.'] },
  marg: { name: 'Marg Kelly', role: 'Neighbour', org: 'Lancewood Outstation', c: ['#5B5546', '#34302A'], env: 'verandah', blurb: 'Her family has run Lancewood, the block next door, for forty-one years. Knows every bore on the tableland and most of the people.',
    open: ['Marg pulls up at the grid.', 'Marg drops by.', 'Marg drops by.'] },
};

// Institutions speak through letterheads and bulletins, not faces. Names are fictional stand-ins where a real body exists.
const SEAL = {
  met: '<path d="M4 15a5 5 0 0 1 4.5-5A6 6 0 0 1 20 11a4 4 0 0 1-1 8H7a3 3 0 0 1-3-4z"/><path d="M9 21l1-2M13 21l1-2"/>',
  fire: '<path d="M12 3c2 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4 0-3 0-5 0-8z"/>',
  wire: '<path d="M4 6h16v12H4z"/><path d="M7 9h10M7 12h10M7 15h6"/>',
  land: '<path d="M3 18c4-6 7-8 9-8s5 2 9 8"/><path d="M12 10V4M9 6h6"/>',
  corp: '<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6"/>',
  gov: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.6-5 1.4-5 4.1 0 1.1 1 1.7 2.5 1.7s2.5-.5 2.5-1.5"/>',
  ship: '<path d="M3 15h18l-2.5 5h-13z"/><path d="M6 15V9h8v6M14 11h4l1 4M9 9V5"/>',
};
export const INST = {
  'Bureau of Meteorology': { name: 'Bureau of Meteorology', dept: 'Northern wet season outlook, Barkly district', seal: 'met', kind: 'bulletin' },
  'Bushfires NT': { name: 'Bushfires NT', dept: 'Barkly region, fire warning', seal: 'fire', kind: 'letter' },
  'Rural Wire': { name: 'The Rural Wire', dept: 'Markets, policy and the land', seal: 'wire', kind: 'paper' },
  'Barkly Landcare': { name: 'Barkly Landcare', dept: 'Wild dog management program', seal: 'land', kind: 'letter' },
  'Northern Territory Livestock Exporters': { name: 'Northern Territory Livestock Exporters', dept: 'Market notice to producers', seal: 'ship', kind: 'letter' },
  'Top End Livestock Traders': { name: 'Top End Livestock Traders', dept: 'Cattle buying desk, Darwin', seal: 'coin', kind: 'letter' },
  'NT Chief Veterinary Officer': { name: 'NT Chief Veterinary Officer', dept: 'Biosecurity notice', seal: 'gov', kind: 'letter' },
  'Clean Energy Regulator': { name: 'Clean Energy Regulator', dept: 'Savanna fire management', seal: 'gov', kind: 'letter' },
  'Harrow Agricultural Fund': { name: 'Harrow Agricultural Fund', dept: 'Private capital, Sydney', seal: 'coin', kind: 'letter' },
  'Regional Investment Corporation': { name: 'Regional Investment Corporation', dept: 'Farm business loans', seal: 'gov', kind: 'letter' },
  'A gas exploration company': { name: 'Beetaloo Basin Energy', dept: 'Land access', seal: 'corp', kind: 'letter' },
  'Meridian Pastoral': { name: 'Meridian Pastoral', dept: 'Office of the Managing Director', seal: 'corp', kind: 'letter' },
};
export function sealSvg(k) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${SEAL[k] || SEAL.wire}</svg>`; }

// Who speaks for an event's "from" line.
export function speakerOf(from) {
  const f = from || '';
  if (/head stockman/i.test(f)) return CAST.tom ? 'tom' : null;
  for (const [id, c] of Object.entries(CAST)) if (new RegExp('\\b' + c.name.split(' ')[0] + '\\b').test(f)) return id;
  return null;
}

// ---------- How each event is staged ----------
// tier: major (full encounter), minor (encounter, lighter), routine (newspaper or bulletin dispatch).
// focus: [x, z, distance] for the camera before the scene opens. rel: per-choice standing changes.
const W = 'routine', MI = 'minor', MA = 'major';
const boat = g => '$' + g.priceKg('export', 'steers2').toFixed(2) + '/kg';
const east = g => '$' + g.priceKg('south', 'steers2').toFixed(2) + '/kg';
export const STAGE = {
  outlook: { tier: W, mood: 'storm', season: true, facts: g => { const f = g.S.climate.forecast; return f ? [['El Niño (drier)', pc(f.el)], ['La Niña (wetter)', pc(f.la)], ['Neutral', pc(Math.max(0, 1 - f.el - f.la))]] : []; } },
  annual: { tier: MI, cast: 'priya', expr: 'neutral', mood: 'office', why: 'Profit and cash are different things. The annual report shows both, and the bank will read it.',
    facts: g => { const y = g.S.ledger.prev; return y ? [['Net profit after tax', $(y.is.np), y.is.np < 0 ? 'neg' : 'pos'], ['Revenue', $(y.is.rev)], ['Operating cash flow', $(y.cf.opT)], ['Tax due December', $(y.tax)]] : []; }, rel: [[['priya', 1]], []] },
  injury: { tier: MA, cast: 'tom', expr: 'hurt', mood: 'dusk', why: 'An injured worker is a cost, a legal duty and a test of how you run the place. The regulator will want to see how fatigue is managed in the camp.',
    facts: g => [['Station hands', String(g.S.staff.hands)], ['Camp morale', Math.round(g.S.staff.morale) + '/100'], ['Workers compensation', 'Compulsory, held'], ['Cash', $(g.S.cash), g.S.cash < 0 ? 'neg' : '']], rel: [[['tom', 2]], [['tom', -2], ['marg', -1]]] },
  covenant: { tier: MA, cast: 'diane', expr: 'concerned', mood: 'office', why: 'A covenant is a promise in the loan contract. Breach it for long enough and the bank can take control of the station.',
    facts: g => [['Equity ratio', pc(g.equityRatio()), 'neg'], ['Covenant', '50%'], ['Receivers below', '35%'], ['Total debt', $(g.totalDebt())]], rel: [[['diane', 1]], [['diane', -1]]] },
  lxban: { tier: MA, mood: 'storm', why: 'A market that depends on one government\'s permission can close overnight. This is sovereign risk, and no insurance covers it.',
    facts: g => [['Feeder steers on hand', n0(g.S.herd.steers2)], ['Queensland store price', east(g)], ['Freight east', $(g.freight('south')) + ' a head']] },
  permits: { tier: W, mood: 'office', facts: g => [['Darwin boat price', boat(g)], ['Queensland store price', east(g)]] },
  asiaboom: { tier: W, mood: 'harvest', facts: g => [['Darwin boat price', boat(g), 'pos'], ['Feeder steers on hand', n0(g.S.herd.steers2)]] },
  noboats: { tier: W, mood: 'office' },
  southdry: { tier: W, mood: 'drought', facts: g => [['Queensland store price', east(g), 'neg']] },
  southwet: { tier: W, mood: 'green', facts: g => [['Queensland store price', east(g), 'pos']] },
  dogs: { tier: MI, mood: 'dusk', why: 'Baiting only works if nearly every station pays. Each one is tempted to let the neighbours carry it.',
    facts: g => [['Calves at foot', n0(g.S.herd.calves)], ['Your own baiting', g.S.herd.dogs ? 'Each May' : 'None', g.S.herd.dogs ? '' : 'neg']], rel: [[['marg', 1]], [['marg', -1]]] },
  agistin: { tier: MI, mood: 'green', why: 'Spare grass is an asset that earns nothing until somebody eats it. Agistment turns it into income, at the cost of feed you might need later.',
    facts: g => [['Your cattle', n0(g.herdAE()) + ' AE'], ['Safe carrying capacity', n0(g.ratedCapacity(false)) + ' AE']] },
  outstation: { tier: MA, cast: 'craig', expr: 'pleased', mood: 'harvest', why: 'Country next door comes up once in a generation. Buying means debt, leasing means flexibility, and letting it go means someone else runs it.',
    facts: g => { const p = g.pad('outstation'), cap = g.capacity(p), price = cap * g.S.macro.landIdx * 1.06; return [['Area', '1,900 sq km'], ['Rated to carry', n0(cap) + ' AE'], ['Likely price', $(price)], ['Lease', $(price * 0.04) + ' a year']]; }, rel: [[['craig', 1], ['marg', 2]], [['craig', 1], ['marg', 1]], []] },
  investor: { tier: MI, mood: 'office', why: 'Equity never has to be repaid, but it never stops being owed a share.',
    facts: g => [['Market value of your equity', $(g.netWorthMarket())], ['Bank debt', $(g.totalDebt())]] },
  fixrate: { tier: MI, cast: 'diane', expr: 'neutral', mood: 'office',
    facts: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); return l ? [['Variable rate now', g.loanRate(l).toFixed(2) + '%'], ['Loan balance', $(l.bal)], ['Reserve Bank cash rate', g.S.macro.cash.toFixed(2) + '%']] : []; } },
  trader: { tier: MI, mood: 'office', why: 'A higher price is only worth it if the buyer pays.',
    facts: g => [['Feeder steers on hand', n0(g.S.herd.steers2)], ['Darwin boat price', boat(g)], ['Buyer rating', 'Unrated', 'neg']] },
  fuel: { tier: W, mood: 'dusk' }, fxslump: { tier: W, mood: 'storm' }, recession: { tier: W, mood: 'storm' },
  writeoff: { tier: MI, cast: 'priya', expr: 'pleased', mood: 'office', why: 'Tax timing is not profit, but cash saved this year is cash you can use.' },
  droughtloan: { tier: MA, mood: 'drought', scene: 'drought', why: 'Cheap money after a failed wet buys time. It still has to be repaid when the rain comes.',
    facts: g => [['Loan offered', $(2000000)], ['Fixed rate', '2.75%'], ['Cash', $(g.S.cash), g.S.cash < 0 ? 'neg' : ''], ['Bank debt', $(g.totalDebt())]] },
  failedwet: { tier: MA, cast: 'tom', expr: 'worried', mood: 'drought', scene: 'drought', why: 'The grass that grew over the wet is all there is until next summer. Cattle sold early sell fat and into a full market. Cattle sold late sell poor, or die.',
    facts: g => [['Cattle on the station', n0(g.herdAE()) + ' AE'], ['Safe carrying capacity', n0(g.ratedCapacity(false)) + ' AE'], ['Queensland store price', east(g)]], rel: [[['tom', 1]], [['tom', 1]], [['tom', -1]]] },
  wageclaim: { tier: MA, cast: 'tom', expr: 'neutral', mood: 'dusk', why: 'A pay rise that only matches inflation leaves the camp where it was. Less than that is a pay cut in real terms, and the mines are paying more.',
    facts: g => [['Inflation', g.S.macro.infl.toFixed(1) + '%'], ['Ask, above award', '+5%'], ['Camp morale', Math.round(g.S.staff.morale) + '/100']], rel: [[['tom', 2]], [['tom', -1]]] },
  fmdscare: { tier: MI, mood: 'office', why: 'A disease outbreak would shut every export market at once. Biosecurity is cheap insurance against a loss nobody will insure.' },
  carbon: { tier: MI, mood: 'green', facts: g => { const a = g.active().filter(p => g.land(p.id).burnGain > 0); return [['Scrub, red soil and spinifex country', n0(a.reduce((s, p) => s + g.meta(p.id).km2, 0)) + ' sq km'], ['Paddocks that qualify', String(a.length)]]; } },
  pipeline: { tier: MI, mood: 'office', why: 'The first offer in a negotiation is rarely the best one. What you sign binds the lease for years.' },
  buffel: { tier: MI, mood: 'green', why: 'Buffel grass grows more feed on less rain. It also crowds out native pasture and carries a hotter fire.' },
  fire: { tier: MA, mood: 'fire', scene: 'fire', why: 'Insurance pays for what is lost. Firebreaks and early burning decide how much is lost.',
    facts: g => { const P = g.S.ins.pol.property, S = g.S, br = g.active().filter(p => p.breaks > S.t - 10).length; return [['Property cover', P.on ? pc(P.sum) + ' of value' : 'None', P.on ? '' : 'neg'], ['Excess', P.on ? $(P.excess) : 'n/a'], ['Paddocks with graded breaks', `${br} of ${g.active().length}`, br ? '' : 'neg'], ['Livestock cover', g.S.ins.pol.livestock.on ? 'Held' : 'Not held', g.S.ins.pol.livestock.on ? '' : 'neg']]; } },
  flood: { tier: MA, mood: 'flood', scene: 'flood', why: 'Standard station cover excludes flood. A big flood also fills every swamp and channel with feed for a year.',
    facts: g => [['Cattle on Coolibah Creek', n0(g.pad('coolibah').ae) + ' AE'], ['Flood cover', g.S.ins.pol.property.flood ? 'Added' : 'Excluded', g.S.ins.pol.property.flood ? 'pos' : 'neg']] },
  bankreview: { tier: MI, cast: 'diane', expr: 'neutral', mood: 'office', why: "The bank's three tests decide what it will lend you next year.",
    facts: g => { const c = g.bankCheck(0); return [['Equity ratio', pc(c.eqr), c.eqr < 0.5 ? 'neg' : 'pos'], ['Debt to lease value', pc(c.lvr), c.lvr > 0.6 ? 'neg' : ''], ['Interest cover', c.ic === null ? 'n/a' : c.ic.toFixed(1) + ' times', c.ic !== null && c.ic < 1.5 ? 'neg' : ''], ['Overdraft limit', $(g.S.odLimit)]]; }, rel: [[], []] },
  takeover: { tier: MA, mood: 'dusk', why: 'A fair price for the station is not the same as what the station is worth to you.',
    facts: g => [['Your equity at market value', $(g.netWorthMarket())], ['Bank debt', $(g.totalDebt())], ['Lease value', $(g.landMarket())]] },
};
const DEFAULT_STAGE = { tier: MI };
export function stageOf(id) { return STAGE[id] || DEFAULT_STAGE; }

// ---------- Story state ----------
export function ensure(S) {
  if (!S.story) {
    // A save from before the diary starts its diary today.
    S.story = { rel: {}, chron: [], seen: {}, snap: null };
    S.story.chron.push({ t: S.t || 0, kind: 'milestone', h: S.t ? 'The station diary begins' : `Took over ${S.farmName || 'the station'}`, b: S.t ? 'Earlier seasons went unrecorded.' : '8,400 square kilometres of the Barkly Tableland, about 24,000 head of Brahman cattle and a pastoral loan with Rural Bank.' });
  }
  const st = S.story; st.rel = st.rel || {}; st.chron = st.chron || []; st.seen = st.seen || {};
  return st;
}
export function standing(S, id) { return ensure(S).rel[id] || 0; }
export function standingTier(v) { return v >= 2 ? 0 : v <= -2 ? 2 : 1; }
export function standingText(id, v) {
  const n = CAST[id]?.name.split(' ')[0] || 'They';
  if (v >= 5) return `${n} counts you a friend.`; if (v >= 2) return `${n} trusts you.`; if (v <= -4) return `${n} has not forgotten.`; if (v <= -2) return `${n} is wary of you.`;
  return `${n} is still taking your measure.`;
}
export function standingPips(v) { const on = Math.max(0, Math.min(5, Math.round(v / 2) + 2)); return `<span class="standing" aria-label="Standing ${on} of 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span>`; }
export function adjust(S, changes) { const st = ensure(S); for (const [id, d] of changes || []) st.rel[id] = Math.max(-6, Math.min(6, (st.rel[id] || 0) + d)); }
export function record(S, e) { const st = ensure(S); st.chron.push({ t: S.t, ...e }); if (st.chron.length > 160) st.chron.splice(0, st.chron.length - 160); }

// Called after an event is resolved: standing and the station's story.
export function afterEvent(g, ev, idx, res, label) {
  const s = stageOf(ev.id);
  adjust(g.S, (s.rel || [])[idx]);
  const text = typeof res === 'string' && res !== 'claim' && !res.startsWith('open:') ? res : '';
  const kind = ['fire', 'flood', 'covenant', 'injury', 'lxban', 'failedwet'].includes(ev.id) ? 'setback' : ['outstation', 'investor', 'carbon', 'takeover'].includes(ev.id) ? 'milestone' : ['outlook', 'droughtloan'].includes(ev.id) ? 'weather' : 'event';
  if (s.tier !== 'routine' || ['permits', 'asiaboom', 'recession'].includes(ev.id)) record(g.S, { kind, h: ev.title, b: [label && label !== 'Noted' ? label + '.' : '', text].filter(Boolean).join(' '), ev: ev.id });
}

// ---------- The month in the station's story ----------
export function snapshot(g) {
  const S = g.S, out = g.pad('outstation');
  return { drought: S.mods.drought > S.t, musters: S.stats?.musters || 0, own: Object.keys(S.own).filter(k => S.own[k]), outstation: !!(out && (out.owned || out.leased)), waters: g.waters(), hands: S.staff.hands, lxBan: S.mods.lxBan > S.t, brandT: S.herd.lastBrand ? S.herd.lastBrand.t : -1 };
}
const BUILT = { solar: 'Put solar pumps on the bores', telemetry: 'Fitted remote water monitoring', yards: 'Built steel yards and trap yards', roadtrain: 'Bought a road train', heli: 'Bought a mustering helicopter', fencing: 'Fenced the big paddocks and built laneways', genetics: 'Started the herd improvement program', quarters: 'Built new quarters and a kitchen' };
// Returns a moment to stage before the month report, if this month deserves one.
export function reviewMonth(g, R, before) {
  const S = g.S, now = snapshot(g), st = ensure(S), out = { moment: null };
  const rainRatio = R.weather.rain / Math.max(1, R.weather.mean);
  if (now.drought && !before.drought) {
    record(S, { kind: 'weather', h: 'The wet failed', b: 'The Barkly is drought-declared, with barely half its usual rain.' });
    out.moment = { k: g.label(R.t), h: 'Drought', p: 'The wet has failed and the Barkly is drought-declared. What grass there is has to last until the storms come back, and every decision now is about how many cattle it can carry.' };
  }
  if (before.drought && R.weather.rain > 60 && rainRatio > 1.2 && !st.seen['break-' + R.t]) {
    st.seen['break-' + R.t] = 1;
    record(S, { kind: 'weather', h: 'The drought breaks', b: `${R.weather.rain} mm. The first real rain in a long time.` });
    out.moment = { k: g.label(R.t), h: 'Rain', p: `${R.weather.rain} millimetres in the gauge. It ran off the workshop roof, filled the turkey nest and kept falling. You stood on the verandah and listened to it.`, rain: true };
  } else if (!before.drought && !now.drought && R.weather.rain > 220 && rainRatio > 1.8) record(S, { kind: 'weather', h: 'A big wet', b: `${R.weather.rain} mm for the month. The channels are running and the roads are cut.` });
  if (now.musters > 0 && !before.musters && !st.seen.firstMuster) { st.seen.firstMuster = 1; record(S, { kind: 'milestone', h: 'First muster', b: (R.jobs?.muster || []).map(id => g.meta(id).name).join(', ') + ' through the yards.' }); }
  if (now.brandT > before.brandT && S.herd.lastBrand) record(S, { kind: 'event', h: 'Mustering finished for the year', b: `${n0(S.herd.lastBrand.weaned)} calves weaned, ${Math.round(S.herd.lastBrand.rate * 100)} for every hundred breeders.` });
  for (const k of now.own) if (!before.own.includes(k) && BUILT[k]) record(S, { kind: 'milestone', h: BUILT[k], b: '' });
  if (now.outstation && !before.outstation) record(S, { kind: 'milestone', h: g.pad('outstation').owned ? 'Lancewood Outstation is ours' : 'Leased Lancewood Outstation', b: '1,900 square kilometres of downs next door.' });
  if (now.waters > before.waters) record(S, { kind: 'event', h: now.waters - before.waters > 1 ? 'Put down new bores' : 'Put down a new bore', b: `${now.waters} working waters on the station.` });
  if (now.lxBan && !before.lxBan) record(S, { kind: 'setback', h: 'Live export suspended', b: 'No boats are loading in Darwin.' });
  if (!now.lxBan && before.lxBan) record(S, { kind: 'event', h: 'The boats are loading again', b: 'Live export has resumed.' });
  if (now.hands > before.hands) record(S, { kind: 'event', h: 'Took on another station hand', b: '' });
  if (R.m === 5) record(S, { kind: 'event', h: `End of the ${g.year(R.t)} financial year`, b: 'Books closed on 30 June.' });
  return out;
}

// ---------- Portrait and plate HTML ----------
// A character may have a painted stand-in (js/portraits.js); otherwise a monogram plate holds the frame until art is installed.
const DRAWN = {};
export function setDrawnPortrait(id, svg) { DRAWN[id] = svg; }
export function portraitHtml(id, { expr, size = 64, cls = '' } = {}) {
  const c = CAST[id]; if (!c) return '';
  const init = c.name.split(' ').map(w => w[0]).join('').slice(0, 2);
  const fb = DRAWN[id] ? `<div class="drawn">${DRAWN[id]}</div>` : `<div class="mono"><b>${esc(init)}</b><span>${esc(c.role)}</span></div>`;
  return `<div class="portrait ${cls}" style="--pc1:${c.c[0]};--pc2:${c.c[1]};--ps:${size}px" data-art-keys="${chainCharacter(id, expr).filter(Boolean).join('|')}" data-alt="${esc(c.name)}, ${esc(c.role.toLowerCase())}">${fb}</div>`;
}
export function plateHtml({ mood = 'harvest', event, env, season, state, cls = 'art' } = {}) {
  const keys = chainScene({ event, env, season, state }).filter(Boolean).join('|');
  return `<div class="${cls}" data-art-keys="${keys}" data-alt=""><div class="plate" data-mood="${mood}"><div class="sun"></div><div class="trees"></div></div></div>`;
}
// The art library is keyed by southern seasons. The wet reads as summer, the dry as winter.
export function seasonKey(m) { return ['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'][m]; }
export function moodFor(g, m) {
  const S = g.S; if (S.mods.drought > S.t) return 'drought';
  return ({ summer: 'green', autumn: 'harvest', winter: 'dusk', spring: 'dusk' })[seasonKey(m)];
}
