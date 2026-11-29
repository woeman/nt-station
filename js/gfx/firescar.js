// The January fire's scar along the northern boundary, for story mode. The story text has the player walking a
// trail of charcoal posts through burnt country, so the country there has to look burnt: black and ash-grey
// ground, trees with their crowns burnt off, grass and saltbush burnt to stubs, standing dead trunks, ash beds
// and burnt boundary fence. Then, month by month, regrowth: green shoots through the ash, epicormic leaf along
// the trunks, tussocks coming back. A second fire over the trail in December burns it all again.
//
// The shape is scarAt() in layout.js (the terrain shader in ground.js draws the same shape). Classic mode never
// shows any of it: setFireScar(null) puts every plant back exactly as it was built.
// Presentation only; nothing here touches the simulation.
import * as THREE from 'three';
import { rng, WU } from './shaderlib.js';
import { heightAt, lerp, scarAt, trailZ, distPoly, nearRoad, inAnyPad, FIRE_TRAIL } from './layout.js';
import { SITES } from './sites.js';
import { RUINS, NORTH_TRACK } from './outback.js';
import { gumGeometry } from './trees.js';
import { tintGeo } from './ground.js';

const CHAR = new THREE.Color(0.13, 0.115, 0.1), SCORCH = new THREE.Color(0.62, 0.38, 0.2), FRESH = new THREE.Color(0.86, 1.12, 0.72), WHITE = new THREE.Color(1, 1, 1);

// How burnt the scar looks `age` months after the fire, in a given month of the year (0 = January).
// char: how black the ground and plants still are. regrow: how far the green has come back.
export function scarLook(age, month) {
  if (age == null || age < 0) return null;
  const char = Math.max(0.12, Math.exp(-age / 10));
  // Regrowth comes with the autumn break and the cool months; summer dries the new growth back a little.
  const season = [0.55, 0.5, 0.6, 0.8, 0.95, 1, 1, 1, 1, 0.9, 0.75, 0.6][month] ?? 0.8;
  const regrow = Math.min(1, Math.max(0, (age - 1.5) / 11)) * season;
  return { char, regrow };
}

