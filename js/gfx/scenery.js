// More country around the station: granite tors and boulders on the hills, red breakaway rock and gibber out in
// the edge country, blue ranges on the horizon, tussock grass and understorey out to the hills, fallen timber
// in the woodland, and emus. Built once, all instanced. Colours follow the season (uGreen, uDry) and the
// edge country's dryness (uArid): a dry run reddens the rock and bleaches the grass, a wet one darkens the
// stone with lichen and greens the understorey. Emus come in closer to the farm when the country dries out.
// Nothing here touches the simulation; placement uses fixed seeds.
import * as THREE from 'three';
import { lighten } from './lod.js';
import { rng, patch } from './shaderlib.js';
import { CREEK, DAM, outbackAt, heightAt, distPoly, inAnyPad, nearRoad, inYard, inBuilding } from './layout.js';
import { mergeGeos, tintGeo, tussockGeo } from './ground.js';
import { shrubGeometry } from './trees.js';
import { NORTH_TRACK, RUINS } from './outback.js';
import { SITES } from './sites.js';

const hash = (x, y, z, s) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + s * 4.1) * 43758.5453; return v - Math.floor(v); };

// A weathered boulder: rounded, a little flattened, cracked across, with lichen on top.
function boulderGeo(seed, colA, colB, lichen = 0.25) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(), cache = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = v.x.toFixed(3) + ',' + v.y.toFixed(3) + ',' + v.z.toFixed(3);
    if (!cache.has(k)) {
      let s = 1 + (hash(v.x * 2, v.y * 2, v.z * 2, seed) - 0.5) * 0.28 + Math.sin(v.x * 2.1 + v.z * 1.3 + seed) * 0.12;
      if (Math.abs(v.y + v.x * 0.3 - (hash(1, 2, 3, seed) - 0.5) * 0.6) < 0.06) s *= 0.93; // a crack
      cache.set(k, s);
    }
    const s = cache.get(k); p.setXYZ(i, v.x * s * 1.05, Math.max(-0.35, v.y * s * 0.78), v.z * s * 0.92);
  }
  const ng = g.index ? g.toNonIndexed() : g.clone(); ng.computeVertexNormals();
  const np = ng.attributes.position, nn = ng.attributes.normal, col = new Float32Array(np.count * 3), a = new THREE.Color(colA), b = new THREE.Color(colB), c = new THREE.Color(), li = new THREE.Color('#a48d4e');
  for (let i = 0; i < np.count; i += 3) {
    const t = hash(Math.floor(np.getX(i) * 3), Math.floor(np.getY(i) * 3), Math.floor(np.getZ(i) * 3), seed);
    c.copy(a).lerp(b, t); if (nn.getY(i) > 0.55 && hash(i, seed, 7, 1) < lichen) c.lerp(li, 0.55);
    const shade = 0.72 + 0.28 * Math.min(1, (np.getY(i) + 0.35) / 1.1);
    for (let k = 0; k < 3; k++) col.set([c.r * shade, c.g * shade, c.b * shade], (i + k) * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return ng;
}

// An emu: shaggy body, thin neck, small head, long legs. About 1.7 m.
function emuGeo() {
  const parts = [], blob = (rx, ry, rz, x, y, z, colr, seg = 10, lumps = 0) => {
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i); if (lumps) { const k = 1 + lumps * Math.sin(vx * 11 + vz * 9) * Math.sin(vy * 13); vx *= k; vy *= k; vz *= k; } p.setXYZ(i, vx * rx + x, vy * ry + y, vz * rz + z); }
    g.computeVertexNormals(); parts.push(tintGeo(g, colr));
  };
  const stick = (r0, r1, a, b, colr) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 5);
    g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(A.x, A.y, A.z); parts.push(tintGeo(g, colr));
  };
  blob(0.36, 0.34, 0.52, 0, 1.08, -0.05, '#4d4033', 12, 0.08);
  blob(0.3, 0.2, 0.3, 0, 0.88, -0.28, '#3f342a', 8, 0.1);
  stick(0.07, 0.05, [0, 1.25, 0.32], [0, 1.68, 0.5], '#5d5a58');
  blob(0.07, 0.07, 0.1, 0, 1.72, 0.54, '#3a3532', 8);
  stick(0.02, 0.012, [0, 1.71, 0.62], [0, 1.69, 0.7], '#2b2622');
  for (const sx of [-0.11, 0.11]) { stick(0.06, 0.035, [sx, 0.9, 0.0], [sx * 1.1, 0.45, 0.06], '#77706a'); stick(0.035, 0.03, [sx * 1.1, 0.45, 0.06], [sx * 1.15, 0.03, 0.0], '#7c7570'); }
  return mergeGeos(parts);
}

