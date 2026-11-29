// The homestead and its yard: weatherboard house under a hipped iron roof, sheds, woolshed, silos, windmill,
// the clutter of a working farm, the machinery, and the cosmetic upgrades.
import * as THREE from 'three';
import { heightAt } from './layout.js';
import { rng, patch } from './shaderlib.js';
import * as TX from './textures.js';
import { mergeGeos, tintGeo } from './ground.js';
import { gumGeometry } from './trees.js';

const V2 = THREE.Vector2;
// Boxes and cylinders with UVs in metres, so textures keep a true scale on every face.
export function mBox(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); } return g; }
// A box with enough segments to wobble, UVs in metres.
function mBoxSeg(w, h, d) { const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 1.2), 2, 2), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [d, h] : ay > 0.5 ? [w, d] : [w, h]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return g; }
export function mCyl(rt, rb, h, seg = 24, open = false) { const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv, C = Math.PI * 2 * Math.max(rt, rb); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * C, uv.getY(i) * h); return g; }
function fromTris(pos, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
// Hipped roof over a w x d rectangle; corrugations run down each slope.
export function hipRoof(w, d, h, oh = 0.45) {
  const W = w / 2 + oh, D = d / 2 + oh, rx = Math.max(0, W - D), Ls = Math.hypot(D, h), pos = [], uv = [];
  const tri = (a, b, c, ua, ub, uc) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); };
  tri([-W, 0, D], [W, 0, D], [rx, h, 0], [-W, 0], [W, 0], [rx, Ls]); tri([-W, 0, D], [rx, h, 0], [-rx, h, 0], [-W, 0], [rx, Ls], [-rx, Ls]);
  tri([W, 0, -D], [-W, 0, -D], [-rx, h, 0], [-W, 0], [W, 0], [rx, Ls]); tri([W, 0, -D], [-rx, h, 0], [rx, h, 0], [-W, 0], [rx, Ls], [-rx, Ls]);
  tri([W, 0, D], [W, 0, -D], [rx, h, 0], [-D, 0], [D, 0], [0, Ls]); tri([-W, 0, -D], [-W, 0, D], [-rx, h, 0], [-D, 0], [D, 0], [0, Ls]);
  return fromTris(pos, uv);
}
// Gabled roof: ridge along x.
export function gableRoof(w, d, h, oh = 0.5) {
  const W = w / 2 + oh, D = d / 2 + oh, Ls = Math.hypot(D, h), pos = [], uv = [];
  const quad = (a, b, c, e) => { pos.push(...a, ...b, ...c, ...a, ...c, ...e); uv.push(a[0], 0, b[0], 0, c[0], Ls, a[0], 0, c[0], Ls, e[0], Ls); };
  quad([-W, 0, D], [W, 0, D], [W, h, 0], [-W, h, 0]);
  quad([W, 0, -D], [-W, 0, -D], [-W, h, 0], [W, h, 0]);
  return fromTris(pos, uv);
}
function gableEnds(w, d, h) { const pos = [], uv = []; for (const s of [-1, 1]) { const x = s * w / 2; if (s < 0) pos.push(x, 0, -d / 2, x, 0, d / 2, x, h, 0); else pos.push(x, 0, d / 2, x, 0, -d / 2, x, h, 0); uv.push(-d / 2, 0, d / 2, 0, 0, h); } return fromTris(pos, uv); }
// Bullnose verandah roof following a path of wall points with outward normals.
function bullnose(path, depth, y0, y1, segT = 7) {
  const pos = [], uv = [], P = (i, k) => { const t = k / segT, x = depth * Math.sin(t * Math.PI / 2), y = y0 - (y0 - y1) * (1 - Math.cos(t * Math.PI / 2)); const [px, pz, nx, nz] = path[i]; return [px + nx * x, y, pz + nz * x]; };
  const us = [0]; for (let i = 1; i < path.length; i++) { const a = P(i - 1, segT), b = P(i, segT); us.push(us[i - 1] + Math.hypot(a[0] - b[0], a[2] - b[2])); }
  const vs = [0]; for (let k = 1; k <= segT; k++) { const a = P(0, k - 1), b = P(0, k); vs.push(vs[k - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < segT; k++) {
    const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1);
    pos.push(...a, ...c, ...b, ...a, ...d, ...c); uv.push(us[i], vs[k], us[i + 1], vs[k + 1], us[i + 1], vs[k], us[i], vs[k], us[i], vs[k + 1], us[i + 1], vs[k + 1]);
  }
  return fromTris(pos, uv);
}
// Path around three sides of a body (x: -hw..hw, z: -hd..hd), with rounded corners at the front.
function wrapPath(hw, hd) {
  const p = [[hw, -hd, 1, 0], [hw, hd, 1, 0]];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push([hw, hd, Math.cos(a), Math.sin(a)]); }
  p.push([-hw, hd, 0, 1]);
  for (let i = 1; i <= 6; i++) { const a = Math.PI / 2 + (i / 6) * Math.PI / 2; p.push([-hw, hd, Math.cos(a), Math.sin(a)]); }
  p.push([-hw, -hd, -1, 0]);
  return p;
}

// Merge a group's static meshes that share a material into one mesh each, to cut draw calls.
// Anything flagged userData.dynamic (and everything under it) is left alone.
export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), byMat = new Map();
  root.traverse(o => {
    if (o === root || !o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (p.userData.dynamic) return;
    const key = o.material.uuid + (o.castShadow ? 's' : 'n');
    if (!byMat.has(key)) byMat.set(key, []); byMat.get(key).push(o);
  });
  for (const list of byMat.values()) {
    if (list.length < 2) continue;
    const geos = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return g; });
    const names = ['position', 'normal', 'uv', 'color'].filter(n => geos.every(g => g.attributes[n]));
    const total = geos.reduce((t, g) => t + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const n of names) { const size = geos[0].attributes[n].itemSize, arr = new Float32Array(total * size); let o = 0; for (const g of geos) { arr.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(arr, size)); }
    const mesh = new THREE.Mesh(out, list[0].material); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = true; root.add(mesh);
    for (const o of list) o.parent.remove(o);
  }
}

const G_shopUtes = w => (w.groups.shop ? w.groups.shop.children.filter(c => c.isGroup) : []);

