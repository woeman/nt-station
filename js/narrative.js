// The people and institutions of the Yarran Valley, how each event is staged, and the farm's story.
// This layer is presentation only: it never touches the economy or the random number stream,
// so the simulation gives identical books with or without it. Its own state lives in S.story.
import { chainCharacter, chainScene } from './assets.js';

const $ = n => (n < 0 ? '−$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-AU');
const pc = x => Math.round(x * 100) + '%';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Cast ----------
// Openers vary with standing: [warm, even, cool]. Standing never changes prices, odds or outcomes.
export const CAST = {
  tom: { name: 'Tom', role: 'Farmhand', org: 'Kurrajong Downs', c: ['#5B5A44', '#33332A'], env: 'machinery-shed', blurb: 'Grew up on a place out past Yarran. Good with sheep, quiet with people, works until the job is done.',
    open: ['Tom catches you at the shed door, hat in hand.', 'Tom finds you in the yard.', 'Tom keeps it short. He has been short with you lately.'] },
  diane: { name: 'Diane Kowalski', role: 'Bank manager', org: 'Rural Bank, Yarran branch', c: ['#4B5463', '#2A2F37'], env: 'bank-office', blurb: 'Has run the Yarran branch through two droughts and a flood. Fair, careful, and she reads every page.',
    open: ['Diane closes the office door and pours two cups of tea.', 'Diane has your file open on the desk.', 'Diane does not offer tea this time. The file is already open.'] },
  sunil: { name: 'Sunil', role: 'Accountant', org: 'Main Street, Yarran', c: ['#56503F', '#302D25'], env: 'accountant-office', blurb: 'Does the books for half the district. Patient with questions, impatient with shoeboxes of receipts.',
    open: ['Sunil has the kettle on and the spreadsheets printed.', 'Sunil rings to walk you through the numbers.', 'Sunil emails first, then rings to make sure you read it.'] },
  gus: { name: 'Gus Pappas', role: 'Neighbouring farmer', org: 'Pappas Vineyard', c: ['#5D4B3E', '#352A22'], env: 'boundary-fence', blurb: 'Grows wine grapes over the eastern boundary. Generous in a good year, loud in a bad one.',
    open: ['Gus leans on the boundary gate and waves you over.', 'Gus pulls his ute up at your gate.', 'Gus does not get out of the ute.'] },
  fiona: { name: 'Fiona', role: 'Wool broker', org: 'Yarran Wool Brokers', c: ['#5E5848', '#36322A'], env: 'woolshed', blurb: 'Has classed wool on every board in the valley. Knows the buyers in Melbourne by first name.',
    open: ['Fiona pulls a lock of your wool from her pocket and grins.', 'Fiona rings from the wool store.', 'Fiona is all business today.'] },
  craig: { name: 'Craig', role: 'Stock and station agent', org: 'Yarran Stock and Station', c: ['#4F5A47', '#2D3328'], env: 'saleyards', blurb: 'Sells land, stock and gossip. Has a cane, a ute full of brochures and a long memory.',
    open: ["Craig rings early. He has heard something, and he's told you first.", 'Craig drops by with a brochure.', 'Craig rings, though you suspect you are not the first call.'] },
  ray: { name: 'Ray', role: 'Harvest contractor', org: 'Ray Contract Harvesting', c: ['#5A4E3A', '#332C21'], env: 'machinery-shed', blurb: 'Runs three headers from Griffith to the Victorian border. Sleeps in the cab in November.',
    open: ['Ray rings from the cab. You can hear the header behind him.', 'Ray rings between jobs.', "Ray's message is brief."] },
  mel: { name: 'Mel', role: 'Farm shop manager', org: 'The farm shop', c: ['#5F4D45', '#372B27'], env: 'farm-shop', blurb: 'Came from a city bakery. Knows flour, knows customers, and is learning about wheat.',
    open: ['Mel bursts into the office, phone in hand.', 'Mel catches you at the shop counter.', 'Mel has written it down so she gets it right.'] },
  leanne: { name: 'Leanne Ho', role: 'Insurance broker', org: 'Yarran Rural Insurance Brokers', c: ['#4D5559', '#2B3033'], env: 'kitchen', blurb: 'Places cover for most farms in the district and has stood in a lot of burnt sheds.',
    open: ['Leanne arrives with her clipboard and an assessor.', 'Leanne rings about the claim.', 'Leanne sends the paperwork ahead.'] },
  marg: { name: 'Marg Kelly', role: 'Neighbour', org: "Kelly's Block", c: ['#5B5546', '#34302A'], env: 'verandah', blurb: 'Has run the block next door for forty-one years. Knows every paddock and most of the people.',
    open: ['Marg leans over the fence.', 'Marg drops by.', 'Marg drops by.'] },
  priya: { name: 'Priya', role: 'Agronomist', org: 'On retainer', c: ['#4E5A4C', '#2C332B'], env: 'creek-flat', blurb: 'Walks every paddock with a soil probe. Will tell you what you do not want to hear.',
    open: ['', '', ''] },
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
};
export const INST = {
  'Bureau of Meteorology': { name: 'Bureau of Meteorology', dept: 'Seasonal climate outlook, Riverina district', seal: 'met', kind: 'bulletin' },
  'Rural Fire Service': { name: 'Rural Fire Service', dept: 'Yarran brigade, fire danger warning', seal: 'fire', kind: 'letter' },
  'Rural Wire': { name: 'The Rural Wire', dept: 'Markets, policy and the land', seal: 'wire', kind: 'paper' },
  'Local Land Services': { name: 'Local Land Services', dept: 'Riverina region, pest animal programme', seal: 'land', kind: 'letter' },
  'Coreway Supermarkets': { name: 'Coreway Supermarkets', dept: 'Livestock procurement', seal: 'corp', kind: 'letter' },
  'Clean Energy Regulator': { name: 'Clean Energy Regulator', dept: 'Emissions reduction fund', seal: 'gov', kind: 'letter' },
  'Harrow Family Office': { name: 'Harrow Family Office', dept: 'Private capital, Sydney', seal: 'coin', kind: 'letter' },
  'Pinnacle Commodities': { name: 'Pinnacle Commodities', dept: 'Grain trading desk', seal: 'coin', kind: 'letter' },
  'Regional Investment Corporation': { name: 'Regional Investment Corporation', dept: 'Farm business loans', seal: 'gov', kind: 'letter' },
  'Agrimax Holdings': { name: 'Agrimax Holdings', dept: 'Office of the Managing Director', seal: 'corp', kind: 'letter' },
};
export function sealSvg(k) { return `<svg viewBox="0 0 24 24" aria-hidden="true">${SEAL[k] || SEAL.wire}</svg>`; }

