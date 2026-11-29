// Small moments on the station: two working dogs, and now and then a vehicle on the road.
//
// The dogs lie by the kennel most of the time. Every minute or two they go out to one of the nearer mobs,
// cast wide round it, bunch it and ease it along, then trot home. The cattle mind them.
//
// A ute (or, in story mode once the Carrow Road crossing is fixed, Rhonda's school bus) comes up the road from the
// south now and then with a plume of dust behind it in dry weather. While the crossing is open it carries on west
// over the creek towards the Carrow place; while it is undercut, a neighbour calls in at the house instead and
// heads back the way they came. Nothing here touches the simulation or its random numbers.
import * as THREE from 'three';
import { heightAt, bilin, distPoly, PAD_GEO, ROAD, CROSSING_TRACK } from './layout.js';
import { SITES } from './sites.js';

const KENNEL = [[13.6, 3.4], [10.4, 3.9]];
const BRIDGE = [2, 236];
// Along a polyline by distance.
function pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
function along(P, d) {
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az);
    if (d <= l || i === P.length - 1) { const t = Math.min(1, Math.max(0, d / l)); return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az)]; }
    d -= l;
  }
  return [...P[P.length - 1], 0];
}
// Smooth a polyline's corners a little so vehicles turn rather than pivot.
function soften(P) { const out = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], [cx, cz] = P[i + 1]; out.push([bx + (ax - bx) * 0.22, bz + (az - bz) * 0.22], [bx + (cx - bx) * 0.22, bz + (cz - bz) * 0.22]); } out.push(P[P.length - 1]); return out; }
const THROUGH = soften([[8, 560], ...ROAD, [0, 40], ...CROSSING_TRACK, [-420, 116], [-540, 132]]);
const CALL = soften([[8, 560], ...ROAD, [2, 36]]);
const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export const MomentMethods = {
  // ---------- Working dogs ----------
  makeDog(coat, points) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const C = this.mat(coat, { flatShading: false }), P = this.mat(points, { flatShading: false }), dark = this.mat('#1e1714');
    const b = new THREE.SphereGeometry(0.3, 10, 8); b.scale(0.82, 0.86, 1.75); this.part(b, C, 0, 0.62, 0, body);
    const chest = new THREE.SphereGeometry(0.2, 8, 6); chest.scale(1, 1.1, 1); this.part(chest, P, 0, 0.58, 0.38, body);
    const head = new THREE.Group(); head.position.set(0, 0.9, 0.58); body.add(head);
    const h = new THREE.SphereGeometry(0.2, 10, 8); h.scale(0.95, 0.9, 1.05); this.part(h, C, 0, 0, 0, head);
    const sn = new THREE.ConeGeometry(0.11, 0.3, 8); sn.rotateX(Math.PI / 2); this.part(sn, P, 0, -0.06, 0.25, head);
    this.part(new THREE.SphereGeometry(0.035, 6, 5), dark, 0, -0.04, 0.4, head, { cast: false });
    for (const sx of [-0.1, 0.1]) this.part(new THREE.ConeGeometry(0.065, 0.22, 5), C, sx, 0.22, -0.04, head, { rz: -sx * 1.2 });
    const legs = [];
    for (const [lx, lz] of [[-0.13, 0.36], [0.13, 0.36], [-0.13, -0.36], [0.13, -0.36]]) {
      const lg = new THREE.Group(); lg.position.set(lx, 0.5, lz); body.add(lg);
      this.part(new THREE.CylinderGeometry(0.05, 0.04, 0.48, 5), P, 0, -0.24, 0, lg); legs.push(lg);
    }
    const tail = new THREE.Group(); tail.position.set(0, 0.72, -0.52); body.add(tail);
    this.part(new THREE.CylinderGeometry(0.03, 0.07, 0.5, 5), C, 0, 0.0, -0.22, tail, { rx: -1.1 });
    g.userData = { body, head, legs, tail };
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  },
  buildDogs() {
    this.dogs = [['#8b4a2b', '#c58a55'], ['#231c18', '#b77c48']].map(([c, p], i) => {
      const m = this.makeDog(c, p), [x, z] = KENNEL[i];
      m.position.set(x, heightAt(x, z), z); m.rotation.y = i ? 2.2 : -2.6; this.scene.add(m);
      return { m, i, x, z, a: m.rotation.y, run: 0, ph: i * 1.7, lie: 1 };
    });
    this.dogJob = { mode: 'rest', t: 25 + Math.random() * 30 };
  },
  // Where the mob a dog is working stands, and which way the dogs are easing it.
  mobCentre(mob) { return bilin(PAD_GEO[mob.pad], mob.u, mob.v); },
  updateDogs(dt, T) {
    if (!this.dogs) return;
    const J = this.dogJob;
    J.t -= dt;
    if (J.mode === 'rest' && J.t < 0 && !this.anim) {
      const mobs = [...new Set((this.cattle || []).map(s => s.mob))].filter(m => ['house', 'brolga', 'seven', 'coolibah', 'turkey'].includes(m.pad));
      if (mobs.length) { J.mob = mobs[Math.floor(Math.random() * mobs.length)]; J.mode = 'out'; J.t = 40; J.dir = Math.random() * 6.28; }
      else J.t = 30;
    }
    let goal = null;
    if (J.mode !== 'rest' && J.mob) {
      const [cx, cz] = this.mobCentre(J.mob);
      if (J.mode === 'out' && this.dogs.every(d => Math.hypot(d.x - cx, d.z - cz) < 26)) { J.mode = 'work'; J.t = 16 + Math.random() * 8; }
      if ((J.mode === 'out' && J.t < 0) || (J.mode === 'work' && J.t < 0)) { J.mode = 'home'; J.mob.worked = 0; }
      if (J.mode === 'work') {
        // Ease the mob along, away from the dogs, and keep it together.
        J.mob.worked = 1; J.mob.pu = Math.sin(J.dir) * 0.006; J.mob.pv = Math.cos(J.dir) * 0.006;
        if (Math.random() < dt * 0.35) { const d = this.dogs[Math.random() < 0.5 ? 0 : 1]; this.onBark && this.onBark(d.x, d.z); }
        if (J.mob.u < 0.24 || J.mob.u > 0.76 || J.mob.v < 0.24 || J.mob.v > 0.76) J.dir += dt * 0.8;
      }
      goal = [cx, cz];
    }
    if (J.mode === 'home' && this.dogs.every(d => Math.hypot(d.x - KENNEL[d.i][0], d.z - KENNEL[d.i][1]) < 1)) { J.mode = 'rest'; J.t = 50 + Math.random() * 70; J.mob = null; }
    for (const d of this.dogs) {
      let tx, tz, speed = 0;
      if (J.mode === 'rest' || J.mode === 'home') {
        [tx, tz] = KENNEL[d.i]; speed = J.mode === 'home' ? 4.5 : 0;
        // At rest one of them gets up now and then for a scratch, a drink and a look round.
        if (J.mode === 'rest') { const wander = Math.sin(T * 0.05 + d.ph * 3) > 0.93; if (wander) { tx += Math.sin(T * 0.3 + d.ph) * 4; tz += 3 + Math.cos(T * 0.25) * 2; speed = 1.6; } }
      } else if (goal) {
        // The outrun: each dog swings wide to its own side of the mob, then holds the far side, flanking back and forth.
        const side = d.i ? 1 : -1, base = J.dir + Math.PI, flank = J.mode === 'work' ? Math.sin(T * 0.7 + d.ph) * 0.9 : 0;
        const ang = base + side * (J.mode === 'out' ? 1.25 : 0.55 + flank * 0.4), rad = J.mode === 'out' ? 24 : 15 + Math.sin(T * 1.1 + d.ph) * 3;
        tx = goal[0] + Math.sin(ang) * rad; tz = goal[1] + Math.cos(ang) * rad; speed = J.mode === 'out' ? 11 : 6.5;
      }
      const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
      const moving = speed > 0 && dist > 0.35;
      if (moving) { const s = Math.min(dist, speed * dt); d.x += dx / dist * s; d.z += dz / dist * s; d.a = angLerp(d.a, Math.atan2(dx, dz), Math.min(1, dt * 6)); }
      d.run += ((moving ? Math.min(1, speed / 9) : 0) - d.run) * Math.min(1, dt * 4);
      d.lie += ((!moving && J.mode === 'rest' ? 1 : 0) - d.lie) * Math.min(1, dt * 1.5);
      const U = d.m.userData, gait = T * (6 + d.run * 9) + d.ph;
      d.m.position.set(d.x, heightAt(d.x, d.z) + Math.abs(Math.sin(gait)) * 0.12 * d.run, d.z); d.m.rotation.y = d.a;
      U.body.position.y = -0.36 * d.lie; U.body.rotation.x = Math.sin(gait * 2) * 0.06 * d.run;
      // Lying down: forepaws stretched out in front, hind legs folded under, tail flat on the ground.
      U.legs.forEach((l, k) => { const run = Math.sin(gait + (k < 2 ? 0 : Math.PI) + (k % 2) * 0.5) * 0.85 * d.run; l.rotation.x = run * (1 - d.lie) + (k < 2 ? -1.45 : 1.2) * d.lie; l.scale.y = 1 - (k < 2 ? 0.2 : 0.55) * d.lie; });
      U.tail.rotation.x = -0.45 * d.lie;
      U.head.rotation.x = d.lie * 0.25 + (J.mode === 'work' ? 0.3 : 0);
      U.head.rotation.y = d.lie > 0.5 ? Math.sin(T * 0.4 + d.ph) * 0.4 : 0;
      U.tail.rotation.y = Math.sin(T * (d.lie > 0.5 ? 3 : 10) + d.ph) * (d.lie > 0.5 ? 0.25 : 0.5);
    }
  },

  // ---------- Something on the road ----------
  makeBus() {
    const g = new THREE.Group(), paint = this.mat('#e9dfc5', { roughness: 0.5, metalness: 0.2 }), band = this.mat('#2f4a3a'), glass = this.M.vglass;
    this.part(new THREE.BoxGeometry(2.4, 2.3, 8.8), paint, 0, 1.75, 0, g);
    this.part(new THREE.BoxGeometry(2.42, 0.25, 8.82), band, 0, 1.05, 0, g, { cast: false });
    for (const s of [-1, 1]) this.part(new THREE.BoxGeometry(0.04, 0.75, 7.2), glass, s * 1.215, 2.35, 0.4, g, { cast: false });
    this.part(new THREE.BoxGeometry(2.2, 0.9, 0.05), glass, 0, 2.3, -4.42, g, { cast: false });
    this.part(new THREE.BoxGeometry(2.3, 0.5, 0.15), this.M.dark, 0, 0.75, -4.45, g);
    for (const a of [-2.9, 2.6]) for (const s of [-1, 1]) this.wheel(0.5, 0.4, g, s * 1.05, 0.5, a);
    return g;
  },
  buildPassers() {
    const cols = ['#7b8a91', '#a93c2e', '#e3e0d6', '#4a5a44', '#c7b48a'];
    this.passUtes = cols.map(c => { const u = this.makeUte(c); u.visible = false; this.scene.add(u); return u; });
    this.passBus = this.makeBus(); this.passBus.visible = false; this.scene.add(this.passBus);
    this.passer = null; this.passWait = 20 + Math.random() * 40;
    const [kx, kz] = SITES.causeway; this._cwBed = Math.min(heightAt(kx, kz), heightAt(kx - 6, kz), heightAt(kx + 6, kz)) + 1.05;
    this._bridgeY = heightAt(...BRIDGE) + 0.9 + 0.25;
  },
  roadY(x, z) {
    if (Math.abs(x - BRIDGE[0]) < 5 && Math.abs(z - BRIDGE[1]) < 10) return this._bridgeY;
    const [kx, kz] = SITES.causeway; if (Math.hypot(x - kx, z - kz) < 15) return Math.max(heightAt(x, z), this._cwBed);
    return heightAt(x, z) + 0.05;
  },
  crossingOpen() { return !this.sites || this.sites.crossing.repaired.visible; },
  updatePassers(dt) {
    if (!this.passUtes) return;
    let P = this.passer;
    if (!P) {
      this.passWait -= dt;
      if (this.passWait > 0 || this.anim || this.walkState) return;
      const open = this.crossingOpen(), story = false;
      const bus = story && open && Math.random() < 0.35;
      const through = open && (bus || Math.random() < 0.7);
      const path = through ? THROUGH : CALL;
      const m = bus ? this.passBus : this.passUtes[Math.floor(Math.random() * this.passUtes.length)];
      P = this.passer = { m, path, L: pathLen(path), d: 0, dir: through && !bus && Math.random() < 0.5 ? -1 : 1, through, wait: through ? 0 : 14 + Math.random() * 10, sp: bus ? 11 : 15, a: 0, v: 0, bus };
      if (P.dir < 0) P.d = P.L;
      m.visible = true; P.a = along(path, P.d)[2];
    }
    // Slow for the bridge, the causeway and the house; stop at the house when calling in.
    const [x, z] = along(P.path, P.d), nearHouse = Math.hypot(x - 2, z - 36) < 28, slow = Math.abs(z - BRIDGE[1]) < 22 && Math.abs(x) < 12 || Math.hypot(x - SITES.causeway[0], z - SITES.causeway[1]) < 26 || nearHouse;
    const atEnd = !P.through && P.dir > 0 && P.d >= P.L - 0.1;
    const target = atEnd && P.wait > 0 ? 0 : P.sp * (slow ? 0.45 : 1);
    P.v += (target - P.v) * Math.min(1, dt * 1.2);
    if (atEnd && P.v < 0.5) { P.wait -= dt; if (P.wait <= 0 && !P.honked) { P.honked = 1; this.onToot && this.onToot(); } if (P.wait <= -1.5) { P.dir = -1; P.v = 2; } }
    P.d = Math.max(0, Math.min(P.L, P.d + P.v * P.dir * dt));
    const [px, pz, ang] = along(P.path, P.d);
    const heading = ang + (P.dir > 0 ? Math.PI : 0);
    P.a = angLerp(P.a, heading, Math.min(1, dt * 3));
    P.m.position.set(px, this.roadY(px, pz), pz); P.m.rotation.y = P.a;
    // Dust off the gravel when it is dry; none on a wet road or on the bridge.
    const dry = Math.max(0, Math.min(1, (this.dryness || 0) * 1.4 + (this.arid - 0.4))) * (this.rain > 0.1 ? 0 : 1);
    if (P.v > 4 && dry > 0.1 && !(Math.abs(pz - BRIDGE[1]) < 10 && Math.abs(px) < 6) && Math.random() < dry * 0.7) {
      const back = new THREE.Vector3(0, 0, P.bus ? 5 : 3.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), P.a);
      this.emitDust(px + back.x, this.roadY(px, pz) + 0.8, pz + back.z, dt, 1);
    }
    this.passerAt = [px, pz, P.v];
    if ((P.dir > 0 && P.d >= P.L && P.through) || (P.dir < 0 && P.d <= 0)) { P.m.visible = false; this.passer = null; this.passerAt = null; this.passWait = 60 + Math.random() * 90; }
  },
};
