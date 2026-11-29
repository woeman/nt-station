// Animals: Brahman cattle grazing out from the waters, and mobs of red kangaroos. The birds live in gfx/wildlife.js.
import * as THREE from 'three';
import { patch, rng } from './shaderlib.js';
import { mergeGeos, tintGeo } from './ground.js';
import { PAD_GEO, WATER_SPOTS, heightAt, bilin, smooth } from './layout.js';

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
// Shade a geometry's vertex colours darker underneath, like dust and shadow on a hide.
function belly(g, y0, y1, k = 0.72) { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))); const m = k + (1 - k) * t; c.setXYZ(i, c.getX(i) * m, c.getY(i) * m, c.getZ(i) * m); } return g; }
function flag(g, name, v) { const n = g.attributes.position.count; g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1)); return g; }
function mergeWith(parts, attr) { const m = mergeGeos(parts); const a = new Float32Array(m.attributes.position.count); let o = 0; for (const p of parts) { const n = p.attributes.position.count; a.fill(p.attributes[attr] ? p.attributes[attr].array[0] : 0, o, o + n); o += n; } m.setAttribute(attr, new THREE.BufferAttribute(a, 1)); return m; }

// A Brahman: pale grey, humped, with a deep dewlap and long drooping ears. Feet on the ground, facing +z, the head
// and neck flagged so the grazing animation can dip them. The few red ones are a tint on the instance.
export function brahmanGeo() {
  const hide = '#dcd8ce', shade = '#bdb8ac', hump = '#c2bdb1', hoof = '#3b2f28', nose = '#3a3430', body = [], head = [];
  body.push(belly(ellipsoid(0.5, 0.5, 1.02, 0, 1.14, -0.05, hide, 12, 0.03, 1), 0.6, 1.5, 0.8));     // barrel
  body.push(belly(ellipsoid(0.45, 0.47, 0.5, 0, 1.2, 0.62, hide, 10, 0.03, 2), 0.7, 1.5, 0.82));     // shoulders
  body.push(ellipsoid(0.17, 0.2, 0.3, 0, 1.63, 0.52, hump, 8));                                      // the hump
  body.push(belly(ellipsoid(0.43, 0.44, 0.42, 0, 1.14, -0.82, hide, 10, 0.03, 3), 0.7, 1.5, 0.82));  // rump
  body.push(ellipsoid(0.12, 0.34, 0.3, 0, 0.84, 0.7, shade, 7));                                      // dewlap
  for (const [x, z] of [[-0.29, 0.6], [0.29, 0.6], [-0.29, -0.8], [0.29, -0.8]]) body.push(limb(0.1, 0.065, [x, 0.82, z], [x, 0.06, z + 0.02], shade, 6), ellipsoid(0.08, 0.06, 0.1, x, 0.04, z + 0.04, hoof, 5));
  body.push(limb(0.035, 0.02, [0, 1.4, -1.18], [0, 0.42, -1.3], shade, 5), ellipsoid(0.05, 0.11, 0.05, 0, 0.36, -1.3, hoof, 5)); // tail and switch
  head.push(limb(0.24, 0.17, [0, 1.27, 0.85], [0, 1.44, 1.3], hide, 8));                              // neck
  head.push(ellipsoid(0.18, 0.2, 0.31, 0, 1.47, 1.5, hide, 9), ellipsoid(0.13, 0.13, 0.17, 0, 1.38, 1.78, shade, 7), ellipsoid(0.1, 0.05, 0.05, 0, 1.32, 1.92, nose, 5));
  for (const s of [-1, 1]) head.push(ellipsoid(0.06, 0.2, 0.1, s * 0.25, 1.36, 1.36, shade, 6));     // long ears, hanging
  for (const g of body) flag(g, 'aHead', 0);
  for (const g of head) flag(g, 'aHead', 1);
  return mergeWith([...body, ...head], 'aHead');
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
  buildCattle() {
    this.cattleMat = grazeMat('brahman', [1.27, 0.85], 0.95, 0.12);
    this.cattleMesh = new THREE.InstancedMesh(brahmanGeo(), this.cattleMat, 380);
    this.cattleMesh.castShadow = true; this.cattleMesh.receiveShadow = true; this.cattleMesh.count = 0; this.cattleMesh.frustumCulled = false; this.scene.add(this.cattleMesh);
  },
  // The mobs drawn in each paddock follow the cattle the rules put there (p.ae, in adult equivalents): about one
  // beast drawn for every eighty run. They hang about the waters, as cattle do.
  updateHerd(S) {
    const H = S.herd || {}, head = ['breeders', 'bulls', 'calves', 'steers1', 'steers2', 'steers3', 'heifers1', 'heifers2'].reduce((n, k) => n + (H[k] || 0), 0);
    const calfShare = head > 0 ? Math.min(0.3, (H.calves || 0) / head) : 0;
    const run = S.paddocks.filter(p => (p.owned || p.leased) && PAD_GEO[p.id] && p.ae > 20);
    const wants = run.map(p => [p.id, Math.max(3, Math.min(58, Math.round(p.ae / 80)))]);
    const key = wants.map(w => w.join(':')).join(',') + '|' + calfShare.toFixed(1);
    if (this._herdKey === key) return;
    this._herdKey = key; this.cattle = [];
    const r = rng(wants.length * 131 + 7), SPOTS = WATER_SPOTS;
    for (const [id, n] of wants) {
      if (this.cattle.length + n > 380) break;
      const mobs = SPOTS.slice(0, n > 24 ? 3 : 2).map(([u, v]) => ({ pad: id, u: u + 0.06 + (r() - 0.5) * 0.14, v: v + 0.07 + (r() - 0.5) * 0.14 }));
      for (let i = 0; i < n; i++) { const mob = mobs[i % mobs.length]; this.cattle.push({ mob, u: mob.u + (r() - 0.5) * 0.2, v: mob.v + (r() - 0.5) * 0.2, a: r() * 6.28, sp: 0, calf: r() < calfShare, red: r() < 0.09 ? 1 : r() < 0.2 ? 2 : 0, t: r() * 10, k: 0.92 + r() * 0.16 }); }
    }
    const col = new THREE.Color();
    this.cattle.forEach((c, i) => { this.cattleMesh.setColorAt(i, c.red === 1 ? col.setRGB(0.78, 0.44, 0.3) : c.red === 2 ? col.setRGB(0.8, 0.8, 0.82) : col.setRGB(1, 1, 1)); });
    if (this.cattleMesh.instanceColor) this.cattleMesh.instanceColor.needsUpdate = true;
    this.cattleMesh.count = this.cattle.length;
  },
  cattlePos(s) { return bilin(PAD_GEO[s.mob.pad], Math.min(0.97, Math.max(0.03, s.u)), Math.min(0.97, Math.max(0.03, s.v))); },
  updateCattle(dt, T) {
    if (!this.cattle.length) return;
    const m4 = this._m4 ||= new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    // A mob being worked (by the dogs in gfx/moments.js, or by the helicopter in a muster) drifts the way it is pushed.
    for (const m of new Set(this.cattle.map(x => x.mob))) { const w = m.worked ? 1 : 0; m.u = Math.min(0.85, Math.max(0.15, m.u + Math.sin(T * 0.05 + m.v * 9) * dt * 0.002 + w * (m.pu || 0) * dt)); m.v = Math.min(0.85, Math.max(0.15, m.v + Math.cos(T * 0.04 + m.u * 7) * dt * 0.002 + w * (m.pv || 0) * dt)); }
    this.cattle.forEach((c, i) => {
      c.t -= dt;
      // Worked cattle bunch: they keep walking, and head for the middle of the mob.
      if (c.mob.worked && c.t > 1.2) c.t = 0.4 + Math.random() * 0.8;
      if (c.t < 0) { const w = c.mob.worked; c.t = w ? 0.8 + Math.random() * 1.2 : 3 + Math.random() * 8; c.sp = w ? (this.anim ? 0.13 : 0.03) + Math.random() * 0.015 : Math.random() < 0.35 ? 0.008 + Math.random() * 0.008 : 0; const tu = c.mob.u - c.u, tv = c.mob.v - c.v; c.a = Math.atan2(tu, tv) + (Math.random() - 0.5) * (w ? 0.7 : 2.6); }
      c.u += Math.sin(c.a) * c.sp * dt; c.v += Math.cos(c.a) * c.sp * dt;
      const [x, z] = this.cattlePos(c), bob = c.sp > 0 ? Math.abs(Math.sin(T * 6 + i)) * 0.06 : 0;
      p.set(x, heightAt(x, z) + bob, z); q.setFromAxisAngle(up, c.a);
      s.setScalar((c.calf ? 0.85 : 1.45) * c.k);
      m4.compose(p, q, s); this.cattleMesh.setMatrixAt(i, m4);
    });
    this.cattleMesh.instanceMatrix.needsUpdate = true;
  },

  // Kangaroos: mobs at the edges of the run and out past the boundary, grazing and bounding about.
  // In a dry year they come in at dusk: from late afternoon to first light some of the mobs bound in over the
  // fences to graze the nearest paddock, and go back to the timber in the morning. The drier it is the more of
  // them come, and in a real dry run (or a drought) a few extra mobs turn up from out in the edge country.
  buildRoos() {
    const r = rng(616), homes = [[-232, 40, 26], [-226, 150, 22], [232, -110, 26], [215, 150, 24], [-120, 262, 24], [-90, -300, 40], [260, -330, 36], [-330, 260, 30], [380, 60, 34]];
    const nearestPad = (x, z) => Object.keys(PAD_GEO).filter(id => id !== 'outstation').sort((a, b) => { const [ax, az] = bilin(PAD_GEO[a], 0.5, 0.5), [bx, bz] = bilin(PAD_GEO[b], 0.5, 0.5); return Math.hypot(ax - x, az - z) - Math.hypot(bx - x, bz - z); })[0];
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
