// The station's working plant, in simple low-poly shapes: a bore with its windmill or solar pump, tank and trough
// at each water; the turkey nest; steel cattle yards with a loading ramp; fuel tanks; the airstrip and windsock;
// a road train; a mustering helicopter; and the things investments add (solar at the bores, trap yards, new
// quarters, a hangar). Also the plants that mark each kind of country: termite mounds on the red soil, spinifex
// on the desert block, bluebush along Coolibah Creek.
//
// Each piece is one merged geometry with colours on its vertices, so a whole set of yards is a single draw.
// Presentation only: it reads the game state in syncStation() and the month's report in playJobs(), and never
// writes to either.
import { STEEL_L } from './phototex.js';
import * as THREE from 'three';
import { PAD_GEO, PAD_LAND, ROAD, TURKEY_NEST, AIRSTRIP, WATER_SPOTS, waterAt, heightAt, bilin, lerp } from './layout.js';
import { rng, patch } from './shaderlib.js';
import { mergeGeos, tintGeo, shrubGeo } from './ground.js';

const COL = { steel: '#8c918f', zinc: '#c3c7c3', tank: '#b4bab8', concrete: '#b3ab9d', rust: '#7a4a2e', white: '#e8e4da', red: '#a8312a', dark: '#2b2826', glass: '#27313a', panel: '#1b2a40', timber: '#7d6248', earth: '#96604a', tyre: '#1e1c1b', crate: '#6f7473', orange: '#e0762a', door: '#3d5546' };
// One coloured piece of a kit: a geometry turned, moved and tinted.
function piece(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); return tintGeo(g, COL[col] || col); }
const box = (w, h, d, col, x, y, z, rx, ry, rz) => piece(new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz);
const cyl = (r0, r1, h, seg, col, x, y, z, rx, ry, rz) => piece(new THREE.CylinderGeometry(r0, r1, h, seg), col, x, y, z, rx, ry, rz);
// A rod between two points.
function rod(a, b, r, col, seg = 4) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z);
  return tintGeo(g, COL[col] || col);
}
function kit(parts) { const g = mergeGeos(parts); g.deleteAttribute('aTop'); g.computeBoundingSphere(); return g; }
// A run of steel cattle rail from (x0, z0) to (x1, z1): posts and four rails.
function rails(out, x0, z0, x1, z1, h = 1.8, col = 'steel') {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), a = Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= n; i++) out.push(box(0.14, h + 0.15, 0.14, col, lerp(x0, x1, i / n), (h + 0.15) / 2, lerp(z0, z1, i / n)));
  for (let k = 1; k <= 4; k++) out.push(box(L, 0.09, 0.06, col, (x0 + x1) / 2, h * k / 4, (z0 + z1) / 2, 0, -a));
}

