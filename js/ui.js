// Interface: HUD, dock, drawer tabs, paddock labels, charts, month reports and event cards.
import { farmMapSVG } from './farm-map.js';
import { CROPS, GRAINS, PADDOCKS, STAFF, CASUAL_WAGE, INVEST, CONCEPTS, CATS, MONTHS, MONTHS_LONG, SEASON, RAIN_MEAN, POLICIES, PERILS, COSMETICS, ACHIEVEMENTS } from './data.js';
import { annuity, npv, irr, HARVEST_MONTH } from './sim.js';
import { EVENTS } from './events.js';
import * as Art from './assets.js';
import { installScenes } from './scenes.js';
import { glyph, stateColour, legendHtml } from './a11y.js';
import { openHowTo } from './howto.js';
import { sheet } from './title.js';
import { CAST, INST, stageOf, speakerOf, portraitHtml, plateHtml, sealSvg, standing, standingPips, standingText, standingTier, afterEvent, ensure as ensureStory, seasonKey, moodFor } from './narrative.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function money(n) { const a = Math.abs(n), s = n < -0.5 ? '−' : ''; if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`; if (a >= 1e5) return `${s}$${Math.round(a / 1e3)}k`; if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(1)}k`; return `${s}$${Math.round(a).toLocaleString('en-AU')}`; }
const full = n => (n < -0.5 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-AU');
const signed = n => (n > 0.5 ? '+' : '') + money(n);
const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
const cls = n => (n < -0.5 ? 'neg' : n > 0.5 ? 'pos' : '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const monthsBetween = (a, b) => b - a;

const ICONS = {
  paddocks: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  flock: '<path d="M6.5 15.5a3 3 0 0 1-.4-5.9 3.6 3.6 0 0 1 6.6-2.1 3 3 0 0 1 4.8 2.4 2.9 2.9 0 0 1-.9 5.6z"/><path d="M8.5 15.5V19M14.5 15.5V19M17.5 10.2l3-1.2"/>',
  markets: '<path d="M4 19V5M4 19h16"/><path d="M7 15l3.5-4 3 2.5L19 7"/>',
  finance: '<path d="M3 9.5L12 4l9 5.5M5 10v7.5M9.5 10v7.5M14.5 10v7.5M19 10v7.5M3 20h18"/>',
  ledger: '<path d="M6 3.5h11.5v17H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M8.5 8h6M8.5 11.5h6M8.5 15h4"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.3"/><path d="M15.8 14a4.6 4.6 0 0 1 4.9 5"/>',
  business: '<path d="M3.5 10h17l-1.6-5H5.1z"/><path d="M5 10v9.5h14V10M10 19.5v-5h4v5"/>',
  almanac: '<path d="M12 6.5c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5V20.5"/>',
  insurance: '<path d="M12 3.5l7.5 3v5.5c0 4.6-3.2 7.6-7.5 8.5-4.3-.9-7.5-3.9-7.5-8.5V6.5z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  homestead: '<path d="M3 11l9-6.5 9 6.5"/><path d="M5 10v10h14V10M3 13h18"/><path d="M10 20v-5h4v5"/>',
  weather: '<path d="M6.5 17.5a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2 3.4 3.4 0 0 1-.6 6.8z"/><path d="M8 20.5l.8-1.6M12 20.5l.8-1.6M16 20.5l.8-1.6"/>',
  district: '<path d="M4 20V9l4-3 4 3v11M12 20v-7l4-3 4 3v7M3 20h18"/><path d="M7 13h2M7 16h2"/>',
  news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v9a2 2 0 0 1-2 2M7 8.5h7M7 12h7M7 15.5h4"/>',
};
const TABS = [['paddocks', 'Paddocks'], ['flock', 'Sheep'], ['weather', 'Weather'], ['markets', 'Markets'], ['finance', 'Finance'], ['insurance', 'Insurance'], ['ledger', 'Ledger'], ['people', 'People'], ['business', 'Business'], ['homestead', 'Homestead'], ['district', 'District'], ['news', 'News'], ['almanac', 'Almanac']];
const KICKER = { paddocks: 'Survey of holdings', flock: 'Stock register', weather: 'Meteorological record', markets: 'Commodity bulletin', finance: 'Rural Bank, Yarran branch', insurance: 'Policy dossier', ledger: 'General ledger', people: 'Personnel and community', business: 'Capital works', homestead: 'The homestead', district: 'Yarran and the neighbours', news: 'The Yarran Valley Advocate', almanac: "The Farmer's Almanac" };
const SEP_AFTER = { weather: 1, ledger: 1, homestead: 1 };
const listOf = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const CAL = { 2: 'Bureau outlook. Rainfall cover on sale', 3: 'Winter sowing opens. Unsold lambs sold as hoggets', 4: 'Bureau update. Last month for rainfall cover', 5: 'Last winter sowing month. Financial year ends 30 June', 6: 'Insurance renews. Award wages rise', 7: 'Lambing', 8: 'Shearing and the wool sale', 9: 'Barley and canola harvest. Sorghum sowing opens', 10: 'Wheat harvest', 11: 'Last sorghum sowing month. Bushfire season starts', 0: 'Bushfire season', 1: 'Older ewes culled. Bushfire season' };
const UNIT = { wool: '/kg', lamb: '/head' };

export class UI {
  constructor(game, world, hooks) {
    this.g = game; this.w = world; this.hooks = hooks;
    this.tab = null; this.sel = null; this.lt = 'is'; this.ly = null; this.open = {};
    this.draft = { crop: null, n: null, ins: 'none', fwdCrop: 'wheat', fwdT: 300, loan: 250000, yrs: 10 };
    this.charts = {}; this.queue = []; this.busy = false;
    this.build();
  }
  monthName(m) { return MONTHS_LONG[m]; }
  setGame(g) { this.g = g; this.sel = null; this.tab = null; this.closeDrawer(); this.buildLabels(); this.refresh(); }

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
      if (e.code === 'Space' && !this.busy && $('#modal').classList.contains('hidden') && !this.encOpenNow() && !$('#title').offsetParent && !document.body.classList.contains('observing') && !document.querySelector('.t-sheet') && !(e.target.closest?.('button, a, summary, [role="button"], [role="tab"]') && e.target.matches(':focus-visible') && e.target.id !== 'advance')) { e.preventDefault(); this.hooks.advance(); }
      if (/^[1-4]$/.test(e.key) && (this.encOpenNow() || !$('#modal').classList.contains('hidden')) && this.onChoice) { const b = document.querySelector(`#encounter:not(.hidden) .choice[data-i="${+e.key - 1}"], #modal:not(.hidden) .choice[data-i="${+e.key - 1}"]`); if (b) { e.preventDefault(); b.click(); } return; }
      if (e.code === 'Enter' && this.encOpenNow() && this.onNext && !e.target.closest('button')) { e.preventDefault(); this.onNext(); return; }
      if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden') && this.modalEsc) this.modalEsc(); else this.closeDrawer(); }
    });
    window.addEventListener('resize', () => this.drawCharts());
    this.buildLabels();
  }

  // ---------- HUD ----------
  refresh() {
    const g = this.g, S = g.S, M = S.macro;
    $('#farmName').textContent = S.farmName;
    const lastRain = S.climate.rain[S.climate.rain.length - 1] ?? 0, prevMean = RAIN_MEAN[(g.moy() + 11) % 12], wet = lastRain / Math.max(1, prevMean);
    const wx = globalThis.__kdWeather;
    const sky = wx && wx.kind === 'dust' ? ['cloud', 'Dust on the wind'] : wx && wx.kind === 'storm' ? ['rain', 'Storms about'] : S.mods.drought > S.t ? ['sun', 'Drought declared'] : wet > 1.5 ? ['rain', 'Wet month'] : wet < 0.4 ? ['sun', 'Dry month'] : ['cloud', `${lastRain} mm last month`];
    const SKY = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', cloud: '<path d="M6.5 18a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2A3.4 3.4 0 0 1 17 18z"/>', rain: '<path d="M6.5 15a4 4 0 0 1-.4-8 6 6 0 0 1 11.5 1.2A3.4 3.4 0 0 1 17 15z"/><path d="M8 18.5l-.8 2M12 18.5l-.8 2M16 18.5l-.8 2"/>' };
    $('#date').innerHTML = `<b>${MONTHS_LONG[g.moy()]} ${g.year()}</b><span>${SEASON[g.moy()]}, ${g.S.saga ? (g.S.t < 12 ? 'your first year home' : g.S.t < 24 ? 'your second year home' : 'home for good') : (g.linked ? 'part of the national economy' : `${plural(g.monthsLeft, 'month')} to go`)}</span><span class="sky"><svg viewBox="0 0 24 24">${SKY[sky[0]]}</svg>${sky[1]}</span>`;
    const r6 = S.climate.rain.slice(-6), m6 = r6.map((_, i) => RAIN_MEAN[(g.moy() - r6.length + i + 12) % 12]);
    const rainPct = r6.reduce((a, b) => a + b, 0) / Math.max(1, m6.reduce((a, b) => a + b, 0));
    const cash = S.cash;
    $('#gauges').innerHTML = [
      ['finance', cash < 0 ? 'Overdraft' : 'Cash', money(Math.abs(cash)), cash < 0 ? 'neg' : ''],
      ['ledger', 'Net worth', money(g.netWorthMarket()), ''],
      ['finance', 'Cash rate', M.cash.toFixed(2) + '%', ''],
      ['markets', 'AUD', 'US' + M.fx.toFixed(3), ''],
      ['weather', '6-month rain', pct(rainPct), rainPct < 0.6 ? 'neg' : ''],
      ['weather', 'Dam', pct(S.climate.dam), S.climate.dam < 0.2 ? 'neg' : '', S.climate.dam],
    ].map(([t, l, v, c, bar]) => `<button class="gauge" data-act="tab" data-id="${t}"><div class="l">${l}</div><div class="v ${c}">${v}</div>${bar !== undefined ? `<span class="bar"><i style="width:${Math.round(bar * 100)}%"></i></span>` : ''}</button>`).join('');
    this.renderTodo();
    $('#advV').textContent = MONTHS_LONG[g.moy()];
    $('#advL').textContent = S.over ? 'The game is over' : 'Finish the month';
    $('#advance').disabled = S.over || this.busy;
    const n = S.news[0]; $('#ticker').innerHTML = `<span class="src">Rural Wire</span>${n ? esc(n.text) : 'Quiet week in the valley.'}`;
    this.updateLabelText();
    if (this.tab) this.render();
  }
  hint() {
    const g = this.g, S = g.S, m = g.moy();
    const unsown = g.active().filter(p => !p.crop && !p.order && p.use !== 'pasture');
    const win = Object.keys(CROPS).filter(c => g.canSow(c));
    const ready = S.paddocks.filter(p => p.crop && p.crop.stage + 1 / CROPS[p.crop.type].grow >= 0.999 && p.crop.sownT < S.t);
    if (S.over) return 'Your five years are up. Open the menu to see the appraisal or start again.';
    if (S.t === 0) return '<b>Red Gum</b> has sorghum nearly ready to harvest. Click it on the map. Winter sowing opens next month, so check the <b>Seasonal outlook</b> after you finish March.';
    if (win.length && unsown.length) return `Sowing window open for ${win.map(c => CROPS[c].name.toLowerCase()).join(', ')}. <b>${plural(unsown.length, 'paddock')}</b> unsown: click one on the map to plan it.`;
    if (ready.length) return `Harvest this month: <b>${ready.map(p => g.meta(p.id).name).join(', ')}</b>. Choose to store or sell in <b>Markets</b>, and think about forward contracts.`;
    if (S.cash < 0) return `You are <b>${money(-S.cash)}</b> into your overdraft at ${(S.macro.cash + 4.25).toFixed(2)}%. Harvest and lamb sales bring the cash back.`;
    if (m === 6) return 'Lambing starts in August. Extra hands or shelter improve survival in a cold snap.';
    if (S.flock.lambs > 0 && [10, 11, 0, 1, 2].includes(m)) return `${S.flock.lambs.toLocaleString()} lambs are growing. Sell them in <b>Sheep</b> when the price suits, or keep them until April.`;
    return 'Plan the month, then press <b>Finish the month</b> to see how it plays out.';
  }

  // ---------- Paddock labels ----------
  buildLabels() {
    $('#labels').innerHTML = PADDOCKS.map(p => `<button class="pl" data-act="pad" data-id="${p.id}" id="pl-${p.id}"><b>${esc(p.name)}</b><span></span></button>`).join('');
    this.updateLabelText();
  }
  // A paddock's state as [words, colour, key]. The key picks its shape (a11y.js), so the state never rests
  // on colour alone; the colour follows the colour-blind setting.
  padStatus(p) {
    const s = this.padStatus0(p); s[1] = stateColour(s[2], s[1]); return s;
  }
  padStatus0(p) {
    const farmed = p.owned || p.leased;
    if (!farmed) return ['Neighbour, for now', '#8b8f86', 'neighbour'];
    if (p.crop) { const cr = CROPS[p.crop.type], left = Math.max(0, Math.round((1 - p.crop.stage) * cr.grow)); return [`${cr.name}, ${left ? left + ' mo to harvest' : 'ready'}`, cr.colour, p.crop.type]; }
    if (p.order?.kind === 'sow') return [`Sowing ${CROPS[p.order.crop].name.toLowerCase()}`, CROPS[p.order.crop].colour, 'sow-' + p.order.crop];
    if (p.order?.kind === 'pasture') return ['Sowing pasture', '#7f9a48', 'sow-pasture'];
    if (p.use === 'pasture') return [p.estab > 0 ? 'New pasture' : 'Pasture', '#7f9a48', 'pasture'];
    return p.sinceHarvest < 9 ? ['Stubble', '#b49a64', 'stubble'] : ['Fallow', '#b49a64', 'fallow'];
  }
  updateLabelText() {
    for (const p of this.g.S.paddocks) { const el = document.getElementById('pl-' + p.id); if (!el) continue; const [t, c, k] = this.padStatus(p); el.querySelector('span').innerHTML = `${glyph(k, c)}${esc(t)}`; el.setAttribute('aria-label', `${el.querySelector('b').textContent}: ${t}`); el.classList.toggle('sel', this.sel === p.id); }
  }
  placeLabels() {
    if (!this.w) return; const far = this.w.camera.position.distanceTo(this.w.controls.target) > 720;
    for (const id in this.w.pads) {
      const el = document.getElementById('pl-' + id); if (!el) continue;
      const v = this.w.pads[id].center.clone(); v.y += 8; const p = this.w.project(v);
      if (!p.vis || this.hideLabels) { el.style.display = 'none'; continue; }
      el.style.display = ''; el.style.left = p.x.toFixed(1) + 'px'; el.style.top = p.y.toFixed(1) + 'px'; el.classList.toggle('far', far);
    }
  }

  // ---------- Drawer ----------
  openTab(id) {
    if (this.tab === id && !$('#drawer').classList.contains('closed') && !(id === 'paddocks' && this.sel)) { this.closeDrawer(); return; }
    this.tab = id; if (id !== 'paddocks') { this.sel = null; this.w.select(null); }
    this.g.S.visited[id] = this.g.S.t;
    $('#drawer').classList.remove('closed');
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    this.render(true);
    this.coach && this.coach.notify('tab', id);
  }
  closeDrawer() { this.tab = null; $('#drawer').classList.add('closed'); document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', 'false')); if (this.sel) { this.sel = null; this.w.select(null); this.updateLabelText(); } }
  selectPaddock(id) {
    if (!id) return;
    this.sel = id; this.w.select(id); this.w.focus(id, 300);
    const p = this.g.pad(id); this.draft.crop = null; this.draft.n = null; this.draft.ins = 'none';
    if (!p.crop) { const opts = Object.keys(CROPS).filter(c => this.g.canSow(c)); if (opts.length) { this.draft.crop = opts.reduce((a, b) => this.g.gm(p, a, this.g.optimalN(p, a)) >= this.g.gm(p, b, this.g.optimalN(p, b)) ? a : b); } }
    this.tab = 'paddocks'; $('#drawer').classList.remove('closed');
    document.querySelectorAll('#dock button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === 'paddocks'));
    this.updateLabelText(); this.render(true);
    this.coach && this.coach.notify('pad', id);
  }
  render(top) {
    const body = $('#dBody'), st = top ? 0 : body.scrollTop;
    this.charts = {};
    const [title, sub, html] = this['tab_' + this.tab]();
    $('#dTitle').textContent = title; $('#dSub').innerHTML = sub || '';
    $('#drawer').dataset.doc = this.tab; $('#dKick').textContent = KICKER[this.tab] || '';
    body.innerHTML = html; body.scrollTop = st;
    this.drawCharts(); Art.hydrate(body);
  }
  part(id, html) { const el = document.getElementById(id); if (el) { el.innerHTML = html; this.drawCharts(); } }
  drawCharts() { for (const id in this.charts) { const el = document.getElementById(id); if (el) { const w = Math.max(240, el.clientWidth || 360); el.innerHTML = this.charts[id](w); } } }

  // ---------- Paddocks ----------
  tab_paddocks() {
    const g = this.g;
    if (this.sel) return this.paddockDetail(g.pad(this.sel));
    const items = g.S.paddocks.map(p => { const m = g.meta(p.id), [st, c, k] = this.padStatus(p); return `<button class="item" data-act="pad" data-id="${p.id}"><div><div class="t">${esc(m.name)} <span class="s">${m.ha} ha</span></div><div class="s st-row">${glyph(k, c)}${esc(st)}</div></div><div class="x" title="Soil health">${(p.owned || p.leased) ? Math.round(p.soil) : ''}<div class="s" style="font:12px var(--body)">${(p.owned || p.leased) ? 'soil' : ''}</div></div></button>`; }).join('');
    const ha = g.farmedHa(), crop = g.croppedHa();
    const map = farmMapSVG({ S: g.S, CROPS, meta: id => g.meta(id), status: p => this.padStatus(p), saga: g.S.saga });
    return ['Paddocks', `${ha.toLocaleString()} ha farmed, ${crop.toLocaleString()} ha cropping country`, `<figure class="farm-map-wrap">${map}<figcaption class="cap">Choose a paddock on the plan to see it and plan it. Hatching and the shape by each name show what is in the ground; the bar under each name is soil health.</figcaption>${legendHtml(CROPS, k => ({ ...Object.fromEntries(Object.entries(CROPS).map(([id, c]) => [id, c.colour])), 'sow-wheat': CROPS.wheat.colour, pasture: '#7f9a48', stubble: '#b49a64', fallow: '#b49a64', neighbour: '#8b8f86' })[k])}</figure><details class="fm-register"><summary>Register of paddocks</summary><div class="list">${items}</div></details><p class="cap">Soil health is out of 100. It rises under pasture and falls with continuous cropping. It never appears on the balance sheet, but it drives every yield.</p>`];
  }
  paddockDetail(p) {
    const g = this.g, m = g.meta(p.id), farmed = p.owned || p.leased;
    const sub = `${m.ha} ha, ${m.soilType.toLowerCase()}${m.frostProne ? ', low frosty ground' : ''}`;
    let h = `<div class="btns" style="margin-top:0"><button class="btn small" data-act="back">All paddocks</button></div>`;
    if (!farmed) return [m.name, sub, h + `<p>The Kellys run this block next door. It isn't yours to farm, at least not yet.</p>`];
    h += `<div class="stat"><div><span class="l">Soil health</span><span class="v">${Math.round(p.soil)}</span></div><div><span class="l">Yield potential</span><span class="v">${Math.round(m.fert * 100)}%</span></div><div><span class="l">Stored moisture</span><span class="v">${Math.round(p.crop ? p.crop.moist0 : p.moisture)} mm</span></div></div>`;
    h += `<p>Recent history: ${p.last.length ? p.last.slice(0, 3).map(c => CROPS[c]?.name || 'Pasture').join(', then ') : 'long-term pasture'}.</p>`;
    if (p.crop) {
      const c = p.crop, cr = CROPS[c.type], est = g.estYieldNow(p), price = g.price(c.type, HARVEST_MONTH[c.type]);
      h += `<h3>${cr.name} in the ground</h3><div class="meter"><i class="g" style="width:${c.stage * 100}%"></i></div><p>${est.left ? `About ${plural(est.left, 'month')} to harvest.` : 'Ready to harvest this month.'} ${c.delayed ? 'Waiting on the harvest contractor.' : ''}</p>`;
      h += `<div class="rows">${[
        ['Sown', g.label(Math.max(0, c.sownT))], ['Nitrogen applied', `${c.n} kg/ha`], ['Insurance', { none: 'None', hail: 'Hail only', mpci: 'Multi-peril, 70% cover' }[c.ins]],
        ['Water so far (rain + stored)', `${Math.round(c.rain + c.moist0)} of ${cr.water} mm`], ['Expected yield now', `${est.y.toFixed(2)} t/ha`],
        ['At today\'s harvest bid', money(est.y * m.ha * price)],
      ].map(([k, v]) => `<div class="row"><span class="k">${k}</span><span class="x">${v}</span></div>`).join('')}</div>`;
      if (c.frostLoss) h += `<div class="note">Frost cost this crop about <b>${pct(c.frostLoss)}</b> of its yield. The money spent sowing it is a sunk cost: only future costs and income matter now.</div>`;
      if (c.hail) h += `<div class="note">Hail damage: about <b>${pct(c.hail)}</b> of the crop. ${c.ins === 'none' ? 'It was uninsured.' : 'Your insurance will assess the claim at harvest.'}</div>`;
      h += `<p class="cap">Yield estimate assumes average rain from here, adjusted for the Bureau's outlook.</p>`;
      return [m.name, sub, h];
    }
    if (p.order) {
      h += `<div class="note">Planned for this month: <b>${p.order.kind === 'sow' ? `sow ${CROPS[p.order.crop].name.toLowerCase()} at ${p.order.n} kg N/ha${p.order.ins !== 'none' ? ', insured' : ''}` : p.order.kind === 'pasture' ? 'sow down to pasture' : 'leave fallow'}</b>. It happens when you finish the month.</div><div class="btns"><button class="btn" data-act="cancelOrder">Cancel this plan</button></div>`;
      return [m.name, sub, h];
    }
    const opts = Object.keys(CROPS);
    const any = opts.some(c => g.canSow(c));
    if (p.use === 'pasture') h += `<div class="note">This paddock is under pasture, grazing your flock. Cropping it gives a 10% yield boost from the nitrogen the pasture built up, but takes feed away from the sheep.</div>`;
    if (any) {
      if (!this.draft.crop || !g.canSow(this.draft.crop)) this.draft.crop = opts.find(c => g.canSow(c));
      const c = this.draft.crop; if (this.draft.n === null) this.draft.n = Math.min(120, g.optimalN(p, c));
      h += `<h3>Plan a crop</h3><div class="seg">${opts.map(k => { const ok = g.canSow(k), cr = CROPS[k]; return `<button data-act="crop" data-c="${k}" aria-pressed="${k === c}" ${ok ? '' : 'disabled'}>${cr.name}<small>${ok ? money(g.gm(p, k, g.optimalN(p, k))) + '/ha' : cr.sow.map(x => MONTHS[x]).filter((_, i, a) => i === 0 || i === a.length - 1).join('–')}</small></button>`; }).join('')}</div>`;
      h += `<label class="fld">Nitrogen fertiliser <b id="nVal">${this.draft.n} kg/ha</b></label><input type="range" min="0" max="160" step="5" value="${this.draft.n}" data-in="n" aria-label="Nitrogen rate">`;
      h += `<div id="sowCalc">${this.sowCalc(p)}</div>`;
      h += `<label class="fld">Crop insurance</label><div class="seg" id="insSeg">${this.insSeg(p)}</div>`;
      h += `<div class="btns"><button class="btn primary" data-act="sow">Sow ${CROPS[c].name.toLowerCase()} this month</button></div>`;
    } else h += `<div class="note">Nothing can be sown in ${MONTHS_LONG[g.moy()]}. Winter crops (wheat, barley, canola) go in from April to June, and sorghum from October to December. Fallow paddocks store rain as soil moisture for the next crop.</div>`;
    if (p.use !== 'pasture') h += `<h3>Or rest it</h3><p>Pasture rebuilds soil health and feeds sheep. Establishing it costs ${money(165 * m.ha * g.S.macro.costIdx)}.</p><div class="btns"><button class="btn" data-act="pasture">Sow to pasture</button></div>`;
    return [m.name, sub, h];
  }
  insSeg(p) {
    const g = this.g, c = this.draft.crop, n = this.draft.n;
    return [['none', 'None', 'Carry the risk'], ['hail', 'Hail', money(g.insPremium(p, c, n, 'hail'))], ['mpci', 'Multi-peril', money(g.insPremium(p, c, n, 'mpci'))]].map(([k, l, s]) => `<button data-act="ins" data-v="${k}" aria-pressed="${this.draft.ins === k}">${l}<small>${s}</small></button>`).join('');
  }
  sowCalc(p) {
    const g = this.g, c = this.draft.crop, n = this.draft.n, m = g.meta(p.id), W = g.ensoW();
    const y = g.expYield(p, c, n, W), pr = g.price(c, HARVEST_MONTH[c]), seed = g.cropCost(c), fert = n * g.nPrice() * (g.S.own.precision ? 0.94 : 1), hv = g.harvestCostHa();
    const gm = y * pr - seed - fert - hv, be = g.breakEvenYield(c, n);
    const y10 = g.expYield(p, c, Math.max(0, n - 10), W), mr = (y - y10) * pr, mc = Math.min(10, n) * g.nPrice();
    const best = g.optimalN(p, c), agro = g.S.staff.agronomist;
    const rot = g.rotF(p, c);
    const pts = []; for (let k = 0; k <= 160; k += 5) pts.push([k, g.gm(p, c, k, W), g.expYield(p, c, k, W)]);
    this.charts.nChart = w => nChart(w, pts, n, agro ? best : null);
    return `<div class="fig" id="nChart" aria-label="Gross margin per hectare against nitrogen rate"></div>
      <p class="cap">Gross margin per hectare at each nitrogen rate, at today's harvest bid${g.S.climate.forecast ? ' and the Bureau\'s outlook' : ''}. ${agro ? `Priya, your agronomist, marks the best rate: <b style="color:var(--ink)">${best} kg</b>.` : 'An agronomist would mark the profit-maximising rate.'}</p>
      <div class="note">${n > 0 ? `The last 10 kg of nitrogen adds <b>${(y - y10).toFixed(3)} t/ha</b>, worth <b>$${mr.toFixed(0)}</b>, and costs <b>$${mc.toFixed(0)}</b>. ${mr > mc ? 'Still worth adding more.' : 'It no longer pays for itself.'}` : 'With no nitrogen the crop relies on what the soil can supply.'}</div>
      <div class="rows">
        <div class="row"><span class="k">Expected yield</span><span class="x">${y.toFixed(2)} t/ha</span></div>
        <div class="row"><span class="k">Harvest bid (${MONTHS[HARVEST_MONTH[c]]})</span><span class="x">$${pr.toFixed(0)}/t</span></div>
        <div class="row"><span class="k">Seed, chemicals, fuel</span><span class="x">−$${seed.toFixed(0)}/ha</span></div>
        <div class="row"><span class="k">Nitrogen</span><span class="x">−$${fert.toFixed(0)}/ha</span></div>
        <div class="row"><span class="k">${g.S.own.header ? 'Header running costs' : 'Contract harvesting'}</span><span class="x">−$${hv.toFixed(0)}/ha</span></div>
        <div class="row total"><span class="k">Gross margin</span><span class="x ${cls(gm)}">$${gm.toFixed(0)}/ha, ${money(gm * m.ha)}</span></div>
        <div class="row"><span class="k">Break-even yield</span><span class="x">${be.toFixed(2)} t/ha</span></div>
        <div class="row"><span class="k">Cash needed to sow</span><span class="x">${money((seed + fert) * m.ha)}</span></div>
      </div>
      ${rot > 1.01 ? `<p class="cap">Rotation bonus: +${pct(rot - 1)} yield after ${p.use === 'pasture' ? 'pasture' : CROPS[p.last[0]]?.name.toLowerCase()}.</p>` : rot < 0.99 ? `<p class="cap" style="color:var(--red)">Rotation penalty: ${pct(rot - 1)} yield from disease carry-over.</p>` : ''}`;
  }

  // ---------- Sheep ----------
  tab_flock() {
    const g = this.g, f = g.S.flock, pn = g.pastureNow(), ratio = pn.cap / Math.max(1, pn.demand);
    const lc = g.S.mods.lambContract && g.S.mods.lambContract.until > g.S.t;
    let h = `<div class="stat"><div><span class="l">Breeding ewes</span><span class="v">${f.ewes.toLocaleString()}</span></div><div><span class="l">Lambs</span><span class="v">${f.lambs.toLocaleString()}</span></div><div><span class="l">Flock fair value</span><span class="v">${money(g.flockValue())}</span></div></div>`;
    h += `<h3>Feed this month</h3><div class="meter"><i class="${ratio < 0.8 ? 'r' : 'g'}" style="width:${Math.min(100, ratio * 100)}%"></i></div><p>Pasture and stubble can carry about <b style="color:var(--ink)">${Math.round(pn.cap).toLocaleString()}</b> dry sheep equivalents (DSE). The flock needs ${Math.round(pn.demand).toLocaleString()}. ${ratio < 1 ? `The shortfall is hand-fed${g.S.silo.barley.t > 0 ? ', using your own stored barley first' : ' with bought grain and hay'}.` : 'There is enough feed.'}</p>`;
    h += `<h3>Prices</h3><div class="rows">
      <div class="row"><span class="k">Breeding ewe</span><span class="x">$${g.ewePrice().toFixed(0)}/head</span></div>
      <div class="row"><span class="k">Lamb, at the saleyards</span><span class="x">$${g.lambPrice().toFixed(0)}/head${f.lambs ? `, yours worth $${(g.lambSalePrice() * g.ageFactor()).toFixed(0)} now` : ''}</span></div>
      <div class="row"><span class="k">Wool, greasy</span><span class="x">$${g.woolPrice().toFixed(2)}/kg${f.mulesFree ? ' (non-mulesed premium)' : ''}</span></div></div>`;
    if (lc) h += `<div class="note">Your Coreway contract pays <b>$${g.S.mods.lambContract.price.toFixed(0)}</b> a head until ${g.label(g.S.mods.lambContract.until)}, whatever the saleyards do.</div>`;
    h += `<h3>Trade</h3><p>Buy or sell ewes at the saleyards. Agents and freight take about 4% each way.</p>`;
    h += `<div class="btns">${[100, 250, 500].map(n => `<button class="btn small" data-act="buyEwes" data-n="${n}">Buy ${n} (${money(n * g.ewePrice() * 1.04)})</button>`).join('')}</div>`;
    h += `<div class="btns">${[100, 250, 500].map(n => `<button class="btn small" data-act="sellEwes" data-n="${n}" ${f.ewes < n + 200 ? 'disabled' : ''}>Sell ${n}</button>`).join('')}</div>`;
    if (f.lambs > 0) h += `<div class="btns">${[0.25, 0.5, 1].map(k => `<button class="btn small" data-act="sellLambs" data-k="${k}" ${f.lambAge < 3 ? 'disabled' : ''}>Sell ${k === 1 ? 'all' : pct(k)} of lambs</button>`).join('')}</div>${f.lambAge < 3 ? '<p class="cap">Lambs are too young to sell until November.</p>' : ''}`;
    h += `<h3>Flock size target</h3><label class="fld">Keep enough ewe lambs to hold the flock at <b id="tgtVal">${f.target.toLocaleString()} ewes</b></label><input type="range" min="600" max="3200" step="50" value="${f.target}" data-in="target" aria-label="Flock target">`;
    h += `<p class="cap">Each April, ewe lambs are kept as replacements up to this target and the rest are sold. Keeping lambs means less cash now and more ewes, wool and lambs later.</p>`;
    h += `<div class="note">The sheep year: rams join the ewes in March, lambs arrive in August, shearing is in September, older ewes are culled each February, and unsold lambs go to market in April.</div>`;
    return ['Sheep', `Merino flock, ${f.mulesFree ? 'non-mulesed' : 'mulesed'}`, h];
  }

  // ---------- Markets ----------
  tab_markets() {
    const g = this.g, S = g.S, H = S.hist;
    const series = k => H.slice(-24).map(x => x[k]);
    const rows = ['wheat', 'barley', 'canola', 'sorghum', 'wool', 'lamb'].map(k => {
      const now = k === 'wool' ? g.woolPrice() : k === 'lamb' ? g.lambPrice() : g.price(k), s = series(k), prev = s.length > 3 ? s[s.length - 4] : now;
      const ch = (now - prev) / prev;
      this.charts['sp-' + k] = w => spark(Math.min(w, 110), s.concat([now]));
      return `<div class="row" style="grid-template-columns:minmax(0,1fr) 90px auto;align-items:center"><span class="k" style="color:var(--ink)">${k[0].toUpperCase() + k.slice(1)}<br><span style="color:var(--muted);font-size:12.5px">${GRAINS.includes(k) ? `Harvest bid $${g.forwardPrice(k).toFixed(0)}` : k === 'wool' ? 'Sold at shearing' : 'Saleyards'}</span></span><span class="fig" id="sp-${k}" style="margin:0"></span><span class="x"><b style="font:700 18px var(--display)">$${now.toFixed(k === 'wool' ? 2 : 0)}</b>${UNIT[k] || '/t'}<br><span class="${cls(ch * 1000)}" style="font-size:12.5px">${ch >= 0 ? '+' : '−'}${pct(Math.abs(ch), 1)} on 3 mo</span></span></div>`;
    }).join('');
    const w = g.usd('wheat'), fx = S.macro.fx;
    let h = `<div class="rows">${rows}</div>`;
    h += `<div class="note">How the wheat price is built: US$${w.toFixed(0)} world price ÷ ${fx.toFixed(3)} exchange rate = A$${(w / fx).toFixed(0)}, less $32 freight to port${g.basis('wheat') ? `, less $${g.basis('wheat')} harvest-time discount` : ''} = <b>$${g.price('wheat').toFixed(0)}/t</b> at your gate. You can't change any of it.</div>`;
    const used = GRAINS.reduce((s, c) => s + S.silo[c].t, 0);
    h += `<h3>Storage</h3><div class="meter"><i style="width:${used / S.silo.cap * 100}%"></i></div><p>${Math.round(used).toLocaleString()} of ${S.silo.cap.toLocaleString()} t in the silos. Holding grain costs $1.50/t a month and pays only if prices rise by more than that.</p>`;
    h += `<div class="list">${GRAINS.map(c => { const s = S.silo[c], v = s.t * (g.price(c) + s.prem); return `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="t">${CROPS[c].name}</div><div class="s">${s.t > 0 ? `${Math.round(s.t).toLocaleString()} t, worth ${money(v)} (in books at ${money(s.v)})` : 'None stored'}</div></div><div class="seg" style="margin:0;flex:0 0 auto">${['store', 'sell'].map(k => `<button data-act="policy" data-c="${c}" data-v="${k}" aria-pressed="${S.harvestPolicy[c] === k}" style="min-height:34px;padding:4px 9px">${k === 'store' ? 'Store' : 'Sell'} at harvest</button>`).join('')}</div></div>${s.t > 0 ? `<div class="btns" style="margin:8px 0 0">${[0.25, 0.5, 1].map(k => `<button class="btn small" data-act="sellGrain" data-c="${c}" data-k="${k}">Sell ${k === 1 ? 'all' : pct(k)}</button>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
    h += `<h3>Forward contracts</h3><p>Fix a price now for grain you'll deliver at harvest. You trade away upside to protect against a fall, and you must deliver the tonnes even if your crop fails.</p>`;
    if (S.forwards.length) h += `<div class="list">${S.forwards.map(f => `<div class="item"><div><div class="t">${Math.round(f.t).toLocaleString()} t ${f.crop}</div><div class="s">Deliver ${g.label(f.due)}, agreed ${g.label(f.made)}</div></div><div class="x">$${f.price.toFixed(0)}/t</div></div>`).join('')}</div>`;
    const fc = this.draft.fwdCrop;
    h += `<div class="seg" style="margin-top:12px">${GRAINS.map(c => `<button data-act="fwdCrop" data-c="${c}" aria-pressed="${c === fc}">${CROPS[c].name}<small>$${g.forwardPrice(c).toFixed(0)}</small></button>`).join('')}</div>`;
    h += `<label class="fld">Tonnes to lock in <b id="fwdVal">${this.draft.fwdT.toLocaleString()} t</b></label><input type="range" min="50" max="2500" step="50" value="${this.draft.fwdT}" data-in="fwdT" aria-label="Tonnes"><div id="fwdCalc">${this.fwdCalc()}</div>`;
    h += `<div class="btns"><button class="btn primary" data-act="fwdLock">Lock in this contract</button></div>`;
    return ['Markets', 'Farm-gate prices, after freight', h];
  }
  fwdCalc() {
    const g = this.g, c = this.draft.fwdCrop, t = this.draft.fwdT, exp = g.expectedTonnes(c), already = g.S.forwards.filter(f => f.crop === c).reduce((s, f) => s + f.t, 0);
    const due = g.nextHarvestT(c);
    return `<div class="rows"><div class="row"><span class="k">Price, delivered ${g.label(due)}</span><span class="x">$${g.forwardPrice(c).toFixed(0)}/t, ${money(t * g.forwardPrice(c))}</span></div>
      <div class="row"><span class="k">Your expected ${c} harvest</span><span class="x">${exp > 0 ? Math.round(exp).toLocaleString() + ' t' : 'None planned yet'}</span></div>
      <div class="row"><span class="k">Already contracted</span><span class="x">${Math.round(already).toLocaleString()} t</span></div></div>
      ${t + already > exp * 0.7 ? `<div class="note" style="color:var(--ink)">That is ${exp > 0 ? pct((t + already) / exp) + ' of' : 'more than'} your expected crop. Growers rarely hedge more than half to two-thirds, because a short crop leaves you buying grain to fill the contract.</div>` : ''}`;
  }

  // ---------- Finance ----------
  tab_finance() {
    const g = this.g, S = g.S, M = S.macro, chk = g.bankCheck(0);
    let h = `<div class="stat"><div><span class="l">${S.cash < 0 ? 'Overdrawn' : 'Cash at bank'}</span><span class="v ${S.cash < 0 ? 'neg' : ''}">${money(Math.abs(S.cash))}</span></div><div><span class="l">Overdraft headroom</span><span class="v">${money(S.odLimit + Math.min(0, S.cash))}</span></div><div><span class="l">Bank debt</span><span class="v">${money(g.totalDebt())}</span></div></div>`;
    h += `<div class="meter"><i class="${S.cash < 0 ? 'r' : 'b'}" style="width:${Math.min(100, Math.max(0, -S.cash) / S.odLimit * 100)}%"></i></div><p>Overdraft used: ${money(Math.max(0, -S.cash))} of a ${money(S.odLimit)} limit, at ${(M.cash + 4.25).toFixed(2)}%. Spending past the limit forces the bank to sell your grain and stock.</p>`;
    h += `<h3>What the bank watches</h3>${[
      ['Equity ratio', chk.eqr, 'at least 50%', chk.okE, Math.min(1, chk.eqr)], ['Debt to land value', chk.lvr, 'no more than 60%', chk.okL, Math.min(1, chk.lvr)],
    ].map(([l, v, t, ok, w]) => `<div class="row"><span class="k">${l} <span style="color:var(--faint)">(${t})</span></span><span class="x ${ok ? '' : 'neg'}">${pct(v)}</span></div>`).join('')}<div class="row"><span class="k">Interest cover <span style="color:var(--faint)">(at least 1.5 times)</span></span><span class="x ${chk.okI ? '' : 'neg'}">${chk.ic === null ? 'After 12 months' : chk.ic.toFixed(1) + '×'}</span></div>`;
    h += `<p class="cap">Equity ratio uses land at market value (${money(g.landMarket())}), not the ${money(g.bal('land'))} it cost.</p>`;
    h += `<h3>Loans</h3><div class="list">${S.loans.map(l => { const r = g.loanRate(l), i = l.bal * r / 1200, pmt = annuity(l.bal, r, l.months); return `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="t">${esc(l.name)}</div><div class="s">${r.toFixed(2)}%${l.fixed && l.fixed.until < 9000 ? ` fixed until ${g.label(l.fixed.until)}` : ''}, ${plural(l.months, 'month')} left</div></div><div class="x">${money(l.bal)}</div></div><div class="s" style="margin-top:4px">Next payment ${full(pmt)}: ${full(i)} interest (an expense) and ${full(pmt - i)} principal (not an expense).</div><div class="btns" style="margin:8px 0 0">${[50000, 100000].map(a => `<button class="btn small" data-act="repay" data-id="${l.id}" data-a="${a}" ${S.cash + S.odLimit < a ? 'disabled' : ''}>Repay extra ${money(a)}</button>`).join('')}</div></div>`; }).join('') || '<p>No loans. Debt-free.</p>'}</div>`;
    h += `<h3>Borrow</h3><label class="fld">Amount <b id="loanVal">${money(this.draft.loan)}</b></label><input type="range" min="50000" max="1500000" step="25000" value="${this.draft.loan}" data-in="loan" aria-label="Loan amount">`;
    h += `<div class="seg">${[5, 10, 15].map(y => `<button data-act="loanTerm" data-y="${y}" aria-pressed="${this.draft.yrs === y}">${y} years</button>`).join('')}</div><div id="loanCalc">${this.loanCalc()}</div><div class="btns"><button class="btn primary" data-act="loanApply">Apply to Rural Bank</button></div>`;
    const avail = g.fmdAvailable();
    h += `<h3>Farm Management Deposits</h3><p>Put pre-tax income aside in good years: each dollar deposited cuts this year's taxable income, and it is taxed when you take it out in a bad year. Deposits must stay 12 months unless the district is in drought. Earns ${(M.cash - 0.8).toFixed(2)}%.</p>`;
    h += `<div class="rows"><div class="row"><span class="k">Balance</span><span class="x">${full(S.fmd)}</span></div><div class="row"><span class="k">Available to withdraw</span><span class="x">${full(Math.min(avail, S.fmd))}</span></div></div>`;
    h += `<div class="btns">${[50000, 100000, 250000].map(a => `<button class="btn small" data-act="fmdIn" data-a="${a}" ${S.cash < a ? 'disabled' : ''}>Deposit ${money(a)}</button>`).join('')}${avail > 1 ? `<button class="btn small" data-act="fmdOut">Withdraw ${money(Math.min(avail, S.fmd))}</button>` : ''}</div>`;
    h += `<h3>Insurance</h3><p>Premiums run about ${money(g.totalPremiums())} a year, paid upfront each July and expensed monthly. Policies, claims and the risk register are in their own tab.</p><div class="btns"><button class="btn small" data-act="tab" data-id="insurance">Open Insurance</button></div>`;
    h += `<h3>The economy</h3><div class="rows"><div class="row"><span class="k">Reserve Bank cash rate</span><span class="x">${M.cash.toFixed(2)}%</span></div><div class="row"><span class="k">Inflation</span><span class="x">${M.infl.toFixed(1)}%</span></div><div class="row"><span class="k">AUD/USD</span><span class="x">${M.fx.toFixed(3)}</span></div><div class="row"><span class="k">Consumer confidence</span><span class="x">${M.conf.toFixed(0)}</span></div><div class="row"><span class="k">District land value</span><span class="x">$${M.landIdx.toFixed(0)}/ha</span></div></div>`;
    if (S.investor) h += `<div class="note">Harrow Family Office takes <b>20%</b> of after-tax profit each September.</div>`;
    return ['Finance', 'Rural Bank, account manager Diane Kowalski', h];
  }
  loanCalc() {
    const g = this.g, a = this.draft.loan, n = this.draft.yrs * 12, r = g.S.macro.cash + 2.9, pmt = annuity(a, r, n), chk = g.bankCheck(a, a);
    return `<div class="rows"><div class="row"><span class="k">Rate (cash rate + 2.9%)</span><span class="x">${r.toFixed(2)}%</span></div><div class="row"><span class="k">Monthly repayment</span><span class="x">${full(pmt)}</span></div><div class="row"><span class="k">Total interest over the term</span><span class="x">${money(pmt * n - a)}</span></div></div>
      <p class="cap">Repayment = P × r ÷ (1 − (1 + r)<sup>−n</sup>), with r the monthly rate and n the number of months.</p>
      <p class="cap ${chk.ok ? '' : 'neg'}">${chk.ok ? 'This passes the bank\'s tests.' : 'The bank would decline: ' + [!chk.okE && 'equity ratio too low', !chk.okL && 'too much debt against land', !chk.okI && 'interest cover too thin'].filter(Boolean).join(', ') + '.'}</p>`;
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
      h += `<p class="cap">Accrual basis. Grain counts as income at fair value when harvested; storing and selling later adds a marketing gain or loss. Lambs add value as they are born and grow. The financial year runs July to June.</p>`;
    } else if (t === 'bs') {
      const bs = yr ? yr.bs : g.balanceSheet();
      const sec = (n, a) => `<tr class="h"><td>${n}</td><td></td></tr>` + a.map(([k, v]) => `<tr><td>${k}</td><td>${full(v)}</td></tr>`).join('');
      const s = a => a.reduce((x, y) => x + y[1], 0);
      h += `<table class="fin">${sec('Current assets', bs.ca)}<tr class="t"><td>Total current assets</td><td>${full(s(bs.ca))}</td></tr>${sec('Non-current assets', bs.nca)}<tr class="t"><td>Total non-current assets</td><td>${full(s(bs.nca))}</td></tr><tr class="gt"><td>Total assets</td><td>${full(bs.ta)}</td></tr>
        ${sec('Liabilities', bs.cl.concat(bs.ncl))}<tr class="gt"><td>Total liabilities</td><td>${full(bs.tl)}</td></tr><tr class="gt"><td>Net assets</td><td>${full(bs.ta - bs.tl)}</td></tr>
        ${sec('Equity', bs.eq)}<tr class="gt"><td>Total equity</td><td>${full(bs.te)}</td></tr></table>`;
      if (!yr) h += `<div class="note">Assets − liabilities = equity, to the cent: ${full(bs.ta)} − ${full(bs.tl)} = <b>${full(bs.ta - bs.tl)}</b>. At market value your land is worth ${money(g.landMarket())}, so your real net worth is about <b>${money(g.netWorthMarket())}</b>.</div>`;
    } else if (t === 'cf') {
      const cf = yr ? yr.cf : g.cashFlow();
      const sec = (n, a, tot) => `<tr class="h"><td>${n}</td><td></td></tr>${a.map(([k, v]) => `<tr><td>${k}</td><td class="${cls(v)}">${full(v)}</td></tr>`).join('') || '<tr><td>None</td><td>$0</td></tr>'}<tr class="t"><td>Net ${n.toLowerCase()}</td><td class="${cls(tot)}">${full(tot)}</td></tr>`;
      h += `<table class="fin">${sec('Operating activities', cf.op, cf.opT)}${sec('Investing activities', cf.inv, cf.invT)}${sec('Financing activities', cf.fin, cf.finT)}<tr class="gt"><td>Net change in cash</td><td class="${cls(cf.opT + cf.invT + cf.finT)}">${full(cf.opT + cf.invT + cf.finT)}</td></tr></table>`;
      h += `<p class="cap">Compare operating cash flow with net profit: the gap is fair-value gains, unsold grain, depreciation and timing.</p>`;
    } else if (t === 'jr') {
      const J = L.journal.slice(-45).reverse();
      h += `<p>Every transaction, posted as debits and credits. The latest ${J.length} entries.</p>` + J.map(e => `<div class="jr"><div class="d"><span>${g.label(e.t)}</span>${esc(e.d)}</div>${e.l.filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => b[1] - a[1]).map(([a, v]) => `<div class="ln ${v < 0 ? 'cr' : ''}"><span>${v < 0 ? 'Cr ' : 'Dr '}${this.acctName(a)}</span><span>${v > 0 ? full(v) : ''}</span><span>${v < 0 ? full(-v) : ''}</span></div>`).join('')}</div>`).join('');
    } else {
      const r = g.ratios(), H = g.S.hist;
      h += `<div class="stat"><div><span class="l">Return on assets</span><span class="v">${pct(L.prev ? L.prev.ratios.roa : r.roa, 1)}</span></div><div><span class="l">Return on equity</span><span class="v">${pct(L.prev ? L.prev.ratios.roe : r.roe, 1)}</span></div><div><span class="l">Equity ratio</span><span class="v">${pct(r.eqr)}</span></div></div>`;
      h += `<p class="cap">${L.prev ? `Returns are for ${L.prev.fy}.` : 'Returns are this year to date until the first year closes.'} Assets at market value.</p>`;
      this.charts.nwChart = w => lineChart(w, 150, H.map(x => [x.t, x.nw]), v => money(v), t => g.label(t));
      this.charts.cashChart = w => lineChart(w, 130, H.map(x => [x.t, x.cash]), v => money(v), t => g.label(t), true);
      h += `<h3>Net worth at market value</h3><div class="fig" id="nwChart"></div><h3>Cash at bank</h3><div class="fig" id="cashChart"></div><p class="cap">Below zero means you are using the overdraft.</p>`;
    }
    return ['Ledger', `${esc(g.S.farmName)} Pty Ltd, general purpose accounts`, h];
  }
  acctName(a) { return ({ cash: 'Cash at bank', fmd: 'Farm Management Deposits', grain: 'Grain inventory', livestock: 'Livestock', growing: 'Growing crops', prepaid: 'Prepaid insurance', xLoss: 'Losses', xYard: 'Yard upgrades', mach: 'Machinery', accMach: 'Accum. depreciation', bld: 'Buildings', accBld: 'Accum. depreciation', land: 'Land', recv: 'Receivables', loans: 'Bank loans', taxPay: 'Tax payable', capital: 'Share capital', retained: 'Retained earnings', invEq: 'Investor capital' })[a] || ({ revCrop: 'Crop production', revMkt: 'Grain marketing', revWool: 'Wool sales', revStock: 'Livestock value change', revShop: 'Shop sales', revIns: 'Insurance recoveries', revInt: 'Interest received', revOther: 'Other income', revGrow: 'Growing crops at cost' })[a] || ({ xSeed: 'Seed, chem, fuel', xFert: 'Fertiliser', xContract: 'Contract harvesting', xWages: 'Wages', xIns: 'Insurance', xStock: 'Animal health, shearing', xFeed: 'Feed', xFreight: 'Storage', xShop: 'Shop COGS', xMkt: 'Marketing', xDep: 'Depreciation', xInt: 'Interest', xOver: 'Rates, power, admin', xRepairs: 'Repairs', xLease: 'Lease rent', xOther: 'Other costs', xWrite: 'Inventory write-down', xTax: 'Income tax' })[a] || a; }

  // ---------- People ----------
  tab_people() {
    const g = this.g, S = g.S, st = S.staff, lab = g.labourNow(), wi = S.macro.wageIdx;
    let h = `<h3>Workload this month</h3><div class="meter"><i class="${lab.need > lab.supply ? 'r' : 'g'}" style="width:${Math.min(100, lab.need / Math.max(lab.need, lab.supply) * 100)}%"></i><u style="left:${Math.min(100, lab.supply / Math.max(lab.need, lab.supply) * 100)}%"></u></div>`;
    h += `<p>The farm needs about <b style="color:var(--ink)">${lab.need.toFixed(1)}</b> people's work this month; you have <b style="color:var(--ink)">${lab.supply.toFixed(1)}</b>${st.casual ? ', including casuals' : ''}. ${lab.need > lab.supply ? 'Jobs will slip, staff will tire and accidents become more likely.' : 'The team can cope.'}</p>`;
    h += `<p class="cap">Busy months: April to June for sowing, August for lambing, September for shearing, and October to December for harvest if you run your own header.</p>`;
    const morale = `<div class="meter"><i class="${st.morale < 40 ? 'r' : 'g'}" style="width:${st.morale}%"></i></div>`;
    h += `<h3>Your team</h3><div class="list">
      <div class="item"><div><div class="t">You, the manager</div><div class="s">Director's salary $5,500 a month</div></div><div class="x">1.0</div></div>
      <div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:12px">${st.farmhand ? portraitHtml('tom', { size: 52, cls: 'mini' }) : ''}<div style="flex:1"><div class="t">${st.farmhand ? (st.farmhand === 1 ? 'Tom, farmhand' : `Tom and ${plural(st.farmhand - 1, 'other farmhand')}`) : 'No farmhands'}</div><div class="s">${full(STAFF.farmhand.wage * wi)} a month each, including super${st.injuredUntil >= S.t ? '. One is off injured.' : ''}</div></div><div class="x">${st.farmhand}</div></div>${st.farmhand ? `<div class="s" style="margin-top:6px">Morale ${Math.round(st.morale)}/100</div>${morale}` : ''}<div class="btns" style="margin:8px 0 0"><button class="btn small" data-act="hire" data-r="farmhand">Hire a farmhand</button>${st.farmhand ? '<button class="btn small" data-act="fire" data-r="farmhand">Make one redundant ($11k)</button>' : ''}</div></div>
      <div class="item"><div style="display:flex;gap:12px">${st.agronomist ? portraitHtml('priya', { size: 52, cls: 'mini' }) : ''}<div><div class="t">${st.agronomist ? 'Priya, agronomist on retainer' : 'Agronomist on retainer'}</div><div class="s">${STAFF.agronomist.note} ${full(STAFF.agronomist.wage)} a month.</div></div></div><button class="btn small" data-act="${st.agronomist ? 'fire' : 'hire'}" data-r="agronomist">${st.agronomist ? 'End it' : 'Hire'}</button></div>
      ${S.own.shop ? `<div class="item"><div style="display:flex;gap:12px">${st.manager ? portraitHtml('mel', { size: 52, cls: 'mini' }) : ''}<div><div class="t">${st.manager ? 'Mel, shop manager' : 'Shop manager'}</div><div class="s">${STAFF.manager.note} ${full(STAFF.manager.wage * wi)} a month${S.shop.incentive !== 'salary' ? `, plus ${S.shop.incentive === 'commission' ? '5% of sales' : '12% of shop profit'}` : ''}.</div></div></div><button class="btn small" data-act="${st.manager ? 'fire' : 'hire'}" data-r="manager">${st.manager ? 'Let go' : 'Hire'}</button></div>` : ''}
    </div>`;
    h += `<h3>Casuals for this month</h3><p>${full(CASUAL_WAGE * wi)} each, including the 25% casual loading. They only work the month you book them.</p><div class="seg">${[0, 1, 2, 3].map(n => `<button data-act="casual" data-n="${n}" aria-pressed="${st.casual === n}">${n}</button>`).join('')}</div>`;
    h += `<h3>Looking after people</h3><div class="btns"><button class="btn small" data-act="bonus" data-a="3000">Pay a $3,000 bonus</button><button class="btn small" data-act="training" ${st.training ? 'disabled' : ''}>${st.training ? 'Safety plan in place' : 'Safety and fatigue training ($6,500)'}</button></div>`;
    h += `<p class="cap">Reputation in the district: ${Math.round(S.rep)}/100. It shapes shop sales and how staff feel about working here.</p>`;
    const who = ['diane', 'sunil', 'leanne', 'marg', 'craig', 'fiona', 'gus', 'ray'].concat(st.farmhand ? ['tom'] : [], S.own.shop ? ['mel'] : [], st.agronomist ? ['priya'] : []);
    h += `<h3>The district</h3><p>The people you deal with. How they feel about you is shaped by how you have treated them; it colours the conversation, never the numbers.</p>`;
    h += who.map(id => { const c = CAST[id], v = standing(S, id); return `<div class="person">${portraitHtml(id, { size: 64 })}<div><div class="role">${esc(c.role)}${c.org && c.org !== 'Kurrajong Downs' ? ' · ' + esc(c.org) : ''}</div><div class="t">${esc(c.name)} ${id === 'marg' || id === 'priya' ? '' : standingPips(v)}</div><div class="s">${esc(c.blurb)}</div>${id === 'marg' || id === 'priya' ? '' : `<div class="s" style="font-style:italic;font-family:var(--f-serif)">${standingText(id, v)}</div>`}</div></div>`; }).join('');
    return ['People', 'Labour, wages and the district', h];
  }

  // ---------- Business ----------
  tab_business() {
    const g = this.g, S = g.S, rate = g.loanRate(S.loans.find(l => l.id === 'mortgage') || { margin: 2.9 });
    let h = `<p>Each investment shows its net present value (NPV) at your borrowing rate of ${rate.toFixed(2)}%. Positive means it should earn more than it costs to fund, if the assumptions hold.</p><div class="list">`;
    for (const inv of INVEST) {
      const cost = g.investCost(inv.id), ben = g.investBenefit(inv.id), v = npv(rate, cost, ben, inv.life), r = irr(cost, ben, inv.life), pb = ben > 0 ? cost / ben : Infinity;
      const owned = S.own[inv.id];
      h += `<div class="item" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px"><div class="t">${inv.name}</div><div class="x">${money(cost)}</div></div><div class="s" style="margin:3px 0 8px">${inv.desc}</div>
        ${owned ? '<div class="s" style="color:var(--gum)">Built and running.</div>' : `<div class="rows"><div class="row"><span class="k">Estimated benefit</span><span class="x">${money(ben)} a year for ${inv.life} years</span></div><div class="row"><span class="k">NPV</span><span class="x ${cls(v)}">${money(v)}</span></div><div class="row"><span class="k">IRR, payback</span><span class="x">${isFinite(r) && ben > 0 ? r.toFixed(1) + '%' : 'n/a'}, ${isFinite(pb) ? pb.toFixed(1) + ' years' : 'never'}</span></div></div><p class="cap">${inv.assume}</p><div class="btns" style="margin:4px 0 0"><button class="btn small" data-act="invest" data-id="${inv.id}" data-f="cash">Pay from cash</button><button class="btn small" data-act="invest" data-id="${inv.id}" data-f="loan">Borrow for it</button></div>`}</div>`;
    }
    h += `</div>`;
    if (S.own.shop) {
      const sh = S.shop, last = sh.hist[sh.hist.length - 1];
      h += `<h3>The farm shop</h3>${S.staff.manager ? '' : '<div class="note" style="color:var(--ink)">The shop is closed until you hire a shop manager in <b>People</b>.</div>'}`;
      h += `<div class="stat"><div><span class="l">Brand awareness</span><span class="v">${Math.round(sh.aware)}</span></div><div><span class="l">Last month</span><span class="v">${last ? last.q.toLocaleString() + ' bags' : 'Not open'}</span></div><div><span class="l">Mill capacity</span><span class="v">${sh.cap.toLocaleString()}</span></div></div>`;
      h += `<label class="fld">Price per 1 kg bag <b id="spVal">$${sh.price.toFixed(2)}</b></label><input type="range" min="3" max="12" step="0.25" value="${sh.price}" data-in="shopPrice" aria-label="Flour price">`;
      h += `<label class="fld">Marketing a month <b id="smVal">${full(sh.mkt)}</b></label><input type="range" min="0" max="8000" step="250" value="${sh.mkt}" data-in="shopMkt" aria-label="Marketing spend">`;
      h += `<div id="shopCalc">${this.shopCalc()}</div>`;
    }
    if (S.carbon) h += `<h3>Carbon project</h3><p>Registered ${g.label(S.carbon.since)}. Your soil carbon baseline is ${S.carbon.base.toFixed(1)}. Gains above it earn credits each June; losses must be repaid.</p>`;
    if (S.kellyLease) h += `<h3>${esc(g.pad('kelly').name)} lease</h3><p>${money(S.kellyLease.rent)} a year until ${g.label(S.kellyLease.until)}.</p>`;
    return ['Business', `Reputation ${Math.round(S.rep)}/100`, h];
  }
  shopCalc() {
    const g = this.g, sh = g.S.shop, H = sh.hist;
    const mc = 1.35 * g.S.macro.costIdx + 1.33 / 1000 * g.price('wheat') + sh.price * 0.015;
    this.charts.shopChart = w => scatter(w, H.map(x => [x.p, x.q]), sh.price);
    return `<div class="fig" id="shopChart"></div><p class="cap">Each dot is one month: your price against bags sold. Over time they trace your demand curve. Demand also moves with awareness, the season and the economy, so the dots scatter.</p>
      <div class="note">Each bag costs about <b>$${mc.toFixed(2)}</b> to make: milling and packaging, 1.33 kg of wheat at market value (its opportunity cost, even when it's your own), and card fees. If demand is elastic, the profit-maximising price is roughly cost × e ÷ (e − 1), where e is the elasticity.</div>`;
  }

  // ---------- Almanac ----------
  tab_almanac() {
    const g = this.g, got = g.S.concepts, n = Object.keys(got).length, total = Object.keys(CONCEPTS).length;
    let h = `<div class="meter"><i class="g" style="width:${n / total * 100}%"></i></div><p>You've met <b style="color:var(--ink)">${n} of ${total}</b> commerce concepts. Each one unlocks the first time it matters on your farm.</p><div class="btns"><button class="btn small" data-act="copyAlm">Copy my concepts as a recall list</button></div>`;
    for (const cat of CATS) {
      const ids = Object.keys(CONCEPTS).filter(k => CONCEPTS[k][0] === cat);
      const have = ids.filter(k => got[k] !== undefined).length;
      h += `<h3>${cat} <span style="color:var(--faint);font:500 14px var(--body)">${have}/${ids.length}</span></h3><div class="list">`;
      for (const id of ids) {
        const [, title, def, farm] = CONCEPTS[id], known = got[id] !== undefined, open = this.open[id];
        h += known ? `<button class="item" data-act="alm" data-id="${id}" style="grid-template-columns:minmax(0,1fr)" aria-expanded="${!!open}"><div class="t">${title}</div>${open ? `<div class="s" style="color:var(--ink);margin-top:4px">${def}</div><div class="s" style="margin-top:6px">${farm}</div><div class="s" style="margin-top:6px;color:var(--faint)">First met ${g.label(got[id])}</div>` : ''}</button>` : `<div class="item" style="grid-template-columns:minmax(0,1fr);opacity:.5"><div class="s">Not yet discovered</div></div>`;
      }
      h += `</div>`;
    }
    return ['Almanac', 'The commerce behind the farm', h];
  }

  // ---------- Actions ----------
  act(a, d, el) {
    const g = this.g; if (this.sound && a !== 'tab') this.sound.click(a === 'sow' || a === 'choice'); else if (this.sound) this.sound.click(false);
    let msg = null;
    switch (a) {
      case 'tab': return this.openTab(d.id);
      case 'pad': return this.selectPaddock(d.id);
      case 'back': this.sel = null; this.w.select(null); this.w.focus(null); this.updateLabelText(); break;
      case 'crop': this.draft.crop = d.c; this.draft.n = Math.min(120, g.optimalN(g.pad(this.sel), d.c)); break;
      case 'ins': this.draft.ins = d.v; this.part('insSeg', this.insSeg(g.pad(this.sel))); return;
      case 'sow': msg = g.orderSow(this.sel, this.draft.crop, this.draft.n, this.draft.ins); if (!msg) this.w.sync(g); break;
      case 'cancelOrder': g.cancelOrder(this.sel); this.w.sync(g); break;
      case 'pasture': msg = g.orderPasture(this.sel); break;
      case 'buyEwes': if (g.S.cash - +d.n * g.ewePrice() < -g.S.odLimit) msg = 'Not enough overdraft headroom.'; else g.buyEwes(+d.n); this.w.sync(g); break;
      case 'sellEwes': g.sellEwes(+d.n); this.w.sync(g); break;
      case 'sellLambs': g.sellLambs(Math.round(g.S.flock.lambs * +d.k)); this.w.sync(g); break;
      case 'sellGrain': { const amt = g.sellGrain(d.c, g.S.silo[d.c].t * +d.k); this.toast(`Sold ${d.c} for <b>${money(amt)}</b>`); break; }
      case 'policy': g.S.harvestPolicy[d.c] = d.v; if (d.v === 'store') g.learn('holding-costs'); else g.learn('seasonality'); break;
      case 'fwdCrop': this.draft.fwdCrop = d.c; break;
      case 'fwdLock': g.addForward(this.draft.fwdCrop, this.draft.fwdT); this.toast(`Contract locked: ${this.draft.fwdT} t ${this.draft.fwdCrop}`); break;
      case 'loanTerm': this.draft.yrs = +d.y; break;
      case 'loanApply': { const c = g.borrow(this.draft.loan, this.draft.yrs); if (!c.ok) msg = 'Diane declined the loan. ' + [!c.okE && 'Your equity ratio would fall too low.', !c.okL && 'Too much debt against your land.', !c.okI && 'Your interest cover is too thin.'].filter(Boolean).join(' '); else this.toast(`Loan approved: <b>${money(this.draft.loan)}</b>`); break; }
      case 'repay': g.repay(d.id, +d.a); break;
      case 'fmdIn': g.fmdDeposit(+d.a); break;
      case 'fmdOut': g.fmdWithdraw(Math.min(g.fmdAvailable(), g.S.fmd)); break;
      case 'pol': msg = g.setPolicy(d.k, d.v === '1'); break;
      case 'polEx': msg = g.setPolicyOpt(d.k, 'excess', +d.v); break;
      case 'polFlood': msg = g.setPolicyOpt('property', 'flood', !g.S.ins.pol.property.flood); break;
      case 'rainTick': this.draft.rainTick = +d.v; break;
      case 'rainBuy': msg = g.buyRain(this.draft.rainTick || 1000); if (!msg) this.toast('Rainfall cover bought for winter'); break;
      case 'cos': msg = g.buyCos(d.id, d.v); if (!msg) { this.w.sync(g); if (d.id === 'arch') this.w.focusPoint(2, 200, 120); else if (d.id === 'bales') this.w.focusPoint(38, -20, 120); else if (d.id === 'swing') this.w.focusPoint(-34, -22, 110); else this.w.focusPoint(-6, 12, 150); } break;
      case 'task': { const t = this.tasks()[+d.i]; if (!t) return; if (t.act === 'pad') return this.selectPaddock(t.id); return this.openTab(t.id); }
      case 'look': this.w.focusPoint(-6, 12, 150); return;
      case 'todoToggle': this.todoOpen = !this.todoOpen; return this.renderTodo();
      case 'hire': g.hire(d.r); break;
      case 'fire': g.fire(d.r); break;
      case 'casual': g.setCasual(+d.n); break;
      case 'bonus': g.payBonus(+d.a); break;
      case 'training': g.safetyTraining(); break;
      case 'invest': msg = g.invest(d.id, d.f); if (!msg) { this.w.sync(g); this.toast(`Built: <b>${INVEST.find(i => i.id === d.id).name}</b>`); } break;
      case 'lt': this.lt = d.v; break;
      case 'ly': this.ly = d.v === '' ? null : +d.v; break;
      case 'alm': this.open[d.id] = !this.open[d.id]; break;
      case 'concept': this.open[d.id] = true; this.hideModal(); this.openTab('almanac'); setTimeout(() => { const b = document.querySelector(`[data-act="alm"][data-id="${d.id}"]`); b && b.scrollIntoView({ block: 'center' }); }, 60); return;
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
    const g = this.g; this.coach && this.coach.notify('input', name);
    if (name === 'n') { this.draft.n = +v; $('#nVal').textContent = `${v} kg/ha`; this.part('sowCalc', this.sowCalc(g.pad(this.sel))); this.part('insSeg', this.insSeg(g.pad(this.sel))); }
    if (name === 'fwdT') { this.draft.fwdT = +v; $('#fwdVal').textContent = `${(+v).toLocaleString()} t`; this.part('fwdCalc', this.fwdCalc()); }
    if (name === 'loan') { this.draft.loan = +v; $('#loanVal').textContent = money(+v); this.part('loanCalc', this.loanCalc()); }
    if (name === 'polSum') { $('#sumVal').textContent = pct(+v); this.pendingSum = +v; clearTimeout(this.sumT); this.sumT = setTimeout(() => { g.setPolicyOpt('property', 'sum', this.pendingSum); this.hooks.changed(); this.refresh(); this.flushConcepts(); }, 350); }
    if (name === 'target') { g.S.flock.target = +v; $('#tgtVal').textContent = `${(+v).toLocaleString()} ewes`; }
    if (name === 'shopPrice' || name === 'shopMkt') {
      const sh = g.S.shop; g.setShop(name === 'shopPrice' ? +v : sh.price, name === 'shopMkt' ? +v : sh.mkt);
      $('#spVal').textContent = `$${sh.price.toFixed(2)}`; $('#smVal').textContent = full(sh.mkt); this.part('shopCalc', this.shopCalc()); this.flushConcepts();
    }
  }


  // ---------- Monthly to-do list ----------
  tasks() {
    const g = this.g, S = g.S, m = g.moy(), out = [], add = (due, text, act, id) => out.push({ due, text, act, id });
    if (S.over) return out;
    const unsown = g.active().filter(p => !p.crop && !p.order && p.use !== 'pasture'), win = Object.keys(CROPS).filter(c => g.canSow(c));
    if (win.length && unsown.length) {
      const closing = win.filter(c => !g.canSow(c, (m + 1) % 12)), last = closing.length === win.length, names = unsown.map(p => g.meta(p.id).name);
      add(last, last ? `Last month to sow ${listOf(names)}` : `Plan sowing for ${listOf(names)}${closing.length ? `. Last month for ${listOf(closing.map(c => CROPS[c].name.toLowerCase()))}` : ''}`, 'pad', unsown[0].id);
    }
    const bare = S.paddocks.filter(p => p.order?.kind === 'sow' && p.order.ins === 'none');
    if (bare.length) add(false, `${listOf(bare.map(p => g.meta(p.id).name))} ${bare.length > 1 ? 'are' : 'is'} planned with no crop insurance`, 'pad', bare[0].id);
    const lab = g.labourNow(); if (lab.need > lab.supply * 1.03) add(true, `Short of hands: ${lab.need.toFixed(1)} people's work needed, ${lab.supply.toFixed(1)} available. Book casuals`, 'tab', 'people');
    if (S.cash < 0 && S.cash + S.odLimit < 80000) add(true, `Only ${money(S.cash + S.odLimit)} of overdraft left. Sell grain or stock, or borrow`, 'tab', 'finance');
    const ready = S.paddocks.filter(p => p.crop && p.crop.sownT < S.t && p.crop.stage + 1 / CROPS[p.crop.type].grow >= 0.999);
    if (ready.length) add(false, `Harvest this month: ${listOf(ready.map(p => g.meta(p.id).name))}. Store or sell?`, 'tab', 'markets');
    for (const c of GRAINS) { const fw = S.forwards.filter(f => f.crop === c).reduce((s, f) => s + f.t, 0); if (fw > 0) { const exp = g.expectedTonnes(c) + S.silo[c].t; if (fw > exp) add(true, `Forward contracts for ${Math.round(fw)} t of ${c}, but you expect only ${Math.round(exp)} t`, 'tab', 'markets'); } }
    if (S.flock.lambs > 0 && S.flock.lambAge >= 3) add(m === 2, m === 2 ? 'Last month to sell lambs before the April hogget sale' : `${S.flock.lambs.toLocaleString()} lambs are ready to sell when the price suits`, 'tab', 'flock');
    if (m === 5) add((S.visited.insurance ?? -1) < S.t, 'Insurance renews on 1 July. Review your cover', 'tab', 'insurance');
    if (g.rainWindow() && !S.ins.rain) add(false, m === 4 ? 'Last month to buy rainfall cover for winter' : 'Rainfall index cover is on sale for winter', 'tab', 'insurance');
    if (S.own.shop && !S.staff.manager) add(true, 'The farm shop is shut until you hire a manager', 'tab', 'people');
    if (S.own.shop && S.staff.manager && S.shop.hist.length >= 4 && S.shop.hist.slice(-4).every(h => Math.abs(h.p - S.shop.price) < 0.01)) add(false, 'Try a different flour price to map your demand curve', 'tab', 'business');
    if (g.equityRatio() < 0.5) add(true, `Your equity ratio is ${pct(g.equityRatio())}, under the bank's 50% covenant`, 'tab', 'finance');
    if (m === 5 && g.profitYTD() > 150000 && S.cash > 100000) add(false, 'A strong year: a Farm Management Deposit before 30 June cuts this year\'s tax', 'tab', 'finance');
    const fresh = COSMETICS.filter(c => S.ach[c.ach] !== undefined && S.ach[c.ach] >= (S.visited.homestead ?? -1));
    if (fresh.length) add(false, fresh.length > 3 ? `${fresh.length} new upgrades unlocked in Homestead` : `New upgrade${fresh.length > 1 ? 's' : ''} unlocked: ${listOf(fresh.map(c => c.name.toLowerCase()))}`, 'tab', 'homestead');
    return out.sort((a, b) => b.due - a.due);
  }
  coming() {
    const g = this.g, S = g.S, out = [];
    for (let i = 1; i <= 3; i++) {
      const t = S.t + i; if (t >= g.gameMonths) break; const m = g.moy(t), bits = [CAL[m]];
      for (const f of S.forwards) if (f.due === t) bits.push(`deliver ${Math.round(f.t)} t ${f.crop}`);
      if (S.tax.dueT === t && S.tax.payable > 0) bits.push(`tax bill of ${money(S.tax.payable)} due`);
      for (const l of S.loans) if (l.fixed && l.fixed.until === t) bits.push('fixed mortgage rate ends');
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
    this.showModal(`<div class="from">Before you finish ${MONTHS_LONG[this.g.moy()]}</div><h1>${plural(due.length, 'thing')} still due</h1><div class="body">These need a decision this month. You can still finish now, but some can't be undone later.</div>
      <div class="choices">${due.map(t => `<button class="choice" data-act="choice" data-i="${this.tasks().indexOf(this.tasks().find(x => x.text === t.text))}"><b>${esc(t.text)}</b><span>Go to it</span></button>`).join('')}<button class="choice" data-act="modalNext"><b>Finish the month anyway</b></button></div>`, { esc: () => this.hideModal() });
    this.onChoice = i => { this.hideModal(); const t = this.tasks()[i]; if (t) { if (t.act === 'pad') this.selectPaddock(t.id); else this.openTab(t.id); } };
    this.onNext = () => { this.hideModal(); go(); };
  }

  // ---------- Insurance ----------
  tab_insurance() {
    const g = this.g, S = g.S, I = S.ins, b = I.book, M = I.market;
    const prem = Object.values(b.prem).reduce((a, c) => a + c, 0), paid = Object.values(b.paid).reduce((a, c) => a + c, 0);
    let h = `<div class="note">Leanne Ho, your broker: "Insurance loses money on average, and it's meant to. You pay a little more than your expected losses so that one bad night can't sink the farm. Insure what would hurt you; carry what wouldn't."</div>`;
    h += `<div class="stat"><div><span class="l">Premiums a year</span><span class="v">${money(g.totalPremiums())}</span></div><div><span class="l">Claims paid to you</span><span class="v">${money(paid)}</span></div><div><span class="l">Your loss ratio</span><span class="v">${prem > 0 ? pct(paid / prem) : 'n/a'}</span></div></div>`;
    if (M > 1.04) h += `<div class="note" style="color:var(--ink)">Hard market: after recent disasters, insurers are charging about <b>${pct(M - 1)} more</b> than normal. It eases over the coming months.</div>`;
    const n = g.policyMonthsLeft();
    h += `<h3>Your policies</h3><p>Policies run July to June and are paid upfront. Changes mid-year are charged or refunded for the ${plural(n, 'month')} left.</p><div class="list">`;
    for (const k of ['property', 'liability', 'workers', 'machinery', 'livestock', 'bi']) {
      const P = I.pol[k], d = POLICIES[k], q = g.quote(k), comp = d.compulsory, need = d.needs === 'shop' && !S.own.shop;
      const e = k === 'property' ? g.eal('property') + (P.flood ? g.eal('flood') : 0) : g.eal(k);
      const insured = k === 'workers' ? null : k === 'property' ? g.insuredLoss('property', P.excess, P.sum) + (P.flood ? g.insuredLoss('flood', P.excess, P.sum) : 0) : g.insuredLoss(k, P.excess ?? (k === 'liability' ? 1000 : 0));
      const recent = P.claims.filter(t => S.t - t < 36).length;
      h += `<div class="item pol" style="grid-template-columns:minmax(0,1fr)"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><div class="t">${d.name}</div><div class="s">${comp ? 'Compulsory' : P.on ? 'Insured' : need ? 'Needs a farm shop' : 'Not insured'}</div></div><div style="text-align:right"><div class="x">${money(q)}</div><div class="s">a year</div></div></div>
        <div class="s" style="margin:6px 0 2px"><b style="color:var(--ink);font-weight:600">Covers</b> ${d.covers}</div><div class="s"><b style="color:var(--ink);font-weight:600">Excludes</b> ${d.excludes}</div>
        ${k === 'workers' ? `<div class="s" style="margin-top:6px">Priced at 3% of wages${S.staff.training ? ', less 20% for your safety plan' : ''}${recent ? `, plus ${recent * 25}% for recent injuries` : ''}.</div>` : `<div class="rows" style="margin-top:6px"><div class="row"><span class="k">Expected yearly loss if uninsured</span><span class="x">${money(e)}</span></div><div class="row"><span class="k">Expected payout by the insurer</span><span class="x">${money(insured)}</span></div></div>`}
        ${d.excess ? `<label class="fld">Excess per claim</label><div class="seg" style="margin-bottom:4px">${d.excess.map(x => `<button data-act="polEx" data-k="${k}" data-v="${x}" aria-pressed="${P.excess === x}">${money(x)}<small>${money(g.quote(k, { excess: x }))}/yr</small></button>`).join('')}</div>` : ''}
        ${k === 'property' ? `<label class="fld">Sum insured <b id="sumVal">${pct(P.sum)}</b></label><input type="range" min="0.5" max="1" step="0.1" value="${P.sum}" data-in="polSum" aria-label="Sum insured"><div class="s">Buildings, sheds, fences and hay are worth about ${money(g.propertyRV())}. ${P.sum < 1 ? `Insuring ${pct(P.sum)} means the average clause pays only ${pct(P.sum)} of any loss.` : 'Fully insured.'}</div>
          <div class="btns" style="margin:8px 0 0"><button class="btn small" data-act="polFlood">${P.flood ? 'Remove flood extension' : `Add flood extension (+${money(g.quote('property', { flood: true }) - g.quote('property', { flood: false }))}/yr)`}</button></div>` : ''}
        ${['property', 'machinery', 'livestock'].includes(k) && P.on ? `<div class="s" style="margin-top:6px">${P.ncb ? `${plural(P.ncb, 'claim-free year')}: ${P.ncb * 10}% no-claims discount.` : 'No no-claims discount yet.'}${recent ? ` ${plural(recent, 'claim')} in the last three years loads the premium ${recent * 20}%.` : ''}</div>` : ''}
        ${comp || need ? '' : `<div class="btns" style="margin:10px 0 0"><button class="btn small ${P.on ? '' : 'primary'}" data-act="pol" data-k="${k}" data-v="${P.on ? 0 : 1}">${P.on ? 'Cancel cover (10% fee)' : `Take out cover (${money(q * n / 12)} now)`}</button></div>`}</div>`;
    }
    h += `</div>`;
    const crops = S.paddocks.filter(p => p.crop || p.order?.kind === 'sow');
    h += `<h3>Crop cover this season</h3><p>Chosen per paddock when you sow. Hail cover is cheap and narrow. Multi-peril pays when yield falls below 70% of normal, whatever the cause, and costs more once the Bureau declares an El Nino.</p>`;
    h += crops.length ? `<div class="rows">${crops.map(p => { const ins = p.crop ? p.crop.ins : p.order.ins; return `<div class="row"><span class="k">${g.meta(p.id).name}, ${CROPS[p.crop ? p.crop.type : p.order.crop].name.toLowerCase()}</span><span class="x">${{ none: 'Uninsured', hail: 'Hail', mpci: 'Multi-peril' }[ins]}</span></div>`; }).join('')}</div>` : '<p class="cap">No crops in the ground or planned.</p>';
    h += `<h3>Rainfall index cover</h3>`;
    if (I.rain) { const st = S.climate.station.slice(-Math.max(0, Math.min(5, (g.moy() - 5 + 12) % 12))).reduce((a, c) => a + c, 0); h += `<div class="note">You hold cover paying <b>${money(I.rain.tick)}</b> for every millimetre the district station falls short of ${I.rain.strike} mm between June and October, up to ${money(I.rain.tick * I.rain.limit)}. ${[5, 6, 7, 8, 9].includes(g.moy()) || g.moy() === 10 ? `So far the station has recorded ${Math.round(st)} mm.` : 'The season starts in June.'} It settles in October.</div>`; }
    else if (g.rainWindow()) {
      const tick = this.draft.rainTick || 1000, qr = g.rainQuote(tick);
      h += `<p>Parametric cover: it pays a fixed amount per millimetre the district weather station falls short of ${qr.strike} mm from June to October. No assessor and no paperwork, but it follows the station, not your paddocks.</p><div class="seg">${[1000, 2500, 5000].map(x => `<button data-act="rainTick" data-v="${x}" aria-pressed="${tick === x}">${money(x)}/mm<small>up to ${money(x * 100)}</small></button>`).join('')}</div>
        <div class="rows"><div class="row"><span class="k">Expected payout, given the Bureau outlook</span><span class="x">${money(qr.eal)}</span></div><div class="row"><span class="k">Premium</span><span class="x">${money(qr.premium)}</span></div></div><div class="btns"><button class="btn primary" data-act="rainBuy">Buy rainfall cover</button></div><p class="cap">The price moves with the outlook. Once a dry winter looks likely, so does the premium.</p>`;
    } else h += `<p>On sale from March to May for the coming winter.</p>`;
    const cover = key => { const P = I.pol; const map = { property: P.property.on ? ['Covered', 'ok'] : ['Not covered', 'no'], flood: P.property.on && P.property.flood ? ['Covered', 'ok'] : ['Excluded', 'no'], crop: crops.some(p => (p.crop ? p.crop.ins : p.order.ins) !== 'none') ? ['Some paddocks', 'part'] : ['Not covered', 'no'], mpci: crops.some(p => (p.crop ? p.crop.ins : p.order.ins) === 'mpci') ? ['Some paddocks', 'part'] : ['Not covered', 'no'], drought: crops.some(p => (p.crop ? p.crop.ins : p.order.ins) === 'mpci') || I.rain ? ['Partly', 'part'] : ['Not covered', 'no'], machinery: P.machinery.on ? ['Covered', 'ok'] : ['Not covered', 'no'], livestock: P.livestock.on ? ['Covered', 'ok'] : ['Not covered', 'no'], disease: ['Not insurable', 'no'], workers: ['Compulsory cover', 'ok'], liability: P.liability.on ? ['Covered', 'ok'] : ['Not covered', 'no'] }; return map[key]; };
    h += `<h3>Risk register</h3><p>Every chance event on the farm, with the odds the game uses.</p><div class="list">${PERILS.map(([nm, when, p, loss, key]) => { const [c, cl] = cover(key); return `<div class="risk"><div><b>${nm}</b><span>${when}. ${p}.</span><span>Typical loss: ${loss}.</span></div><span class="cov ${cl}">${c}</span></div>`; }).join('')}</div>`;
    if (I.log.length) h += `<h3>Claims history</h3><div class="rows">${I.log.slice(0, 10).map(c => `<div class="row"><span class="k">${g.label(c.t)}: ${esc(c.title)}</span><span class="x">${c.lodged ? `claimed ${money(c.payout)}` : c.covered ? `paid yourself, ${money(c.amount)}` : `uninsured, ${money(c.amount)}`}</span></div>`).join('')}</div>`;
    this.g.learnAll(['risk-register', 'premium-pricing', 'loss-ratio']);
    return ['Insurance', 'Leanne Ho, Yarran Rural Insurance Brokers', h];
  }
  runClaims(next) { const q = this.g.S.ins.queue; if (!q.length) return next(); this.claimCard(q[0], () => this.runClaims(next)); }
  // ---------- Homestead ----------
  tab_homestead() {
    const g = this.g, S = g.S, got = Object.keys(S.ach).length, total = Object.keys(ACHIEVEMENTS).length;
    S.visited.homestead = S.t;
    const spent = g.bal('xYard') + S.ledger.years.reduce((s, y) => s + (y.is.X.find(x => x[0] === 'Homestead and yard upgrades')?.[1] || 0), 0);
    const chron = ensureStory(S).chron.slice().reverse(), showAll = this.open.__chron;
    let h = `<h3>The farm's story <span style="font:italic .82rem var(--f-serif);color:var(--p-ink3)">since ${g.label(0)}</span></h3>`;
    h += chron.length ? `<div class="chron">${chron.slice(0, showAll ? 160 : 8).map(e => `<div class="e ${e.kind}"><div class="d">${g.label(e.t)}</div><div class="h">${esc(e.h)}</div>${e.b ? `<div class="b">${esc(e.b)}</div>` : ''}</div>`).join('')}</div>${chron.length > 8 ? `<div class="btns"><button class="btn small" data-act="alm" data-id="__chron">${showAll ? 'Show fewer' : `Show all ${chron.length}`}</button></div>` : ''}` : `<p class="cap">The story starts when you do. Droughts, harvests, deals and setbacks are written here as they happen.</p>`;
    h += `<h3>Upgrades and achievements</h3><p>Upgrades are purely cosmetic. Achievements unlock them, and you pay for them as discretionary spending, straight off profit.</p>`;
    h += `<div class="stat"><div><span class="l">Achievements</span><span class="v">${got} of ${total}</span></div><div><span class="l">Spent on upgrades</span><span class="v">${money(spent)}</span></div></div><div class="btns"><button class="btn small" data-act="look">Look at the homestead</button></div><div class="list">`;
    for (const c of COSMETICS) {
      const unlocked = S.ach[c.ach] !== undefined, [an, ad] = ACHIEVEMENTS[c.ach], cost = c.cost * S.macro.costIdx;
      h += `<div class="item" style="grid-template-columns:minmax(0,1fr)${unlocked ? '' : ';opacity:.72'}"><div style="display:flex;justify-content:space-between;gap:10px"><div class="t">${c.name}</div><div class="s">${unlocked ? (cost ? money(cost) + (c.options ? ' each change' : '') : 'Free') : 'Locked'}</div></div><div class="s" style="margin:3px 0 6px">${c.desc}</div>`;
      if (!unlocked) { const [a, b] = g.achProgress(c.ach); h += `<div class="s">Unlock with <b style="color:var(--ink)">${an}</b>: ${ad}</div><div class="meter"><i class="g" style="width:${Math.min(100, a / b * 100)}%"></i></div>`; }
      else if (c.options) h += `<div class="seg" style="margin:4px 0 0">${c.options.map(o => `<button data-act="cos" data-id="${c.id}" data-v="${o[0]}" aria-pressed="${S.cos.active[c.id] === o[0]}"><span class="sw" style="background:${o[2]}${o[3] ? `;box-shadow:inset 0 -6px 0 ${o[3]}` : ''}"></span>${o[1]}</button>`).join('')}</div>`;
      else h += `<div class="btns" style="margin:4px 0 0"><button class="btn small ${S.cos.active[c.id] ? '' : 'primary'}" data-act="cos" data-id="${c.id}">${S.cos.active[c.id] ? 'Remove' : S.cos.owned[c.id] ? 'Put it back' : cost ? `Install for ${money(cost)}` : 'Install'}</button></div>`;
      h += `</div>`;
    }
    h += `</div>`;
    return ['Homestead', "The farm's story, upgrades and achievements", h];
  }

  // ---------- Toasts and concepts ----------
  toast(html, warn) {
    const t = document.createElement('div'); t.className = 'toast panel'; if (warn) t.classList.add('warn'); t.innerHTML = html;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), warn ? 5200 : 3200);
  }
  flushConcepts() { for (const id of this.g.takeNewAch()) this.toast(`<span>Achievement</span><b>${ACHIEVEMENTS[id][0]}</b><span>New upgrade in Homestead</span>`);
    const n = this.g.takeNewConcepts(); n.slice(0, 3).forEach(id => this.toast(`<span>New in your almanac</span><b>${CONCEPTS[id][1]}</b>`)); if (n.length > 3) this.toast(`<span>and ${n.length - 3} more concepts</span>`); }
  conceptChips(ids, fresh = []) { return (ids || []).filter(id => CONCEPTS[id]).map(id => `<button class="chip ${fresh.includes(id) ? 'new' : ''}" data-act="concept" data-id="${id}">${CONCEPTS[id][1]}</button>`).join(''); }

  // ---------- Modals ----------
  showModal(html, { esc: escFn } = {}) { $('#card').innerHTML = html; $('#modal').classList.remove('hidden'); this.modalEsc = escFn || null; const f = $('#card').querySelector('button'); f && f.focus({ preventScroll: true }); $('#card').scrollTop = 0; }
  hideModal() { $('#modal').classList.add('hidden'); this.onChoice = null; this.onNext = null; this.modalEsc = null; }
  menu() {
    const g = this.g, on = g.S.tut && g.S.tut.on;
    const row = (v, b, sub) => `<button class="choice" data-act="menuAct" data-v="${v}"><b>${b}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
    this.showModal(`<div class="from">${esc(g.S.farmName)}</div><h1>${g.label()}</h1><div class="body">${g.S.saga ? (g.S.t < 12 ? 'Your first year home.' : 'Your second year home.') : (g.linked ? 'This farm is part of the OzBot economy.' : `${plural(g.monthsLeft, 'month')} to go.`)} ${g.linked ? 'It is saved with your OzBot game.' : 'The game saves after every month in this browser.'}</div>
      <div class="choices">${row('resume', 'Back to the farm')}${row('observe', 'Observe the farm', 'Hide the interface and watch. Press C any time')}${row('help', 'How to play', `${this.g.S.saga ? "Gran's" : "Marg's"} notes: the goal, paddocks, sheep, money, the seasons, the keys`)}${row('tutorial', on ? 'Turn off the tutorial' : 'Bring Marg back', on ? 'Marg stops walking you through things' : g.S.t > 8 ? 'A quick tour of the screen' : 'She picks up from this month')}${g.S.over ? row('end', 'See the final appraisal') : ''}${row('settings', 'Settings', 'Graphics, sound, text size, colours, captions, motion')}${g.linked ? row('title', 'Back to the map', 'A manager runs the farm while you are away') : row('title', 'Return to the title screen', 'Your farm is saved. Load another from there') + row('reset', 'Delete this farm', 'Removes this farm and its earlier months. Other saved farms stay')}</div>`, { esc: () => this.hideModal() });
  }
  // How to play: Gran's notes (js/howto.js), with the controls on the last page.
  help(next) { openHowTo(sheet, { story: !!this.g.S.saga, done: next }); }
}
installScenes(UI);

// ---------- Charts (single series each; values in text inks) ----------
// Charts sit on paper: earth-red series, charcoal markers, pencil-weight rules.
const GOLD = '#9A5236', GALAH = '#2F3F52', GRID = 'rgba(43,40,34,.12)', AX = 'rgba(43,40,34,.4)', INK = '#2B2822', PAPER = '#E5D7BA';
function niceTicks(min, max, n = 4) { const span = max - min || 1, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => span / s <= n) || mag * 10; const out = []; for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v); return out; }
function nChart(W, pts, n, best) {
  const H = 170, L = 52, R = 10, T = 12, B = 30, xs = x => L + x / 160 * (W - L - R);
  const ys0 = pts.map(p => p[1]), lo = Math.min(...ys0, 0), hi = Math.max(...ys0) * 1.08, ys = y => T + (1 - (y - lo) / (hi - lo)) * (H - T - B);
  const ticks = niceTicks(lo, hi, 4);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${xs(p[0]).toFixed(1)},${ys(p[1]).toFixed(1)}`).join('');
  const cur = pts.reduce((a, p) => Math.abs(p[0] - n) < Math.abs(a[0] - n) ? p : a, pts[0]);
  const bp = best !== null ? pts.find(p => p[0] === best) : null;
  const id = 'nc' + Math.random().toString(36).slice(2, 7);
  setTimeout(() => { const s = document.getElementById(id); if (!s) return; const tip = s.querySelector('.tip'); const tipAt = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; const k = Math.max(0, Math.min(160, Math.round((x - L) / (W - L - R) * 160 / 5) * 5)); const p = pts.find(q => q[0] === k); if (!p) return; tip.setAttribute('transform', `translate(${xs(k)},0)`); tip.style.display = ''; tip.querySelector('text').textContent = `${k} kg: $${p[1].toFixed(0)}/ha, ${p[2].toFixed(2)} t/ha`; const tx = xs(k) > W - 150 ? -8 : 8; tip.querySelector('text').setAttribute('x', tx); tip.querySelector('text').setAttribute('text-anchor', tx < 0 ? 'end' : 'start'); tip.querySelector('circle').setAttribute('cy', ys(p[1])); }; s.addEventListener('pointermove', tipAt); s.addEventListener('pointerdown', tipAt); s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.style.display = 'none'; }); }, 0);
  return `<svg id="${id}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Gross margin by nitrogen rate">
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="${t === 0 ? AX : GRID}"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${t < 0 ? '−' : ''}$${Math.abs(t) >= 1000 ? (Math.abs(t) / 1000).toFixed(1) + 'k' : Math.abs(t)}</text>`).join('')}
    ${[0, 40, 80, 120, 160].map(x => `<text x="${xs(x)}" y="${H - 10}" text-anchor="middle">${x}${x === 160 ? ' kg' : ''}</text>`).join('')}
    <path d="${path}" fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-linejoin="round"/>
    ${bp ? `<circle cx="${xs(bp[0])}" cy="${ys(bp[1])}" r="5" fill="${GOLD}" stroke="${PAPER}" stroke-width="2"/><text x="${xs(bp[0])}" y="${ys(bp[1]) - 10}" text-anchor="middle" style="fill:${INK}">Best</text>` : ''}
    <line x1="${xs(n)}" x2="${xs(n)}" y1="${T}" y2="${H - B}" stroke="${GALAH}" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${xs(cur[0])}" cy="${ys(cur[1])}" r="4.5" fill="${GALAH}" stroke="${PAPER}" stroke-width="2"/>
    <g class="tip" style="display:none" pointer-events="none"><line y1="${T}" y2="${H - B}" stroke="${AX}"/><circle r="4" fill="${INK}"/><text y="${T + 10}" style="fill:${INK}"></text></g>
    <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
}
function spark(W, vals) {
  const H = 30; if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), ys = v => 3 + (1 - (v - lo) / ((hi - lo) || 1)) * (H - 6), xs = i => 2 + i / (vals.length - 1) * (W - 6);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Last ${vals.length} months, range ${lo.toFixed(0)} to ${hi.toFixed(0)}"><title>Range $${lo.toFixed(lo < 20 ? 2 : 0)} to $${hi.toFixed(hi < 20 ? 2 : 0)} over ${vals.length} months</title><path d="${vals.map((v, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join('')}" fill="none" stroke="${GOLD}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${xs(vals.length - 1)}" cy="${ys(vals[vals.length - 1])}" r="2.6" fill="${GOLD}"/></svg>`;
}
function lineChart(W, H, pts, fmt, lab, zero) {
  if (pts.length < 2) return '<p class="cap">The chart fills in as the months go by.</p>';
  const L = 58, R = 10, T = 10, B = 24, xs0 = pts[0][0], xs1 = pts[pts.length - 1][0], xs = x => L + (x - xs0) / ((xs1 - xs0) || 1) * (W - L - R);
  let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])); if (zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); } const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
  const ys = y => T + (1 - (y - lo) / (hi - lo)) * (H - T - B), ticks = niceTicks(lo, hi, 3);
  const id = 'lc' + Math.random().toString(36).slice(2, 7);
  setTimeout(() => { const s = document.getElementById(id); if (!s) return; const tip = s.querySelector('.tip'); const tipAt = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; const p = pts.reduce((a, q) => Math.abs(xs(q[0]) - x) < Math.abs(xs(a[0]) - x) ? q : a, pts[0]); tip.style.display = ''; tip.setAttribute('transform', `translate(${xs(p[0])},0)`); tip.querySelector('circle').setAttribute('cy', ys(p[1])); const tx = xs(p[0]) > W - 140 ? -8 : 8, t = tip.querySelector('text'); t.setAttribute('x', tx); t.setAttribute('text-anchor', tx < 0 ? 'end' : 'start'); t.textContent = `${lab(p[0])}: ${fmt(p[1])}`; }; s.addEventListener('pointermove', tipAt); s.addEventListener('pointerdown', tipAt); s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.style.display = 'none'; }); }, 0);
  return `<svg id="${id}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="History chart">${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="${Math.abs(t) < 1e-6 ? AX : GRID}"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
    <text x="${L}" y="${H - 6}">${lab(xs0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${lab(xs1)}</text>
    <path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${xs(p[0]).toFixed(1)},${ys(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linejoin="round"/>
    <g class="tip" style="display:none" pointer-events="none"><line y1="${T}" y2="${H - B}" stroke="${AX}"/><circle r="4" fill="${INK}"/><text y="${T + 12}" style="fill:${INK}"></text></g><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
}
function scatter(W, pts, cur) {
  const H = 160, L = 50, R = 10, T = 10, B = 28;
  if (!pts.length) return '<p class="cap">Sales appear here once the shop is trading.</p>';
  const x0 = 3, x1 = 12, yMax = Math.max(...pts.map(p => p[1])) * 1.15 || 100, xs = x => L + (x - x0) / (x1 - x0) * (W - L - R), ys = y => T + (1 - y / yMax) * (H - T - B), ticks = niceTicks(0, yMax, 3);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Price against bags sold">${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="${GRID}"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${t >= 1000 ? (t / 1000).toFixed(1) + 'k' : t}</text>`).join('')}
    ${[3, 6, 9, 12].map(x => `<text x="${xs(x)}" y="${H - 8}" text-anchor="middle">$${x}</text>`).join('')}
    <line x1="${xs(cur)}" x2="${xs(cur)}" y1="${T}" y2="${H - B}" stroke="${GALAH}" stroke-dasharray="3 3"/>
    ${pts.map(([p, q], i) => `<circle cx="${xs(p).toFixed(1)}" cy="${ys(q).toFixed(1)}" r="${i === pts.length - 1 ? 5.5 : 4.5}" fill="${GOLD}" fill-opacity="${0.45 + 0.55 * (i + 1) / pts.length}" stroke="${PAPER}" stroke-width="1.5"><title>$${p.toFixed(2)}: ${q.toLocaleString()} bags</title></circle>`).join('')}</svg>`;
}
