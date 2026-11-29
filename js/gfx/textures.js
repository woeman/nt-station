// Procedural canvas textures, painted once at start-up.
import * as THREE from 'three';
import { rng } from './shaderlib.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

// Four hanging sprays of eucalyptus leaves in a 2x2 atlas, on transparent ground.
export function leafAtlas(palettes = [[82, 20, 33], [96, 16, 31], [72, 24, 29], [88, 13, 37]], seed = 1907, blossom = false) {
  const S = 1024, [c, x] = canvas(S, S), r = rng(seed);
  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * 512, oy = Math.floor(cell / 2) * 512, [ph, ps, pl] = palettes[cell];
    x.save(); x.beginPath(); x.rect(ox + 2, oy + 2, 508, 508); x.clip();
    // A few drooping twigs radiating from the top of the cell; leaves hang off them.
    const twigs = [];
    for (let k = 0; k < 7; k++) {
      const sx = ox + 80 + r() * 350, sy = oy + 30 + r() * 120, ang = Math.PI / 2 + (r() - 0.5) * 2.0, len = 150 + r() * 200;
      const pts = []; let px = sx, py = sy, a = ang;
      for (let i = 0; i < 8; i++) { pts.push([px, py]); a += (Math.PI / 2 - a) * 0.12 + (r() - 0.5) * 0.2; px += Math.cos(a) * len / 8; py += Math.sin(a) * len / 8; }
      twigs.push(pts);
      x.strokeStyle = hsl(20, 25, 32 + r() * 10, 0.9); x.lineWidth = 2.2; x.beginPath(); x.moveTo(...pts[0]); for (const p of pts) x.lineTo(...p); x.stroke();
    }
    for (let layer = 0; layer < 3; layer++) {
      for (let i = 0; i < 70; i++) {
        const tw = twigs[Math.floor(r() * twigs.length)], j = 1 + Math.floor(r() * (tw.length - 1)), [px, py] = tw[j];
        const old = r() < 0.05, l = pl + (layer - 1) * 6 + (r() - 0.5) * 8;
        if (blossom) { x.fillStyle = hsl(ph + (r() - 0.5) * 20, ps, l + 10); for (let b = 0; b < 5; b++) { x.beginPath(); x.ellipse(px + (r() - 0.5) * 40, py + (r() - 0.5) * 36, 7 + r() * 6, 5 + r() * 4, r() * 3, 0, 7); x.fill(); } continue; }
        const len = 44 + r() * 40, wid = 6 + r() * 5, ang = Math.PI / 2 + (r() - 0.5) * 1.7, bend = (r() - 0.5) * 0.9;
        x.save(); x.translate(px, py); x.rotate(ang - Math.PI / 2);
        const g = x.createLinearGradient(0, 0, 0, len);
        g.addColorStop(0, old ? hsl(28, 45, 34) : hsl(ph, ps, l - 5)); g.addColorStop(1, old ? hsl(36, 55, 46) : hsl(ph + 5, ps + 4, l + 7));
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0);
        x.bezierCurveTo(wid, len * 0.25, wid * 0.8 + bend * 14, len * 0.7, bend * 20, len);
        x.bezierCurveTo(-wid * 0.6 + bend * 14, len * 0.7, -wid, len * 0.25, 0, 0); x.fill();
        x.strokeStyle = hsl(ph, ps - 4, l + 14, 0.45); x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 2); x.quadraticCurveTo(bend * 7, len * 0.55, bend * 19, len - 3); x.stroke();
        x.restore();
      }
    }
    x.restore();
  }
  return tex(c, { clamp: true });
}

