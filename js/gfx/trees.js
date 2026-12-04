// Procedural eucalypts: branching limbs with mottled bark, and clumped, drooping leaf cards.
import { BARK_L } from './phototex.js';
import * as THREE from 'three';
import { rng, patch } from './shaderlib.js';

const V = THREE.Vector3;
// h: height, r0: base radius, split: major limbs, spread: limb angle, depth: branch levels, leafN/leafSize: per terminal.
export const KINDS = {
  redgum: { h: 13, r0: 1.0, trunk: 0.36, split: 3, spread: 0.95, depth: 3, leafN: 10, leafSize: 2.8, lean: 0.35, bark: ['#b7ab98', '#9a8874', '#d0c6b4'], stocking: 0.06 },
  box: { h: 10.5, r0: 0.7, trunk: 0.42, split: 3, spread: 0.8, depth: 3, leafN: 11, leafSize: 2.5, lean: 0.2, bark: ['#a39784', '#86786a', '#bdb19e'], stocking: 0.32 },
  tall: { h: 15, r0: 0.55, trunk: 0.55, split: 2, spread: 0.55, depth: 3, leafN: 9, leafSize: 2.4, lean: 0.12, bark: ['#cfc8bb', '#b3a795', '#e0dacd'], stocking: 0.05 },
  stag: { h: 10, r0: 0.7, trunk: 0.45, split: 3, spread: 0.85, depth: 2, leafN: 0, leafSize: 0, lean: 0.25, bark: ['#a7a196', '#8c857a', '#bdb7ad'], stocking: 0, dead: true },
  // Mulga and similar wattles of the edge country: low, many-stemmed, upright vase shape, dark bark, grey-green foliage.
  mulga: { h: 6, r0: 0.2, trunk: 0.18, split: 5, spread: 0.42, depth: 2, leafN: 7, leafSize: 1.5, lean: 0.15, bark: ['#55493e', '#40372f', '#6a5d50'], stocking: 0 },
  sapling: { h: 5.5, r0: 0.18, trunk: 0.45, split: 2, spread: 0.7, depth: 2, leafN: 9, leafSize: 1.7, lean: 0.1, bark: ['#b9ad9a', '#9d8c76', '#cbc1ae'], stocking: 0 },
};

function hash3(x, y, z) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }

export function gumGeometry(seed, kindName, lod = 0) {
  const P0 = KINDS[kindName], P = lod ? { ...P0, depth: Math.max(1, P0.depth - 1), leafSize: P0.leafSize * 1.45, leafN: Math.ceil(P0.leafN * 1.1) } : P0, r = rng(seed), wood = [], leafPos = [], leafUv = [], leafTop = [], centers = [];
  const bark = P.bark.map(c => new THREE.Color(c)), stock = new THREE.Color('#5e5042');
  const cyl = (a, b, r0, r1, seg) => {
    const d = new V().subVectors(b, a), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, lod ? Math.max(3, seg - 2) : seg, 1, true); g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = hash3(Math.floor(x * 2.2), Math.floor(y * 1.3), Math.floor(z * 2.2));
      c.copy(bark[0]).lerp(n < 0.33 ? bark[1] : bark[2], (n % 0.33) * 2.2);
      if (P.stocking > 0 && y < P.h * P.stocking) c.lerp(stock, Math.min(1, 0.75 - Math.max(0, y) / (P.h * P.stocking) * 0.4));
      if (y < 0.6) c.multiplyScalar(0.7 + Math.max(-0.4, y) * 0.5);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    wood.push(g.index ? g.toNonIndexed() : g);
  };
  const cluster = (c, d) => {
    centers.push(c.clone());
    for (let i = 0; i < P.leafN; i++) {
      const s = P.leafSize * (0.75 + r() * 0.55);
      const cen = c.clone().add(new V((r() - 0.5) * P.leafSize * 1.2, (r() - 0.7) * P.leafSize * 0.8, (r() - 0.5) * P.leafSize * 1.2));
      const yaw = r() * Math.PI * 2, tilt = (r() - 0.5) * 0.8;
      const right = new V(Math.cos(yaw), 0, Math.sin(yaw)), upv = new V(0, 1, 0).applyAxisAngle(right, tilt);
      const hw = s * 0.55, hh = s * 0.55;
      const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => cen.clone().addScaledVector(right, a * hw).addScaledVector(upv, b * hh));
      const cell = Math.floor(r() * 4), u0 = (cell % 2) * 0.5, v0 = 1 - Math.floor(cell / 2) * 0.5;
      const uv = [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 - 0.5], [u0, v0 - 0.5]];
      for (const k of [0, 1, 2, 0, 2, 3]) { leafPos.push(q[k].x, q[k].y, q[k].z); leafUv.push(uv[k][0], uv[k][1]); leafTop.push(Math.max(0, q[k].y / P.h)); }
    }
  };
  const limb = (start, dir, len, rad, depth) => {
    const segs = Math.max(2, Math.round(len / 1.5)); let p = start.clone(), d = dir.clone().normalize(), radius = rad;
    const endRad = rad * (depth === 0 ? 0.6 : 0.5);
    for (let i = 0; i < segs; i++) {
      d.add(new V((r() - 0.5) * 0.32, (r() - 0.45) * 0.12 + (depth > 0 ? 0.05 : 0.03), (r() - 0.5) * 0.32)).normalize();
      const q = p.clone().addScaledVector(d, len / segs), r1 = radius + (endRad - rad) / segs;
      cyl(p, q, radius, Math.max(0.04, r1), depth === 0 ? 7 : depth === 1 ? 5 : 3); p = q; radius = r1;
    }
    if (depth >= P.depth || radius < 0.08) { if (!P.dead) cluster(p, d); else if (r() < 0.6) cyl(p, p.clone().addScaledVector(d, 0.8 + r()), radius, 0.03, 3); return; }
    const n = depth === 0 ? P.split : 2 + (r() < 0.35 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const ang = (k / n) * Math.PI * 2 + r() * 1.4, tilt = (depth === 0 ? P.spread : 0.6) * (0.7 + r() * 0.6);
      const nd = new V(Math.cos(ang) * Math.sin(tilt), Math.cos(tilt), Math.sin(ang) * Math.sin(tilt)).lerp(d, 0.3).normalize();
      if (P.dead && depth > 0 && r() < 0.35) continue;
      limb(p, nd, len * (0.6 + r() * 0.22), radius * (0.62 + r() * 0.12), depth + 1);
    }
    if (!P.dead && depth >= 1 && r() < 0.55) cluster(p.clone().lerp(start, 0.35), d);
  };
  const lean = new V((r() - 0.5) * P.lean, 1, (r() - 0.5) * P.lean);
  // Root flare.
  cyl(new V(0, -0.4, 0), new V(0, 0.9, 0), P.r0 * 1.45, P.r0 * 1.02, 8);
  limb(new V(0, 0.8, 0), lean, P.h * P.trunk, P.r0, 0);
  // Merge the wood.
  const total = wood.reduce((s, g) => s + g.attributes.position.count, 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0; for (const g of wood) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const W = new THREE.BufferGeometry(); W.setAttribute('position', new THREE.BufferAttribute(pos, 3)); W.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); W.setAttribute('color', new THREE.BufferAttribute(col, 3));
  let L = null;
  if (leafPos.length) {
    // Normals point out from the crown's centre, so the canopy shades like a volume rather than flat cards.
    const cc = centers.reduce((a, c) => a.add(c), new V()).multiplyScalar(1 / centers.length); cc.y -= P.h * 0.08;
    const nrm = new Float32Array(leafPos.length);
    for (let i = 0; i < leafPos.length; i += 3) { const n = new V(leafPos[i] - cc.x, (leafPos[i + 1] - cc.y) * 1.4 + 2, leafPos[i + 2] - cc.z).normalize(); nrm.set([n.x, n.y, n.z], i); }
    L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(leafPos, 3)); L.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    L.setAttribute('uv', new THREE.Float32BufferAttribute(leafUv, 2)); L.setAttribute('aTop', new THREE.Float32BufferAttribute(leafTop, 1));
  }
  return { wood: W, leaves: L };
}

// Gum foliage for a sculpted trunk (gfx/models.js): the same drooping leaf cards gumGeometry hangs on its own
// limbs, clumped round the given branch-tip points, with normals out from the crown so it shades as a volume.
// h is the tree's height (for the sway weight aTop); size and n set each clump's card size and count.
export function leafCrown(tips, h, { seed = 1, size = 2.6, n = 10 } = {}) {
  const r = rng(seed), pos = [], uv = [], top = [];
  for (const c of tips) for (let i = 0; i < n; i++) {
    const s = size * (0.75 + r() * 0.55);
    const cen = c.clone().add(new V((r() - 0.5) * size * 1.2, (r() - 0.7) * size * 0.8, (r() - 0.5) * size * 1.2));
    const yaw = r() * Math.PI * 2, tilt = (r() - 0.5) * 0.8, right = new V(Math.cos(yaw), 0, Math.sin(yaw)), upv = new V(0, 1, 0).applyAxisAngle(right, tilt);
    const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => cen.clone().addScaledVector(right, a * s * 0.55).addScaledVector(upv, b * s * 0.55));
    const cell = Math.floor(r() * 4), u0 = (cell % 2) * 0.5, v0 = 1 - Math.floor(cell / 2) * 0.5, uvs = [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 - 0.5], [u0, v0 - 0.5]];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(q[k].x, q[k].y, q[k].z); uv.push(...uvs[k]); top.push(Math.max(0, q[k].y / h)); }
  }
  const cc = tips.reduce((a, c) => a.add(c), new V()).multiplyScalar(1 / Math.max(1, tips.length)); cc.y -= h * 0.08;
  const nrm = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { const v = new V(pos[i] - cc.x, (pos[i + 1] - cc.y) * 1.4 + 2, pos[i + 2] - cc.z).normalize(); nrm.set([v.x, v.y, v.z], i); }
  const L = new THREE.BufferGeometry(); L.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); L.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  L.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); L.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  L.computeBoundingSphere();
  return L;
}