// Who speaks for an event's "from" line.
export function speakerOf(from) {
  const f = from || '';
  for (const [id, c] of Object.entries(CAST)) if (f.includes(c.name.split(' ')[0]) && !(id === 'tom' && /Tomorrow/.test(f))) return id;
  return null;
}

// ---------- How each event is staged ----------
// tier: major (full encounter), minor (encounter, lighter), routine (newspaper or bulletin dispatch).
// focus: [x, z, distance] for the camera before the scene opens. rel: per-choice standing changes.
const W = 'routine', MI = 'minor', MA = 'major';
export const STAGE = {
  outlook: { tier: W, mood: 'storm', season: true, facts: g => { const f = g.S.climate.forecast; return [['El Niño (drier)', pc(f.el)], ['La Niña (wetter)', pc(f.la)], ['Neutral', pc(Math.max(0, 1 - f.el - f.la))]]; } },
  annual: { tier: MI, cast: 'sunil', expr: 'neutral', mood: 'office', why: 'Profit and cash are different things. The annual report shows both, and the bank will read it.',
    facts: g => { const y = g.S.ledger.prev; return y ? [['Net profit after tax', $(y.is.np), y.is.np < 0 ? 'neg' : 'pos'], ['Revenue', $(y.is.rev)], ['Operating cash flow', $(y.cf.opT)], ['Tax due December', $(y.tax)]] : []; }, rel: [[['sunil', 1]], []] },
  injury: { tier: MA, cast: 'tom', expr: 'hurt', focus: [-30, -34, 90], mood: 'dusk', why: 'An injured worker is a cost, a legal duty and a test of how you run the place. SafeWork will want to see fatigue controls.',
    facts: g => [['Staff on the books', String(g.S.staff.farmhand)], ['Team morale', Math.round(g.S.staff.morale) + '/100'], ['Workers comp', 'Compulsory, held'], ['Cash', $(g.S.cash), g.S.cash < 0 ? 'neg' : '']], rel: [[['tom', 2]], [['tom', -2], ['marg', -1]]] },
  covenant: { tier: MA, cast: 'diane', expr: 'concerned', focus: [-8, 10, 120], mood: 'office', why: 'A covenant is a promise in the loan contract. Breach it for long enough and the bank can take control of the farm.',
    facts: g => [['Equity ratio', pc(g.equityRatio()), 'neg'], ['Covenant', '50%'], ['Receivers below', '35%'], ['Total debt', $(g.totalDebt())]], rel: [[['diane', 1]], [['diane', -1]]] },
  'fert-spike': { tier: W, mood: 'office', facts: g => [['Urea, landed', $(g.usd('urea') / g.S.macro.fx) + '/t'], ['Pre-buy cost', $(870 * 70 * g.nPrice())]] },
  corridor: { tier: W, mood: 'harvest', facts: g => [['Local wheat', $(g.price('wheat')) + '/t', 'pos'], ['Grain in the silo', Math.round(g.S.silo.wheat.t) + ' t']] },
  bumper: { tier: W, mood: 'harvest', facts: g => [['Local wheat', $(g.price('wheat')) + '/t', 'neg'], ['Grain in the silo', Math.round(g.S.silo.wheat.t) + ' t']] },
  tariff: { tier: W, mood: 'storm' }, strike: { tier: W, mood: 'storm' },
  locusts: { tier: MI, mood: 'drought', focus: [-110, 15, 220], why: 'Spraying only works if nearly everyone pays. Each farm is tempted to let the others carry it.',
    facts: g => { const ha = g.S.paddocks.filter(p => p.crop).reduce((s, p) => s + g.meta(p.id).ha, 0); return [['Cropped area', ha.toLocaleString() + ' ha'], ['Your share', $(ha * 14)]]; }, rel: [[['gus', 1], ['marg', 1]], [['gus', -1], ['marg', -1]]] },
  drift: { tier: MA, cast: 'gus', expr: 'angry', focus: [160, 120, 160], mood: 'green', why: 'Harm you do to a neighbour is a cost you did not pay for. The law can make you pay it, and so can the neighbourhood.',
    facts: g => [['Gus wants', $(22000), 'neg'], ['Public liability', g.S.ins.pol.liability.on ? 'Held, $1,000 excess' : 'Not held', g.S.ins.pol.liability.on ? '' : 'neg'], ['Legal fees to dispute', $(6000)]], rel: [[['gus', 2]], [['gus', -3]]] },
  lambdeal: { tier: MI, mood: 'office', facts: g => [['Fixed price', $(g.lambPrice() * 0.95) + '/head'], ['Saleyard today', $(g.lambPrice()) + '/head'], ['Lambs on hand', g.S.flock.lambs.toLocaleString()]] },
  mulesing: { tier: MI, cast: 'fiona', expr: 'serious', focus: [-30, -34, 110], why: 'Buyers are paying for how the wool is grown, not only for the wool. That premium comes with work.',
    facts: g => [['Premium, non-mulesed', '+12%', 'pos'], ['Ewes', g.S.flock.ewes.toLocaleString()], ['Wool price', '$' + g.woolPrice().toFixed(2) + '/kg']], rel: [[['fiona', 1]], [['fiona', -1]]] },
  carbon: { tier: MI, mood: 'green', facts: g => { const a = g.active(), avg = a.reduce((s, p) => s + p.soil, 0) / a.length; return [['Average soil health', avg.toFixed(0)], ['Registration', $(15000)], ['Commitment', '25 years']]; } },
  kelly: { tier: MA, cast: 'craig', expr: 'pleased', focus: [110, 140, 200], mood: 'harvest', why: "Land next door comes up once in a generation. Buying means debt; leasing means flexibility; letting it go means someone else farms it.",
    facts: g => { const p = g.S.macro.landIdx * 1.06; return [['Area', '380 ha'], ['Likely price', $(p) + '/ha'], ['All up', $(p * 380)], ['Lease', $(p * 380 * 0.045) + ' a year']]; }, rel: [[['craig', 1], ['marg', 2]], [['craig', 1], ['marg', 1]], []] },
  investor: { tier: MI, mood: 'office', why: 'Equity never has to be repaid, but it never stops being owed a share.',
    facts: g => [['Offer', $(650000), 'pos'], ['For', '20% of profits, for ever'], ['Implied value', $(650000 / 0.2)], ['Market value of your equity', $(g.netWorthMarket())]] },
  fixrate: { tier: MI, cast: 'diane', expr: 'neutral', mood: 'office', focus: [-8, 10, 140],
    facts: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); const fix = g.S.macro.cash + 2.55 + 0.35 + (g.S.macro.infl > 3 ? 0.25 : -0.1); return l ? [['Variable now', g.loanRate(l).toFixed(2) + '%'], ['Fixed, 3 years', fix.toFixed(2) + '%'], ['Mortgage balance', $(l.bal)]] : []; } },
  contractor: { tier: MI, cast: 'ray', expr: 'weary', focus: [100, 20, 220], mood: 'harvest', why: 'Owning a header costs money all year. Hiring one costs a place in the queue.',
    facts: g => { const ha = g.S.paddocks.filter(p => p.crop).reduce((s, p) => s + g.meta(p.id).ha, 0); return [['Crop waiting', ha.toLocaleString() + ' ha'], ['Priority fee', $(12000)]]; }, rel: [[['ray', 1]], []] },
  trader: { tier: MI, mood: 'office', why: 'A higher price is only worth it if the buyer pays.',
    facts: g => { const c = ['wheat', 'canola', 'barley', 'sorghum'].find(c => g.S.silo[c].t > 300); return c ? [['Premium', '+$20/t', 'pos'], ['Terms', '60 days'], ['Buyer rating', 'Unrated', 'neg']] : []; } },
  influencer: { tier: MI, cast: 'mel', expr: 'excited', focus: [-36, 30, 90], facts: g => [['Brand awareness', Math.round(g.S.shop.aware)], ['Mill capacity', g.S.shop.cap.toLocaleString() + ' bags']], rel: [[['mel', 1]], []] },
  rival: { tier: MI, cast: 'mel', expr: 'concerned', focus: [-36, 30, 90], facts: g => [['Your price', '$' + g.S.shop.price.toFixed(2)], ['Foot traffic', '−20%', 'neg']], rel: [[], [['mel', 1]], [['mel', -1]]] },
  incentive: { tier: MI, cast: 'mel', expr: 'neutral', focus: [-36, 30, 90], why: 'People do what they are paid to do. Choose what you want Mel to care about.', rel: [[['mel', 2]], [['mel', 2]], [['mel', -2]]] },
  pricewar: { tier: W, mood: 'office' }, recession: { tier: W, mood: 'storm' }, oil: { tier: W, mood: 'dusk' }, fxslump: { tier: W, mood: 'storm' },
  writeoff: { tier: MI, cast: 'sunil', expr: 'pleased', mood: 'office', why: 'Tax timing is not profit, but cash saved this year is cash you can use.' },
  droughtloan: { tier: MA, mood: 'drought', shot: [[18, 16, -44], [-24, 0, -16]], scene: 'drought', why: 'Cheap money in a drought buys time. It still has to be repaid when the rain comes.',
    facts: g => [['Dam', pc(g.S.climate.dam), g.S.climate.dam < 0.3 ? 'neg' : ''], ['Loan offered', $(400000)], ['Fixed rate', '2.75%'], ['Cash', $(g.S.cash), g.S.cash < 0 ? 'neg' : '']] },
  coldsnap: { tier: MI, mood: 'winter', focus: [-120, -110, 200], facts: g => [['Ewes lambing', g.S.flock.ewes.toLocaleString()], ['Shelterbelts', g.S.own.shelter ? 'Planted' : 'None', g.S.own.shelter ? 'pos' : 'neg'], ['A casual for August', $(7200)]] },
  wageclaim: { tier: MA, cast: 'tom', expr: 'neutral', focus: [18, -12, 80], mood: 'dusk', why: 'A pay rise that only matches inflation leaves Tom where he was. Less than that is a pay cut in real terms.',
    facts: g => [['Inflation', g.S.macro.infl.toFixed(1) + '%'], ['Ask, above award', '+4%'], ['Team morale', Math.round(g.S.staff.morale) + '/100']], rel: [[['tom', 2]], [['tom', -1]]] },
  fire: { tier: MA, mood: 'fire', shot: [[-40, 46, -30], [-300, 90, -330]], scene: 'fire', why: 'Insurance pays for what is lost. Firebreaks decide how much is lost.',
    facts: g => { const P = g.S.ins.pol.property; return [['Property cover', P.on ? pc(P.sum) + ' of value' : 'None', P.on ? '' : 'neg'], ['Excess', P.on ? $(P.excess) : 'n/a'], ['Flock', g.S.flock.ewes.toLocaleString() + (g.S.ins.pol.livestock.on ? ', insured' : ', uninsured')], ['Crews tonight', $(9000)]]; } },
  flood: { tier: MA, mood: 'flood', shot: [[-30, 46, 120], [-140, 0, 10]], scene: 'flood', why: 'Standard farm cover excludes flood. Fresh silt is the one thing the water leaves that is worth having.',
    facts: g => [['Creek Flat', g.pad('creek').crop ? 'Crop under water' : 'Fallow'], ['Flood cover', g.S.ins.pol.property.flood ? 'Added' : 'Excluded', g.S.ins.pol.property.flood ? 'pos' : 'neg']] },
  bankreview: { tier: MI, cast: 'diane', expr: 'neutral', focus: [-8, 10, 140], mood: 'office', why: "The bank's three tests decide what it will lend you next year.",
    facts: g => { const c = g.bankCheck(0); return [['Equity ratio', pc(c.eqr), c.eqr < 0.5 ? 'neg' : 'pos'], ['Debt to land', pc(c.lvr), c.lvr > 0.6 ? 'neg' : ''], ['Interest cover', c.ic === null ? 'n/a' : c.ic.toFixed(1) + '×', c.ic !== null && c.ic < 1.5 ? 'neg' : ''], ['Overdraft limit', $(g.S.odLimit)]]; }, rel: [[], []] },
  takeover: { tier: MA, mood: 'dusk', focus: [-8, 10, 260], why: 'A fair price for the farm is not the same as what the farm is worth to you.',
    facts: g => { const o = g.netWorthMarket() * 1.06 + g.totalDebt(); return [['Offer', $(o), 'pos'], ['Debt they assume', $(g.totalDebt())], ['Your equity, market', $(g.netWorthMarket())]]; } },
};
const DEFAULT_STAGE = { tier: MI };
export function stageOf(id) { return STAGE[id] || DEFAULT_STAGE; }

