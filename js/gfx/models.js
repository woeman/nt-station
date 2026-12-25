// Sculpted scenery models (made with Meshy, then shrunk to web size; saltbush, boulders and red gum were lightened
// again on 2026-12-04 for smooth play: saltbush and boulders carry their colour per vertex instead of a texture): a river red gum, a granite
// boulder pile, a red kangaroo and an emu. The world is built first from the procedural shapes; once a model
// has loaded it takes over that shape's instanced mesh in place, keeping every instance where it was. If a
// model is missing or fails to load, nothing changes and the procedural shape stays. Presentation only:
// nothing here touches the simulation.
//
// Where models come from:
//  1. Embedded: a <script type="application/json" id="kd-models"> block mapping "redgum" to a base64 GLB
//     (the single-file build writes this, see tools/build-standalone.mjs).
//  2. Loose files: assets/models/<id>.glb beside index.html (the development build).
// Turn them off with localStorage bullwaddy-models=off (handy for comparing against the procedural shapes).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch, rng } from './shaderlib.js';
import { leafCrown } from './trees.js';

// h: height to scale to (in the procedural shape's own units, before each instance's scale); size: instead of
// height, the largest dimension; yaw: turn so the model faces +z like the procedural shapes; sink: push down
// into the ground so it sits rather than perches.
export const MODELS = {
  // The red gum is a bare sculpted trunk and limbs; its foliage is the game's own drooping leaf cards, hung at the
  // model's branch tips (crown), so it sways in the wind and follows the season like every other gum.
  redgum: { file: 'models/redgum.glb', h: 12.5, yaw: 0, sink: 0.25, smooth: true, crown: { tips: 46, size: 2.5, n: 10 } },
  saltbush: { file: 'models/saltbush.glb', h: 1.0, yaw: 0, sink: 0.08, smooth: true },
  boulders: { file: 'models/boulders.glb', size: 2.3, yaw: 0, sink: 0.28, smooth: true },
  kangaroo: { file: 'models/kangaroo.glb', h: 2.05, yaw: 0, sink: 0 },
  emu: { file: 'models/emu.glb', h: 1.75, yaw: 0, sink: 0 },
};

const EMBED = (() => { try { const el = typeof document !== 'undefined' && document.getElementById('kd-models'); return el ? JSON.parse(el.textContent || '{}') : {}; } catch { return {}; } })();
const BUILD = globalThis.KD_BUILD || {};
const enabled = () => { try { return localStorage.getItem('bullwaddy-models') !== 'off'; } catch { return true; } };

async function bytesFor(id) {
  if (EMBED[id]) { const s = atob(EMBED[id]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; }
  if (BUILD.standalone && !BUILD.external) return null;
  const res = await fetch('assets/' + MODELS[id].file);
  if (!res.ok) return null;
  return res.arrayBuffer();
}

// Soft shading across the model's UV seams: average the face normals of every vertex at the same spot.
// Meshy's low-poly remesh reads as faceted foil on rock and saltbush otherwise.
function smoothNormals(g) {
  const p = g.attributes.position, idx = g.index.array, acc = new Map(), key = i => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), own = new Float32Array(p.count * 3);
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); c.fromBufferAttribute(p, idx[t + 2]);
    const n = c.sub(b).cross(a.sub(b)); // area-weighted face normal
    for (let k = 0; k < 3; k++) { const i = idx[t + k], id = key(i); const v = acc.get(id) || acc.set(id, new THREE.Vector3()).get(id); v.add(n); own[i * 3] = n.x; own[i * 3 + 1] = n.y; own[i * 3 + 2] = n.z; }
  }
  // A leaf or a shard modelled as two faces back to back has normals that cancel to nothing where they meet. A
  // zero normal cannot be lit: it came out as white sparks on the red gums and the saltbush. Such a vertex keeps
  // the normal of its own face (or straight up, if it belongs to no face at all).
  const out = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const s = acc.get(key(i)); if (s) v.copy(s); else v.set(0, 0, 0);
    if (v.lengthSq() < 1e-16) v.set(own[i * 3], own[i * 3 + 1], own[i * 3 + 2]);
    if (v.lengthSq() < 1e-16) v.set(0, 1, 0);
    v.normalize(); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

// Branch tips of a bare tree: points out at the ends of the limbs, spread evenly through the crown.
// Candidates are vertices high and far from the trunk; then farthest-point sampling picks `count` of them.
export function crownTips(g, h, count, seed = 7) {
  const p = g.attributes.position, cand = [], v = new THREE.Vector3();
  let rMax = 0; for (let i = 0; i < p.count; i++) rMax = Math.max(rMax, Math.hypot(p.getX(i), p.getZ(i)));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); if (v.y < h * 0.42) continue;
    const score = v.y / h + 0.9 * Math.hypot(v.x, v.z) / (rMax || 1);
    cand.push([score, v.clone()]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  const pool = cand.slice(0, Math.max(count, Math.ceil(cand.length * 0.35))).map(c => c[1]);
  if (!pool.length) return [];
  const r = rng(seed), tips = [pool[Math.floor(r() * pool.length)]], d = pool.map(q => q.distanceToSquared(tips[0]));
  while (tips.length < count && tips.length < pool.length) {
    let bi = 0; for (let i = 1; i < pool.length; i++) if (d[i] > d[bi]) bi = i;
    tips.push(pool[bi]); for (let i = 0; i < pool.length; i++) d[i] = Math.min(d[i], pool[i].distanceToSquared(pool[bi]));
  }
  // Hang each clump a little out and down from the tip, as gum leaves droop from the twig ends.
  return tips.map(t => t.clone().add(new THREE.Vector3(t.x, 0, t.z).setLength(0.6)).add(new THREE.Vector3(0, -0.4, 0)));
}

