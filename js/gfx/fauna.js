// Animals: Merino sheep that graze and mobs of eastern grey kangaroos. The birds live in gfx/wildlife.js.
import * as THREE from 'three';
import { patch, rng } from './shaderlib.js';
import { mergeGeos, tintGeo } from './ground.js';
import { PAD_GEO, heightAt, bilin, inAnyPad, nearRoad, smooth } from './layout.js';

export function ellipsoid(rx, ry, rz, x, y, z, col, seg = 12, lumps = 0, seed = 0) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    if (lumps) { const k = 1 + lumps * (Math.sin(vx * 9 + seed) * Math.sin(vy * 8 + seed * 2) * Math.sin(vz * 7 + 1) + 0.5 * Math.sin(vx * 17 + vz * 13)); vx *= k; vy *= k; vz *= k; }
    p.setXYZ(i, vx * rx + x, vy * ry + y, vz * rz + z);
  }
  g.computeVertexNormals();
  return tintGeo(g, col);
}
export function limb(r0, r1, a, b, col, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg); g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z);
  return tintGeo(g, col);
}
// Shade a geometry's vertex colours darker underneath, like dust and shadow in a fleece.
function belly(g, y0, y1, k = 0.72) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))); const m = k + (1 - k) * t; c.setXYZ(i, c.getX(i) * m, c.getY(i) * m, c.getZ(i) * m); } return g; }
function flag(g, name, v) { const n = g.attributes.position.count; g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1)); return g; }
function mergeWith(parts, attr) { const m = mergeGeos(parts); const a = new Float32Array(m.attributes.position.count); let o = 0; for (const p of parts) { const n = p.attributes.position.count; a.fill(p.attributes[attr] ? p.attributes[attr].array[0] : 0, o, o + n); o += n; } m.setAttribute(attr, new THREE.BufferAttribute(a, 1)); return m; }

export function merinoGeo() {
  const wool = '#d8cdb2', face = '#ece6da', leg = '#cfc4b4', parts = [];
  parts.push(belly(ellipsoid(0.62, 0.55, 0.95, 0, 1.0, 0, wool, 11, 0.05, 1), 0.5, 1.4));
  parts.push(belly(ellipsoid(0.5, 0.42, 0.42, 0, 1.12, 0.72, wool, 9, 0.06, 2), 0.7, 1.4));
  const head = [ellipsoid(0.17, 0.2, 0.3, 0, 1.28, 1.2, face, 8), ellipsoid(0.07, 0.06, 0.06, 0, 1.2, 1.48, '#b89a92', 5), ellipsoid(0.2, 0.16, 0.18, 0, 1.44, 1.06, wool, 7, 0.08, 3)];
  for (const s of [-1, 1]) head.push(ellipsoid(0.13, 0.04, 0.06, s * 0.2, 1.38, 1.1, face, 6));
  for (const h of head) flag(h, 'aHead', 1);
  parts.push(...head);
  for (const [x, z] of [[-0.26, 0.5], [0.26, 0.5], [-0.26, -0.55], [0.26, -0.55]]) parts.push(limb(0.07, 0.06, [x, 0.62, z], [x, 0, z + 0.02], leg, 5), ellipsoid(0.06, 0.05, 0.08, x, 0.03, z + 0.05, '#4a3f38', 5));
  parts.push(ellipsoid(0.1, 0.16, 0.08, 0, 0.95, -0.95, wool, 6));
  return mergeWith(parts, 'aHead');
}
export function roo() {
  const fur = '#8f7f6c', pale = '#cdbfa8', dark = '#4b3f35', parts = [];
  parts.push(ellipsoid(0.36, 0.5, 0.48, 0, 0.82, -0.12, fur, 14));
  parts.push(ellipsoid(0.27, 0.46, 0.27, 0, 1.25, 0.12, pale, 12));
  parts.push(limb(0.16, 0.11, [0, 1.48, 0.12], [0, 1.72, 0.26], fur));
  const head = [ellipsoid(0.15, 0.15, 0.27, 0, 1.8, 0.36, fur, 10), ellipsoid(0.06, 0.06, 0.06, 0, 1.76, 0.6, dark, 6)];
  for (const s of [-1, 1]) head.push(ellipsoid(0.04, 0.14, 0.07, s * 0.08, 2.0, 0.26, fur, 6));
  for (const h of head) flag(h, 'aHead', 1);
  parts.push(...head);
  for (const s of [-1, 1]) { parts.push(ellipsoid(0.17, 0.32, 0.3, s * 0.2, 0.55, -0.15, fur, 10)); parts.push(limb(0.06, 0.05, [s * 0.18, 0.28, -0.05], [s * 0.18, 0.04, 0.12], fur)); parts.push(ellipsoid(0.07, 0.04, 0.32, s * 0.17, 0.04, 0.22, dark, 6)); parts.push(limb(0.045, 0.035, [s * 0.13, 1.35, 0.25], [s * 0.12, 1.02, 0.4], fur)); }
  parts.push(limb(0.15, 0.04, [0, 0.5, -0.5], [0, 0.04, -1.55], fur, 7));
  return mergeWith(parts, 'aHead');
}
// A bird with two wing panels flagged for flapping; colours: back/wings, chest/head, crest.
export function birdGeo(back, chest, crest, tail = 0.35) {
  const parts = [ellipsoid(0.13, 0.12, 0.3, 0, 0, 0, back, 8), ellipsoid(0.1, 0.1, 0.18, 0, -0.03, 0.12, chest, 8), ellipsoid(0.09, 0.09, 0.1, 0, 0.04, 0.3, chest, 8), ellipsoid(0.03, 0.06, 0.07, 0, 0.13, 0.27, crest, 5)];
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, -0.2, 0.09, 0, -0.2, 0, 0, -0.2 - tail], 3)); tg.computeVertexNormals(); parts.push(tintGeo(tg, back));
  for (const s of [-1, 1]) {
    const pos = [0.05 * s, 0.02, 0.12, 0.05 * s, 0.02, -0.12, 0.62 * s, 0.02, -0.08, 0.05 * s, 0.02, 0.12, 0.62 * s, 0.02, -0.08, 0.58 * s, 0.02, 0.06];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const w = new Float32Array(6); for (let i = 0; i < 6; i++) w[i] = pos[i * 3] * 1.6; g.setAttribute('aWing', new THREE.BufferAttribute(w, 1)); parts.push(tintGeo(g, back));
  }
  const m = mergeGeos(parts), a = new Float32Array(m.attributes.position.count); let o = 0;
  for (const p of parts) { const n = p.attributes.position.count; if (p.attributes.aWing) a.set(p.attributes.aWing.array, o); o += n; }
  m.setAttribute('aWing', new THREE.BufferAttribute(a, 1));
  return m;
}

