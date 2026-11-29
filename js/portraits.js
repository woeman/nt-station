// Painted stand-in portraits. Until a commissioned portrait is installed at assets/characters/<id>.webp,
// each person gets a soft, out-of-focus painted likeness in place of a monogram: built here as an SVG, with
// the same light from the left, palette and setting the portrait brief (docs/PORTRAIT_PROMPT.md) asks for.
// They are deliberately low in detail, a figure seen through a dusty window, so they never compete with
// the real paintings: the moment a real portrait loads it covers the stand-in (see .has-art in the CSS).
// Presentation only; nothing here touches the simulation.
import { setDrawnPortrait } from './narrative.js';

// Backdrops, by setting: sky or wall at the top, a middle band, ground or floor, and out-of-focus shapes.
const BG = {
  shed: { top: '#2f2f2a', mid: '#46443b', low: '#3a372f', door: '#c9a874', blobs: [['#57524a', 230, 160, 60, 90], ['#6b5a44', 60, 300, 70, 40]] },
  bank: { top: '#4a5260', mid: '#6b6f72', low: '#3d3f40', door: '#d8cfb8', blobs: [['#7d8586', 240, 150, 50, 110], ['#554b3e', 80, 330, 90, 30]] },
  office: { top: '#5a5547', mid: '#77705e', low: '#4b4537', door: '#e0d2b0', blobs: [['#8b7a5e', 250, 230, 46, 70], ['#6a604d', 40, 260, 40, 90]] },
  fence: { top: '#9fb0b6', mid: '#c5a66b', low: '#a65b3d', blobs: [['#66785d', 250, 190, 60, 40], ['#292d26', 40, 250, 8, 70], ['#292d26', 270, 255, 7, 60]] },
  woolshed: { top: '#3a3229', mid: '#6d5a42', low: '#4e4031', door: '#e2c78f', blobs: [['#c9b48a', 230, 300, 80, 30], ['#2a241d', 260, 120, 30, 120]] },
  saleyards: { top: '#b9b4a1', mid: '#b59a6e', low: '#8a6a4a', blobs: [['#777e7d', 60, 250, 90, 6], ['#777e7d', 240, 270, 90, 6], ['#777e7d', 150, 290, 140, 5]] },
  shop: { top: '#6e604d', mid: '#8a7759', low: '#5a4c3a', door: '#efe2c4', blobs: [['#c9b48a', 240, 200, 50, 30], ['#d9c9a5', 250, 250, 46, 24], ['#a48d68', 40, 230, 40, 50]] },
  kitchen: { top: '#605a4d', mid: '#7d7462', low: '#4e473b', door: '#cdbfa0', blobs: [['#3d3a33', 245, 170, 44, 34], ['#8f8269', 50, 300, 80, 30]] },
  creek: { top: '#b8c3bf', mid: '#8a9472', low: '#7a6a49', blobs: [['#66785d', 60, 180, 80, 60], ['#e5d7ba', 250, 140, 18, 110], ['#55654e', 255, 210, 70, 50]] },
  hall: { top: '#c0c3b6', mid: '#a89b7c', low: '#7c6646', door: '#e8dcc0', blobs: [['#e5d7ba', 60, 200, 70, 80], ['#c5a66b', 250, 250, 60, 30]] },
  trail: { top: '#c8b591', mid: '#a88a5f', low: '#8c5a3c', blobs: [['#7b8466', 50, 270, 70, 20], ['#7b8466', 260, 265, 60, 18], ['#5f6650', 230, 250, 30, 14]] },
  brigade: { top: '#3c3a34', mid: '#5d5a50', low: '#4a453b', door: '#cdb68a', blobs: [['#8c3b2e', 245, 260, 70, 50], ['#777e7d', 60, 140, 40, 120]] },
  pub: { top: '#4d3b2b', mid: '#7a5b3c', low: '#4a3727', door: '#e0b878', blobs: [['#c79a5d', 60, 160, 40, 40], ['#c79a5d', 250, 150, 34, 34], ['#3a2a1e', 150, 330, 160, 30]] },
};