export const SceneryMethods = {
  buildScenery() {
    const r = rng(9091), low = this.low, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
    const onFarm = (x, z) => Math.abs(x) < 255 && z > -235 && z < 268;
    const nearSite = (x, z, pad) => Object.values(RUINS).some(([a, b]) => Math.hypot(x - a, z - b) < pad) || Object.values(SITES).some(([a, b]) => Math.hypot(x - a, z - b) < pad);
    const clear = (x, z, pad = 6) => !onFarm(x, z) && !inAnyPad(x, z, 4) && !nearRoad(x, z, pad) && distPoly(x, z, NORTH_TRACK) > pad && distPoly(x, z, CREEK) > 9 && !inYard(x, z, 0.8) && !inBuilding(x, z, 3) && Math.hypot(x - DAM[0], z - DAM[1]) > 16 && !nearSite(x, z, 24) && Math.abs(x) < 1150 && Math.abs(z) < 1150;
    this.sceneryCounts = {};

    // ---------- Rock ----------
    const rockMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), {
      key: 'boulder', vHead: 'varying vec3 vRW;', vEnd: 'vRW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;',
      fHead: 'uniform float uArid; varying vec3 vRW;',
      fColor: `float red = smoothstep(0.35, 0.9, uArid) * (0.55 + 0.45 * vnoise(vRW.xz * 0.02));
        diffuseColor.rgb *= mix(vec3(0.9, 0.95, 0.9), vec3(1.0), smoothstep(0.2, 0.55, uArid));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 0.92, 0.76), red * 0.6);
        diffuseColor.rgb *= 0.86 + 0.22 * vnoise(vRW.xz * 0.35 + vRW.y * 0.2);`,
    });
    const granite = [boulderGeo(11, '#8d877c', '#aaa395', 0.3), boulderGeo(23, '#7f786d', '#9d968a', 0.35), boulderGeo(37, '#958e82', '#b3ab9c', 0.22)];
    const sandstone = [boulderGeo(41, '#9a6448', '#b9805b', 0.08), boulderGeo(53, '#8c5a40', '#a8714f', 0.05)];
    const tors = [], red = [], gibber = [];
    // Granite tors: piles of great rounded boulders on the hills round the farm, some stacked.
    for (let i = 0, n = low ? 34 : 70; i < n; i++) {
      const a = r() * 6.28, d = 330 + r() * 650, cx = Math.cos(a) * d * 1.15, cz = Math.sin(a) * d - 20;
      if (!clear(cx, cz, 14) || outbackAt(cx, cz) > 0.55) continue;
      const k = 3 + Math.floor(r() * 7), big = 2.2 + r() * 3.4;
      for (let j = 0; j < k; j++) {
        const x = cx + (r() - 0.5) * big * 4, z = cz + (r() - 0.5) * big * 4, s = big * (0.45 + r() * 0.75);
        tors.push([x, z, s, 0, r()]);
        if (j < 2 && r() < 0.55) tors.push([x + (r() - 0.5) * s * 0.4, z + (r() - 0.5) * s * 0.4, s * (0.45 + r() * 0.25), s * 0.62, r()]);
      }
      for (let j = 0; j < 8; j++) { const x = cx + (r() - 0.5) * big * 9, z = cz + (r() - 0.5) * big * 9; if (clear(x, z, 4)) tors.push([x, z, 0.3 + r() * 0.8, 0, r()]); }
    }
    // A few boulders where the farm's own rises meet the bush.
    for (const [cx, cz] of [[238, -200], [-246, -205], [250, 60], [-250, 220], [246, 250]]) for (let j = 0; j < 6; j++) { const x = cx + (r() - 0.5) * 26, z = cz + (r() - 0.5) * 26; if (!inAnyPad(x, z, 3) && !nearRoad(x, z, 5) && distPoly(x, z, CREEK) > 9) tors.push([x, z, 0.8 + r() * 1.6, 0, r()]); }
    // Out in the edge country: low red breakaways and a gibber of small stones.
    for (let i = 0, n = low ? 24 : 55; i < n; i++) {
      const x = (r() - 0.5) * 2100, z = -300 - r() * 820; if (outbackAt(x, z) < 0.4 || !clear(x, z, 10)) continue;
      const len = 3 + Math.floor(r() * 6), ang = r() * 3.14;
      for (let j = 0; j < len; j++) { const t = j - len / 2, px = x + Math.cos(ang) * t * 4.5 + (r() - 0.5) * 2, pz = z + Math.sin(ang) * t * 4.5 + (r() - 0.5) * 2; red.push([px, pz, 1.2 + r() * 2.4, 0, r()]); }
    }
    for (let tries = 0, want = low ? 900 : 3200; gibber.length < want && tries < want * 5; tries++) {
      const x = (r() - 0.5) * 1900, z = -260 - r() * 800, ob = outbackAt(x, z); if (ob < 0.45 || r() > ob || !clear(x, z, 3)) continue;
      gibber.push([x, z, 0.12 + r() * 0.28, 0, r()]);
    }
    const placeRocks = (geos, list, shadow) => geos.map((g, gi) => {
      const b = list.filter((_, i) => i % geos.length === gi); if (!b.length) return null;
      const im = new THREE.InstancedMesh(g, rockMat, b.length);
      b.forEach(([x, z, s, lift, t], i) => { q.setFromEuler(new THREE.Euler((t - 0.5) * 0.3, t * 6.28, (hash(x, z, 1, 2) - 0.5) * 0.3)); m4.compose(v.set(x, heightAt(x, z) + lift - s * 0.18, z), q, sc.set(s * (0.85 + t * 0.3), s * (0.8 + hash(x, 1, z, 3) * 0.35), s)); im.setMatrixAt(i, m4); });
      im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im); return im;
    }).filter(Boolean);
    this.torMeshes = placeRocks(granite, tors, !low); this.breakawayMeshes = placeRocks(sandstone, red, false);
    // The gibber is thousands of stones the size of a fist: a few flat faces each is all anyone can see of them.
    placeRocks([boulderGeo(61, '#7c4a34', '#9a5f41', 0), boulderGeo(67, '#6e4636', '#8a5843', 0)].map(g => lighten(g, 3)), gibber, false);
    Object.assign(this.sceneryCounts, { boulders: tors.length, breakaway: red.length, gibber: gibber.length });

    // ---------- Grass and understorey out to the hills ----------
    const grassMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, vertexColors: true }), {
      key: 'farTussock', vHead: 'attribute float aTop; uniform float uTime, uWind; varying float vTop; varying vec3 vIP;',
      vBegin: 'vTop = aTop; vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vIP = ip.xyz; float ph = uTime * 1.5 + ip.x * 0.09 + ip.z * 0.06; transformed.x += sin(ph) * 0.12 * uWind * aTop * aTop;',
      fHead: 'varying float vTop; varying vec3 vIP; uniform vec3 uDry, uLush; uniform float uGreen, uArid;',
      fColor: `float g = clamp(uGreen * (1.0 - uArid * 0.5) + (vnoise(vIP.xz * 0.012) - 0.5) * 0.6, 0.0, 1.0);
        vec3 tc = mix(uDry * vec3(1.1, 1.04, 0.9), uLush * vec3(0.9, 1.0, 0.88), g);
        tc = mix(tc, uDry * vec3(1.22, 1.12, 0.9), smoothstep(0.7, 1.0, vTop) * 0.5);
        diffuseColor.rgb = tc * (0.55 + 0.5 * vTop) * vColor;`,
      fNormal: '#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif',
    });
    const tus = [];
    for (let tries = 0, want = low ? 1800 : 5200; tus.length < want && tries < want * 6; tries++) {
      const a = r() * 6.28, d = 250 + Math.pow(r(), 0.8) * 620, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d - 10;
      if (!clear(x, z, 4)) continue;
      if (r() > 0.3 + 0.7 * (Math.sin(x * 0.031 + 2) * Math.cos(z * 0.027) * 0.5 + 0.5)) continue;
      tus.push([x, z, 1.0 + r() * 1.1]);
    }
    const tg = [tussockGeo(21, 9, 1.1, 0.5), tussockGeo(22, 7, 1.4, 0.4)];
    tg.forEach((g, gi) => {
      const b = tus.filter((_, i) => i % 2 === gi), im = new THREE.InstancedMesh(g, grassMat, b.length); im.userData.scar = 'grass';
      b.forEach(([x, z, s], i) => { q.setFromAxisAngle(up, hash(x, z, 0, 9) * 6.28); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, sc.set(s, s * (0.8 + hash(z, x, 1, 4) * 0.5), s)); im.setMatrixAt(i, m4); });
      im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im); (this.farTussocks ||= []).push(im);
    });
    // Understorey: wattle and young gum clumps in the timbered country, and along the creek beyond the farm.
    const shrubs = [];
    for (let i = 0, n = low ? 70 : 180; i < n; i++) {
      const a = r() * 6.28, d = 280 + r() * 600, cx = Math.cos(a) * d * 1.2, cz = Math.sin(a) * d - 20;
      if (outbackAt(cx, cz) > 0.5) continue;
      for (let k = 0, m = 2 + Math.floor(r() * 6); k < m; k++) { const x = cx + (r() - 0.5) * 30, z = cz + (r() - 0.5) * 30; if (clear(x, z, 5)) shrubs.push([x, z, 0.8 + r() * 1.3]); }
    }
    for (let i = 0; i < CREEK.length - 1; i++) { const [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1]; for (let k = 0; k < 6; k++) { const t = r(), x = ax + (bx - ax) * t + (r() - 0.5) * 34, z = az + (bz - az) * t + (r() - 0.5) * 34; if (clear(x, z, 4)) shrubs.push([x, z, 0.9 + r() * 1.1]); } }
    const sg = [shrubGeometry(31, 16, 1.3, 1.6), shrubGeometry(33, 12, 1.1, 2.1)], tint = [new THREE.Color(0.95, 1.0, 0.92), new THREE.Color(1.06, 1.03, 0.94), new THREE.Color(0.88, 0.96, 0.9)];
    sg.forEach((g, gi) => {
      const b = shrubs.filter((_, i) => i % 2 === gi); if (!b.length) return;
      const im = new THREE.InstancedMesh(g, this.treeMat.leaves, b.length);
      b.forEach(([x, z, s], i) => { q.setFromAxisAngle(up, r() * 6.28); m4.compose(v.set(x, heightAt(x, z) - 0.1, z), q, sc.setScalar(s)); im.setMatrixAt(i, m4); im.setColorAt(i, col.copy(tint[i % 3]).multiplyScalar(0.88 + r() * 0.2)); });
      im.customDepthMaterial = this.treeMat.depth; im.castShadow = !low; im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im);
    });
    // Fallen timber in the woodland: grey limbs and the odd whole trunk.
    const logs = [];
    for (let i = 0, n = low ? 60 : 160; i < n; i++) { const a = r() * 6.28, d = 270 + r() * 600, x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d - 20; if (clear(x, z, 5)) logs.push([x, z, 0.7 + r() * 1.1]); }
    const lg = new THREE.CylinderGeometry(0.26, 0.45, 8, 6, 4), lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) lp.setX(i, lp.getX(i) + Math.sin(lp.getY(i) * 0.5) * 0.4);
    lg.computeVertexNormals(); const logGeo = tintGeo(lg, '#a39a8d');
    const logIm = new THREE.InstancedMesh(logGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), logs.length);
    logs.forEach(([x, z, s], i) => { q.setFromEuler(new THREE.Euler(Math.PI / 2 - 0.04, r() * 6.28, 0, 'YXZ')); m4.compose(v.set(x, heightAt(x, z) + 0.25 * s, z), q, sc.setScalar(s)); logIm.setMatrixAt(i, m4); });
    logIm.userData.scar = 'log'; logIm.castShadow = !low; logIm.receiveShadow = true; logIm.computeBoundingSphere(); this.scene.add(logIm);
    Object.assign(this.sceneryCounts, { tussocks: tus.length, shrubs: shrubs.length, logs: logs.length });

    // ---------- Ranges on the horizon ----------
    // Two faint lines of low jump-ups past the edge of the plain, coloured each frame from the fog, so they sit in the
    // same air as everything else: blue-grey on a clear day, gone brown in a dust storm.
    this.rangeU = [];
    for (const [R, H, seed, tone] of [[1750, 16, 3, [0.8, 0.45, 0]], [2350, 26, 7, [0.9, 0.3, 0]]]) {
      const N = low ? 160 : 320, pos = [], tt = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const a = i / N * Math.PI * 2, s = seed;
        let h = H * (0.35 + 0.35 * Math.sin(a * 3 + s) * Math.sin(a * 5 - s * 0.7) + 0.2 * Math.sin(a * 11 + s * 2) + 0.12 * Math.sin(a * 23 + s));
        // Lower out to the north, where the country opens into the outback; higher behind the timbered south and east.
        h *= 0.55 + 0.45 * (0.5 - 0.5 * Math.cos(a)) + 0.25; h = Math.max(H * 0.12, h);
        const cx = Math.sin(a), cz = Math.cos(a);
        pos.push(cx * 1180, 8, cz * 1180, cx * R, h * 0.28, cz * R, cx * R * 1.01, h, cz * R * 1.01); tt.push(0, 0.55, 1);
      }
      for (let i = 0; i < N; i++) { const a = i * 3, b = (i + 1) * 3; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1)); g.setIndex(idx);
      const U = { uFog: { value: new THREE.Color() }, uTone: { value: new THREE.Vector3(...tone) }, uDay: { value: 1 } };
      const mat = new THREE.ShaderMaterial({ uniforms: U, fog: false, side: THREE.DoubleSide,
        vertexShader: 'attribute float aT; varying float vT; varying vec3 vW; void main(){ vT = aT; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform vec3 uFog, uTone; uniform float uDay; varying float vT; varying vec3 vW;
          void main(){ float l = dot(uFog, vec3(0.3, 0.59, 0.11)); vec3 cool = vec3(l) * vec3(0.84, 0.9, 1.04); vec3 ridge = mix(uFog, cool, uTone.y) * uTone.x; vec3 c = mix(uFog, ridge, smoothstep(0.5, 0.95, vT)); gl_FragColor = vec4(c, 1.0); }` });
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -1; this.scene.add(m); this.rangeU.push(U);
    }

    // ---------- Emus ----------
    // Two mobs out in the edge country, and a third that walks in towards the farm when the country dries out.
    const homes = [[-170, -430, 40, 0], [210, -560, 50, 0], [-300, -190, 34, 1], [330, -240, 30, 1]];
    this.emus = [];
    for (const [hx, hz, rad, dry] of homes) for (let i = 0, n = 4 + Math.floor(r() * 4); i < n; i++) this.emus.push({ hx, hz, rad, dry, x: hx + (r() - 0.5) * rad, z: hz + (r() - 0.5) * rad, tx: hx, tz: hz, a: r() * 6.28, t: r() * 8, step: r() * 6, peck: 0, s: 0.9 + r() * 0.2 });
    this.emuMesh = new THREE.InstancedMesh(emuGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), this.emus.length);
    this.emuMesh.castShadow = !low; this.emuMesh.receiveShadow = true; this.emuMesh.frustumCulled = false; this.scene.add(this.emuMesh);
    this.sceneryCounts.emus = this.emus.length;
  },

  updateScenery(dt) {
    // The ranges take their colour from the air.
    if (this.rangeU) for (const U of this.rangeU) U.uFog.value.copy(this.scene.fog.color);
    if (!this.emus) return;
    const m4 = this._m4e ||= new THREE.Matrix4(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
    const dryOut = (this.arid ?? 0.5) > 0.5;
    this.emus.forEach((e, i) => {
      if (e.dry && !dryOut) { m4.makeScale(0, 0, 0); this.emuMesh.setMatrixAt(i, m4); return; }
      e.t -= dt;
      if (e.t < 0) { if (Math.random() < 0.55) { const a = Math.random() * 6.28, d = Math.random() * e.rad; e.tx = e.hx + Math.cos(a) * d; e.tz = e.hz + Math.sin(a) * d; e.t = 5 + Math.random() * 7; } else { e.t = 2 + Math.random() * 5; e.peck = 1.5 + Math.random() * 2; } }
      const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz);
      let bob = 0, tilt = 0;
      if (d > 0.5 && e.peck <= 0) { const want = Math.atan2(dx, dz); e.a += Math.atan2(Math.sin(want - e.a), Math.cos(want - e.a)) * Math.min(1, dt * 3); const sp = Math.min(d, 2.2 * dt); e.x += Math.sin(e.a) * sp; e.z += Math.cos(e.a) * sp; e.step += dt * 7; bob = Math.abs(Math.sin(e.step)) * 0.07; tilt = 0.08; }
      else if (e.peck > 0) { e.peck -= dt; tilt = 0.45 + Math.sin(e.peck * 6) * 0.15; }
      q.setFromAxisAngle(up, e.a); qp.setFromAxisAngle(side, tilt); q.multiply(qp);
      m4.compose(p.set(e.x, heightAt(e.x, e.z) + bob, e.z), q, s.setScalar(1.15 * e.s)); this.emuMesh.setMatrixAt(i, m4);
    });
    this.emuMesh.instanceMatrix.needsUpdate = true;
  },
};
