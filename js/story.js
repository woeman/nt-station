// Story mode's engine. The player comes home to Kurrajong Downs after the January fire; Marg Kelly, their
// grandmother and the shire's mayor, is holding Yarran together. What people say, and what follows from what
// the player does, is the script in story-script.js. This file plays it: conversations on the encounter shell,
// first-person walks over the 3D farm, the December fires, the year-end summaries and the District record.
//
// Story mode is allowed to change the economy: its costs and payments go through the ordinary books
// (game.pay / game.earn / game.addLoss). Classic mode never creates S.saga, and castClassic() puts back every
// piece of text story mode changes, so classic's books and words are untouched.
import { Game } from './sim.js';
import { EVENTS } from './events.js';
import { PADDOCKS } from './data.js';
import * as Art from './assets.js';
import { CAST, portraitHtml, standing, adjust, record, standingText, standingPips, esc } from './narrative.js';
import { full, paras, trust, F, remember, sites } from './story-util.js';
import { PEOPLE, GRAN, DISTRICT_PEOPLE, EVENT_TEXT, PAD_NAMES, C, CHAT, CHAT_EXPR, PLACES, WALKS, BEATS, districtMonth, fireOdds, fireText, yearEndRows, granLine, yearEndLook } from './story-script.js';
export { FIRE_TRAIL, CROSSING_TRACK } from './gfx/sites.js';

const SAGA_V = 4;
const money = n => '$' + Math.round(n).toLocaleString('en-AU');

// ---------- Cast and text: story mode on and off ----------
const CLASSIC = { cast: {}, events: {}, pads: {} };
for (const id of ['marg', ...Object.keys(PEOPLE)]) if (CAST[id]) CLASSIC.cast[id] = { ...CAST[id] };
for (const id of Object.keys(EVENT_TEXT)) { const e = EVENTS.find(x => x.id === id); if (e) CLASSIC.events[id] = { title: e.title, from: e.from, body: e.body, choices: e.choices }; }
for (const id of Object.keys(PAD_NAMES)) { const p = PADDOCKS.find(x => x.id === id); if (p) CLASSIC.pads[id] = p.name; }

// Register the story cast (portraits, standing, almanac), make Marg the grandmother, and swap in story text.
export function castStory() {
  for (const [id, p] of Object.entries(PEOPLE)) CAST[id] = { ...(CLASSIC.cast[id] || {}), ...p, story: true };
  Object.assign(CAST.marg, GRAN);
  for (const [id, t] of Object.entries(EVENT_TEXT)) {
    const e = EVENTS.find(x => x.id === id); if (!e) continue;
    Object.assign(e, { title: t.title, from: t.from, body: g => t.body(g, money) });
    // The classic choices do the work; story mode only rewords what they say afterwards (t.after).
    const orig = CLASSIC.events[id].choices;
    if (t.after) e.choices = g => orig(g).map((c, i) => (c.act ? { ...c, act: g2 => t.after(g2, i, c.act(g2)) } : c));
  }
  for (const [id, n] of Object.entries(PAD_NAMES)) { const p = PADDOCKS.find(x => x.id === id); if (p) p.name = n; }
  globalThis.__kdStory = true; document.body.classList.add('story');
}
// Back to the classic cast and text, exactly as it was.
export function castClassic() {
  for (const id of Object.keys(PEOPLE)) { if (CLASSIC.cast[id]) CAST[id] = { ...CLASSIC.cast[id] }; else delete CAST[id]; }
  Object.assign(CAST.marg, CLASSIC.cast.marg);
  for (const [id, t] of Object.entries(CLASSIC.events)) Object.assign(EVENTS.find(x => x.id === id), t);
  for (const [id, n] of Object.entries(CLASSIC.pads)) PADDOCKS.find(x => x.id === id).name = n;
  globalThis.__kdStory = false; document.body.classList.remove('story');
}
export const isStory = g => !!(g && g.S && g.S.saga);

