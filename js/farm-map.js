// A hand-drawn plan of the station for the Country record. Pure presentation: it reads game state and returns
// an SVG string. North is up. The Barkly Highway runs along the northern boundary, Coolibah Creek drains south
// through the middle, and Lancewood Outstation sits over the western fence, dashed until it is owned or leased.
// The plan is a sketch, not a survey: blocks are drawn roughly to size (about 4.5 map units to the kilometre).
import { glyphSvg } from './a11y.js';

const VB = [0, 0, 600, 500]; // x, y, w, h
const INK = '#3b3226', INK2 = '#6b5d48', WATER = '#4f6f86', WASH = '#8fa7b6';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f = n => n.toFixed(1);
const lerp = (a, b, t) => a + (b - a) * t;

// Shared fence corners, so neighbouring blocks meet exactly.
const V = {
  a: [158, 66], b: [330, 56], c: [388, 62], d: [516, 68], e: [582, 60], h1: [326, 146], h2: [390, 142],
  f: [164, 214], g: [320, 200], i: [412, 214], j: [522, 200],
  k: [156, 376], l: [312, 394], m: [420, 380], n: [514, 392], o: [584, 384], p: [162, 464], q: [578, 456],
};
const pts = s => s.split(' ').map(k => V[k]);
// Each block: its fence line, where its name plate sits [x, y, width], and the sketch angle of its hatching.
export const STATION_GEO = {
  brolga: { poly: pts('a b h1 g f'), at: [242, 132, 124], ang: 18 },
  house: { poly: pts('b c h2 h1'), at: [358, 122, 54], ang: 0, small: true },
  seven: { poly: pts('c d j i g h1 h2'), at: [456, 128, 112], ang: -24 },
  bullwaddy: { poly: pts('f g l k'), at: [238, 296, 122], ang: 34 },
  coolibah: { poly: pts('g i m l'), at: [366, 300, 88], ang: -12 },
  turkey: { poly: pts('i j n m'), at: [467, 300, 96], ang: 28 },
  jumpup: { poly: pts('d e o n j'), at: [550, 228, 60], ang: -38, narrow: true },
  desert: { poly: pts('k l m n o q p'), at: [370, 426, 132], ang: 8 },
  outstation: { poly: [[24, 86], [146, 68], [150, 214], [146, 372], [30, 396], [20, 240]], at: [85, 230, 112], ang: -20 },
};
const CREEK = [[452, 38], [446, 92], [428, 150], [398, 206], [372, 252], [362, 312], [350, 372], [338, 420], [330, 444]];
const HIGHWAY = [[0, 30], [150, 36], [300, 31], [450, 36], [600, 30]];
const HOMESTEAD = [358, 84];