// ---------- Story state ----------
export function ensure(S) {
  if (!S.story) {
    // A save from before the story layer starts its story today, without replaying milestones it has already passed.
    S.story = { rel: {}, chron: [], seen: {}, snap: null };
    if ((S.stats?.harvests || 0) > 0) S.story.seen.firstHarvest = 1;
    S.story.chron.push({ t: S.t || 0, kind: 'milestone', h: S.t ? 'The farm diary begins' : `Took over ${S.farmName || 'the farm'}`, b: S.t ? 'Earlier seasons went unrecorded.' : '1,350 ha in the Yarran Valley, a mortgage with Rural Bank and 1,600 Merino ewes.' });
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

// Called after an event is resolved: standing and the farm's story.
export function afterEvent(g, ev, idx, res, label) {
  const s = stageOf(ev.id);
  adjust(g.S, (s.rel || [])[idx]);
  const text = typeof res === 'string' && res !== 'claim' && !res.startsWith('open:') ? res : '';
  const kind = ['fire', 'flood', 'covenant', 'injury', 'drift'].includes(ev.id) ? 'setback' : ['kelly', 'investor', 'carbon', 'takeover'].includes(ev.id) ? 'milestone' : ['outlook', 'coldsnap', 'droughtloan'].includes(ev.id) ? 'weather' : 'event';
  if (s.tier !== 'routine' || ['corridor', 'tariff', 'recession'].includes(ev.id)) record(g.S, { kind, h: ev.title, b: [label && label !== 'Noted' ? label + '.' : '', text].filter(Boolean).join(' '), ev: ev.id });
}

// ---------- The month in the farm's story ----------
export function snapshot(g) { const S = g.S; return { drought: S.mods.drought > S.t, harvests: S.stats.harvests, own: Object.keys(S.own).filter(k => S.own[k]), kelly: !!(g.pad('kelly').owned || g.pad('kelly').leased), dam: S.climate.dam, farmhand: S.staff.farmhand, burnt: S.mods.burnt > S.t }; }
const BUILT = { header: 'Bought a header', silos: 'Built new grain silos', solar: 'Put solar on the shed', shop: 'Opened the farm shop', shelter: 'Planted shelterbelts', precision: 'Fitted precision guidance', yards: 'Rebuilt the sheep yards' };
// Returns a moment to stage before the month report, if this month deserves one.
export function reviewMonth(g, R, before) {
  const S = g.S, now = snapshot(g), st = ensure(S), out = { moment: null };
  const rainRatio = R.weather.rain / Math.max(1, R.weather.mean);
  if (now.drought && !before.drought) {
    record(S, { kind: 'weather', h: 'Drought declared', b: `${R.weather.rain} mm for the month. The district is officially in drought.` });
    out.moment = { k: g.label(R.t), h: 'Drought', p: 'The district is drought-declared. Dams are dropping, the feed is going, and every decision now is about getting through.' };
  }
  if (before.drought && rainRatio > 1.35 && !st.seen['break-' + R.t]) {
    st.seen['break-' + R.t] = 1;
    record(S, { kind: 'weather', h: 'The drought breaks', b: `${R.weather.rain} mm. The first real rain in months.` });
    out.moment = { k: g.label(R.t), h: 'Rain', p: `${R.weather.rain} millimetres on the gauge. It ran off the shed roof, filled the tanks and kept falling. You stood on the verandah and listened to it.`, rain: true };
  } else if (!before.drought && !now.drought && R.weather.rain > 120 && rainRatio > 2.2) record(S, { kind: 'weather', h: 'A big wet', b: `${R.weather.rain} mm, more than twice the usual.` });
  if (now.harvests > before.harvests && !st.seen.firstHarvest) { st.seen.firstHarvest = 1; record(S, { kind: 'milestone', h: 'First harvest', b: (R.jobs.harvest || []).map(id => g.meta(id).name).join(', ') + ' off and in the silo or sold.' }); }
  for (const k of now.own) if (!before.own.includes(k) && BUILT[k]) record(S, { kind: 'milestone', h: BUILT[k], b: '' });
  if (now.kelly && !before.kelly) record(S, { kind: 'milestone', h: g.pad('kelly').owned ? `${g.pad('kelly').name} is ours` : `Leased ${g.pad('kelly').name.replace(/^The /, 'the ')}`, b: '380 ha of grey clay next door.' });
  if (now.dam < 0.15 && before.dam >= 0.15) record(S, { kind: 'setback', h: 'The dam is nearly dry', b: 'Carting water for stock.' });
  if (now.farmhand > before.farmhand) record(S, { kind: 'event', h: 'Took on another farmhand', b: '' });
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
export function seasonKey(m) { return ['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'][m]; }
export function moodFor(g, m) {
  const S = g.S; if (S.mods.burnt > S.t) return 'fire'; if (S.mods.drought > S.t) return 'drought';
  return ({ summer: 'harvest', autumn: 'dusk', winter: 'winter', spring: 'green' })[seasonKey(m)];
}