function grazeMat(key, pivot, amount, fleece = 0) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), {
    key, vHead: 'attribute float aHead; uniform float uTime; uniform float uGrazeAll; varying vec3 vOP;',
    fHead: 'varying vec3 vOP;',
    fColor: `float wl = vnoise(vOP.xy * 11.0 + vOP.z * 7.0) * 0.6 + vnoise(vOP.zy * 23.0) * 0.4; diffuseColor.rgb *= mix(1.0, 0.78 + 0.34 * wl, ${fleece.toFixed(2)});`,
    vBegin: `vec4 gip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float gph = fract(sin(dot(gip.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.28;
      float gz = smoothstep(0.1, 0.55, sin(uTime * 0.31 + gph)) * uGrazeAll;
      vOP = position;
      if (aHead > 0.5) { vec3 piv = vec3(0.0, ${pivot[0].toFixed(2)}, ${pivot[1].toFixed(2)}); vec3 q = transformed - piv; float ga = gz * ${amount.toFixed(2)}; float c = cos(ga), s = sin(ga); q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); transformed = q + piv; }`,
    uniforms: { uGrazeAll: { value: 1 } },
  });
}

export const FaunaMethods = {
  buildSheep() {
    this.sheepMat = grazeMat('merino', [1.15, 0.85], 0.95, 1);
    this.sheepMesh = new THREE.InstancedMesh(merinoGeo(), this.sheepMat, 260);
    this.sheepMesh.castShadow = true; this.sheepMesh.receiveShadow = true; this.sheepMesh.count = 0; this.sheepMesh.frustumCulled = false; this.scene.add(this.sheepMesh);
  },
  updateFlock(f, S) {
    const pasture = S.paddocks.filter(p => (p.owned || p.leased) && !p.crop && (p.use === 'pasture' || p.sinceHarvest < 6)).map(p => p.id);
    const homes = pasture.length ? pasture : ['__yard'];
    const want = Math.min(200, Math.round(f.ewes / 14)) + Math.min(60, Math.round(f.lambs / 30));
    const r = rng(f.ewes + homes.join('').length), key = homes.join(',') + want;
    if (this._flockKey === key) { this.shorn = S && [8, 9].includes((2 + S.t) % 12); return; }
    this._flockKey = key; this.sheep = [];
    const mobs = homes.flatMap(h => [0, 1].map(() => ({ pad: h, u: 0.25 + r() * 0.5, v: 0.25 + r() * 0.5 })));
    const lambs = Math.min(60, Math.round(f.lambs / 30));
    for (let i = 0; i < want; i++) { const mob = mobs[i % mobs.length]; this.sheep.push({ mob, u: mob.u + (r() - 0.5) * 0.12, v: mob.v + (r() - 0.5) * 0.12, a: r() * 6.28, sp: 0, lamb: i >= want - lambs, t: r() * 10, k: 0.92 + r() * 0.16 }); }
    this.sheepMesh.count = this.sheep.length;
  },
  sheepPos(s) {
    if (s.mob.pad === '__yard') { const x = -24 + s.u * 30, z = -24 + s.v * 10; return [x - 10, z - 10]; }
    return bilin(PAD_GEO[s.mob.pad], Math.min(0.97, Math.max(0.03, s.u)), Math.min(0.97, Math.max(0.03, s.v)));
  },
  updateSheep(dt, T) {
    if (!this.sheep.length) return;
    const m4 = this._m4 ||= new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    // A mob being worked by the dogs (gfx/moments.js) drifts the way they push it.
    for (const m of new Set(this.sheep.map(x => x.mob))) { const w = m.worked ? 1 : 0; m.u = Math.min(0.8, Math.max(0.2, m.u + Math.sin(T * 0.05 + m.v * 9) * dt * 0.002 + w * (m.pu || 0) * dt)); m.v = Math.min(0.8, Math.max(0.2, m.v + Math.cos(T * 0.04 + m.u * 7) * dt * 0.002 + w * (m.pv || 0) * dt)); }
    this.sheep.forEach((sh, i) => {
      sh.t -= dt;
      // With the dogs about, sheep bunch: they keep moving, and head for the middle of the mob.
      if (sh.mob.worked && sh.t > 1.2) sh.t = 0.4 + Math.random() * 0.8;
      if (sh.t < 0) { const w = sh.mob.worked; sh.t = w ? 0.8 + Math.random() * 1.2 : 2 + Math.random() * 6; sh.sp = w ? 0.022 + Math.random() * 0.012 : Math.random() < 0.4 ? 0.01 + Math.random() * 0.01 : 0; const tu = sh.mob.u - sh.u, tv = sh.mob.v - sh.v; sh.a = Math.atan2(tu, tv) + (Math.random() - 0.5) * (w ? 0.9 : 2.4); }
      sh.u += Math.sin(sh.a) * sh.sp * dt; sh.v += Math.cos(sh.a) * sh.sp * dt;
      const [x, z] = this.sheepPos(sh), bob = sh.sp > 0 ? Math.abs(Math.sin(T * 9 + i)) * 0.1 : 0;
      p.set(x, heightAt(x, z) + bob, z); q.setFromAxisAngle(up, sh.a);
      const sc = (sh.lamb ? 0.95 : 1.5) * sh.k; s.set(sc * (this.shorn && !sh.lamb ? 0.86 : 1), sc * (this.shorn && !sh.lamb ? 0.9 : 1), sc);
      m4.compose(p, q, s); this.sheepMesh.setMatrixAt(i, m4);
    });
    this.sheepMesh.instanceMatrix.needsUpdate = true;
  },

  // Kangaroos: mobs at the timbered edges of the farm and out past the boundary, grazing and bounding about.
  // In a dry year they come in at dusk: from late afternoon to first light some of the mobs bound in over the
  // fences to graze the nearest paddock, and go back to the timber in the morning. The drier it is the more of
  // them come, and in a real dry run (or a drought) a few extra mobs turn up from out in the edge country.
  buildRoos() {
    const r = rng(616), homes = [[-232, 40, 26], [-226, 150, 22], [232, -110, 26], [215, 150, 24], [-120, 262, 24], [-90, -300, 40], [260, -330, 36], [-330, 260, 30], [380, 60, 34]];
    const nearestPad = (x, z) => Object.keys(PAD_GEO).sort((a, b) => { const [ax, az] = bilin(PAD_GEO[a], 0.5, 0.5), [bx, bz] = bilin(PAD_GEO[b], 0.5, 0.5); return Math.hypot(ax - x, az - z) - Math.hypot(bx - x, bz - z); })[0];
    this.roos = []; this.rooMobs = [];
    const mob = (hx, hz, rad, dry, n, rr) => { const m = { hx, hz, rad, dry, pad: nearestPad(hx, hz), pu: 0.25 + rr() * 0.5, pv: 0.25 + rr() * 0.5, raid: dry ? 0 : rr(), in: false, show: !dry }; this.rooMobs.push(m); return m; };
    for (const [hx, hz, rad] of homes) { const m = mob(hx, hz, rad, false, 0, () => 0.5); for (let i = 0; i < 5 + Math.floor(r() * 4); i++) { const x = hx + (r() - 0.5) * rad, z = hz + (r() - 0.5) * rad; this.roos.push({ mob: m, hx, hz, rad, x, z, a: r() * 6.28, tx: x, tz: z, hop: 0, t: r() * 12, big: r() < 0.25 ? 1.25 : 0.9 + r() * 0.2 }); } }
    const r2 = rng(617);
    for (const m of this.rooMobs) { m.pu = 0.25 + r2() * 0.5; m.pv = 0.25 + r2() * 0.5; m.raid = r2(); }
    for (const [hx, hz, rad] of [[-430, -120, 32], [440, -250, 34], [-40, -460, 30]]) { const m = mob(hx, hz, rad, true, 0, r2); for (let i = 0; i < 5 + Math.floor(r2() * 4); i++) { const x = hx + (r2() - 0.5) * rad, z = hz + (r2() - 0.5) * rad; this.roos.push({ mob: m, hx, hz, rad, x, z, a: r2() * 6.28, tx: x, tz: z, hop: 0, t: r2() * 12, big: r2() < 0.25 ? 1.25 : 0.9 + r2() * 0.2 }); } }
    this.rooMat = grazeMat('roo', [1.55, 0.2], 1.25, 0.35);
    this.rooMesh = new THREE.InstancedMesh(roo(), this.rooMat, this.roos.length); this.rooMesh.castShadow = true; this.rooMesh.receiveShadow = true; this.rooMesh.frustumCulled = false; this.scene.add(this.rooMesh);
  },
  // How dry it is for the roos, 0 to 1: the edge country's dryness dial, or a drought.
  rooDryness() { return Math.max(smooth(0.55, 0.85, this.arid ?? 0.5), this.droughtNow ? 1 : 0); },
  updateRoos(dt, T) {
    const m4 = this._m4r ||= new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const h = ((this.tod % 24) + 24) % 24, eve = h >= 16.6 || h < 7.2, dry = this.rooDryness();
    for (const m of this.rooMobs) { m.show = !m.dry || dry > 0.3; m.in = eve && m.show && (m.dry || m.raid < dry * 0.85); if (m.in) [m.px, m.pz] = bilin(PAD_GEO[m.pad], m.pu, m.pv); }
    // The month timelapse races the clock, so the roos hurry too.
    const quick = this.anim ? 3 : 1;
    this.roos.forEach((k, i) => {
      const M = k.mob, [cx, cz, rad] = M.in ? [M.px, M.pz, 18] : [k.hx, k.hz, k.rad];
      if (k.inside !== M.in) { k.inside = M.in; k.t = Math.random() * (M.in ? 6 : 4) / quick; k.go = true; }
      k.t -= dt;
      if (k.t < 0) {
        if (k.go || Math.random() < 0.3) { const a = Math.random() * 6.28, d = rad * (0.15 + Math.random() * 0.5); k.tx = cx + Math.cos(a) * d; k.tz = cz + Math.sin(a) * d; k.t = 6 + Math.random() * 4; k.go = false; }
        else k.t = 3 + Math.random() * 9;
      }
      const dx = k.tx - k.x, dz = k.tz - k.z, d = Math.hypot(dx, dz);
      let lift = 0, lean = 0;
      if (d > 0.4) { k.a = Math.atan2(dx, dz); const sp = Math.min(d, (d > 25 ? 10 : 7.5) * quick * dt); k.x += dx / d * sp; k.z += dz / d * sp; k.hop += dt * 2.6 * Math.min(2, quick); lift = Math.abs(Math.sin(k.hop * Math.PI)) * 1.1; lean = 0.45; }
      // The extra dry-country mobs are only about in a dry run (they're far out, so they simply aren't there otherwise).
      if (!M.show && Math.hypot(k.x - k.hx, k.z - k.hz) < k.rad * 1.5) { m4.makeScale(0, 0, 0); this.rooMesh.setMatrixAt(i, m4); return; }
      p.set(k.x, heightAt(k.x, k.z) + lift, k.z);
      q.setFromAxisAngle(up, k.a); if (lean) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean));
      m4.compose(p, q, s.setScalar(1.25 * k.big)); this.rooMesh.setMatrixAt(i, m4);
    });
    this.rooMesh.instanceMatrix.needsUpdate = true;
  },
};
