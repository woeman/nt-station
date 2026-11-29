// Wildlife over the station: galah and cockatoo flocks, a pair of wedge-tailed eagles, kookaburras at the ends of
// the day. (Kangaroos and cattle are in gfx/fauna.js, emus in gfx/scenery.js.)
//
// Galahs come in from somewhere off the farm, wheel once or twice over the paddock with grain or stubble on it
// (the flock flashes pink and grey as it banks), land and feed, leapfrogging across the ground, then lift and go.
// Sulphur-crested cockatoos roost in the big creek gums. Every so often the whole mob goes up screeching, wheels
// over the creek and settles again, or heads off to feed in a paddock and comes back. A low eagle, the dogs or a
// passing ute puts a feeding flock up early.
//
// Two wedge-tailed eagles ride thermals: slow climbing circles, then a long glide to the next one. Now and then
// one drops low over the paddocks. They go to roost before dark.
//
// Kookaburras fly in from the house gums to the fence posts in the late afternoon and at first light, sit, look
// about, and laugh together, heads back and tails up. During the month timelapse they laugh at sunset and dawn.
//
// The world reports calls through onWild(kind, x, z, n) and the sound engine places them (js/main.js). Nothing
// here touches the simulation or its random numbers.
import * as THREE from 'three';
import { patch, rng } from './shaderlib.js';
import { mergeGeos, tintGeo } from './ground.js';
import { ellipsoid, limb, birdGeo } from './fauna.js';
import { PAD_GEO, CREEK, heightAt, bilin, distPoly, smooth } from './layout.js';

const R = Math.random, TAU = Math.PI * 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hourOf = tod => ((tod % 24) + 24) % 24;

// ---------- Shapes ----------
function attr(g, name, v) { const n = g.attributes.position.count; g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1)); return g; }
// Merge parts, carrying per-part float flags (aHead, aTail) and per-vertex wing weights (aWing).
function mergeFlags(parts, names) {
  const m = mergeGeos(parts), n = m.attributes.position.count;
  for (const nm of names) {
    const a = new Float32Array(n); let o = 0;
    for (const p of parts) { const c = p.attributes.position.count; if (p.attributes[nm]) a.set(p.attributes[nm].array, o); o += c; }
    m.setAttribute(nm, new THREE.BufferAttribute(a, 1));
  }
  return m;
}
function tri(pos, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return tintGeo(g, col); }

// A wedge-tailed eagle with its wings out: long, broad, held in a shallow V, with fingered tips and the diamond tail.
function eagleGeo() {
  const dark = '#2b221c', mid = '#3d3027', nape = '#8a6b45', parts = [];
  parts.push(ellipsoid(0.15, 0.13, 0.5, 0, 0, 0, dark, 10), ellipsoid(0.1, 0.1, 0.13, 0, 0.04, 0.46, mid, 8), ellipsoid(0.08, 0.06, 0.08, 0, 0.1, 0.4, nape, 6), ellipsoid(0.035, 0.035, 0.07, 0, 0.0, 0.6, '#c9b27a', 5));
  parts.push(tri([-0.09, 0, -0.38, 0.09, 0, -0.38, 0.24, 0, -0.98, -0.09, 0, -0.38, 0.24, 0, -0.98, 0, 0, -1.12, -0.09, 0, -0.38, 0, 0, -1.12, -0.24, 0, -0.98], dark));
  for (const s of [-1, 1]) {
    const dy = x => Math.abs(x) * 0.1;
    // Inner wing and hand as a strip of quads from the shoulder out.
    const LE = [[0.08, 0.2], [0.55, 0.24], [1.05, 0.2], [1.38, 0.1]], TE = [[0.08, -0.22], [0.55, -0.3], [1.05, -0.28], [1.38, -0.18]], pos = [];
    for (let i = 0; i < 3; i++) {
      const a = LE[i], b = LE[i + 1], c = TE[i + 1], d = TE[i];
      for (const [x, z] of [a, b, c, a, c, d]) pos.push(x * s, dy(x), z);
    }
    // Primaries spread like fingers.
    for (let f = 0; f < 5; f++) { const z0 = 0.08 - f * 0.065, ang = -0.25 + f * 0.13, L = 0.32 - Math.abs(f - 1.5) * 0.03; const x1 = 1.38 + Math.cos(ang) * L, z1 = z0 + Math.sin(ang) * L; pos.push(1.36 * s, dy(1.36), z0 + 0.03, x1 * s, dy(x1), z1, 1.36 * s, dy(1.36), z0 - 0.03); }
    const g = tri(pos, mid), w = new Float32Array(pos.length / 3); for (let i = 0; i < w.length; i++) w[i] = pos[i * 3] * 1.1; g.setAttribute('aWing', new THREE.BufferAttribute(w, 1)); parts.push(g);
  }
  return mergeFlags(parts, ['aWing']);
}