// A bushy shrub (wattle, young eucalypt, saltbush) built from the same leaf cards: base at y = 0, about 1.6 m tall.
export function shrubGeometry(seed, n = 16, size = 1.3, h = 1.6) {
  const r = rng(seed), pos = [], uv = [], top = [], nrm = [];
  for (let i = 0; i < n; i++) {
    const s = size * (0.7 + r() * 0.6), a = r() * Math.PI * 2, d = Math.sqrt(r()) * size * 0.8;
    const cen = new V(Math.cos(a) * d, h * (0.25 + r() * 0.6), Math.sin(a) * d);
    const yaw = r() * Math.PI * 2, tilt = (r() - 0.5) * 0.9, right = new V(Math.cos(yaw), 0, Math.sin(yaw)), upv = new V(0, 1, 0).applyAxisAngle(right, tilt);
    const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => cen.clone().addScaledVector(right, x * s * 0.55).addScaledVector(upv, y * s * 0.55));
    const cell = Math.floor(r() * 4), u0 = (cell % 2) * 0.5, v0 = 1 - Math.floor(cell / 2) * 0.5, uvs = [[u0, v0], [u0 + 0.5, v0], [u0 + 0.5, v0 - 0.5], [u0, v0 - 0.5]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const p = q[k]; pos.push(p.x, Math.max(0.05, p.y), p.z); uv.push(...uvs[k]); top.push(Math.min(1, Math.max(0, p.y / h))); const nn = new V(p.x, (p.y - h * 0.3) * 1.2 + 0.6, p.z).normalize(); nrm.push(nn.x, nn.y, nn.z); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1));
  return g;
}

export function treeMaterials(atlas) {
  const wood = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), {
    key: 'gumwood', vHead: 'varying vec3 vWP;', vEnd: `vec4 wPos4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwPos4 = instanceMatrix * wPos4;\n#endif\nvWP = (modelMatrix * wPos4).xyz;`,
    fHead: 'varying vec3 vWP; uniform float uCloud, uTime; uniform sampler2D tBark;', fColor: 'float bk = vnoise(vec2(vWP.x * 3.0 + vWP.z * 3.0, vWP.y * 0.9)); diffuseColor.rgb *= 0.86 + 0.22 * bk; vec3 bt = texture2D(tBark, vec2((vWP.x + vWP.z) * 0.45, vWP.y * 0.3)).rgb; float bl = dot(bt, vec3(0.3, 0.59, 0.11)) / ' + BARK_L + '; diffuseColor.rgb = mix(diffuseColor.rgb * clamp(bl, 0.4, 1.7), bt * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / ' + BARK_L + '), 0.3); float cs = fbm3(vWP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018)); diffuseColor.rgb *= 1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs);',
  });
  const sway = `
    vec4 ip = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef USE_INSTANCING
    ip = instanceMatrix * ip;
    #endif
    float ph = uTime * 1.3 + ip.x * 0.07 + ip.z * 0.05 + position.y * 0.25;
    transformed += vec3(sin(ph), sin(ph * 1.7) * 0.3, cos(ph * 0.9)) * 0.16 * uWind * aTop;`;
  const leafCommon = { map: atlas, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.45 };
  const leaves = patch(new THREE.MeshStandardMaterial({ ...leafCommon }), {
    key: 'gumleaf', vHead: 'attribute float aTop; uniform float uTime, uWind; varying vec3 vWP; varying float vTop;', vBegin: sway + '\nvTop = aTop;', vEnd: `vec4 wPos4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwPos4 = instanceMatrix * wPos4;\n#endif\nvWP = (modelMatrix * wPos4).xyz;`,
    fHead: 'varying vec3 vWP; varying float vTop; uniform float uCloud, uTime;',
    fColor: 'diffuseColor.rgb *= 0.72 + 0.4 * vTop; float cs = fbm3(vWP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018)); diffuseColor.rgb *= 1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs);',
    fNormal: '#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif',
  });
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.42, side: THREE.DoubleSide }), { key: 'gumleafdepth', vHead: 'attribute float aTop; uniform float uTime, uWind;', vBegin: sway });
  return { wood, leaves, depth };
}