// Corrugated iron: a ridged normal map (repeats across the sheet) and a weathering map with rust streaks.
// Ridges vary along u (sheets running down a slope); horizontal = true makes them vary along v (tanks and silos).
export function corrugation(horizontal = false) {
  const W = horizontal ? 4 : 64, H = horizontal ? 64 : 4, [c, x] = canvas(W, H), img = x.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = horizontal ? j : i, slope = Math.cos(k / 64 * Math.PI * 2 * 4) * 0.75;
    let nx = horizontal ? 0 : -slope, ny = horizontal ? slope : 0; const l = Math.hypot(nx, ny, 1);
    const o = (j * W + i) * 4; img.data[o] = (nx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); return tex(c, { linear: true });
}
export function weathering(seed = 3, rust = 0.5) {
  const [c, x] = canvas(512, 512), r = rng(seed);
  x.fillStyle = '#d9dcd8'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,40,36'},${r() * 0.07})`; x.fillRect(r() * 512, r() * 512, 2 + r() * 14, 1 + r() * 3); }
  for (let i = 0; i < 70 * rust; i++) {
    const px = r() * 512, py = r() * 512, len = 30 + r() * 220, w = 2 + r() * 9;
    const g = x.createLinearGradient(0, py, 0, py + len); g.addColorStop(0, `rgba(150,74,34,${0.35 + r() * 0.4})`); g.addColorStop(1, 'rgba(150,74,34,0)');
    x.fillStyle = g; x.fillRect(px, py, w, len);
  }
  for (let i = 0; i < 40 * rust; i++) { const px = r() * 512, py = r() * 512, rad = 3 + r() * 16; const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(120,58,26,${0.5 + r() * 0.4})`); g.addColorStop(1, 'rgba(140,70,30,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(60,58,50,${0.06 + r() * 0.06})`; x.fillRect(0, i * 64 + 58, 512, 6); }
  return tex(c);
}
// Painted weatherboards, tinted by the paint colour.
export function weatherboard() {
  const [c, x] = canvas(256, 256), r = rng(11);
  x.fillStyle = '#f2efe8'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { const y = i * 16; const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, 'rgba(0,0,0,0.22)'); g.addColorStop(0.18, 'rgba(0,0,0,0.02)'); g.addColorStop(0.85, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.08)'); x.fillStyle = g; x.fillRect(0, y, 256, 16); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.6 ? '90,80,70' : '255,255,255'},${r() * 0.06})`; x.fillRect(r() * 256, r() * 256, 4 + r() * 20, 1); }
  return tex(c);
}
export function timber(seed = 5, base = '#7a6047', boards = false) {
  const [c, x] = canvas(128, 512), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, 128, 512);
  if (boards) for (let b = 0; b < 4; b++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.08})`; x.fillRect(b * 32, 0, 32, 512); }
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '30,20,12' : '210,190,160'},${0.05 + r() * 0.12})`; x.lineWidth = 1 + r() * 2.5; const px = r() * 128; x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= 512; y += 32) x.lineTo(px + Math.sin(y * 0.02 + i) * 4 + (r() - 0.5) * 2, y); x.stroke(); }
  for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(40,26,16,0.35)'; x.beginPath(); x.ellipse(r() * 128, r() * 512, 3 + r() * 4, 6 + r() * 8, 0, 0, 7); x.fill(); }
  if (boards) for (let b = 0; b < 4; b++) { x.fillStyle = 'rgba(25,18,12,0.55)'; x.fillRect(b * 32, 0, 2, 512); x.fillStyle = 'rgba(255,240,220,0.12)'; x.fillRect(b * 32 + 2, 0, 1, 512); }
  return tex(c);
}
export function brick() {
  const [c, x] = canvas(256, 256), r = rng(9);
  x.fillStyle = '#bfb2a0'; x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 5; col++) { const bx = col * 64 + (row % 2) * 32, by = row * 16; x.fillStyle = hsl(10 + r() * 14, 38 + r() * 14, 30 + r() * 12); x.fillRect(bx + 2, by + 2, 60, 12); }
  return tex(c);
}
// Dirt road: compacted wheel ruts, loose gravel and a grassy crown.
export function road() {
  const [c, x] = canvas(128, 512), r = rng(21);
  x.fillStyle = '#a5875f'; x.fillRect(0, 0, 128, 512);
  for (const [a, b, col] of [[0, 14, 'rgba(120,118,66,0.75)'], [114, 128, 'rgba(120,118,66,0.75)'], [56, 72, 'rgba(126,120,70,0.55)'], [22, 48, 'rgba(120,92,62,0.45)'], [80, 106, 'rgba(120,92,62,0.45)']]) { x.fillStyle = col; x.fillRect(a, 0, b - a, 512); }
  for (let i = 0; i < 5000; i++) { const g = r(); x.fillStyle = g < 0.5 ? `rgba(70,50,32,${r() * 0.35})` : `rgba(230,214,180,${r() * 0.35})`; x.fillRect(r() * 128, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5); }
  for (let i = 0; i < 260; i++) { const px = r() < 0.5 ? r() * 14 : 114 + r() * 14, py = r() * 512; x.fillStyle = `rgba(${90 + r() * 60},${100 + r() * 50},50,0.6)`; x.fillRect(px, py, 1.5, 4 + r() * 6); }
  return tex(c);
}
export function gravel() {
  const [c, x] = canvas(256, 256), r = rng(33);
  x.fillStyle = '#ad9370'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) { x.fillStyle = r() < 0.5 ? `rgba(80,62,44,${r() * 0.4})` : `rgba(235,222,196,${r() * 0.4})`; x.beginPath(); x.arc(r() * 256, r() * 256, 0.6 + r() * 1.8, 0, 7); x.fill(); }
  return tex(c);
}
// A square cloth for washing on the line.
export function cloth(colour) { const [c, x] = canvas(32, 32); x.fillStyle = colour; x.fillRect(0, 0, 32, 32); x.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 32; i += 4) x.fillRect(i, 0, 2, 32); return tex(c); }