// Skin: [lit, shadow]. Hair styles: short, cropped, ponytail, plait, curly, bob, tied, swept, scarf.
// Hats: felt, straw, cap. Clothes: [shirt, outer layer or null].
const P = {
  tom: { bg: 'shed', skin: ['#d7a483', '#94614a'], hair: ['#9b7b4c', 'cropped'], clothes: ['#8a7f5d', '#3e3a2c'], stubble: 1, neck: 'open', age: 0.2 },
  diane: { bg: 'bank', skin: ['#e2bea2', '#9c7461'], hair: ['#c8b48c', 'bob'], clothes: ['#e8dcc4', '#2c3445'], glasses: 1, age: 0.5 },
  sunil: { bg: 'office', skin: ['#b07e5c', '#6b4433'], hair: ['#2a2622', 'short', '#7a7570'], clothes: ['#8f9aa4', null], glasses: 1, collar: 1, age: 0.4 },
  fiona: { bg: 'woolshed', skin: ['#d9a988', '#956650'], hair: ['#b59f7b', 'tied'], clothes: ['#a49577', null], age: 0.45 },
  craig: { bg: 'saleyards', skin: ['#d89a80', '#9a5d4a'], hair: ['#a6a29a', 'swept'], hat: ['felt', '#5e5040'], clothes: ['#a9bccb', '#4f4a3c'], tache: '#9c968c', collar: 1, age: 0.65 },
  ray: { bg: 'shed', skin: ['#c99272', '#87573f'], hair: ['#4a3b2c', 'cropped'], hat: ['cap', '#6d6a55'], clothes: ['#5e6a72', null], stubble: 1, age: 0.4 },
  mel: { bg: 'shop', skin: ['#e6c2a6', '#a37a63'], hair: ['#3a2c24', 'scarf', '#7f6a4e'], clothes: ['#d8cdb6', '#b8a684'], earrings: 1, age: 0.25 },
  leanne: { bg: 'kitchen', skin: ['#dcb796', '#9a7258'], hair: ['#1f1c1a', 'bob'], clothes: ['#5a5f58', '#2f332f'], age: 0.35 },
  priya: { bg: 'creek', skin: ['#b98462', '#704634'], hair: ['#1d1a18', 'plait'], hat: ['straw', '#c9b07c'], clothes: ['#d9d2bf', null], age: 0.25 },
  hannah: { bg: 'creek', skin: ['#e4b597', '#a2705a'], hair: ['#8c6a46', 'ponytail'], hat: ['cap', '#5b6a5a'], clothes: ['#9fa89a', null], freckles: 1, age: 0.15 },
  rhonda: { bg: 'hall', skin: ['#8a5a40', '#4e2f22'], hair: ['#8f8a84', 'curly'], clothes: ['#b58f80', '#5e5d4e'], glasses: 1, age: 0.6 },
  kyle: { bg: 'trail', skin: ['#7f523a', '#47291d'], hair: ['#1c1714', 'curly'], hat: ['felt', '#4a3d2f'], clothes: ['#8f8564', null], beard: '#221b17', age: 0.2 },
  col: { bg: 'brigade', skin: ['#d39a7e', '#8f5a45'], hair: ['#dcd8d0', 'cropped'], clothes: ['#c9a63c', null], collar: 1, age: 0.85, stoop: 1 },
  shaz: { bg: 'pub', skin: ['#dfb293', '#9a6c55'], hair: ['#6e2f26', 'shoulder', '#8b847c'], clothes: ['#222222', '#5a4b42'], towel: 1, age: 0.5 },
  marg: { bg: 'office', skin: ['#d9a98c', '#966650'], hair: ['#d8d4cc', 'short'], clothes: ['#8e9a8a', '#5b4b3c'], glasses: 1, age: 0.9 },
  gus: { bg: 'fence', skin: ['#c58d6b', '#7f523b'], hair: ['#3b3632', 'curly', '#8a857f'], clothes: ['#6d7f94', null], tache: '#2e2a27', neck: 'open', age: 0.55 },
};

