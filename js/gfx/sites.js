// The two shared places in the story: the ridge fire trail along the northern boundary (shared with the Pappas place)
// and the Carrow Road crossing over the creek on the track west. Each has a damaged look and a repaired look,
// switched by setSites() from the story's district state. Also the Pappas house and the empty Carrow place.
import * as THREE from 'three';
import { rng } from './shaderlib.js';
import { heightAt, lerp, distPoly, CREEK, FIRE_TRAIL, CROSSING_TRACK } from './layout.js';
import { gumGeometry } from './trees.js';
import { hipRoof, gableRoof, mBox } from './buildings.js';
import * as TX from './textures.js';

// The fire trail runs east-west just north of the top paddocks; the crossing track runs west across the creek.
export { FIRE_TRAIL, CROSSING_TRACK };
export const SITES = {
  culvert: [-120, -203], fallenTree: [40, -203], junction: [-55, -201], gusShed: [150, -300], gusHouse: [178, -318],
  causeway: [-197, 76], carrowHouse: [-338, 104], gauge: [-188, 70],
};

export const SiteMethods = {
  buildSites() {
    const r = rng(2718), M = {
      concrete: this.mat('#a39d92', { roughness: 0.95 }), broken: this.mat('#8d877c', { roughness: 0.95 }), char: this.mat('#1d1a17', { roughness: 1 }),
      ash: this.mat('#4a4540', { roughness: 1 }), pipe: this.mat('#8f938d', { roughness: 0.6, metalness: 0.4 }), post: this.mat('#5c4a3a'), white: this.mat('#e3ded2'), red: this.mat('#9a3b2c'),
      debris: this.mat('#6b5a46', { roughness: 1 }), wall: this.mat('#d8cfbd'), iron: new THREE.MeshStandardMaterial({ color: '#a7adab', map: TX.corrugation(), roughness: 0.55, metalness: 0.45 }),
      rust: new THREE.MeshStandardMaterial({ color: '#7e4a32', map: TX.corrugation(), roughness: 0.85, metalness: 0.25 }),
    };
    M.iron.map.repeat.set(0.6, 0.6); M.rust.map.repeat.set(0.6, 0.6);
    const G = name => { const g = new THREE.Group(); g.name = name; this.scene.add(g); return g; };
    const put = (geo, mat, x, y, z, g, o = {}) => this.add(geo, 0, x, heightAt(x, z) + y, z, { material: mat, rx: o.rx, ry: o.ry, rz: o.rz, cast: o.cast }, g);
    this.sites = { trail: { blocked: G('trail-blocked'), patched: G('trail-patched'), repaired: G('trail-repaired') }, crossing: { undercut: G('crossing-undercut'), repaired: G('crossing-repaired') } };
    const T = this.sites.trail, C = this.sites.crossing;

    // The trail itself: a graded firebreak, burnt along its northern side.
    this.trailRibbon = this.ribbon(FIRE_TRAIL, 5.5, '#8a6a4e', 0.11, 4);
    this.trailGraded = this.ribbon(FIRE_TRAIL, 6, '#a88a66', 0.13, 4); this.trailGraded.visible = false;
    // Burnt posts and blackened stumps along the boundary.
    for (let i = 0; i < 46; i++) { const t = i / 45, k = Math.min(FIRE_TRAIL.length - 2, Math.floor(t * (FIRE_TRAIL.length - 1))), f = t * (FIRE_TRAIL.length - 1) - k; const [ax, az] = FIRE_TRAIL[k], [bx, bz] = FIRE_TRAIL[k + 1]; const x = lerp(ax, bx, f), z = lerp(az, bz, f) - 4.5; put(new THREE.CylinderGeometry(0.09, 0.11, 1.2 - r() * 0.5, 5), M.char, x, 0.5, z, this.scene, { rz: (r() - 0.5) * 0.3 }); }
    // Fallen, blackened tree across the trail.
    const [fx, fz] = SITES.fallenTree, log = new THREE.CylinderGeometry(0.45, 0.7, 14, 7); log.rotateZ(Math.PI / 2);
    put(log, M.char, fx, 0.55, fz, T.blocked, { ry: 0.35 });
    for (const [dx, dz, rz] of [[-5, 1.5, 0.6], [3, -1.2, -0.5], [6, 2, 0.9]]) put(new THREE.CylinderGeometry(0.12, 0.2, 3.5, 5), M.char, fx + dx, 0.8, fz + dz, T.blocked, { rz, ry: r() * 3 });
    const stump = new THREE.CylinderGeometry(0.75, 0.9, 2.6, 7); put(stump, M.char, fx - 7.5, 1.3, fz - 4, this.scene);
    // Patched: the log cut and pushed aside.
    for (const k of [0, 1, 2]) { const s = new THREE.CylinderGeometry(0.5, 0.62, 3.2, 7); s.rotateZ(Math.PI / 2); put(s, M.char, fx - 4 + k * 3.6, 0.55, fz - 7.5 - k * 0.6, T.patched, { ry: 0.2 + k * 0.4 }); }
    // The culvert: washed out (a gully across the trail, the pipe exposed and broken), or rebuilt with headwalls.
    const [cx, cz] = SITES.culvert;
    put(new THREE.CylinderGeometry(4.5, 5.5, 0.4, 14), M.ash, cx, -0.05, cz, T.blocked, { cast: false });
    put(new THREE.CylinderGeometry(0.55, 0.55, 3, 10, 1, true), M.pipe, cx - 1, 0.1, cz + 2.4, T.blocked, { rx: Math.PI / 2, rz: 0.3 });
    put(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 10, 1, true), M.pipe, cx + 1.4, -0.1, cz - 2.2, T.blocked, { rx: Math.PI / 2 - 0.4 });
    for (let k = 0; k < 7; k++) put(new THREE.BoxGeometry(0.9 + r(), 0.35, 0.7 + r() * 0.6), M.broken, cx + (r() - 0.5) * 8, 0.1, cz + (r() - 0.5) * 6, T.blocked, { ry: r() * 3, rz: (r() - 0.5) * 0.5 });
    for (const g of [T.patched]) { put(new THREE.CylinderGeometry(4.2, 5, 0.3, 14), M.ash, cx, -0.02, cz, g, { cast: false }); put(new THREE.BoxGeometry(6, 0.5, 3), M.debris, cx, 0.2, cz, g); }
    for (const s of [-1, 1]) { put(new THREE.BoxGeometry(3.4, 1.1, 0.4), M.concrete, cx, 0.4, cz + s * 3.5, T.repaired); put(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 12), M.pipe, cx, 0.35, cz + s * 3.8, T.repaired, { rx: Math.PI / 2 }); }
    for (const s of [-1, 1]) for (const d of [-1.6, 1.6]) put(new THREE.BoxGeometry(0.15, 1, 0.15), M.white, cx + d, 0.5, cz + s * 3.1, T.repaired);
    // A new trail sign and a water tank for the brigade when it's done.
    put(new THREE.BoxGeometry(0.12, 2.2, 0.12), M.post, -60, 1.1, -195, T.repaired); put(new THREE.BoxGeometry(1.4, 0.5, 0.05), M.red, -60, 2.1, -195, T.repaired);
    put(new THREE.CylinderGeometry(1.8, 1.8, 2.6, 16), M.iron, 205, 1.3, -210, T.repaired);

    // The creek crossing: a concrete causeway undercut by the flood, slabs tilted, debris in the fence.
    const [kx, kz] = SITES.causeway, bed = Math.min(heightAt(kx, kz), heightAt(kx - 6, kz), heightAt(kx + 6, kz));
    this.crossingTrack = this.ribbon(CROSSING_TRACK, 3.8, '#8f6f52', 0.1, 4);
    const slab = (x, y, rz, ry, g, mat = M.concrete) => this.add(new THREE.BoxGeometry(5.5, 0.45, 6), 0, x, y, kz, { material: mat, rz, ry }, g);
    for (const [i, rz] of [[-2, 0.02], [-1, 0.18], [0, -0.32], [1, 0.12], [2, 0.03]]) slab(kx + i * 5.4, bed + 0.6 - Math.abs(rz) * 2, rz, (r() - 0.5) * 0.15, C.undercut, i === 0 ? M.broken : M.concrete);
    for (let i = -2; i <= 2; i++) slab(kx + i * 5.4, bed + 0.75, 0, 0, C.repaired);
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) this.add(new THREE.BoxGeometry(0.14, 0.9, 0.14), 0, kx + i * 5.4, bed + 1.4, kz + s * 3.2, { material: M.white }, C.repaired);
    // Flood debris caught in the fence downstream, and a leaning depth gauge.
    for (let k = 0; k < 14; k++) this.add(new THREE.CylinderGeometry(0.08, 0.14, 2 + r() * 2.5, 5), 0, kx + (r() - 0.5) * 12, bed + 0.8 + r() * 0.6, kz - 7 - r() * 2, { material: M.debris, rz: Math.PI / 2 + (r() - 0.5) * 0.8, ry: r() * 3 }, C.undercut);
    const [gx, gz] = SITES.gauge; put(new THREE.BoxGeometry(0.22, 3, 0.08), M.white, gx, 1.3, gz, this.scene, { rz: 0.12 });
    for (let k = 0; k < 6; k++) put(new THREE.BoxGeometry(0.24, 0.06, 0.1), M.red, gx + 0.02 + k * 0.03, 0.4 + k * 0.45, gz, this.scene, { rz: 0.12 });

    // The Pappas place to the north-east: the house came through; the shearing shed did not.
    const home = (x, z, ry, burnt) => {
      const g = new THREE.Group(); g.position.set(x, heightAt(x, z), z); g.rotation.y = ry; this.scene.add(g);
      this.add(mBox(11, 3.4, 8.5), 0, 0, 1.7, 0, { material: M.wall }, g); this.add(hipRoof(11, 8.5, 2.3), 0, 0, 3.4, 0, { material: M.iron }, g);
      this.add(new THREE.BoxGeometry(11.6, 0.07, 2.4), 0, 0, 2.8, 5.4, { material: M.iron, rx: 0.12 }, g);
      for (const px of [-5.2, -1.7, 1.7, 5.2]) this.add(new THREE.CylinderGeometry(0.09, 0.1, 2.7, 6), 0, px, 1.35, 6.4, { material: M.white }, g);
      this.add(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 14), 0, 7.5, 1.2, -2, { material: M.iron }, g);
      if (burnt) { const s = new THREE.Group(); s.position.set(-20, 0, -8); g.add(s); for (const [px, pz] of [[-5, -3], [5, -3], [-5, 3], [5, 3], [0, -3], [0, 3]]) this.add(new THREE.CylinderGeometry(0.14, 0.16, 5 - r() * 1.5, 6), 0, px, 2.4, pz, { material: M.char, rz: (r() - 0.5) * 0.3 }, s); for (const [px, rz] of [[-2, 0.5], [2.5, -0.3], [0, 0.1]]) this.add(new THREE.BoxGeometry(4, 0.05, 2), 0, px, 0.5, (r() - 0.5) * 3, { material: M.rust, rz, ry: r() * 2 }, s); this.add(new THREE.CylinderGeometry(4, 5, 0.3, 12), 0, 0, 0.05, 0, { material: M.ash, cast: false }, s); }
      return g;
    };
    home(...SITES.gusHouse, 2.6, true);
    home(...SITES.carrowHouse, -1.2, false);
    for (const [x, z] of [[190, -330], [166, -336], [-350, 112], [-326, 120], [-344, 88]]) { const t = gumGeometry(Math.floor(x * 7 + z), 'box', 1), w = new THREE.Mesh(t.wood, this.treeMat.wood), l = new THREE.Mesh(t.leaves, this.treeMat.leaves); for (const m of [w, l]) { m.position.set(x, heightAt(x, z) - 0.3, z); m.castShadow = true; this.scene.add(m); } l.customDepthMaterial = this.treeMat.depth; }
    this.setSites({ trail: 'blocked', crossing: 'undercut' });
  },
  setSites({ trail, crossing } = {}) {
    if (!this.sites) return;
    const T = this.sites.trail, C = this.sites.crossing;
    if (trail) { T.blocked.visible = trail === 'blocked'; T.patched.visible = trail === 'patched'; T.repaired.visible = trail === 'repaired'; this.trailGraded.visible = trail === 'repaired'; this.trailRibbon.visible = trail !== 'repaired'; }
    if (crossing) { C.undercut.visible = crossing !== 'repaired'; C.repaired.visible = crossing === 'repaired'; }
  },
};
