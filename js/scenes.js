// Scenes: how events, claims, month reports, the welcome and the ending are presented.
// Major moments become encounters (camera flies to the place, letterbox, portrait, dossier);
// routine news arrives as a newspaper dispatch or a bulletin. The decision logic is the original:
// every choice still calls game.resolveEvent / game.settleClaim with the same index.
import { EVENTS } from './events.js';
import { POLICIES, MONTHS_LONG, MONTHS, RAIN_MEAN, CONCEPTS, CROPS, PADDOCKS } from './data.js';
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
const KEY_CINE = 'kurrajong-cinematic';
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
    const el = $('#encounter'); el.classList.add('hidden'); el.innerHTML = ''; this.onChoice = null; this.onNext = null;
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
    return `<div class="who-col">${portraitHtml(id, { expr, size: 360, cls: 'big-portrait' })}<div class="nameplate"><div class="n">${esc(c.name)}</div><div class="r">${esc(c.role)}${c.org && c.org !== 'Kurrajong Downs' ? ', ' + esc(c.org) : ''}</div>${id !== 'marg' ? `<div class="rel">${standingText(id, v)} ${standingPips(v)}</div>` : ''}</div></div>`;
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
    const html = `${this.backdrop(st, id)}<div class="stage">${who ? this.whoCol(who, st.expr) : '<div class="who-col"></div>'}<div class="dossier paper">${dossier}</div></div><div class="skiphint">Choose to continue · keys 1 to ${chs.length}</div>`;
    this.sound?.cue?.(st.tier === 'major' ? 'major' : 'minor', id);
    this.encOpen(html, { cls: `${st.tier}${inst || !who ? ' inst' : ''}`, focus: st.focus, scene: st.scene, shot: st.shot });
    this.onChoice = i => {
      const res = g.resolveEvent(id, i);
      afterEvent(g, e, i, res, chs[i]?.label);
      this.hooks.changed(); this.refresh();
      const after = () => this.runClaims(next);
      if (res === 'open:annual') { this.encClose(); this.lt = 'is'; this.ly = g.S.ledger.years.length - 1; this.openTab('ledger'); after(); return; }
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
      ? `<div class="dispatch"><div class="masthead"><b>The Rural Wire</b><span><span>${g.label()}</span><span>Markets · Policy · The land</span><span>Yarran edition</span></span></div><div class="from">${esc(st.kick || 'Breaking')}</div><h1>${esc(e.title)}</h1><p class="standfirst">${esc(first)}</p><div class="body ${rest.join(' ').length > 260 ? 'cols' : ''}"><p>${esc(rest.join(' ') || first)}</p></div>${this.factsHtml(st.facts?.(g)).replace('class="facts"', 'class="stat"')}${this.choicesHtml(chs)}${e.concepts?.length ? `<div class="concepts">Concepts in play<div style="margin-top:6px">${this.conceptChips(e.concepts)}</div></div>` : ''}</div>`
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
    return `<div style="margin:4px 0 14px">${[['El Niño', f.el, 'Drier than usual'], ['Neutral', n, 'Near average'], ['La Niña', f.la, 'Wetter than usual']].map(([l, v, s]) => `<div class="prob"><span>${l}</span><span class="bar"><i style="width:${Math.round(v * 100)}%"></i></span><b>${pct(v)}</b></div>`).join('')}<p class="cap">${f.sharp ? 'Updated outlook. Confidence is higher now.' : 'Early outlook. A firmer update follows in May.'}</p></div>`;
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
    const g = this.g, rp = R.weather.rain / R.weather.mean, S = g.S;
    const items = R.items.filter(i => i.text).slice(0, 14).map(i => `<div class="row"><span class="k">${esc(i.text)}</span><span class="x ${i.amt !== undefined ? cls(i.amt) : ''}">${i.amt !== undefined && Math.abs(i.amt) > 0.5 ? signed(i.amt) : ''}</span></div>`).join('');
    const sea = seasonKey(R.m), state = S.mods.drought > S.t ? 'drought' : rp > 1.6 ? 'wet' : null;
    const shot = this.w.snapshot?.(1200, 360);
    const band = `<div class="report-band"><div class="art" data-art-keys="${Art.chainScene({ season: sea, state }).filter(Boolean).join('|')}">${shot ? `<img src="${shot}" alt="The farm this month">` : `<div class="plate" data-mood="${moodFor(g, R.m)}"><div class="sun"></div><div class="trees"></div></div>`}</div></div>`;
    const r12 = S.climate.rain.slice(-12), m12 = r12.map((_, i) => RAIN_MEAN[(R.m - r12.length + 1 + i + 12) % 12]), top = Math.max(...r12, ...m12, 1);
    const strip = `<div class="rain-strip" aria-label="Rainfall, last 12 months, against average">${r12.map((v, i) => `<i class="${i === r12.length - 1 ? 'now' : ''}" style="height:${Math.max(2, v / top * 100)}%" title="${v} mm (average ${m12[i]})"><u style="bottom:${m12[i] / top * 100}%"></u></i>`).join('')}</div><p class="cap" style="margin-top:2px">Rain over the last twelve months. Lines mark the long-run average.</p>`;
    const html = `<div class="report">${band}<div class="from">Month report · ${esc(S.farmName)}</div><h1>${MONTHS_LONG[R.m]} ${g.year(R.t)}</h1>
      <div class="stat"><div><span class="l">Rainfall</span><span class="v">${R.weather.rain} mm</span><span class="l">${Math.abs(rp - 1) < 0.05 ? 'about average' : pct(Math.abs(rp - 1)) + (rp > 1 ? ' above' : ' below') + ' average'}</span></div><div><span class="l">Cash</span><span class="v ${cls(R.cash1 - R.cash0)}">${signed(R.cash1 - R.cash0)}</span><span class="l">now ${money(R.cash1)}</span></div><div><span class="l">Profit, accrual</span><span class="v ${cls(R.profitM)}">${signed(R.profitM)}</span><span class="l">for the month</span></div></div>
      ${strip}
      ${items ? `<h3>On the farm</h3><div class="rep-items rows">${items}</div>` : ''}
      ${R.cashBy.length ? `<h3>Where the cash went</h3><div class="rows">${R.cashBy.slice(0, 7).map(([k, v]) => `<div class="row"><span class="k">${esc(k)}</span><span class="x ${cls(v)}">${signed(v)}</span></div>`).join('')}</div>${Math.abs((R.cash1 - R.cash0) - R.profitM) > 5000 ? `<p class="cap" style="margin-top:8px">Cash moved ${signed(R.cash1 - R.cash0)} while accrual profit was ${signed(R.profitM)}. The gap is things like loan principal, unsold grain, livestock value changes and depreciation.</p>` : ''}` : ''}
      ${R.news.length ? `<h3>From the Rural Wire</h3>${R.news.slice(0, 4).map(n => `<p style="margin:4px 0;font:0.95rem/1.5 var(--f-serif);color:var(--p-ink2)">${esc(n)}</p>`).join('')}` : ''}
      ${R.learned.length ? `<div class="concepts">New in your almanac<div style="margin-top:6px">${this.conceptChips(R.learned, R.learned)}</div></div>` : ''}
      <div class="btns" style="margin-top:18px"><button class="btn primary" data-act="modalNext">${R.events.length + g.S.ins.queue.length ? `Continue to ${plural(R.events.length + g.S.ins.queue.length, 'decision')}` : `Plan ${MONTHS_LONG[(R.m + 1) % 12]}`}</button></div></div>`;
    this.onNext = () => { this.hideModal(); next(); };
    this.showModal(html, { esc: this.onNext }); Art.hydrate($('#card'));
  };

  // ---------- Moments: a pause for the things that deserve one ----------
  P.moment = function (m, next) {
    if (!m) return next();
    const el = $('#moment');
    el.innerHTML = `<div class="m-art art" data-art-keys="${m.rain ? 'event:drought-breaks' : m.h === 'Drought' ? 'event:drought' : ''}"></div><div class="k">${esc(m.k)}</div><h2>${esc(m.h)}</h2><p>${esc(m.p)}</p><small>Click to continue</small>`;
    el.classList.remove('hidden'); Art.hydrate(el);
    if (m.rain) this.sound?.cue?.('rainbreak');
    let done = false; const fin = () => { if (done) return; done = true; el.classList.add('hidden'); el.onclick = null; removeEventListener('keydown', key); clearTimeout(tm); next(); };
    const key = e => { if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); fin(); } };
    el.onclick = fin; setTimeout(() => addEventListener('keydown', key), 400); const tm = setTimeout(fin, 12000);
  };

  // ---------- Welcome: Sunil walks you through the books ----------
  P.welcome = function (next) {
    const g = this.g, f = g.S.climate.forecast;
    const body = `<p>Here's where we stand. You own 1,350 ha, valued at about ${money(g.landMarket())}, with ${money(g.totalDebt())} owing to Rural Bank and ${money(g.S.cash)} in the account. There are 1,600 Merino ewes on Top Hill and Stony Rise, and sorghum on Red Gum that's nearly ready.</p>
      <p>Your first big decision comes in April: what to sow on Creek Flat, Windmill and Back Paddock, how much nitrogen to put on, and whether to insure.${f ? ` The Bureau's early outlook gives a ${pct(f.el)} chance of a dry El Niño winter and ${pct(f.la)} of a wet La Niña.` : ''}</p>
      <p>Keep an eye on cash. Sowing costs hundreds of thousands, and harvest doesn't pay until spring. Your list for each month is at the top left, and Leanne, your insurance broker, has your policies ready to review.</p>`;
    const dossier = `<div class="scene"><span>Sunil, your accountant</span><span>${g.label()}</span></div><h1 id="encTitle">Welcome to ${esc(g.S.farmName)}</h1><p class="opener">${esc(CAST.sunil.open[1])}</p><div class="body">${body}</div>${this.factsHtml([['Land, market value', money(g.landMarket())], ['Owing to Rural Bank', money(g.totalDebt())], ['Cash', money(g.S.cash)], ['Ewes', '1,600']])}<div class="btns"><button class="btn primary" data-act="modalNext">Take a look around</button><button class="btn" data-act="menuAct" data-v="help">How to play</button></div>`;
    this.encOpen(`${this.backdrop({}, null)}<div class="stage">${this.whoCol('sunil', 'neutral')}<div class="dossier paper">${dossier}</div></div>`, { cls: 'minor' });
    this.onNext = () => { this.encClose(); next && next(); };
  };

  // ---------- The final appraisal ----------
  P.ending = function (a, next) {
    const g = this.g, S = g.S, st = ensure(S);
    const why = S.ended === 'receivership' ? 'Rural Bank appointed receivers. The farm will be sold to repay its debts.' : S.ended === 'sold' ? `You sold to Agrimax in ${g.label(S.t)}.` : 'Five years are up. The bank has asked for a full appraisal.';
    const key = S.ended === 'receivership' ? 'branding:ending-receivership' : S.ended === 'sold' ? 'branding:ending-sold' : 'branding:ending';
    const shot = this.w.snapshot?.(1400, 420);
    const story = st.chron.filter(e => e.kind !== 'event' || /harvest|drought|Kelly/i.test(e.h)).slice(-7);
    this.showModal(`<div class="report-band" style="height:190px"><div class="art" data-art-keys="${key}|branding:ending">${shot ? `<img src="${shot}" alt="">` : `<div class="plate" data-mood="dusk"><div class="sun"></div><div class="trees"></div></div>`}</div></div><div class="from">Final appraisal</div><h1>${esc(S.farmName)}</h1><div class="body">${why}</div>
      <div style="display:flex;gap:26px;align-items:center;flex-wrap:wrap;margin:6px 0 14px"><div class="grade">${a.grade}</div><div style="flex:1 1 240px" class="rows">
      <div class="row"><span class="k">Your net worth</span><span class="x">${money(a.nw)}</span></div>
      <div class="row"><span class="k">Growth a year</span><span class="x ${cls(a.cagr)}">${(a.cagr * 100).toFixed(1)}%</span></div>
      <div class="row"><span class="k">Average soil health</span><span class="x">${Math.round(a.soil)}</span></div>
      <div class="row"><span class="k">Reputation</span><span class="x">${Math.round(a.rep)}</span></div>
      <div class="row"><span class="k">Concepts discovered</span><span class="x">${a.learned} of ${a.total}</span></div></div></div>
      <p class="cap">The rating weighs growth in your share of net worth at market value most heavily, then soil, reputation and what you learned. You started at $4.39M.</p>
      ${story.length ? `<h3>The years on the land</h3><div class="chron">${story.map(e => `<div class="e ${e.kind}"><div class="d">${g.label(e.t)}</div><div class="h">${esc(e.h)}</div>${e.b ? `<div class="b">${esc(e.b)}</div>` : ''}</div>`).join('')}</div>` : ''}
      <div class="btns"><button class="btn primary" data-act="menuAct" data-v="new">Farm again</button><button class="btn" data-act="modalNext">Look around</button></div>`);
    $('#card').classList.add('wide'); Art.hydrate($('#card'));
    this.onNext = () => { this.hideModal(); next && next(); };
  };

  // ---------- Weather: the meteorological record ----------
  P.tab_weather = function () {
    const g = this.g, S = g.S, C = S.climate, m = g.moy(), r = C.rain, n = r.length;
    const last = r[n - 1] ?? 0, lastMean = RAIN_MEAN[(m + 11) % 12];
    const r6 = r.slice(-6), m6 = r6.map((_, i) => RAIN_MEAN[(m - r6.length + i + 12) % 12]), p6 = r6.reduce((a, b) => a + b, 0) / Math.max(1, m6.reduce((a, b) => a + b, 0));
    const drought = S.mods.drought > S.t;
    let h = `<div class="wx-grid"><div><span class="l">Last month</span><span class="v">${last} mm</span><span class="l" style="letter-spacing:0;text-transform:none;font:italic .8rem var(--f-serif)">average ${lastMean} mm</span></div><div><span class="l">Six months</span><span class="v ${p6 < 0.6 ? 'neg' : ''}">${pct(p6)}</span><span class="l" style="letter-spacing:0;text-transform:none;font:italic .8rem var(--f-serif)">of average</span></div><div><span class="l">House dam</span><span class="v ${C.dam < 0.2 ? 'neg' : ''}">${pct(C.dam)}</span><span class="l" style="letter-spacing:0;text-transform:none;font:italic .8rem var(--f-serif)">${C.dam < 0.15 ? 'carting water' : C.dam < 0.35 ? 'low' : C.dam > 0.85 ? 'full' : 'holding'}</span></div></div>`;
    if (drought) h += `<div class="note"><b>Drought declared.</b> The district is officially in drought. Farm Management Deposits can be withdrawn early, lamb prices are soft, and stock need carting water if the dam drops below 15%.</div>`;
    const span = Math.min(24, n), months = r.slice(-span).map((v, i) => [v, RAIN_MEAN[(m - span + i + 12 * 3) % 12], (m - span + i + 12 * 3) % 12]);
    this.charts.rainChart = w => rainBars(w, months);
    h += `<h3>Rainfall, last ${span} months</h3><div class="fig" id="rainChart" aria-label="Monthly rainfall against average"></div><p class="cap">Bars are the farm's own gauge. The line is the long-run average for each month.</p>`;
    const f = C.forecast;
    h += `<h3>Seasonal outlook <span style="font:italic .82rem var(--f-serif);color:var(--p-ink3)">${f ? `issued ${g.label(f.issued)}` : 'not yet issued'}</span></h3>`;
    h += f ? this.outlookBars() : `<p>The Bureau issues its winter outlook in April and a sharper update in May.</p>`;
    h += `<h3>Stored soil moisture</h3><div class="list">${g.active().map(p => { const mm = Math.round(p.crop ? p.crop.moist0 : p.moisture); return `<div class="item" style="grid-template-columns:minmax(0,1fr) 120px"><div><div class="t">${esc(g.meta(p.id).name)}</div><div class="s">${p.crop ? CROPS[p.crop.type].name + ' in the ground' : p.use === 'pasture' ? 'Pasture' : 'Fallow'}</div></div><div><div class="meter"><i class="b" style="width:${Math.min(100, mm / 150 * 100)}%"></i></div><div class="s" style="text-align:right">${mm} mm</div></div></div>`; }).join('')}</div>`;
    h += `<p class="cap">Fallow paddocks bank rain as soil moisture for the next crop. The ${C.station ? 'Yarran weather station' : 'district station'} reading is what rainfall index cover pays on, so your own gauge and the station can disagree.</p>`;
    return ['Weather', drought ? 'Drought declared' : `${MONTHS_LONG[m]}: ${['summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter', 'winter', 'winter', 'spring', 'spring', 'spring', 'summer'][m]}`, h];
  };

  // ---------- News: the regional paper ----------
  P.tab_news = function () {
    const g = this.g, S = g.S, news = S.news || [];
    let h = `<div class="masthead"><b>The Yarran Valley Advocate</b><span><span>${g.label()}</span><span>Est. 1911</span><span>Incorporating the Rural Wire</span></span></div>`;
    const px = [['Wheat', g.price('wheat'), '/t'], ['Barley', g.price('barley'), '/t'], ['Canola', g.price('canola'), '/t'], ['Wool', g.woolPrice(), '/kg'], ['Lamb', g.lambPrice(), '/hd']];
    h += `<div class="stat" style="margin-top:0">${px.map(([l, v, u]) => `<div><span class="l">${l}</span><span class="v" style="font-size:1.08rem">$${v < 20 ? v.toFixed(2) : Math.round(v)}<span style="font:0.72rem var(--f-sans);color:var(--p-ink3)">${u}</span></span></div>`).join('')}</div>`;
    if (!news.length) return ['News', 'Local paper', h + `<p class="cap">A quiet week in the valley. The paper fills as the months go by.</p>`];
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