// A laughing kookaburra, perched: stocky, big-headed, a heavy bill, a dark eye stripe and a barred rufous tail.
// Head and tail are flagged so the shader can tip them back and up when it laughs; the wings fold for perching.
function kookaGeo() {
  const cream = '#ddd2bc', brown = '#5a4231', blue = '#5f7f9b', parts = [];
  parts.push(ellipsoid(0.15, 0.21, 0.15, 0, 0.36, 0.02, cream, 10), ellipsoid(0.15, 0.2, 0.14, 0, 0.4, -0.05, brown, 10));
  // Folded wings: brown shoulders that wrap the sides, so it reads brown-and-cream from the front too.
  for (const s of [-1, 1]) parts.push(ellipsoid(0.075, 0.18, 0.15, s * 0.115, 0.39, -0.01, brown, 8));
  const head = [ellipsoid(0.13, 0.12, 0.14, 0, 0.64, 0.04, cream, 10), ellipsoid(0.115, 0.06, 0.125, 0, 0.715, -0.01, '#5e4836', 8), ellipsoid(0.07, 0.05, 0.05, 0, 0.66, -0.09, '#5e4836', 6), ellipsoid(0.136, 0.028, 0.075, 0, 0.645, 0.02, '#3a2a1f', 7)];
  const bill = new THREE.ConeGeometry(0.04, 0.22, 7); bill.rotateX(Math.PI / 2); bill.translate(0, 0.615, 0.24); head.push(tintGeo(bill, '#2c2520'));
  const lower = new THREE.ConeGeometry(0.03, 0.18, 6); lower.rotateX(Math.PI / 2); lower.translate(0, 0.59, 0.22); head.push(tintGeo(lower, '#cbbfa6'));
  for (const h of head) attr(h, 'aHead', 1);
  parts.push(...head);
  const tail = [limb(0.055, 0.04, [0, 0.26, -0.12], [0, -0.06, -0.24], '#8a4f2c', 7)];
  for (const yy of [0.12, 0.02, -0.04]) tail.push(ellipsoid(0.05, 0.012, 0.03, 0, yy, -0.12 - (0.26 - yy) * 0.37 + 0.0, '#2d1f17', 5));
  for (const t of tail) attr(t, 'aTail', 1);
  parts.push(...tail);
  for (const s of [-1, 1]) {
    parts.push(limb(0.018, 0.016, [s * 0.05, 0.16, 0.02], [s * 0.05, 0.0, 0.05], '#4a3d33', 4));
    parts.push(ellipsoid(0.04, 0.05, 0.05, s * 0.15, 0.42, -0.02, blue, 6));
    // Folded wing panel down the side, spread when flying.
    const pos = [0.1 * s, 0.48, 0.1, 0.1 * s, 0.48, -0.16, 0.62 * s, 0.48, -0.12, 0.1 * s, 0.48, 0.1, 0.62 * s, 0.48, -0.12, 0.56 * s, 0.48, 0.06];
    const g = tri(pos, brown), w = new Float32Array(6); for (let i = 0; i < 6; i++) w[i] = pos[i * 3] * 1.6; g.setAttribute('aWing', new THREE.BufferAttribute(w, 1)); parts.push(g);
  }
  return mergeFlags(parts, ['aWing', 'aHead', 'aTail']);
}

// ---------- Materials ----------
// Each bird has its own wingbeat (iFlap: below zero folded, 0 gliding, up to 1 flapping) and phase.
const WINGS = rate => `float fl = max(iFlap, 0.0); float fa = sin(uTime * ${rate.toFixed(1)} + iPh) * 0.85 * fl + 0.12 * fl;
  float wy = abs(aWing) * sin(fa); transformed.y += wy * 0.62; transformed.x *= mix(1.0, cos(fa), min(1.0, abs(aWing)));
  float fold = clamp(-iFlap, 0.0, 1.0) * min(1.0, abs(aWing) * 3.0); transformed.x *= 1.0 - fold * 0.78; transformed.z -= fold * 0.06; transformed.y += fold * 0.04;`;
// Laughing: the head tips back and bobs, the tail cocks up. iTurn turns the head to look about.
const POSE = `if (aHead > 0.5) { vec3 q = transformed - vec3(0.0, 0.55, 0.02); float tr = iTurn * (1.0 - iLaugh); float c = cos(tr), s = sin(tr); q = vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c);
    float pb = -iLaugh * (0.55 + 0.22 * sin(uTime * 15.0 + iPh)); c = cos(pb); s = sin(pb); q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); transformed = q + vec3(0.0, 0.55, 0.02); }
  if (aTail > 0.5) { vec3 q = transformed - vec3(0.0, 0.24, -0.11); float pt = iLaugh * (0.75 + 0.15 * sin(uTime * 15.0 + iPh + 1.0)); float c = cos(pt), s = sin(pt); q = vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); transformed = q + vec3(0.0, 0.24, -0.11); }
  transformed.y += iLaugh * 0.015 * sin(uTime * 15.0 + iPh);`;
