// A hand-drawn survey map of the farm for the Paddocks record. Pure presentation: it reads game state and the
// farm's geography (gfx/layout.js) and returns an SVG string. North is up (world -z), east is right (world +x).
import { glyphSvg } from './a11y.js';
import { PAD_GEO, CREEK, ROAD, TRACKS, FIRE_TRAIL, CROSSING_TRACK, DAM, lerp } from './gfx/layout.js';

const VB = [-252, -268, 504, 556]; // x, y, w, h in world units
const INK = '#3b3226', INK2 = '#6b5d48', WATER = '#4f6f86', WASH = '#8fa7b6';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f = n => n.toFixed(1);

// Seeded noise so the pen wobble is the same every time the map is drawn.
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// A line drawn by hand: each edge is split into short runs and nudged off true.
function wobble(pts, seed, amp = 1.1, step = 11, closed = false) {
  const r = rng(seed), P = closed ? [...pts, pts[0]] : pts, out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let k = 0; k < n; k++) { const t = k / n, o = k === 0 ? 0 : (r() - 0.5) * 2 * amp; out.push([lerp(ax, bx, t) + nx * o, lerp(az, bz, t) + nz * o]); }
  }
  if (!closed) out.push(P[P.length - 1]);
  return out;
}
// Smooth a polyline through its points (Catmull-Rom as cubic Beziers).
function smoothPath(p, closed = false) {
  if (p.length < 3) return 'M' + p.map(q => q.map(f).join(' ')).join('L');
  const P = closed ? [p[p.length - 1], ...p, p[0], p[1]] : [p[0], ...p, p[p.length - 1]];
  let d = `M${f(P[1][0])} ${f(P[1][1])}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [x0, y0] = P[i - 1], [x1, y1] = P[i], [x2, y2] = P[i + 1], [x3, y3] = P[i + 2];
    d += `C${f(x1 + (x2 - x0) / 6)} ${f(y1 + (y2 - y0) / 6)} ${f(x2 - (x3 - x1) / 6)} ${f(y2 - (y3 - y1) / 6)} ${f(x2)} ${f(y2)}`;
  }
  return d + (closed ? 'Z' : '');
}
const poly = (p, closed) => 'M' + p.map(q => q.map(f).join(' ')).join('L') + (closed ? 'Z' : '');
const centre = c => [c.reduce((s, q) => s + q[0], 0) / 4, c.reduce((s, q) => s + q[1], 0) / 4];

// Hatching for each kind of ground, in the colour the rest of the interface uses for that state.
function pattern(id, kind, colour, stage) {
  const ang = { tophill: 28, windmill: -32, stony: 40, creek: -22, redgum: 34, back: -40, kelly: 0 }[id] ?? 30;
  const P = (w, h, body, rot = 0) => `<pattern id="fm-p-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">${body}</pattern>`;
  switch (kind) {
    case 'crop': { // drill rows that darken as the crop comes on
      const sw = (0.5 + stage * 0.9).toFixed(2), op = (0.45 + stage * 0.45).toFixed(2);
      return P(4.2, 4.2, `<line x1="0" y1="2" x2="4.2" y2="2" stroke="${colour}" stroke-width="${sw}" stroke-opacity="${op}"/>`, ang);
    }
    case 'sow': return P(6, 6, `<line x1="0" y1="3" x2="3" y2="3" stroke="${colour}" stroke-width="0.8" stroke-opacity="0.7"/>`, ang);
    case 'pasture': return P(9, 8, `<path d="M1.5 6l1-2.6M3 6l0-3M4.5 6l-1-2.6" stroke="${colour}" stroke-width="0.6" fill="none"/><path d="M6 2.2l.7-1.8M7 2.2l0-2M8 2.2l-.7-1.8" stroke="${colour}" stroke-width="0.5" fill="none" opacity="0.8"/>`);
    case 'stubble': return P(5, 5, `<path d="M1 1.2l1.3 1M3.4 3.6l1.3 1" stroke="#9a7d45" stroke-width="0.55"/>`, ang);
    case 'fallow': return P(6, 6, `<circle cx="1.5" cy="1.5" r="0.45" fill="#8a6440"/><circle cx="4.5" cy="4.2" r="0.35" fill="#8a6440"/>`);
    default: return P(5, 5, `<line x1="0" y1="0" x2="0" y2="5" stroke="#7d7b70" stroke-width="0.45" stroke-opacity="0.55"/>`, 45);
  }
}

function kindOf(p, CROPS) {
  if (!(p.owned || p.leased)) return ['neighbour', 0];
  if (p.crop) return ['crop', Math.min(1, p.crop.stage)];
  if (p.order?.kind === 'sow') return ['sow', 0];
  if (p.order?.kind === 'pasture' || p.use === 'pasture') return ['pasture', 0];
  return [p.sinceHarvest < 9 ? 'stubble' : 'fallow', 0];
}

// Little map symbols.
const gum = (x, z, s, r) => { const a = r, b = r + 2.1, c = r + 4.2, q = s * 0.42; return `<g fill="#7f8c66" fill-opacity="0.5" stroke="${INK2}" stroke-width="0.4"><circle cx="${f(x + Math.cos(a) * q)}" cy="${f(z + Math.sin(a) * q)}" r="${f(s * 0.62)}"/><circle cx="${f(x + Math.cos(b) * q)}" cy="${f(z + Math.sin(b) * q)}" r="${f(s * 0.55)}"/><circle cx="${f(x + Math.cos(c) * q)}" cy="${f(z + Math.sin(c) * q)}" r="${f(s * 0.5)}"/></g>`; };
const salt = (x, z, s) => `<path d="M${f(x - s)} ${f(z)}q${f(s * 0.5)} ${f(-s * 1.2)} ${f(s)} 0q${f(s * 0.5)} ${f(-s * 1.3)} ${f(s)} 0" fill="none" stroke="#8b8a6a" stroke-width="0.55"/>`;

export function farmMapSVG({ S, CROPS, meta, status, saga, hover }) {
  const r = rng('kurrajong-map');
  const defs = [], ground = [], water = [], lines = [], pads = [], marks = [], text = [];
  const T = (x, z, s, cls, extra = '') => text.push(`<text x="${f(x)}" y="${f(z)}" class="${cls}" ${extra}>${esc(s)}</text>`);

  // Paper edge and neat line.
  const [vx, vy, vw, vh] = VB, m = 6, frame = [[vx + m, vy + m], [vx + vw - m, vy + m], [vx + vw - m, vy + vh - m], [vx + m, vy + vh - m]];
  // Saltbush country past the northern boundary: open plain, low sandhills and bluebush, thinning to the farm.
  const north = -214;
  ground.push(`<path d="${smoothPath(wobble([[vx + m, north + 4], [-120, north - 2], [0, north + 3], [120, north - 4], [vx + vw - m, north + 2]], 'north', 2.2, 16))}L${vx + vw - m} ${vy + m}L${vx + m} ${vy + m}Z" fill="#c9a06a" fill-opacity="0.22"/>`);
  for (let i = 0; i < 150; i++) { const x = vx + 12 + r() * (vw - 24), z = vy + 12 + r() * (north - vy - 22); if (Math.abs(x) < 70 && z < vy + 34) continue; marks.push(salt(x, z, 1.6 + r() * 1.3)); }
  for (let i = 0; i < 5; i++) { const x0 = vx + 30 + i * 96 + r() * 20, z0 = vy + 40 + r() * 20, L = 44 + r() * 30; lines.push(`<path d="M${f(x0)} ${f(z0)}q${f(L / 2)} -5 ${f(L)} ${f(r() * 4 - 2)}" fill="none" stroke="#a7744a" stroke-width="0.7" stroke-opacity="0.6" stroke-dasharray="1.6 1.4"/>`); }
  T(0, vy + 24, 'SALTBUSH COUNTRY', 'fm-region');
  T(0, vy + 36, 'open plain, bluebush and red sandhills to the north', 'fm-note', 'text-anchor="middle"');

  // Kurrajong Creek, red gums along it, and the floodplain wash.
  const dam = Math.max(0, Math.min(1, S.climate?.dam ?? 0.6));
  const creek = smoothPath(wobble(CREEK, 'creek', 1.6, 18));
  water.push(`<path d="${creek}" fill="none" stroke="${WASH}" stroke-opacity="0.35" stroke-width="${f(9 + dam * 6)}" stroke-linecap="round"/>`);
  water.push(`<path d="${creek}" fill="none" stroke="${WATER}" stroke-width="${f(1.1 + dam * 1.4)}" stroke-linecap="round"${dam < 0.18 ? ' stroke-dasharray="5 3"' : ''}/>`);
  for (let i = 0; i < CREEK.length - 1; i++) {
    const [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1], L = Math.hypot(bx - ax, bz - az);
    for (let k = 0; k < L / 13; k++) { if (r() < 0.25) continue; const t = r(), side = r() < 0.5 ? -1 : 1, off = 8 + r() * 7, x = lerp(ax, bx, t) - (bz - az) / L * off * side, z = lerp(az, bz, t) + (bx - ax) / L * off * side; if (x < vx + 10 || x > vx + vw - 10 || z < vy + 10 || z > vy + vh - 10) continue; marks.push(gum(x, z, 3.2 + r() * 1.4, r() * 6)); }
  }
  T(-224, 40, 'Kurrajong Creek', 'fm-water', 'transform="rotate(-87 -224 40)"');

  // The road to town, farm tracks, the fire trail and the crossing track.
  const road = smoothPath(wobble(ROAD, 'road', 0.6, 14));
  lines.push(`<path d="${road}" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="${road}" fill="none" stroke="#efe5cc" stroke-width="1.5"/>`);
  T(14, 268, 'to Yarran', 'fm-note');
  for (const [i, t] of TRACKS.entries()) lines.push(`<path d="${smoothPath(wobble(t, 'track' + i, 0.5, 12))}" fill="none" stroke="${INK2}" stroke-width="0.7" stroke-dasharray="2.2 1.8"/>`);
  const trail = saga?.trail;
  lines.push(`<path d="${smoothPath(wobble(FIRE_TRAIL, 'trail', 0.8, 14))}" fill="none" stroke="${trail === 'blocked' ? '#8d3d2c' : INK}" stroke-width="1.1" stroke-dasharray="6 2.5"/>`);
  T(150, -207, saga ? 'Ridge fire trail' : 'Boundary track', 'fm-note', 'text-anchor="middle"');
  // Where the trail is blocked (gfx/sites.js: the fallen box gum and the washed-out culvert).
  if (trail === 'blocked') for (const [x, z, why] of [[40, -203, 'fallen tree'], [-120, -203, 'culvert out']]) { marks.push(`<path d="M${x - 4} ${z - 4}l8 8M${x + 4} ${z - 4}l-8 8" stroke="#8d3d2c" stroke-width="1.4"/>`); T(x, z - 8, why, 'fm-warn', 'text-anchor="middle"'); }
  lines.push(`<path d="${smoothPath(wobble(CROSSING_TRACK.filter(([x]) => x > vx), 'cross', 0.6, 12))}" fill="none" stroke="${INK2}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
  if (saga) { marks.push(`<rect x="-202" y="72" width="10" height="7" fill="none" stroke="${INK}" stroke-width="0.9" transform="rotate(-8 -197 76)"/>`); const ok = saga.crossing === 'repaired'; T(-240, 93, 'Carrow Rd', 'fm-note'); T(-240, 103, 'crossing', 'fm-note'); if (!ok) T(-240, 113, 'damaged', 'fm-note fm-bad'); }

  // Paddocks: fence lines in pen, hatched by what's in them, with the record written in.
  for (const p of S.paddocks) {
    const c = PAD_GEO[p.id]; if (!c) continue;
    const md = meta(p.id), [st, col, key] = status(p), [kind, stage] = kindOf(p, CROPS), farmed = p.owned || p.leased;
    defs.push(pattern(p.id, kind, col, stage));
    const edge = wobble(c, 'pad-' + p.id, 1.0, 10, true), d = poly(edge, true), d2 = poly(wobble(c, 'pad2-' + p.id, 1.4, 14, true), true);
    const [cx, cz] = centre(c), pw = Math.min(122, Math.min(c[1][0] - c[0][0], c[2][0] - c[3][0]) - 10), ready = p.crop && p.crop.stage >= 0.999;
    const burnt = S.mods?.burnt > S.t && ['tophill', 'stony'].includes(p.id) && kind === 'pasture', burn = burnt ? Math.min(1, (S.mods.burnt - S.t) / 3) : 0;
    if (burnt) defs.push(`<pattern id="fm-burn-${p.id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-50)"><line x1="0" y1="1" x2="4" y2="1" stroke="#1d1a17" stroke-width="1.3"/></pattern>`);
    const stL = burnt ? `${st}, burnt` : st;
    const label = `${md.name}, ${md.ha} hectares. ${stL}.${farmed ? ` Soil ${Math.round(p.soil)} of 100.` : ''}`;
    pads.push(`<g class="fm-pad${farmed ? '' : ' fm-nb'}${hover === p.id ? ' hot' : ''}" data-act="pad" data-id="${p.id}" role="button" tabindex="0" aria-label="${esc(label)}">
      <title>${esc(label)}</title>
      <path d="${d}" class="fm-wash" fill="${col}" fill-opacity="${farmed ? 0.16 + stage * 0.14 : 0.08}"/>
      <path d="${d}" fill="url(#fm-p-${p.id})"/>${burnt ? `<path d="${d}" fill="url(#fm-burn-${p.id})" fill-opacity="${f(0.25 + burn * 0.5)}"/>` : ''}
      <path d="${d}" class="fm-fence" fill="none" stroke="${INK}" stroke-width="1.05" stroke-linejoin="round"${farmed ? '' : ' stroke-dasharray="4 2.2"'}/>
      <path d="${d2}" fill="none" stroke="${INK}" stroke-width="0.35" stroke-opacity="0.5"/>
      <rect x="${f(cx - pw / 2)}" y="${f(cz - 30)}" width="${f(pw)}" height="${farmed ? 62 : 48}" rx="3" class="fm-plate"/>
      ${key ? glyphSvg(key, col, cx - pw / 2 + 8, cz - 22, 9) : ''}
      <text x="${f(cx)}" y="${f(cz - 12)}" class="fm-name">${esc(md.name)}</text>
      <text x="${f(cx)}" y="${f(cz + 1)}" class="fm-ha">${md.ha} ha${farmed ? ` · soil ${Math.round(p.soil)}` : ''}</text>
      <text x="${f(cx)}" y="${f(cz + 14)}" class="fm-st${ready ? ' ready' : ''}"${stL.length * 5.3 > pw - 6 ? ` textLength="${f(pw - 6)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(stL)}</text>
      ${farmed ? `<rect x="${f(cx - 34)}" y="${f(cz + 21)}" width="68" height="3" rx="1.5" fill="${INK}" fill-opacity="0.12"/><rect x="${f(cx - 34)}" y="${f(cz + 21)}" width="${f(68 * Math.max(0.02, Math.min(1, p.soil / 100)))}" height="3" rx="1.5" fill="#66785D"/>` : ''}
    </g>`);
  }

  // The homestead and yard, the dam and the windmill.
  const dr = 4 + dam * 6.5;
  water.push(`<ellipse cx="${DAM[0]}" cy="${DAM[1]}" rx="12.5" ry="11" fill="none" stroke="${INK2}" stroke-width="0.6" stroke-dasharray="1.2 1.2"/>`);
  water.push(`<ellipse cx="${DAM[0]}" cy="${DAM[1]}" rx="${f(dr * 1.08)}" ry="${f(dr)}" fill="${WASH}" fill-opacity="0.6" stroke="${WATER}" stroke-width="0.9"/>`);
  T(DAM[0], DAM[1] - 16, `Dam ${Math.round(dam * 100)}%`, 'fm-water', 'text-anchor="middle"');
  marks.push(`<g stroke="${INK}" stroke-width="0.7" fill="#efe5cc">
    <path d="M-16 6h16v12h-16z" /><path d="M-16 6l8-5 8 5" fill="none"/><path d="M-13 9h4M-6 9h4" stroke-width="0.5"/>
    <path d="M10 -18h16v12h-16z" fill="#c9c5b6"/><path d="M12 -18v12M16 -18v12M20 -18v12M24 -18v12" stroke-width="0.35"/>
    <path d="M22 16h16v12h-16z" fill="#d6c9a8"/><path d="M22 16l8 -4 8 4" fill="none"/>
    <circle cx="31" cy="5" r="2.3"/><circle cx="36.5" cy="5" r="2.3"/><circle cx="42" cy="5" r="2.3"/>
  </g>`);
  marks.push(`<g transform="translate(2 -46)" stroke="${INK}" stroke-width="0.6" fill="none"><path d="M-2.6 4l2.6-9 2.6 9"/><circle cx="0" cy="-6" r="3.2" stroke-dasharray="0.9 0.7"/><path d="M0 -6l5 -1.2"/></g>`);
  T(-4, 34, 'Homestead', 'fm-place', 'text-anchor="middle"');
  T(8, -38, 'mill & bore', 'fm-note');

  // Compass, cartouche and the surveyor's neat line.
  marks.push(`<g transform="translate(212 -170)" class="fm-compass"><circle r="13" fill="none" stroke="${INK}" stroke-width="0.6"/><circle r="10.5" fill="none" stroke="${INK}" stroke-width="0.3"/><path d="M0 -17L3.4 0 0 17 -3.4 0Z" fill="#efe5cc" stroke="${INK}" stroke-width="0.6"/><path d="M0 -17L3.4 0H-3.4Z" fill="${INK}"/><path d="M-13 0H13" stroke="${INK}" stroke-width="0.4"/><text y="-20" class="fm-n">N</text></g>`);
  const farm = S.farmName || 'Kurrajong Downs';
  text.push(`<g transform="translate(-238 246)"><rect width="176" height="30" fill="#efe5cc" fill-opacity="0.9" stroke="${INK}" stroke-width="0.7"/><rect x="2" y="2" width="172" height="26" fill="none" stroke="${INK}" stroke-width="0.3"/><text x="88" y="13" class="fm-title">${esc(farm.toUpperCase())}</text><text x="88" y="23.5" class="fm-note" text-anchor="middle">Parish of Yarran · plan of the holdings</text></g>`);
  lines.push(`<path d="${poly(wobble(frame, 'frame', 0.5, 30, true), true)}" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="${poly([[vx + m + 3, vy + m + 3], [vx + vw - m - 3, vy + m + 3], [vx + vw - m - 3, vy + vh - m - 3], [vx + m + 3, vy + vh - m - 3]], true)}" fill="none" stroke="${INK}" stroke-width="0.35"/>`);

  return `<svg class="farm-map" viewBox="${VB.join(' ')}" role="group" aria-label="Survey map of ${esc(farm)}. Choose a paddock to plan it.">
    <defs>${defs.join('')}<clipPath id="fm-clip"><rect x="${vx + m}" y="${vy + m}" width="${vw - 2 * m}" height="${vh - 2 * m}"/></clipPath></defs>
    <g clip-path="url(#fm-clip)">${ground.join('')}${water.join('')}${lines.join('')}${marks.join('')}</g>${pads.join('')}${text.join('')}
  </svg>`;
}