export const FireScarMethods = {
  // Keep the scar's own pieces off the tracks, the paddocks, the Pappas house and the old Henderson place.
  scarClear(x, z) {
    return nearRoad(x, z, 6) || inAnyPad(x, z, 2) || distPoly(x, z, NORTH_TRACK) < 6 || Object.values(SITES).some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 16) || Object.values(RUINS).some(([rx, rz]) => Math.hypot(x - rx, z - rz) < 24);
  },
  // Called once the world is built: finds every plant, log and post in the burnt country and remembers how it
  // was, then builds the scar's own pieces (standing dead trees, ash beds, burnt fence).
  buildFireScar() {
    const hits = [], m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    this.scene.traverse(o => {
      if (!o.isInstancedMesh || o.userData.noScar) return;
      const kind = o.userData.scar || (o.material === this.treeMat?.wood ? 'wood' : o.material === this.treeMat?.leaves ? 'leaves' : null);
      if (!kind) return;
      const list = [];
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m4); m4.decompose(p, q, s);
        const k = scarAt(p.x, p.z); if (k < 0.08) continue;
        if (Math.hypot(p.x - RUINS.homestead[0], p.z - RUINS.homestead[1]) < 22) continue; // the Hendersons' pepper tree is still green
        const c = new THREE.Color(1, 1, 1); if (o.instanceColor) o.getColorAt(i, c);
        list.push({ i, k, m: m4.clone(), c });
      }
      if (!list.length) return;
      if (!o.instanceColor) { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.count * 3).fill(1), 3); }
      hits.push({ o, kind, list });
    });
    this.scarHits = hits;

    const r = rng(1901), G = new THREE.Group(); G.name = 'fire-scar'; G.visible = false; this.scene.add(G); this.scarGroup = G;
    const charMat = this.mat('#1c1916', { roughness: 1 }), ashMat = this.mat('#5a5550', { roughness: 1 }), wireMat = this.lineMat(0x2a2622, 0.7);
    // Standing dead trees: the trunks and main limbs left after the crown burnt, black to head height and
    // grey above. Mostly north of the trail, where the fire ran hottest.
    const stagGeos = [gumGeometry(7 * 131 + 3, 'stag'), gumGeometry(7 * 131 + 11, 'stag'), gumGeometry(4 * 131 + 5, 'stag')].map(g => {
      const w = g.wood.clone(), pos = w.attributes.position, col = w.attributes.color;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), t = Math.min(1, Math.max(0, (y - 3) / 6)), sp = (Math.sin(y * 3.1 + pos.getX(i) * 5) * 0.5 + 0.5) * 0.08; col.setXYZ(i, lerp(0.07, col.getX(i) * 0.38, t) + sp, lerp(0.06, col.getY(i) * 0.36, t) + sp, lerp(0.055, col.getZ(i) * 0.34, t) + sp); }
      return w;
    });
    const stags = [];
    for (let tries = 0; stags.length < (this.low ? 55 : 110) && tries < 4000; tries++) {
      const x = -300 + r() * 600, z = trailZ(x) - 10 - Math.pow(r(), 0.8) * 210 + (r() < 0.12 ? 30 : 0);
      if (scarAt(x, z) < 0.55 || Math.abs(z - trailZ(x)) < 9 || this.scarClear(x, z)) continue;
      stags.push([x, z, 0.7 + r() * 0.6, Math.floor(r() * stagGeos.length)]);
    }
    const up = new THREE.Vector3(0, 1, 0);
    stagGeos.forEach((g, gi) => {
      const b = stags.filter(t => t[3] === gi); if (!b.length) return;
      const im = new THREE.InstancedMesh(g, this.treeMat.wood, b.length); im.userData.noScar = true;
      b.forEach(([x, z, sc], i) => { q.setFromAxisAngle(up, r() * 6.28); m4.compose(p.set(x, heightAt(x, z) - 0.3, z), q, s.set(sc, sc * (0.85 + r() * 0.3), sc)); im.setMatrixAt(i, m4); im.setColorAt(i, new THREE.Color(0.2, 0.185, 0.17).multiplyScalar(0.8 + r() * 0.5)); });
      im.castShadow = !this.low; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im);
    });
    // Epicormic regrowth: tufts of new leaf sprouting straight out of the black trunks once the rain comes.
    const tuft = new THREE.IcosahedronGeometry(0.55, 0), tufts = [];
    for (const [x, z, sc] of stags) for (let k = 0, n = 3 + Math.floor(r() * 4); k < n; k++) tufts.push([x + (r() - 0.5) * 0.9 * sc, 0.8 + r() * 5.5 * sc, z + (r() - 0.5) * 0.9 * sc, 0.6 + r() * 0.8, r() * 6]);
    this.scarTufts = new THREE.InstancedMesh(tintGeo(tuft, '#6f8a45'), this.mat('#ffffff', { roughness: 0.9, vertexColors: true }), tufts.length);
    this.scarTufts.userData.noScar = true; this.scarTufts.userData.tufts = tufts;
    tufts.forEach(([x, y, z, sc, a], i) => { m4.compose(p.set(x, heightAt(x, z) + y, z), q.setFromAxisAngle(up, a), s.setScalar(sc)); this.scarTufts.setMatrixAt(i, m4); });
    G.add(this.scarTufts);
    // Ash beds where logs and stumps burnt out, and blackened stumps.
    const ashBed = new THREE.CircleGeometry(1, 9); ashBed.rotateX(-Math.PI / 2);
    const beds = [], stumps = [];
    for (let tries = 0; beds.length < 100 && tries < 3000; tries++) { const x = -290 + r() * 580, z = trailZ(x) + 14 - r() * 225; if (scarAt(x, z) > 0.6 && Math.abs(z - trailZ(x)) > 6 && !this.scarClear(x, z)) beds.push([x, z, 1.2 + r() * 2.6]); }
    for (let tries = 0; stumps.length < 90 && tries < 3000; tries++) { const x = -290 + r() * 580, z = trailZ(x) + 14 - r() * 225; if (scarAt(x, z) > 0.5 && Math.abs(z - trailZ(x)) > 6 && !this.scarClear(x, z)) stumps.push([x, z, 0.5 + r() * 0.7]); }
    const bedIm = new THREE.InstancedMesh(ashBed, ashMat, beds.length); bedIm.userData.noScar = true;
    beds.forEach(([x, z, sc], i) => { m4.compose(p.set(x, heightAt(x, z) + 0.06, z), q.setFromAxisAngle(up, r() * 6), s.set(sc, 1, sc * (0.6 + r() * 0.5))); bedIm.setMatrixAt(i, m4); });
    bedIm.receiveShadow = true; G.add(bedIm); this.scarBeds = bedIm;
    const stumpGeo = new THREE.CylinderGeometry(0.32, 0.45, 1, 6); stumpGeo.translate(0, 0.5, 0);
    const stIm = new THREE.InstancedMesh(stumpGeo, charMat, stumps.length); stIm.userData.noScar = true;
    stumps.forEach(([x, z, sc], i) => { m4.compose(p.set(x, heightAt(x, z) - 0.1, z), q.setFromAxisAngle(up, r() * 6), s.set(sc * 1.4, sc * (0.6 + r() * 1.6), sc * 1.4)); stIm.setMatrixAt(i, m4); });
    stIm.castShadow = !this.low; G.add(stIm);
    // The burnt boundary fence: the charcoal posts already stand along the north side of the trail (gfx/sites.js);
    // here the wire, slack and sagging between them, and the odd post burnt through and lying down.
    const wire = [];
    for (let i = 0; i < 45; i++) {
      const at = t => { const k = Math.min(FIRE_TRAIL.length - 2, Math.floor(t * (FIRE_TRAIL.length - 1))), f = t * (FIRE_TRAIL.length - 1) - k; const [ax, az] = FIRE_TRAIL[k], [bx, bz] = FIRE_TRAIL[k + 1]; return [lerp(ax, bx, f), lerp(az, bz, f) - 4.5]; };
      const [ax, az] = at(i / 45), [bx, bz] = at((i + 1) / 45), mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (r() < 0.15) continue; // a span with the wire gone altogether
      for (const hh of [0.35, 0.7]) { const sag = 0.25 + r() * 0.35; wire.push(ax, heightAt(ax, az) + hh, az, mx, heightAt(mx, mz) + Math.max(0.05, hh - sag), mz, mx, heightAt(mx, mz) + Math.max(0.05, hh - sag), mz, bx, heightAt(bx, bz) + hh, bz); }
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); G.add(new THREE.LineSegments(wg, wireMat));
    const fallen = new THREE.CylinderGeometry(0.09, 0.11, 1.3, 5); fallen.rotateZ(Math.PI / 2);
    const fl = []; for (let i = 0; i < 14; i++) { const x = -220 + r() * 460, z = trailZ(x) - 5 - r() * 1.5; fl.push([x, z]); }
    const flIm = new THREE.InstancedMesh(fallen, charMat, fl.length); flIm.userData.noScar = true;
    fl.forEach(([x, z], i) => { m4.compose(p.set(x, heightAt(x, z) + 0.08, z), q.setFromAxisAngle(up, r() * 6), s.setScalar(1)); flIm.setMatrixAt(i, m4); }); G.add(flIm);
    this.scarState = null;
  },

  // look: { char, regrow } from scarLook(), or null for no scar at all (classic mode, or long recovered).
  setFireScar(look) {
    if (!this.scarHits) return;
    const key = look ? look.char.toFixed(3) + '/' + look.regrow.toFixed(3) : 'off';
    if (key === this.scarState) return; this.scarState = key;
    const on = !!look, ch = on ? look.char : 0, rg = on ? look.regrow : 0;
    WU.uScar.value = ch; WU.uRegrow.value = rg;
    this.scarGroup.visible = on; this.scarBeds.visible = ch > 0.35; // the ash blows away and grows over
    const m4 = new THREE.Matrix4(), S4 = new THREE.Matrix4(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), c = new THREE.Color(), ctr = new THREE.Vector3();
    for (const { o, kind, list } of this.scarHits) {
      if (kind === 'leaves') { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); o.geometry.boundingBox.getCenter(ctr); T1.makeTranslation(ctr.x, ctr.y, ctr.z); T2.makeTranslation(-ctr.x, -ctr.y, -ctr.z); }
      for (const h of list) {
        const k = on ? Math.min(1, h.k * 1.15) : 0;
        c.copy(h.c); m4.copy(h.m);
        if (k > 0) {
          if (kind === 'wood' || kind === 'log' || kind === 'post') {
            // Bark blackened; the stain weathers a little as the months pass.
            c.lerp(CHAR, k * (0.55 + 0.4 * Math.min(1, ch * 1.4)));
          } else if (kind === 'leaves') {
            // The crown burnt off: a few scorched leaves left, then a fresh flush of epicormic leaf.
            const sc = lerp(1, 0.1 + 0.5 * rg, k);
            S4.makeScale(sc, sc, sc); m4.multiply(T1).multiply(S4).multiply(T2);
            c.lerp(rg > 0.25 ? FRESH : SCORCH, k * (rg > 0.25 ? Math.min(1, rg) * 0.7 : 0.85));
          } else if (kind === 'grass') {
            // Burnt to black stubs, then coming back from the base.
            const sy = lerp(1, 0.12 + 0.88 * rg, k), sx = lerp(1, 0.55 + 0.45 * rg, k);
            S4.makeScale(sx, sy, sx); m4.multiply(S4);
            c.lerp(rg > 0.3 ? FRESH : CHAR, k * (rg > 0.3 ? rg * 0.5 : 0.8));
          }
        }
        o.setMatrixAt(h.i, m4); o.setColorAt(h.i, c);
      }
      o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    // The epicormic tufts on the dead trunks grow with the regrowth.
    const T = this.scarTufts, tf = T.userData.tufts, p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    const g = Math.max(0, (rg - 0.12) / 0.88), up = new THREE.Vector3(0, 1, 0);
    tf.forEach(([x, y, z, sc, a], i) => { m4.compose(p.set(x, heightAt(x, z) + y, z), q.setFromAxisAngle(up, a), s.setScalar(Math.max(0.0001, sc * g))); T.setMatrixAt(i, m4); });
    T.visible = rg > 0.12; T.instanceMatrix.needsUpdate = true;
  },
};