// Seeded noise so the pen wobble and the bores are in the same place every time the map is drawn.
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// A line drawn by hand: each edge is split into short runs and nudged off true.
function wobble(p, seed, amp = 1.1, step = 14, closed = false) {
  const r = rng(seed), P = closed ? [...p, p[0]] : p, out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, ay] = P[i], [bx, by] = P[i + 1], L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(L / step)), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let k = 0; k < n; k++) { const t = k / n, o = k === 0 ? 0 : (r() - 0.5) * 2 * amp; out.push([lerp(ax, bx, t) + nx * o, lerp(ay, by, t) + ny * o]); }
  }
  if (!closed) out.push(P[P.length - 1]);
  return out;
}
function smoothPath(p) {
  if (p.length < 3) return 'M' + p.map(q => q.map(f).join(' ')).join('L');
  const P = [p[0], ...p, p[p.length - 1]];
  let d = `M${f(P[1][0])} ${f(P[1][1])}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1], [x3, y3] = P[i + 2];
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return d;
}
const poly = p => 'M' + p.map(q => q.map(f).join(' ')).join('L') + 'Z';
export function inside(pt, pg) { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const [xi, yi] = pg[i], [xj, yj] = pg[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function edgeDist(pt, pg) { let d = 1e9; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const [ax, ay] = pg[j], [bx, by] = pg[i], L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((pt[0] - ax) * (bx - ax) + (pt[1] - ay) * (by - ay)) / L2)); d = Math.min(d, Math.hypot(pt[0] - ax - t * (bx - ax), pt[1] - ay - t * (by - ay))); } return d; }

// Where the waters sit in a block: n spots spread through it, clear of the fences and the name plate. The first
// ones are the working bores; the rest are sites still to be drilled. The same spots every time for a block.
export function waterSpots(id, n) {
  const G = STATION_GEO[id]; if (!G) return [];
  const r = rng('bores-' + id), xs = G.poly.map(q => q[0]), ys = G.poly.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), [px, py, pw] = G.at, ph = G.small ? 20 : 30, out = [];
  const ok = q => inside(q, G.poly) && edgeDist(q, G.poly) > 7 && !(Math.abs(q[0] - px) < pw / 2 + 5 && Math.abs(q[1] - py) < ph + 4) && Math.hypot(q[0] - HOMESTEAD[0], q[1] - HOMESTEAD[1]) > 14;
  for (let k = 0; k < n; k++) {
    let best = null, bd = -1;
    for (let c = 0; c < 40; c++) { const q = [lerp(x0, x1, r()), lerp(y0, y1, r())]; if (!ok(q)) continue; const d = out.reduce((mn, o) => Math.min(mn, Math.hypot(o[0] - q[0], o[1] - q[1])), 1e9); if (d > bd) { bd = d; best = q; } }
    if (best) out.push(best);
  }
  return out;
}

// A light hatch for each land type, so the country reads differently without leaning on colour.
function landPattern(id, land, ang) {
  const P = (w, h, body, rot = 0) => `<pattern id="fm-p-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">${body}</pattern>`;
  switch (land) {
    case 'mitchell': return P(11, 9, `<path d="M2 7l1-2.6M3.4 7V3.8M4.8 7l-1-2.6" stroke="${INK2}" stroke-width="0.5" fill="none" opacity="0.55"/><path d="M7.5 2.6l.7-1.8M8.5 2.6V.6" stroke="${INK2}" stroke-width="0.45" fill="none" opacity="0.4"/>`, ang);
    case 'bluebush': return P(14, 8, `<path d="M0 4q3.5-3 7 0t7 0" stroke="${WATER}" stroke-width="0.55" fill="none" opacity="0.5"/>`, ang);
    case 'redsoil': return P(8, 8, `<circle cx="2" cy="2" r="0.6" fill="#8a4f33" opacity="0.5"/><circle cx="6" cy="5.6" r="0.5" fill="#8a4f33" opacity="0.5"/>`, ang);
    case 'scrub': return P(12, 11, `<circle cx="3" cy="3" r="1.7" fill="none" stroke="#4f5b3c" stroke-width="0.55" opacity="0.6"/><circle cx="9" cy="8" r="1.4" fill="none" stroke="#4f5b3c" stroke-width="0.5" opacity="0.55"/>`, ang);
    default: return P(12, 9, `<path d="M1.5 6.5q2-3.4 4 0" stroke="#8a6a35" stroke-width="0.55" fill="none" opacity="0.6"/><path d="M7.5 2.8q1.6-2.6 3.2 0" stroke="#8a6a35" stroke-width="0.5" fill="none" opacity="0.5"/>`, ang);
  }
}

// g: the Game. status(p) -> [words, colour, key]. tint(p) -> { colour, level (0 to 1), word } for the wash and the bar.
export function stationMapSVG({ g, status, tint, hover }) {
  const S = g.S, r = rng('bullwaddy-map');
  const defs = [], ground = [], water = [], lines = [], pads = [], marks = [], text = [];
  const T = (x, y, s, cls, extra = '') => text.push(`<text x="${f(x)}" y="${f(y)}" class="${cls}" ${extra}>${esc(s)}</text>`);
  const [vx, vy, vw, vh] = VB, m = 5;

  // Country outside the fences: spinifex and sand to the south, a few marks for scale.
  for (let i = 0; i < 46; i++) { const x = vx + 14 + r() * (vw - 28), y = 470 + r() * 20; marks.push(`<path d="M${f(x - 2)} ${f(y)}q2-3.2 4 0" fill="none" stroke="#8a6a35" stroke-width="0.5" opacity="0.6"/>`); }

  // The Barkly Highway along the northern boundary, with the way to town and the way east.
  const hwy = smoothPath(wobble(HIGHWAY, 'highway', 0.5, 30));
  lines.push(`<path d="${hwy}" fill="none" stroke="${INK}" stroke-width="3.4"/><path d="${hwy}" fill="none" stroke="#efe5cc" stroke-width="1.9"/><path d="${hwy}" fill="none" stroke="${INK}" stroke-width="0.4" stroke-dasharray="5 4"/>`);
  marks.push(`<path d="M14 14h-7M7 14l5-3.4M7 14l5 3.4" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/><path d="M586 14h7M593 14l-5-3.4M593 14l-5 3.4" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>`);
  T(20, 17.5, 'Tennant Creek 240 km, Darwin 1,050 km', 'fm-note');
  T(580, 17.5, 'Queensland', 'fm-note', 'text-anchor="end"');
  T(250, 26, 'BARKLY HIGHWAY', 'fm-road', 'text-anchor="middle"');
  // The station road from the highway to the homestead.
  lines.push(`<path d="${smoothPath(wobble([[352, 33], [350, 52], [356, 70], HOMESTEAD], 'drive', 0.5, 10))}" fill="none" stroke="${INK2}" stroke-width="0.9" stroke-dasharray="2.4 1.8"/>`);

  // Coolibah Creek: a braided channel that runs after rain and ends in a swamp on the desert block.
  const lastRain = S.climate?.rain?.[S.climate.rain.length - 1] ?? 0, wet = Math.max(0, Math.min(1, lastRain / 120));
  const creek = smoothPath(wobble(CREEK, 'creek', 2.2, 22)), creek2 = smoothPath(wobble(CREEK.map(([x, y]) => [x + 5, y + 2]), 'creek2', 2.6, 26));
  water.push(`<path d="${creek}" fill="none" stroke="${WASH}" stroke-opacity="${f(0.22 + wet * 0.3)}" stroke-width="${f(8 + wet * 9)}" stroke-linecap="round"/>`);
  water.push(`<path d="${creek}" fill="none" stroke="${WATER}" stroke-width="${f(1 + wet * 1.3)}" stroke-linecap="round"${wet < 0.25 ? ' stroke-dasharray="5 3.5"' : ''}/><path d="${creek2}" fill="none" stroke="${WATER}" stroke-width="0.6" stroke-opacity="0.7" stroke-dasharray="${wet < 0.25 ? '2 4' : '9 3'}"/>`);
  water.push(`<ellipse cx="328" cy="449" rx="${f(8 + wet * 9)}" ry="${f(3.5 + wet * 3.5)}" fill="${WASH}" fill-opacity="${f(0.3 + wet * 0.4)}" stroke="${WATER}" stroke-width="0.7"${wet < 0.25 ? ' stroke-dasharray="2 2"' : ''}/>`);
  T(436, 176, 'Coolibah Creek', 'fm-water', 'transform="rotate(-62 436 176)" text-anchor="middle"');

  // Paddocks.
  for (const p of S.paddocks) {
    const G = STATION_GEO[p.id]; if (!G) continue;
    const md = g.meta(p.id), land = g.land(p.id), [st, col, key] = status(p), ours = p.owned || p.leased, tn = tint(p);
    defs.push(landPattern(p.id, md.land, G.ang));
    const d = poly(wobble(G.poly, 'pad-' + p.id, 1.2, 16, true)), d2 = poly(wobble(G.poly, 'pad2-' + p.id, 1.8, 20, true));
    const [cx, cy, pw] = G.at;
    const planned = !!S.plan?.muster?.[p.id], fire = ours && p.fireT > S.t - 4, burnt = ours && !fire && p.burnT > S.t - 10, breaks = ours && p.breaks > S.t - 10;
    if (fire || burnt) defs.push(`<pattern id="fm-burn-${p.id}" width="${fire ? 4 : 6}" height="${fire ? 4 : 6}" patternUnits="userSpaceOnUse" patternTransform="rotate(-50)"><line x1="0" y1="1" x2="6" y2="1" stroke="#1d1a17" stroke-width="${fire ? 1.4 : 0.7}"/></pattern>`);
    const spots = waterSpots(p.id, md.maxWaters), working = Math.max(0, p.waters - (p.down || 0));
    const bores = spots.map(([x, y], i) => i < working ? `<circle cx="${f(x)}" cy="${f(y)}" r="2.3" fill="${WATER}" stroke="#efe5cc" stroke-width="0.7"/>` : i < p.waters ? `<g stroke="#8d3d2c" stroke-width="1.1" stroke-linecap="round"><path d="M${f(x - 2.2)} ${f(y - 2.2)}l4.4 4.4M${f(x + 2.2)} ${f(y - 2.2)}l-4.4 4.4"/></g>` : ours ? `<circle cx="${f(x)}" cy="${f(y)}" r="1.8" fill="none" stroke="${INK2}" stroke-width="0.5" stroke-dasharray="1.2 1" opacity="0.7"/>` : '').join('');
    const km = md.km2.toLocaleString('en-AU');
    const label = `${md.name}, ${km} square kilometres of ${land.name.toLowerCase()}. ${ours ? `${st}. ${p.waters} waters${p.down ? `, ${p.down} broken down` : ''}. Land condition ${Math.round(p.cond)} of 100.${planned ? ' Muster planned this month.' : ''}${fire ? ' Burnt by a fire.' : burnt ? ' Early burnt this year.' : ''}${breaks ? ' Firebreaks graded.' : ''}` : 'The neighbours run it.'}`;
    const ph = G.small ? 30 : ours ? 50 : 36, py = cy - (G.small ? 14 : 22);
    const nameCls = `fm-name${G.small || G.narrow ? ' sm' : ''}`, short = G.small ? md.name.replace(' Paddock', '') : md.name;
    const fit = (s, px) => s.length * px > pw - 6 ? ` textLength="${f(pw - 6)}" lengthAdjust="spacingAndGlyphs"` : '';
    pads.push(`<g class="fm-pad${ours ? '' : ' fm-nb'}${hover === p.id ? ' hot' : ''}${planned ? ' fm-muster' : ''}" data-act="pad" data-id="${p.id}" role="button" tabindex="0" aria-label="${esc(label)}">
      <title>${esc(label)}</title>
      <path d="${d}" class="fm-wash" fill="${ours ? tn.colour : '#8b8f86'}" fill-opacity="${ours ? 0.34 : 0.08}"/>
      <path d="${d}" fill="url(#fm-p-${p.id})" opacity="${ours ? 1 : 0.45}"/>${fire || burnt ? `<path d="${d}" fill="url(#fm-burn-${p.id})" fill-opacity="${fire ? 0.6 : 0.3}"/>` : ''}
      ${breaks ? `<path d="${d}" fill="none" stroke="#efe5cc" stroke-width="3.2" stroke-linejoin="round"/>` : ''}
      <path d="${d}" class="fm-fence" fill="none" stroke="${planned ? col : INK}" stroke-width="${planned ? 2.4 : 1.1}" stroke-linejoin="round"${ours ? (planned ? ' stroke-dasharray="7 3"' : '') : ' stroke-dasharray="4 2.6"'}/>
      <path d="${d2}" fill="none" stroke="${INK}" stroke-width="0.35" stroke-opacity="0.45"/>
      ${bores}
      <rect x="${f(cx - pw / 2)}" y="${f(py)}" width="${f(pw)}" height="${ph}" rx="3" class="fm-plate"/>
      ${key && !G.small ? glyphSvg(key, col, cx - pw / 2 + 8, py + 8, 9.5) : ''}
      <text x="${f(cx)}" y="${f(py + (G.small ? 13 : 17))}" class="${nameCls}"${fit(short, G.small || G.narrow ? 7.2 : 8.6)}>${esc(short)}</text>
      ${G.small ? `<text x="${f(cx)}" y="${f(py + 24)}" class="fm-ha">${km} sq km</text>` : `<text x="${f(cx)}" y="${f(py + 29)}" class="fm-st"${fit(st, 5.6)}>${esc(st)}</text>`}
      ${ours && !G.small ? `<rect x="${f(cx - pw / 2 + 8)}" y="${f(py + 36)}" width="${f(pw - 16)}" height="3.4" rx="1.7" fill="${INK}" fill-opacity="0.14"/><rect x="${f(cx - pw / 2 + 8)}" y="${f(py + 36)}" width="${f((pw - 16) * Math.max(0.03, Math.min(1, tn.level)))}" height="3.4" rx="1.7" fill="${tn.colour}" stroke="${INK}" stroke-width="0.3"/><text x="${f(cx)}" y="${f(py + 47)}" class="fm-ha"${fit(tn.word, 4.6)}>${esc(tn.word)}</text>` : ''}
    </g>`);
  }

  // The homestead, yards and airstrip in House Paddock.
  const [hx, hy] = HOMESTEAD;
  text.push(`<g transform="translate(${hx} ${hy})" stroke="${INK}" stroke-width="0.7" fill="#efe5cc" pointer-events="none">
    <path d="M-7 -1h10v7h-10z"/><path d="M-8 -1l6-4 6 4" fill="none"/><path d="M6 -4h8v6h-8z" fill="#c9c5b6"/>
    <path d="M-16 4h6v6h-6zM-16 7h6M-13 4v6" fill="none" stroke-width="0.5"/><circle cx="9" cy="6.5" r="2.2"/>
    <path d="M-22 -8l40 -3" stroke-dasharray="3 1.6" stroke-width="0.8" fill="none"/></g>`);
  T(hx, hy - 15, 'Homestead', 'fm-place', 'text-anchor="middle"');

  // Compass, scale, title block and the neat line.
  marks.push(`<g transform="translate(86 440)" class="fm-compass"><circle r="13" fill="none" stroke="${INK}" stroke-width="0.6"/><circle r="10.5" fill="none" stroke="${INK}" stroke-width="0.3"/><path d="M0 -17L3.4 0 0 17 -3.4 0Z" fill="#efe5cc" stroke="${INK}" stroke-width="0.6"/><path d="M0 -17L3.4 0H-3.4Z" fill="${INK}"/><path d="M-13 0H13" stroke="${INK}" stroke-width="0.4"/><text y="-20" class="fm-n">N</text></g>`);
  marks.push(`<g transform="translate(20 478)" stroke="${INK}" fill="none"><path d="M0 0h90M0 -3v6M45 -2v4M90 -3v6" stroke-width="0.8"/></g>`);
  T(65, 492, '20 kilometres', 'fm-note', 'text-anchor="middle"');
  const name = S.farmName || 'Bullwaddy Station';
  text.push(`<g transform="translate(400 468)"><rect width="188" height="26" fill="#efe5cc" fill-opacity="0.92" stroke="${INK}" stroke-width="0.7"/><rect x="2" y="2" width="184" height="22" fill="none" stroke="${INK}" stroke-width="0.3"/><text x="94" y="11.5" class="fm-title">${esc(name.toUpperCase())}</text><text x="94" y="20.5" class="fm-note" text-anchor="middle">Barkly Tableland. Plan of the lease</text></g>`);
  lines.push(`<path d="${poly(wobble([[vx + m, vy + m], [vx + vw - m, vy + m], [vx + vw - m, vy + vh - m], [vx + m, vy + vh - m]], 'frame', 0.5, 40, true))}" fill="none" stroke="${INK}" stroke-width="1.2"/>`);

  return `<svg class="farm-map" viewBox="${VB.join(' ')}" role="group" aria-label="Plan of ${esc(name)}. Choose a paddock to see it and work it.">
    <defs>${defs.join('')}<clipPath id="fm-clip"><rect x="${vx + m}" y="${vy + m}" width="${vw - 2 * m}" height="${vh - 2 * m}"/></clipPath></defs>
    <g clip-path="url(#fm-clip)">${ground.join('')}${lines.join('')}${marks.join('')}</g>${pads.join('')}<g pointer-events="none">${water.join('')}</g>${text.join('')}
  </svg>`;
}
// The old name, kept for anything that still asks for it.
export const farmMapSVG = stationMapSVG;
