// Story mode smoke test: plays the whole two-year story many times without a browser, picking choices at
// random, and checks that every scene is reachable, nothing throws, every `to` points at a real node, and the
// story finishes. Also checks that switching back to classic mode restores every piece of classic text.
//   node tests/story-smoke.mjs [runs]
globalThis.innerWidth = 1440; globalThis.innerHeight = 900;
globalThis.document = { body: { classList: { add() {}, remove() {} } }, documentElement: { style: { setProperty() {} } } };
const { CAST } = await import('../js/narrative.js');
const { EVENTS } = await import('../js/events.js');
const { PADDOCKS } = await import('../js/data.js');
const before = JSON.stringify({ cast: CAST, ev: EVENTS.find(e => e.id === 'kelly').title, pad: PADDOCKS.find(p => p.id === 'kelly').name });
const story = await import('../js/story.js');
const { C, BEATS, WALKS, CHAT, CHAT_EXPR, districtMonth, yearEndRows, granLine, yearEndLook, pathOf, districtFate } = await import('../js/story-script.js');
const { radioLine, kitchenNote } = await import('../js/moments.js');

const runs = +(process.argv[2] || 60);
let rnd = 12345; const rand = () => ((rnd = (rnd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const seen = new Set(), problems = [];
const val = (x, g) => (typeof x === 'function' ? x(g) : x);
const adjust = (await import('../js/narrative.js')).adjust;
const { remember, F } = await import('../js/story-util.js');
const mems = m => (!m ? [] : Array.isArray(m[0]) ? m : [m]);

// Static check: every `to` that is a string names a node, a walk or the end.
for (const [id, conv] of Object.entries(C)) for (const [k, n] of Object.entries(conv.nodes)) {
  const tos = [...(n.choices || []).map(c => c.to), n.to].filter(t => typeof t === 'string');
  for (const t of tos) if (t !== 'end' && !conv.nodes[t] && !(t.startsWith('walk:') && WALKS[t.slice(5)])) problems.push(`${id}.${k}: unknown target ${t}`);
}

function converse(g, id) {
  const conv = C[id]; if (!conv) { problems.push('missing conversation ' + id); return; }
  let key = 'start';
  for (let guard = 0; guard < 40; guard++) {
    const n = conv.nodes[key]; seen.add(`${id}.${key}`);
    const lines = val(n.lines, g) || []; for (const [who, t] of lines) { if (who && !CAST[who]) problems.push(`${id}.${key}: unknown speaker ${who}`); if (t !== undefined && typeof t !== 'string') problems.push(`${id}.${key}: bad line`); }
    (n.pay || []).forEach(([d, x, a]) => g.pay(d, x, a)); n.act && n.act(g);
    if (n.end) return;
    const chs = (n.choices || []).filter(c => !c.if || c.if(g));
    if (!chs.length) { const to = val(n.to, g); if (!to || !conv.nodes[to]) return; key = to; continue; }
    const c = chs[Math.floor(rand() * chs.length)]; val(c.label, g); val(c.sub, g);
    if (c.set) Object.assign(F(g.S), c.set); if (c.set?.promise) g.S.saga.promise = c.set.promise;
    (c.pay || []).forEach(([d, x, a]) => g.pay(d, x, a)); c.act && c.act(g); if (c.rel) adjust(g.S, c.rel); for (const [w, t] of mems(c.mem)) remember(g.S, w, t);
    let to = val(c.to, g);
    if (to && to.startsWith('walk:')) { const w = to.slice(5); F(g.S)['walked_' + w] = 1; if (w === 'crossing') converse(g, 'crossingAfter'); return; }
    if (!to || !conv.nodes[to]) return;
    key = to;
  }
  problems.push(`${id}: conversation did not end`);
}

const notes = new Set(), paths = {}; let quiet = 0;
const outcomes = { ending: {}, trail: {}, crossing: {}, bank: {}, hannah: {}, store: {}, pubOpen: {} };
for (let r = 0; r < runs; r++) {
  const g = story.newStory('Test');
  const s = g.S.saga;
  for (let m = 0; m < 23; m++) {
    if (g.S.t > 0 && s.lastMonth !== g.S.t) { s.lastMonth = g.S.t; districtMonth(g); }
    for (const b of BEATS) {
      if (s.complete) break; // the story is over
      if (s.done[b.id] || g.S.t < b.t) continue; s.done[b.id] = 1;
      if (b.if && !b.if(g)) continue;
      if (b.optional && rand() < 0.3) continue;
      for (const run of [].concat(val(b.run, g))) {
        if (!/^(fire:|yearEnd:|finale)/.test(run)) { converse(g, run); continue; }
        // The year-end cards: every row and Gran's line must be words, and her face one she has.
        const y = run === 'finale' ? 2 : run.startsWith('yearEnd:') ? +run.slice(8) : 0; if (!y) continue;
        for (const [l, v] of yearEndRows(g, y)) if (typeof l !== 'string' || typeof v !== 'string' || !v) problems.push(`year ${y} card: bad row ${l}`);
        if (typeof granLine(g, y) !== 'string' || !granLine(g, y)) problems.push(`year ${y}: no line from Gran`);
        if (!CAST.marg.exprs?.includes?.(yearEndLook(g, y)) && !['neutral', 'smiling', 'thoughtful', 'tired', 'stern'].includes(yearEndLook(g, y))) problems.push(`year ${y}: unknown face ${yearEndLook(g, y)}`);
        if (y === 2) { const p = pathOf(g) + (g.S.saga.buyer ? ':' + g.S.saga.buyer : '') + ' / ' + districtFate(g); paths[p] = (paths[p] || 0) + 1; }
      }
    }
    // Visits from the District record read the game without throwing.
    for (const [id, f] of Object.entries(CHAT)) { try { const ls = f(g); for (const [w, t] of ls) if (w && !CAST[w]) problems.push('chat: unknown speaker ' + w); if (!ls.some(([, t]) => t)) problems.push(`chat ${id}: nothing to say at t=${g.S.t}`); CHAT_EXPR[id]?.(g); } catch (e) { problems.push(`chat ${id} threw: ${e.message}`); } }
    g.S.ins.queue.length = 0;
    try { g.advance(); } catch (e) { problems.push('advance threw: ' + e.message); break; }
    for (const ev of g.report?.events || []) void ev;
    // Small moments (the wireless, Gran's notes) read the game and must not change it.
    const strip = () => JSON.stringify({ ...g.S, saga: { ...g.S.saga, notes: 0, noteSeen: 0 } });
    const snap = strip();
    try {
      const line = radioLine(g, g.report), n = kitchenNote(g, g.report);
      if (typeof line !== 'string' || !line) problems.push('empty radio line');
      if (n) { notes.add(n.text); if (!n.text) problems.push('empty note'); }
      else if (g.S.t >= 1 && !s.complete) quiet++;
    } catch (e) { problems.push('moments threw: ' + e.stack); }
    if (strip() !== snap) problems.push('small moments changed the game state');
  }
  // Things that cannot both be true at the end of the story.
  if (s.buyer === 'neighbours' && s.hannah === 'leaving') problems.push('Hannah is buying the creek country and leaving for Dubbo');
  for (const k of Object.keys(outcomes)) { const v = String(s[k]); outcomes[k][v] = (outcomes[k][v] || 0) + 1; }
}
story.castClassic();
const after = JSON.stringify({ cast: CAST, ev: EVENTS.find(e => e.id === 'kelly').title, pad: PADDOCKS.find(p => p.id === 'kelly').name });
if (after !== before) problems.push('classic text was not restored after story mode');

const allNodes = Object.entries(C).filter(([id]) => !id.startsWith('_')).flatMap(([id, c]) => Object.keys(c.nodes).map(k => `${id}.${k}`));
const unseen = allNodes.filter(k => !seen.has(k));
console.log(`${runs} runs. Scenes reached: ${allNodes.length - unseen.length} of ${allNodes.length}.`);
if (unseen.length) console.log('Not reached:', unseen.join(', '));
console.log('Outcomes:', JSON.stringify(outcomes));
console.log('Second-year paths at the finale:', JSON.stringify(paths));
for (const p of ['stay', 'leaving', 'sold:neighbours', 'sold:meridian', 'through', 'holding', 'thinning']) if (!Object.keys(paths).some(k => k.includes(p)) && runs >= 60) problems.push(`no run ended the second year on the ${p} path`);
console.log(`Gran's notes: ${notes.size} different notes written; ${quiet} months she spoke to you herself instead.`);
if (problems.length) { console.log('PROBLEMS:\n' + [...new Set(problems)].join('\n')); process.exit(1); }
console.log('PASS');