export const BuildingMethods = {
  initMaterials() {
    const T = this.T = {
      corr: TX.corrugation(), corrH: TX.corrugation(true), wA: TX.weathering(3, 0.3), wB: TX.weathering(7, 1.2), wC: TX.weathering(12, 0.05),
      board: TX.weatherboard(), grey: TX.timber(5, '#9a9184', true), brown: TX.timber(6, '#7d6248'), post: TX.timber(8, '#6a5544'), brick: TX.brick(), straw: TX.straw(), strawF: TX.straw(true),
    };
    T.corr.repeat.set(1 / 1.3, 1); T.corrH.repeat.set(1, 1 / 1.3);
    for (const k of ['wA', 'wB', 'wC']) T[k].repeat.set(1 / 7, 1 / 7);
    T.board.repeat.set(1 / 3.2, 1 / 3.2); T.grey.repeat.set(1 / 1.2, 1 / 4.8); T.brown.repeat.set(1 / 1.2, 1 / 4.8); T.post.repeat.set(1, 1 / 3);
    T.brick.repeat.set(1 / 1.2, 1 / 1.2);
    // Corrugated iron. The ridges fade out with distance so they don't shimmer into moiré.
    const iron = (color, w, horiz = false, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, map: w, normalMap: horiz ? T.corrH : T.corr, normalScale: new V2(0.9, 0.9), roughness: 0.58, metalness: 0.3, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.0 - smoothstep(0.03, 0.09, length(fwidth(vNormalMapUv))));')); }; m.customProgramCacheKey = () => 'iron'; return m; };
    this.M = {
      roof: iron('#9da6a4', T.wA), roofRust: iron('#8d4a32', T.wB, false, { metalness: 0.3, roughness: 0.72 }), zinc: iron('#c3c7c3', T.wA), zincOld: iron('#a8a59a', T.wB, false, { metalness: 0.35, roughness: 0.66 }),
      tank: iron('#b9bfbd', T.wA, true, { side: THREE.FrontSide }), silo: iron('#d0d5d4', T.wC, true, { side: THREE.FrontSide, metalness: 0.7, roughness: 0.34 }),
      wall: new THREE.MeshStandardMaterial({ color: '#e2d8c3', map: T.board, roughness: 0.82 }), grey: new THREE.MeshStandardMaterial({ map: T.grey, roughness: 0.95 }),
      timber: new THREE.MeshStandardMaterial({ map: T.brown, roughness: 0.9 }), post: new THREE.MeshStandardMaterial({ map: T.post, roughness: 0.95 }),
      brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }), trim: new THREE.MeshStandardMaterial({ color: '#efeadf', roughness: 0.6 }),
      concrete: new THREE.MeshStandardMaterial({ color: '#b3ab9d', roughness: 0.95, map: T.wC }), glass: new THREE.MeshStandardMaterial({ color: 0x1d2224, emissive: 0xffb15e, emissiveIntensity: 0, roughness: 0.08, metalness: 0.3 }), vglass: new THREE.MeshStandardMaterial({ color: 0x23292c, roughness: 0.06, metalness: 0.5 }),
      steel: new THREE.MeshStandardMaterial({ color: '#8c918f', roughness: 0.45, metalness: 0.75 }), dark: new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.6 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#1e1c1b', roughness: 0.85 }), rust: new THREE.MeshStandardMaterial({ color: '#7a4a2e', map: T.wB, roughness: 0.85, metalness: 0.2 }),
    };
    this.roofMat = this.M.roof; this.wallMat = this.M.wall; this.windowMat = this.M.glass;
  },
  // Add a mesh with a material (or a colour, via the cached plain material).
  part(geo, m, x, y, z, parent, o = {}) {
    const mesh = new THREE.Mesh(geo, typeof m === 'string' ? this.mat(m, o.m || {}) : m);
    mesh.position.set(x, y, z); if (o.ry) mesh.rotation.y = o.ry; if (o.rx) mesh.rotation.x = o.rx; if (o.rz) mesh.rotation.z = o.rz;
    mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; (parent || this.scene).add(mesh); return mesh;
  },
  group(x, z, ry = 0, s = 1, y) { const g = new THREE.Group(); g.position.set(x, y ?? heightAt(x, z), z); g.rotation.y = ry; g.scale.setScalar(s); this.scene.add(g); (this._bake ||= []).push(g); return g; },
  windowAt(parent, x, y, z, ry, w = 1.25, h = 1.6) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    this.part(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.12), this.M.trim, 0, 0, 0, g);
    this.part(new THREE.BoxGeometry(w, h, 0.06), this.M.glass, 0, 0, 0.05, g, { cast: false });
    this.part(new THREE.BoxGeometry(w + 0.1, 0.07, 0.1), this.M.trim, 0, 0, 0.08, g, { cast: false });
    this.part(new THREE.BoxGeometry(0.05, h, 0.09), this.M.trim, 0, 0, 0.08, g, { cast: false });
    this.part(new THREE.BoxGeometry(w + 0.45, 0.1, 0.3), this.M.trim, 0, -h / 2 - 0.14, 0.1, g);
    return g;
  },
  buildYard() {
    this.initMaterials();
    const G = this.groups = this.groups || {}, M = this.M, r = rng(404);
    // ---- Homestead: weatherboard on stumps, hipped iron roof, bullnose verandah on three sides.
    const house = this.house = this.group(-8, 10, 0.12);
    const HW = 7, HD = 5, FL = 0.95, WH = 3.3, VD = 2.9;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) { const x = -HW - VD + i * (2 * HW + 2 * VD) / 8, z = -HD + j * (2 * HD + VD) / 5; this.part(new THREE.BoxGeometry(0.28, FL, 0.28), M.post, x, FL / 2 - 0.05, z, house, { cast: false }); }
    this.part(mBox(2 * HW + 2 * VD, 0.18, 2 * HD + VD), M.timber, 0, FL, VD / 2, house);
    this.part(new THREE.BoxGeometry(2 * HW + 2 * VD - 0.1, FL - 0.15, 0.06), new THREE.MeshStandardMaterial({ color: '#4b3a2e', roughness: 1 }), 0, (FL - 0.15) / 2, HD + VD - 0.1, house, { cast: false });
    this.part(mBox(2 * HW, WH, 2 * HD), M.wall, 0, FL + WH / 2, 0, house);
    this.part(new THREE.BoxGeometry(2 * HW + 0.1, 0.25, 2 * HD + 0.1), M.trim, 0, FL + WH - 0.1, 0, house);
    const roof = this.part(hipRoof(2 * HW, 2 * HD, 3.1, 0.5), M.roof, 0, FL + WH, 0, house);
    this.part(bullnose(wrapPath(HW, HD), VD, FL + WH - 0.15, FL + 2.45), M.roof, 0, 0, 0, house);
    // Gutters and downpipes.
    for (const s of [-1, 1]) { this.part(new THREE.BoxGeometry(2 * HW + 1.1, 0.16, 0.16), M.trim, 0, FL + WH - 0.05, s * (HD + 0.55), house, { cast: false }); this.part(new THREE.CylinderGeometry(0.06, 0.06, WH + FL, 6), M.trim, s * (HW + 0.3), (WH + FL) / 2, -HD - 0.45, house, { cast: false }); }
    // Verandah posts with brackets, a frieze rail and a balustrade.
    const posts = [];
    for (let i = 0; i <= 6; i++) posts.push([-HW - VD + 0.2 + i * (2 * HW + 2 * VD - 0.4) / 6, HD + VD - 0.2]);
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) posts.push([s * (HW + VD - 0.2), -HD + 0.4 + j * (2 * HD) / 3]);
    for (const [x, z] of posts) {
      this.part(new THREE.BoxGeometry(0.16, 2.6, 0.16), M.trim, x, FL + 1.3, z, house);
      for (const a of [-1, 1]) this.part(new THREE.BoxGeometry(0.06, 0.55, 0.06), M.trim, x + a * 0.2, FL + 2.3, z, house, { rz: a * 0.75, cast: false });
    }
    this.part(new THREE.BoxGeometry(2 * HW + 2 * VD - 0.3, 0.22, 0.08), M.trim, 0, FL + 2.45, HD + VD - 0.2, house);
    this.part(new THREE.BoxGeometry(2 * HW + 2 * VD - 0.3, 0.08, 0.08), M.trim, 0, FL + 0.9, HD + VD - 0.2, house, { cast: false });
    for (let i = 0; i < 34; i++) { const x = -HW - VD + 0.4 + i * (2 * HW + 2 * VD - 0.8) / 33; if (Math.abs(x) < 1.2) continue; this.part(new THREE.BoxGeometry(0.05, 0.75, 0.05), M.trim, x, FL + 0.5, HD + VD - 0.2, house, { cast: false }); }
    // Door, fanlight, steps, windows and chimneys.
    this.part(new THREE.BoxGeometry(1.1, 2.2, 0.1), new THREE.MeshStandardMaterial({ color: '#3d5546', roughness: 0.55 }), 0, FL + 1.12, HD + 0.03, house);
    this.part(new THREE.BoxGeometry(1.1, 0.35, 0.08), M.glass, 0, FL + 2.45, HD + 0.03, house, { cast: false });
    for (let i = 0; i < 3; i++) this.part(mBox(2.4, 0.2, 0.42), M.timber, 0, FL - 0.25 - i * 0.28, HD + VD + 0.2 + i * 0.4, house);
    for (const x of [-4.4, -2.2, 2.2, 4.4]) this.windowAt(house, x, FL + 1.75, HD + 0.06, 0);
    for (const s of [-1, 1]) for (const z of [-2.6, 2.4]) this.windowAt(house, s * (HW + 0.06), FL + 1.75, z, s * Math.PI / 2);
    for (const x of [-3, 3]) this.windowAt(house, x, FL + 1.75, -HD - 0.06, Math.PI);
    for (const [x, z] of [[-3.4, -1.6], [3.8, 1.2]]) { this.part(mBox(1.1, 3.4, 0.8), M.brick, x, FL + WH + 1.6, z, house); this.part(new THREE.BoxGeometry(1.25, 0.18, 0.95), M.brick, x, FL + WH + 3.35, z, house); for (const dx of [-0.25, 0.25]) this.part(new THREE.CylinderGeometry(0.12, 0.15, 0.45, 8), '#a35a3a', x + dx, FL + WH + 3.65, z, house); }
    // Rainwater tank on a stand, gas bottles, woodheap.
    const tank = this.group(5.5, -1, 0.12);
    this.part(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 20), M.concrete, 0, 0.15, 0, tank);
    this.part(mCyl(2.2, 2.2, 2.9, 32, true), M.tank, 0, 1.75, 0, tank);
    this.part(new THREE.ConeGeometry(2.28, 0.55, 32), M.steel, 0, 3.47, 0, tank);
    this.part(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), M.trim, -2.0, 4.0, 1.4, tank, { rz: 0.9, cast: false });
    const gas = this.group(-3, 4.1, 0.12); for (let i = 0; i < 2; i++) { this.part(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 12), this.mat('#d9dcd6', { flatShading: false, metalness: 0.3, roughness: 0.4 }), i * 0.5, 0.6, 0, gas); this.part(new THREE.SphereGeometry(0.2, 12, 6, 0, 6.3, 0, 1.6), this.mat('#d9dcd6', { flatShading: false, metalness: 0.3, roughness: 0.4 }), i * 0.5, 1.2, 0, gas); }
    const wood = this.group(-22, -2, 0.4);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row * 2; i++) this.part(new THREE.CylinderGeometry(0.16, 0.18, 1.1, 6), i % 3 ? '#8a6a4e' : '#6e5440', -1.6 + row * 0.35 + i * 0.36 + (r() - 0.5) * 0.06, 0.18 + row * 0.3, 0, wood, { rx: Math.PI / 2 });
    // Rotary clothesline with the washing out.
    const hoist = this.group(-14, -6, 0);
    this.part(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 6), M.steel, 0, 1.2, 0, hoist);
    this.hoist = new THREE.Group(); this.hoist.position.y = 2.3; this.hoist.userData.dynamic = true; hoist.add(this.hoist);
    const lines = [];
    for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2; this.part(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 4), M.steel, Math.cos(ang) * 1.2, 0.15, Math.sin(ang) * 1.2, this.hoist, { rz: Math.cos(ang) * 1.45, rx: -Math.sin(ang) * 1.45, cast: false }); }
    for (const rad of [0.7, 1.4, 2.1]) for (let a = 0; a < 4; a++) { const a0 = a * Math.PI / 2, a1 = a0 + Math.PI / 2; lines.push(Math.cos(a0) * rad, 0.3 - rad * 0.08, Math.sin(a0) * rad, Math.cos(a1) * rad, 0.3 - rad * 0.08, Math.sin(a1) * rad); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); this.hoist.add(new THREE.LineSegments(lg, this.lineMat(0xd8d8d0, 1)));
    const cloth = ['#f2efe6', '#3f5f8a', '#c45a3c', '#e8d08a', '#f2efe6', '#7a9a7c'];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3, rad = [1.4, 2.1, 0.7][i % 3], w = 0.6 + r() * 0.5, h = 0.5 + r() * 0.5; const pl = this.part(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: cloth[i % 6], side: THREE.DoubleSide, roughness: 0.9 }), Math.cos(a) * rad * 0.92, 0.3 - rad * 0.08 - h / 2, Math.sin(a) * rad * 0.92, this.hoist); pl.rotation.y = -a + Math.PI / 2; }
    // Power to the house from the road line.
    const pole = this.group(10, 36, 0); this.part(new THREE.CylinderGeometry(0.16, 0.22, 9, 6), M.post, 0, 4.5, 0, pole); this.part(new THREE.BoxGeometry(1.8, 0.14, 0.14), M.post, 0, 8.6, 0, pole);

    // ---- Machinery shed: steel portal frame, zincalume walls, open to the south, the farm's name on the fascia.
    const sx = 18, sz = -12, sy = heightAt(sx, sz);
    const shed = this.group(sx, sz, -0.08, 1, sy);
    const SW = 27, SD = 13, SH = 6.6;
    this.part(mBox(SW + 1, 0.25, SD + 2), M.concrete, 0, 0.12, 1, shed);
    this.part(mBox(SW, SH, 0.12), M.zinc, 0, SH / 2, -SD / 2, shed);
    for (const s of [-1, 1]) { this.part(mBox(0.12, SH, SD), M.zinc, s * SW / 2, SH / 2, 0, shed); this.part(gableEnds(0.01, SD, 2.2), M.zinc, s * SW / 2, SH, 0, shed, { ry: 0 }); }
    for (let i = 0; i <= 4; i++) this.part(new THREE.BoxGeometry(0.32, SH, 0.32), M.steel, -SW / 2 + i * SW / 4, SH / 2, SD / 2, shed);
    this.part(new THREE.BoxGeometry(SW + 0.4, 1.3, 0.2), M.zinc, 0, SH - 0.5, SD / 2 + 0.05, shed);
    const sr = this.part(gableRoof(SW, SD, 2.2, 0.6), M.roof, 0, SH, 0, shed);
    this.signCanvas = document.createElement('canvas'); this.signCanvas.width = 1024; this.signCanvas.height = 160;
    this.signTex = new THREE.CanvasTexture(this.signCanvas); this.signTex.colorSpace = THREE.SRGBColorSpace; this.signTex.anisotropy = 8;
    this.part(new THREE.PlaneGeometry(15, 1.1), new THREE.MeshStandardMaterial({ map: this.signTex, roughness: 0.75 }), 0, SH - 0.5, SD / 2 + 0.17, shed, { cast: false });
    // Inside: workbench, drums, a stack of fence posts.
    this.part(mBox(5, 0.12, 1.2), M.timber, 8, 1.0, -5.6, shed); for (const x of [6, 10]) this.part(new THREE.BoxGeometry(0.1, 1, 1.1), M.steel, x, 0.5, -5.6, shed);
    this.drums(shed, [[11.5, -4.2], [12.3, -3.4], [11.2, -2.6], [12.4, -1.8]]);
    for (let i = 0; i < 12; i++) this.part(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 5), M.post, -11.5 + (i % 4) * 0.22, 0.2 + Math.floor(i / 4) * 0.2, -4.5, shed, { rx: Math.PI / 2 });
    this.tractor = this.makeTractor(); this.tractor.position.set(sx - 4, sy + 0.25, sz + 1); this.scene.add(this.tractor);
    this.ute = this.makeUte(); this.ute.position.set(4, heightAt(4, 30) + 0.05, 30); this.ute.rotation.y = 0.6; this.scene.add(this.ute);
    // Fuel tank on a stand and the dog's kennel.
    const fuel = this.group(-2, -17, 0.3);
    for (const [x, z] of [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]]) this.part(new THREE.BoxGeometry(0.18, 2.6, 0.18), M.post, x, 1.3, z, fuel);
    this.part(mCyl(0.85, 0.85, 3.4, 16), new THREE.MeshStandardMaterial({ color: '#b84c2e', map: this.T.wB, roughness: 0.6, metalness: 0.35 }), 0, 3.3, 0, fuel, { rz: Math.PI / 2 });
    this.part(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), M.dark, 1.2, 1.6, 0.8, fuel, { cast: false });
    const ken = this.group(12, 1, -0.5);
    this.part(mBox(1.2, 0.9, 1.5), M.timber, 0, 0.45, 0, ken); this.part(gableRoof(1.2, 1.5, 0.5, 0.12), M.roofRust, 0, 0.9, 0, ken, { ry: Math.PI / 2 });
    this.part(new THREE.BoxGeometry(0.5, 0.55, 0.02), M.dark, 0, 0.32, 0.76, ken, { cast: false });
    // Small silos, ladder and aeration fans.
    this.smallSilos = [];
    for (let i = 0; i < 3; i++) {
      const x = 34 + i * 5.6, z = 6, y = heightAt(x, z), g = this.group(x, z, 0, 1, y);
      this.part(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 20), M.concrete, 0, 0.2, 0, g);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; this.part(new THREE.BoxGeometry(0.18, 1.8, 0.18), M.steel, Math.cos(a) * 1.9, 1.2, Math.sin(a) * 1.9, g); }
      this.part(new THREE.ConeGeometry(2.1, 1.3, 24, 1, true), M.silo, 0, 2.0, 0, g, { rx: Math.PI });
      const sb = this.part(mCyl(2.1, 2.1, 7.4, 28, true), M.silo, 0, 6.35, 0, g); sb.userData.dynamic = true; this.smallSilos.push(sb);
      this.part(new THREE.ConeGeometry(2.18, 1.7, 28, 1, true), M.silo, 0, 10.9, 0, g);
      this.part(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), M.steel, 0, 11.9, 0, g);
      for (const s of [-1, 1]) this.part(new THREE.BoxGeometry(0.06, 10, 0.06), M.steel, s * 0.25, 6, 2.2, g, { cast: false });
      for (let k = 0; k < 24; k++) this.part(new THREE.BoxGeometry(0.5, 0.04, 0.04), M.steel, 0, 1.4 + k * 0.4, 2.2, g, { cast: false });
    }
    // ---- Woolshed on stumps: grey weathered boards under a rusted roof, with timber sheep yards and a loading ramp.
    const ws = this.group(-30, -34, 0.35, 1.2);
    for (let i = 0; i < 6; i++) for (const s of [-1, 0, 1]) this.part(new THREE.BoxGeometry(0.3, 1.4, 0.3), M.post, -8.5 + i * 3.4, 0.7, s * 3.4, ws, { cast: false });
    this.part(mBox(18, 0.2, 7.6), M.timber, 0, 1.45, 0, ws);
    this.part(mBox(18, 3.4, 7.6), M.grey, 0, 3.2, 0, ws);
    for (const s of [-1, 1]) this.part(gableEnds(0.01, 7.6, 2.2), M.grey, s * 9, 4.9, 0, ws);
    this.part(gableRoof(18, 7.6, 2.2, 0.6), M.roofRust, 0, 4.9, 0, ws);
    this.part(mBox(6, 2.6, 4), M.grey, 4, 2.75, 5.8, ws); this.part(gableRoof(6, 4, 0.01, 0.4), M.roofRust, 4, 4.1, 5.8, ws, { rx: 0.12 });
    for (const x of [-6, -1.5, 3]) this.part(new THREE.BoxGeometry(1.2, 0.9, 0.08), M.dark, x, 3.6, 3.83, ws, { cast: false });
    this.part(new THREE.BoxGeometry(2.2, 2.4, 0.08), M.dark, -9.05, 2.7, 0, ws, { ry: Math.PI / 2, cast: false });
    const ramp = this.part(mBox(1.8, 0.15, 5), M.timber, -11.6, 0.8, 0, ws, { ry: Math.PI / 2 }); ramp.rotation.z = 0.32;
    const rails = (x0, z0, x1, z1, n, y = [0.45, 0.85, 1.25]) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n; this.part(new THREE.BoxGeometry(0.18, 1.6, 0.18), M.post, x0 + (x1 - x0) * t, 0.8, z0 + (z1 - z0) * t, ws); } for (const h of y) this.part(mBox(L, 0.16, 0.06), M.grey, (x0 + x1) / 2, h, (z0 + z1) / 2, ws, { ry: -a, cast: false }); };
    rails(-9, -6.5, 9, -6.5, 6); rails(-9, -11.5, 9, -11.5, 6); rails(-9, -6.5, -9, -11.5, 2); rails(9, -6.5, 9, -11.5, 2); rails(0, -6.5, 0, -11.5, 2); rails(-4.5, -6.5, -4.5, -11.5, 2);
    // ---- Windmill over a bore, with a tank and trough.
    const mx = 2, mz = -46, my = heightAt(mx, mz);
    const wm = this.group(mx, mz, 0.3, 1.3, my);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [a, b] of legs) { const leg = this.part(new THREE.CylinderGeometry(0.06, 0.09, 12.4, 5), M.steel, a * 0.95, 6.1, b * 0.95, wm); leg.rotation.set(-b * 0.131, 0, a * 0.131); }
    const hwAt = y => 0.95 - (y - 6.1) * 0.131;
    for (let i = 0; i < 5; i++) { const y = 0.6 + i * 2.5, hw = hwAt(y); for (const s of [-1, 1]) { this.part(new THREE.BoxGeometry(hw * 2, 0.05, 0.05), M.steel, 0, y, s * hw, wm, { cast: false }); this.part(new THREE.BoxGeometry(0.05, 0.05, hw * 2), M.steel, s * hw, y, 0, wm, { cast: false }); }
      if (i < 4) { const y2 = y + 2.5, hw2 = hwAt(y2), mid = (hw + hw2) / 2, L = Math.hypot(2 * mid, 2.5), ang = Math.atan2(2.5, 2 * mid); for (const s of [-1, 1]) { this.part(new THREE.BoxGeometry(L, 0.04, 0.04), M.steel, 0, y + 1.25, s * mid, wm, { rz: s * ang, cast: false }); this.part(new THREE.BoxGeometry(0.04, 0.04, L), M.steel, s * mid, y + 1.25, 0, wm, { rx: -s * ang, cast: false }); } } }
    this.part(new THREE.BoxGeometry(1.1, 0.2, 1.1), M.timber, 0, 11.6, 0, wm);
    this.fan = new THREE.Group(); this.fan.position.set(0, 12.6, 0.85); this.fan.userData.dynamic = true; wm.add(this.fan);
    this.part(new THREE.TorusGeometry(2.25, 0.04, 4, 40), M.steel, 0, 0, 0, this.fan, { cast: false }); this.part(new THREE.TorusGeometry(1.2, 0.035, 4, 32), M.steel, 0, 0, 0, this.fan, { cast: false });
    const bladeG = new THREE.BoxGeometry(0.5, 1.6, 0.03); bladeG.translate(0, 1.55, 0);
    const bladeM = new THREE.MeshStandardMaterial({ color: '#c5c9c4', roughness: 0.38, metalness: 0.7, map: this.T.wA, side: THREE.DoubleSide });
    for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(bladeG, bladeM); b.rotation.order = 'ZYX'; b.rotation.z = i / 18 * Math.PI * 2; b.rotation.y = 0.45; b.castShadow = true; this.fan.add(b); }
    this.part(new THREE.CylinderGeometry(0.18, 0.18, 0.6, 8), M.steel, 0, 0, 0, this.fan, { rx: Math.PI / 2 });
    this.part(new THREE.BoxGeometry(0.12, 0.12, 3.4), M.steel, 0, 12.6, -1.4, wm);
    this.part(new THREE.BoxGeometry(0.04, 1.6, 2.4), new THREE.MeshStandardMaterial({ color: '#a8432f', roughness: 0.6, map: this.T.wA }), 0, 12.7, -3.2, wm);
    const tk = this.group(mx + 7, mz + 3, 0);
    this.part(new THREE.CylinderGeometry(3.4, 3.4, 0.3, 24), M.concrete, 0, 0.15, 0, tk);
    this.part(mCyl(3.2, 3.2, 2.2, 36, true), M.tank, 0, 1.4, 0, tk);
    const tw = new THREE.Mesh(new THREE.CircleGeometry(3.1, 28), this.waterMatRound); tw.rotation.x = -Math.PI / 2; tw.position.y = 2.2; tk.add(tw);
    const tr = this.group(mx - 6, mz + 2, 0.2);
    this.part(mBox(6.5, 0.7, 1.2), M.concrete, 0, 0.35, 0, tr);
    const trw = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 0.85), this.waterMatRound); trw.rotation.x = -Math.PI / 2; trw.position.y = 0.66; tr.add(trw);
    this.part(new THREE.CylinderGeometry(0.06, 0.06, 7, 5), M.dark, 3.5, 0.1, 1, tr, { rz: Math.PI / 2, cast: false });
    // ---- An old paddock-basher car, rusting in the grass by the woolshed.
    const car = this.group(-46, -24, 1.9);
    this.part(new THREE.BoxGeometry(1.9, 0.75, 4.6), M.rust, 0, 0.55, 0, car);
    const cab = this.part(new THREE.BoxGeometry(1.75, 0.6, 2.1), M.rust, 0, 1.2, -0.3, car); cab.scale.set(1, 1, 1);
    this.part(new THREE.BoxGeometry(1.6, 0.48, 1.9), M.dark, 0, 1.22, -0.3, car, { cast: false });
    this.part(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 10), M.rubber, 1, 0.3, 1.5, car, { rz: Math.PI / 2 });
    this.drums(this.group(28, -2, 0.2), [[0, 0], [0.75, 0.2], [0.3, 0.8]]);
    // ---- Grain storage complex, solar array, farm shop, header: hidden until bought.
    G.silos = new THREE.Group(); this.scene.add(G.silos);
    for (let i = 0; i < 4; i++) {
      const x = 32 + i * 7.6, z = 22, y = heightAt(x, z);
      this.part(new THREE.CylinderGeometry(3.4, 3.4, 0.6, 24), M.concrete, x, y + 0.3, z, G.silos);
      this.part(mCyl(3.1, 3.1, 12.5, 36, true), M.silo, x, y + 6.8, z, G.silos);
      this.part(new THREE.ConeGeometry(3.18, 2.4, 36, 1, true), M.silo, x, y + 14.25, z, G.silos);
      this.part(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 10), M.steel, x, y + 15.6, z, G.silos);
    }
    const ay = heightAt(43, 22);
    this.part(new THREE.BoxGeometry(33, 0.5, 0.6), M.steel, 43.4, ay + 16.4, 22, G.silos);
    this.part(new THREE.BoxGeometry(0.9, 18, 0.9), M.steel, 21, ay + 9, 22, G.silos);
    this.part(new THREE.BoxGeometry(14, 0.4, 0.4), M.steel, 28, ay + 16.4, 22, G.silos, { rz: 0.05 });
    G.solar = new THREE.Group(); this.scene.add(G.solar);
    const pm = new THREE.MeshStandardMaterial({ color: 0x1b2a40, roughness: 0.12, metalness: 0.7 }), frame = new THREE.MeshStandardMaterial({ color: '#c8ccc9', roughness: 0.4, metalness: 0.6 });
    for (let rI = 0; rI < 4; rI++) for (let c = 0; c < 6; c++) { const x = -60 + c * 4.2, z = 38 + rI * 5; this.part(new THREE.BoxGeometry(3.9, 0.14, 2.7), frame, x, heightAt(x, z) + 1.4, z, G.solar, { rx: -0.5 }); this.part(new THREE.BoxGeometry(3.7, 0.16, 2.5), pm, x, heightAt(x, z) + 1.42, z + 0.01, G.solar, { rx: -0.5, cast: false }); this.part(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 5), M.steel, x, heightAt(x, z) + 0.7, z, G.solar); }
    G.shop = new THREE.Group(); this.scene.add(G.shop);
    const shx = -20, shz = 60, shop = new THREE.Group(); shop.position.set(shx, heightAt(shx, shz), shz); shop.rotation.y = 0.3; G.shop.add(shop);
    this.part(mBox(10, 3.6, 7), M.wall, 0, 1.8, 0, shop); this.part(hipRoof(10, 7, 2.2, 0.5), M.roofRust, 0, 3.6, 0, shop);
    this.part(gableRoof(10.4, 3, 0.01, 0.2), new THREE.MeshStandardMaterial({ color: '#2f4a3c', side: THREE.DoubleSide, roughness: 0.6 }), 0, 3, 4.8, shop, { rx: 0.18 });
    for (const x of [-4.8, 0, 4.8]) this.part(new THREE.BoxGeometry(0.14, 3, 0.14), M.trim, x, 1.5, 6.2, shop);
    for (const x of [-3, 3]) this.windowAt(shop, x, 1.7, 3.55, 0, 2, 1.4);
    this.part(new THREE.BoxGeometry(5, 1.2, 0.2), '#2e3b34', 6, 1.3, 9, shop, { ry: -0.5 });
    for (let i = 0; i < 3; i++) { const cr = this.makeUte(['#7b8a91', '#a93c2e', '#e3e0d6'][i]); cr.scale.setScalar(0.92); const x = shx + 8 + i * 4.5, z = shz + 9; cr.position.set(x, heightAt(x, z) + 0.05, z); cr.rotation.y = 1.5; G.shop.add(cr); }
    G.header = new THREE.Group(); this.scene.add(G.header);
    this.parkedHeader = this.makeHeader(); this.parkedHeader.position.set(sx + 5, sy + 0.25, sz + 1); this.parkedHeader.rotation.y = Math.PI; G.header.add(this.parkedHeader);
    // A for-sale sign on Kelly's Block.
    this.kellySign = this.group(50, 88, 0.2);
    for (const x of [-1.4, 1.4]) this.part(new THREE.BoxGeometry(0.16, 3, 0.16), M.post, x, 1.5, 0, this.kellySign);
    const ks = document.createElement('canvas'); ks.width = 256; ks.height = 140; const kx = ks.getContext('2d'); kx.fillStyle = '#b33d2a'; kx.fillRect(0, 0, 256, 140); kx.fillStyle = '#f3ead8'; kx.font = '800 54px "Big Shoulders Stencil Display", "Big Shoulders Stencil", Impact, sans-serif'; kx.textAlign = 'center'; kx.fillText('FOR SALE', 128, 66); kx.font = '600 22px "Archivo", sans-serif'; kx.fillText('280 ha · Kelly', 128, 108);
    const kt = new THREE.CanvasTexture(ks); kt.colorSpace = THREE.SRGBColorSpace;
    this.part(new THREE.BoxGeometry(3.4, 1.8, 0.08), new THREE.MeshStandardMaterial({ map: kt, roughness: 0.7 }), 0, 2.5, 0, this.kellySign);
    // ---- Boundary fence, cattle grid and drum letterbox at the road.
    const bz = 206, bpts = [];
    for (let x = -220; x <= 220; x += 6) { if (Math.abs(x - 2) < 6) continue; bpts.push([x, bz + Math.sin(x * 0.05) * 0.8]); }
    this.boundary = bpts;
    const grid = this.group(2, bz, 0);
    for (let i = 0; i < 12; i++) this.part(new THREE.CylinderGeometry(0.07, 0.07, 7.2, 5), M.steel, 0, 0.12, -0.9 + i * 0.16, grid, { rz: Math.PI / 2, cast: false });
    for (const x of [-3.9, 3.9]) this.part(mBox(0.6, 0.9, 2.2), M.concrete, x, 0.45, 0, grid);
    const mb = this.group(-6, 214, 0.2);
    this.part(new THREE.BoxGeometry(0.14, 1.2, 0.14), M.post, 0, 0.6, 0, mb);
    this.part(mCyl(0.42, 0.42, 1.3, 14), new THREE.MeshStandardMaterial({ color: '#3f5a50', map: this.T.wB, roughness: 0.6, metalness: 0.3 }), 0, 1.6, 0, mb, { rz: Math.PI / 2 });
  },
  drums(parent, spots) {
    const cols = ['#7a2f24', '#2f4f78', '#b08a2a', '#3c5a3a'], r = rng(spots.length * 7);
    for (const [x, z] of spots) {
      const m = new THREE.MeshStandardMaterial({ color: cols[Math.floor(r() * 4)], map: this.T.wB, roughness: 0.6, metalness: 0.4 });
      this.part(mCyl(0.3, 0.3, 0.88, 14), m, x, 0.44, z, parent);
      for (const y of [0.3, 0.6]) this.part(new THREE.TorusGeometry(0.305, 0.02, 4, 16), m, x, y, z, parent, { rx: Math.PI / 2, cast: false });
    }
  },
  setSign(name, style = this._style || ['#2f3a33', '#e8d6a0']) {
    if (this._sign === name && this._style === style || !this.signCanvas) return; this._sign = name; this._style = style;
    const x = this.signCanvas.getContext('2d'), W = 1024, H = 160;
    x.fillStyle = style[0]; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) x.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 30, 1);
    x.strokeStyle = style[1]; x.lineWidth = 5; x.strokeRect(12, 12, W - 24, H - 24);
    x.fillStyle = style[1]; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = 104; const f = s => `800 ${s}px "Big Shoulders Stencil Display", "Big Shoulders Stencil", Impact, sans-serif`; x.font = f(size);
    while (x.measureText(name.toUpperCase()).width > W - 90 && size > 40) { size -= 4; x.font = f(size); }
    x.fillText(name.toUpperCase(), W / 2, H / 2 + 5);
    this.signTex.needsUpdate = true;
  },

  // ---------- Vehicles ----------
  wheel(r, w, parent, x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, r * 0.26, 8, 18), this.M.rubber); tyre.rotation.y = Math.PI / 2; tyre.scale.z = w / (r * 0.5); tyre.castShadow = true; g.add(tyre);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 0.8, 12), this.mat('#b8b0a0', { metalness: 0.4, roughness: 0.5 })); hub.rotation.z = Math.PI / 2; g.add(hub);
    return g;
  },
  makeTractor() {
    const g = new THREE.Group(), body = this.mat('#3a6b45', { roughness: 0.42, metalness: 0.25, flatShading: false }), yel = this.mat('#d6b23a', { roughness: 0.5 });
    const hood = new THREE.BoxGeometry(1.5, 1.3, 3.2); this.part(hood, body, 0, 1.95, 1.1, g);
    this.part(new THREE.BoxGeometry(1.52, 0.9, 0.12), this.M.dark, 0, 1.95, 2.72, g, { cast: false });
    this.part(new THREE.BoxGeometry(2.3, 0.35, 2.4), body, 0, 1.5, -1.2, g);
    this.part(new THREE.BoxGeometry(2.1, 2.1, 2.1), this.M.vglass, 0, 2.95, -1.2, g);
    this.part(new THREE.BoxGeometry(2.3, 0.16, 2.3), body, 0, 4.05, -1.2, g);
    for (const [x, z] of [[1, -0.18], [-1, -0.18], [1, -2.2], [-1, -2.2]]) this.part(new THREE.BoxGeometry(0.1, 2.1, 0.1), this.M.dark, x, 2.95, z, g, { cast: false });
    this.part(new THREE.CylinderGeometry(0.08, 0.1, 1.5, 6), this.M.dark, 0.55, 3.2, 1.6, g);
    for (const s of [-1, 1]) { this.wheel(1.35, 0.85, g, s * 1.45, 1.35, -1.3); this.wheel(0.8, 0.5, g, s * 1.05, 0.8, 1.9); this.part(new THREE.BoxGeometry(0.9, 0.08, 1.6), body, s * 1.45, 2.75, -1.3, g); }
    this.part(new THREE.BoxGeometry(1.2, 0.5, 0.4), yel, 0, 1.25, 2.95, g);
    return g;
  },
  makeSeeder() {
    const g = new THREE.Group(), red = this.mat('#a8432f', { roughness: 0.5, metalness: 0.2 });
    this.part(new THREE.BoxGeometry(10, 0.25, 0.25), this.M.steel, 0, 0.9, 0.6, g); this.part(new THREE.BoxGeometry(10, 0.25, 0.25), this.M.steel, 0, 0.9, -0.6, g);
    for (let i = 0; i < 16; i++) this.part(new THREE.BoxGeometry(0.06, 0.9, 0.06), this.M.steel, -4.7 + i * 0.63, 0.45, 0.2, g, { rx: 0.3, cast: false });
    this.part(new THREE.BoxGeometry(2.6, 1.6, 2.2), red, 0, 2.3, -2.6, g); this.part(new THREE.ConeGeometry(1.6, 1, 4), red, 0, 1.2, -2.6, g, { rx: Math.PI, ry: Math.PI / 4 });
    for (const s of [-1, 1]) this.wheel(0.55, 0.35, g, s * 1.4, 0.55, -2.6);
    for (let i = 0; i < 4; i++) this.wheel(0.4, 0.25, g, -4.5 + i * 3, 0.4, 1.1);
    return g;
  },
  makeHeader() {
    const g = new THREE.Group(), yel = this.mat('#c9a23a', { roughness: 0.45, metalness: 0.2, flatShading: false });
    this.part(new THREE.BoxGeometry(3.2, 3, 6.4), yel, 0, 2.7, -0.4, g);
    this.part(new THREE.BoxGeometry(2.6, 1.0, 3.4), yel, 0, 4.7, -1.2, g);
    this.part(new THREE.BoxGeometry(2.2, 1.6, 2), this.M.vglass, 0, 4.7, 1.9, g);
    this.part(new THREE.BoxGeometry(2.4, 0.15, 2.2), yel, 0, 5.55, 1.9, g);
    this.part(new THREE.BoxGeometry(10, 0.9, 1.6), this.M.steel, 0, 1.0, 4.1, g);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 9.6, 8, 1, true), this.mat('#b33d2a', { side: THREE.DoubleSide, wireframe: false })); reel.rotation.z = Math.PI / 2; reel.position.set(0, 1.8, 4.6); reel.userData.dynamic = true; g.add(reel); this.reel = reel;
    this.part(new THREE.CylinderGeometry(0.3, 0.3, 5.5, 8), yel, -2.8, 4.6, -0.8, g, { rz: 1.2 });
    for (const s of [-1, 1]) { this.wheel(1.35, 0.9, g, s * 1.8, 1.35, 1.6); this.wheel(0.8, 0.6, g, s * 1.5, 0.8, -2.6); }
    return g;
  },
  makeUte(color = '#e6e2d8') {
    const g = new THREE.Group(), paint = color === '#e6e2d8' ? (this.uteMat ||= new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.25 })) : new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.25 });
    this.part(new THREE.BoxGeometry(1.95, 0.75, 5.2), paint, 0, 0.95, 0, g);
    this.part(new THREE.BoxGeometry(1.9, 0.35, 1.5), paint, 0, 1.45, -1.85, g, { rx: 0.08 });
    this.part(new THREE.BoxGeometry(1.88, 0.85, 1.7), paint, 0, 1.75, -0.5, g);
    this.part(new THREE.BoxGeometry(1.9, 0.6, 1.5), this.M.vglass, 0, 1.85, -0.5, g, { cast: false });
    this.part(new THREE.BoxGeometry(2.05, 0.12, 2.4), this.M.steel, 0, 1.38, 1.4, g);
    this.part(new THREE.BoxGeometry(2.05, 0.7, 0.08), this.M.steel, 0, 1.75, 0.25, g, { cast: false });
    this.part(new THREE.BoxGeometry(2.1, 0.55, 0.15), this.M.dark, 0, 0.9, -2.65, g);
    for (const a of [-1.7, 1.6]) for (const s of [-1, 1]) this.wheel(0.42, 0.32, g, s * 0.95, 0.42, a);
    return g;
  },
  buildVehicles() {
    this.seeder = this.makeSeeder(); this.seeder.visible = false; this.scene.add(this.seeder);
    this.workTractor = this.makeTractor(); this.workTractor.visible = false; this.scene.add(this.workTractor);
    this.workHeader = this.makeHeader(); this.workHeader.visible = false; this.scene.add(this.workHeader);
    const dp = new Float32Array(300 * 3), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dc = document.createElement('canvas'); dc.width = dc.height = 64; const x = dc.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xcdb48a, size: 7, map: new THREE.CanvasTexture(dc), transparent: true, opacity: 0.5, depthWrite: false })); this.dust.visible = false; this.dust.frustumCulled = false; this.scene.add(this.dust);
    this.dustP = Array.from({ length: 300 }, () => ({ x: 0, y: -99, z: 0, vy: 0, life: 0 }));
  },

  // ---------- Cosmetic upgrades ----------
  buildCosmetics() {
    const C = this.cosG = {}, g = k => { const gr = new THREE.Group(); gr.visible = false; this.scene.add(gr); C[k] = gr; return gr; }, Y = (x, z) => heightAt(x, z), M = this.M;
    // Garden: lawn, clipped hedges, roses and a gravel path.
    const gd = g('garden');
    // The lawn: mown couch with worn patches, feathering out into the yard.
    const lawnMat = patch(new THREE.MeshStandardMaterial({ color: '#6f9444', roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), {
      key: 'lawn', vHead: 'varying vec3 vWP; varying vec2 vLuv;', vEnd: 'vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vLuv = uv;', fHead: 'varying vec3 vWP; varying vec2 vLuv; uniform float uCloud, uTime;',
      fColor: 'vec2 P = vWP.xz; float n = fbm(P * 0.15), f = vnoise(P * 2.5); diffuseColor.rgb *= 0.78 + 0.35 * n + 0.12 * (f - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.55, 0.36), smoothstep(0.62, 0.8, n) * 0.5); float e = length(vLuv - 0.5) * 2.0 + (n - 0.5) * 0.35; diffuseColor.a = 1.0 - smoothstep(0.78, 0.98, e);' });
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(19, 48), lawnMat); lawn.rotation.x = -Math.PI / 2; lawn.scale.set(1.15, 0.85, 1); lawn.position.set(-8, Y(-8, 12) + 0.22, 12); lawn.receiveShadow = true; gd.add(lawn);
    this.T.hedge = TX.hedge(); this.T.hedge.repeat.set(0.5, 0.5);
    const hedge = new THREE.MeshStandardMaterial({ map: this.T.hedge, roughness: 0.95 });
    for (const [x0, x1] of [[-26, -12], [-4, 10]]) { const len = x1 - x0; const h = this.part(mBoxSeg(len, 1.1, 1.3), hedge, (x0 + x1) / 2, Y((x0 + x1) / 2, 27) + 0.55, 27, gd); const p = h.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 3.1 + p.getZ(i)) * 0.08); h.geometry.computeVertexNormals(); for (let i = 0; i < 6; i++) this.part(new THREE.IcosahedronGeometry(0.45, 1), ['#c2475e', '#e8a0b2', '#f1e6dc'][i % 3], x0 + 1 + i * len / 6, Y(x0, 25.5) + 0.8, 25.7, gd, { m: { flatShading: false } }); }
    this.part(mBox(2.6, 0.1, 9), new THREE.MeshStandardMaterial({ color: '#c2ad88', roughness: 1 }), -8, Y(-8, 22) + 0.28, 22, gd, { cast: false });
    // Jacaranda in flower, with fallen blossom.
    const jc = g('jacaranda'), jg = gumGeometry(77, 'box');
    const jw = this.part(jg.wood, this.treeMat.wood, -28, Y(-28, 24) - 0.2, 24, jc); jw.scale.setScalar(0.95);
    const jl = new THREE.Mesh(jg.leaves, this.jacarandaMat); jl.customDepthMaterial = this.treeMat.depth; jl.castShadow = true; jl.position.copy(jw.position); jl.scale.copy(jw.scale); jc.add(jl);
    const petals = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: TX.petals(), alphaTest: 0.3, polygonOffset: true, polygonOffsetFactor: -3, roughness: 1 })); petals.rotation.x = -Math.PI / 2; petals.position.set(-28, Y(-28, 24) + 0.25, 24); petals.receiveShadow = true; jc.add(petals);
    // Kelpie riding on the ute tray.
    const kp = g('kelpie'); this.ute.add(kp); kp.position.set(0, 1.45, 1.5); kp.userData.dynamic = true;
    const red = this.mat('#8b4a2b', { flatShading: false }), tan = this.mat('#c58a55', { flatShading: false });
    const kb = new THREE.SphereGeometry(0.32, 10, 8); kb.scale(0.85, 0.85, 1.8); this.part(kb, red, 0, 0.62, 0, kp);
    const kh = new THREE.SphereGeometry(0.22, 10, 8); this.part(kh, red, 0, 0.98, 0.62, kp);
    const sn = new THREE.ConeGeometry(0.12, 0.32, 8); sn.rotateX(Math.PI / 2); this.part(sn, tan, 0, 0.92, 0.9, kp);
    for (const sx of [-0.11, 0.11]) this.part(new THREE.ConeGeometry(0.07, 0.24, 5), red, sx, 1.22, 0.56, kp);
    for (const [lx, lz] of [[-0.14, 0.38], [0.14, 0.38], [-0.14, -0.38], [0.14, -0.38]]) this.part(new THREE.CylinderGeometry(0.05, 0.045, 0.45, 5), tan, lx, 0.22, lz, kp);
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.74, -0.55); this.tail.userData.dynamic = true; kp.add(this.tail);
    this.part(new THREE.CylinderGeometry(0.03, 0.07, 0.55, 5), red, 0, 0.2, -0.12, this.tail, { rx: -0.9 });
    // Chooks and their house.
    const ch = g('chooks'), cx = -32, cz = 4;
    const coop = new THREE.Group(); coop.position.set(cx, Y(cx, cz), cz); ch.add(coop);
    for (const [x, z] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) this.part(new THREE.BoxGeometry(0.12, 0.6, 0.12), M.post, x, 0.3, z, coop);
    this.part(mBox(3.2, 1.6, 2.4), M.grey, 0, 1.4, 0, coop); this.part(gableRoof(3.2, 2.4, 0.9, 0.25), M.roofRust, 0, 2.2, 0, coop);
    const ramp = this.part(mBox(0.5, 0.06, 1.4), M.timber, 0.6, 0.35, 1.7, coop); ramp.rotation.x = 0.5;
    this.hens = [];
    for (let i = 0; i < 7; i++) { const h = new THREE.Group(); h.userData.dynamic = true; const hx = cx + 3 + (i % 3) * 1.5, hz = cz - 1.5 + Math.floor(i / 3) * 1.9; h.position.set(hx, Y(hx, hz), hz); h.rotation.y = i * 1.3; const col = i % 3 === 2 ? '#2b2a2a' : i % 2 ? '#efe9dd' : '#9a5a2e'; const bd = new THREE.SphereGeometry(0.3, 8, 6); bd.scale(0.9, 0.9, 1.25); this.part(bd, this.mat(col, { flatShading: false }), 0, 0.42, 0, h); this.part(new THREE.SphereGeometry(0.15, 8, 6), this.mat(col, { flatShading: false }), 0, 0.72, 0.24, h); this.part(new THREE.BoxGeometry(0.05, 0.12, 0.16), '#c0392b', 0, 0.88, 0.24, h); this.part(new THREE.ConeGeometry(0.05, 0.12, 4), '#e0a030', 0, 0.71, 0.4, h, { rx: Math.PI / 2 }); this.part(new THREE.BoxGeometry(0.05, 0.3, 0.25), this.mat(col), 0, 0.62, -0.32, h, { rx: -0.5 }); ch.add(h); this.hens.push(h); }
    // Festoon lights along the verandah.
    const lt = g('lights'); lt.userData.dynamic = true; this.house.add(lt);
    this.bulbMat = new THREE.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffb45c', emissiveIntensity: 0.3 });
    const wire = [];
    for (let i = 0; i <= 26; i++) { const u = i / 26, x = -9.6 + u * 19.2, y = 3.3 - Math.sin(u * Math.PI * 4) ** 2 * 0.3; const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), this.bulbMat); b.position.set(x, y - 0.1, 8.0); lt.add(b); wire.push(new THREE.Vector3(x, y, 8.0)); }
    lt.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: 0x222222 })));
    // Round bales, stacked.
    const bl = g('bales'), bm = [new THREE.MeshStandardMaterial({ map: this.T.straw, roughness: 1 }), new THREE.MeshStandardMaterial({ map: this.T.strawF, roughness: 1 }), new THREE.MeshStandardMaterial({ map: this.T.strawF, roughness: 1 })];
    const baleG = new THREE.CylinderGeometry(1.2, 1.2, 1.6, 20, 1);
    const bale = (x, y, z) => { const m = new THREE.Mesh(baleG, bm); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; bl.add(m); };
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) bale(35 + i * 2.5 + row * 1.25, Y(35, -20) + 1.2 + row * 2.05, -20);
    for (let i = 0; i < 3; i++) bale(36 + i * 2.6, Y(36, -24) + 1.2, -24);
    // Rope swing from a river red gum by the dam.
    const sw = g('swing'), sg = gumGeometry(31, 'redgum');
    const swW = this.part(sg.wood, this.treeMat.wood, -44, Y(-44, -8) - 0.3, -8, sw); swW.scale.setScalar(1.05);
    const swL = new THREE.Mesh(sg.leaves, this.treeMat.leaves); swL.customDepthMaterial = this.treeMat.depth; swL.castShadow = true; swL.receiveShadow = true; swL.position.copy(swW.position); swL.scale.copy(swW.scale); sw.add(swL);
    this.swing = new THREE.Group(); this.swing.position.set(-40, Y(-40, -5) + 7.2, -5); this.swing.userData.dynamic = true; sw.add(this.swing);
    this.part(new THREE.CylinderGeometry(0.04, 0.04, 5.6, 4), '#8a7a5c', 0, -2.8, 0, this.swing);
    this.part(new THREE.TorusGeometry(0.62, 0.2, 8, 16), this.M.rubber, 0, -5.8, 0, this.swing, { ry: 0.3 });
    // Vegie patch: raised beds.
    const vg = g('vegies');
    for (let i = 0; i < 3; i++) { const z = -6 + i * 2.6, x = -14; this.part(mBox(5, 0.55, 1.6), M.timber, x, Y(x, z) + 0.28, z, vg); this.part(new THREE.BoxGeometry(4.8, 0.05, 1.4), '#4a3424', x, Y(x, z) + 0.56, z, vg, { cast: false }); for (let j = 0; j < 7; j++) this.part(new THREE.IcosahedronGeometry(0.3, 1), ['#5d8a3a', '#7aa34a', '#9c3d2f'][(i + j) % 3], x - 2.1 + j * 0.7, Y(x, z) + 0.78, z + (j % 2 ? 0.3 : -0.3), vg, { m: { flatShading: false } }); }
    // Front gate arch with the farm name.
    const ar = g('arch'), az = 204, ay = Y(2, az);
    for (const x of [-5, 10]) this.part(new THREE.CylinderGeometry(0.4, 0.45, 8.4, 8), M.post, x, ay + 4.2, az, ar);
    this.part(mBox(17.5, 0.7, 0.7), M.post, 2.5, ay + 8.1, az, ar);
    this.archCanvas = document.createElement('canvas'); this.archCanvas.width = 1024; this.archCanvas.height = 180; this.archTex = new THREE.CanvasTexture(this.archCanvas); this.archTex.colorSpace = THREE.SRGBColorSpace;
    for (const ry of [0, Math.PI]) { const asg = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.95), new THREE.MeshStandardMaterial({ map: this.archTex, roughness: 0.8 })); asg.position.set(2.5, ay + 6.7, az + (ry ? -0.03 : 0.03)); asg.rotation.y = ry; ar.add(asg); }
    for (const x of [-1.5, 6.5]) this.part(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 3), '#222', x, ay + 7.6, az, ar);
    // Silo mural.
    const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 512; const x = mc.getContext('2d');
    const sky = x.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#3e6e8f'); sky.addColorStop(0.55, '#e9a35a'); sky.addColorStop(1, '#f3cf86'); x.fillStyle = sky; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = '#fff1c4'; x.beginPath(); x.arc(690, 210, 78, 0, 7); x.fill();
    x.fillStyle = '#b4733e'; x.beginPath(); x.moveTo(0, 300); for (let i = 0; i <= 1024; i += 32) x.lineTo(i, 290 - Math.sin(i / 120) * 30); x.lineTo(1024, 512); x.lineTo(0, 512); x.fill();
    x.fillStyle = '#d9b45a'; x.fillRect(0, 360, 1024, 152);
    x.strokeStyle = '#a8812f'; x.lineWidth = 3; for (let i = 0; i < 220; i++) { const px = (i * 47) % 1024, py = 370 + (i * 29) % 140; x.beginPath(); x.moveTo(px, py + 30); x.lineTo(px + 4, py); x.stroke(); x.fillStyle = '#e8c870'; x.beginPath(); x.ellipse(px + 4, py, 4, 11, 0.2, 0, 7); x.fill(); }
    for (const [bx, by, sc] of [[300, 120, 1], [380, 160, 0.8], [840, 110, 0.9]]) { x.save(); x.translate(bx, by); x.scale(sc, sc); x.fillStyle = '#e79bb0'; x.beginPath(); x.ellipse(0, 0, 38, 20, -0.2, 0, 7); x.fill(); x.fillStyle = '#9aa0a3'; x.beginPath(); x.moveTo(-10, -6); x.lineTo(40, -50); x.lineTo(30, 4); x.fill(); x.fillStyle = '#f2d6dd'; x.beginPath(); x.arc(-34, -8, 12, 0, 7); x.fill(); x.restore(); }
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; mt.wrapS = THREE.RepeatWrapping; mt.repeat.set(1 / (Math.PI * 4.2), 1 / 7.4); mt.offset.x = 0.25;
    this.muralMat = new THREE.MeshStandardMaterial({ map: mt, roughness: 0.7, metalness: 0.1 }); this.siloMetal = this.smallSilos[0].material;
    // Merge the static parts of every building, vehicle and cosmetic.
    const roots = [...(this._bake || []), ...Object.values(this.groups).filter(Boolean), ...Object.values(C), this.tractor, this.ute, this.seeder, this.workTractor, this.workHeader, this.parkedHeader];
    for (const g of G_shopUtes(this)) roots.push(g);
    for (const r of new Set(roots)) bakeStatic(r);
  },
};
