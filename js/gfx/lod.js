// Detail by distance for the scattered things: saltbush, boulders, tussocks, the sculpted red gums.
//
// Each of those is one instanced mesh holding hundreds or thousands of copies, and every copy used to be drawn
// at full detail wherever it stood: a knee-high saltbush a kilometre off cost the same 550 triangles as one at
// the camera's feet. Measured on a laptop GPU, the scatter was half of every frame.
//
// lodScatter(mesh, ...) keeps the mesh as the record of where everything is (its matrices and colours are still
// what the rest of the game reads and writes) but stops drawing it. Two children draw instead: `near` wears
// the mesh's own geometry and holds the copies within `dist` of the camera; `far` wears a light stand-in and holds
// the rest. The split is redone when the camera has moved a little, or when the mesh itself has changed.
// Presentation only: nothing here touches the simulation.
import * as THREE from 'three';

const HIDDEN_LAYER = 31; // the camera never looks at this layer; the children stay on layer 0

/**
 * A light copy of a geometry by vertex clustering: vertices that fall in the same cell of a grid become one,
 * and triangles that collapse are dropped. Good for a rock or a bush seen from far off; every attribute is
 * averaged, so vertex colours and UVs carry over. `cells` is the grid count along the longest side.
 */
export function lighten(geo, cells = 8) {
  const g = geo.index ? geo : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
  const pos = g.attributes.position; g.computeBoundingBox();
  const b = g.boundingBox, size = b.getSize(new THREE.Vector3()), cell = Math.max(size.x, size.y, size.z) / cells || 1;
  const names = Object.keys(g.attributes), cellOf = new Int32Array(pos.count), ids = new Map(), sums = [], counts = [];
  const width = names.map(n => g.attributes[n].itemSize), stride = width.reduce((a, c) => a + c, 0);
  for (let i = 0; i < pos.count; i++) {
    const key = Math.floor((pos.getX(i) - b.min.x) / cell) + 1024 * (Math.floor((pos.getY(i) - b.min.y) / cell) + 1024 * Math.floor((pos.getZ(i) - b.min.z) / cell));
    let id = ids.get(key);
    if (id === undefined) { id = counts.length; ids.set(key, id); counts.push(0); for (let k = 0; k < stride; k++) sums.push(0); }
    cellOf[i] = id; counts[id]++;
    let o = id * stride;
    for (let n = 0; n < names.length; n++) { const a = g.attributes[names[n]]; for (let k = 0; k < width[n]; k++) sums[o++] += a.getComponent(i, k); }
  }
  const idx = g.index.array, out = [];
  for (let t = 0; t < idx.length; t += 3) { const a = cellOf[idx[t]], c = cellOf[idx[t + 1]], d = cellOf[idx[t + 2]]; if (a !== c && c !== d && a !== d) out.push(a, c, d); }
  const lo = new THREE.BufferGeometry(); let off = 0;
  names.forEach((n, ni) => {
    const arr = new Float32Array(counts.length * width[ni]);
    for (let id = 0; id < counts.length; id++) for (let k = 0; k < width[ni]; k++) arr[id * width[ni] + k] = sums[id * stride + off + k] / counts[id];
    off += width[ni];
    lo.setAttribute(n, new THREE.BufferAttribute(arr, width[ni]));
  });
  lo.setIndex(out);
  if (lo.attributes.normal) lo.computeVertexNormals();
  lo.computeBoundingSphere(); lo.computeBoundingBox();
  return lo;
}

/**
 * A light copy of a geometry made of separate pieces (grass blades, leaf cards): keeps one piece in every `keep`
 * and widens what is left about its own centre, so a tussock stays as full from a distance. `per` is the number
 * of triangles in a piece.
 */
export function thin(geo, per, keep = 2, widen = 1.35) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, vp = per * 3, pieces = Math.floor(n / vp);
  const pick = []; for (let p = 0; p < pieces; p += keep) pick.push(p);
  const lo = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], w = a.itemSize, arr = new Float32Array(pick.length * vp * w);
    pick.forEach((p, j) => { for (let i = 0; i < vp * w; i++) arr[j * vp * w + i] = a.array[p * vp * w + i]; });
    lo.setAttribute(name, new THREE.BufferAttribute(arr, w));
  }
  const pos = lo.attributes.position;
  for (let j = 0; j < pick.length; j++) {
    let cx = 0, cz = 0; for (let i = 0; i < vp; i++) { cx += pos.getX(j * vp + i); cz += pos.getZ(j * vp + i); } cx /= vp; cz /= vp;
    for (let i = 0; i < vp; i++) { const k = j * vp + i; pos.setX(k, cx + (pos.getX(k) - cx) * widen); pos.setZ(k, cz + (pos.getZ(k) - cz) * widen); }
  }
  lo.computeBoundingSphere(); lo.computeBoundingBox();
  return lo;
}