function hairShapes(style, col, grey) {
  const g = grey || col;
  switch (style) {
    case 'cropped': return `<path d="M101 112c-4-40 18-62 49-62s53 22 49 62c-6-20-22-32-49-32s-43 12-49 32z" fill="${col}"/>`;
    case 'short': return `<path d="M98 122c-8-48 16-74 52-74s60 26 52 74c-4-14-8-26-16-32-12 8-48 10-74 2-8 8-12 20-14 30z" fill="${col}"/><path d="M104 96c10-30 70-36 90-4" stroke="${g}" stroke-width="7" fill="none" opacity=".3"/>`;
    case 'swept': return `<path d="M100 110c-2-36 20-58 50-58s50 20 50 56c-10-16-30-26-52-26s-40 12-48 28z" fill="${col}"/>`;
    case 'bob': return `<path d="M92 170c-14-80 6-122 58-122s72 42 58 122c-8-30-6-60-10-74-18 10-60 12-88 0-6 18-2 44-18 74z" fill="${col}"/>`;
    case 'shoulder': return `<path d="M86 230c-16-110 0-182 64-182s80 72 64 182c-10-50-10-100-16-134-20 12-64 12-90-2-6 34-8 86-22 136z" fill="${col}"/><path d="M148 52c0 14 2 22 4 30" stroke="${g}" stroke-width="4" opacity=".8"/>`;
    case 'tied': return `<path d="M96 132c-10-56 14-84 54-84s64 28 54 84c-6-24-20-40-54-42-34 2-48 18-54 42z" fill="${col}"/><ellipse cx="200" cy="82" rx="20" ry="16" fill="${col}"/><path d="M110 70c14-10 26-12 40-12" stroke="#e5d7ba" stroke-width="3" opacity=".25"/>`;
    case 'ponytail': return `<path d="M98 130c-10-50 14-78 52-78s62 28 52 78c-6-22-22-36-52-38-30 2-46 16-52 38z" fill="${col}"/><path d="M196 110c18 20 22 60 10 96-4-30-12-56-22-70z" fill="${col}"/>`;
    case 'plait': return `<path d="M98 132c-8-52 14-80 52-80s60 28 52 80c-6-24-22-38-52-40-30 2-46 16-52 40z" fill="${col}"/><path d="M204 150c12 30 14 76 6 120" stroke="${col}" stroke-width="14" stroke-linecap="round" fill="none"/>`;
    case 'curly': return `<g fill="${col}"><circle cx="112" cy="96" r="20"/><circle cx="134" cy="76" r="22"/><circle cx="162" cy="74" r="22"/><circle cx="188" cy="92" r="20"/><circle cx="102" cy="122" r="14"/><circle cx="198" cy="120" r="14"/></g><g fill="${g}" opacity=".55"><circle cx="124" cy="80" r="10"/><circle cx="176" cy="80" r="10"/><circle cx="104" cy="112" r="7"/><circle cx="196" cy="110" r="7"/></g>`;
    case 'scarf': return `<path d="M96 136c-10-58 14-90 54-90s64 32 54 90c-6-26-20-44-54-46-34 2-48 20-54 46z" fill="${col}"/><path d="M92 104c4-44 30-64 58-64s56 20 58 64c-20-14-38-20-58-20s-38 6-58 20z" fill="${g}"/>`;
    default: return '';
  }
}

function hatShapes(type, col) {
  if (type === 'felt') return `<ellipse cx="150" cy="86" rx="92" ry="17" fill="${col}"/><path d="M106 86c0-30 8-50 44-50s44 20 44 50z" fill="${col}"/><path d="M106 80h88" stroke="#1d1a16" stroke-width="5" opacity=".6"/><ellipse cx="150" cy="92" rx="70" ry="8" fill="#000" opacity=".25"/>`;
  if (type === 'straw') return `<ellipse cx="150" cy="84" rx="98" ry="18" fill="${col}"/><path d="M108 84c0-28 10-46 42-46s42 18 42 46z" fill="${col}"/><path d="M108 78h84" stroke="#7a6448" stroke-width="4" opacity=".7"/>`;
  if (type === 'cap') return `<path d="M100 96c0-34 20-50 50-50s50 16 50 50z" fill="${col}"/><path d="M96 96c-4 6-20 10-30 8 8-8 20-12 34-12z" fill="${col}"/><path d="M98 96h104" stroke="#000" stroke-width="4" opacity=".2"/>`;
  return '';
}

