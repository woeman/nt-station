// The edge country past the northern boundary: saltbush and bluebush plain, scattered mulga and dead timber,
// a red track running north, and what is left of the neighbours who walked off: an empty homestead with a
// stopped windmill and silvered yards, and a soldier-settler hut fallen in. Built once; its colours follow
// the world's aridity (uArid), so a wet run greens the saltbush and a dry one bleaches it.
import * as THREE from 'three';
import { rng, patch } from './shaderlib.js';
import { CREEK, outbackAt, heightAt, distPoly, lerp } from './layout.js';
import { mergeGeos, tintGeo } from './ground.js';
import { gumGeometry } from './trees.js';
import { hipRoof, gableRoof, mBox, bakeStatic, bakeLoose } from './buildings.js';
import * as TX from './textures.js';
import { SITES, FIRE_TRAIL } from './sites.js';

// The track north, from between Top Hill and Windmill paddocks out past the abandoned place.
export const NORTH_TRACK = [[-50, -47], [-51, -110], [-52, -176], [-60, -250], [-72, -330], [-95, -430], [-140, -560], [-190, -720], [-260, -950], [-330, -1180]];
// Where the ruins stand.
export const RUINS = { homestead: [-30, -352], windmill: [-8, -334], yards: [-52, -384], hut: [260, -470] };

// A low, lumpy saltbush: a few flattened blobs, about 1 m tall.
function saltbushGeo(seed) {
  const r = rng(seed), parts = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.IcosahedronGeometry(0.55 + r() * 0.25, 1), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const s = 1 + (Math.sin(p.getX(k) * 9 + p.getZ(k) * 7 + seed) * 0.18); p.setXYZ(k, p.getX(k) * s, Math.max(-0.1, p.getY(k) * 0.62 * s), p.getZ(k) * s); }
    g.translate((r() - 0.5) * 0.9, 0.32 + r() * 0.15, (r() - 0.5) * 0.9); g.computeVertexNormals();
    parts.push(tintGeo(g, i === 1 ? '#a3ab98' : '#8e9886'));
  }
  return mergeGeos(parts);
}

