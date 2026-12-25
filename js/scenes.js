// Scenes: how events, claims, month reports, the welcome and the ending are presented.
// Major moments become encounters (camera flies to the place, letterbox, portrait, dossier);
// routine news arrives as a newspaper dispatch or a bulletin. The decision logic is the original:
// every choice still calls game.resolveEvent / game.settleClaim with the same index.
import { EVENTS } from './events.js';
import { POLICIES, MONTHS_LONG, MONTHS, RAIN_MEAN, RAIN_YEAR, WET_MONTHS, SEASON, CHANNELS, SALE_NAMES } from './data.js';
import * as Art from './assets.js';
import { CAST, INST, stageOf, speakerOf, portraitHtml, plateHtml, sealSvg, standing, standingPips, standingText, afterEvent, ensure, seasonKey, moodFor, esc } from './narrative.js';

const $ = s => document.querySelector(s);
function money(n) { const a = Math.abs(n), s = n < -0.5 ? '−' : ''; if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`; if (a >= 1e5) return `${s}$${Math.round(a / 1e3)}k`; if (a >= 1e4) return `${s}$${(a / 1e3).toFixed(1)}k`; return `${s}$${Math.round(a).toLocaleString('en-AU')}`; }
const full = n => (n < -0.5 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-AU');
const signed = n => (n > 0.5 ? '+' : '') + money(n);
const pct = (x, d = 0) => (x * 100).toFixed(d) + '%';
const cls = n => (n < -0.5 ? 'neg' : n > 0.5 ? 'pos' : '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const paras = t => String(t).split(/\n\n+/).map(p => `<p>${esc(p)}</p>`).join('');
const n0 = n => Math.round(n).toLocaleString('en-AU');
const listOf = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// The wet season in a rainfall record whose last entry is the month before m (the same sum ui.js shows in the top bar).
function wetSoFar(rain, m) {
  const n = rain.length, mo = j => (((m - 1 - j) % 12) + 12) % 12, isWet = x => WET_MONTHS.includes(x);
  if (isWet(m) && !isWet(mo(0))) return { total: 0, mean: 0, months: 0, live: true };
  let k = 0; while (k < n && !isWet(mo(k))) k++;
  let total = 0, mean = 0, months = 0;
  while (k < n && isWet(mo(k))) { total += rain[n - 1 - k]; mean += RAIN_MEAN[mo(k)]; months++; k++; }
  return { total, mean, months, live: isWet(m) };
}
const WET_MEAN = WET_MONTHS.reduce((s, m) => s + RAIN_MEAN[m], 0);
const KEY_CINE = 'bullwaddy-cinematic';
export const cinematic = { get() { try { return localStorage.getItem(KEY_CINE) || 'full'; } catch { return 'full'; } }, set(v) { try { localStorage.setItem(KEY_CINE, v); } catch { /* storage unavailable */ } } };

export function installScenes(UI) {
  const P = UI.prototype;

  // ---------- Encounter shell ----------
  P.encOpen = function (html, { cls: c = '', focus, scene, shot } = {}) {
    const el = $('#encounter'), full = cinematic.get() === 'full' && !this.w.reduced;
    const go = () => {
      el.className = `enter ${c}${full ? '' : ' restrained'}`; el.innerHTML = html;
      el.classList.remove('hidden'); Art.hydrate(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      const f = el.querySelector('.choice, .btn.primary'); f && f.focus({ preventScroll: true });
      el.querySelector('.dossier') && (el.querySelector('.dossier').scrollTop = 0);
    };
    if (!this.encCam) this.encCam = { target: this.w.controls.target.clone(), pos: this.w.camera.position.clone() };
    if (full && scene) this.w.setScene?.(scene);
    document.body.classList.add('encountering');
    if (full && shot) { this.w.flyTo(shot[0], shot[1], 2.2); clearTimeout(this.encT); this.encT = setTimeout(go, 1500); }
    else if (full && focus) { this.w.focusPoint(focus[0], focus[1], focus[2]); clearTimeout(this.encT); this.encT = setTimeout(go, 1050); }
    else go();
  };
  P.encSwap = function (html) { const d = $('#encounter .dossier'); if (!d) return; d.innerHTML = html; d.scrollTop = 0; d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; Art.hydrate(d); const f = d.querySelector('.choice, .btn.primary'); f && f.focus({ preventScroll: true }); };
  P.encClose = function (keepCam) {
    clearTimeout(this.encT);
    const el = $('#encounter'); if (!el.classList.contains('hidden')) this.quietT = performance.now(); el.classList.add('hidden'); el.innerHTML = ''; this.onChoice = null; this.onNext = null;
    document.body.classList.remove('encountering');
    if (!keepCam && this.encCam) { this.w.flyTo(this.encCam.pos, this.encCam.target, this.w.reduced ? 0 : 1.4); this.encCam = null; this.w.setScene?.(null); }
  };
  P.encOpenNow = function () { return !$('#encounter').classList.contains('hidden'); };

  P.choicesHtml = function (chs, tagFn) {
    return `<div class="choices">${chs.map((c, i) => `<button class="choice" data-act="choice" data-i="${i}"><b>${esc(c.label)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ''}${tagFn ? tagFn(c, i) : ''}</button>`).join('')}</div>`;
  };
  P.factsHtml = function (facts) {
    if (!facts || !facts.length) return '';
    return `<div class="facts">${facts.map(([l, v, c]) => `<div><span class="l">${esc(l)}</span><span class="v ${c || ''}">${esc(v)}</span></div>`).join('')}</div>`;
  };
  P.whoCol = function (id, expr) {
    const c = CAST[id]; if (!c) return '<div class="who-col"></div>';
    const v = standing(this.g.S, id);
    return `<div class="who-col">${portraitHtml(id, { expr, size: 360, cls: 'big-portrait' })}<div class="nameplate"><div class="n">${esc(c.name)}</div><div class="r">${esc(c.role)}${c.org && c.org !== 'Bullwaddy Station' && c.org !== this.g.S.farmName ? ', ' + esc(c.org) : ''}</div>${id !== 'marg' ? `<div class="rel">${standingText(id, v)} ${standingPips(v)}</div>` : ''}</div></div>`;
  };
  P.backdrop = function (st, id) {
    // Live farm behind the scene by default; commissioned art replaces it when installed.
    const keys = Art.chainScene({ event: st.scene || id, env: st.cast ? CAST[st.cast]?.env : null }).filter(Boolean);
    return `<div class="backdrop"><div class="art" data-art-keys="${keys.join('|')}"></div></div><div class="veil"></div><div class="bars"></div>`;
  };

  // ---------- Events ----------
  P.event = function (id, next) {
    const g = this.g, e = EVENTS.find(x => x.id === id); if (!e) return next();
    ensure(g.S);
    const st = stageOf(id), chs = e.choices ? e.choices(g) : [{ label: 'Noted' }];
    const who = st.cast || speakerOf(e.from), inst = INST[e.from];
    if (st.tier === 'routine') return this.dispatch(e, st, chs, next);
    const date = g.label();
    const opener = who && CAST[who]?.open ? CAST[who].open[[0, 1, 2][standing(g.S, who) >= 2 ? 0 : standing(g.S, who) <= -2 ? 2 : 1]] : '';
    const head = inst ? `<div class="letterhead"><div class="seal">${sealSvg(inst.seal)}</div><div><div class="org">${esc(inst.name)}</div><div class="dept">${esc(inst.dept)}</div></div></div>` : '';
    const dossier = `${head}<div class="scene"><span>${esc(inst ? 'Correspondence' : e.from)}</span><span>${date}</span></div><h1 id="encTitle">${esc(e.title)}</h1>${opener ? `<p class="opener">${esc(opener)}</p>` : ''}<div class="body">${paras(e.body(g))}</div>${st.why ? `<div class="why"><div class="l">Why it matters</div><p>${esc(st.why)}</p></div>` : ''}${this.factsHtml(st.facts?.(g))}${this.choicesHtml(chs)}${e.concepts?.length ? `<div class="concepts">Concepts in play<div style="margin-top:6px">${this.conceptChips(e.concepts)}</div></div>` : ''}`;
    const html = `${this.backdrop(st, id)}<div class="stage">${who ? this.whoCol(who, st.expr) : '<div class="who-col"></div>'}<div class="dossier paper">${dossier}</div></div><div class="skiphint">${chs.length > 1 ? `Choose to continue · keys 1 to ${chs.length}` : 'Click the button or press 1 to continue'}</div>`;
    this.sound?.cue?.(st.tier === 'major' ? 'major' : 'minor', id);
    this.encOpen(html, { cls: `${st.tier}${inst || !who ? ' inst' : ''}`, focus: st.focus, scene: st.scene, shot: st.shot });
    this.onChoice = i => {
      const res = g.resolveEvent(id, i);
      afterEvent(g, e, i, res, chs[i]?.label);
      this.hooks.changed(); this.refresh();
      const after = () => this.runClaims(next);
      // The annual report opens once the month end is over. Opened here it sat behind whatever card came next, and
      // the drawer cannot be used while the month end is still running.
      if (res === 'open:annual') { this.encClose(); this.whenFree = () => { this.lt = 'is'; this.ly = g.S.ledger.years.length - 1; this.openTab('ledger'); }; after(); return; }
      if (typeof res === 'string' && res !== 'claim') {
        this.encSwap(`<div class="scene"><span>${esc(e.from)}</span><span>${date}</span></div><h1>${esc(e.title)}</h1><div class="outcome"><span class="verdict">${esc(chs[i]?.label || 'Outcome')}</span>${paras(res)}</div><div class="btns" style="margin-top:18px"><button class="btn primary" data-act="modalNext">Continue</button></div>`);
        this.onNext = () => { this.encClose(); after(); };
      } else if (res === 'claim') { this.encClose(true); after(); }
      else { this.encClose(); after(); }
    };
  };

  // Routine news: the Rural Wire as a newspaper page, the Bureau as a bulletin.
  P.dispatch = function (e, st, chs, next) {
    const g = this.g, inst = INST[e.from] || INST['Rural Wire'], paper = inst.kind === 'paper';
    const body = e.body(g), [first, ...rest] = body.split(/(?<=\.)\s+/);
    const html = paper
      ? `<div class="dispatch"><div class="masthead"><b>The Rural Wire</b><span><span>${g.label()}</span><span>Markets · Policy · The land</span><span>Barkly edition</span></span></div><div class="from">${esc(st.kick || 'Breaking')}</div><h1>${esc(e.title)}</h1><p class="standfirst">${esc(first)}</p><div class="body ${rest.join(' ').length > 260 ? 'cols' : ''}"><p>${esc(rest.join(' ') || first)}</p></div>${this.factsHtml(st.facts?.(g)).replace('class="facts"', 'class="stat"')}${this.choicesHtml(chs)}${e.concepts?.length ? `<div class="concepts">Concepts in play<div style="margin-top:6px">${this.conceptChips(e.concepts)}</div></div>` : ''}</div>`
      : `<div class="letterhead"><div class="seal">${sealSvg(inst.seal)}</div><div><div class="org">${esc(inst.name)}</div><div class="dept">${esc(inst.dept)} · issued ${g.label()}</div></div></div><h1>${esc(e.title)}</h1><div class="body">${paras(body)}</div>${this.outlookBars()}${this.choicesHtml(chs)}${e.concepts?.length ? `<div class="concepts">Concepts in play<div style="margin-top:6px">${this.conceptChips(e.concepts)}</div></div>` : ''}`;
    this.sound?.cue?.(paper ? 'paper' : 'radio', e.id);
    this.showModal(html);
    $('#card').classList.toggle('wide', false);
    this.onChoice = i => {
      const res = g.resolveEvent(e.id, i); afterEvent(g, e, i, res, chs[i]?.label);
      this.hooks.changed(); this.refresh();
      const after = () => this.runClaims(next);
      if (typeof res === 'string' && res !== 'claim' && !res.startsWith('open:')) { this.showModal(`<div class="from">${esc(e.from)}</div><h1>${esc(e.title)}</h1><div class="body">${paras(res)}</div><div class="btns"><button class="btn primary" data-act="modalNext">Continue</button></div>`); this.onNext = () => { this.hideModal(); after(); }; }
      else { this.hideModal(); after(); }
    };
  };
  P.outlookBars = function () {
    const f = this.g.S.climate.forecast; if (!f) return '';
    const n = Math.max(0, 1 - f.el - f.la);
    return `<div style="margin:4px 0 14px">${[['El Niño', f.el, 'A late, lighter wet'], ['Neutral', n, 'Near average'], ['La Niña', f.la, 'An early, heavier wet']].map(([l, v, s]) => `<div class="prob" title="${s}"><span>${l}</span><span class="bar"><i style="width:${Math.round(v * 100)}%"></i></span><b>${pct(v)}</b></div>`).join('')}<p class="cap">El Niño usually means a late, lighter wet and La Niña an early, heavier one. ${f.sharp ? 'This is the firm November outlook. Confidence is higher now.' : 'This is the early outlook. A firmer one follows in November.'}</p></div>`;
  };

  // ---------- Insurance claims: Leanne's dossier ----------
  P.claimCard = function (c, next) {
    const g = this.g, d = POLICIES[c.policy];
    let body = `${c.desc} ${c.payLoss ? `The bill comes to ${full(c.amount)}.` : `The loss is worth about ${full(c.amount)}.`}`, choices, chips = ['insurance'], verdict = 'Not covered', vcls = 'no';
    const facts = [['Policy', d.name], ['Assessed loss', full(c.amount), 'neg']];
    if (c.covered && c.payout > 0) {
      body += `\n\nYour ${d.name.toLowerCase()} policy covers this. ${c.avg < 1 ? `You insured for only ${pct(c.avg)} of value, so the average clause pays ${pct(c.avg)} of the loss. ` : ''}After your ${full(c.excess)} excess it pays ${full(c.payout)}. Claiming resets your no-claims discount and loads the premium, costing about ${money(g.claimImpact(c))} over the next three years.`;
      choices = [{ label: 'Lodge the claim', sub: `The insurer pays ${full(c.payout)}${c.payLoss ? `; you pay ${full(c.amount - c.payout)}` : ''}`, lodge: true }, { label: 'Pay it yourself', sub: `${c.payLoss ? `Costs ${full(c.amount)}, but ` : ''}your claims record stays clean`, lodge: false }];
      chips.push('excess', 'ncb'); if (c.avg < 1) chips.push('underinsurance');
      facts.push(['Excess', full(c.excess)], ['Payout if lodged', full(c.payout), 'pos'], ['Premium impact, 3 yrs', money(g.claimImpact(c)), 'neg']);
      verdict = c.avg < 1 ? 'Covered, underinsured' : 'Covered'; vcls = c.avg < 1 ? 'part' : 'ok';
    } else if (c.covered) { body += `\n\nIt's under your ${full(c.excess)} excess, so there is nothing to claim.`; choices = [{ label: c.payLoss ? `Pay ${full(c.amount)}` : 'Noted', lodge: false }]; chips.push('excess'); facts.push(['Excess', full(c.excess)]); verdict = 'Under excess'; vcls = 'part'; }
    else { body += '\n\n' + c.reason + (c.excluded ? '' : ' The whole cost is yours.'); choices = [{ label: c.payLoss ? `Pay ${full(c.amount)}` : 'Noted', lodge: false }]; chips.push(c.excluded ? 'exclusions' : 'self-insurance'); verdict = c.excluded ? 'Excluded' : 'Not insured'; }
    const v = standing(g.S, 'leanne'), opener = CAST.leanne.open[v >= 2 ? 0 : v <= -2 ? 2 : 1];
    const dossier = `<div class="scene"><span>Claim file · ${esc(d.name)}</span><span>${g.label()}</span></div><h1 id="encTitle">${esc(c.title)}</h1><p class="opener">${esc(opener)}</p><div style="margin:-2px 0 12px"><span class="cov ${vcls}">${esc(verdict)}</span></div><div class="body">${paras(body)}</div>${this.factsHtml(facts)}${this.choicesHtml(choices)}<div class="concepts">Concepts in play<div style="margin-top:6px">${this.conceptChips(chips)}</div></div>`;
    const html = `${this.backdrop({ scene: 'claim' }, 'claim')}<div class="stage">${this.whoCol('leanne', c.covered && c.payout > 0 ? 'neutral' : 'concerned')}<div class="dossier paper" data-doc="insurance" style="--doc-bg:#D9C69B">${dossier}</div></div>`;
    this.encOpen(html, { cls: 'minor claim' });
    this.onChoice = i => { g.settleClaim(c.id, choices[i].lodge); this.hooks.changed(); this.refresh(); this.encClose(); next(); };
  };

  // ---------- Month report ----------
  P.report = function (R, next) {
    const g = this.g, rp = R.weather.rain / Math.max(1, R.weather.mean), S = g.S, dryMonth = R.weather.mean < 20;
    // What happened on the station, drawn from the simulation's own record of the month.
    const jobs = R.jobs || {}, nm = id => g.meta(id).name, facts = [];
    if (jobs.muster?.length) facts.push(['Mustered', listOf(jobs.muster.map(nm))]);
    const weanedM = R.items.reduce((s, i) => { const x = /^Branded and weaned ([\d,]+) calves/.exec(i.text || ''); return x ? s + +x[1].replace(/,/g, '') : s; }, 0);
    if (weanedM) facts.push(['Calves branded and weaned', n0(weanedM)]);
    // One line for each class and market: every paddock mustered adds its own sales, so they are totalled here.
    const sales = Object.values((R.sales || []).reduce((o, x) => { const k = x.cls + '|' + x.ch, a = o[k] || (o[k] = { cls: x.cls, ch: x.ch, n: 0, kg: 0, prk: 0, amt: 0, fr: 0 }); a.n += x.n; a.kg += x.n * x.w; a.prk += x.pr * x.n * x.w; a.amt += x.amt; a.fr += x.fr; return o; }, {})).map(a => ({ ...a, w: a.kg / Math.max(1, a.n), pr: a.prk / Math.max(1, a.kg) })).sort((a, b) => b.amt - a.amt), soldN = sales.reduce((s, x) => s + x.n, 0), soldNet = sales.reduce((s, x) => s + x.amt - x.fr, 0);
    if (soldN) facts.push(['Cattle sold', `${n0(soldN)} head for ${money(soldNet)} after freight`, 'pos']);
    if (jobs.burn?.length) facts.push(['Early burns', listOf(jobs.burn.map(nm))]);
    if (jobs.fire?.length) facts.push(['Fires', `${listOf(jobs.fire.map(nm))} burnt`, 'neg']);
    if (R.deaths > 0) facts.push(['Cattle lost', `${n0(R.deaths)} head`, R.deaths > 150 ? 'neg' : '']);
    if (R.pasture) { const a = R.pasture.adq, short = (R.pasture.short || []).filter(x => typeof x === 'string'); facts.push(['Feed in front of the cattle', a >= 0.95 ? 'Enough everywhere' : `${a >= 0.8 ? 'A little short' : a >= 0.6 ? 'Short' : 'Very short'}: ${pct(Math.min(1, a))} on the feed gauge${short.length ? `. Eaten out in ${listOf(short)}` : ''}`, a < 0.8 ? 'neg' : '']); }
    if (R.labour && R.labour.need > R.labour.supply * 1.03) facts.push(['Labour', `${R.labour.need.toFixed(1)} people's work needed, ${R.labour.supply.toFixed(1)} on hand`, 'neg']);
    // Short answers sit beside their label. Long ones (a list of paddocks) go underneath so they can wrap.
    const station = facts.map(([k, v, c]) => v.length > 44 ? `<div class="row" style="display:block"><span class="k">${esc(k)}</span><div class="${c || ''}" style="margin-top:2px;color:var(--ink)">${esc(v)}</div></div>` : `<div class="row"><span class="k">${esc(k)}</span><span class="x ${c || ''}">${esc(v)}</span></div>`).join('');
    const salesTable = sales.length ? `<h3>Cattle sold</h3><table class="fin herd"><tr class="h"><td>Class and market</td><td>Head</td><td>kg</td><td>$/kg</td><td>Net</td></tr>${sales.map(x => `<tr><td>${esc(SALE_NAMES[x.cls] || x.cls)}<br><span class="s">${esc(CHANNELS[x.ch]?.short || x.ch)}</span></td><td>${n0(x.n)}</td><td>${Math.round(x.w)}</td><td>${x.pr.toFixed(2)}</td><td>${money(x.amt - x.fr)}</td></tr>`).join('')}</table><p class="cap">Net is after freight of ${money(sales.reduce((s, x) => s + x.fr, 0))}. Cattle were already in the books at about this value, so a sale turns the herd into cash without adding much to profit.</p>` : '';
    const items = R.items.filter(i => i.text).slice(0, 14).map(i => `<div class="row"><span class="k">${esc(i.text)}</span><span class="x ${i.amt !== undefined ? cls(i.amt) : ''}">${i.amt !== undefined && Math.abs(i.amt) > 0.5 ? signed(i.amt) : ''}</span></div>`).join('');
    const sea = seasonKey(R.m), state = S.mods.drought > S.t ? 'drought' : rp > 1.6 ? 'wet' : null;
    const shot = this.w.snapshot?.(1200, 360);
    const band = `<div class="report-band"><div class="art" data-art-keys="${Art.chainScene({ season: sea, state }).filter(Boolean).join('|')}">${shot ? `<img src="${shot}" alt="The station this month">` : `<div class="plate" data-mood="${moodFor(g, R.m)}"><div class="sun"></div><div class="trees"></div></div>`}</div></div>`;
    const r12 = S.climate.rain.slice(-12), m12 = r12.map((_, i) => RAIN_MEAN[(R.m - r12.length + 1 + i + 12) % 12]), top = Math.max(...r12, ...m12, 1);
    const strip = `<div class="rain-strip" aria-label="Rainfall, last 12 months, against average">${r12.map((v, i) => `<i class="${i === r12.length - 1 ? 'now' : ''}" style="height:${Math.max(2, v / top * 100)}%" title="${v} mm (average ${m12[i]})"><u style="bottom:${m12[i] / top * 100}%"></u></i>`).join('')}</div><p class="cap" style="margin-top:2px">Rain over the last twelve months. Lines mark the long-run average.</p>`;
    // Headlines for the whole month (see R.pre in sim.js), and cash lines that add up to the cash headline:
    // the six biggest, then one line for the rest.
    const cashM = R.cashM ?? R.cash1 - R.cash0, profitM = R.profitMonth ?? R.profitM;
    const cashRows = R.cashBy.length > 7 ? [...R.cashBy.slice(0, 6), ['Everything else', R.cashBy.slice(6).reduce((a, [, v]) => a + v, 0)]] : R.cashBy;
    const html = `<div class="report">${band}<div class="from">Month report · ${esc(S.farmName)}</div><h1>${MONTHS_LONG[R.m]} ${g.year(R.t)}</h1>
      <div class="stat"><div><span class="l">Rainfall</span><span class="v">${R.weather.rain} mm</span><span class="l">${dryMonth ? `a dry-season month, average ${R.weather.mean} mm` : Math.abs(rp - 1) < 0.05 ? 'about average' : pct(Math.abs(rp - 1)) + (rp > 1 ? ' above' : ' below') + ' average'}</span></div><div><span class="l">Cash</span><span class="v ${cls(cashM)}">${signed(cashM)}</span><span class="l">now ${money(R.cash1)}</span></div><div><span class="l">Profit, accrual</span><span class="v ${cls(profitM)}">${signed(profitM)}</span><span class="l">for the month</span></div></div>
      ${strip}
      ${station ? `<h3>On the station</h3><div class="rows">${station}</div>` : ''}${salesTable}
      ${items ? `<h3>The month in detail</h3><div class="rep-items rows">${items}</div>` : ''}
      ${R.cashBy.length ? `<h3>Where the cash went</h3><div class="rows">${cashRows.map(([k, v]) => `<div class="row"><span class="k">${esc(k)}</span><span class="x ${cls(v)}">${signed(v)}</span></div>`).join('')}</div>${Math.abs(cashM - profitM) > 5000 ? `<p class="cap" style="margin-top:8px">Cash moved ${signed(cashM)} while accrual profit was ${signed(profitM)}. The gap is things like cattle sales (cash in, but little profit), changes in the herd's value, loan principal and depreciation.</p>` : ''}` : ''}
      ${R.news.length ? `<h3>From the Rural Wire</h3>${R.news.slice(0, 4).map(n => `<p style="margin:4px 0;font:0.95rem/1.5 var(--f-serif);color:var(--p-ink2)">${esc(n)}</p>`).join('')}` : ''}
      ${R.learned.length ? `<div class="concepts">New in your almanac<div style="margin-top:6px">${this.conceptChips(R.learned, R.learned)}</div></div>` : ''}
      <div class="btns" style="margin-top:18px"><button class="btn primary" data-act="modalNext">${S.over ? 'Continue' : R.events.length + g.S.ins.queue.length ? `Continue to ${plural(R.events.length + g.S.ins.queue.length, 'decision')}` : `Plan ${MONTHS_LONG[(R.m + 1) % 12]}`}</button></div></div>`;
    this.onNext = () => { this.hideModal(); next(); };
    this.showModal(html, { esc: this.onNext }); Art.hydrate($('#card'));
  };

  // ---------- Moments: a pause for the things that deserve one ----------
  P.moment = function (m, next) {
    if (!m) return next();
    const el = $('#moment');
    el.innerHTML = `<div class="m-art art" data-art-keys="${m.rain ? 'event:drought-breaks' : /drought|failed/i.test(m.h || '') ? 'event:drought' : ''}"></div><div class="k">${esc(m.k)}</div><h2>${esc(m.h)}</h2><p>${esc(m.p)}</p><small>Click to continue</small>`;
    el.classList.remove('hidden'); Art.hydrate(el);
    if (m.rain) this.sound?.cue?.('rainbreak');
    let done = false; const fin = () => { if (done) return; done = true; el.classList.add('hidden'); el.onclick = null; removeEventListener('keydown', key); clearTimeout(tm); next(); };
    const key = e => { if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); fin(); } };
    el.onclick = fin; setTimeout(() => addEventListener('keydown', key), 400); const tm = setTimeout(fin, 12000);
  };

  // ---------- Welcome: Priya walks you through the books ----------
  P.welcome = function (next) {
    const g = this.g, f = g.S.climate.forecast;
    const km = g.active().reduce((s, p) => s + g.meta(p.id).km2, 0), who = CAST.priya ? 'priya' : null;
    const body = `<p>Here's where we stand. You hold the pastoral lease over ${n0(km)} square kilometres, valued at about ${money(g.landMarket())}, with ${money(g.totalDebt())} owing to Rural Bank and ${money(g.S.cash)} in the account. There are ${n0(g.head())} Brahman cattle on the place, ${n0(g.S.herd.breeders)} of them breeders, drinking at ${g.waters()} waters.</p>
      <p>It is March and the wet is finishing. Whatever grass has grown is all the feed there is until November. Mustering opens in April: that is when calves are branded and weaned and the sale cattle are drafted, and it is the first money the station sees all year.${f ? ` The Bureau's outlook gives a ${pct(f.el)} chance of El Niño, which means a late, light wet, and ${pct(f.la)} of La Niña.` : ''}</p>
      <p>Keep an eye on cash. Wages, fuel and interest go out every month, and cattle are only sold from April to October. Your list for each month is at the top left, and Leanne, your insurance broker, has your policies ready to review.</p>`;
    const dossier = `<div class="scene"><span>Priya, your accountant</span><span>${g.label()}</span></div><h1 id="encTitle">Welcome to ${esc(g.S.farmName)}</h1>${who ? `<p class="opener">${esc(CAST[who].open[1])}</p>` : ''}<div class="body">${body}</div>${this.factsHtml([['Lease, market value', money(g.landMarket())], ['Owing to Rural Bank', money(g.totalDebt())], ['Cash', money(g.S.cash)], ['Cattle', n0(g.head())]])}<div class="btns"><button class="btn primary" data-act="modalNext">Take a look around</button><button class="btn" data-act="menuAct" data-v="help">How to play</button></div>`;
    this.encOpen(`${this.backdrop({}, null)}<div class="stage">${who ? this.whoCol(who, 'neutral') : '<div class="who-col"></div>'}<div class="dossier paper">${dossier}</div></div>`, { cls: 'minor' });
    this.onNext = () => { this.encClose(); next && next(); };
  };

  // ---------- The final appraisal ----------
  P.ending = function (a, next) {
    const g = this.g, S = g.S, st = ensure(S);
    const why = S.ended === 'receivership' ? `Rural Bank appointed receivers. The station will be sold to repay its debts.${g.linked ? ' New owners take it on next March, and you can play it again from the map then.' : ''}` : S.ended === 'sold' ? `You sold to Meridian Pastoral in ${g.label(S.t)}.` : `${plural(Math.round(g.gameMonths / 12), 'year')} are up. The bank has asked for a full appraisal.`;
    const key = S.ended === 'receivership' ? 'branding:ending-receivership' : S.ended === 'sold' ? 'branding:ending-sold' : 'branding:ending';
    const shot = this.w.snapshot?.(1400, 420);
    const story = st.chron.filter(e => e.kind !== 'event' || /muster|drought|wet|fire|bore|Lancewood|export/i.test(e.h)).slice(-7);
    this.showModal(`<div class="report-band" style="height:190px"><div class="art" data-art-keys="${key}|branding:ending">${shot ? `<img src="${shot}" alt="">` : `<div class="plate" data-mood="dusk"><div class="sun"></div><div class="trees"></div></div>`}</div></div><div class="from">Final appraisal</div><h1>${esc(S.farmName)}</h1><div class="body">${why}</div>
      <div style="display:flex;gap:26px;align-items:center;flex-wrap:wrap;margin:6px 0 14px"><div class="grade">${a.grade}</div><div style="flex:1 1 240px" class="rows">
      <div class="row"><span class="k">Your net worth</span><span class="x">${money(a.nw)}</span></div>
      <div class="row"><span class="k">${a.months < 12 ? `Change in ${plural(a.months, 'month')}` : 'Growth a year'}</span><span class="x ${cls(a.cagr)}">${(a.cagr * 100).toFixed(1)}%</span></div>
      <div class="row"><span class="k">Land condition, of 100</span><span class="x">${Math.round(a.country ?? a.soil)}</span></div>
      <div class="row"><span class="k">Reputation</span><span class="x">${Math.round(a.rep)}</span></div>
      <div class="row"><span class="k">Concepts discovered</span><span class="x">${a.learned} of ${a.total}</span></div></div></div>
      <p class="cap">The rating weighs growth in your share of net worth at market value most heavily, then the condition of the country, reputation and what you learned.${S.nw0 ? ` You started at ${money(S.nw0)}.` : ''}</p>
      ${story.length ? `<h3>The years on the station</h3><div class="chron">${story.map(e => `<div class="e ${e.kind}"><div class="d">${g.label(e.t)}</div><div class="h">${esc(e.h)}</div>${e.b ? `<div class="b">${esc(e.b)}</div>` : ''}</div>`).join('')}</div>` : ''}
      <div class="btns"><button class="btn primary" data-act="menuAct" data-v="title">${g.linked ? 'Back to the map' : 'Run it again'}</button><button class="btn" data-act="modalNext">Look around</button></div>${g.linked ? '' : '<p class="cap" style="margin-top:8px">Run it again takes you to the title screen, where you can start a new station. This one stays saved.</p>'}`);
    $('#card').classList.add('wide'); Art.hydrate($('#card'));
    this.onNext = () => { this.hideModal(); next && next(); };
  };

  // ---------- Weather: the meteorological record ----------
  P.tab_weather = function () {
    const g = this.g, S = g.S, C = S.climate, m = g.moy(), r = C.rain, n = r.length;
    const last = r[n - 1] ?? 0, lastMean = RAIN_MEAN[(m + 11) % 12];
    const ws = wetSoFar(r, m), wsShare = ws.mean > 0 ? ws.total / ws.mean : 1, r12 = r.slice(-12).reduce((a, b) => a + b, 0);
    const drought = S.mods.drought > S.t, sub = 'letter-spacing:0;text-transform:none;font:italic .8rem var(--f-serif)';
    let h = `<div class="wx-grid"><div><span class="l">Last month</span><span class="v">${last} mm</span><span class="l" style="${sub}">average ${lastMean} mm</span></div><div><span class="l">${ws.live ? 'This wet so far' : 'The last wet'}</span><span class="v ${ws.months >= 3 && wsShare < 0.62 ? 'neg' : ''}">${n0(ws.total)} mm</span><span class="l" style="${sub}">${ws.months ? `${pct(wsShare)} of the usual ${n0(ws.mean)} mm${ws.live ? ' by now' : ''}` : 'the season starts in November'}</span></div><div><span class="l">Turkey nest dam</span><span class="v ${C.dam < 0.2 ? 'neg' : ''}">${pct(C.dam)}</span><span class="l" style="${sub}">${C.dam < 0.15 ? 'nearly dry' : C.dam < 0.35 ? 'low' : C.dam > 0.85 ? 'full' : 'holding'}</span></div></div>`;
    h += `<p>The Barkly gets about ${RAIN_YEAR} mm in an average year, and about ${WET_MEAN} mm of it falls from November to March. Grass grows in the wet and at no other time. What stands in the paddocks in April has to feed every animal until the storms come back.${r.length >= 12 ? ` The last twelve months brought ${n0(r12)} mm.` : ''}</p>`;
    if (drought) h += `<div class="note"><b>Drought declared.</b> The wet failed and the district is officially in drought. Farm Management Deposits can be withdrawn early. There will be little new grass until the next wet, so the question is how many cattle to carry through.</div>`;
    if (!g.roadsOpen()) h += `<div class="note">The roads are cut. Black soil is impassable when wet, so no road trains move until the country dries, usually in April.</div>`;
    const span = Math.min(24, n), months = r.slice(-span).map((v, i) => [v, RAIN_MEAN[(m - span + i + 12 * 3) % 12], (m - span + i + 12 * 3) % 12]);
    this.charts.rainChart = w => rainBars(w, months);
    h += `<h3>Rainfall, last ${span} months</h3><div class="fig" id="rainChart" aria-label="Monthly rainfall against average"></div><p class="cap">Bars are the homestead gauge. The stepped line is the long-run average for each month.</p>`;
    const f = C.forecast;
    h += `<h3>Seasonal outlook <span style="font:italic .82rem var(--f-serif);color:var(--p-ink3)">${f ? `issued ${g.label(f.issued)}` : 'not yet issued'}</span></h3>`;
    h += f ? this.outlookBars() : `<p>The Bureau issues its outlook for the wet in September and a firmer one in November.</p>`;
    // Rain cover: sold September and October, covers November to March, settles in April.
    const rc = S.ins?.rain, dws = wetSoFar(C.station || [], m);
    h += `<h3>Wet-season rainfall cover</h3>`;
    if (rc) h += `<div class="note">You hold cover paying <b>${money(rc.tick)}</b> for every millimetre the district gauge falls short of ${rc.strike} mm from November to March. ${dws.live || m === 3 ? `The district gauge has ${n0(dws.total)} mm so far. ${dws.total >= rc.strike ? 'That is over the mark, so nothing would be paid.' : `If the season ended today it would pay about ${money(Math.min(rc.limit, rc.strike - dws.total) * rc.tick)}.`}` : 'The season starts in November.'} It settles in April.</div>`;
    else h += `<p>${g.rainWindow?.() ? 'On sale now. ' : 'Sold in September and October only. '}It pays a fixed amount for every millimetre the district gauge falls short of 300 mm between November and March, and settles in April. It is priced on the Bureau outlook, so it is cheapest before a poor wet looks likely.</p>${g.rainWindow?.() ? '<div class="btns"><button class="btn small" data-act="tab" data-id="insurance">Price it in Insurance</button></div>' : ''}`;
    h += `<h3>Feed left in each paddock</h3><div class="list">${g.active().map(p => { const fm = g.feedMonths(p), stocked = p.ae >= 20; return `<button class="item" data-act="pad" data-id="${p.id}" style="grid-template-columns:minmax(0,1fr) 120px"><div><div class="t">${esc(g.meta(p.id).name)}</div><div class="s">${stocked ? `${n0(p.ae)} adult equivalents` : 'No cattle'}</div></div><div><div class="meter"><i class="${stocked && fm < 3 ? 'r' : 'g'}" style="width:${stocked ? Math.min(100, fm / 12 * 100) : 100}%"></i></div><div class="s" style="text-align:right">${!stocked ? 'spare' : fm >= 24 ? '24 months or more' : fm.toFixed(fm < 2 ? 1 : 0) + ' months'}</div></div></button>`; }).join('')}</div>`;
    h += `<p class="cap">How long the standing feed would last at today's cattle numbers. The district gauge at the weather station is what rainfall cover pays on. It can read differently from your own, which is called basis risk.</p>`;
    return ['Weather', drought ? 'Drought declared' : `${MONTHS_LONG[m]}: ${SEASON[m].toLowerCase()}`, h];
  };

  // ---------- News: the regional paper ----------
  P.tab_news = function () {
    const g = this.g, S = g.S, news = S.news || [];
    let h = `<div class="masthead"><b>The Barkly Advocate</b><span><span>${g.label()}</span><span>Tennant Creek</span><span>Incorporating the Rural Wire</span></span></div>`;
    const px = [['Darwin steers', g.exportShut() ? null : g.priceKg('export', 'steers2'), '/kg'], ['Queensland stores', g.priceKg('south', 'steers2'), '/kg'], ['Cull cows', g.priceKg('meatworks', 'culls'), '/kg'], ['Diesel', g.dieselAUD(), '/L'], ['Dollar', S.macro.fx, ' US']];
    h += `<div class="stat" style="margin-top:0">${px.map(([l, v, u]) => `<div><span class="l">${l}</span><span class="v" style="font-size:1.08rem">${v == null ? 'Shut' : `${u === ' US' ? '' : '$'}${v.toFixed(u === ' US' ? 3 : 2)}<span style="font:0.72rem var(--f-sans);color:var(--p-ink3)">${u}</span>`}</span></div>`).join('')}</div>`;
    if (!news.length) return ['News', 'Local paper', h + `<p class="cap">A quiet week on the tableland. The paper fills as the months go by.</p>`];
    const [lead, ...rest] = news;
    h += `<div class="story-item lead"><div class="dl">${g.label(lead.t)}</div><div class="hl">${esc(headline(lead.text))}</div><p>${esc(lead.text)}</p></div>`;
    let lastT = lead.t;
    h += `<div class="cols2">`;
    for (const n of rest.slice(0, 36)) { h += `<div class="story-item">${n.t !== lastT ? `<div class="dl">${g.label(n.t)}</div>` : ''}<div style="font:0.9rem/1.45 var(--f-serif);color:var(--p-ink)">${esc(n.text)}</div></div>`; lastT = n.t; }
    h += `</div>`;
    return ['News', 'The district paper and the Rural Wire', h];
  };
}