function build(id, p) {
  const b = BG[p.bg] || BG.office, [lit, sh] = p.skin, [shirt, outer] = p.clothes, a = p.age || 0.3;
  const u = `kdp-${id}`;
  const lines = a > 0.4 ? `<g stroke="${sh}" stroke-width="1.6" fill="none" opacity="${(0.15 + a * 0.3).toFixed(2)}"><path d="M120 128q6 4 14 3M166 131q8 1 14-3"/><path d="M134 158q-8 10-6 22M166 158q8 10 6 22"/>${a > 0.6 ? '<path d="M128 104q22-5 44 0"/>' : ''}</g>` : '';
  const sy = p.stoop ? 8 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice">
<defs>
<filter id="${u}p" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="${id.length * 7}"/><feDisplacementMap in="SourceGraphic" scale="11"/><feGaussianBlur stdDeviation="1.5"/></filter>
<filter id="${u}s"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="${u}b"><feGaussianBlur stdDeviation="11"/></filter>
<filter id="${u}g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.16 0 0 0 0 0.14 0 0 0 0 0.11 0 0 0 0.5 0"/></filter>
<filter id="${u}m"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="${id.length * 13}"/><feColorMatrix values="0 0 0 0 0.12 0 0 0 0 0.09 0 0 0 0 0.06 0 0 0 0.55 -0.22"/></filter>
<filter id="${u}k"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 0.9 0 0 0 0 0.84 0 0 0 0 0.72 0 0 0 0.12 0"/></filter>
<linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b.top}"/><stop offset=".55" stop-color="${b.mid}"/><stop offset="1" stop-color="${b.low}"/></linearGradient>
<radialGradient id="${u}f" cx=".36" cy=".38" r=".75"><stop offset="0" stop-color="${lit}"/><stop offset=".55" stop-color="${mix(lit, sh, 0.35)}"/><stop offset="1" stop-color="${sh}"/></radialGradient>
<linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(shirt, '#fff3dc', 0.18)}"/><stop offset=".6" stop-color="${shirt}"/><stop offset="1" stop-color="${mix(shirt, '#000', 0.35)}"/></linearGradient>
${outer ? `<linearGradient id="${u}o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mix(outer, '#fff3dc', 0.12)}"/><stop offset="1" stop-color="${mix(outer, '#000', 0.35)}"/></linearGradient>` : ''}
<linearGradient id="${u}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe7bf" stop-opacity=".22"/><stop offset=".5" stop-color="#ffe7bf" stop-opacity="0"/><stop offset="1" stop-color="#1a1712" stop-opacity=".28"/></linearGradient>
</defs>
<rect width="300" height="400" fill="url(#${u}bg)"/>
<g filter="url(#${u}b)">${b.door ? `<rect x="-20" y="40" width="70" height="300" fill="${b.door}" opacity=".55"/>` : ''}${b.blobs.map(([c, x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity=".85"/>`).join('')}</g>
<g filter="url(#${u}p)" transform="translate(0 ${sy})">
<path d="M20 400c4-80 30-126 82-144l48-8 48 8c52 18 78 64 82 144z" fill="url(#${u}c)"/>
${outer ? `<path d="M20 400c4-80 30-126 82-144l20-3 14 147zM280 400c-4-80-30-126-82-144l-20-3-14 147z" fill="url(#${u}o)"/>` : ''}
${p.collar ? `<path d="M118 258l32 26 32-26-8-8-24 16-24-16z" fill="${mix(shirt, '#fff3dc', 0.25)}"/>` : `<path d="M126 256l24 40 24-40" stroke="${mix(shirt, '#000', 0.3)}" stroke-width="3" fill="none"/>`}
${p.towel ? `<path d="M196 266c20 6 40 20 52 44l-14 90h-30l6-80c-4-20-10-36-14-54z" fill="#d9cfb8"/><path d="M206 290l30 6M204 304l28 6" stroke="#a6553f" stroke-width="3" opacity=".7"/>` : ''}
<path d="M124 200c0 30-2 44-6 56 18 14 46 14 64 0-4-12-6-26-6-56z" fill="${mix(lit, sh, 0.55)}"/>
<path d="M122 236c14 10 42 10 56 0v-14c-16 10-40 10-56 0z" fill="${sh}" opacity=".6"/>
<g transform="translate(150 142) scale(1.24) translate(-150 -130)">
<ellipse cx="100" cy="136" rx="9" ry="15" fill="${mix(lit, sh, 0.3)}"/><ellipse cx="200" cy="136" rx="9" ry="15" fill="${sh}"/>
${p.earrings ? '<circle cx="101" cy="152" r="2.5" fill="#d8b45c"/><circle cx="199" cy="152" r="2.5" fill="#8f7638"/>' : ''}
<path d="M102 128c0-46 20-72 48-72s48 26 48 72c0 50-20 82-48 82s-48-32-48-82z" fill="url(#${u}f)"/>
<g filter="url(#${u}s)">
<ellipse cx="180" cy="146" rx="26" ry="56" fill="${sh}" opacity=".65"/>
<ellipse cx="130" cy="122" rx="15" ry="7" fill="${sh}" opacity=".55"/><ellipse cx="170" cy="122" rx="15" ry="7" fill="${sh}" opacity=".7"/>
<ellipse cx="131" cy="126" rx="7" ry="3.2" fill="#231b16" opacity=".75"/><ellipse cx="169" cy="126" rx="7" ry="3.2" fill="#1d1612" opacity=".8"/>
<path d="M152 130c2 12 6 20 8 28" stroke="${sh}" stroke-width="5" opacity=".6"/>
<ellipse cx="151" cy="163" rx="10" ry="3.5" fill="${sh}" opacity=".7"/>
<ellipse cx="138" cy="146" rx="10" ry="7" fill="#e7a58a" opacity=".18"/>
<ellipse cx="151" cy="182" rx="14" ry="2.6" fill="#4a2a22" opacity=".55"/><ellipse cx="151" cy="188" rx="10" ry="3" fill="${lit}" opacity=".3"/>
<ellipse cx="128" cy="140" rx="10" ry="16" fill="#fff1d8" opacity=".14"/>
${p.stubble ? `<path d="M112 168c8 30 22 40 38 40s30-10 38-40c-10 18-24 22-38 22s-28-4-38-22z" fill="${sh}" opacity=".45"/>` : ''}
</g>
${lines}
${p.freckles ? `<g fill="${sh}" opacity=".35">${[[132, 142], [138, 146], [145, 141], [158, 142], [164, 146], [170, 141], [150, 148]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3"/>`).join('')}</g>` : ''}
${p.tache ? `<path d="M130 174c8-6 14-6 20-3 6-3 12-3 20 3-2 6-10 6-20 3-10 3-18 3-20-3z" fill="${p.tache}" filter="url(#${u}s)"/><path d="M132 174c8-5 12-5 18-2 6-3 10-3 18 2" stroke="${p.tache}" stroke-width="5" fill="none"/>` : ''}
${p.beard ? `<path d="M106 150c0 40 18 64 44 64s44-24 44-64c-6 18-12 26-20 28-6-10-16-12-24-12s-18 2-24 12c-8-2-14-10-20-28z" fill="${p.beard}" opacity=".92"/><path d="M134 184c8 4 24 4 32 0" stroke="${mix(lit, sh, 0.5)}" stroke-width="3" opacity=".6"/>` : ''}
${p.hat && p.hair[1] === 'curly' ? `<g fill="${p.hair[0]}"><circle cx="104" cy="108" r="9"/><circle cx="196" cy="108" r="9"/></g>` : hairShapes(p.hair[1], p.hair[0], p.hair[2])}
${p.glasses ? `<g fill="none" stroke="#2c2620" stroke-width="2" opacity=".75"><rect x="116" y="116" width="28" height="18" rx="7"/><rect x="156" y="116" width="28" height="18" rx="7"/><path d="M144 123q6-3 12 0M116 122l-14-4M184 122l14-4"/></g><path d="M120 119l10 0" stroke="#fff6e0" stroke-width="2" opacity=".35"/>` : ''}
${p.hat ? hatShapes(p.hat[0], p.hat[1]) : ''}
${p.hat ? `<ellipse cx="150" cy="104" rx="52" ry="18" fill="#120f0c" opacity=".35" filter="url(#${u}s)"/>` : ''}
</g>
</g>
<rect width="300" height="400" fill="url(#${u}l)"/>
<rect width="300" height="400" filter="url(#${u}m)"/>
<rect width="300" height="400" filter="url(#${u}k)"/>
<rect width="300" height="400" filter="url(#${u}g)" opacity=".5"/>
</svg>`;
}

function mix(a, b, t) {
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const x = h(a), y = h(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Every person without a commissioned portrait gets a stand-in. Those with one (every portrait from the brief has now arrived)
// are left out, to avoid a flash of the stand-in before the real painting loads.
const HAS_ART = new Set(['marg', 'gus', 'tom', 'hannah', 'kyle', 'rhonda', 'col', 'shaz', 'diane', 'sunil', 'leanne', 'fiona', 'craig', 'ray', 'priya', 'mel']);
export const STAND_INS = Object.keys(P).filter(id => !HAS_ART.has(id));
export function standInSvg(id) { return P[id] ? build(id, P[id]) : ''; }
for (const id of STAND_INS) {
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(build(id, P[id]));
  setDrawnPortrait(id, `<img src="${url}" alt="" draggable="false">`);
}