function birdMats(key, rate, pose) {
  const vHead = 'attribute float aWing; attribute float iFlap; attribute float iPh; uniform float uTime;' + (pose ? ' attribute float aHead; attribute float aTail; attribute float iLaugh; attribute float iTurn;' : '');
  const vBegin = (pose ? POSE : '') + WINGS(rate);
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), { key: 'wild-' + key, vHead, vBegin });
  const depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), { key: 'wild-depth-' + key, vHead, vBegin });
  return { mat, depth };
}
function instMesh(scene, geo, key, rate, n, pose = false) {
  for (const nm of ['iFlap', 'iPh'].concat(pose ? ['iLaugh', 'iTurn'] : [])) geo.setAttribute(nm, new THREE.InstancedBufferAttribute(new Float32Array(n).map(() => (nm === 'iPh' ? R() * TAU : 0)), 1));
  const { mat, depth } = birdMats(key, rate, pose), m = new THREE.InstancedMesh(geo, mat, n);
  m.customDepthMaterial = depth; m.frustumCulled = false; m.castShadow = true; m.count = n; scene.add(m);
  return m;
}

// ---------- Flight helpers ----------
// Move toward a point: an easy approach, capped at a top speed. Returns the distance left.
function approach(b, tx, ty, tz, dt, k, vmax) {
  let dx = tx - b.x, dy = ty - b.y, dz = tz - b.z; const d = Math.hypot(dx, dy, dz); if (d < 1e-4) return 0;
  let st = d * (1 - Math.exp(-dt * k)); st = Math.min(st, vmax * dt, d);
  b.x += dx / d * st; b.y += dy / d * st; b.z += dz / d * st;
  return d - st;
}
// Point a flyer along its track and bank it into turns.
function orient(b, px, py, pz, dt) {
  const vx = b.x - px, vy = b.y - py, vz = b.z - pz, h = Math.hypot(vx, vz);
  if (h > dt * 0.8) {
    const yaw = Math.atan2(vx, vz), dyaw = wrap(yaw - b.yaw); b.yaw = yaw;
    b.turn += (dyaw / Math.max(dt, 1e-3) - b.turn) * Math.min(1, dt * 3);
    b.pitch += (-Math.atan2(vy, h) * 0.7 - b.pitch) * Math.min(1, dt * 4);
  } else b.turn *= Math.max(0, 1 - dt * 2);
  b.roll += (clamp(-b.turn * 0.45, -1.1, 1.1) - b.roll) * Math.min(1, dt * 5);
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3(), EU = new THREE.Euler();
function put(mesh, i, x, y, z, pitch, yaw, roll, s) { EU.set(pitch, yaw, roll, 'YXZ'); Q.setFromEuler(EU); M4.compose(P.set(x, y, z), Q, SC.setScalar(s)); mesh.setMatrixAt(i, M4); }
function hide(mesh, i) { M4.makeScale(0, 0, 0); M4.setPosition(0, -999, 0); mesh.setMatrixAt(i, M4); }
const padCentre = id => bilin(PAD_GEO[id], 0.5, 0.5);

export const WildlifeMethods = {
  buildBirds() {
    const low = this.low, r = rng(5);
    this.wildCalls = { last: {} };
    // ---------- Flocks ----------
    const flock = (kind, n, geo, rate, o) => {
      const mesh = instMesh(this.scene, geo, kind, rate, n);
      const birds = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: -999, z: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, state: 'hidden', flap: 1,
        k: 1.4 + r() * 2.2, ox: (r() - 0.5) * o.w, oy: (r() - 0.5) * o.h, oz: (r() - 0.5) * o.d, gx: (r() - 0.5) * o.gw, gz: (r() - 0.5) * o.gd, gyaw: r() * TAU, ph: r() * TAU, hop: 0, sc: 0 }));
      return { kind, mesh, birds, mode: 'away', t: 0, dur: 6 + r() * 20, L: { x: 0, y: 60, z: 0, yaw: 0, a: 0 }, spot: [-110, 8], ...o };
    };
    this.galahF = flock('galah', low ? 34 : 56, birdGeo('#a7a6a2', '#dd6e8a', '#f3c7d0'), 15, { w: 30, h: 7, d: 24, gw: 26, gd: 18, air: 2.1, rest: 1.15, restY: 0.24 });
    this.cockyF = flock('cocky', low ? 22 : 36, birdGeo('#f2f0ea', '#f5f3ee', '#f2d23c', 0.4), 13, { w: 36, h: 9, d: 26, gw: 22, gd: 16, air: 2.4, rest: 1.3, restY: 0.27 });
    // The cockatoos' roost: perches in the crowns of the near creek gums (procedural or sculpted, both ~12.5 high).
    const gums = [];
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (const im of this.redgumMeshes || []) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); m.decompose(p, q, s); if (distPoly(p.x, p.z, CREEK) < 22 && Math.hypot(p.x + 200, p.z + 20) < 150) gums.push([p.x, p.y, p.z, s.x, s.y]); }
    if (!gums.length) gums.push([-205, heightAt(-205, -40), -40, 1, 1]);
    gums.sort((a, b) => Math.hypot(a[0] + 205, a[2] + 30) - Math.hypot(b[0] + 205, b[2] + 30));
    const roost = gums.slice(0, 6);
    this.cockyF.roost = roost;
    this.cockyF.centre = [roost.reduce((a, g) => a + g[0], 0) / roost.length, roost.reduce((a, g) => a + g[2], 0) / roost.length];
    for (const b of this.cockyF.birds) {
      const g = roost[b.i % roost.length], a = r() * TAU, rr = (2 + r() * 3.4) * g[3];
      b.perch = [g[0] + Math.cos(a) * rr, g[1] + g[4] * (8.6 + r() * 3.2), g[2] + Math.sin(a) * rr]; b.pyaw = r() * TAU;
      b.x = b.perch[0]; b.y = b.perch[1]; b.z = b.perch[2]; b.state = 'perch'; b.flap = -1;
    }
    this.cockyF.mode = 'roost'; this.cockyF.dur = 20 + r() * 30;

    // ---------- Eagles ----------
    this.eagleMesh = instMesh(this.scene, eagleGeo(), 'eagle', 5, 2);
    this.eagles = [0, 1].map(i => ({ i, mode: 'soar', x: 0, y: 120, z: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, cx: i ? -260 : -320, cz: i ? -180 : -240, r: 55 + i * 12, a: i * Math.PI, dir: 1, top: 190 + i * 25, t: 0, beat: 0, tx: 0, ty: 0, tz: 0, flap: 0 }));
    for (const e of this.eagles) { e.y = 90 + e.i * 30; e.x = e.cx + Math.cos(e.a) * e.r; e.z = e.cz + Math.sin(e.a) * e.r; }

    // ---------- Kookaburras ----------
    const n = low ? 3 : 4, posts = (this.postTops || []).filter(([x, , z]) => Math.hypot(x + 34, z - 24) < 70).sort((a, b) => Math.hypot(a[0] + 34, a[2] - 24) - Math.hypot(b[0] + 34, b[2] - 24));
    const chosen = [];
    for (const pt of posts) { if (chosen.length >= n) break; if (chosen.every(c => Math.hypot(c[0] - pt[0], c[2] - pt[2]) > 9)) chosen.push(pt); }
    while (chosen.length < n) { const x = -50 + chosen.length * 0.5, z = 20 + chosen.length * 13; chosen.push([x, heightAt(x, z) + 1.5, z]); }
    const trees = [[-44, 8], [-30, 30], [-50, -10], [-18, 44], [6, 16]];
    this.kookaMesh = instMesh(this.scene, kookaGeo(), 'kooka', 12, n, true);
    this.kookas = chosen.map(([x, y, z], i) => { const [tx, tz] = trees[i % trees.length]; return { i, perch: [x, y, z], pyaw: Math.atan2(235 - x, 330 - z) + (r() - 0.5) * 1.2, tree: [tx, heightAt(tx, tz) + 7.5, tz], mode: 'tree', x: tx, y: -999, z: tz, s: 0, dur: 0, wait: 1 + r() * 7, lt: -1, look: 0, lookT: 0, lookTo: 0 }; });
    this.kookaChorus = 6;
    this.birdT = 0;
  },

  // Called with the game state on each sync: where the flocks can feed (the better-grassed paddocks), and whether the wet has failed.
  syncWild(S) {
    const feed = S.paddocks.filter(p => (p.owned || p.leased) && PAD_GEO[p.id] && this.pads[p.id]?.state?.feed > 0.5).map(p => p.id);
    const other = feed.find(id => { const c = padCentre(id); return !this.galahSpot || Math.hypot(c[0] - this.galahSpot[0], c[1] - this.galahSpot[1]) > 60; });
    this.cockySpot = bilin(PAD_GEO[other || 'coolibah'], 0.4, 0.45);
    this.droughtNow = S.mods ? S.mods.drought > S.t : false;
  },

  // A call from the land, at most once per `gap` seconds of each kind.
  wildCall(kind, x, z, n = 1, gap = 1.5) {
    const W = this.wildCalls, now = this.birdT; if (now - (W.last[kind] ?? -99) < gap) return; W.last[kind] = now;
    if (this.onWild) try { this.onWild(kind, x, z, n); } catch { /* sound is optional */ }
  },

  // Is something putting the birds up near (x, z)? A low eagle, the dogs out working, or a vehicle going by.
  disturbed(x, z) {
    for (const e of this.eagles || []) if (e.y - heightAt(e.x, e.z) < 70 && Math.hypot(e.x - x, e.z - z) < 110) return 'eagle';
    for (const d of this.dogs || []) if (d.run > 0.3 && Math.hypot(d.m.position.x - x, d.m.position.z - z) < 45) return 'dogs';
    const pa = this.passerAt; if (pa && Math.hypot(pa[0] - x, pa[1] - z) < 55) return 'ute';
    return null;
  },

  updateBirds(dt) {
    if (!this.galahF) return;
    this.birdT += dt; const T = this.birdT;
    const h = hourOf(this.tod), live = !this.anim, dark = live && (h < 6.1 || h > 19.2);
    const calm = !((this.wxA?.dust || 0) > 0.45 || this.rain > 0.35);
    this.stepFlock(this.galahF, dt, T, { dark, calm });
    this.stepFlock(this.cockyF, dt, T, { dark, calm });
    this.stepEagles(dt, T, h, live);
    this.stepKookas(dt, T, h, live);
  },

  // ---------- Flocks ----------
  stepFlock(F, dt, T, { dark, calm }) {
    F.t += dt; const L = F.L, cocky = F.kind === 'cocky', home = cocky ? F.centre : null;
    const sp = cocky ? 20 : 24, go = (mode, dur) => { F.mode = mode; F.t = 0; F.dur = dur; };
    const spot = cocky ? (F.trip || this.cockySpot || [-120, 0]) : (this.galahSpot || [-110, 8]);
    const lpx = L.x, lpz = L.z;
    const toward = (tx, ty, tz, v) => { const dx = tx - L.x, dy = ty - L.y, dz = tz - L.z, d = Math.hypot(dx, dy, dz); if (d > 1e-3) { const st = Math.min(d, v * dt); L.x += dx / d * st; L.y += dy / d * st; L.z += dz / d * st; } return d; };
    const wheel = (cx, cz, rad, alt, v) => { L.a += v / rad * dt; const tx = cx + Math.cos(L.a) * rad, tz = cz + Math.sin(L.a) * rad; toward(tx, heightAt(cx, cz) + alt + Math.sin(L.a * 2) * 4, tz, v * 1.6); };
    let want = 'air';
    switch (F.mode) {
      case 'away': want = 'hidden';
        if (F.t > F.dur && calm && !dark) {
          const a = R() * TAU; F.from = [spot[0] + Math.cos(a) * 560, spot[1] + Math.sin(a) * 560]; F.spot = [...spot];
          L.x = F.from[0]; L.z = F.from[1]; L.y = heightAt(L.x, L.z) + 70; go('in', 0);
          for (const b of F.birds) { b.x = L.x + b.ox; b.y = L.y + b.oy; b.z = L.z + b.oz; b.state = 'air'; }
        }
        break;
      case 'in': {
        const s = F.spot, d = toward(s[0], heightAt(s[0], s[1]) + 26, s[1], sp);
        if (d < 40) { L.a = Math.atan2(L.z - s[1], L.x - s[0]); go('wheel', (1 + R() * 0.8) * TAU * 34 / sp); this.wildCall(F.kind === 'cocky' ? 'cockatoos' : 'galahs', s[0], s[1], 3, 0); }
        break;
      }
      case 'wheel': wheel(F.spot[0], F.spot[1], 34, 18, sp * 0.9); if (F.t > F.dur) go('land', 0); break;
      case 'land': case 'feed': want = 'ground';
        if (F.mode === 'land' && F.t > 5) go('feed', 30 + R() * 35);
        L.x = F.spot[0]; L.z = F.spot[1]; L.y = heightAt(L.x, L.z) + 2;
        if (F.mode === 'feed') {
          const why = this.disturbed(F.spot[0], F.spot[1]);
          if (F.t > F.dur || why || dark || !calm) { go('flush', 7 + R() * 4); L.a = R() * TAU; this.wildCall(F.kind === 'cocky' ? 'cockatoos' : 'galahs', F.spot[0], F.spot[1], why ? 5 : 3, 0); }
        }
        break;
      case 'flush': wheel(F.spot[0], F.spot[1], 30, 24 + F.t * 3, sp);
        if (F.t > F.dur) { if (cocky) go('home', 0); else { const a = R() * TAU; F.to = [F.spot[0] + Math.cos(a) * 620, F.spot[1] + Math.sin(a) * 620]; go('out', 0); } }
        break;
      case 'out': if (toward(F.to[0], heightAt(F.to[0], F.to[1]) + 85, F.to[1], sp * 1.1) < 30) go('away', 15 + R() * 50); break;
      // Cockatoos only: perched in the gums, going up together, and coming back to settle.
      case 'roost': want = 'perch'; L.x = home[0]; L.z = home[1]; L.y = heightAt(home[0], home[1]) + 30;
        if (R() < dt / 9) this.wildCall('cockatoos', home[0], home[1], 1, 4);
        if ((F.t > F.dur && calm && !dark) || (!dark && this.disturbed(home[0], home[1]) === 'eagle')) { L.a = R() * TAU; go('up', (1.4 + R() * 1.4) * TAU * 46 / sp); this.wildCall('cockatoos', home[0], home[1], 5, 0); }
        break;
      case 'up': wheel(home[0], home[1], 46, 32, sp);
        if (F.t > F.dur) { if (!dark && calm && R() < 0.45 && this.cockySpot) { F.trip = [...this.cockySpot]; F.spot = F.trip; go('in', 0); } else go('settle', 14); }
        break;
      case 'home': if (toward(home[0], heightAt(home[0], home[1]) + 34, home[1], sp) < 30) { L.a = Math.atan2(L.z - home[1], L.x - home[0]); go('up', TAU * 46 / sp); F.trip = null; } break;
      case 'settle': want = 'perch'; wheel(home[0], home[1], 40, 26, sp * 0.7); if (F.t > F.dur) go('roost', 40 + R() * 70); break;
    }
    // Night: a feeding flock leaves (galahs) or goes home (cockatoos), and the galahs stay away until morning.
    if (dark && !cocky && ['in', 'wheel'].includes(F.mode)) { const a = R() * TAU; F.to = [L.x + Math.cos(a) * 600, L.z + Math.sin(a) * 600]; go('out', 0); }
    if (dark && cocky && ['in', 'wheel'].includes(F.mode)) go('home', 0);
    L.yaw = Math.atan2(L.x - lpx, L.z - lpz) || L.yaw;
    if (want === 'air' && F.birds.some(b => b.state === 'air') && R() < dt / 4) this.wildCall(cocky ? 'cockatoos' : 'galahs', L.x, L.z, cocky ? 2 : 1, 2.5);

    // Each bird follows the leader in a loose formation (slower responders lag, so turns ripple through the flock),
    // or comes down to its own patch of ground, or to its own perch.
    const cy = Math.cos(L.yaw), sy = Math.sin(L.yaw), spread = F.mode === 'wheel' || F.mode === 'flush' || F.mode === 'up' ? 0.75 : 1.1, mesh = F.mesh;
    const iFlap = mesh.geometry.attributes.iFlap;
    for (const b of F.birds) {
      const px = b.x, py = b.y, pz = b.z;
      if (want === 'hidden') { b.state = 'hidden'; hide(mesh, b.i); continue; }
      let tx, ty, tz, rest = false;
      if (want === 'air' || (want === 'perch' && b.state === 'air' && F.mode === 'settle' && F.t < b.k * 2.5)) {
        const ox = b.ox * spread + Math.sin(T * 1.3 + b.ph) * 2.5, oz = b.oz * spread, oy = b.oy * spread + Math.sin(T * 0.9 + b.ph) * 1.5;
        tx = L.x + ox * cy + oz * sy; tz = L.z - ox * sy + oz * cy; ty = Math.max(L.y + oy, heightAt(tx, tz) + 4);
        b.state = 'air';
      } else if (want === 'ground') {
        const gx = F.spot[0] + b.gx + Math.sin(T * 0.13 + b.ph) * 2 + (F.t * 0.12) * Math.sin(b.ph * 3), gz = F.spot[1] + b.gz + Math.cos(T * 0.11 + b.ph) * 2;
        tx = gx; tz = gz; ty = heightAt(gx, gz) + F.restY; rest = true;
        // Leapfrog: now and then a bird flutters up and drops a few metres on.
        if (b.state === 'ground' && b.hop <= 0 && R() < dt * 0.05) { b.hop = 1; b.gz += (R() - 0.3) * 4; b.gx += (R() - 0.5) * 4; }
        if (b.hop > 0) { b.hop -= dt * 1.4; ty += Math.sin(Math.max(0, b.hop) * Math.PI) * 1.4; }
      } else { tx = b.perch[0]; ty = b.perch[1]; tz = b.perch[2]; rest = true; }
      const left = approach(b, tx, ty, tz, dt, rest ? 2.2 : b.k, rest ? 20 : 42);
      const restState = want === 'ground' ? 'ground' : 'perch';
      if (rest && left < 0.5) { if (b.state !== restState) { b.gyaw = b.yaw; b.state = restState; } }
      else if (!rest || left > 1.5) b.state = 'air';
      const settled = rest && b.state === restState;
      if (!settled || b.hop > 0) orient(b, px, py, pz, dt);
      const near = rest ? smooth(10, 1, left) : 0; b.sc = F.air + (F.rest - F.air) * near;
      let pitch = b.pitch, yaw = b.yaw, roll = b.roll;
      if (settled && b.hop <= 0) {
        if (b.state === 'ground') { b.gyaw += Math.sin(T * 0.5 + b.ph) * dt * 0.8; yaw = b.gyaw; pitch = Math.max(0, Math.sin(T * 2.3 + b.ph)) * 0.6; }
        else { yaw = b.pyaw + Math.sin(T * 0.2 + b.ph) * 0.4; pitch = Math.sin(T * 0.7 + b.ph) > 0.9 ? 0.35 : 0; }
        roll = 0; b.roll = 0; b.turn = 0;
      }
      b.flap = settled && b.hop <= 0 ? -1 : (b.state === 'air' && F.kind === 'galah' && Math.sin(T * 0.7 + b.ph) < -0.55 ? 0 : 1);
      iFlap.array[b.i] = b.flap;
      put(mesh, b.i, b.x, b.y, b.z, pitch, yaw, roll, b.sc);
    }
    iFlap.needsUpdate = true; mesh.instanceMatrix.needsUpdate = true;
  },

  // ---------- Eagles ----------
  stepEagles(dt, T, h, live) {
    const E = this.eagles, mesh = this.eagleMesh, iFlap = mesh.geometry.attributes.iFlap;
    const night = live && (h < 6.6 || h > 18.6);
    for (const e of E) {
      e.t += dt; const px = e.x, py = e.y, pz = e.z, mate = E[1 - e.i];
      if (night && !['leave', 'gone'].includes(e.mode)) { const a = Math.atan2(e.z, e.x); e.tx = Math.cos(a) * 1100; e.tz = Math.sin(a) * 1100; e.ty = 160; e.mode = 'leave'; }
      if (!night && e.mode === 'gone') { const a = R() * TAU; e.x = Math.cos(a) * 1000; e.z = Math.sin(a) * 1000; e.y = 170; this.nextThermal(e, mate); }
      if (e.mode === 'gone') { hide(mesh, e.i); continue; }
      if (e.mode === 'soar') {
        e.cx += 1.2 * dt; e.cz += 0.5 * dt; // the thermal drifts with the breeze
        e.a += e.dir * 16 / e.r * dt;
        const g = heightAt(e.cx, e.cz);
        e.y = Math.min(g + e.top, e.y + 1.3 * dt);
        approach(e, e.cx + Math.cos(e.a) * e.r, e.y, e.cz + Math.sin(e.a) * e.r, dt, 3, 30);
        if (e.y >= g + e.top - 0.5 || e.t > 75) { if (R() < 0.3) { this.stoop(e); } else this.nextThermal(e, mate); }
      } else if (e.mode === 'glide' || e.mode === 'leave') {
        const d = approach(e, e.tx, e.y + (e.ty - e.y) * Math.min(1, dt * 0.15), e.tz, dt, 9, e.mode === 'leave' ? 30 : 22);
        if (d < 25) { if (e.mode === 'leave') e.mode = 'gone'; else { e.mode = 'soar'; e.t = 0; e.a = Math.atan2(e.z - e.cz, e.x - e.cx); } }
      } else if (e.mode === 'stoop') {
        const d = approach(e, e.tx, e.ty, e.tz, dt, 2, 30);
        if (d < 12) { const dx = e.sx - e.x, dz = e.sz - e.z, l = Math.hypot(dx, dz) || 1; e.mode = 'low'; e.t = 0; e.lx = dx / l; e.lz = dz / l; }
      } else if (e.mode === 'low') {
        // Quartering low over the paddock, then beating back up to height.
        e.x += e.lx * 16 * dt; e.z += e.lz * 16 * dt; e.y += ((heightAt(e.x, e.z) + 22 + e.t * 2.2) - e.y) * Math.min(1, dt * 2);
        if (e.t > 9) { e.beat = 3; this.nextThermal(e, mate); }
      }
      orient(e, px, py, pz, dt);
      // Slow, deep wingbeats only when it needs them: climbing out after a low pass, or now and then on a long glide.
      if (e.beat <= 0 && e.mode === 'glide' && R() < dt / 25) e.beat = 1.6;
      e.beat -= dt; iFlap.array[e.i] = e.beat > 0 ? 0.75 : 0;
      put(mesh, e.i, e.x, e.y, e.z, e.pitch * 0.5, e.yaw, e.mode === 'soar' ? -e.dir * 0.32 : e.roll * 0.7, 2.7);
    }
    iFlap.needsUpdate = true; mesh.instanceMatrix.needsUpdate = true;
  },
  // Pick the next thermal: often the mate's (a pair soaring together), otherwise somewhere over or round the farm.
  nextThermal(e, mate) {
    let cx, cz;
    if (mate && mate.mode === 'soar' && R() < 0.55) { cx = mate.cx + (R() - 0.5) * 30; cz = mate.cz + (R() - 0.5) * 30; }
    else { const a = R() * TAU, d = 120 + R() * 320; cx = Math.cos(a) * d * 1.1; cz = Math.sin(a) * d - 40; }
    e.cx = cx; e.cz = cz; e.r = 45 + R() * 30; e.dir = R() < 0.5 ? 1 : -1; e.top = 150 + R() * 90;
    e.tx = cx + e.r; e.tz = cz; e.ty = heightAt(cx, cz) + 70 + R() * 40; e.mode = 'glide'; e.t = 0;
  },
  // Drop down over a paddock: over a feeding flock if there is one, else over one of the paddocks.
  stoop(e) {
    const F = [this.galahF, this.cockyF].find(f => f.mode === 'feed');
    const ids = Object.keys(PAD_GEO).filter(id => id !== 'outstation'), [x, z] = F ? F.spot : padCentre(ids[Math.floor(R() * ids.length)]);
    const a = R() * TAU; e.sx = x; e.sz = z; e.tx = x - Math.cos(a) * 60; e.tz = z - Math.sin(a) * 60; e.ty = heightAt(x, z) + 26; e.mode = 'stoop'; e.t = 0;
  },

  // ---------- Kookaburras ----------
  stepKookas(dt, T, h, live) {
    const K = this.kookas, mesh = this.kookaMesh, A = mesh.geometry.attributes;
    // Late afternoon into dusk, and first light.
    const window = (h >= 16 && h < 19.7) || (h >= 5 && h < 7.9);
    // During the month timelapse the day races by: they laugh as the sun goes down and again at dawn.
    const ph = this._kookaH ?? h; this._kookaH = h;
    const crossed = c => (ph <= h ? ph < c && h >= c : c > ph || c <= h);
    if (!live && Math.abs(ph - h) > 1e-4) for (const c of [18.4, 5.9]) if (crossed(c)) { if (R() < 0.75) { const k = K[Math.floor(R() * K.length)]; this.wildCall('kookaburra', k.tree[0], k.tree[2], 2 + Math.floor(R() * 2), 3); } }
    let perched = 0;
    for (const k of K) {
      const px = k.x, py = k.y, pz = k.z;
      if (k.mode === 'tree') { if (live && window) { k.wait -= dt; if (k.wait < 0) { k.mode = 'in'; k.s = 0; k.dur = Math.max(2.5, Math.hypot(k.perch[0] - k.tree[0], k.perch[2] - k.tree[2]) / 9); k.x = k.tree[0]; k.y = k.tree[1]; k.z = k.tree[2]; } } else k.wait = 1 + R() * 8; }
      else if (k.mode === 'perched') { perched++; if (!live || !window) { k.wait -= dt; if (k.wait < -1 - k.i * 1.5) { k.mode = 'out'; k.s = 0; k.lt = -1; } } else k.wait = 0; }
      if (k.mode === 'in' || k.mode === 'out') {
        k.s = Math.min(1, k.s + dt / k.dur);
        const [a, b] = k.mode === 'in' ? [k.tree, k.perch] : [k.perch, k.tree], e = k.s * k.s * (3 - 2 * k.s);
        // The kookaburra's flight: a drop off the branch, a straight low run, then up onto the post.
        k.x = a[0] + (b[0] - a[0]) * e; k.z = a[2] + (b[2] - a[2]) * e;
        k.y = Math.max(heightAt(k.x, k.z) + 0.8, a[1] + (b[1] - a[1]) * e - Math.sin(Math.PI * k.s) * 3.2);
        if (k.s >= 1) { k.mode = k.mode === 'in' ? 'perched' : 'tree'; k.wait = 1 + R() * 8; if (k.mode === 'perched') { k.x = k.perch[0]; k.y = k.perch[1]; k.z = k.perch[2]; } }
      }
      if (k.mode === 'tree') { hide(mesh, k.i); A.iFlap.array[k.i] = -1; continue; }
      const flying = k.mode === 'in' || k.mode === 'out';
      if (flying) { k.yaw ??= 0; k.pitch ??= 0; k.roll ??= 0; k.turn ??= 0; orient(k, px, py, pz, dt); }
      // Looking about in quick little turns of the head.
      k.lookT -= dt; if (k.lookT < 0) { k.lookT = 1.2 + R() * 3.5; k.lookTo = (R() - 0.5) * 1.8; }
      k.look += (k.lookTo - k.look) * Math.min(1, dt * 9);
      const lk = k.lt >= 0 ? smooth(0, 0.35, T - k.lt) * (1 - smooth(4.2, 5.2, T - k.lt)) : 0; if (k.lt >= 0 && T - k.lt > 5.3) k.lt = -1;
      A.iFlap.array[k.i] = flying ? (k.s > 0.55 && k.s < 0.85 ? 0 : 1) : -1; A.iLaugh.array[k.i] = lk; A.iTurn.array[k.i] = k.look;
      put(mesh, k.i, k.x, k.y, k.z, flying ? k.pitch : 0, flying ? k.yaw : k.pyaw, flying ? k.roll : 0, 1.35);
    }
    // A chorus: one starts and the others join in.
    if (perched && live) {
      this.kookaChorus -= dt;
      if (this.kookaChorus < 0) {
        this.kookaChorus = 28 + R() * 50;
        const on = K.filter(k => k.mode === 'perched'), first = on[Math.floor(R() * on.length)]; let n = 0;
        for (const k of on) if (k === first || R() < 0.75) { k.lt = T + (k === first ? 0 : 0.5 + R() * 1.2); n++; }
        this.wildCall('kookaburra', first.x, first.z, n, 3);
      }
    } else if (!perched) this.kookaChorus = Math.min(this.kookaChorus, 4 + R() * 6);
    for (const nm of ['iFlap', 'iLaugh', 'iTurn']) A[nm].needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
  },
};