function headline(t) { const s = t.split(/[.:]/)[0]; return s.length > 90 ? s.slice(0, 88) + '…' : s; }
function rainBars(W, months) {
  const H = 150, L = 34, R = 6, T = 8, B = 22, n = months.length, top = Math.max(...months.map(x => Math.max(x[0], x[1])), 10) * 1.1;
  const bw = (W - L - R) / n, ys = v => T + (1 - v / top) * (H - T - B);
  const ticks = [0, Math.round(top / 2 / 10) * 10, Math.round(top * 0.9 / 10) * 10];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Rainfall by month">${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="rgba(43,40,34,.12)"/><text x="${L - 5}" y="${ys(t) + 4}" text-anchor="end">${t}</text>`).join('')}
    ${months.map(([v, mean], i) => `<rect x="${(L + i * bw + 1.5).toFixed(1)}" y="${ys(v).toFixed(1)}" width="${Math.max(1, bw - 3).toFixed(1)}" height="${(H - B - ys(v)).toFixed(1)}" fill="${i === n - 1 ? '#9A5236' : '#414E60'}" fill-opacity="${i === n - 1 ? 1 : 0.72}"><title>${MONTHS[months[i][2]]}: ${v} mm (average ${mean})</title></rect>`).join('')}
    <path d="${months.map(([, mean], i) => `${i ? 'L' : 'M'}${(L + i * bw + 1).toFixed(1)},${ys(mean).toFixed(1)}H${(L + (i + 1) * bw - 1).toFixed(1)}`).join('')}" fill="none" stroke="#2B2822" stroke-width="1.4"/>
    ${months.map(([, , mm], i) => (i % 3 === 0 || i === n - 1) ? `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${MONTHS[mm]}</text>` : '').join('')}</svg>`;
}
