// Interface: HUD, dock, drawer tabs, paddock labels, charts, month reports and event cards.
import { seasonChip } from './oz-station.js';
import { stationMapSVG } from './farm-map.js';
import { PADDOCKS, LAND, CLASSES, SALE_CLASSES, SALE_NAMES, CHANNELS, EXPORT_SEASON, STAFF, CASUAL_WAGE, OWNER_PACKAGE, SUPP, INVEST, DRY_HOLE_COST, DRY_HOLE_ODDS, WATER_KM2,
  CONCEPTS, CATS, MONTHS, MONTHS_LONG, SEASON, RAIN_MEAN, WET_MONTHS, MUSTER_MONTHS, ROUND_OF, POLICIES, PERILS, COSMETICS, ACHIEVEMENTS } from './data.js';
import { annuity, npv, irr, ACCT, SAFE_USE } from './sim.js';
import * as Art from './assets.js';
import { installScenes } from './scenes.js';
import { glyph, stateColour, legendHtml } from './a11y.js';
import { openHowTo } from './howto.js';
import { sheet } from './title.js';
import { CAST, portraitHtml, standing, standingPips, standingText, ensure as ensureStory } from './narrative.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function money(n) { const a = Math.abs(n), s = n < -0.5 ? '−' : ''; if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`; if (a >= 1e5) return `${s}$${Math.round(a / 1e3)}k`; if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(1)}k`; return `${s}$${Math.round(a).toLocaleString('en-AU')}`; }
const full = n => (n < -0.5 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-AU');
const signed = n => (n > 0.5 ? '+' : '') + money(n);
const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
const cls = n => (n < -0.5 ? 'neg' : n > 0.5 ? 'pos' : '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const n0 = n => Math.round(n).toLocaleString('en-AU');
const kg = n => '$' + n.toFixed(2) + '/kg';
const listOf = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const row = (k, v, c = '') => `<div class="row"><span class="k">${k}</span><span class="x ${c}">${v}</span></div>`;

// ---------- Small read-outs the interface works out for itself (pure, so they can be tested without a page) ----------
/** Months of feed a paddock should have in front of it: enough to reach the next wet, as the simulation judges it. */
export function monthsAhead(m) { return WET_MONTHS.includes(m) ? 3 : ((10 - m + 12) % 12) + 3; }
/** The wet season in a rainfall record whose last entry is the month before m: total so far (or the last full wet), its long-run average, and whether more is to come. */
export function wetSeason(rain, m) {
  const n = rain.length, mo = j => (((m - 1 - j) % 12) + 12) % 12, isWet = x => WET_MONTHS.includes(x);
  if (isWet(m) && !isWet(mo(0))) return { total: 0, mean: 0, months: 0, live: true };
  let k = 0; while (k < n && !isWet(mo(k))) k++;
  let total = 0, mean = 0, months = 0;
  while (k < n && isWet(mo(k))) { total += rain[n - 1 - k]; mean += RAIN_MEAN[mo(k)]; months++; k++; }
  return { total, mean, months, live: isWet(m) };
}
/** How a paddock's feed stands against what it needs to reach the next wet. */
export function feedState(g, p) {
  const fm = g.feedMonths(p), r = fm / monthsAhead(g.moy());
  if (p.ae < 20) return { key: 'empty', word: 'No cattle', fm, r };
  const key = r >= 1.5 ? 'plenty' : r >= 1 ? 'enough' : r >= 0.6 ? 'tight' : 'short';
  return { key, word: { plenty: 'Plenty of feed', enough: 'Enough feed', tight: 'Feed is tight', short: 'Feed running out' }[key], fm, r };
}
export function condState(c) { const key = c >= 70 ? 'plenty' : c >= 55 ? 'enough' : c >= 40 ? 'tight' : 'short'; return { key, word: { plenty: 'Good', enough: 'Fair', tight: 'Poor', short: 'Degraded' }[key] }; }
/** The months a boat can be contracted for from month t: [calendar month, game month]. */
export function forwardMonths(g) { const out = []; for (let k = 0; k <= 8; k++) { const m = g.moy(g.S.t + k); if (MUSTER_MONTHS.includes(m)) out.push([m, g.S.t + k]); } return out; }
/** What a firebreak grading run would cost today (the same sum the simulation charges). */
export function breaksCost(g) { const km = g.active().reduce((s, p) => s + Math.sqrt(g.meta(p.id).km2) * 4, 0); return { km, cost: km * 95 * g.S.macro.costIdx * g.fuelF() }; }
/** Head the sale policy would draft at a full muster round, by sale class. */
export function saleHead(g, c) { const H = g.S.herd; return c === 'culls' ? Math.round(H.breeders * H.cull) : c === 'heifers2' ? g.surplusHeifers() : H[c]; }
// A land type's name mid-sentence: lower case, except a proper name such as Mitchell grass.
const landLc = n => /^Mitchell/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1);
const fmTxt = fm => fm >= 24 ? '24 months or more' : fm >= 2 ? `${Math.round(fm)} months` : `${fm.toFixed(1)} months`;

const ICONS = {
  paddocks: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  flock: '<path d="M5 9c0-2 2-3 4-3h6c2.5 0 4 1.5 4 4v3.5c0 1-.6 1.5-1.5 1.5M5 9l-2-2.5M5 9l-1.5 3 2 1.5 1.5-1"/><path d="M8 14v5M11 15v4M16 15v4M18.5 15v4M7 6L5.5 4M10 6l1.5-2"/>',
  markets: '<path d="M4 19V5M4 19h16"/><path d="M7 15l3.5-4 3 2.5L19 7"/>',
  finance: '<path d="M3 9.5L12 4l9 5.5M5 10v7.5M9.5 10v7.5M14.5 10v7.5M19 10v7.5M3 20h18"/>',
  ledger: '<path d="M6 3.5h11.5v17H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M8.5 8h6M8.5 11.5h6M8.5 15h4"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.3"/><path d="M15.8 14a4.6 4.6 0 0 1 4.9 5"/>',
  business: '<path d="M12 3v7M8.5 5.5L12 3l3.5 2.5"/><path d="M5 20l3.5-10h7L19 20M7 15h10M3.5 20h17"/>',
  almanac: '<path d="M12 6.5c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5V20.5"/>',
  insurance: '<path d="M12 3.5l7.5 3v5.5c0 4.6-3.2 7.6-7.5 8.5-4.3-.9-7.5-3.9-7.5-8.5V6.5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  homestead: '<path d="M3 11l9-6.5 9 6.5"/><path d="M5 10v10h14V10M3 13h18"/><path d="M10 20v-5h4v5"/>',
  weather: '<path d="M6.5 17.5a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path d="M8 20.5l.8-1.6M12 20.5l.8-1.6M16 20.5l.8-1.6"/>',
  district: '<path d="M4 20V9l4-3 4 3v11M12 20v-7l4-3 4 3v7M3 20h18"/><path d="M7 13h2M7 16h2"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v9a2 2 0 0 1-2 2M7 8.5h7M7 12h7M7 15.5h4"/>',
};
const TABS = [['paddocks', 'Country'], ['flock', 'Cattle'], ['weather', 'Weather'], ['markets', 'Markets'], ['finance', 'Finance'], ['insurance', 'Insurance'], ['ledger', 'Ledger'], ['people', 'People'], ['business', 'Development'], ['homestead', 'Homestead'], ['district', 'District'], ['news', 'News'], ['almanac', 'Almanac']];
const KICKER = { paddocks: 'Plan of the lease', flock: 'Stock register', weather: 'Rainfall record', markets: 'Cattle market bulletin', finance: 'Rural Bank, Tennant Creek', insurance: 'Policy dossier', ledger: 'General ledger', people: 'The stock camp', business: 'Capital works', homestead: 'The homestead', district: 'Tennant Creek and the tableland', news: 'The Barkly Advocate', almanac: "The Station Almanac" };
// The District record is drawn by tab_barkly, so nothing else that defines a tab_district can replace it.
const TAB_FN = { district: 'tab_barkly' };
const SEP_AFTER = { weather: 1, ledger: 1, homestead: 1 };
const CAL = {
  0: 'The wet. Roads cut. Calving is counted', 1: 'The wet. Roads cut', 2: 'A new station year begins as the wet ends',
  3: 'First-round mustering opens. Roads open. Firebreaks and early burning can start', 4: 'Bulls are replaced. Wild dog baiting', 5: 'Financial year ends 30 June. Last month for early burning',
  6: 'Insurance renews. Award wages rise. Last month of the first round and for grading firebreaks', 7: 'Second-round mustering opens. Fire season begins', 8: 'Bureau outlook for the wet. Rain cover goes on sale',
  9: 'Last mustering month. Bank review. Last month for rain cover', 10: 'The build-up. The Bureau firms its outlook. Storms and lightning', 11: 'The wet sets in. Roads cut until April',
};
// The usual colour for each paddock state (a11y.js swaps in a colour-blind-safe set when asked).
const COL = { plenty: '#5f8048', enough: '#a5a14e', tight: '#c98a35', short: '#a5432c', muster: '#2f5d8a', burnt: '#6b5d48', fire: '#2a2420', empty: '#b49a64', neighbour: '#8b8f86' };
const COND_WORD = h => h >= 0.92 ? 'Fat' : h >= 0.82 ? 'Good' : h >= 0.72 ? 'Fair' : h >= 0.63 ? 'Backward' : 'Poor';

export class UI {
  constructor(game, world, hooks) {
    this.g = game; this.w = world; this.hooks = hooks;
    this.tab = null; this.sel = null; this.lt = 'is'; this.ly = null; this.open = {}; this.asked = {}; this.mapMode = 'feed';
    this.draft = { moveTo: null, moveN: 500, dsCls: 'steers2', dsCh: 'south', dsN: 500, buyCls: 'breeders', buyN: 500, fwdM: null, fwdN: 500, loan: 1000000, yrs: 10, rainTick: 5000 };
    this.charts = {}; this.queue = []; this.busy = false;
    this.build();
  }
  monthName(m) { return MONTHS_LONG[m]; }
  setGame(g) { this.g = g; this.banNoteT = null; this.asked = {}; this.whenFree = null; this.sel = null; this.tab = null; this.closeDrawer(); this.buildLabels(); this.refresh(); }
  // Calls into the 3D world are guarded: the scene may not know a paddock or a method yet, and the records must still work.
  wc(fn, ...a) { try { return this.w && typeof this.w[fn] === 'function' ? this.w[fn](...a) : undefined; } catch (e) { console.warn('world.' + fn, e); return undefined; } }

  build() {
    $('#dock').innerHTML = TABS.map(([id, l]) => `<button data-act="tab" data-id="${id}" aria-pressed="false" title="${KICKER[id]}"><svg viewBox="0 0 24 24">${ICONS[id]}</svg>${l}</button>${SEP_AFTER[id] ? '<span class="sep" aria-hidden="true"></span>' : ''}`).join('');
    document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || this.busy && !el.closest('#modal, #encounter')) return; this.act(el.dataset.act, el.dataset, el); });
    document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el) this.input(el.dataset.in, el.value, el); });
    $('#dClose').onclick = () => this.closeDrawer();
    $('#advance').onclick = () => this.hooks.advance();
    $('#menuBtn').onclick = () => this.menu();
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea, select')) return;
      if ((e.code === 'Enter' || e.code === 'Space') && !this.busy && e.target.closest?.('.fm-pad')) { e.preventDefault(); const el = e.target.closest('.fm-pad'); this.act('pad', el.dataset, el); return; }
      // Enter finishes the month (Space clicks whatever is under the pointer, js/oz-nav.js)
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !this.busy && !e.repeat && performance.now() - (this.quietT || 0) > 700 && $('#modal').classList.contains('hidden') && !this.encOpenNow() && !$('#title').offsetParent && !document.body.classList.contains('observing') && !document.querySelector('.t-sheet') && !(e.target.closest?.('button, a, summary, [role="button"], [role="tab"]') && e.target.matches(':focus-visible') && e.target.id !== 'advance')) { e.preventDefault(); this.hooks.advance(); }
      if (/^[1-4]$/.test(e.key) && (this.encOpenNow() || !$('#modal').classList.contains('hidden')) && this.onChoice) { const b = document.querySelector(`#encounter:not(.hidden) .choice[data-i="${+e.key - 1}"], #modal:not(.hidden) .choice[data-i="${+e.key - 1}"]`); if (b) { e.preventDefault(); b.click(); } return; }
      if (e.code === 'Enter' && this.encOpenNow() && this.onNext && !e.target.closest('button')) { e.preventDefault(); this.onNext(); return; }
      if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden') && this.modalEsc) this.modalEsc(); else this.closeDrawer(); }
    });
    window.addEventListener('resize', () => this.drawCharts());
    this.buildLabels();
  }

  // ---------- HUD ----------
  refresh() {
    const g = this.g, S = g.S, M = S.macro, m = g.moy();
    $('#farmName').textContent = S.farmName;
    const lastRain = S.climate.rain[S.climate.rain.length - 1] ?? 0, prevMean = RAIN_MEAN[(m + 11) % 12], wetR = lastRain / Math.max(1, prevMean);
    const wx = globalThis.__kdWeather;
    const sky = wx && wx.kind === 'dust' ? ['cloud', 'Dust on the wind'] : wx && wx.kind === 'storm' ? ['rain', 'Storms about'] : S.mods.drought > S.t ? ['sun', 'Drought declared'] : !g.roadsOpen() ? ['rain', 'Roads cut'] : prevMean >= 30 && wetR > 1.5 ? ['rain', 'Wet month'] : prevMean >= 30 && wetR < 0.4 ? ['sun', 'Dry month'] : ['cloud', `${lastRain} mm last month`];
    const SKY = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', cloud: '<path d="M6.5 18a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2A3.4 3.4 0 0 1 17 18z"/>', rain: '<path d="M6.5 15a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2A3.4 3.4 0 0 1 17 15z"/><path d="M8 18.5l-.8 2M12 18.5l-.8 2M16 18.5l-.8 2"/>' };
    $('#date').innerHTML = `<b>${MONTHS_LONG[m]} ${g.year()}</b><span>${g.linked ? 'Part of the national economy' : `${plural(g.monthsLeft, 'month')} to go`}</span>${seasonChip(S, m, wx).html}`;
    const ws = wetSeason(S.climate.rain, m), cash = S.cash, shut = g.exportShut();
    $('#gauges').innerHTML = [
      ['finance', cash < 0 ? 'Overdraft' : 'Cash', money(Math.abs(cash)), cash < 0 ? 'neg' : ''],
      ['ledger', 'Net worth', money(g.netWorthMarket()), ''],
      ['flock', 'Cattle', n0(g.head()), ''],
      ['markets', 'Darwin steers', shut ? 'Shut' : kg(g.priceKg('export', 'steers2')), shut ? 'neg' : ''],
      ['finance', 'Cash rate', M.cash.toFixed(2) + '%', ''],
      ['weather', ws.live ? 'Wet so far' : 'Last wet', `${n0(ws.total)} mm`, ws.months >= 3 && ws.total < ws.mean * 0.62 ? 'neg' : ''],
    ].map(([t, l, v, c]) => `<button class="gauge" data-act="tab" data-id="${t}"><div class="l">${l}</div><div class="v ${c}">${v}</div></button>`).join('');
    this.renderTodo();
    $('#advV').textContent = MONTHS_LONG[m];
    $('#advL').textContent = S.over ? 'The game is over' : 'Finish the month';
    $('#advance').disabled = S.over || this.busy;
    const n = S.news[0]; $('#ticker').innerHTML = `<span class="src">Rural Wire</span>${n ? esc(n.text) : 'A quiet week on the Barkly.'}`;
    this.updateLabelText();
    if (this.tab) this.render();
  }

  // ---------- Paddock labels ----------
  buildLabels() {
    $('#labels').innerHTML = PADDOCKS.map(p => `<button class="pl" data-act="pad" data-id="${p.id}" id="pl-${p.id}" style="display:none"><b>${esc(p.name)}</b><span></span></button>`).join('');
    this.updateLabelText();
  }
  // A paddock's state as [words, colour, key]. The key picks its shape (a11y.js), so the state never rests
  // on colour alone; the colour follows the colour-blind setting.
  padStatus(p) { const s = this.padStatus0(p); s[1] = stateColour(s[2], s[1]); return s; }
  padStatus0(p) {
    const S = this.g.S;
    if (!(p.owned || p.leased)) return ['Neighbour, for now', COL.neighbour, 'neighbour'];
    if (S.plan.muster[p.id]) return ['Muster planned', COL.muster, 'muster'];
    if (p.fireT > S.t - 3) return ['Burnt by a fire', COL.fire, 'fire'];
    const fs = feedState(this.g, p);
    return [fs.word, COL[fs.key], fs.key];
  }
  // How the map washes a paddock: by feed on hand, or by land condition.
  padTint(p) {
    if (this.mapMode === 'cond') { const c = condState(p.cond); return { colour: stateColour(c.key, COL[c.key]), level: p.cond / 100, word: `Condition ${Math.round(p.cond)}, ${c.word.toLowerCase()}` }; }
    const fs = feedState(this.g, p);
    return { colour: stateColour(fs.key, COL[fs.key]), level: Math.min(1, fs.r / 2), word: p.ae < 20 ? 'No cattle' : `Feed for ${fmTxt(fs.fm)}` };
  }
  updateLabelText() {
    for (const p of this.g.S.paddocks) { const el = document.getElementById('pl-' + p.id); if (!el) continue; const [t, c, k] = this.padStatus(p); el.querySelector('span').innerHTML = `${glyph(k, c)}${esc(t)}`; el.setAttribute('aria-label', `${el.querySelector('b').textContent}: ${t}`); el.classList.toggle('sel', this.sel === p.id); }
  }
  placeLabels() {
    const w = this.w; if (!w) return;
    let far = false; try { far = w.camera.position.distanceTo(w.controls.target) > 720; } catch { /* no camera yet */ }
    for (const p of PADDOCKS) {
      const el = document.getElementById('pl-' + p.id); if (!el) continue;
      let q = null;
      try { const pad = w.pads && w.pads[p.id]; if (pad && pad.center && !this.hideLabels) { const v = pad.center.clone(); v.y += 8; q = w.project(v); } } catch { q = null; }
      if (!q || !q.vis) { el.style.display = 'none'; continue; }
      el.style.display = ''; el.style.left = q.x.toFixed(1) + 'px'; el.style.top = q.y.toFixed(1) + 'px'; el.classList.toggle('far', far);
    }
  }

  // ---------- Drawer ----------
  openTab(id) {
    if (this.tab === id && !$('#drawer').classList.contains('closed') && !(id === 'paddocks' && this.sel)) { this.closeDrawer(); return; }
    this.tab = id; if (id !== 'paddocks') { this.sel = null; this.wc('select', null); }
    this.g.S.visited[id] = this.g.S.t;
    $('#drawer').classList.remove('closed');
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    this.render(true);
    this.coach && this.coach.notify('tab', id);
  }
  closeDrawer() {
    // Let go of the tab's button (or whatever in the drawer had the keys), so Enter finishes the month, as the
    // button says, and does not press the tab again.
    const a = document.activeElement; if (a && a.closest && a.closest('#dock, #drawer')) a.blur();
    this.tab = null; $('#drawer').classList.add('closed'); document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', 'false')); if (this.sel) { this.sel = null; this.wc('select', null); this.updateLabelText(); } }
  selectPaddock(id) {
    if (!id || !this.g.pad(id)) return;
    this.sel = id; this.wc('select', id); this.wc('focus', id, 300);
    this.draft.moveTo = null; this.draft.moveN = 500;
    this.tab = 'paddocks'; $('#drawer').classList.remove('closed');
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === 'paddocks'));
    this.updateLabelText(); this.render(true);
    this.coach && this.coach.notify('pad', id);
  }
  render(top) {
    const body = $('#dBody'), st = top ? 0 : body.scrollTop;
    this.charts = {};
    const [title, sub, html] = this[TAB_FN[this.tab] || 'tab_' + this.tab]();
    $('#dTitle').textContent = title; $('#dSub').innerHTML = sub || '';
    $('#drawer').dataset.doc = this.tab; $('#dKick').textContent = KICKER[this.tab] || '';
    body.innerHTML = html; body.scrollTop = st;
    this.drawCharts(); Art.hydrate(body);
  }
  part(id, html) { const el = document.getElementById(id); if (el) { el.innerHTML = html; this.drawCharts(); } }
  drawCharts() { for (const id in this.charts) { const el = document.getElementById(id); if (el) { const w = Math.max(240, el.clientWidth || 360); el.innerHTML = this.charts[id](w); } } }

  // ---------- Country ----------
  tab_paddocks() {
    const g = this.g, S = g.S, m = g.moy();
    if (this.sel && g.pad(this.sel)) return this.paddockDetail(g.pad(this.sel));
    const act = g.active(), ae = g.herdAE(), cap = g.ratedCapacity(false), km = act.reduce((s, p) => s + g.meta(p.id).km2, 0), wkm = act.reduce((s, p) => s + g.wateredKm2(p), 0);
    const cond = act.reduce((s, p) => s + p.cond * g.meta(p.id).km2, 0) / Math.max(1, km);
    let h = `<div class="stat"><div><span class="l">Cattle on the place</span><span class="v ${ae > cap * 1.05 ? 'neg' : ''}">${n0(ae)} AE</span></div><div><span class="l">Safe carrying capacity</span><span class="v">${n0(cap)} AE</span></div><div><span class="l">Working waters</span><span class="v">${g.waters()}</span></div></div>`;
    h += `<p class="cap">AE means adult equivalent: the feed one 450 kg steer needs. A cow with a calf counts as more than one, a weaner as about half. Your ${n0(g.head())} head eat like ${n0(ae)} AE.</p>`;
    const map = stationMapSVG({ g, status: p => this.padStatus(p), tint: p => this.padTint(p) });
    const legend = this.mapMode === 'cond'
      ? [['plenty', 'Good condition', COL.plenty], ['enough', 'Fair', COL.enough], ['tight', 'Poor', COL.tight], ['short', 'Degraded', COL.short], ['muster', 'Muster planned', COL.muster], ['fire', 'Burnt by a fire', COL.fire], ['neighbour', 'Neighbour', COL.neighbour]]
      : [['plenty', 'Plenty of feed', COL.plenty], ['enough', 'Enough', COL.enough], ['tight', 'Tight', COL.tight], ['short', 'Running out', COL.short], ['empty', 'No cattle', COL.empty], ['muster', 'Muster planned', COL.muster], ['fire', 'Burnt by a fire', COL.fire], ['neighbour', 'Neighbour', COL.neighbour]];
    h += `<div class="seg" style="margin-top:0"><button data-act="mapMode" data-v="feed" aria-pressed="${this.mapMode === 'feed'}">Colour by feed on hand</button><button data-act="mapMode" data-v="cond" aria-pressed="${this.mapMode === 'cond'}">Colour by land condition</button></div>`;
    h += `<figure class="farm-map-wrap">${map}<figcaption class="cap">Choose a paddock on the plan to see it and work it. Blue dots are working waters, dotted rings are sites worth drilling and a red cross is a bore that is down. A pale band inside the fence means the firebreaks are graded, and diagonal hatching means the paddock has been burnt.</figcaption>${legendHtml(legend)}</figure>`;
    // Station-wide jobs.
    const r = ROUND_OF(m), open = act.filter(p => !g.musterBlock(p.id)), planned = act.filter(p => S.plan.muster[p.id]);
    const cost = planned.reduce((s, p) => s + g.musterCost(p.id), 0), lab = g.labourNow();
    h += `<h3>Mustering</h3>`;
    if (!r) h += `<p>Mustering runs from April to October, in two rounds. The first, April to July, brands and weans the calves and drafts the sale cattle. The second, August to October, picks up what was missed and culls the old cows. Nothing can be mustered in the wet.</p>`;
    else {
      h += `<p>${r === 1 ? 'First round, April to July' : 'Second round, August to October'}. ${open.length ? `<b>${plural(open.length, 'paddock')}</b> can be mustered this month.` : 'Every paddock with cattle has been through the yards this round, or cannot be reached this month.'} ${planned.length ? `Planned so far: ${listOf(planned.map(p => g.meta(p.id).name))}, costing about <b>${money(cost)}</b> in helicopters and camp costs.` : 'Nothing is planned yet.'}</p>`;
      if (planned.length) h += `<div class="meter"><i class="${lab.need > lab.supply ? 'r' : 'g'}" style="width:${Math.min(100, lab.need / Math.max(lab.need, lab.supply) * 100)}%"></i><u style="left:${Math.min(100, lab.supply / Math.max(lab.need, lab.supply) * 100)}%"></u></div><p class="cap ${lab.need > lab.supply * 1.02 ? 'neg' : ''}">That plan needs about ${lab.need.toFixed(1)} people's work this month and the camp can supply ${lab.supply.toFixed(1)}. ${lab.need > lab.supply * 1.15 ? 'A camp that short misses cattle and gets people hurt. Book contract musterers in People, or muster fewer paddocks at once.' : lab.need > lab.supply * 1.02 ? 'It will be a stretch. Contract musterers in People would cover it.' : 'The camp can cope.'}</p>`;
      h += `<div class="btns"><button class="btn small ${planned.length ? '' : 'primary'}" data-act="musterAll" ${open.filter(p => !S.plan.muster[p.id]).length ? '' : 'disabled'}>Muster all open paddocks (${money(open.reduce((s, p) => s + g.musterCost(p.id), 0))})</button>${planned.length ? '<button class="btn small" data-act="musterClear">Clear the plan</button>' : ''}</div>`;
    }
    const bc = breaksCost(g), graded = act.every(p => p.breaks > S.t - 10), canGrade = [3, 4, 5, 6].includes(m);
    h += `<h3>Fire</h3><p>Grass fires run from August to November. Graded firebreaks roughly halve the odds a fire takes hold in a paddock and limit how far it runs. An early burn on a single paddock cuts the odds further: choose a paddock to burn it.</p>`;
    h += `<div class="btns"><button class="btn small" data-act="breaks" ${graded || !canGrade ? 'disabled' : ''}>${graded ? 'Firebreaks graded for this year' : `Grade ${n0(bc.km)} km of firebreaks (${money(bc.cost)})`}</button></div>${!graded && !canGrade ? '<p class="cap">Firebreaks are graded from April to July, once the country dries and before the grass cures.</p>' : ''}`;
    // Register of paddocks.
    const items = S.paddocks.map(p => {
      const md = g.meta(p.id), [st, c, k] = this.padStatus(p), ours = p.owned || p.leased;
      return `<button class="item" data-act="pad" data-id="${p.id}"><div><div class="t">${esc(md.name)} <span class="s">${n0(md.km2)} sq km, ${landLc(LAND[md.land].name)}</span></div><div class="s st-row">${glyph(k, c)}${esc(st)}${ours ? `. ${n0(p.ae)} AE of a safe ${n0(g.capacity(p))}, ${p.waters} waters${p.down ? ', one down' : ''}` : ''}</div></div><div class="x" title="Land condition">${ours ? Math.round(p.cond) : ''}<div class="s" style="font:12px var(--body)">${ours ? 'condition' : ''}</div></div></button>`;
    }).join('');
    h += `<h3>Register of paddocks</h3><div class="list">${items}</div>`;
    h += `<p class="cap">Land condition is out of 100. It rises when cattle eat less than half the year's feed and falls when a paddock is flogged. It never appears on the balance sheet, but it sets how much grass every millimetre of rain grows. Across the station it averages ${Math.round(cond)}.</p>`;
    return ['Country', `${n0(km)} sq km, of which cattle can reach ${n0(wkm)}`, h];
  }
  paddockDetail(p) {
    const g = this.g, S = g.S, md = g.meta(p.id), land = LAND[md.land], ours = p.owned || p.leased, m = g.moy();
    const sub = `${n0(md.km2)} sq km of ${landLc(land.name)}`;
    let h = `<div class="btns" style="margin-top:0"><button class="btn small" data-act="back">All paddocks</button></div><p>${esc(md.note)}</p>`;
    if (!ours) return [md.name, sub, h + `<p>The Kelly family runs Lancewood next door. It isn't yours to stock, at least not yet.</p>`];
    const aph = g.aePerHead(), head = p.ae / aph, cap = g.capacity(p), fs = feedState(g, p), use = g.use(p), wkm = g.wateredKm2(p), working = Math.max(0, p.waters - p.down), cs = condState(p.cond);
    h += `<div class="stat"><div><span class="l">Cattle here</span><span class="v">${n0(head)}</span><span class="l">about ${n0(p.ae)} AE</span></div><div><span class="l">Safe capacity</span><span class="v ${p.ae > cap * 1.1 ? 'neg' : ''}">${n0(cap)} AE</span><span class="l">${pct(p.ae / Math.max(1, cap))} stocked</span></div><div><span class="l">Feed on hand</span><span class="v ${fs.key === 'short' ? 'neg' : ''}">${p.ae < 20 ? 'Spare' : fmTxt(fs.fm).replace(' or more', '+')}</span><span class="l">${esc(fs.word.toLowerCase())}</span></div></div>`;
    if (p.leased && S.outLease) h += `<div class="note">Leased until ${g.label(S.outLease.until)} for ${money(S.outLease.rent)} a year. You can stock it and muster it, but only the leaseholder can put down bores.</div>`;
    h += `<h3>Use of this year's feed</h3><div class="meter"><i class="${use > SAFE_USE + 0.05 ? 'r' : 'g'}" style="width:${Math.min(100, use * 100)}%"></i><u style="left:${SAFE_USE * 100}%"></u></div>`;
    h += `<p>Cattle have eaten <b>${pct(use)}</b> of the feed grown since the last wet began. The mark is the safe limit of ${pct(SAFE_USE)}: eat more than that by March and the land condition falls, so next year's rain grows less grass.${p.useLast != null ? ` Last year this paddock finished at ${pct(p.useLast)}.` : ''}</p>`;
    if (p.ae >= 20) h += `<p class="cap">Feed on hand would last ${fmTxt(fs.fm)} at today's numbers, and cattle need about ${monthsAhead(m)} months in front of them now to hold their condition until the next wet. Dry feed also weathers away at about 7% a month.</p>`;
    h += `<div class="rows">${[
      ['Waters', `${working} working of ${md.maxWaters} worthwhile sites${p.down ? `, ${p.down} broken down` : ''}`],
      ['Country cattle can reach', `${n0(wkm)} of ${n0(md.km2)} sq km (${pct(wkm / md.km2)})`],
      ['Land condition', `${Math.round(p.cond)} of 100, ${cs.word.toLowerCase()}`],
      ['Firebreaks', p.breaks > S.t - 10 ? `Graded ${g.label(p.breaks)}` : 'Not graded this year'],
      ['Early burn', p.burnT > S.t - 10 ? `Burnt ${g.label(p.burnT)}` : 'Not burnt this year'],
      ['Last fire', p.fireT >= 0 ? g.label(p.fireT) : 'None on record'],
      ['Mustered', [1, 2].map(r => p.done[r] > S.t - 8 && p.done[r] >= 0 ? `${r === 1 ? 'first' : 'second'} round ${g.label(p.done[r])}` : null).filter(Boolean).join(', ') || 'Not yet this year'],
    ].map(([k, v]) => row(k, v)).join('')}</div>`;
    h += `<p class="cap">Cattle graze within about five kilometres of water, so each water opens up roughly ${WATER_KM2} sq km. Country beyond that grows grass nothing eats.</p>`;

    // Muster.
    const block = g.musterBlock(p.id), planned = !!S.plan.muster[p.id], mc = g.musterCost(p.id);
    h += `<h3>Muster</h3>`;
    if (planned) h += `<div class="note">A muster is planned here this month for about <b>${money(mc)}</b>. It happens when you finish the month: about ${n0(head * land.clean)} head through the yards, calves branded and weaned, and sale cattle drafted by your sale policy in Cattle.</div><div class="btns"><button class="btn" data-act="muster" data-v="0">Cancel the muster</button></div>`;
    else if (block) h += `<div class="note">${esc(block)}</div>`;
    else h += `<p>Helicopters and the camp gather about ${pct(land.clean)} of the cattle in this country, roughly ${n0(head * land.clean)} head. ${land.muster > 1.05 ? `This country costs ${pct(land.muster - 1)} more to muster than open downs. ` : ''}The cost is the same whether the paddock holds a thousand head or ten thousand, so it is a fixed cost for each muster.</p><div class="btns"><button class="btn primary" data-act="muster" data-v="1">Muster this month (${money(mc)})</button></div>`;

    // Move cattle.
    const dests = g.active().filter(q => q.id !== p.id);
    h += `<h3>Move cattle</h3>`;
    if (head < 50 || !dests.length) h += `<p class="cap">${dests.length ? 'There are too few cattle here to shift.' : 'There is nowhere else to put them.'}</p>`;
    else {
      if (!this.draft.moveTo || !dests.find(q => q.id === this.draft.moveTo)) this.draft.moveTo = dests.slice().sort((a, b) => a.ae / Math.max(1, g.capacity(a)) - b.ae / Math.max(1, g.capacity(b)))[0].id;
      const max = Math.floor(head / 50) * 50; this.draft.moveN = Math.max(50, Math.min(this.draft.moveN, max));
      h += `<label class="fld" for="moveTo">Send them to</label><select id="moveTo" data-in="moveTo" aria-label="Destination paddock">${dests.map(q => `<option value="${q.id}" ${q.id === this.draft.moveTo ? 'selected' : ''}>${esc(g.meta(q.id).name)}: ${pct(q.ae / Math.max(1, g.capacity(q)))} stocked, feed for ${q.ae < 20 ? 'as long as you like' : fmTxt(feedState(g, q).fm)}</option>`).join('')}</select>`;
      h += `<label class="fld">Head to move <b id="moveVal">${n0(this.draft.moveN)}</b></label><input type="range" min="50" max="${max}" step="50" value="${this.draft.moveN}" data-in="moveN" aria-label="Head to move"><div id="moveCalc">${this.moveCalc(p)}</div>`;
      h += `<div class="btns"><button class="btn" data-act="move">Move them</button></div>`;
    }

    // Early burn.
    const burnCost = (2500 + md.km2 * 4) * S.macro.costIdx, burnOk = [3, 4, 5].includes(m), burntNow = p.burnT > S.t - 10;
    h += `<h3>Early burn</h3><p>A cool fire lit from April to June, while the grass is still green enough to burn gently. It takes about 14% of the standing feed, and in return a late, hot fire is far less likely to take the paddock.${land.burnGain > 0 ? ' On this country it also thins the scrub and lifts land condition.' : ' On open downs it does nothing for land condition, so it is purely fire insurance.'}</p>`;
    h += `<div class="btns"><button class="btn small" data-act="burn" ${burnOk && !burntNow ? '' : 'disabled'}>${burntNow ? 'Burnt this year' : `Burn this paddock (${money(burnCost)})`}</button></div>${!burnOk && !burntNow ? '<p class="cap">Early burning is done from April to June.</p>' : ''}`;

    // A new bore.
    h += `<h3>Put down a bore</h3>${this.boreHtml(p)}`;
    return [md.name, sub, h];
  }
  moveCalc(p) {
    const g = this.g, to = g.pad(this.draft.moveTo); if (!to) return '';
    const aph = g.aePerHead(), ae = this.draft.moveN * aph, cost = ae * (g.S.own.fencing ? 3 : 7) * g.S.macro.costIdx, capA = g.capacity(p), capB = g.capacity(to);
    return `<div class="rows">${row('Cost to shift them', money(cost))}${row(`${esc(g.meta(p.id).name)} after`, `${pct(Math.max(0, p.ae - ae) / Math.max(1, capA))} stocked`)}${row(`${esc(g.meta(to.id).name)} after`, `${pct((to.ae + ae) / Math.max(1, capB))} stocked`, (to.ae + ae) > capB * 1.1 ? 'neg' : '')}</div>`;
  }
  boreHtml(p) {
    const g = this.g, S = g.S, md = g.meta(p.id), c = g.boreCase(p.id);
    if (c.full) return `<p>Every worthwhile site in this paddock already has a water. More bores here would only crowd the ones you have.</p>`;
    if (!p.owned) return `<p>You can only develop country you hold the lease on.</p>`;
    const rate = g.loanRate(S.loans.find(l => l.id === 'mortgage') || { margin: 2.9 }), life = 25;
    const v = npv(rate, c.cost, c.benefit, life), r = irr(c.cost, c.benefit, life), pb = c.benefit > 0 ? c.cost / c.benefit : Infinity, dry = DRY_HOLE_COST * S.macro.costIdx;
    let h = `<p>Water is the limiting factor here: ${n0(md.km2 - Math.min(md.km2, p.waters * WATER_KM2))} sq km of this paddock is too far from a trough to graze. One more bore, tank and trough would open up more of it.</p>`;
    h += `<div class="rows">${row('Extra cattle it would carry', `${n0(c.extra)} AE`)}${row('Cost of the bore, tank and troughs', money(c.cost))}${row('Extra margin a year, at today\'s prices', money(c.benefit))}${row('Added to the value of the lease', money(c.landGain), 'pos')}${row(`Net present value over ${life} years at ${rate.toFixed(2)}%`, money(v), cls(v))}${row('Internal rate of return, payback', `${c.benefit > 0 && isFinite(r) ? r.toFixed(1) + '%' : 'n/a'}, ${isFinite(pb) ? pb.toFixed(1) + ' years' : 'never'}`)}</div>`;
    h += `<div class="note">About one hole in ${Math.round(1 / DRY_HOLE_ODDS)} comes up dry. A dry hole costs about <b>${money(dry)}</b> and leaves you with nothing, so on average a working bore costs ${money(c.cost + DRY_HOLE_ODDS / (1 - DRY_HOLE_ODDS) * dry)}. The net present value counts only the extra cattle margin. The extra cattle still have to be bred or bought.</div>`;
    h += `<div class="btns"><button class="btn" data-act="bore" ${g.roadsOpen() ? '' : 'disabled'}>Drill a bore (${money(c.cost)})</button></div>${g.roadsOpen() ? '' : '<p class="cap">The drilling rig cannot get in during the wet.</p>'}`;
    return h;
  }

  // ---------- Cattle ----------
  tab_flock() {
    const g = this.g, S = g.S, H = S.herd, m = g.moy(), ci = S.macro.costIdx;
    let h = `<div class="stat"><div><span class="l">Head on the station</span><span class="v">${n0(g.head())}</span></div><div><span class="l">Breeders</span><span class="v">${n0(H.breeders)}</span></div><div><span class="l">Herd book value</span><span class="v">${money(g.herdValue())}</span></div></div>`;
    h += `<table class="fin herd"><tr class="h"><td>Class</td><td>Head</td><td>Average kg</td><td>Book value</td></tr>${Object.keys(CLASSES).map(c => `<tr><td>${CLASSES[c].name}</td><td>${n0(H[c])}</td><td>${c === 'bulls' ? '700' : c === 'calves' ? 'at foot' : Math.round(g.weight(c))}</td><td>${H[c] > 0 ? money(H[c] * g.valueHead(c) * 0.93) : '$0'}</td></tr>`).join('')}<tr class="t"><td>Total</td><td>${n0(g.head())}</td><td></td><td>${money(g.herdValue())}</td></tr></table>`;
    h += `<p class="cap">Brahman cattle. Book value uses the average cattle price over the past year, less 7% for selling costs, so the balance sheet does not lurch with every market wobble. Each March the classes move up a year: weaners become feeder steers and heifers, and kept heifers join the breeders.</p>`;
    // Condition and branding.
    const adq = H.adq ?? 1, rate = g.brandingRate(), bullPct = H.bulls / Math.max(1, H.breeders);
    h += `<h3>Condition and calves</h3><div class="meter"><i class="${H.cond < 0.68 ? 'r' : 'g'}" style="width:${Math.max(0, (H.cond - 0.55) / 0.45 * 100)}%"></i></div>`;
    h += `<p>Body condition of the breeders: <b>${COND_WORD(H.cond)}</b>. ${adq < 0.8 ? 'Feed is short somewhere on the station and cattle are losing weight.' : 'There is enough feed in front of them.'} Cows in good condition at the end of the wet get back in calf. Poor cows miss a year.</p>`;
    h += `<div class="rows">${row('Calves weaned so far this year', `${n0(H.weaned)}, ${Math.round(rate * 100)} for every hundred breeders`)}${row('Last year\'s branding rate', H.lastBrand ? `${Math.round(H.lastBrand.rate * 100)} for every hundred breeders (${n0(H.lastBrand.weaned)} weaned)` : 'No full year yet')}${row('Calves still on their mothers', n0(H.calves))}${row('Bulls', `${n0(H.bulls)}, ${pct(bullPct, 1)} of the breeders`, bullPct < 0.028 ? 'neg' : '')}</div>`;
    h += `<p class="cap">The branding rate is calves weaned for every hundred breeders. Across the Barkly the average is a little over 70. A hard season, or calves left unweaned, pulls it below 60. Calves are counted in January, then branded and weaned as each paddock is mustered. A fifth of the bulls are replaced every May, to keep about three for every hundred cows.</p>`;
    // Herd policy.
    h += `<h3>Breeding herd</h3><label class="fld">Hold the breeding herd at <b id="tgtVal">${n0(H.target)} breeders</b></label><input type="range" min="2000" max="40000" step="250" value="${H.target}" data-in="target" aria-label="Breeder target">`;
    h += `<label class="fld">Cull each year <b id="cullVal">${pct(H.cull)} of the breeders</b></label><input type="range" min="5" max="30" step="1" value="${Math.round(H.cull * 100)}" data-in="cull" aria-label="Cull rate"><div id="herdCalc">${this.herdCalc()}</div>`;
    h += `<p class="cap">Old and empty cows are culled in the second round. Heifers are kept each year to replace them and to reach your target, and the rest are surplus to sell. A bigger herd means more calves later and less cash now, and it only works if the country can carry it.</p>`;
    // Supplement and dogs.
    h += `<h3>Supplement</h3><div class="seg">${SUPP.map((s, i) => `<button data-act="supp" data-v="${i}" aria-pressed="${H.supp === i}">${s.name}<small>${s.cost ? `$${s.cost.toFixed(2)} an AE a month` : 'No cost'}</small></button>`).join('')}</div><p>${SUPP[H.supp].note}</p>`;
    h += `<p class="cap">At today's numbers: urea costs about ${money(SUPP[1].cost * g.herdAE() * ci * 6)} a year (six months), and the full program about ${money(SUPP[2].cost * g.herdAE() * ci * 12)}. Each step up buys a little less than the one before it.</p>`;
    h += `<h3>Wild dogs</h3><p>${H.dogs ? `A baiting program runs each May for about ${money(46000 * ci)}. Without it, dogs take more than twice as many calves.` : 'No baiting. Dogs are taking more than twice as many calves as they would with a program.'}</p><div class="btns"><button class="btn small" data-act="dogs">${H.dogs ? 'Stop baiting' : `Start baiting each May (${money(46000 * ci)})`}</button></div>`;

    // Sale policy.
    const shut = g.exportShut();
    // Once the Cattle tab has been opened the reminder leaves the to-do list; the note stays here for the month.
    if (S.ev.flags.banOff && !(S.mods.lxBan > S.t)) { delete S.ev.flags.banOff; this.banNoteT = S.t; }
    if (this.banNoteT === S.t && !shut) h += `<div class="note" style="color:var(--ink)"><b>Live export has resumed.</b> Classes you moved off the boat during the suspension stay where you put them until you change them here.</div>`;
    h += `<h3>Sale policy</h3><p>Where each class goes when a paddock is mustered. Cattle are sold by the kilo, live weight, less 5% lost on the truck, less freight. You cannot set the price. You choose the market, the weight and the month.</p>`;
    if (shut) h += `<div class="note" style="color:var(--ink)"><b>Darwin is shut.</b> ${esc(shut)} Cattle drafted for the boat go back to the paddock until it reopens.</div>`;
    h += `<div class="list">${SALE_CLASSES.map(c => this.saleRow(c)).join('')}</div>`;
    h += `<p class="cap">The boat takes cattle from ${CHANNELS.export.spec[0]} to ${CHANNELS.export.spec[1]} kg only. Weights in a mob spread about 30 kg either side of the average, so a mob averaging 340 kg has plenty over the limit. Cattle outside a market's window go to the next best market, or back to the paddock.</p>`;

    // Sell now.
    const D = this.draft, key = D.dsCls === 'culls' ? 'breeders' : D.dsCls, maxS = Math.max(0, H[key] - (key === 'breeders' ? 500 : 0)), stepS = maxS > 2000 ? 100 : 50;
    D.dsN = Math.max(Math.min(stepS, maxS), Math.min(D.dsN, Math.floor(maxS / stepS) * stepS || maxS));
    h += `<h3>Sell now</h3><p>Sell without waiting for a muster, when the season or the bank forces it. A special gather costs about ${full(14 * ci * (S.own.yards ? 0.6 : 1))} a head on top of freight.</p>`;
    h += `<div class="seg wrap3">${SALE_CLASSES.map(c => `<button data-act="dsCls" data-v="${c}" aria-pressed="${D.dsCls === c}">${SALE_NAMES[c]}<small>${c === 'heifers2' ? `${n0(g.surplusHeifers())}, ${n0(H.heifers2 - g.surplusHeifers())} kept` : n0(c === 'culls' ? Math.max(0, H.breeders - 500) : H[c])}</small></button>`).join('')}</div>`;
    // A market that will not take these cattle at their weight says so instead of quoting a price for it.
    const chNote = ch => { if (ch === 'export' && shut) return 'Shut'; const sp = g.inSpec(ch, D.dsCls), [lo, hi] = CHANNELS[ch].spec, w = g.weight(D.dsCls); if (sp <= 0) return w < lo ? `Too light: takes ${lo} kg and up` : `Too heavy: takes up to ${hi} kg`; return full(g.netHead(ch, D.dsCls)) + ' a head' + (sp < 0.95 ? `, ${pct(sp)} make the weight` : ''); };
    h += `<div class="seg">${['export', 'south', 'meatworks'].map(ch => `<button data-act="dsCh" data-v="${ch}" aria-pressed="${D.dsCh === ch}">${CHANNELS[ch].short}<small>${chNote(ch)}</small></button>`).join('')}</div>`;
    if (maxS >= 1) h += `<label class="fld">Head to sell <b id="dsVal">${n0(D.dsN)}</b></label><input type="range" min="${Math.min(stepS, maxS)}" max="${maxS}" step="${stepS}" value="${D.dsN}" data-in="dsN" aria-label="Head to sell"><div id="dsCalc">${this.destockCalc()}</div><div class="btns"><button class="btn" data-act="destock" ${g.roadsOpen() && this.destockable() ? '' : 'disabled'}>Sell them now</button></div>`;
    else h += `<p class="cap">${D.dsCls === 'culls' && H.breeders > 0 ? 'The last 500 breeders cannot be sold. They are the core of the herd, and the bank\'s security.' : 'There are none of these to sell.'}</p>`;
    if (!g.roadsOpen()) h += `<p class="cap">The roads are cut. Nothing leaves until they dry out.</p>`;

    // Buy in.
    const bw = g.weight(D.buyCls), landed = (D.buyCls === 'breeders' ? g.valueHead('breeders') * 1.06 : g.priceKg('south', D.buyCls) * bw * 1.06) + g.freight('south');
    h += `<h3>Buy in</h3><p>Restock after a drought, or put spare grass to work. Bought cattle cost about 6% over the market and are trucked in from Queensland.</p>`;
    h += `<div class="seg">${['breeders', 'steers2', 'heifers2'].map(c => `<button data-act="buyCls" data-v="${c}" aria-pressed="${D.buyCls === c}">${CLASSES[c].name}</button>`).join('')}</div>`;
    h += `<label class="fld">Head to buy <b id="buyVal">${n0(D.buyN)}</b></label><input type="range" min="100" max="5000" step="100" value="${D.buyN}" data-in="buyN" aria-label="Head to buy"><div id="buyCalc">${this.buyCalc()}</div><div class="btns"><button class="btn" data-act="buy" ${g.roadsOpen() ? '' : 'disabled'}>Buy them (${full(landed)} a head landed)</button></div>`;

    // Forward contracts.
    h += `<h3>Forward contracts for the boat</h3><p>Agree a price now with the exporter for feeder steers you will deliver in a later month. You give up any rise in the price to be protected from a fall. If you cannot deliver, you pay to be let out of the contract.</p>`;
    if (S.forwards.length) h += `<div class="list">${S.forwards.map(f => `<div class="item"><div><div class="t">${n0(f.n)} feeder steers</div><div class="s">For the ${MONTHS_LONG[g.moy(f.due)]} ${g.year(f.due)} boat, agreed ${g.label(f.made)}${f.delivered ? `. ${n0(f.delivered)} already delivered` : ''}</div></div><div class="x">${kg(f.price)}</div></div>`).join('')}</div>`;
    const fms = forwardMonths(g);
    if (S.mods.lxBan > S.t) h += `<div class="note">No exporter is writing contracts while the trade is suspended.</div>`;
    else if (!fms.length) h += `<p class="cap">Boats are contracted for April to October. Nothing is on offer yet.</p>`;
    else {
      if (!fms.find(([mm]) => mm === D.fwdM)) D.fwdM = fms[Math.min(1, fms.length - 1)][0];
      h += `<div class="seg wrap4" style="margin-top:12px">${fms.map(([mm]) => `<button data-act="fwdM" data-v="${mm}" aria-pressed="${mm === D.fwdM}">${MONTHS[mm]}<small>${kg(g.forwardPrice(mm))}</small></button>`).join('')}</div>`;
      // The exporter signs only for feeder steers on hand that are not already promised, so the slider stops there.
      const room = Math.floor(g.forwardRoom() / 100) * 100;
      if (room < 100) h += `<div class="note">You have no feeder steers free to contract${S.forwards.length ? ': those on hand are already promised' : ''}. The exporter signs only for cattle you can load.</div>`;
      else {
        D.fwdN = Math.max(100, Math.min(D.fwdN, room, 4000));
        h += `<label class="fld">Steers to contract <b id="fwdVal">${n0(D.fwdN)} head</b></label><input type="range" min="100" max="${Math.min(4000, room)}" step="100" value="${D.fwdN}" data-in="fwdN" aria-label="Steers to contract"><div id="fwdCalc">${this.fwdCalc()}</div>`;
        h += `<div class="btns"><button class="btn primary" data-act="fwdLock">Sign this contract</button></div>`;
      }
    }
    return ['Cattle', `Brahman breeding herd, ${n0(g.herdAE())} adult equivalents`, h];
  }
  herdCalc() {
    const g = this.g, H = g.S.herd, cap = g.ratedCapacity(false), culls = Math.round(H.breeders * H.cull), surplus = g.surplusHeifers();
    // The herd that goes with a breeder target, scaled from today's mix.
    const aeAt = H.breeders > 0 ? g.herdAE() * H.target / H.breeders : 0;
    return `<div class="rows">${row('Cows culled this year', n0(culls))}${row('Heifers kept as replacements', n0(H.heifers2 - surplus))}${row('Surplus heifers to sell', n0(surplus))}${row('A herd built on that target would eat like', `${n0(aeAt)} AE`, aeAt > cap * 1.05 ? 'neg' : '')}${row('Safe carrying capacity of the station', `${n0(cap)} AE`)}</div>`;
  }
  saleRow(c) {
    const g = this.g, S = g.S, q = g.saleQuote(c), n = saleHead(g, c), shut = g.exportShut();
    const seg = Object.keys(CHANNELS).map(ch => { const spec = ch === 'hold' ? 1 : g.inSpec(ch, c); return `<button data-act="sellCh" data-c="${c}" data-v="${ch}" aria-pressed="${q.want === ch}">${CHANNELS[ch].short}<small>${ch === 'hold' ? 'Keep them' : ch === 'export' && shut ? 'Shut' : spec < 0.05 ? 'Wrong weight' : full(g.netHead(ch, c)) + ' a head'}</small></button>`; }).join('');
    let detail;
    if (q.want === 'hold') detail = `<div class="s">${CHANNELS.hold.note}</div>`;
    else if (q.ch === 'hold') detail = `<div class="s neg">${esc(q.note)} They will be held until it reopens.</div>`;
    else detail = `<div class="rows" style="margin-top:4px">${row('Price', kg(q.priceKg))}${row(`Share inside the ${CHANNELS[q.ch].spec[0]} to ${CHANNELS[q.ch].spec[1]} kg window`, pct(q.inSpec), q.inSpec < 0.6 ? 'neg' : '')}${row('Freight', `${full(q.freight)} a head`)}${row('Net a head', full(q.net), 'pos')}${n > 0 ? row(`If all ${n0(n)} went at this price`, money(n * q.net * q.inSpec)) : ''}</div>`;
    const what = c === 'culls' ? `${n0(n)} to cull in the second round, ${Math.round(q.weight)} kg` : c === 'heifers2' ? `${n0(n)} surplus of ${n0(S.herd.heifers2)}, ${Math.round(q.weight)} kg` : c === 'steers1' || c === 'heifers1' ? `${n0(S.herd[c])} weaned so far, ${Math.round(q.weight)} kg` : `${n0(n)} head, ${Math.round(q.weight)} kg`;
    return `<div class="item sale" style="grid-template-columns:minmax(0,1fr)"><div class="t">${SALE_NAMES[c]} <span class="s">${what}</span></div><div class="seg wrap2" style="margin:6px 0 4px">${seg}</div>${detail}</div>`;
  }
  /** Would "Sell them now" sell anything? Not if the market is shut or none of the mob is inside its weight window. */
  destockable() {
    const g = this.g, D = this.draft, c = D.dsCls, ch = D.dsCh; if (ch === 'export' && g.exportShut()) return false;
    const w = g.weight(c), alt = ch === 'export' ? (w > 350 ? 'south' : null) : ch === 'meatworks' ? 'south' : null;
    return Math.round(D.dsN * g.inSpec(ch, c)) >= 1 || (!!alt && D.dsN >= 1);
  }
  destockCalc() {
    const g = this.g, S = g.S, D = this.draft, c = D.dsCls, ch = D.dsCh, n = D.dsN, shut = ch === 'export' && g.exportShut();
    if (shut) return `<p class="cap neg">${esc(shut)}</p>`;
    const spec = g.inSpec(ch, c), gather = n * 14 * S.macro.costIdx * (S.own.yards ? 0.6 : 1), w = g.weight(c), inN = Math.round(n * spec), outN = n - inN;
    const alt = ch === 'export' ? (w > 350 ? 'south' : null) : ch === 'meatworks' ? 'south' : null;
    const net = inN * g.netHead(ch, c) + (alt ? outN * g.netHead(alt, c) : 0) - gather;
    // Nothing would sell: say why, and charge nothing (the button is off, and sim.js destock() refunds nothing because it charges nothing).
    if (!this.destockable()) { const [lo, hi] = CHANNELS[ch].spec; return `<p class="cap neg">${CHANNELS[ch].short} takes cattle from ${lo} to ${hi} kg. These average ${Math.round(w)} kg, so none would be taken. Pick another market.</p>`; }
    // Heifers beyond the surplus are next year's breeders.
    const sur = c === 'heifers2' ? g.surplusHeifers() : null, keep = sur === null ? 0 : S.herd.heifers2 - sur;
    const repl = sur !== null && n > sur ? `<div class="note" style="color:var(--ink)">${n0(n - sur)} of these are replacement heifers. ${n0(keep)} are needed to hold the breeders at your target of ${n0(S.herd.target)} next March; selling them means a smaller herd, or buying breeders in.</div>` : '';
    return `${repl}<div class="rows">${row('Price and weight', `${kg(g.priceKg(ch, c))}, ${Math.round(w)} kg`)}${row('Inside the weight window', `${n0(inN)} of ${n0(n)}`, spec < 0.6 ? 'neg' : '')}${outN > 0 ? row('The rest', alt ? `${n0(outN)} go to ${CHANNELS[alt].short}` : `${n0(outN)} go back to the paddock`) : ''}${row('Special muster', '−' + money(gather).replace('−', ''))}${row('Net to you, after freight', money(net), cls(net))}</div>
      <p class="cap">What they cost to breed or buy is a sunk cost. The only question is what they are worth sold today against what they would eat and earn if they stayed.</p>`;
  }
  buyCalc() {
    const g = this.g, S = g.S, D = this.draft, c = D.buyCls, w = g.weight(c), pr = (c === 'breeders' ? g.valueHead('breeders') * 1.06 : g.priceKg('south', c) * w * 1.06) + g.freight('south'), cost = D.buyN * pr;
    const ae = D.buyN * CLASSES[c].ae, cap = g.ratedCapacity(false), after = g.herdAE() + ae;
    return `<div class="rows">${row('Landed cost', `${money(cost)}, ${full(pr)} a head`)}${row('Cash and overdraft you can draw on', money(S.cash + S.odLimit), S.cash + S.odLimit < cost ? 'neg' : '')}${row('Station stocking after', `${n0(after)} AE of a safe ${n0(cap)}`, after > cap * 1.05 ? 'neg' : '')}</div>`;
  }
  fwdCalc() {
    const g = this.g, S = g.S, D = this.draft, m = D.fwdM, n = D.fwdN, have = S.herd.steers2, already = S.forwards.reduce((s, f) => s + f.n, 0), fp = g.forwardPrice(m), spot = g.priceKg('export', 'steers2');
    const w = g.weight('steers2'), spec = g.inSpec('export', 'steers2');
    return `<div class="rows">${row(`Contract price, ${MONTHS_LONG[m]} boat`, `${kg(fp)}, about ${money(n * fp * w * 0.95)}`)}${row('Darwin price today', kg(spot))}${row('Feeder steers on hand', `${n0(have)}, ${Math.round(w)} kg, ${pct(spec)} in the boat's window`)}${row('Already contracted', `${n0(already)} head`)}</div>
      ${n + already > have * spec * 0.7 ? `<div class="note" style="color:var(--ink)">That is ${have > 0 ? pct((n + already) / Math.max(1, have * spec)) + ' of' : 'more than'} the steers you could put on a boat today. Producers rarely contract more than half to two thirds, because a missed muster, a wet road or overweight cattle leaves them paying to get out.</div>` : ''}
      <p class="cap">A muster before the boat's month holds the contract steers back instead of selling them. They are delivered by a muster that sends feeder steers to Darwin in that month or the month before; any still owed in the boat's own month are gathered and trucked then. The contract price follows Darwin's usual seasonal pattern, less a small margin for the exporter.</p>`;
  }

  // ---------- Markets ----------
  tab_markets() {
    const g = this.g, S = g.S, H = S.hist, m = g.moy(), shut = g.exportShut();
    const series = k => H.slice(-24).map(x => x[k]).filter(x => x != null);
    const defs = [
      ['boat', 'Darwin boat, feeder steers', 'Live export to Indonesia and Vietnam', g.priceKg('export', 'steers2'), v => '$' + v.toFixed(2), '/kg'],
      ['south', 'Queensland stores, feeder steers', 'Trucked east down the Barkly Highway', g.priceKg('south', 'steers2'), v => '$' + v.toFixed(2), '/kg'],
      ['cow', 'Meatworks, cull cows', 'Townsville, live weight equivalent', g.priceKg('meatworks', 'culls'), v => '$' + v.toFixed(2), '/kg'],
      ['diesel', 'Diesel', 'Moves freight, mustering and bore costs', g.dieselAUD(), v => '$' + v.toFixed(2), '/L'],
      ['fx', 'Australian dollar', 'A lower dollar lifts export cattle prices', S.macro.fx, v => 'US' + (v * 100).toFixed(1) + '¢', ''],
      ['rate', 'Reserve Bank cash rate', 'Your loans move with it', S.macro.cash, v => v.toFixed(2) + '%', ''],
    ];
    const rows = defs.map(([k, name, sub, now, fmt, unit]) => {
      const s = series(k), prev = s.length > 3 ? s[s.length - 4] : now, ch = k === 'rate' ? now - prev : (now - prev) / prev;
      this.charts['sp-' + k] = w => spark(Math.min(w, 110), s.concat([now]));
      return `<div class="row" style="grid-template-columns:minmax(0,1fr) 90px auto;align-items:center"><span class="k" style="color:var(--ink)">${name}<br><span style="color:var(--muted);font-size:12.5px">${sub}</span></span><span class="fig" id="sp-${k}" style="margin:0"></span><span class="x"><b style="font:700 18px var(--display)">${fmt(now)}</b>${unit}<br><span class="${k === 'diesel' || k === 'rate' ? cls(-ch * 1000) : k === 'fx' ? '' : cls(ch * 1000)}" style="font-size:12.5px">${s.length > 3 ? `${ch >= 0 ? '+' : '−'}${k === 'rate' ? Math.abs(ch).toFixed(2) + ' points' : pct(Math.abs(ch), 1)} on 3 mo` : 'No change to show yet'}</span></span></div>`;
    }).join('');
    let h = `<div class="rows">${rows}</div>`;
    h += shut ? `<div class="note" style="color:var(--ink)"><b>Live export is shut.</b> ${esc(shut)}</div>` : `<div class="note">Boats are loading in Darwin. The roads are open.</div>`;
    const b = g.usd('beef'), fx = S.macro.fx, lx = g.usd('lx');
    h += `<div class="note">How the Darwin price is built: store cattle are worth US$${b.toFixed(2)} a kilo on the world market. Divide by the exchange rate of ${fx.toFixed(3)} and that is A$${(b / fx).toFixed(2)}. The boat pays a 10% premium for cattle in its weight window, times ${lx.toFixed(2)} for how keen the importers are this month, times ${EXPORT_SEASON[m].toFixed(2)} for the time of year. That makes <b>${kg(g.priceKg('export', 'steers2'))}</b>. You are a price taker: you cannot change any of it.</div>`;
    // The three channels for feeder steers.
    const w = g.weight('steers2'), chans = ['export', 'south', 'meatworks'], nets = chans.map(ch => g.netHead(ch, 'steers2')), best = Math.max(...nets);
    h += `<h3>Feeder steers today, three ways</h3><p>${n0(S.herd.steers2)} feeder steers averaging ${Math.round(w)} kg. Each market pays a different price, wants a different weight and sits at the end of a different road.</p>`;
    h += `<table class="fin herd"><tr class="h"><td></td><td>$/kg</td><td>In window</td><td>Freight</td><td>Net a head</td></tr>${chans.map((ch, i) => `<tr><td>${CHANNELS[ch].short}<br><span class="s">${n0(CHANNELS[ch].km)} km, ${CHANNELS[ch].spec[0]} to ${CHANNELS[ch].spec[1]} kg${ch === 'export' && shut ? ', shut' : ''}</span></td><td>${g.priceKg(ch, 'steers2').toFixed(2)}</td><td>${pct(g.inSpec(ch, 'steers2'))}</td><td>${full(g.freight(ch))}</td><td class="${nets[i] === best ? 'pos' : ''}">${full(nets[i])}</td></tr>`).join('')}</table>`;
    h += `<p class="cap">Net a head is price times weight, less 5% lost on the truck, less freight. The best price per kilo is not always the best net: distance and the weight window matter as much.</p>`;
    this.charts.seasonChart = wd => seasonBars(wd, EXPORT_SEASON, m);
    h += `<h3>The Darwin price through the year</h3><div class="fig" id="seasonChart" aria-label="Usual Darwin price by month, against the yearly average"></div><p class="cap">The usual pattern, with this month marked. Boats are short of cattle in April and May, just after the wet, and flooded with them by August and September when every station is mustering. From December to March the roads are cut and nothing moves. Selling early pays more per kilo, but the cattle are lighter.</p>`;
    this.charts.beefChart = wd => lineChart(wd, 140, H.map(x => [x.t, x.boat]).filter(x => x[1] != null), v => '$' + v.toFixed(2), t => g.label(t));
    h += `<h3>Darwin feeder steer price</h3><div class="fig" id="beefChart"></div>`;
    h += `<h3>Sell or contract</h3><p>The sale policy for each class, selling outside a muster and forward contracts for the boat are all in Cattle.</p><div class="btns"><button class="btn small" data-act="tab" data-id="flock">Open Cattle</button></div>`;
    return ['Markets', 'Cattle prices by the kilo, live weight', h];
  }

  // ---------- Finance ----------
  tab_finance() {
    const g = this.g, S = g.S, M = S.macro, chk = g.bankCheck(0);
    let h = `<div class="stat"><div><span class="l">${S.cash < 0 ? 'Overdrawn' : 'Cash at bank'}</span><span class="v ${S.cash < 0 ? 'neg' : ''}">${money(Math.abs(S.cash))}</span></div><div><span class="l">Overdraft headroom</span><span class="v">${money(S.odLimit + Math.min(0, S.cash))}</span></div><div><span class="l">Bank debt</span><span class="v">${money(g.totalDebt())}</span></div></div>`;
    h += `<div class="meter"><i class="${S.cash < 0 ? 'r' : 'b'}" style="width:${Math.min(100, Math.max(0, -S.cash) / S.odLimit * 100)}%"></i></div><p>Overdraft used: ${money(Math.max(0, -S.cash))} of a ${money(S.odLimit)} limit, at ${(M.cash + 4.25).toFixed(2)}%. A station spends for months before the first cattle are sold, so the overdraft is working capital. Spend past the limit and the bank sells cattle for you, at a discount.</p>`;
    h += `<h3>What the bank watches</h3>${[
      ['Equity ratio', chk.eqr, 'at least 50%', chk.okE], ['Debt to lease value', chk.lvr, 'no more than 60%', chk.okL],
    ].map(([l, v, t, ok]) => `<div class="row"><span class="k">${l} <span style="color:var(--faint)">(${t})</span></span><span class="x ${ok ? '' : 'neg'}">${pct(v)}</span></div>`).join('')}<div class="row"><span class="k">Interest cover <span style="color:var(--faint)">(at least 1.5 times)</span></span><span class="x ${chk.okI ? '' : 'neg'}">${chk.ic === null ? 'After 12 months' : chk.ic.toFixed(1) + ' times'}</span></div>`;
    h += `<p class="cap">The equity ratio is the share of the station you own outright: net worth divided by assets. It uses the lease at market value (${money(g.landMarket())}), not the ${money(g.bal('land'))} it cost.</p>`;
    h += `<h3>Loans</h3><div class="list">${S.loans.map(l => { const r = g.loanRate(l), i = l.bal * r / 1200, pmt = l.io > S.t ? i : annuity(l.bal, r, l.months); return `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="t">${esc(l.name)}</div><div class="s">${r.toFixed(2)}%${l.fixed && l.fixed.until < 9000 ? ` fixed until ${g.label(l.fixed.until)}` : l.fixed ? ' fixed' : ''}, ${plural(l.months, 'month')} left</div></div><div class="x">${money(l.bal)}</div></div><div class="s" style="margin-top:4px">Next payment ${full(pmt)}: ${full(i)} interest (an expense) and ${full(pmt - i)} principal (not an expense).</div><div class="btns" style="margin:8px 0 0">${[250000, 1000000].map(a => `<button class="btn small" data-act="repay" data-id="${l.id}" data-a="${a}" ${S.cash + S.odLimit < a || l.bal < 1 ? 'disabled' : ''}>Repay extra ${money(Math.min(a, l.bal))}</button>`).join('')}</div></div>`; }).join('') || '<p>No loans. Debt-free.</p>'}</div>`;
    h += `<h3>Borrow</h3><label class="fld">Amount <b id="loanVal">${money(this.draft.loan)}</b></label><input type="range" min="250000" max="5000000" step="250000" value="${this.draft.loan}" data-in="loan" aria-label="Loan amount">`;
    h += `<div class="seg">${[5, 10, 15].map(y => `<button data-act="loanTerm" data-y="${y}" aria-pressed="${this.draft.yrs === y}">${y} years</button>`).join('')}</div><div id="loanCalc">${this.loanCalc()}</div><div class="btns"><button class="btn primary" data-act="loanApply">Apply to Rural Bank</button></div>`;
    const avail = g.fmdAvailable();
    h += `<h3>Farm Management Deposits</h3><p>Put pre-tax income aside in good years. Each dollar deposited comes off this year's taxable income, and is taxed when you take it out in a bad year. Deposits must stay 12 months unless the district is drought-declared. Earns ${Math.max(0, M.cash - 0.8).toFixed(2)}%.</p>`;
    h += `<div class="rows"><div class="row"><span class="k">Balance</span><span class="x">${full(S.fmd)}</span></div><div class="row"><span class="k">Available to withdraw</span><span class="x">${full(Math.min(avail, S.fmd))}</span></div></div>`;
    h += `<div class="btns">${[100000, 250000, 500000].map(a => `<button class="btn small" data-act="fmdIn" data-a="${a}" ${S.cash < a ? 'disabled' : ''}>Deposit ${money(a)}</button>`).join('')}${avail > 1 ? `<button class="btn small" data-act="fmdOut">Withdraw ${money(Math.min(avail, S.fmd))}</button>` : ''}</div>`;
    h += `<h3>Insurance</h3><p>Premiums run about ${money(g.totalPremiums())} a year, paid upfront each July and expensed monthly. Policies, claims and the risk register are in their own tab.</p><div class="btns"><button class="btn small" data-act="tab" data-id="insurance">Open Insurance</button></div>`;
    h += `<h3>The economy</h3><div class="rows">${row('Reserve Bank cash rate', M.cash.toFixed(2) + '%')}${row('Inflation', M.infl.toFixed(1) + '%')}${row('Australian dollar', 'US' + (M.fx * 100).toFixed(1) + '¢')}${row('Consumer confidence', M.conf.toFixed(0))}${row('Station costs since you started', (M.costIdx >= 1 ? '+' : '−') + pct(Math.abs(M.costIdx - 1), 1))}${row('Award wages since you started', '+' + pct(M.wageIdx - 1, 1))}${row('Pastoral lease values', `$${n0(M.landIdx)} for each AE of carrying capacity`)}</div>`;
    h += `<p class="cap">Pastoral leases sell on what they can carry. Yours is rated for ${n0(g.ratedCapacity())} adult equivalents, so every bore that lifts capacity lifts the value of the lease, and running the country down lowers it.</p>`;
    if (S.investor) h += `<div class="note">Harrow Agricultural Fund takes <b>${pct(S.investor.share)}</b> of after-tax profit each September.</div>`;
    return ['Finance', 'Rural Bank, account manager Diane Kowalski', h];
  }
  loanCalc() {
    const g = this.g, a = this.draft.loan, n = this.draft.yrs * 12, r = g.S.macro.cash + 2.9, pmt = annuity(a, r, n), chk = g.bankCheck(a);
    return `<div class="rows"><div class="row"><span class="k">Rate (cash rate + 2.9%)</span><span class="x">${r.toFixed(2)}%</span></div><div class="row"><span class="k">Monthly repayment</span><span class="x">${full(pmt)}</span></div><div class="row"><span class="k">Total interest over the term</span><span class="x">${money(pmt * n - a)}</span></div></div>
      <p class="cap">Repayment = P × r ÷ (1 − (1 + r)<sup>−n</sup>), with P the amount borrowed, r the monthly rate and n the number of months.</p>
      <p class="cap ${chk.ok ? '' : 'neg'}">${chk.ok ? 'This passes the bank\'s tests.' : 'The bank would decline: ' + g.bankWhy(chk) + '.'}</p>`;
  }

  // ---------- Ledger ----------
  tab_ledger() {
    const g = this.g, L = g.S.ledger;
    const t = this.lt, yr = this.ly !== null ? L.years[this.ly] : null;
    let h = `<div class="tabs">${[['is', 'Income statement'], ['bs', 'Balance sheet'], ['cf', 'Cash flow'], ['jr', 'Journal'], ['kpi', 'Ratios']].map(([k, l]) => `<button data-act="lt" data-v="${k}" aria-pressed="${t === k}">${l}</button>`).join('')}</div>`;
    if (L.years.length && t !== 'jr' && t !== 'kpi') h += `<div class="tabs">${[`<button data-act="ly" data-v="" aria-pressed="${this.ly === null}">${g.fyLabel()} to date</button>`].concat(L.years.map((y, i) => `<button data-act="ly" data-v="${i}" aria-pressed="${this.ly === i}">${y.fy}</button>`)).join('')}</div>`;
    if (t === 'is') {
      const is = yr ? yr.is : g.incomeStatement();
      h += `<table class="fin"><tr class="h"><td>Income</td><td></td></tr>${is.R.map(([k, v]) => `<tr><td>${k}</td><td>${full(v)}</td></tr>`).join('') || '<tr><td>None yet</td><td>$0</td></tr>'}<tr class="t"><td>Total income</td><td>${full(is.rev)}</td></tr>
        <tr class="h"><td>Expenses</td><td></td></tr>${is.X.map(([k, v]) => `<tr><td>${k}</td><td>${full(v)}</td></tr>`).join('')}<tr class="t"><td>Total expenses</td><td>${full(is.exp)}</td></tr>
        <tr class="t"><td>Profit before tax</td><td class="${cls(is.pbt)}">${full(is.pbt)}</td></tr><tr><td>Income tax expense</td><td>${full(is.tax)}</td></tr><tr class="gt"><td>Net profit</td><td class="${cls(is.np)}">${full(is.np)}</td></tr></table>`;
      // Why the tax does not follow the profit line: shown for a closed year, from the working kept at year end.
      const tw = yr && yr.taxWork;
      if (tw) {
        const line = (k, v) => `<tr><td>${k}</td><td class="${cls(v)}">${full(v)}</td></tr>`;
        h += `<h3>How the tax was worked out</h3><table class="fin">${line('Profit before tax', tw.pbt)}
          ${Math.abs(tw.herd) > 0.5 ? line(tw.herd > 0 ? 'Add: fall in the herd\'s book value (60%)' : 'Less: rise in the herd\'s book value (60%)', tw.herd) : ''}
          ${tw.fmdIn > 0.5 ? line('Less: Farm Management Deposits made', -tw.fmdIn) : ''}${tw.fmdOut > 0.5 ? line('Add: Farm Management Deposits withdrawn', tw.fmdOut) : ''}${tw.writeOff > 0.5 ? line('Less: instant asset write-off', -tw.writeOff) : ''}
          ${yr.used > 0.5 ? line('Less: tax losses from earlier years', -yr.used) : ''}
          <tr class="t"><td>Taxable income</td><td>${full(yr.taxable)}</td></tr><tr class="gt"><td>Income tax at 25%</td><td>${full(yr.tax)}</td></tr></table>
          <p class="cap">Tax is not charged on the profit line. The herd's growth in value is profit in the books as it happens, but most of it is taxed only when cattle are sold. ${tw.herd > 0.5 ? `This year the herd's book value fell by ${money(-tw.herdCh)}, mostly because more cattle were sold than were bred, so tax caught up with income booked in earlier years${tw.pbt < 0 && yr.tax > 0 ? ': that is how a year can show a loss and still owe tax' : ''}.` : tw.herd < -0.5 ? `This year the herd's book value rose by ${money(tw.herdCh)}, and 60% of that rise is left out until the cattle are sold.` : ''}${tw.before < 0 ? ` The year made a tax loss of ${money(-tw.before)}, carried forward against future years.` : ''}</p>`;
      }
      h += `<p class="cap">Accrual basis. Cattle are biological assets: the herd earns income as calves are born, cattle put on weight and prices move, not when they are sold. A sale swaps cattle for cash at book value, so it shows in the cash flow, not here. The financial year runs July to June.</p>`;
    } else if (t === 'bs') {
      const bs = yr ? yr.bs : g.balanceSheet();
      const sec = (n, a) => `<tr class="h"><td>${n}</td><td></td></tr>` + a.map(([k, v]) => `<tr><td>${k}</td><td>${full(v)}</td></tr>`).join('');
      const s = a => a.reduce((x, y) => x + y[1], 0);
      h += `<table class="fin">${sec('Current assets', bs.ca)}<tr class="t"><td>Total current assets</td><td>${full(s(bs.ca))}</td></tr>${sec('Non-current assets', bs.nca)}<tr class="t"><td>Total non-current assets</td><td>${full(s(bs.nca))}</td></tr><tr class="gt"><td>Total assets</td><td>${full(bs.ta)}</td></tr>
        ${sec('Liabilities', bs.cl.concat(bs.ncl))}<tr class="gt"><td>Total liabilities</td><td>${full(bs.tl)}</td></tr><tr class="gt"><td>Net assets</td><td>${full(bs.ta - bs.tl)}</td></tr>
        ${sec('Equity', bs.eq)}<tr class="gt"><td>Total equity</td><td>${full(bs.te)}</td></tr></table>`;
      if (!yr) h += `<div class="note">Assets − liabilities = equity, to the cent: ${full(bs.ta)} − ${full(bs.tl)} = <b>${full(bs.ta - bs.tl)}</b>. The lease is in the books at cost. At market value it is worth ${money(g.landMarket())}, so your real net worth is about <b>${money(g.netWorthMarket())}</b>.</div>`;
    } else if (t === 'cf') {
      const cf = yr ? yr.cf : g.cashFlow();
      const sec = (n, a, tot) => `<tr class="h"><td>${n}</td><td></td></tr>${a.map(([k, v]) => `<tr><td>${k}</td><td class="${cls(v)}">${full(v)}</td></tr>`).join('') || '<tr><td>None</td><td>$0</td></tr>'}<tr class="t"><td>Net ${n.toLowerCase()}</td><td class="${cls(tot)}">${full(tot)}</td></tr>`;
      h += `<table class="fin">${sec('Operating activities', cf.op, cf.opT)}${sec('Investing activities', cf.inv, cf.invT)}${sec('Financing activities', cf.fin, cf.finT)}<tr class="gt"><td>Net change in cash</td><td class="${cls(cf.opT + cf.invT + cf.finT)}">${full(cf.opT + cf.invT + cf.finT)}</td></tr></table>`;
      h += `<p class="cap">Compare operating cash flow with net profit. The gap is the change in the herd's value, depreciation and timing: a year of holding cattle back shows a profit and no cash, and a year of selling down shows the reverse.</p>`;
    } else if (t === 'jr') {
      const J = L.journal.slice(-45).reverse();
      h += `<p>Every transaction, posted as debits and credits. The latest ${J.length} entries.</p>` + J.map(e => `<div class="jr"><div class="d"><span>${g.label(e.t)}</span>${esc(e.d)}</div>${e.l.filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => b[1] - a[1]).map(([a, v]) => `<div class="ln ${v < 0 ? 'cr' : ''}"><span>${v < 0 ? 'Cr ' : 'Dr '}${this.acctName(a)}</span><span>${v > 0 ? full(v) : ''}</span><span>${v < 0 ? full(-v) : ''}</span></div>`).join('')}</div>`).join('');
    } else {
      const r = g.ratios(), H = g.S.hist;
      h += `<div class="stat"><div><span class="l">Return on assets</span><span class="v">${pct(L.prev ? L.prev.ratios.roa : r.roa, 1)}</span></div><div><span class="l">Return on equity</span><span class="v">${pct(L.prev ? L.prev.ratios.roe : r.roe, 1)}</span></div><div><span class="l">Equity ratio</span><span class="v">${pct(r.eqr)}</span></div></div>`;
      h += `<p class="cap">${L.prev ? `Returns are for ${L.prev.fy}.` : 'Returns are this year to date until the first year closes.'} Assets at market value. Big stations earn a low return on a very large asset: 2% to 4% is normal, and most of the reward comes as the lease gains value.</p>`;
      this.charts.nwChart = w => lineChart(w, 150, H.map(x => [x.t, x.nw]), v => money(v), t => g.label(t));
      this.charts.cashChart = w => lineChart(w, 130, H.map(x => [x.t, x.cash]), v => money(v), t => g.label(t), true);
      this.charts.headChart = w => lineChart(w, 120, H.map(x => [x.t, x.head]).filter(x => x[1] != null), v => n0(v), t => g.label(t));
      h += `<h3>Net worth at market value</h3><div class="fig" id="nwChart"></div><h3>Cash at bank</h3><div class="fig" id="cashChart"></div><p class="cap">Below zero means you are using the overdraft.</p><h3>Cattle on the station</h3><div class="fig" id="headChart"></div>`;
    }
    return ['Ledger', `${esc(g.S.farmName)} Pty Ltd, general purpose accounts`, h];
  }
  acctName(a) {
    const short = { cash: 'Cash at bank', livestock: 'Livestock', mach: 'Plant and machinery', accMach: 'Accumulated depreciation, plant', bld: 'Buildings and waters', accBld: 'Accumulated depreciation, buildings', land: 'Pastoral lease', revStock: 'Livestock value change', xWages: 'Wages', xIns: 'Insurance', xOver: 'Rent, rates, fuel and admin', xRepairs: 'Repairs', xStock: 'Animal health', xLoss: 'Losses', xYard: 'Homestead upgrades', xTax: 'Income tax' };
    return short[a] || (ACCT[a] ? ACCT[a][1] : a);
  }

  // ---------- People ----------
  tab_people() {
    const g = this.g, S = g.S, st = S.staff, lab = g.labourNow(), wi = S.macro.wageIdx, m = g.moy();
    const planned = Object.keys(S.plan.muster).filter(id => S.plan.muster[id]).length;
    let h = `<h3>Workload this month</h3><div class="meter"><i class="${lab.need > lab.supply ? 'r' : 'g'}" style="width:${Math.min(100, lab.need / Math.max(lab.need, lab.supply) * 100)}%"></i><u style="left:${Math.min(100, lab.supply / Math.max(lab.need, lab.supply) * 100)}%"></u></div>`;
    h += `<p>The station needs about <b style="color:var(--ink)">${lab.need.toFixed(1)}</b> people's work this month${planned ? `, with ${plural(planned, 'paddock')} to muster` : ''}. You have <b style="color:var(--ink)">${lab.supply.toFixed(1)}</b>${st.casual ? ', including contract musterers' : ''}. ${lab.need > lab.supply ? 'Musters will miss cattle, people will tire and accidents become more likely.' : 'The camp can cope.'}</p>`;
    h += `<p class="cap">The bore run and the lick run take a couple of people all year. Every 1,800 head through the yards takes another person for the month, so the load depends on how many paddocks you muster at once.</p>`;
    const morale = `<div class="meter"><i class="${st.morale < 40 ? 'r' : 'g'}" style="width:${st.morale}%"></i></div>`;
    const role = (k, extra = '') => { const r = STAFF[k], on = st[r.key]; return `<div class="item"><div><div class="t">${r.name}${on ? '' : ' <span class="s">vacant</span>'}</div><div class="s">${r.note} ${full(r.wage * wi)} a month.${extra}</div></div><button class="btn small" data-act="${on ? 'fire' : 'hire'}" data-r="${k}" ${!on && k === 'pilot' && !S.own.heli ? 'disabled' : ''}>${on ? 'Let go ($14k)' : 'Hire'}</button></div>`; };
    h += `<h3>The camp</h3><div class="list">
      <div class="item"><div><div class="t">You, the manager</div><div class="s">Salary package ${full(OWNER_PACKAGE * wi)} a month</div></div><div class="x">1.0</div></div>
      <div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:12px"><div style="flex:1"><div class="t">${st.hands ? plural(st.hands, 'station hand') : 'No station hands'}</div><div class="s">${STAFF.hand.note} ${full(STAFF.hand.wage * wi)} a month each, including super and keep.${st.injuredUntil > S.t ? ' One is off injured.' : ''}</div></div><div class="x">${st.hands}</div></div><div class="s" style="margin-top:6px">Morale ${Math.round(st.morale)} of 100</div>${morale}<div class="btns" style="margin:8px 0 0"><button class="btn small" data-act="hire" data-r="hand">Hire a station hand ($3,500 to recruit)</button>${st.hands ? '<button class="btn small" data-act="fire" data-r="hand">Make one redundant ($12k)</button>' : ''}</div></div>
      ${st.headStockman ? `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;gap:12px;align-items:flex-start">${portraitHtml('tom', { size: 52, cls: 'mini' })}<div style="flex:1"><div class="t">Tom, head stockman</div><div class="s">${STAFF.headStockman.note} ${full(STAFF.headStockman.wage * wi)} a month.</div></div><button class="btn small" data-act="fire" data-r="headStockman">Let go ($14k)</button></div></div>` : role('headStockman')}
      ${role('boreRunner', S.own.telemetry ? ' Remote monitoring already watches the tanks.' : '')}${role('cook')}${role('pilot', S.own.heli ? (st.pilot ? '' : ' Your helicopter is sitting in the hangar without one.') : ' You do not own a helicopter.')}
    </div>`;
    h += `<p class="cap">Permanent staff are a fixed cost: paid every month, mustering or not. Letting someone go costs a redundancy payment and hurts morale.</p>`;
    const cw = CASUAL_WAGE * wi;
    h += `<h3>Contract musterers for this month</h3><p>${full(cw)} each for the month, with their own horses or bikes. They cost about half as much again as a station hand, but you pay them only in the months you book them. That makes them a variable cost.</p><div class="seg">${[0, 1, 2, 3, 4, 6, 8, 10, 12].map(n => `<button data-act="casual" data-n="${n}" aria-pressed="${st.casual === n}">${n}</button>`).join('')}</div>${st.casual ? `<p class="cap">${plural(st.casual, 'contract musterer')} booked: ${money(st.casual * cw)} this month.${ROUND_OF(m) ? '' : ' There is no mustering this month, so they would have little to do.'}</p>` : ''}`;
    h += `<h3>Looking after people</h3><p>Morale drifts towards a level set by the food, the quarters and how hard people are worked. Below about 38, hands start pulling the pin mid-season.${st.cook ? '' : ' With no cook, it settles much lower.'}</p><div class="btns"><button class="btn small" data-act="bonus" data-a="10000">Pay a $10,000 bonus</button><button class="btn small" data-act="bonus" data-a="25000">Pay a $25,000 bonus</button><button class="btn small" data-act="training" ${st.training ? 'disabled' : ''}>${st.training ? 'Safety plan in place' : 'Safety training and a fatigue plan ($18,000)'}</button></div>`;
    h += `<p class="cap">Wages for the month come to about ${money(g.monthlyWages())}. Reputation on the Barkly: ${Math.round(S.rep)} of 100. It shapes how the camp feels about working here. The people you deal with off the station are in District.</p>`;
    return ['People', 'Labour, wages and morale', h];
  }

  // ---------- Development ----------
  tab_business() {
    const g = this.g, S = g.S, rate = g.loanRate(S.loans.find(l => l.id === 'mortgage') || { margin: 2.9 });
    let h = `<p>Each investment shows its net present value (NPV): the yearly benefits, discounted at your borrowing rate of ${rate.toFixed(2)}%, less the cost. Positive means it should earn more than the money costs, if the assumptions hold. The internal rate of return (IRR) is the interest rate at which it would only just break even.</p><div class="list">`;
    for (const inv of INVEST) {
      const cost = g.investCost(inv.id), ben = g.investBenefit(inv.id), v = npv(rate, cost, ben, inv.life), r = irr(cost, ben, inv.life), pb = ben > 0 ? cost / ben : Infinity;
      const owned = S.own[inv.id];
      h += `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px"><div class="t">${inv.name}</div><div class="x">${money(cost)}</div></div><div class="s" style="margin:3px 0 8px">${inv.desc}</div>
        ${owned ? '<div class="s" style="color:var(--gum)">Done and working.</div>' : `<div class="rows"><div class="row"><span class="k">Estimated benefit</span><span class="x ${cls(ben)}">${money(ben)} a year for ${inv.life} years</span></div><div class="row"><span class="k">NPV</span><span class="x ${cls(v)}">${money(v)}</span></div><div class="row"><span class="k">IRR, payback</span><span class="x">${isFinite(r) && ben > 0 ? r.toFixed(1) + '%' : 'n/a'}, ${isFinite(pb) ? pb.toFixed(1) + ' years' : 'never'}</span></div></div><p class="cap">${inv.assume}${inv.id === 'heli' && !S.staff.pilot ? ' The saving only starts once you hire a pilot in People.' : ''}</p><div class="btns" style="margin:4px 0 0"><button class="btn small" data-act="invest" data-id="${inv.id}" data-f="cash">Pay from cash</button><button class="btn small" data-act="invest" data-id="${inv.id}" data-f="loan">Borrow for it</button></div>`}</div>`;
    }
    h += `</div>`;
    const owned = S.paddocks.filter(p => p.owned), sites = owned.reduce((s, p) => s + Math.max(0, g.meta(p.id).maxWaters - p.waters), 0);
    const best = owned.map(p => [p, g.boreCase(p.id)]).filter(([, c]) => !c.full).sort((a, b) => b[1].extra - a[1].extra)[0];
    h += `<h3>Waters</h3><p>${g.waters()} working waters, with ${sites} more sites worth drilling. Each new bore opens country cattle cannot reach now, so it lifts both the carrying capacity and the value of the lease. ${best ? `The best site today is in <b>${esc(g.meta(best[0].id).name)}</b>: about ${n0(best[1].extra)} more AE for ${money(best[1].cost)}.` : 'Every worthwhile site has been developed.'}</p>${best ? `<div class="btns"><button class="btn small" data-act="pad" data-id="${best[0].id}">Look at ${esc(g.meta(best[0].id).name)}</button></div>` : ''}`;
    if (S.outLease) h += `<h3>Lancewood Outstation lease</h3><p>${money(S.outLease.rent)} a year until ${g.label(S.outLease.until)}. When it ends the cattle come home.</p>`;
    if (S.agist) h += `<h3>Agistment</h3><p>${n0(S.agist.head)} head of someone else's cattle are on your grass until ${g.label(S.agist.until)}, paying $${S.agist.rate.toFixed(2)} a head a week. They eat like ${n0(S.agist.ae)} AE of your own.</p>`;
    if (S.mods.away && S.mods.away.until > S.t) h += `<h3>Cattle away on agistment</h3><p>About ${n0(S.mods.away.ae)} AE of your cattle are on agistment elsewhere until ${g.label(S.mods.away.until)}.</p>`;
    if (S.carbon) h += `<h3>Early burning carbon trial</h3><p>Joined ${S.carbon.since != null ? g.label(S.carbon.since) : ''}. Each June it earns carbon credits for scrub, red soil and spinifex paddocks that were burnt early, and loses some for any that burnt late.</p>`;
    return ['Development', `Capital works. Reputation ${Math.round(S.rep)} of 100`, h];
  }

  // ---------- District ----------
  tab_barkly() {
    const g = this.g, S = g.S, shut = g.exportShut(), roads = g.roadsOpen();
    const out = g.pad('outstation'), st = (l, v, c, note) => `<div class="item"><div><div class="t">${esc(l)}</div><div class="s">${esc(note)}</div></div><div class="x ${c}" style="font-size:.95rem">${esc(v)}</div></div>`;
    let h = `<p>${esc(S.farmName)} sits on the Barkly Tableland in the Northern Territory: black-soil downs of Mitchell grass, about 430 mm of rain a year and nearly all of it between November and March. The nearest town is Tennant Creek. Everything you sell leaves by road train.</p>`;
    h += `<div class="list">${st('Roads', roads ? 'Open' : 'Cut', roads ? 'pos' : 'neg', roads ? 'Road trains can get in and out.' : 'Black soil turns to glue in the wet. No trucks in or out, usually from December to March.')}`;
    h += st('Port of Darwin', shut ? 'No cattle loading' : 'Boats loading', shut ? 'neg' : 'pos', '1,050 km north-west. Feeder cattle for Indonesia and Vietnam.');
    h += st('Queensland', S.mods.southDry > S.t ? 'Dry, prices weak' : S.mods.southWet > S.t ? 'Good season, prices strong' : 'Normal season', S.mods.southDry > S.t ? 'neg' : S.mods.southWet > S.t ? 'pos' : '', 'About 900 km east down the Barkly Highway. Store cattle go to backgrounders and feedlots.');
    h += st('Townsville meatworks', 'Killing', '', '1,500 km east. Takes cull cows and heavy bullocks.');
    h += st('The season', S.mods.drought > S.t ? 'Drought declared' : 'No declaration', S.mods.drought > S.t ? 'neg' : '', S.mods.drought > S.t ? 'The wet failed. Farm Management Deposits can be withdrawn early.' : 'A failed wet comes about one year in five.');
    h += st('Lancewood Outstation', out.owned ? 'Yours' : out.leased ? 'Leased' : 'The Kellys', out.owned || out.leased ? 'pos' : '', '1,900 sq km of downs over the western fence.');
    h += st('Your reputation', `${Math.round(S.rep)} of 100`, S.rep >= 65 ? 'pos' : S.rep < 40 ? 'neg' : '', 'How the tableland sees the way you treat people, cattle and country.') + '</div>';
    const who = ['diane', 'priya', 'craig', 'leanne', 'marg'].concat(S.staff.headStockman ? ['tom'] : []).filter(id => CAST[id]);
    h += `<h3>People</h3><p>The people you deal with. How they feel about you is shaped by how you have treated them. It colours the conversation, never the numbers.</p>`;
    h += who.map(id => { const c = CAST[id], v = standing(S, id); return `<div class="person">${portraitHtml(id, { size: 64 })}<div><div class="role">${esc(c.role)}${c.org && c.org !== S.farmName && c.org !== 'Bullwaddy Station' ? ' · ' + esc(c.org) : ''}</div><div class="t">${esc(c.name)} ${id === 'marg' ? '' : standingPips(v)}</div><div class="s">${esc(c.blurb)}</div>${id === 'marg' ? '' : `<div class="s" style="font-style:italic;font-family:var(--f-serif)">${standingText(id, v)}</div>`}</div></div>`; }).join('');
    return ['District', 'The Barkly Tableland, Northern Territory', h];
  }

  // ---------- Almanac ----------
  tab_almanac() {
    const g = this.g, got = g.S.concepts, n = Object.keys(got).length, total = Object.keys(CONCEPTS).length;
    let h = `<div class="meter"><i class="g" style="width:${n / total * 100}%"></i></div><p>You've met <b style="color:var(--ink)">${n} of ${total}</b> commerce concepts. Each one unlocks the first time it matters on your station.</p><div class="btns"><button class="btn small" data-act="copyAlm">Copy my concepts as a recall list</button></div>`;
    for (const cat of CATS) {
      const ids = Object.keys(CONCEPTS).filter(k => CONCEPTS[k][0] === cat);
      if (!ids.length) continue;
      const have = ids.filter(k => got[k] !== undefined).length;
      h += `<h3>${cat} <span style="color:var(--faint);font:500 14px var(--body)">${have}/${ids.length}</span></h3><div class="list">`;
      for (const id of ids) {
        const [, title, def, farm] = CONCEPTS[id], known = got[id] !== undefined, open = this.open[id];
        h += known ? `<button class="item" data-act="alm" data-id="${id}" style="grid-template-columns:minmax(0,1fr)" aria-expanded="${!!open}"><div class="t">${title}</div>${open ? `<div class="s" style="color:var(--ink);margin-top:4px">${def}</div><div class="s" style="margin-top:6px">${farm}</div><div class="s" style="margin-top:6px;color:var(--faint)">First met ${g.label(got[id])}</div>` : ''}</button>` : `<div class="item" style="grid-template-columns:minmax(0,1fr);opacity:.5"><div class="s">Not yet discovered</div></div>`;
      }
      h += `</div>`;
    }
    return ['Almanac', 'The commerce behind the station', h];
  }

  // ---------- Actions ----------
  act(a, d, el) {
    const g = this.g, D = this.draft; if (this.sound && a !== 'tab') this.sound.click(a === 'muster' || a === 'choice'); else if (this.sound) this.sound.click(false);
    let msg = null;
    switch (a) {
      case 'tab': return this.openTab(d.id);
      case 'pad': return this.selectPaddock(d.id);
      case 'back': this.sel = null; this.wc('select', null); this.wc('focus', null); this.updateLabelText(); break;
      case 'mapMode': this.mapMode = d.v; this.render(); return;
      case 'muster': msg = g.planMuster(this.sel, d.v === '1'); if (!msg && d.v === '1') this.toast(`Muster planned for <b>${esc(g.meta(this.sel).name)}</b>`); break;
      case 'musterAll': { let n = 0; for (const p of g.active()) if (!g.S.plan.muster[p.id] && !g.planMuster(p.id, true)) n++; this.toast(n ? `${plural(n, 'paddock')} added to this month's muster` : 'Nothing more can be mustered this month', !n); break; }
      case 'musterClear': for (const id of Object.keys(g.S.plan.muster)) g.planMuster(id, false); break;
      case 'breaks': msg = g.gradeBreaks(); if (!msg) this.toast('Firebreaks graded on every paddock'); break;
      case 'burn': msg = g.earlyBurn(this.sel); if (!msg) { this.wc('sync', g); this.toast(`Early burn lit in <b>${esc(g.meta(this.sel).name)}</b>`); } break;
      case 'bore': { const name = g.meta(this.sel).name; msg = g.drillBore(this.sel); if (msg === 'dry') { msg = null; this.toast(`<span>Dry hole</span><b>Nothing worth pumping in ${esc(name)}</b><span>The money is gone. You can try another site.</span>`, true); } else if (!msg) { this.wc('sync', g); this.toast(`<span>Water</span><b>A new bore is pumping in ${esc(name)}</b>`); } break; }
      case 'move': { const from = this.sel, to = D.moveTo, ae = D.moveN * g.aePerHead(); msg = g.moveStock(from, to, ae); if (!msg) { this.wc('sync', g); this.toast(`Shifted about ${n0(D.moveN)} head to <b>${esc(g.meta(to).name)}</b>`); } break; }
      case 'sellCh': g.setSell(d.c, d.v); break;
      case 'supp': g.setHerd({ supp: +d.v }); break;
      case 'dogs': g.setHerd({ dogs: !g.S.herd.dogs }); break;
      case 'dsCls': D.dsCls = d.v; D.dsCh = g.exportShut() ? (d.v === 'culls' || d.v === 'steers3' ? 'meatworks' : 'south') : (g.bestChannel(d.v) === 'hold' ? 'south' : g.bestChannel(d.v)); break;
      case 'dsCh': D.dsCh = d.v; break;
      case 'destock': { const cash0 = g.S.cash; msg = g.destock(D.dsCls, D.dsN, D.dsCh); if (!msg) { this.wc('sync', g); this.toast(`Sold ${SALE_NAMES[D.dsCls].toLowerCase()}: <b>${money(g.S.cash - cash0)}</b> after freight and the muster`); } break; }
      case 'buyCls': D.buyCls = d.v; break;
      case 'buy': msg = g.buyCattle(D.buyCls, D.buyN); if (!msg) { this.wc('sync', g); this.toast(`Bought <b>${n0(D.buyN)} ${CLASSES[D.buyCls].name.toLowerCase()}</b>`); } break;
      case 'fwdM': D.fwdM = +d.v; break;
      case 'fwdLock': msg = g.addForward(D.fwdN, D.fwdM); if (!msg) this.toast(`Contract signed: <b>${n0(D.fwdN)} steers</b> for the ${MONTHS_LONG[D.fwdM]} boat`); break;
      case 'loanTerm': D.yrs = +d.y; break;
      case 'loanApply': { const c = g.borrow(D.loan, D.yrs); if (!c.ok) msg = `Diane declined the loan: ${g.bankWhy(c)}.`; else this.toast(`Loan approved: <b>${money(D.loan)}</b>`); break; }
      case 'repay': g.repay(d.id, +d.a); break;
      case 'fmdIn': g.fmdDeposit(+d.a); break;
      case 'fmdOut': g.fmdWithdraw(Math.min(g.fmdAvailable(), g.S.fmd)); break;
      case 'pol': msg = g.setPolicy(d.k, d.v === '1'); break;
      case 'polEx': msg = g.setPolicyOpt(d.k, 'excess', +d.v); break;
      case 'polFlood': msg = g.setPolicyOpt('property', 'flood', !g.S.ins.pol.property.flood); break;
      case 'rainTick': D.rainTick = +d.v; break;
      case 'rainBuy': msg = g.buyRain(D.rainTick || 5000); if (!msg) this.toast('Rainfall cover bought for the coming wet'); break;
      case 'cos': msg = g.buyCos(d.id, d.v); if (!msg) { this.wc('sync', g); this.wc('focusPoint', -6, 12, 150); } break;
      case 'task': { const t = this.tasks()[+d.i]; if (!t) return; if (t.act === 'pad') return this.selectPaddock(t.id); return this.openTab(t.id); }
      case 'look': this.wc('focusPoint', -6, 12, 150); return;
      case 'todoToggle': this.todoOpen = !(this.todoOpen ?? (innerWidth > 820 && innerHeight > 500)); return this.renderTodo();
      case 'hire': msg = g.hire(d.r); break;
      case 'fire': g.fire(d.r); break;
      case 'casual': g.setCasual(+d.n); break;
      case 'bonus': if (g.S.cash - +d.a < -g.S.odLimit) msg = 'Not enough cash or overdraft headroom.'; else { g.payBonus(+d.a); this.toast('Bonus paid. The camp is happier for it'); } break;
      case 'training': g.safetyTraining(); break;
      case 'invest': msg = g.invest(d.id, d.f); if (!msg) { this.wc('sync', g); this.toast(`Done: <b>${INVEST.find(i => i.id === d.id).name}</b>`); } break;
      case 'lt': this.lt = d.v; break;
      case 'ly': this.ly = d.v === '' ? null : +d.v; break;
      case 'alm': this.open[d.id] = !this.open[d.id]; break;
      case 'concept':
        // On a card (the month report, a decision, a claim) the concept opens in place. Closing the card to show the
        // almanac would drop whatever the card was waiting for: at a month end that froze the game, and on a claim
        // card the bill was never settled.
        if (el && el.closest('#modal, #encounter')) { this.conceptNote(el, d.id); return; }
        this.open[d.id] = true; this.hideModal(); this.openTab('almanac'); setTimeout(() => { const b = document.querySelector(`[data-act="alm"][data-id="${d.id}"]`); b && b.scrollIntoView({ block: 'center' }); }, 60); return;
      case 'copyAlm': { const txt = Object.keys(g.S.concepts).map(k => `${CONCEPTS[k][1]}: ${CONCEPTS[k][2]}`).join('\n'); navigator.clipboard?.writeText(txt).then(() => this.toast('Copied to your clipboard'), () => this.toast('Copying is blocked here')); return; }
      case 'choice': if (this.onChoice) this.onChoice(+d.i); return;
      case 'modalNext': if (this.onNext) this.onNext(); return;
      case 'menuAct': return this.hooks.menu(d.v);
      default: if (this.storyAct) this.storyAct(a, d); return;
    }
    if (msg) this.toast(esc(msg), true);
    this.hooks.changed();
    this.refresh();
    this.flushConcepts();
    if (!msg && this.coach) this.coach.notify(a, d.v || d.id);
  }
  input(name, v, el) {
    const g = this.g, D = this.draft; this.coach && this.coach.notify('input', name);
    const set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    if (name === 'moveN') { D.moveN = +v; set('moveVal', n0(+v)); this.part('moveCalc', this.moveCalc(g.pad(this.sel))); }
    if (name === 'moveTo') { D.moveTo = v; this.part('moveCalc', this.moveCalc(g.pad(this.sel))); }
    if (name === 'target') { g.setHerd({ target: +v }); set('tgtVal', `${n0(g.S.herd.target)} breeders`); this.part('herdCalc', this.herdCalc()); this.hooks.changed(); this.flushConcepts(); }
    if (name === 'cull') { g.setHerd({ cull: +v / 100 }); set('cullVal', `${pct(g.S.herd.cull)} of the breeders`); this.part('herdCalc', this.herdCalc()); this.hooks.changed(); }
    if (name === 'dsN') { D.dsN = +v; set('dsVal', n0(+v)); this.part('dsCalc', this.destockCalc()); }
    if (name === 'buyN') { D.buyN = +v; set('buyVal', n0(+v)); this.part('buyCalc', this.buyCalc()); }
    if (name === 'fwdN') { D.fwdN = +v; set('fwdVal', `${n0(+v)} head`); this.part('fwdCalc', this.fwdCalc()); }
    if (name === 'loan') { D.loan = +v; set('loanVal', money(+v)); this.part('loanCalc', this.loanCalc()); }
    if (name === 'polSum') { set('sumVal', pct(+v)); this.pendingSum = +v; clearTimeout(this.sumT); this.sumT = setTimeout(() => { g.setPolicyOpt('property', 'sum', this.pendingSum); this.hooks.changed(); this.refresh(); this.flushConcepts(); }, 350); }
  }

  // ---------- Monthly to-do list ----------
  tasks() {
    const g = this.g, S = g.S, H = S.herd, m = g.moy(), out = [], add = (due, text, act, id, ask) => out.push({ due, text, act, id, ask });
    if (S.over) return out;
    const act = g.active(), r = ROUND_OF(m), planned = act.filter(p => S.plan.muster[p.id]);
    if (r) {
      const open = act.filter(p => !g.musterBlock(p.id) && !S.plan.muster[p.id]), last = m === 6 || m === 9;
      // Not due until the round's last month, but worth one calm question (ask) if a month is being finished with
      // nothing mustered yet this round and nothing planned: see confirmFinish.
      const begun = act.some(p => p.done[r] > S.t - 8);
      if (open.length && (last || !planned.length)) add(last, last ? `Last month of the ${r === 1 ? 'first' : 'second'} round: ${listOf(open.map(p => g.meta(p.id).name))} not yet mustered` : `${r === 1 ? 'First' : 'Second'}-round mustering is open. ${plural(open.length, 'paddock')} still to muster`, 'tab', 'paddocks', !last && !begun ? `muster-${r}-${g.year()}` : null);
    }
    const lab = g.labourNow(); if (lab.need > lab.supply * 1.03) add(true, `Short of hands: ${lab.need.toFixed(1)} people's work needed, ${lab.supply.toFixed(1)} available. Book contract musterers or muster less`, 'tab', 'people');
    const room = S.cash + S.odLimit, emerg = g.emergencyLoans();
    if (S.cash < 0 && room < 0) add(true, `You are ${money(-room)} over the overdraft limit. Sell cattle or borrow before the month ends, or the bank will step in`, 'tab', 'finance');
    else if (S.cash < 0 && room < 300000) add(true, `Only ${money(room)} of overdraft left. Sell cattle or borrow`, 'tab', 'finance');
    if (emerg >= 2 && S.cash < 0) add(room < 600000, 'The bank will not grant another emergency loan while two are unpaid. If the overdraft limit is passed again, it appoints receivers', 'tab', 'finance');
    const fw = S.forwards.reduce((s, f) => s + f.n, 0); if (fw > H.steers2) add(true, `Boat contracts for ${n0(fw)} steers, but only ${n0(H.steers2)} feeder steers on hand`, 'tab', 'flock');
    const dueNow = S.forwards.filter(f => f.due <= S.t && f.n > 0);
    if (dueNow.length) add(false, g.exportShut() ? `${n0(dueNow.reduce((s, f) => s + f.n, 0))} contract steers are due this month, but ${g.exportShut().replace(/\.$/, '').replace(/^./, c => c.toLowerCase())}` : `${n0(dueNow.reduce((s, f) => s + f.n, 0))} contract steers go on this month's boat, from the feeder steers on hand`, 'tab', 'flock');
    const hungry = act.filter(p => p.ae >= 20 && feedState(g, p).key === 'short');
    if (hungry.length) add(false, `Feed is running out in ${listOf(hungry.map(p => g.meta(p.id).name))}. Move cattle or sell some`, 'pad', hungry[0].id);
    const over = g.herdAE() / Math.max(1, g.ratedCapacity(false)); if (over > 1.1 && !hungry.length) add(false, `The station is carrying ${pct(over - 1)} more than its safe capacity`, 'tab', 'flock');
    if ([3, 4, 5, 6].includes(m) && !act.every(p => p.breaks > S.t - 10)) add(m === 6, m === 6 ? 'Last month to grade firebreaks before the fire season' : 'Firebreaks can be graded now', 'tab', 'paddocks');
    if ([3, 4, 5].includes(m)) { const b = act.filter(p => g.land(p.id).burnGain > 0 && p.burnT <= S.t - 10); if (b.length && (m === 5 || S.carbon)) add(false, m === 5 ? `Last month for early burning: ${listOf(b.map(p => g.meta(p.id).name))}` : `Early burning earns carbon credits on ${listOf(b.map(p => g.meta(p.id).name))}`, 'pad', b[0].id); }
    if (r && g.exportShut() && Object.values(S.sell).includes('export')) add(false, 'Darwin is shut. Cattle set to the boat will be held unless you change the sale policy', 'tab', 'flock');
    if (S.ev.flags.banOff && !(S.mods.lxBan > S.t)) { const off = ['steers2', 'heifers2'].filter(c => S.sell[c] !== 'export'); if (off.length) add(false, `Live export has resumed. ${listOf(off.map(c => SALE_NAMES[c]))} ${off.length > 1 ? 'are' : 'is'} still set to ${listOf([...new Set(off.map(c => CHANNELS[S.sell[c]].short))])}. Review the sale policy`, 'tab', 'flock'); }
    if (S.own.heli && !S.staff.pilot) add(false, 'Your helicopter has no pilot, so mustering costs are no lower', 'tab', 'people');
    if (!S.staff.boreRunner && !S.own.telemetry) add(false, 'Nobody is checking the waters. A failed bore could go unseen', 'tab', 'people');
    if (m === 5) add((S.visited.insurance ?? -1) < S.t, 'Insurance renews on 1 July. Review your cover', 'tab', 'insurance');
    if (g.rainWindow() && !S.ins.rain) add(false, m === 9 ? 'Last month to buy rainfall cover for the wet' : 'Wet-season rainfall cover is on sale', 'tab', 'insurance');
    if (g.equityRatio() < 0.5) add(true, `Your equity ratio is ${pct(g.equityRatio())}, under the bank's 50% covenant`, 'tab', 'finance');
    if (m === 5 && g.profitYTD() > 500000 && S.cash > 400000) add(false, 'A strong year: a Farm Management Deposit before 30 June cuts this year\'s tax', 'tab', 'finance');
    const fresh = COSMETICS.filter(c => S.ach[c.ach] !== undefined && S.ach[c.ach] >= (S.visited.homestead ?? -1));
    if (fresh.length) add(false, fresh.length > 3 ? `${fresh.length} new upgrades unlocked in Homestead` : `New upgrade${fresh.length > 1 ? 's' : ''} unlocked: ${listOf(fresh.map(c => c.name.toLowerCase()))}`, 'tab', 'homestead');
    return out.sort((a, b) => b.due - a.due);
  }
  coming() {
    const g = this.g, S = g.S, out = [];
    for (let i = 1; i <= 3; i++) {
      const t = S.t + i; if (t >= g.gameMonths) break; const m = g.moy(t), bits = [CAL[m]];
      for (const f of S.forwards) if (f.due === t) bits.push(`${n0(f.n)} contract steers due on the boat`);
      if (S.tax.dueT === t && S.tax.payable > 0) bits.push(`tax bill of ${money(S.tax.payable)} due`);
      for (const l of S.loans) if (l.fixed && l.fixed.until === t) bits.push('fixed loan rate ends');
      if (S.outLease && S.outLease.until === t) bits.push('Lancewood lease ends');
      out.push(`<b>${MONTHS_LONG[m]}</b> ${bits.join('. ')}`);
    }
    return out;
  }
  renderTodo() {
    const el = $('#todo'); if (!el) return;
    const T = this.tasks(), due = T.filter(t => t.due).length, open = this.todoOpen ?? (innerWidth > 820 && innerHeight > 500);
    el.innerHTML = `<button class="todo-h" data-act="todoToggle" aria-expanded="${open}"><b>This month</b><span>${T.length ? (due ? `${due} due` : `${T.length} to consider`) : 'All set'}</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="transform:rotate(${open ? 180 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg></button>
      ${open ? `${T.length ? `<div class="tasks">${T.map((t, i) => `<button class="task ${t.due ? 'due' : ''}" data-act="task" data-i="${i}"><i></i><span>${t.due ? '<em>Due</em>' : ''}${esc(t.text)}</span></button>`).join('')}</div>` : '<p class="allset">Nothing needs you this month. Finish it when you\'re ready.</p>'}
      <div class="coming">${this.coming().map(c => `<div>${c}</div>`).join('')}</div>` : ''}`;
  }
  confirmFinish(due, go) {
    const all = this.tasks(), strict = due.filter(t => t.due), r = ROUND_OF(this.g.moy());
    // An "ask" item is not due: it is asked about once (a muster round with nothing mustered and nothing planned).
    for (const t of due) if (t.ask) this.asked[t.ask] = true;
    const head = strict.length ? `<h1>${plural(strict.length, 'thing')} still due</h1><div class="body">${strict.length === due.length ? 'These need' : 'The items marked Due need'} a decision this month. You can still finish now, but some can't be undone later.</div>`
      : `<h1>No muster planned</h1><div class="body">Nothing has been mustered yet in this round and no muster is planned for ${MONTHS_LONG[this.g.moy()]}. Calves are branded and weaned, and sale cattle drafted, only when a paddock is mustered. The ${r === 1 ? 'first round runs to the end of July' : 'second round runs to the end of October'}, so it can wait if you mean it to. You won't be asked again this round.</div>`;
    this.showModal(`<div class="from">Before you finish ${MONTHS_LONG[this.g.moy()]}</div>${head}
      <div class="choices">${due.map(t => `<button class="choice" data-act="choice" data-i="${all.findIndex(x => x.text === t.text)}"><b>${t.due && strict.length !== due.length ? 'Due: ' : ''}${esc(t.text)}</b><span>Go to it</span></button>`).join('')}<button class="choice" data-act="modalNext"><b>Finish the month anyway</b></button></div>`, { esc: () => this.hideModal() });
    this.onChoice = i => { this.hideModal(); const t = this.tasks()[i]; if (t) { if (t.act === 'pad') this.selectPaddock(t.id); else this.openTab(t.id); } };
    this.onNext = () => { this.hideModal(); go(); };
  }

  // ---------- Insurance ----------
  tab_insurance() {
    const g = this.g, S = g.S, I = S.ins, b = I.book, M = I.market, m = g.moy();
    const prem = Object.values(b.prem).reduce((a, c) => a + c, 0), paid = Object.values(b.paid).reduce((a, c) => a + c, 0);
    let h = `<div class="note">Leanne Ho, your broker: "Insurance loses money on average, and it's meant to. You pay a little more than your expected losses so that one bad night can't sink the station. Insure what would hurt you, and carry what wouldn't."</div>`;
    h += `<div class="stat"><div><span class="l">Premiums a year</span><span class="v">${money(g.totalPremiums())}</span></div><div><span class="l">Claims paid to you</span><span class="v">${money(paid)}</span></div><div><span class="l">Your loss ratio</span><span class="v">${prem > 0 ? pct(paid / prem) : 'n/a'}</span></div></div>`;
    h += `<p class="cap">The loss ratio is claims paid to you divided by premiums you have paid. Over many years an insurer needs it well under 100% to cover its own costs.</p>`;
    if (M > 1.04) h += `<div class="note" style="color:var(--ink)">Hard market: after recent disasters, insurers are charging about <b>${pct(M - 1)} more</b> than normal. It eases over the coming months.</div>`;
    const n = g.policyMonthsLeft();
    h += `<h3>Your policies</h3><p>Policies run July to June and are paid upfront. Changes mid-year are charged or refunded for the ${plural(n, 'month')} left.</p><div class="list">`;
    for (const k of ['property', 'liability', 'workers', 'machinery', 'livestock']) {
      const P = I.pol[k], d = POLICIES[k]; if (!P || !d) continue;
      const q = g.quote(k), comp = d.compulsory;
      const e = k === 'property' ? g.eal('property') + (P.flood ? g.eal('flood') : 0) : g.eal(k);
      const insured = k === 'workers' ? null : k === 'property' ? g.insuredLoss('property', P.excess, P.sum) + (P.flood ? g.insuredLoss('flood', P.excess, P.sum) : 0) : g.insuredLoss(k, P.excess ?? (k === 'liability' ? 1000 : 0));
      const recent = P.claims.filter(t => S.t - t < 36).length;
      h += `<div class="item pol" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><div class="t">${d.name}</div><div class="s">${comp ? 'Compulsory' : P.on ? 'Insured' : 'Not insured'}</div></div><div style="text-align:right"><div class="x">${money(q)}</div><div class="s">a year</div></div></div>
        <div class="s" style="margin:6px 0 2px"><b style="color:var(--ink);font-weight:600">Covers</b> ${d.covers}</div><div class="s"><b style="color:var(--ink);font-weight:600">Excludes</b> ${d.excludes}</div>
        ${k === 'workers' ? `<div class="s" style="margin-top:6px">Priced at 3% of wages${S.staff.training ? ', less 20% for your safety plan' : ''}${recent ? `, plus ${recent * 25}% for recent injuries` : ''}.</div>` : `<div class="rows" style="margin-top:6px"><div class="row"><span class="k">Expected yearly loss if uninsured</span><span class="x">${money(e)}</span></div><div class="row"><span class="k">Expected payout by the insurer</span><span class="x">${money(insured)}</span></div></div>`}
        ${d.excess ? `<label class="fld">Excess per claim (the part you pay first)</label><div class="seg" style="margin-bottom:4px">${d.excess.map(x => `<button data-act="polEx" data-k="${k}" data-v="${x}" aria-pressed="${P.excess === x}">${money(x)}<small>${money(g.quote(k, { excess: x }))} a year</small></button>`).join('')}</div>` : ''}
        ${k === 'property' ? `<label class="fld">Sum insured <b id="sumVal">${pct(P.sum)}</b></label><input type="range" min="0.5" max="1" step="0.1" value="${P.sum}" data-in="polSum" aria-label="Sum insured"><div class="s">The homestead, quarters, sheds, yards, tanks and fences would cost about ${money(g.propertyRV())} to replace. ${P.sum < 1 ? `Insuring ${pct(P.sum)} means the insurer pays only ${pct(P.sum)} of any loss.` : 'Fully insured.'}</div>
          <div class="btns" style="margin:8px 0 0"><button class="btn small" data-act="polFlood">${P.flood ? 'Remove flood extension' : `Add flood extension (+${money(g.quote('property', { flood: true }) - g.quote('property', { flood: false }))} a year)`}</button></div>` : ''}
        ${['property', 'machinery', 'livestock'].includes(k) && P.on ? `<div class="s" style="margin-top:6px">${P.ncb ? `${plural(P.ncb, 'claim-free year')}: ${P.ncb * 10}% no-claims discount.` : 'No no-claims discount yet.'}${recent ? ` ${plural(recent, 'claim')} in the last three years loads the premium ${recent * 20}%.` : ''}</div>` : ''}
        ${comp ? '' : `<div class="btns" style="margin:10px 0 0"><button class="btn small ${P.on ? '' : 'primary'}" data-act="pol" data-k="${k}" data-v="${P.on ? 0 : 1}">${P.on ? 'Cancel cover (10% fee)' : `Take out cover (${money(q * n / 12)} now)`}</button></div>`}</div>`;
    }
    h += `</div>`;
    h += `<h3>Wet-season rainfall cover</h3>`;
    if (I.rain) {
      const inSeason = WET_MONTHS.includes(m) || m === 3, ws = wetSeason(S.climate.station, m);
      h += `<div class="note">You hold cover paying <b>${money(I.rain.tick)}</b> for every millimetre the district gauge falls short of ${I.rain.strike} mm between November and March, up to ${money(I.rain.tick * I.rain.limit)}. ${inSeason && ws.months ? `So far the district gauge has recorded ${n0(ws.total)} mm.` : 'The season starts in November.'} It settles in April.</div>`;
    } else if (g.rainWindow()) {
      const tick = this.draft.rainTick || 5000, qr = g.rainQuote(tick);
      h += `<p>Nobody insures grass, but you can insure the rain that grows it. This cover pays a fixed amount for every millimetre the district weather station falls short of ${qr.strike} mm from November to March. No assessor and no paperwork, but it follows the district gauge, not your paddocks. That gap is called basis risk.</p><div class="seg">${[2500, 5000, 10000].map(x => `<button data-act="rainTick" data-v="${x}" aria-pressed="${tick === x}">${money(x)} a mm<small>up to ${money(g.rainQuote(x).max)}</small></button>`).join('')}</div>
        <div class="rows"><div class="row"><span class="k">Expected payout, given the Bureau outlook</span><span class="x">${money(qr.eal)}</span></div><div class="row"><span class="k">Premium</span><span class="x">${money(qr.premium)}</span></div></div><div class="btns"><button class="btn primary" data-act="rainBuy">Buy rainfall cover</button></div><p class="cap">The price moves with the outlook. Once a poor wet looks likely, the premium rises to match, so cover is cheapest before anyone knows.</p>`;
    } else h += `<p>On sale in September and October for the coming wet. It pays if the district gauge records less than 300 mm from November to March, and settles in April.</p>`;
    const cover = key => { const P = I.pol, yes = ['Covered', 'ok'], no = ['Not covered', 'no']; return ({ property: P.property.on ? yes : no, flood: P.property.on && P.property.flood ? yes : ['Excluded', 'no'], drought: I.rain ? ['Rain cover held', 'part'] : ['Not covered', 'no'], machinery: P.machinery.on ? yes : no, livestock: P.livestock.on ? yes : no, trade: ['Not insurable', 'no'], workers: ['Compulsory cover', 'ok'], liability: P.liability.on ? yes : no })[key] || no; };
    h += `<h3>Risk register</h3><p>Every chance event on the station, with the odds the game uses.</p><div class="list">${PERILS.map(([nm, when, p, loss, key]) => { const [c, cl] = cover(key); return `<div class="risk"><div><b>${nm}</b><span>${when}. ${p}.</span><span>Typical loss: ${loss}.</span></div><span class="cov ${cl}">${c}</span></div>`; }).join('')}</div>`;
    if (I.log.length) h += `<h3>Claims history</h3><div class="rows">${I.log.slice(0, 10).map(c => `<div class="row"><span class="k">${g.label(c.t)}: ${esc(c.title)}</span><span class="x">${c.lodged ? `claimed ${money(c.payout)}` : c.covered ? `paid yourself, ${money(c.amount)}` : `uninsured, ${money(c.amount)}`}</span></div>`).join('')}</div>`;
    this.g.learnAll(['risk-register', 'premium-pricing', 'loss-ratio']);
    return ['Insurance', 'Leanne Ho, Territory Rural Insurance Brokers', h];
  }
  runClaims(next) { const q = this.g.S.ins.queue; if (!q.length) return next(); this.claimCard(q[0], () => this.runClaims(next)); }

  // ---------- Homestead ----------
  tab_homestead() {
    const g = this.g, S = g.S, got = Object.keys(S.ach).length, total = Object.keys(ACHIEVEMENTS).length;
    S.visited.homestead = S.t;
    const spent = g.bal('xYard') + S.ledger.years.reduce((s, y) => s + (y.is.X.find(x => x[0] === 'Homestead and yard upgrades')?.[1] || 0), 0);
    const chron = ensureStory(S).chron.slice().reverse(), showAll = this.open.__chron;
    let h = `<h3>The station's story <span style="font:italic .82rem var(--f-serif);color:var(--p-ink3)">since ${g.label(0)}</span></h3>`;
    h += chron.length ? `<div class="chron">${chron.slice(0, showAll ? 160 : 8).map(e => `<div class="e ${e.kind}"><div class="d">${g.label(e.t)}</div><div class="h">${esc(e.h)}</div>${e.b ? `<div class="b">${esc(e.b)}</div>` : ''}</div>`).join('')}</div>${chron.length > 8 ? `<div class="btns"><button class="btn small" data-act="alm" data-id="__chron">${showAll ? 'Show fewer' : `Show all ${chron.length}`}</button></div>` : ''}` : `<p class="cap">The story starts when you do. Failed wets, musters, deals and setbacks are written here as they happen.</p>`;
    h += `<h3>Upgrades and achievements</h3><p>Upgrades are purely for looks. Achievements unlock them, and you pay for them as discretionary spending, straight off profit.</p>`;
    h += `<div class="stat"><div><span class="l">Achievements</span><span class="v">${got} of ${total}</span></div><div><span class="l">Spent on upgrades</span><span class="v">${money(spent)}</span></div></div><div class="btns"><button class="btn small" data-act="look">Look at the homestead</button></div><div class="list">`;
    for (const c of COSMETICS) {
      const unlocked = S.ach[c.ach] !== undefined, [an, ad] = ACHIEVEMENTS[c.ach], cost = c.cost * S.macro.costIdx;
      h += `<div class="item" style="grid-template-columns:minmax(0,1fr)${unlocked ? '' : ';opacity:.72'}"><div style="display:flex;justify-content:space-between;gap:10px"><div class="t">${c.name}</div><div class="s">${unlocked ? (cost ? money(cost) + (c.options ? ' each change' : '') : 'Free') : 'Locked'}</div></div><div class="s" style="margin:3px 0 6px">${c.desc}</div>`;
      if (!unlocked) { const [a, b] = g.achProgress(c.ach) || [0, 1]; h += `<div class="s">Unlock with <b style="color:var(--ink)">${an}</b>: ${ad}</div><div class="meter"><i class="g" style="width:${Math.min(100, a / b * 100)}%"></i></div>`; }
      else if (c.options) h += `<div class="seg" style="margin:4px 0 0">${c.options.map(o => `<button data-act="cos" data-id="${c.id}" data-v="${o[0]}" aria-pressed="${S.cos.active[c.id] === o[0]}"><span class="sw" style="background:${o[2]}${o[3] ? `;box-shadow:inset 0 -6px 0 ${o[3]}` : ''}"></span>${o[1]}</button>`).join('')}</div>`;
      else h += `<div class="btns" style="margin:4px 0 0"><button class="btn small ${S.cos.active[c.id] ? '' : 'primary'}" data-act="cos" data-id="${c.id}">${S.cos.active[c.id] ? 'Remove' : S.cos.owned[c.id] ? 'Put it back' : cost ? `Install for ${money(cost)}` : 'Install'}</button></div>`;
      h += `</div>`;
    }
    h += `</div>`;
    return ['Homestead', "The station's story, upgrades and achievements", h];
  }

  // ---------- Toasts and concepts ----------
  toast(html, warn) {
    const t = document.createElement('div'); t.className = 'toast panel'; if (warn) t.classList.add('warn'); t.innerHTML = html;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), warn ? 5200 : 3200);
  }
  flushConcepts() {
    for (const id of this.g.takeNewAch()) if (ACHIEVEMENTS[id]) this.toast(`<span>Achievement</span><b>${ACHIEVEMENTS[id][0]}</b><span>New upgrade in Homestead</span>`);
    const n = this.g.takeNewConcepts().filter(id => CONCEPTS[id]); n.slice(0, 3).forEach(id => this.toast(`<span>New in your almanac</span><b>${CONCEPTS[id][1]}</b>`)); if (n.length > 3) this.toast(`<span>and ${plural(n.length - 3, 'more concept')}</span>`);
  }
  // A concept explained under its chip, on the card it was clicked on. Clicking the chip again folds it away.
  conceptNote(chip, id) {
    const box = chip.closest('.concepts'), c = CONCEPTS[id]; if (!box || !c) return;
    const old = box.querySelector('.concept-note'), same = old && old.dataset.id === id;
    if (old) old.remove();
    box.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (same) return;
    const n = document.createElement('div'); n.className = 'concept-note'; n.dataset.id = id; n.setAttribute('role', 'note');
    n.innerHTML = `<b>${c[1]}</b><p>${c[2]}</p><p class="here">${c[3]}</p>${this.g.S.concepts[id] !== undefined ? '<p class="kept">It is in your almanac, under ' + c[0] + '.</p>' : ''}`;
    box.appendChild(n); chip.setAttribute('aria-expanded', 'true'); this.open[id] = true;
    n.scrollIntoView({ block: 'nearest' });
  }
  conceptChips(ids, fresh = []) { return (ids || []).filter(id => CONCEPTS[id]).map(id => `<button class="chip ${fresh.includes(id) ? 'new' : ''}" data-act="concept" data-id="${id}" aria-expanded="false">${CONCEPTS[id][1]}</button>`).join(''); }

  // ---------- Modals ----------
  showModal(html, { esc: escFn } = {}) { $('#card').innerHTML = html; $('#modal').classList.remove('hidden'); this.modalEsc = escFn || null; const f = $('#card').querySelector('button'); f && f.focus({ preventScroll: true }); $('#card').scrollTop = 0; }
  hideModal() { if (!$('#modal').classList.contains('hidden')) this.quietT = performance.now(); $('#modal').classList.add('hidden'); this.onChoice = null; this.onNext = null; this.modalEsc = null; }
  menu() {
    const g = this.g, on = g.S.tut && g.S.tut.on;
    const item = (v, b, sub) => `<button class="choice" data-act="menuAct" data-v="${v}"><b>${b}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
    this.showModal(`<div class="from">${esc(g.S.farmName)}</div><h1>${g.label()}</h1><div class="body">${g.linked ? 'This station is part of the OzBot economy.' : `${plural(g.monthsLeft, 'month')} to go.`} ${g.linked ? 'It is saved with your OzBot game.' : 'The game saves after every month in this browser.'}</div>
      <div class="choices">${item('resume', 'Back to the station')}${item('observe', 'Observe the station', 'Hide the interface and watch. Press C any time')}${item('help', 'How to play', "Marg's notes: the goal, the country, cattle, money, the seasons, the keys")}${item('tutorial', on ? 'Turn off the tutorial' : 'Bring Marg back', on ? 'Marg stops walking you through things' : 'A quick tour of the screen')}${g.S.over ? item('end', 'See the final appraisal') : ''}${item('settings', 'Settings', 'Graphics, sound, text size, colours, captions, motion')}${g.linked ? item('title', 'Back to the map', 'A manager runs the station while you are away') : item('title', 'Return to the title screen', 'Your station is saved. Load another from there') + item('reset', 'Delete this station', 'Removes this station and its earlier months. Other saved stations stay')}</div>`, { esc: () => this.hideModal() });
  }
  // How to play: Marg's notes (js/howto.js), with the controls on the last page.
  help(next) { openHowTo(sheet, { story: false, done: next }); }
}
installScenes(UI);

// ---------- Charts (single series each; values in text inks) ----------
// Charts sit on paper: earth-red series, charcoal markers, pencil-weight rules.
const GOLD = '#9A5236', GALAH = '#2F3F52', GRID = 'rgba(43,40,34,.12)', AX = 'rgba(43,40,34,.4)', INK = '#2B2822';
function niceTicks(min, max, n = 4) { const span = max - min || 1, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => span / s <= n) || mag * 10; const out = []; for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v); return out; }
function spark(W, vals) {
  const H = 30; if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), ys = v => 3 + (1 - (v - lo) / ((hi - lo) || 1)) * (H - 6), xs = i => 2 + i / (vals.length - 1) * (W - 6), d = hi < 20 ? 2 : 0;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Last ${vals.length} months, range ${lo.toFixed(d)} to ${hi.toFixed(d)}"><title>Range ${lo.toFixed(d)} to ${hi.toFixed(d)} over ${vals.length} months</title><path d="${vals.map((v, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join('')}" fill="none" stroke="${GOLD}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${xs(vals.length - 1)}" cy="${ys(vals[vals.length - 1])}" r="2.6" fill="${GOLD}"/></svg>`;
}
function lineChart(W, H, pts, fmt, lab, zero) {
  if (pts.length < 2) return '<p class="cap">The chart fills in as the months go by.</p>';
  const L = 58, R = 10, T = 10, B = 24, xs0 = pts[0][0], xs1 = pts[pts.length - 1][0], xs = x => L + (x - xs0) / ((xs1 - xs0) || 1) * (W - L - R);
  let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])); if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } const pad = (hi - lo) * 0.08 || Math.abs(hi) * 0.02 || 1; lo -= pad; hi += pad;
  const ys = y => T + (1 - (y - lo) / (hi - lo)) * (H - T - B), ticks = niceTicks(lo, hi, 3);
  const id = 'lc' + Math.random().toString(36).slice(2, 7);
  setTimeout(() => { const s = document.getElementById(id); if (!s) return; const tip = s.querySelector('.tip'); const tipAt = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; const p = pts.reduce((a, q) => Math.abs(xs(q[0]) - x) < Math.abs(xs(a[0]) - x) ? q : a, pts[0]); tip.style.display = ''; tip.setAttribute('transform', `translate(${xs(p[0])},0)`); tip.querySelector('circle').setAttribute('cy', ys(p[1])); const tx = xs(p[0]) > W - 140 ? -8 : 8, t = tip.querySelector('text'); t.setAttribute('x', tx); t.setAttribute('text-anchor', tx < 0 ? 'end' : 'start'); t.textContent = `${lab(p[0])}: ${fmt(p[1])}`; }; s.addEventListener('pointermove', tipAt); s.addEventListener('pointerdown', tipAt); s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.style.display = 'none'; }); }, 0);
  return `<svg id="${id}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="History chart">${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="${Math.abs(t) < 1e-6 ? AX : GRID}"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
    <text x="${L}" y="${H - 6}">${lab(xs0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${lab(xs1)}</text>
    <path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${xs(p[0]).toFixed(1)},${ys(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/>
    <g class="tip" style="display:none" pointer-events="none"><line y1="${T}" y2="${H - B}" stroke="${AX}"/><circle r="4" fill="${INK}"/><text y="${T + 12}" style="fill:${INK}"></text></g><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
}
// The Darwin price by calendar month, as a percentage above or below the yearly average, with this month marked.
function seasonBars(W, vals, now) {
  const H = 130, L = 40, R = 6, T = 12, B = 22, n = vals.length, bw = (W - L - R) / n, lo = Math.min(...vals) - 0.02, hi = Math.max(...vals) + 0.02, ys = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const shut = [11, 0, 1, 2];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Usual Darwin price by month">${[0.95, 1, 1.05].map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="${t === 1 ? AX : GRID}"/><text x="${L - 5}" y="${ys(t) + 4}" text-anchor="end">${t === 1 ? 'Average' : (t > 1 ? '+' : '−') + Math.round(Math.abs(t - 1) * 100) + '%'}</text>`).join('')}
    ${vals.map((v, i) => { const y0 = ys(1), y1 = ys(v), off = shut.includes(i); return `<rect x="${(L + i * bw + 2).toFixed(1)}" y="${Math.min(y0, y1).toFixed(1)}" width="${Math.max(1, bw - 4).toFixed(1)}" height="${Math.max(off ? 0 : 1.5, Math.abs(y1 - y0)).toFixed(1)}" fill="${i === now ? GOLD : GALAH}" fill-opacity="${i === now ? 1 : 0.7}"><title>${MONTHS[i]}: ${off ? 'roads cut, no cattle move' : (v >= 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + '% against the average'}</title></rect>${off ? `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${ys(1) - 5}" text-anchor="middle" style="font-size:9px">cut</text>` : ''}<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle"${i === now ? ` style="font-weight:700;fill:${INK}"` : ''}>${MONTHS[i][0]}</text>`; }).join('')}</svg>`;
}