export class ScatterLod {
  constructor() { this.items = []; this.at = new THREE.Vector3(Infinity, 0, 0); this.step = 10; this.m = new THREE.Matrix4(); }

  /**
   * mesh: an InstancedMesh already in the scene. dist: copies nearer the camera than this keep full detail.
   * far: the stand-in geometry, or a function from the mesh's current geometry to one (called again if the
   * geometry is swapped, as the sculpted models do when they load). moving: its copies move every frame.
   */
  add(mesh, { dist, far, moving = false }) {
    if (!mesh || mesh.userData.lod) return null;
    const make = () => { const c = new THREE.InstancedMesh(mesh.geometry, mesh.material, Math.max(1, mesh.instanceMatrix.count)); c.userData.noScar = true; c.userData.lodChild = true; c.count = 0; c.matrixAutoUpdate = false; c.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.add(c); return c; };
    const it = { mesh, dist, far, moving, near: make(), farMesh: make(), lows: new Map(), seen: '', pts: null };
    mesh.layers.set(HIDDEN_LAYER); mesh.userData.lod = it;
    this.items.push(it); this.at.x = Infinity;
    return it;
  }
  low(it) {
    const g = it.mesh.geometry;
    if (typeof it.far !== 'function') return it.far;
    if (!it.lows.has(g)) it.lows.set(g, it.far(g));
    return it.lows.get(g);
  }
  /** Call once a frame, before drawing. */
  update(camera) {
    const cam = camera.position, moved = cam.distanceToSquared(this.at) > this.step * this.step;
    if (moved) this.at.copy(cam);
    for (const it of this.items) {
      const im = it.mesh, col = im.instanceColor;
      const seen = `${im.geometry.uuid}|${im.material.uuid}|${im.count}|${im.instanceMatrix.version}|${col ? col.version : -1}|${im.castShadow}`;
      if (!moved && !it.moving && seen === it.seen) continue;
      if (seen !== it.seen) { it.seen = seen; it.pts = null; }
      this.split(it, cam);
    }
  }
  split(it, cam) {
    const im = it.mesh, src = im.instanceMatrix.array, n = Math.min(im.count, im.instanceMatrix.count), col = im.instanceColor;
    const A = it.near, B = it.farMesh;
    // The mesh sits where its parent put it (the origin, for everything scattered so far); work in its own space.
    const inv = this.m.copy(im.matrixWorld).invert(), e = inv.elements;
    const cx = e[0] * cam.x + e[4] * cam.y + e[8] * cam.z + e[12], cy = e[1] * cam.x + e[5] * cam.y + e[9] * cam.z + e[13], cz = e[2] * cam.x + e[6] * cam.y + e[10] * cam.z + e[14];
    for (const c of [A, B]) {
      if (c.instanceMatrix.count < n) { c.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 16), 16); c.instanceMatrix.setUsage(THREE.DynamicDrawUsage); c.instanceColor = null; }
      if (col && (!c.instanceColor || c.instanceColor.count < n)) { c.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(col.count * 3), 3); c.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      if (!col && c.instanceColor) c.instanceColor = null;
      c.material = im.material; c.castShadow = im.castShadow; c.receiveShadow = im.receiveShadow; c.customDepthMaterial = im.customDepthMaterial; c.frustumCulled = im.frustumCulled;
    }
    A.geometry = im.geometry; B.geometry = this.low(it) || im.geometry;
    const d2 = it.dist * it.dist, am = A.instanceMatrix.array, bm = B.instanceMatrix.array, ac = col && A.instanceColor.array, bc = col && B.instanceColor.array, cs = col && col.array;
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const o = i * 16, dx = src[o + 12] - cx, dy = src[o + 13] - cy, dz = src[o + 14] - cz;
      if (dx * dx + dy * dy + dz * dz < d2) { for (let k = 0; k < 16; k++) am[a * 16 + k] = src[o + k]; if (col) { ac[a * 3] = cs[i * 3]; ac[a * 3 + 1] = cs[i * 3 + 1]; ac[a * 3 + 2] = cs[i * 3 + 2]; } a++; }
      else { for (let k = 0; k < 16; k++) bm[b * 16 + k] = src[o + k]; if (col) { bc[b * 3] = cs[i * 3]; bc[b * 3 + 1] = cs[i * 3 + 1]; bc[b * 3 + 2] = cs[i * 3 + 2]; } b++; }
    }
    A.count = a; B.count = b; A.visible = a > 0; B.visible = b > 0;
    A.instanceMatrix.needsUpdate = true; B.instanceMatrix.needsUpdate = true;
    if (col) { A.instanceColor.needsUpdate = true; B.instanceColor.needsUpdate = true; }
    // One sphere round every copy serves both halves: the split changes too often to keep a tight one for each.
    if (!im.boundingSphere) im.computeBoundingSphere();
    A.boundingSphere = B.boundingSphere = im.boundingSphere;
  }
}