// One geometry and one textured material from a GLB, normalised: base at y = 0, centred, facing +z.
async function loadModel(id) {
  const buf = await bytesFor(id); if (!buf) return null;
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  gltf.scene.updateMatrixWorld(true);
  const geos = []; let map = null;
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(k)) { g.deleteAttribute(k); continue; }
      // The files are quantised (16-bit) to keep them small; unpack to floats before moving the vertices.
      const a = g.attributes[k];
      if (a.normalized || !(a.array instanceof Float32Array) || a.isInterleavedBufferAttribute) {
        const n = a.count, s = a.itemSize, f = new Float32Array(n * s);
        const get = [a.getX, a.getY, a.getZ, a.getW]; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) f[i * s + j] = get[j].call(a, i);
        g.setAttribute(k, new THREE.BufferAttribute(f, s));
      }
    }
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    geos.push(g); map ||= o.material && o.material.map;
  });
  if (!geos.length) return null;
  const g = geos.length > 1 ? mergeGeometries(geos) : geos[0], M = MODELS[id];
  if (M.yaw) g.rotateY(M.yaw);
  g.computeBoundingBox(); const b = g.boundingBox, sz = b.getSize(new THREE.Vector3());
  const k = M.size ? M.size / Math.max(sz.x, sz.y, sz.z) : M.h / sz.y;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(k, k, k); g.translate(0, -M.sink, 0);
  if (!g.attributes.normal || M.smooth) smoothNormals(g);
  g.computeBoundingSphere();
  if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
  const crown = M.crown ? leafCrown(crownTips(g, M.h, M.crown.tips), M.h, { size: M.crown.size, n: M.crown.n }) : null;
  return { geometry: g, map, crown };
}

// The material each model wears: its own texture, matte, with the same seasonal shifts the procedural shape had.
function materialFor(id, map, vertexColors = false) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors, roughness: 0.95, metalness: 0, side: id === 'redgum' ? THREE.DoubleSide : THREE.FrontSide });
  const tint = {
    // Saltbush greens in a wet run and bleaches silver in a dry one.
    saltbush: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.6, 0.52), 0.45) * 0.82 * mix(vec3(0.86, 1.04, 0.84), vec3(1.06, 1.02, 0.96), uArid);',
    // Rock reddens with dust as the country dries.
    boulders: `float red = smoothstep(0.35, 0.9, uArid); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.92, 0.95, 0.92), diffuseColor.rgb * vec3(1.1, 0.94, 0.82), red * 0.6);`,
    // The sculpted red kangaroo comes out bright; dust it down to the muted red-brown of a real roo in the paddock.
    kangaroo: 'float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.5) * vec3(0.92, 0.88, 0.84);',
    // Gum foliage follows the season like the procedural leaves: greener after rain, greyer in a dry run.
    redgum: 'float lf = smoothstep(0.015, 0.06, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)); diffuseColor.rgb *= mix(vec3(0.7, 0.66, 0.6), 1.3 * mix(vec3(1.04, 1.0, 0.86), vec3(0.9, 1.06, 0.9), uGreen), lf) * mix(1.0, 0.92, uArid * lf);',
  }[id];
  return patch(m, { key: 'model-' + id, fHead: 'uniform float uArid, uGreen;', fColor: (tint || '') + ' diffuseColor.rgb *= 0.92;' });
}

export const ModelMethods = {
  // Called once the world is built. Swaps in each model as it arrives; never throws.
  loadModels() {
    this.modelsLoaded = {};
    if (!enabled()) return Promise.resolve(this.modelsLoaded);
    // On the hosted web version the models are separate downloads: let the title painting and the first frame
    // have the connection, and fetch the models once the loading screen has gone (main.js sends kd:loaded).
    if (BUILD.web && !this.modelGate) { this.modelGate = true; return new Promise(r => { const go = () => { clearTimeout(t); r(); }, t = setTimeout(go, 10000); addEventListener('kd:loaded', go, { once: true }); }).then(() => this.loadModels()); }
    const targets = {
      redgum: () => (this.redgumMeshes || []),
      saltbush: () => (this.saltbushMeshes || []),
      boulders: () => (this.torMeshes || []).slice(0, 1),
      kangaroo: () => (this.rooMesh ? [this.rooMesh] : []),
      emu: () => (this.emuMesh ? [this.emuMesh] : []),
    };
    // Phones and tablets keep the procedural saltbush and boulders: those are planted in their hundreds, and the
    // sculpted versions (thousands of triangles each) would put millions of triangles on a phone's GPU each frame.
    // The red gums, kangaroos and emus, which are few and close to the eye, still get their models.
    const skip = this.touch || this.low ? ['saltbush', 'boulders'] : [];
    return Promise.all(Object.keys(MODELS).filter(id => !skip.includes(id)).map(async id => {
      try {
        const md = await loadModel(id); if (!md) return;
        const mat = materialFor(id, md.map, !!md.geometry.attributes.color);
        for (const im of targets[id]()) {
          im.geometry = md.geometry; im.material = mat;
          // Saltbush is planted in its thousands and stands knee high: its shadow is a smudge nobody sees, and drawing
          // it into the shadow map cost more than the rest of the farm put together.
          if (id === 'saltbush') im.castShadow = false;
          const lv = im.userData.leaves;
          if (lv && md.crown) lv.geometry = md.crown; // leaf cards hung on the model's own limbs
          else if (lv) lv.visible = false; // the model carries its own foliage
          im.customDepthMaterial = undefined;
        }
        this.modelsLoaded[id] = md.geometry.index.count / 3;
      } catch (e) { console.warn('[models] ' + id + ' kept procedural:', e && e.message); }
    })).then(() => this.modelsLoaded);
  },
};