// ---------- Starting, and loading older saves ----------
export function newStory(name) {
  castStory();
  const g = Game.create((Date.now() ^ (Math.random() * 1e9)) & 0x7fffffff, name || 'Kurrajong Downs');
  const S = g.S;
  S.saga = {
    v: SAGA_V, beat: 'home', done: {}, flags: {}, mem: Object.fromEntries(['marg', ...DISTRICT_PEOPLE, 'diane', 'mel'].map(id => [id, []])),
    trail: 'blocked', crossing: 'undercut', pub: 0.5, pubOpen: true, brigade: 0.4, store: 'shut', bank: null, hannah: null, hazard: null,
    promise: null, chats: {}, spent: { district: 0 }, lastFire: -2,
  };
  // The fire came through in January: burnt country for a while yet, and the clean-up already paid for.
  S.mods.burnt = 5;
  g.pay('Fire clean-up, fencing and hay lost in January', 'xRepairs', 42000);
  record(S, { kind: 'setback', h: 'Home after the fire', b: 'The January fire burnt the hill paddocks and the boundary fences. Gran asked you to come home.' });
  return g;
}
// A story save from an earlier version: keep what happened, and don't replay every new scene from the months
// already past at once.
export function upgradeSaga(S) {
  const s = S && S.saga; if (!s || s.v >= SAGA_V) return;
  if (s.done.firetest) { s.done.fire1 = 1; s.done.year1 = 1; }
  for (const b of BEATS) if (b.t < S.t) s.done[b.id] = 1;
  if (s.store === undefined) s.store = 'shut';
  // Version 4: the fire scar's age, and selling at next summer now leads into a last year instead of ending.
  if (s.lastFire === undefined) s.lastFire = (S.mods.burnt || 0) > 5 ? S.mods.burnt - 4 : -2;
  if (s.ending === 'sold' && s.complete && S.t < 21 && !s.done.finale) s.complete = 0;
  s.v = SAGA_V;
}

// ---------- Running the story ----------
// After a month's events: the district's money and drift, then whichever scenes are due. done() continues the
// month's flow.
export function runStory(g, ui, done) {
  if (!isStory(g)) return done();
  const s = g.S.saga;
  if (g.S.t > 0 && s.lastMonth !== g.S.t) { s.lastMonth = g.S.t; districtMonth(g); ui.w.setSites?.(sites(s)); }
  const next = () => {
    const b = !s.complete && BEATS.find(b => !s.done[b.id] && g.S.t >= b.t);
    if (!b) { ui.hooks.changed(); ui.refresh(); return done(); }
    s.done[b.id] = 1;
    if (b.if && !b.if(g)) return next();
    s.beat = b.id;
    ui.playBeat(b, () => { ui.w.setSites?.(sites(s)); ui.runClaims(next); });
  };
  next();
}

const val = (x, g) => (typeof x === 'function' ? x(g) : x);
const mems = m => (!m ? [] : Array.isArray(m[0]) ? m : [m]);