// Straw for round bales: wound strands on the barrel, a spiral on the face.
export function straw(face = false) {
  const [c, x] = canvas(256, 256), r = rng(face ? 41 : 40);
  x.fillStyle = '#c9ab67'; x.fillRect(0, 0, 256, 256);
  if (face) { for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '120,92,44' : '240,220,160'},${0.15 + r() * 0.2})`; x.lineWidth = 1 + r() * 2; x.beginPath(); x.arc(128, 128, 4 + i * 2.1 + r() * 2, r() * 6, r() * 6 + 4); x.stroke(); } }
  else { for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '120,92,44' : '245,228,170'},${0.1 + r() * 0.25})`; x.lineWidth = 0.8 + r() * 1.6; const y = r() * 256; x.beginPath(); x.moveTo(r() * 256 - 40, y); x.lineTo(r() * 256 + 40, y + (r() - 0.5) * 8); x.stroke(); } x.fillStyle = 'rgba(70,90,120,0.5)'; for (const y of [60, 128, 196]) x.fillRect(0, y, 256, 2); }
  return tex(c);
}

// Clipped hedge: dense small leaves over dark depth.
export function hedge() {
  const [c, x] = canvas(256, 256), r = rng(52);
  x.fillStyle = '#26361f'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const px = r() * 256, py = r() * 256, l = 18 + r() * 22; x.fillStyle = hsl(95 + r() * 25, 30 + r() * 15, l); x.beginPath(); x.ellipse(px, py, 2 + r() * 3, 1.2 + r() * 1.6, r() * 3, 0, 7); x.fill(); }
  return tex(c);
}
// Fallen jacaranda petals: purple specks on transparent ground, thinning towards the edge.
export function petals() {
  const [c, x] = canvas(512, 512), r = rng(61);
  for (let i = 0; i < 9000; i++) { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.8) * 250; if (r() > 1.1 - d / 250) continue; const px = 256 + Math.cos(a) * d, py = 256 + Math.sin(a) * d; x.fillStyle = hsl(262 + r() * 18, 45 + r() * 15, 52 + r() * 16, 0.85); x.beginPath(); x.ellipse(px, py, 1.5 + r() * 2, 1 + r() * 1.5, r() * 3, 0, 7); x.fill(); }
  return tex(c, { clamp: true });
}