export const OutbackMethods = {
  buildOutback() {
    const r = rng(5150), low = this.low, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    this.outbackMats = [];
    const onFarm = (x, z) => Math.abs(x) < 250 && z > -240 && z < 270;
    const nearRuin = (x, z, pad) => Object.values(RUINS).some(([rx, rz]) => Math.hypot(x - rx, z - rz) < pad) || Object.values(SITES).some(([rx, rz]) => Math.hypot(x - rx, z - rz) < pad * 0.9) || distPoly(x, z, FIRE_TRAIL) < 7;
    const clearOf = (x, z, pad = 6) => !onFarm(x, z) && distPoly(x, z, NORTH_TRACK) > pad && distPoly(x, z, CREEK) > 10 && !nearRuin(x, z, 26);

    // The red track north.
    const trackMat = new THREE.MeshStandardMaterial({ color: '#94593d', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 });
    this.northTrack = this.ribbon(NORTH_TRACK, 4.2, 0, 0.1, 4, { material: trackMat });

    // Saltbush and bluebush, thick where the country is most open.
    const sbMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), {
      key: 'saltbush', fHead: 'uniform float uArid;',
      fColor: 'diffuseColor.rgb *= mix(vec3(0.86, 1.04, 0.84), vec3(1.06, 1.02, 0.96), uArid);',
    });
    const bushes = [], want = low ? 800 : 2400;
    for (let tries = 0; bushes.length < want && tries < want * 12; tries++) {
      const x = (r() - 0.5) * 2200, z = -180 - r() * 1000, ob = outbackAt(x, z);
      if (ob < 0.2 || r() > ob * (0.55 + 0.45 * Math.sin(x * 0.02 + z * 0.013) ** 2) || !clearOf(x, z, 4)) continue;
      bushes.push([x, z, 0.8 + r() * 0.9, r()]);
    }
    const sg = [saltbushGeo(1), saltbushGeo(2)];
    sg.forEach((g, k) => {
      const list = bushes.filter((_, i) => i % 2 === k), im = new THREE.InstancedMesh(g, sbMat, list.length); im.userData.scar = 'grass';
      list.forEach(([x, z, s, t], i) => { q.setFromAxisAngle(up, t * 6.28); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, sc.set(s * 1.2, s, s * 1.2)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setRGB(1, 1, 1).lerp(new THREE.Color(0.86, 0.94, 1.06), t > 0.7 ? 0.6 : 0).multiplyScalar(0.85 + t * 0.25)); });
      im.receiveShadow = true; im.castShadow = !low; this.scene.add(im); (this.saltbushMeshes ||= []).push(im);
    });

    // Scattered mulga in loose groves, and the grey stags of trees the droughts killed.
    const mulga = [], stags = [];
    for (let i = 0; i < (low ? 26 : 60); i++) {
      const cx = (r() - 0.5) * 2000, cz = -260 - r() * 900; if (outbackAt(cx, cz) < 0.35) continue;
      const n = 3 + Math.floor(r() * 7), rad = 14 + r() * 36;
      for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * rad * 2, z = cz + (r() - 0.5) * rad * 2; if (clearOf(x, z, 7)) mulga.push([x, z, 0.75 + r() * 0.6]); }
    }
    for (let i = 0; i < (low ? 14 : 36); i++) { const x = (r() - 0.5) * 1700, z = -250 - r() * 800; if (outbackAt(x, z) > 0.3 && clearOf(x, z, 8)) stags.push([x, z, 0.8 + r() * 0.5]); }
    const place = (geo, list, leafTint, shadow) => {
      if (!list.length) return;
      const mats = list.map(([x, z, s]) => { q.setFromAxisAngle(up, r() * 6.28); return m4.compose(v.set(x, heightAt(x, z) - 0.3, z), q, sc.set(s, s * (0.9 + r() * 0.2), s)).clone(); });
      const wood = new THREE.InstancedMesh(geo.wood, this.treeMat.wood, list.length); mats.forEach((mm, i) => wood.setMatrixAt(i, mm)); wood.castShadow = shadow; wood.receiveShadow = true; wood.computeBoundingSphere(); this.scene.add(wood);
      if (geo.leaves) {
        const lv = new THREE.InstancedMesh(geo.leaves, this.treeMat.leaves, list.length);
        mats.forEach((mm, i) => { lv.setMatrixAt(i, mm); lv.setColorAt(i, col.copy(leafTint).multiplyScalar(0.88 + r() * 0.2)); });
        lv.customDepthMaterial = this.treeMat.depth; lv.castShadow = shadow; lv.receiveShadow = true; lv.computeBoundingSphere(); this.scene.add(lv);
      }
    };
    const near = ([x, z]) => Math.hypot(x, z - 10) < 450, grey = new THREE.Color(0.78, 0.86, 0.8);
    const mg = gumGeometry(611, 'mulga'), mgFar = gumGeometry(617, 'mulga', 1), st = gumGeometry(907, 'stag', 1);
    place(mg, mulga.filter(near), grey, !low); place(mgFar, mulga.filter(s => !near(s)), grey, false); place(st, stags, grey, false);

    this.buildRuins(r);
    this.outbackCounts = { saltbush: bushes.length, mulga: mulga.length, stags: stags.length };
  },

  // The neighbours who walked off: an empty homestead, its stopped windmill and yards, and an older hut fallen in.
  buildRuins(r) {
    const M = {
      board: this.mat('#a59f92', { roughness: 0.95 }), boardDark: this.mat('#8a8479', { roughness: 0.95 }),
      rust: new THREE.MeshStandardMaterial({ color: '#8a5539', map: TX.corrugation(), roughness: 0.85, metalness: 0.25 }),
      iron: new THREE.MeshStandardMaterial({ color: '#8f938d', map: TX.corrugation(), roughness: 0.6, metalness: 0.45 }),
      dark: this.mat('#231f1c', { roughness: 1 }), brick: this.mat('#8a5a44', { roughness: 0.95 }), stone: this.mat('#8c7d6c', { roughness: 0.95 }),
      post: this.mat('#b3ad9f', { roughness: 0.95 }), steel: this.mat('#6f5a4a', { roughness: 0.7, metalness: 0.35 }),
    };
    M.rust.map.repeat.set(0.6, 0.6); M.iron.map.repeat.set(0.6, 0.6);
    const group = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, heightAt(x, z), z); g.rotation.y = ry; this.scene.add(g); return g; };
    const part = (geo, mat, x, y, z, g, o = {}) => this.add(geo, 0, x, y, z, { material: mat, rx: o.rx, ry: o.ry, rz: o.rz, cast: o.cast }, g);
    const from = this.scene.children.length;

    // The homestead, facing the track. Silvered weatherboards, a rusted hipped roof with sheets lifting, a sagging verandah.
    const [hx, hz] = RUINS.homestead, h = this.ruinHome = group(hx, hz, -Math.PI / 2 + 0.08);
    part(mBox(12, 3.4, 9), M.board, 0, 1.7, 0, h);
    part(hipRoof(12, 9, 2.4), M.rust, 0, 3.4, 0, h);
    for (const [x, z, rz, ry] of [[2.5, 2.6, -0.35, 0.2], [-3.2, -2.2, 0.28, -0.3]]) part(new THREE.BoxGeometry(2.6, 0.05, 0.9), M.rust, x, 4.3, z, h, { rz, ry });
    part(new THREE.BoxGeometry(2.4, 0.06, 1.1), M.rust, 7.6, 0.25, -3, h, { rz: 0.15, ry: 0.6 });
    const ver = part(new THREE.BoxGeometry(12.8, 0.07, 2.8), M.iron, 0, 2.75, 5.9, h, { rx: 0.16, rz: 0.07 }); ver.castShadow = true;
    for (const [x, rz, len] of [[-6, 0, 2.6], [-2, 0.04, 2.5], [6, 0.32, 2.2]]) part(new THREE.CylinderGeometry(0.1, 0.12, len, 6), M.post, x, len / 2, 7.1, h, { rz });
    part(new THREE.BoxGeometry(1.1, 2.2, 0.1), M.dark, 0, 1.1, 4.52, h);
    for (const x of [-3.6, 3.6]) { part(new THREE.BoxGeometry(1.3, 1.2, 0.1), M.dark, x, 1.9, 4.52, h); part(new THREE.BoxGeometry(1.5, 0.18, 0.06), M.boardDark, x, 1.9, 4.6, h, { rz: x > 0 ? 0.5 : -0.4 }); }
    part(new THREE.BoxGeometry(1.1, 5, 1.1), M.brick, -6.4, 2.5, -2, h);
    // Rusted tank slumped on its stand.
    part(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 5), M.boardDark, 7.5, 1.1, 2.4, h); part(new THREE.CylinderGeometry(0.12, 0.12, 2.0, 5), M.boardDark, 9.3, 1.0, 2.4, h, { rz: 0.2 });
    part(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 16), M.rust, 8.4, 3.1, 2.4, h, { rz: 0.22 });
    // A pepper tree still green by the back door.
    const pepper = gumGeometry(4242, 'box'), pm = new THREE.Mesh(pepper.wood, this.treeMat.wood), pl = new THREE.Mesh(pepper.leaves, this.treeMat.leaves);
    for (const m of [pm, pl]) { m.position.set(hx + 9, heightAt(hx + 9, hz - 10) - 0.3, hz - 10); m.scale.setScalar(0.75); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); }
    pl.customDepthMaterial = this.treeMat.depth;

    // The windmill: tower, a wheel with blades missing, the tail vane. It does not turn.
    const [wx, wz] = RUINS.windmill, w = group(wx, wz, 0.5), H = 11;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = new THREE.Vector3(sx * 1.4, 0, sz * 1.4), b = new THREE.Vector3(sx * 0.3, H, sz * 0.3), d = b.clone().sub(a), L = d.length();
      const leg = part(new THREE.CylinderGeometry(0.06, 0.08, L, 5), M.steel, (a.x + b.x) / 2, L / 2, (a.z + b.z) / 2, w); leg.quaternion.setFromUnitVectors(up(), d.normalize());
    }
    for (let k = 1; k < 5; k++) { const y = k * H / 5, s = lerp(1.4, 0.3, y / H) * 2; for (const ry of [0, Math.PI / 2]) part(new THREE.BoxGeometry(s, 0.06, 0.06), M.steel, 0, y, 0, w, { ry }); }
    const head = new THREE.Group(); head.position.set(0, H + 0.4, 0); head.rotation.y = 0.9; w.add(head);
    part(new THREE.BoxGeometry(0.5, 0.5, 1.2), M.steel, 0, 0, 0, head);
    const wheel = new THREE.Group(); wheel.position.set(0, 0, 0.8); wheel.rotation.z = 0.37; head.add(wheel);
    part(new THREE.TorusGeometry(1.9, 0.04, 4, 32), M.steel, 0, 0, 0, wheel, { cast: false });
    for (let i = 0; i < 16; i++) { if ([3, 4, 11].includes(i)) continue; const b = part(new THREE.BoxGeometry(0.42, 1.4, 0.03), M.iron, 0, 0, 0, wheel); b.rotation.order = 'ZYX'; b.rotation.z = i / 16 * Math.PI * 2; b.rotation.y = 0.45; b.position.set(Math.sin(-b.rotation.z) * 1.15, Math.cos(b.rotation.z) * 1.15, 0); }
    part(new THREE.BoxGeometry(0.05, 1.3, 2.2), M.rust, 0, 0.2, -2.3, head);
    part(new THREE.BoxGeometry(0.06, 0.06, 2.4), M.steel, 0, 0, -1.2, head);
    // The trough beside it, dry.
    part(new THREE.BoxGeometry(5, 0.7, 1), M.iron, 4.5, 0.35, -1.2, w);

    // Yards gone silver, rails down here and there.
    const [yx, yz] = RUINS.yards, y = group(yx, yz, 0.3);
    for (let i = 0; i <= 6; i++) for (const [ax, az, bx, bz] of [[-9, -6, 9, -6], [9, -6, 9, 6], [9, 6, -9, 6], [-9, 6, -9, -6]]) {
      const t = i / 6, x = lerp(ax, bx, t), z = lerp(az, bz, t), lean = r() < 0.2 ? (r() - 0.5) * 0.6 : (r() - 0.5) * 0.08;
      if (r() < 0.08) continue; part(new THREE.CylinderGeometry(0.11, 0.13, 1.7, 5), M.post, x, 0.85, z, y, { rz: lean });
      if (i < 6) for (const ry of [0.75, 1.3]) if (r() > 0.22) { const len = Math.hypot(bx - ax, bz - az) / 6; const rail = part(new THREE.BoxGeometry(len, 0.1, 0.06), M.post, x + (bx - ax) / 12, ry, z + (bz - az) / 12, y); rail.rotation.y = -Math.atan2(bz - az, bx - ax); if (r() < 0.15) { rail.rotation.z = 0.5; rail.position.y = 0.4; } }
    }

    // The soldier-settler hut: a stone chimney still standing, the iron fallen around it.
    const [ux, uz] = RUINS.hut, u = group(ux, uz, 1.1);
    part(new THREE.BoxGeometry(1.5, 3.4, 1.1), M.stone, 0, 1.7, -2, u);
    for (const [x, z, rx, rz, ry] of [[-1.5, 0, 0.1, 0.5, 0.2], [1.2, 0.6, -0.2, -0.35, -0.4], [0.2, 2, 0.05, 0.08, 1.2], [-2.6, 2.4, 0, 0.04, 0.3]]) part(new THREE.BoxGeometry(3, 0.05, 1.3), M.rust, x, 0.35 + Math.abs(rz), z, u, { rx, rz, ry });
    for (const [x, z, rz] of [[-2.2, -1.6, 0.1], [2.2, -1.6, -0.25], [2.2, 2, 0.6]]) part(new THREE.CylinderGeometry(0.09, 0.1, 2.3, 5), M.boardDark, x, 1.1, z, u, { rz });

    // Fence remnants along the track: posts leaning, some gone, one sagging wire.
    const wire = [];
    let prev = null;
    for (let i = 0; i < 50; i++) {
      const t = i / 49, k = Math.min(NORTH_TRACK.length - 2, Math.floor(t * (NORTH_TRACK.length - 3)) + 2), [ax, az] = NORTH_TRACK[k], [bx, bz] = NORTH_TRACK[k + 1], f = (t * (NORTH_TRACK.length - 3)) % 1;
      const L = Math.hypot(bx - ax, bz - az) || 1, x = lerp(ax, bx, f) + (bz - az) / L * 5.5, z = lerp(az, bz, f) - (bx - ax) / L * 5.5;
      if (r() < 0.18) { prev = null; continue; }
      const gy = heightAt(x, z), lean = (r() - 0.5) * (r() < 0.25 ? 0.7 : 0.15);
      part(new THREE.CylinderGeometry(0.08, 0.1, 1.3, 5), M.post, x, gy + 0.6, z, this.scene, { rz: lean });
      const top = [x + Math.sin(-lean) * 0.6, gy + 1.15, z];
      if (prev && r() > 0.3) wire.push(...prev, ...top);
      prev = top;
    }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    this.scene.add(new THREE.LineSegments(wg, this.lineMat(0x3a3430, 0.6)));
    // Nothing here moves: each ruin becomes a handful of meshes (one per material) instead of one per board.
    for (const g of [h, w, y, u]) bakeStatic(g);
    bakeLoose(this.scene, from);
  },
};
const up = () => new THREE.Vector3(0, 1, 0);