// The windmill tower without its wheel, a tank and a trough: one water point. `mill` false gives a solar pump instead.
function waterGeo(mill) {
  const P = [];
  P.push(cyl(2.9, 2.9, 0.25, 16, 'concrete', 3.4, 0.12, 0), cyl(2.7, 2.7, 2.1, 18, 'tank', 3.4, 1.3, 0), cyl(2.78, 2.78, 0.1, 18, 'steel', 3.4, 2.36, 0));
  P.push(box(6, 0.62, 1.2, 'concrete', -3.6, 0.31, 2.4), rod([0.9, 0.3, 0.4], [-0.8, 0.3, 2.4], 0.05, 'dark'));
  if (mill) {
    const H = 9.4, legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [a, b] of legs) P.push(rod([a * 1.15 - 3.4, 0, b * 1.15 - 3], [a * 0.22 - 3.4, H, b * 0.22 - 3], 0.055, 'steel'));
    for (let i = 1; i <= 3; i++) { const y = i * 2.4, w = 1.15 - (y / H) * 0.93; for (const s of [-1, 1]) { P.push(box(w * 2, 0.05, 0.05, 'steel', -3.4, y, -3 + s * w), box(0.05, 0.05, w * 2, 'steel', -3.4 + s * w, y, -3)); } }
    P.push(box(0.9, 0.12, 0.9, 'timber', -3.4, H - 0.6, -3), box(0.1, 0.1, 2.6, 'steel', -3.4, H + 0.35, -4.1), box(0.04, 1.2, 1.7, 'red', -3.4, H + 0.4, -5.4), rod([-3.4, 0, -3], [-3.4, H, -3], 0.03, 'dark'));
  } else {
    P.push(cyl(0.07, 0.07, 2.4, 5, 'steel', -3.4, 1.2, -3), box(3.2, 0.1, 2.0, 'panel', -3.4, 2.5, -3, -0.5), box(3.3, 0.06, 2.1, 'zinc', -3.4, 2.46, -3.02, -0.5), box(0.6, 0.8, 0.5, 'zinc', -2.4, 0.4, -3), cyl(0.12, 0.12, 0.9, 6, 'steel', -3.4, 0.45, -1.6));
  }
  return kit(P);
}
function fanGeo() {
  const P = [];
  for (let i = 0; i < 14; i++) { const g = new THREE.BoxGeometry(0.42, 1.25, 0.03); g.rotateY(0.45); g.translate(0, 1.2, 0); g.rotateZ(i / 14 * Math.PI * 2); P.push(tintGeo(g, '#c5c9c4')); }
  P.push(piece(new THREE.TorusGeometry(1.85, 0.035, 4, 24), 'steel'), piece(new THREE.TorusGeometry(0.95, 0.03, 4, 18), 'steel'), cyl(0.15, 0.15, 0.5, 6, 'steel', 0, 0, 0, Math.PI / 2));
  return kit(P);
}
// Solar panels on a frame beside a bore.
function solarGeo() {
  const P = [];
  for (let i = 0; i < 3; i++) { const x = 7.2 + i * 3.5; P.push(box(3.2, 0.1, 2.2, 'panel', x, 1.6, -3.6, -0.5), box(3.3, 0.06, 2.3, 'zinc', x, 1.56, -3.62, -0.5), cyl(0.07, 0.07, 1.5, 5, 'steel', x, 0.75, -3.6)); }
  return kit(P);
}
// A trap yard round a trough: panels and a spear gate, so cattle walk in to drink and can be drafted there.
function trapGeo() {
  const P = [], x0 = -9.5, x1 = 0.6, z0 = -1.6, z1 = 6.6;
  rails(P, x0, z0, x1, z0, 1.7); rails(P, x1, z0, x1, z1, 1.7); rails(P, x0, z1, x1, z1, 1.7); rails(P, x0, z0, x0, 1.2, 1.7); rails(P, x0, 3.8, x0, z1, 1.7);
  P.push(box(0.08, 1.5, 1.8, 'red', x0 - 0.6, 0.85, 1.9, 0, 0.5), box(0.08, 1.5, 1.8, 'red', x0 - 0.6, 0.85, 3.1, 0, -0.5));
  return kit(P);
}
// The main cattle yards: receiving and holding yards, a round forcing yard, a race and a loading ramp.
function yardsGeo() {
  const P = [], W = 13, D = 10;
  rails(P, -W, -D, W, -D); rails(P, W, -D, W, D); rails(P, W, D, -W, D); rails(P, -W, D, -W, -D);
  rails(P, -4, -D, -4, D); rails(P, -W, 0, -4, 0); rails(P, 5, -D, 5, 4); rails(P, 5, 0, W, 0); rails(P, -4, 4, 5, 4);
  // Round yard.
  for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI * 2, a1 = (i + 1) / 12 * Math.PI * 2; rails(P, 0.5 + Math.cos(a0) * 3.6, -4.6 + Math.sin(a0) * 3.6, 0.5 + Math.cos(a1) * 3.6, -4.6 + Math.sin(a1) * 3.6, 1.8); }
  // The race and crush along the south side, up to the ramp.
  rails(P, -2, D - 1.3, 8, D - 1.3, 1.9); P.push(box(2.4, 2.1, 1.2, 'red', -1, 1.05, D - 0.65), box(11, 0.06, 1.6, 'zinc', 3, 2.5, D - 0.65));
  // Loading ramp: an earth and steel ramp up to deck height, with solid sides.
  P.push(box(1.7, 0.2, 6.4, 'timber', 9, 0.8, D + 3.1, -0.24), box(0.08, 1.5, 6.4, 'zinc', 8.1, 1.5, D + 3.1, -0.24), box(0.08, 1.5, 6.4, 'zinc', 9.9, 1.5, D + 3.1, -0.24));
  for (const z of [D + 1.6, D + 3.6, D + 5.8]) for (const s of [-1, 1]) P.push(box(0.14, (z - D) * 0.5 + 0.9, 0.14, 'steel', 9 + s * 0.95, ((z - D) * 0.5 + 0.9) / 2, z));
  // Shade over the working area, a water trough and a few drums.
  P.push(box(7, 0.08, 5, 'zinc', -8.5, 3.3, 5), box(2.6, 0.5, 0.8, 'concrete', -11, 0.25, -8.6), box(2.6, 0.5, 0.8, 'concrete', 9, 0.25, -8.6));
  for (const [x, z] of [[-11.8, 2.8], [-5.2, 2.8], [-11.8, 7.2], [-5.2, 7.2]]) P.push(box(0.14, 3.3, 0.14, 'steel', x, 1.65, z));
  return kit(P);
}
function fuelGeo() {
  const P = [box(9, 0.5, 5.4, 'concrete', 0, 0.25, 0), box(8.4, 0.3, 4.8, 'dark', 0, 0.42, 0)];
  for (const [z, col] of [[-1.25, 'white'], [1.25, 'zinc']]) { P.push(cyl(1.05, 1.05, 6.6, 12, col, 0, 2.1, z, 0, 0, Math.PI / 2)); for (const x of [-2.4, 2.4]) P.push(box(0.3, 1.1, 2.0, 'steel', x, 0.95, z)); }
  P.push(box(0.6, 1.5, 0.5, 'red', 4.9, 0.75, 0), cyl(0.04, 0.04, 2.4, 4, 'dark', 4.4, 1.4, 0.4, 0, 0, 0.5));
  return kit(P);
}
// New quarters and kitchen: a long white accommodation block with a skillion roof and a verandah, and a mess beside it.
function quartersGeo() {
  const P = [box(20, 0.25, 8.4, 'concrete', 0, 0.12, 0.8), box(19, 2.7, 5, 'white', 0, 1.6, -0.6), box(20.2, 0.14, 9.2, 'zinc', 0, 3.25, 0.9, 0.11)];
  for (let i = 0; i < 6; i++) { const x = -8 + i * 3.2; P.push(box(0.9, 2.0, 0.08, 'door', x - 0.5, 1.25, 1.94), box(0.9, 0.8, 0.08, 'glass', x + 0.8, 1.9, 1.94), box(0.8, 0.5, 0.6, 'zinc', x + 0.8, 2.3, -3.4)); }
  for (let i = 0; i <= 5; i++) P.push(box(0.12, 2.5, 0.12, 'steel', -9.6 + i * 3.84, 1.45, 4.6));
  P.push(box(8, 3.0, 7, 'white', 15.5, 1.75, 0), box(9, 0.14, 8.2, 'zinc', 15.5, 3.5, 0, 0.09), box(3, 1.3, 0.08, 'glass', 15.5, 2.0, 3.54), cyl(1.5, 1.5, 2.4, 12, 'tank', 21.5, 1.2, -2.5), cyl(0.12, 0.12, 1.8, 6, 'steel', 13, 4.2, -2));
  return kit(P);
}
function hangarGeo() {
  const W = 13, D = 11, H = 5, P = [box(W + 2, 0.2, D + 9, 'concrete', 0, 0.1, 4), box(W, H, 0.12, 'zinc', 0, H / 2, -D / 2)];
  for (const s of [-1, 1]) { P.push(box(0.12, H, D, 'zinc', s * W / 2, H / 2, 0), box(W / 2 + 0.5, 0.12, D + 0.8, 'zinc', s * W / 4, H + 0.75, 0, 0, 0, -s * 0.23)); for (const z of [-D / 2, 0, D / 2]) P.push(box(0.25, H, 0.25, 'steel', s * W / 2, H / 2, z)); }
  P.push(box(W, 0.9, 0.12, 'zinc', 0, H - 0.2, D / 2), cyl(0.5, 0.5, 1.1, 10, 'red', -4.6, 0.75, -3.6), cyl(0.5, 0.5, 1.1, 10, 'red', -3.4, 0.75, -3.8), box(2.4, 1, 1, 'steel', 4.4, 0.7, -4.4));
  // The pad out the front, with an H.
  P.push(cyl(4.2, 4.2, 0.06, 20, '#9c958a', 0, 0.24, 12), box(0.3, 0.02, 2.2, 'white', -0.8, 0.29, 12), box(0.3, 0.02, 2.2, 'white', 0.8, 0.29, 12), box(1.6, 0.02, 0.3, 'white', 0, 0.29, 12));
  return kit(P);
}
// A two-seat mustering helicopter. Nose towards -z, like the other vehicles. The rotors are separate, so they can turn.
function heliGeo() {
  const P = [];
  const bub = new THREE.SphereGeometry(1, 10, 8); bub.scale(0.85, 0.92, 1.15); P.push(piece(bub, 'glass', 0, 1.55, -0.5));
  const back = new THREE.SphereGeometry(1, 8, 6); back.scale(0.8, 0.85, 1.0); P.push(piece(back, 'red', 0, 1.5, 0.35));
  P.push(rod([0, 1.7, 0.9], [0, 1.95, 5.2], 0.13, 'white', 6), box(0.06, 1.3, 0.7, 'red', 0, 2.2, 5.2), box(1.1, 0.05, 0.4, 'white', 0, 1.95, 4.7), cyl(0.09, 0.09, 0.9, 6, 'dark', 0, 2.75, 0.2), box(0.7, 0.5, 0.9, 'dark', 0, 2.3, 0.5));
  for (const s of [-1, 1]) { P.push(rod([s * 0.95, 0.08, -1.6], [s * 0.95, 0.08, 1.6], 0.05, 'dark', 5)); for (const z of [-0.8, 0.8]) P.push(rod([s * 0.95, 0.08, z], [s * 0.5, 0.9, z * 0.7], 0.04, 'dark')); }
  return kit(P);
}
// A road train: a bonneted prime mover and three double-deck stock crates. Front towards -z.
function roadTrainGeo() {
  const P = [], wheel = (x, z, r = 0.52) => P.push(cyl(r, r, 0.42, 10, 'tyre', x, r, z, 0, 0, Math.PI / 2));
  const TL = 11.2, GAP = 1.5, z0 = -((6.6 + 3 * TL + 3 * GAP) / 2);
  // Prime mover.
  P.push(box(2.3, 0.5, 6.6, 'dark', 0, 1.05, z0 + 3.3), box(2.2, 1.25, 2.3, 'red', 0, 1.9, z0 + 1.25), box(2.45, 2.3, 2.1, 'red', 0, 2.4, z0 + 3.4), box(2.3, 0.9, 0.08, 'glass', 0, 2.95, z0 + 2.33), box(2.45, 1.9, 1.3, 'white', 0, 2.25, z0 + 5.1));
  P.push(box(2.6, 1.3, 0.18, 'steel', 0, 1.25, z0 - 0.05), box(2.1, 0.9, 0.08, 'dark', 0, 1.9, z0 + 0.08), box(2.5, 0.14, 2.3, 'white', 0, 3.62, z0 + 3.4));
  for (const s of [-1, 1]) { P.push(cyl(0.09, 0.09, 2.6, 6, 'steel', s * 1.28, 3.0, z0 + 4.5), cyl(0.36, 0.36, 1.6, 8, 'steel', s * 1.05, 0.95, z0 + 4.2, Math.PI / 2)); wheel(s * 1.05, z0 + 1.2); wheel(s * 1.0, z0 + 5.0); wheel(s * 1.0, z0 + 6.1); }
  // Three crates, each on a dolly and a tri-axle.
  for (let i = 0; i < 3; i++) {
    const zc = z0 + 6.6 + GAP * (i + 0.6) + TL * (i + 0.5);
    P.push(box(2.45, 0.28, TL, 'dark', 0, 1.35, zc), box(2.35, 3.0, TL - 0.2, 'crate', 0, 2.95, zc), box(2.5, 0.1, TL, 'zinc', 0, 4.5, zc));
    for (const y of [1.75, 2.35, 2.95, 3.55, 4.15]) P.push(box(2.52, 0.11, TL - 0.1, 'zinc', 0, y, zc));
    for (let k = 0; k <= 4; k++) P.push(box(2.54, 3.1, 0.12, 'zinc', 0, 2.95, zc - TL / 2 + 0.06 + k * (TL - 0.12) / 4));
    P.push(rod([0, 1.2, zc - TL / 2], [0, 1.1, zc - TL / 2 - GAP], 0.07, 'steel'));
    for (const s of [-1, 1]) { for (const dz of [-1.3, -0.1, 1.1]) wheel(s * 1.0, zc + TL / 2 - 2.4 + dz); for (const dz of [0, 1.2]) wheel(s * 1.0, zc - TL / 2 + 1.0 + dz); }
  }
  return kit(P);
}
// A termite mound: a lumpy spire of the soil it stands on.
function moundGeo(seed) {
  const r = rng(seed), P = [];
  for (let i = 0; i < 4; i++) { const h = 1.9 - i * 0.35 + r() * 0.3, g = new THREE.ConeGeometry(0.5 - i * 0.07, h, 6); g.translate((r() - 0.5) * 0.55 * i, h / 2 - 0.05, (r() - 0.5) * 0.55 * i); P.push(tintGeo(g, i % 2 ? '#ffffff' : '#e9e2dc')); }
  return kit(P);
}

const smoothstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TRAIN_PARK = [11, 82], HELI_PARK = [-40, 60], HANGAR = [-52, 44];
// The road's x at a given z, so a truck follows it.
function roadX(z) { for (let i = 0; i < ROAD.length - 1; i++) { const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1]; if (z <= az && z >= bz) return lerp(bx, ax, (z - bz) / (az - bz)); } return z > ROAD[0][1] ? ROAD[0][0] + (z - ROAD[0][1]) * 0.015 : ROAD[ROAD.length - 1][0]; }

export const StationMethods = {
  buildStation() {
    const G = this.groups = this.groups || {}, own = name => { const g = new THREE.Group(); g.visible = false; g.userData.noBake = true; this.scene.add(g); G[name] = g; return g; };
    const kitMat = this.kitMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.28, flatShading: true }), {
      key: 'kit', vHead: 'varying vec3 vWP;', vEnd: 'vWP = transformed;', fHead: 'varying vec3 vWP; uniform sampler2D tSteel;',
      // Riveted, rust-streaked plate over the station's steel (js/gfx/phototex.js): the grain, and a little of the rust.
      fColor: 'vec3 st = texture2D(tSteel, vec2(vWP.x + vWP.z, vWP.y) / 2.6).rgb; float sl = clamp(dot(st, vec3(0.3, 0.59, 0.11)) / ' + STEEL_L + ', 0.45, 1.7); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, sl, 0.7), st * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / ' + STEEL_L + '), 0.22);',
    });
    const put = (geo, x, z, ry = 0, parent = this.scene, y = heightAt(x, z), s = 1) => { const m = new THREE.Mesh(geo, kitMat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const padMat = new THREE.MeshStandardMaterial({ color: '#8f6a50', roughness: 1, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const padGeo = new THREE.CircleGeometry(12, 20); padGeo.rotateX(-Math.PI / 2);

    // ---- Waters: up to three drawn in each paddock. The first and third have windmills, the second a solar pump.
    const wg = [waterGeo(true), waterGeo(false)], fg = fanGeo(), sg = solarGeo(), tg = trapGeo();
    const tankW = new THREE.CircleGeometry(2.6, 18); tankW.rotateX(-Math.PI / 2);
    const troughW = new THREE.PlaneGeometry(5.6, 0.85); troughW.rotateX(-Math.PI / 2);
    this.waters = {};
    for (const id in PAD_GEO) {
      this.waters[id] = WATER_SPOTS.map((_, k) => {
        const [x, z] = waterAt(id, k), g = new THREE.Group(), mill = k !== 1;
        g.position.set(x, heightAt(x, z), z); g.rotation.y = (k * 1.9 + id.length * 0.7) % 6.28; this.scene.add(g);
        const pad = new THREE.Mesh(padGeo, padMat); pad.position.y = 0.22; pad.receiveShadow = true; g.add(pad);
        put(wg[mill ? 0 : 1], 0, 0, 0, g, 0);
        const tw = new THREE.Mesh(tankW, this.waterMatRound); tw.position.set(3.4, 2.2, 0); g.add(tw);
        const rw = new THREE.Mesh(troughW, this.waterMatRound); rw.position.set(-3.6, 0.58, 2.4); g.add(rw);
        if (mill) { const fan = put(fg, -3.4, -2.25, 0, g, 9.75); fan.castShadow = false; this.fans.push(fan); }
        const solar = put(sg, 0, 0, 0, g, 0), trap = put(tg, 0, 0, 0, g, 0); solar.visible = false; trap.visible = false;
        return { g, solar, trap };
      });
    }
    // ---- The turkey nest: a ring bank of red earth pushed up on the plain, the water held above ground level.
    { const [x, z] = TURKEY_NEST, y = heightAt(x, z), earth = this.mat(COL.earth, { roughness: 1, flatShading: false });
      const outer = new THREE.CylinderGeometry(9.2, 16, 2.6, 40, 1, true), inner = new THREE.CylinderGeometry(9.2, 7.4, 2.4, 40, 1, true), top = new THREE.RingGeometry(8.8, 9.6, 40); top.rotateX(-Math.PI / 2);
      this.add(outer, 0, x, y + 1.2, z, { material: earth }); this.add(inner, 0, x, y + 1.4, z, { material: this.mat(COL.earth, { roughness: 1, flatShading: false, side: THREE.BackSide }), cast: false }); this.add(top, 0, x, y + 2.52, z, { material: earth, cast: false }); }

    // ---- Steel cattle yards and loading ramp, beside the workshop. Fuel tanks behind it.
    put(yardsGeo(), 30, 12, 0);
    put(fuelGeo(), 38, -9, 0.2);

    // ---- The airstrip: a graded red strip with white markers and a windsock.
    this.airstrip = this.ribbon(AIRSTRIP, 13, '#b98f6c', 0.17, 6);
    { const P = [], [a, b] = AIRSTRIP; for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const x = lerp(a[0], b[0], i / 8) + s * 7.6, z = lerp(a[1], b[1], i / 8); P.push(piece(new THREE.ConeGeometry(0.45, 0.7, 6), 'white', x, heightAt(x, z) + 0.35, z)); }
      P.push(cyl(0.07, 0.09, 6.2, 6, 'steel', -37, heightAt(-37, 98) + 3.1, 98));
      put(kit(P), 0, 0, 0, this.scene, 0);
      const sock = this.windsock = new THREE.Group(); sock.position.set(-37, heightAt(-37, 98) + 6, 98); this.scene.add(sock);
      const cone = new THREE.ConeGeometry(0.42, 2.6, 8, 1, true); cone.rotateZ(Math.PI / 2); cone.translate(1.4, 0, 0);
      const cm = new THREE.Mesh(cone, new THREE.MeshStandardMaterial({ color: COL.orange, roughness: 0.9, side: THREE.DoubleSide })); cm.castShadow = true; sock.add(cm); }

    // ---- Investments, hidden until bought.
    put(hangarGeo(), HANGAR[0], HANGAR[1], 0.35, own('heli'));
    put(quartersGeo(), -20, 60, 0.3, own('quarters'));

    // ---- The helicopter and the road train. Each is parked when the station owns one; either way they turn up
    // for the muster and for trucking.
    const heli = this.heli = new THREE.Group(); heli.scale.setScalar(1.45); heli.visible = false; this.scene.add(heli);
    const hb = new THREE.Mesh(heliGeo(), kitMat); hb.castShadow = true; heli.add(hb);
    const rotorG = kit([box(7.8, 0.04, 0.22, 'dark', 0, 0, 0), cyl(0.16, 0.16, 0.14, 6, 'steel', 0, 0, 0)]);
    this.rotor = new THREE.Mesh(rotorG, kitMat); this.rotor.position.set(0, 3.22, 0.2); heli.add(this.rotor);
    this.tailRotor = new THREE.Mesh(kit([box(0.04, 1.3, 0.12, 'dark', 0, 0, 0)]), kitMat); this.tailRotor.position.set(0.14, 2.0, 5.25); heli.add(this.tailRotor);
    const train = this.train = new THREE.Mesh(roadTrainGeo(), kitMat); train.castShadow = true; train.receiveShadow = true; train.visible = false; this.scene.add(train);
    this.own = {}; this.parkPlant();
  },

  // Plants that mark each kind of country.
  buildCountry() {
    const r = rng(7373), low = this.low, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const clearOfWater = (id, x, z) => WATER_SPOTS.every((_, k) => { const [wx, wz] = waterAt(id, k); return Math.hypot(x - wx, z - wz) > 15; }) && Math.hypot(x - TURKEY_NEST[0], z - TURKEY_NEST[1]) > 19;
    const scatter = (id, n, f) => { const c = PAD_GEO[id]; for (let i = 0, tries = 0; i < n && tries < n * 4; tries++) { const [x, z] = bilin(c, 0.03 + r() * 0.94, 0.03 + r() * 0.94); if (!clearOfWater(id, x, z)) continue; f(x, z); i++; } };
    const place = (geo, mat, list, shadow) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(([x, z, s, sy, tint], i) => { q.setFromAxisAngle(up, r() * 6.283); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, sc.set(s, s * sy, s)); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(tint)); });
      im.castShadow = shadow; im.receiveShadow = true; im.userData.noScar = true; this.scene.add(im); return im;
    };
    // Termite mounds on the red country, a few on the desert block.
    const mounds = [], moundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
    for (const [id, n] of [['turkey', 90], ['jumpup', 80], ['desert', 40]]) scatter(id, low ? n / 2 : n, (x, z) => mounds.push([x, z, 0.7 + r() * 1.0, 0.8 + r() * 0.7, id === 'desert' ? '#b9693f' : '#a55a3b']));
    [moundGeo(3), moundGeo(8)].forEach((g, k) => place(g, moundMat, mounds.filter((_, i) => i % 2 === k), true));
    // Spinifex: pale, rounded hummocks across the desert block, and a little on the stony rises.
    const hummockMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { key: 'hummock', fHead: 'uniform float uGreen;', fColor: 'diffuseColor.rgb *= mix(vec3(1.06, 1.0, 0.86), vec3(0.9, 1.04, 0.84), uGreen);' });
    const spin = [];
    scatter('desert', low ? 260 : 620, (x, z) => spin.push([x, z, 1.0 + r() * 1.3, 0.42 + r() * 0.22, r() < 0.3 ? '#c9bd7a' : '#b3ad6e']));
    scatter('jumpup', low ? 30 : 70, (x, z) => spin.push([x, z, 0.8 + r() * 0.8, 0.45, '#b9b074']));
    // (These modelled hummocks, about 900 triangles each and shadowed, step aside for photo cards once the spinifex
    // picture has loaded: js/gfx/photos.js.)
    this.spinModel = place(shrubGeo(41, '#d9cf96', '#f3ecc0'), hummockMat, spin, !low) || null;
    // Bluebush and lignum on the channels of Coolibah Creek.
    const blue = [];
    scatter('coolibah', low ? 60 : 150, (x, z) => blue.push([x, z, 0.8 + r() * 0.9, 0.7 + r() * 0.3, r() < 0.5 ? '#7f8f7a' : '#6a7d66']));
    place(shrubGeo(52, '#e0e6dc', '#ffffff'), hummockMat, blue, !low);
  },

  // What the station owns, and how many waters each paddock has.
  syncStation(S) {
    const own = this.own = S.own || {}, G = this.groups;
    for (const p of S.paddocks) {
      const W = this.waters[p.id]; if (!W) continue;
      const run = p.owned || p.leased, n = run ? Math.max(1, Math.min(3, Math.ceil((p.waters || 0) / 4))) : 0;
      W.forEach((w, k) => { w.g.visible = k < n; w.solar.visible = !!own.solar; w.trap.visible = !!own.yards && k === 0; });
    }
    G.heli.visible = !!own.heli; G.quarters.visible = !!own.quarters; if (G.fencing) G.fencing.visible = !!own.fencing;
    if (!this.anim) this.parkPlant();
  },
  // Put the helicopter and the road train where they live between jobs (or out of sight if the station has none).
  parkPlant() {
    const own = this.own || {}, h = this.heli, t = this.train;
    h.visible = !!own.heli; h.position.set(HELI_PARK[0], heightAt(...HELI_PARK) + 0.3, HELI_PARK[1]); h.rotation.set(0, 2.6, 0); this.heliFlying = false;
    t.visible = !!own.roadtrain; t.position.set(TRAIN_PARK[0], heightAt(...TRAIN_PARK) + 0.05, TRAIN_PARK[1]); t.rotation.set(0, Math.PI, 0);
    this.trainAt = null; this.heliAt = null;
  },

  // ---------- The month's work, played out during the timelapse ----------
  // Each job gets a share of the daylight: a wildfire or an early burn smokes over its paddock, the helicopter
  // works a paddock being mustered, and a road train leaves when cattle were sold.
  playJobs(A, k, dt) {
    const n = A.jobs.length; if (!n) return;
    if (k <= 0.3 || k >= 0.9) { if (this._job >= 0 || this._jobOn) this.stopJob(); return; }
    const x = Math.min(0.999, (k - 0.3) / 0.6) * n, ji = Math.floor(x), jf = x - ji, j = A.jobs[ji];
    if (this._job !== ji) { this.stopJob(); this._job = ji; this._jobOn = j; if (this.onJob) this.onJob(j); }
    const pd = j.id && this.pads[j.id];
    if (j.kind === 'muster' && pd) {
      // The helicopter comes in, then sweeps back and forth across the paddock, pushing the mobs towards the yards.
      const h = this.heli, th = jf * 15, [tx, tz] = bilin(pd.c, 0.5 + 0.42 * Math.sin(th), 0.5 + 0.4 * Math.sin(th * 0.47 + 1));
      const from = this.own.heli ? HELI_PARK : [pd.center.x + 260, pd.center.z - 120], e = smoothstep(0, 0.16, jf) * (1 - smoothstep(0.9, 1, jf));
      const px = lerp(from[0], tx, e), pz = lerp(from[1], tz, e), py = heightAt(px, pz) + 1 + e * (13 + 3 * Math.sin(th * 1.7));
      const dx = px - h.position.x, dz = pz - h.position.z, sp = Math.hypot(dx, dz) / Math.max(dt, 0.001);
      if (h.visible && this.heliFlying && sp > 0.5) { const want = Math.atan2(dx, dz) + Math.PI; let d = want - h.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; h.rotation.y += d * Math.min(1, dt * 5); h.rotation.x = -Math.min(0.3, sp * 0.006); h.rotation.z = Math.max(-0.35, Math.min(0.35, -d * 0.6)); }
      h.position.set(px, py, pz); h.visible = true; this.heliFlying = true; this.heliAt = [px, pz, py];
      // The mobs bunch and walk for the corner nearest the yards.
      const best = [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].map(uv => [uv, Math.hypot(...bilin(pd.c, ...uv).map((c, i) => c - [30, 12][i]))]).sort((a, b) => a[1] - b[1])[0][0];
      for (const m of new Set(this.cattle.filter(c => c.mob.pad === j.id).map(c => c.mob))) { m.worked = 1; m.pu = (best[0] - m.u) * 0.55; m.pv = (best[1] - m.v) * 0.55; const [mx, mz] = bilin(pd.c, m.u, m.v); if (this.rain < 0.1 && Math.random() < 0.5) this.emitDust(mx, heightAt(mx, mz) + 1.5, mz, dt, 2); }
    } else if ((j.kind === 'fire' || j.kind === 'burn') && pd) {
      // Smoke over the paddock, and the grass going black behind the front.
      const k2 = j.kind === 'fire' ? 1 : 0.55;
      this.monthFire = k2 * Math.sin(Math.min(1, jf * 1.3) * Math.PI * 0.5); this.fireAt.set(pd.center.x - 30, pd.center.y + 4, pd.center.z);
      pd.uni.uBurn.value = Math.max(pd.uni.uBurn.value, jf * k2);
    } else if (j.kind === 'truck') {
      // The road train pulls away from the yards and heads out the front gate.
      const t = this.train, z = lerp(TRAIN_PARK[1], 470, jf * jf * (3 - 2 * jf)), x = roadX(z) + (z < 110 ? (TRAIN_PARK[0] - roadX(z)) * (1 - smoothstep(TRAIN_PARK[1], 110, z)) : 0);
      t.visible = true; t.position.set(x, heightAt(x, z) + 0.05, z); t.rotation.set(0, Math.PI, 0); this.trainAt = [x, z, 14 * Math.sin(jf * Math.PI)];
      if (this.rain < 0.1 && jf > 0.05) this.emitDust(x, heightAt(x, z) + 1, z - 22, dt, 3);
    }
  },
  stopJob() {
    const j = this._jobOn; this._jobOn = null;
    if (!j) return;
    if (j.kind === 'muster') for (const c of this.cattle) c.mob.worked = 0;
    if (j.kind === 'fire' || j.kind === 'burn') this.monthFire = 0;
    this.parkPlant();
  },
  endJobs() { this.stopJob(); this._job = -1; this.monthFire = 0; for (const c of this.cattle) c.mob.worked = 0; this.parkPlant(); },

  updateStation(dt, T) {
    if (this.heliFlying && this.heli.visible) { this.rotor.rotation.y += dt * 34; this.tailRotor.rotation.x += dt * 50; }
    if (this.windsock) { const w = this.U.wind.value; this.windsock.rotation.y = 0.5 + Math.sin(T * 0.21) * 0.5; this.windsock.rotation.z = -Math.max(0.05, 1.1 - w * 0.75) + Math.sin(T * 3.1) * 0.05; }
  },
};
export { TRAIN_PARK, HELI_PARK, PAD_LAND };