// ---------- The interface ----------
export function installStory(UI) {
  const P = UI.prototype;

  P.playBeat = function (b, done) {
    const runs = [].concat(val(b.run, this.g)), step = () => {
      const r = runs.shift(); if (!r) return done();
      if (r.startsWith('fire:')) return this.fireTest(+r.slice(5), step);
      if (r.startsWith('yearEnd:')) return this.yearEnd(+r.slice(8), step);
      if (r === 'finale') return this.yearEnd(2, step);
      this.converse(r, step);
    };
    if (!b.optional) return step();
    // A scene the player can choose to go to, or not.
    C._opt = { cast: C[b.run]?.cast || 'marg', expr: 'neutral', open: false, place: C[b.run]?.place || '', title: C[b.run]?.title || '',
      nodes: { start: { lines: () => [['', b.optional.sub]], choices: [{ label: b.optional.label, to: 'go' }, { label: b.optional.skip, set: { ['skipped_' + b.id]: 1 }, to: 'end' }] }, go: { lines: () => [], to: 'end' } } };
    let go = false;
    this.converse('_opt', () => (go ? step() : done()), 'start', to => (go = to === 'go'));
  };

  // A conversation. `leave(to)` returning true closes it early and hands on (used by optional scenes).
  P.converse = function (id, done, node = 'start', leave) {
    const g = this.g, conv = C[id]; if (!conv) return done();
    let face = val(conv.expr, g) || 'neutral', scene = val(conv.nodes[node].env, g) || val(conv.env, g) || CAST[conv.cast]?.env || 'verandah';
    const show = (key, first) => {
      const n = conv.nodes[key], lines = val(n.lines, g) || [];
      // A node can change the speaker's face (Gran tired, Gran stern): swap the portrait, falling back to the
      // nearest picture there is (see chainCharacter in assets.js).
      const want = val(n.expr, g);
      if (want && want !== face) { face = want; if (!first) this.setFace(conv.cast, face); }
      // A node can also move the scene (the endings do): swap the painting behind it.
      const place = val(n.env, g); if (place && !first && place !== scene) { scene = place; this.setScene(place); }
      (n.pay || []).forEach(([d, x, a]) => g.pay(d, x, a)); n.act && n.act(g);
      const chs = n.end ? [] : (n.choices || []).filter(c => !c.if || c.if(g)).map(c => ({ ...c, label: val(c.label, g), sub: val(c.sub, g) }));
      const body = lines.filter(([, t]) => t).map(([who, t]) => who ? `<p class="line"><b>${esc(CAST[who]?.name.split(' ')[0] || '')}</b> ${esc(t)}</p>` : `<p class="narr">${esc(t)}</p>`).join('');
      // The person's usual opener ("Shaz pours you one before you ask") only where the scene does not set itself:
      // a scene that opens with its own narration would otherwise get two openings that disagree.
      const v = conv.cast !== 'marg' ? standing(g.S, conv.cast) : 0, opener = !first || conv.open === false || (conv.open === undefined && lines[0] && !lines[0][0]) ? '' : typeof conv.open === 'string' ? conv.open : CAST[conv.cast]?.open ? CAST[conv.cast].open[v >= 2 ? 0 : v <= -2 ? 2 : 1] : '';
      const dossier = `<div class="scene"><span>${esc(val(n.place, g) || val(conv.place, g))}</span><span>${g.label()}</span></div><h1 id="encTitle">${esc(val(n.title, g) || val(conv.title, g))}</h1>${opener ? `<p class="opener">${esc(opener)}</p>` : ''}<div class="body talk">${body}</div>${chs.length ? this.choicesHtml(chs) : `<div class="btns" style="margin-top:18px"><button class="btn primary" data-act="modalNext">Continue</button></div>`}`;
      if (first) {
        const html = `<div class="backdrop"><div class="art" data-art-keys="env:${scene}"></div></div><div class="veil"></div><div class="bars"></div><div class="stage">${this.whoCol(conv.cast, face)}<div class="dossier paper">${dossier}</div></div>`;
        this.encOpen(html, { cls: 'minor story' });
      } else this.encSwap(dossier);
      this.refresh();
      const close = () => { this.encClose(); this.hooks.changed(); done(); };
      if (n.end) { this.onChoice = null; this.onNext = close; return; }
      if (!chs.length) { const to = val(n.to, g); this.onChoice = null; this.onNext = () => (to && conv.nodes[to] ? show(to, false) : close()); return; }
      this.onNext = null;
      this.onChoice = i => {
        const c = chs[i]; if (!c) return;
        if (c.set) Object.assign(F(g.S), c.set); if (c.set?.promise) g.S.saga.promise = c.set.promise;
        (c.pay || []).forEach(([d, x, a]) => g.pay(d, x, a)); c.act && c.act(g);
        if (c.rel) adjust(g.S, c.rel); for (const [who, t] of mems(c.mem)) remember(g.S, who, t);
        this.hooks.changed();
        const to = val(c.to, g);
        if (leave && leave(to)) { this.encClose(true); done(); return; }
        if (to && to.startsWith('walk:')) { this.encClose(true); this.walkScene(to.slice(5), done); return; }
        if (!to || !conv.nodes[to]) { close(); return; }
        show(to, false);
      };
    };
    show(node, true);
  };

  P.setScene = function (env) {
    const el = document.querySelector('#encounter .backdrop .art'); if (!el) return;
    el.dataset.artKeys = 'env:' + env; Art.fill(el, ['env:' + env]);
  };
  // Swap the big portrait in an open conversation to another expression of the same person.
  P.setFace = function (id, expr) {
    const el = document.querySelector('#encounter .who-col .portrait'); if (!el) return;
    const keys = Art.chainCharacter(id, expr).filter(Boolean); el.dataset.artKeys = keys.join('|');
    if (el.dataset.art === keys[0]) return;
    Art.fill(el, keys, { alt: el.dataset.alt || '' });
  };

  P.walkScene = function (id, done) {
    const W = WALKS[id], g = this.g;
    const card = document.createElement('div'); card.id = 'walkCard'; card.className = 'paper'; document.body.appendChild(card);
    const hint = document.createElement('div'); hint.id = 'walkHint'; hint.innerHTML = '<span>Walking. Drag to look around.</span><button type="button" class="btn small">Skip ahead</button>'; document.body.appendChild(hint);
    // A newcomer should never have to sit through the walking: Skip ahead, or Space, goes straight to the next stop.
    hint.querySelector('button').onclick = () => this.w.walkHurry?.();
    const hurryKey = e => { if ((e.code === 'Space' || e.key === 'Enter') && !card.classList.contains('show')) { e.preventDefault(); e.stopPropagation(); this.w.walkHurry?.(); } };
    addEventListener('keydown', hurryKey, true);
    this.closeDrawer();
    this.w.walkStart(W.path, W.stops, (i, last, resume) => {
      const st = W.stops[i];
      card.innerHTML = `<div class="from">${esc(W.name)} · ${i + 1} of ${W.stops.length}</div><p class="narr">${esc(st.text)}</p>${st.say ? `<p class="line"><b>${esc(CAST[st.say[0]].name.split(' ')[0])}</b> ${esc(st.say[1])}</p>` : ''}<div class="btns"><button class="btn primary" id="walkOn">${last ? 'Head back' : 'Walk on'}</button></div>`;
      card.classList.add('show');
      const b = card.querySelector('#walkOn'); b.focus({ preventScroll: true });
      b.onclick = () => { card.classList.remove('show'); this.sound?.click?.(false); resume(); };
    }).then(() => {
      card.remove(); hint.remove(); removeEventListener('keydown', hurryKey, true);
      F(g.S)['walked_' + id] = 1; remember(g.S, W.with, id === 'trail' ? 'Walked the fire trail together.' : 'Walked down to the crossing together.');
      adjust(g.S, [[W.with, 1]]); this.hooks.changed(); this.refresh();
      if (id === 'crossing') this.converse('crossingAfter', done); else done();
    });
  };

  // December: a hot northerly, and a fire on the ridge. What the trail, the brigade and the neighbours are worth.
  P.fireTest = function (year, done) {
    const g = this.g, S = g.S, s = S.saga, o = fireOdds(g, year);
    const burnt = g.rand() < o.risk, text = fireText(g, year, burnt, o);
    // A fire that reaches a rebuilt trail stops there; on a patched or blocked one it only stays off the place if the
    // wind turns first (see fireText). People remember which.
    const held = !burnt && s.trail === 'repaired';
    if (!burnt) {
      const before = (s.mem.col || []).some(m => /held/.test(m.text));
      remember(S, 'col', held ? (year === 1 ? 'The trail held in December.' : before ? 'The trail held again, the second December.' : 'The trail held, the second December.') : year === 1 ? 'The wind turned the December fire before it reached the trail.' : 'The wind turned the fire again, the second December.'); adjust(S, [['col', 1]]);
      if (o.gusHere && held) { adjust(S, [['gus', 1]]); remember(S, 'gus', 'Stood on the trail together in December.'); }
      if (o.kyleHere && held) { adjust(S, [['kyle', 1]]); remember(S, 'kyle', 'Held the western end together in December.'); }
      record(S, held ? { kind: 'milestone', h: 'The fire stopped at the trail', b: `December ${year === 1 ? 'of the first year' : 'of the second year'}. The northern boundary held.` } : { kind: 'milestone', h: 'The wind turned the fire', b: `December ${year === 1 ? 'of the first year' : 'of the second year'}. It burnt out in the saltbush before it reached the boundary.` });
    } else {
      const k = s.trail === 'patched' ? 0.6 : s.trail === 'repaired' ? 0.4 : 1, amt = (70000 + g.rand() * 90000) * k;
      g.addLoss('property', 'fire', 'Fire through the northern boundary', 'The fire crossed the trail and ran through Top Hill and Windmill paddocks before the brigade held it at the yards. Fences, the hay stack and a run of troughs are gone.', amt, { cat: 0.04 });
      S.mods.burnt = Math.max(S.mods.burnt || 0, S.t + 4); s.lastFire = S.t;
      remember(S, 'col', 'The fire crossed the trail in December.');
      record(S, { kind: 'setback', h: 'The fire crossed the trail', b: 'December. The hill paddocks burnt again.' });
    }
    const html = `<div class="backdrop"><div class="art" data-art-keys="event:fire|env:fire-trail"></div></div><div class="veil"></div><div class="bars"></div><div class="stage">${this.whoCol('col', held ? 'approving' : burnt ? 'grim' : 'neutral')}<div class="dossier paper"><div class="scene"><span>The northern boundary</span><span>${g.label()}</span></div><h1 id="encTitle">${year === 1 ? 'A hot northerly' : 'The second summer'}</h1><div class="body">${paras(text)}</div><div class="btns" style="margin-top:18px"><button class="btn primary" data-act="modalNext">Continue</button></div></div></div>`;
    this.encOpen(html, { cls: 'major story', scene: 'fire', shot: [[-40, 46, -30], [-60, 0, -200]] });
    this.onNext = () => { this.encClose(); this.hooks.changed(); this.runClaims(done); };
  };

  // The verandah at the end of each year: Gran's view, and where everyone stands.
  P.yearEnd = function (year, done) {
    const g = this.g, S = g.S, s = S.saga, rows = yearEndRows(g, year), last = year === 2, gone = s.ending === 'sold' || s.ending === 'leaving';
    const title = year === 1 ? 'The end of the first year' : gone ? 'The last summer' : 'Two years home';
    const cap = !last ? (s.ending === 'sold' ? 'The story carries on in March, with the place on the market. Until it settles the farm is yours to run.' : 'The story carries on in March. People will remember this year.')
      : gone ? (s.ending === 'leaving' ? 'The story ends here. Craig lists Kurrajong Downs in March. Until it sells the farm is yours to run, and everything you did stays in the District record.' : 'The story ends here. Kurrajong Downs changes hands in March. Until it settles the farm is yours to run, and everything you did stays in the District record.')
        : 'The story ends here. The farm and the district carry on, and everything you did stays in the District record.';
    const html = `<div class="backdrop"><div class="art" data-art-keys="env:verandah"></div></div><div class="veil"></div><div class="bars"></div><div class="stage">${this.whoCol('marg', yearEndLook(g, year))}<div class="dossier paper"><div class="scene"><span>The verandah</span><span>${g.label()}</span></div><h1 id="encTitle">${title}</h1><p class="line"><b>Marg</b> ${esc(granLine(g, year))}</p><div class="facts rows">${rows.map(([l, v]) => `<div><span class="l">${esc(l)}</span><span class="v" style="font-weight:400">${esc(v)}</span></div>`).join('')}</div><p class="cap">${cap}</p><div class="btns" style="margin-top:14px"><button class="btn primary" data-act="modalNext">${last ? 'Back to the farm' : s.ending === 'sold' ? 'On to the last year' : 'On to the second year'}</button></div></div></div>`;
    if (last) s.complete = 1;
    record(S, { kind: 'milestone', h: year === 2 ? (gone ? 'The last summer' : 'Two years home') : 'A year home', b: rows[rows.length - 1][1] });
    this.encOpen(html, { cls: 'minor story' });
    this.onNext = () => { this.encClose(); this.hooks.changed(); done(); };
  };

  // The District record: the shared places, and the people with what they remember.
  P.tab_district = function () {
    const g = this.g, S = g.S, s = S.saga;
    if (!s) return ['The district', '', '<p>The district record belongs to story mode.</p>'];
    const st = (l, v, c, note) => `<div class="item"><div><div class="t">${esc(l)}</div><div class="s">${esc(note)}</div></div><div class="x ${c}">${esc(v)}</div></div>`;
    const trailTxt = { blocked: ['Blocked', 'neg', 'A burnt tree across it and the culvert washed out. The tanker cannot get through.'], patched: ['Patched', '', 'Tree cleared and washout filled. It will hold a small fire, and not for long.'], repaired: ['Rebuilt', 'pos', 'Graded, a new culvert, signed, and a tank for the brigade.'], grant: ['Grant pending', '', 'Waiting on the shire. Decided in October.'] }[s.trail];
    let h = `<h3>Shared places</h3><div class="list">${st('Ridge fire trail', ...trailTxt)}`;
    h += st('Carrow Road crossing', s.crossing === 'repaired' ? 'Repaired' : 'Undercut', s.crossing === 'repaired' ? 'pos' : 'neg', s.crossing === 'repaired' ? 'The bus, the mail and the fuel truck are back on the short run.' : 'Closed to the bus and trucks. Freight, mail and the school run go the long way ($650 a month to you).');
    h += st('The Royal Hotel', s.pubOpen ? (s.pub > 0.6 ? 'Holding on' : s.pub > 0.35 ? 'Struggling' : 'Close to shutting') : 'Closed', s.pubOpen ? (s.pub > 0.6 ? 'pos' : s.pub > 0.35 ? '' : 'neg') : 'neg', s.pubOpen ? 'The last pub: meals, rooms for crews and the post office counter. It depends on the farms using it, and on the crossing.' : 'Meals, rooms and post now come from Wirraway, forty kilometres away.');
    if (S.t >= 12) {
      h += st('The general store', s.store === 'open' ? 'Open' : s.store === 'opening' ? 'Fitting out' : 'Shut', s.store === 'open' ? 'pos' : s.store === 'opening' ? '' : 'neg', s.store === 'open' ? 'Post, fuel and Mel’s bread on Main Street again.' : 'The fuel bowser still stands out the front.');
      h += st('Rural Bank branch', s.bank === 'kept' ? 'Staying' : s.bank === 'closed' ? 'Closing' : 'Under review', s.bank === 'kept' ? 'pos' : s.bank === 'closed' ? 'neg' : '', s.bank ? (s.bank === 'kept' ? 'Head office kept it open, for now.' : 'Closing at Christmas. Accounts go to Dubbo.') : 'Head office decides in October, on the numbers.');
      h += st('Yarran school', s.hannah === 'leaving' ? '11 students' : '13 students', s.hannah === 'leaving' ? 'neg' : s.hannah === 'stays' ? 'pos' : '', s.hannah === 'stays' ? 'The Delaneys bought their block. Below ten, the department reviews it.' : s.hannah === 'leaving' ? 'The Delaneys leave after Christmas.' : 'Two of the thirteen are Hannah’s. Below ten, the department reviews it.');
    }
    h += st('Yarran brigade', Math.round(s.brigade * 100) + '% ready', s.brigade > 0.6 ? 'pos' : s.brigade < 0.35 ? 'neg' : '', 'One tanker, the volunteers who turn up, and the trails they can reach.') + '</div>';
    h += `<h3>People</h3><div class="list">`;
    const met = id => id !== 'kyle' || F(S).asked_kyle_properly || s.done.bluebush || S.t >= 5;
    for (const id of DISTRICT_PEOPLE.filter(met)) {
      const c = CAST[id]; if (!c) continue;
      const v = standing(S, id), mem = (s.mem[id] || []).slice(-3).reverse(), chatted = s.chats[id] === S.t;
      h += `<div class="item person" style="grid-template-columns:52px minmax(0,1fr)">${portraitHtml(id, { size: 52, cls: 'mini' })}<div><div class="t">${esc(c.name)} <span class="s">${esc(c.role)}</span></div>${id !== 'marg' ? `<div class="s">${standingText(id, v)} ${standingPips(v)}</div>` : ''}${mem.length ? `<ul class="mem">${mem.map(m => `<li>${esc(m.text)}</li>`).join('')}</ul>` : `<div class="s">${esc(c.blurb)}</div>`}<div class="btns" style="margin-top:6px"><button class="btn small" data-act="storyChat" data-id="${id}" ${chatted || this.busy ? 'disabled' : ''}>${chatted ? 'Seen this month' : id === 'marg' ? 'Sit with Gran' : 'Call in'}</button>${id === 'shaz' && s.pubOpen && !F(S).pubAccount ? `<button class="btn small" data-act="storyPub">Book your crews into the Royal</button>` : ''}${id === 'col' && !F(S).joinedBrigade ? `<button class="btn small" data-act="storyBrigade">Join the brigade</button>` : ''}</div></div></div>`;
    }
    h += `</div><p class="cap">People remember what you do, not only what you say. How they feel about you changes what they will agree to.</p>`;
    // Gran's notes from the kitchen table (js/moments.js), the latest first.
    const notes = (s.notes || []).slice(-4).reverse();
    if (notes.length) h += `<h3>On the kitchen table</h3><div class="list notes">${notes.map(n => `<div class="item"><div><div class="s">${esc(g.label(n.t))}</div><div class="t note-hand">${esc(n.text)} <span>G.</span></div></div></div>`).join('')}</div>`;
    return ['The district', 'Shared places, and the people who remember', h];
  };
  P.storyAct = function (a, d) {
    const g = this.g, s = g.S.saga; if (!s || this.busy) return;
    if (a === 'storyChat') {
      const id = d.id; if (!CHAT[id]) return; s.chats[id] = g.S.t;
      const lines = CHAT[id](g).filter(([, t]) => t);
      C._chat = { cast: id, expr: CHAT_EXPR[id]?.(g) || 'neutral', place: PLACES[id][0], title: PLACES[id][1], nodes: { start: { lines: () => lines, end: true } } };
      this.converse('_chat', () => { if (this.tab === 'district') this.render(); else this.openTab('district'); });
      if (id !== 'marg' && trust(g.S, id) < 1 && !(s.mem[id] || []).some(m => m.text.startsWith('Called in'))) { adjust(g.S, [[id, 1]]); remember(g.S, id, 'Called in to see how they were going.'); }
      return;
    }
    if (a === 'storyPub') { F(g.S).pubAccount = 1; adjust(g.S, [['shaz', 2]]); remember(g.S, 'shaz', 'Booked the shearing crew and contractors into the Royal.'); this.toast('Your shearers and contractors will stay at the Royal.'); this.hooks.changed(); this.render(); return; }
    if (a === 'storyBrigade') { Object.assign(F(g.S), { joinedBrigade: 1, brigade_training: 1 }); adjust(g.S, [['col', 2]]); remember(g.S, 'col', "Joined the brigade. Tuesdays, seven o'clock."); s.brigade = Math.min(1, s.brigade + 0.1); this.toast('You joined the Yarran brigade.'); this.hooks.changed(); this.render(); }
  };
}
