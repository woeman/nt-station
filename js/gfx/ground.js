// The land itself: terrain shading with red roads worn into it, paddock soil, water, and scattered ground cover.
import * as THREE from 'three';
import { NOISE, NZ, GROUND, WU, patch, rng } from './shaderlib.js';
import { PAD_GEO, CREEK, ROAD, TRACKS, YARD, DAM, outbackAt, heightAt, distPoly, smooth, lerp, inAnyPad, inQuad, nearRoad, inYard, inBuilding, FIRE_TRAIL } from './layout.js';

const WP_V = `vec4 wPos4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wPos4 = instanceMatrix * wPos4;
#endif
wPos4 = modelMatrix * wPos4; vWP = wPos4.xyz;`;

// Road and track centrelines as segments for the terrain shader.
function roadSegments() {
  const segs = [], widths = [];
  const add = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { segs.push(new THREE.Vector4(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); widths.push(w); } };
  add(ROAD, 7.5); for (const t of TRACKS) add(t, 3.6);
  while (segs.length < 24) { segs.push(new THREE.Vector4(9999, 9999, 9999, 9999)); widths.push(1); }
  return { segs: segs.slice(0, 24), widths: widths.slice(0, 24) };
}

// The January fire's scar along the northern boundary: the same shape as scarAt() in layout.js.
const f1 = v => (Number.isInteger(v) ? v + '.0' : String(v));
const SCAR_GLSL = `float trailZ(float x){ ${FIRE_TRAIL.map(([x, z], i) => i === 0 ? `if (x <= ${f1(x)}) return ${f1(z)};` : `if (x <= ${f1(x)}) return mix(${f1(FIRE_TRAIL[i - 1][1])}, ${f1(z)}, (x - ${f1(FIRE_TRAIL[i - 1][0])}) / ${f1(x - FIRE_TRAIL[i - 1][0])});`).join(' ')} return ${f1(FIRE_TRAIL[FIRE_TRAIL.length - 1][1])}; }
  float scarAt(vec2 p){ float dz = p.y - trailZ(p.x);
    float north = 215.0 + 30.0 * sin(p.x * 0.021 + 1.3) + 16.0 * sin(p.x * 0.057 + 0.4), south = 24.0 + 8.0 * sin(p.x * 0.043 + 2.1);
    float band = smoothstep(-north, -north + 50.0, dz) * (1.0 - smoothstep(south - 12.0, south, dz));
    float ends = smoothstep(-340.0, -262.0, p.x) * (1.0 - smoothstep(268.0, 345.0, p.x));
    float isl = 1.0 - 0.85 * smoothstep(0.62, 0.86, sin(p.x * 0.031 + 0.7) * sin(p.y * 0.037 - 1.1) * 0.5 + 0.5);
    return band * ends * isl; }`;

export function terrainMesh(low) {
  // A grid that is fine near the farm (about 4 m) and coarse out at the horizon.
  const S = 2400, N = low ? 240 : 460, P = 1.45;
  const g = new THREE.PlaneGeometry(2, 2, N, N); g.rotateX(-Math.PI / 2);
  const warp = t => Math.sign(t) * Math.pow(Math.abs(t), P) * S / 2;
  const p = g.attributes.position, col = new Float32Array(p.count * 3), wet = new Float32Array(p.count), c = new THREE.Color();
  const wooded = new THREE.Color(0.86, 0.86, 0.8), creek = new THREE.Color(0.86, 0.94, 0.74);
  for (let i = 0; i < p.count; i++) {
    const x = warp(p.getX(i)) + 6, z = warp(p.getZ(i)) + 10; p.setXYZ(i, x, heightAt(x, z), z);
    const dc = distPoly(x, z, CREEK), hill = smooth(430, 820, Math.hypot(x / 1.2, z + 20)), cr = Math.exp(-(dc * dc) / 700);
    c.setRGB(1, 1, 1).lerp(wooded, hill * 0.55 * (1 - outbackAt(x, z) * 0.85)).lerp(creek, cr * 0.7);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; wet[i] = smooth(10, 3.2, dc);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aWet', new THREE.BufferAttribute(wet, 1)); g.computeVertexNormals();
  g.computeBoundingSphere();
  const rs = roadSegments();
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 }), {
    key: 'terrain', uniforms: { uSeg: { value: rs.segs }, uSegW: { value: rs.widths }, uRoad: { value: new THREE.Color('#b06e48') }, uFlower: WU.uFlower, uFrost: WU.uFrost },
    vHead: 'attribute float aWet; varying float vWet; varying vec3 vWP; varying vec3 vWN;', vEnd: WP_V + '\nvWN = normalize(mat3(modelMatrix) * objectNormal); vWet = aWet;',
    fHead: GROUND + `varying float vWet; varying vec3 vWP; varying vec3 vWN; uniform vec4 uSeg[24]; uniform float uSegW[24]; uniform vec3 uRoad; uniform float uFlower, uFrost, uScar, uRegrow;
      ${SCAR_GLSL}
      vec2 roadInfo(vec2 p){ float best = 9.0, w = 1.0; for (int i = 0; i < 24; i++){ vec4 s = uSeg[i]; vec2 pa = p - s.xy, ba = s.zw - s.xy; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.001), 0.0, 1.0); float d = length(pa - ba * h) / uSegW[i]; if (d < best){ best = d; w = uSegW[i]; } } return vec2(best, w); }`,
    fColor: `
      vec2 P = vWP.xz; float slope = 1.0 - clamp(vWN.y, 0.0, 1.0);
      vec3 c = groundColour(P, slope) * vColor;
      float fl = smoothstep(0.66, 0.84, fbm3(P * 0.045 + 9.0)) * step(0.62, vnoise(P * 3.1));
      c = mix(c, mix(vec3(0.42, 0.26, 0.58), vec3(0.86, 0.74, 0.22), step(0.5, vnoise(P * 0.08))), fl * uFlower * 0.85);
      float yd = length((P - vec2(${YARD[0]}.0, ${YARD[1]}.0)) / vec2(${YARD[2]}.0, ${YARD[3]}.0)) + (fbm3(P * 0.06) - 0.5) * 0.45;
      float ym = (1.0 - smoothstep(0.38, 0.78, yd)) * (0.75 + 0.25 * vnoise(P * 0.12));
      vec3 worn = uRoad * vec3(0.97, 0.93, 0.88) * (0.82 + 0.3 * vnoise(P * 1.4) + 0.1 * vnoise(P * 6.0));
      c = mix(c, worn, ym * 0.78);
      vec2 ri = roadInfo(P); float a = ri.x, wob = (vnoise(P * 0.35) - 0.5) * 0.14;
      float m = 1.0 - smoothstep(0.38 + wob, 0.6 + wob, a);
      vec3 dirt = uRoad * (0.86 + 0.22 * vnoise(P * 1.8) + 0.12 * (vnoise(P * 9.0) - 0.5));
      float rut = exp(-pow((a - 0.25) / 0.075, 2.0));
      dirt *= 1.0 - rut * 0.16; dirt = mix(dirt, dirt * vec3(1.08, 1.04, 0.96), smoothstep(0.1, 0.0, a) * 0.5);
      float crown = ri.y < 5.0 ? 1.0 - smoothstep(0.05, 0.13, a) : 0.0;
      c = mix(c, mix(dirt, c * 0.95, crown * 0.75), m);
      // Creek bed: damp grey-brown sand and silt, with darker mud at the waterline.
      vec3 sand = vec3(0.6, 0.53, 0.42) * (0.85 + 0.25 * vnoise(P * 0.9) + 0.1 * vnoise(P * 5.0));
      float wn = vnoise(P * 0.21) * 0.5 + vnoise(P * 0.9) * 0.25; c = mix(c, sand, smoothstep(0.25 + wn * 0.4, 0.75 + wn * 0.2, vWet) * 0.85); c *= 1.0 - smoothstep(0.8, 1.0, vWet) * 0.25;
      // The dam's clay floor and pushed-up bank.
      float dd = length(P - vec2(${DAM[0]}.0, ${DAM[1]}.0)) + (vnoise(P * 0.4) - 0.5) * 2.0;
      float damK = 1.0 - smoothstep(10.0, 16.5, dd);
      c = mix(c, vec3(0.6, 0.45, 0.32) * (0.85 + 0.25 * vnoise(P * 1.3)), damK * 0.85);
      // Photo grain over the season's colours (js/gfx/phototex.js). Red dirt everywhere the ground is bare, most on
      // the roads and the yard; gibber on the stony rises and out in the edge country; cracked clay in the dry
      // creek bed, the dam floor and the claypans, until rain closes the cracks; banded ironstone on steep faces.
      float A2 = aridAt(P), bareD = max(max(m, ym * 0.9), smoothstep(0.35, 0.9, A2) * 0.6);
      c = lay(c, photo2(tDirt, P, 7.0, 53.0), DIRT_L, 0.35 + 0.55 * bareD, 0.12 + 0.5 * max(m, ym * 0.8));
      float gk = smoothstep(0.42, 0.78, outbackAt(P) * 0.85 + (fbm3(P * 0.012 + 5.0) - 0.5) * 0.9 + slope * 2.5) * (1.0 - m) * (1.0 - ym);
      c = mix(c, lay(c, photo2(tGibber, P, 4.3, 31.0), GIBBER_L, 0.9, 0.55), gk);
      float claypan = smoothstep(0.7, 0.78, vnoise(P * 0.007 + 2.0)) * smoothstep(0.45, 0.8, A2) * (1.0 - m);
      float ck = clamp(smoothstep(0.3, 0.8, vWet) * uCreekDry + damK * 0.9 + claypan * 0.8, 0.0, 1.0) * (1.0 - uWetG * 0.7);
      c = mix(c, lay(c, texture2D(tClay, P / 6.0).rgb, CLAY_L, 0.95, 0.5), ck);
      float ik = smoothstep(0.1, 0.26, slope) * (1.0 - smoothstep(0.5, 0.9, vWet));
      c = mix(c, lay(c, texture2D(tIron, vec2(P.x + P.y, vWP.y * 3.0 + P.y * 0.3) / 14.0).rgb, IRON_L, 0.9, 0.7), ik);
      // After rain: water lying in the wheel ruts and the low spots.
      c = mix(c, mix(c * 0.4, uSkyRef, 0.5), clamp(puddleAt(P, slope) + rut * m * uWetG * 0.6, 0.0, 1.0) * 0.85 * (1.0 - smoothstep(0.5, 0.9, vWet)));
      // Burnt country: black ash and charcoal, orange scorched earth where it burnt hottest, then a green flush of
      // regrowth coming through as the months pass. The trail itself stays bare dirt.
      if (uScar > 0.001) {
        float sk = scarAt(P) * (0.75 + 0.25 * vnoise(P * 0.09)) * (1.0 - m * 0.85) * (1.0 - smoothstep(0.3, 0.9, vWet));
        float n1 = vnoise(P * 0.7), n2 = vnoise(P * 3.3), n3 = fbm3(P * 0.05);
        vec3 ash = mix(vec3(0.045, 0.04, 0.037), vec3(0.2, 0.19, 0.18), smoothstep(0.45, 0.85, n1 * 0.7 + n2 * 0.3));
        ash = mix(ash, vec3(0.42, 0.22, 0.12), smoothstep(0.66, 0.82, n3) * 0.6);
        c = mix(c, ash, clamp(sk * uScar * 1.5, 0.0, 0.94));
        float shoots = smoothstep(0.45, 0.75, vnoise(P * 1.9 + 3.0) * 0.6 + vnoise(P * 7.0) * 0.4);
        c = mix(c, vec3(0.36, 0.46, 0.2) * (0.8 + 0.4 * n2), sk * uRegrow * shoots * 0.75);
      }
      c = mix(c, vec3(0.86, 0.9, 0.93), uFrost * (0.5 + 0.4 * vnoise(P * 0.8)) * (1.0 - m));
      diffuseColor.rgb = c * cloudShade(P);`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true;
  return mesh;
}

// Paddock surfaces: soil and grass, broken up with noise so they don't read as flat tiles.
export function paddockMaterial(map, uni) {
  return patch(new THREE.MeshStandardMaterial({ color: 0x8a6a48, map, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1 }), {
    key: 'paddock', uniforms: { uPast: uni.uPast, uFrost: WU.uFrost, uFlower: WU.uFlower, uScald: uni.uScald || { value: 0 }, uBurn: uni.uBurn || { value: 0 } },
    vHead: 'varying vec3 vWP;', vEnd: WP_V,
    fHead: GROUND + 'varying vec3 vWP; uniform float uPast, uFrost, uFlower, uScald, uBurn;',
    fColor: `
      vec2 P = vWP.xz; float n1 = fbm(P * 0.028), n2 = vnoise(P * 0.33), n3 = vnoise(P * 2.2);
      vec3 b = diffuseColor.rgb * (0.78 + 0.36 * n1 + 0.12 * (n2 - 0.5) + 0.1 * (n3 - 0.5));
      vec3 past = groundColour(P, 0.0) * mix(vec3(1.0), diffuseColor.rgb * 1.6, 0.35);
      float fl = smoothstep(0.66, 0.84, fbm3(P * 0.045 + 9.0)) * step(0.62, vnoise(P * 3.1));
      past = mix(past, mix(vec3(0.42, 0.26, 0.58), vec3(0.86, 0.74, 0.22), step(0.5, vnoise(P * 0.08))), fl * uFlower * 0.85);
      b = mix(b, past, uPast);
      // Scalds: country in poor condition shows as pale, bare patches and cattle pads.
      float sc = smoothstep(0.52, 0.72, fbm(P * 0.021 + 3.1)) * uScald;
      b = mix(b, vec3(0.74, 0.58, 0.43) * (0.9 + 0.2 * n2), sc * 0.75);
      // Photo grain: red dirt between the tussocks, cracked clay on the scalds, puddles after rain.
      b = lay(b, photo2(tDirt, P, 7.0, 53.0), DIRT_L, 0.5 - uPast, 0.1);
      b = mix(b, lay(b, texture2D(tClay, P / 6.0).rgb, CLAY_L, 0.95, 0.45), sc * 0.85 * (1.0 - uWetG * 0.7));
      b = mix(b, b * vec3(0.7, 0.62, 0.6), uWetG * 0.4 * (1.0 - uPast * 2.2));
      b = mix(b, mix(b * 0.4, uSkyRef, 0.5), puddleAt(P, 0.0) * 0.6);
      // Burnt country: black ash with grey-white drifts, greening slowly from the edges.
      float bu = uBurn * smoothstep(0.18, 0.46, fbm(P * 0.017 + 7.0) + 0.25 * uBurn);
      b = mix(b, mix(vec3(0.075, 0.068, 0.06), vec3(0.26, 0.245, 0.225), smoothstep(0.55, 0.95, fbm(P * 0.09 + 2.0))), bu);
      b = mix(b, vec3(0.86, 0.9, 0.93), uFrost * (0.45 + 0.4 * n2));
      diffuseColor.rgb = b * cloudShade(P);`,
  });
}

export function neighbourMaterial(map) {
  return patch(new THREE.MeshStandardMaterial({ color: 0xffffff, map, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1 }), {
    key: 'neigh' + (map ? 'm' : ''), vHead: 'varying vec3 vWP;', vEnd: WP_V,
    fHead: 'varying vec3 vWP; uniform float uCloud, uTime;',
    fColor: 'vec2 P = vWP.xz; diffuseColor.rgb *= 0.8 + 0.32 * fbm(P * 0.022) + 0.08 * (vnoise(P * 0.4) - 0.5); float cs = fbm3(P * 0.0016 + uTime * vec2(0.0045, 0.0018)); diffuseColor.rgb *= 1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs);',
  });
}

// Water that reflects the sky: fresnel, wind ripples, a sun glint and muddy shallows.
export function waterMaterial(skyU, round = false) {
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false, defines: round ? { ROUND: 1 } : {},
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: new THREE.Color('#38432f') }, uMud: { value: new THREE.Color('#6a5a40') }, uDay: { value: 1 } }]),
    vertexShader: `#include <common>
      #include <fog_pars_vertex>
      varying vec3 vWP; varying vec2 vUv;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      uniform vec3 uDeep, uMud, top, hor, sunDir, sunCol; uniform float time, uWindW, uDay; varying vec3 vWP; varying vec2 vUv;
      float wav(vec2 p){ return fbm3(p * 0.7 + time * vec2(0.22, 0.09)) + 0.45 * vnoise(p * 2.6 - time * vec2(0.4, 0.6)); }
      void main(){
        vec2 p = vWP.xz; float e = 0.25, h0 = wav(p), hx = wav(p + vec2(e, 0.0)), hz = wav(p + vec2(0.0, e));
        float amp = 0.22 + uWindW * 0.16;
        vec3 n = normalize(vec3((h0 - hx) * amp, 1.0, (h0 - hz) * amp));
        vec3 v = normalize(cameraPosition - vWP);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 r = reflect(-v, n); r.y = abs(r.y);
        vec3 sky = mix(hor, top, pow(smoothstep(0.0, 0.6, r.y), 0.6));
        float sp = pow(max(dot(r, normalize(sunDir)), 0.0), 500.0) * 5.0 + pow(max(dot(r, normalize(sunDir)), 0.0), 24.0) * 0.1;
        #ifdef ROUND
        float edge = clamp(length(vUv - 0.5) * 2.0 - 0.3, 0.0, 1.0) * 0.6;
        #else
        float edge = abs(vUv.x - 0.5) * 2.0 * 0.75;
        #endif
        vec3 deep = mix(uDeep, uMud, smoothstep(0.35, 1.0, edge) * 0.8) * (0.9 + 0.2 * vnoise(p * 0.2)) * uDay;
        vec3 col = mix(deep, sky * 0.8, 0.06 + fres * 0.6) + sunCol * sp;
        float a = mix(0.95, 0.55, smoothstep(0.6, 1.0, edge));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(m.uniforms, { top: skyU.top, hor: skyU.hor, sunDir: skyU.sunDir, sunCol: skyU.sunCol, time: WU.uTime, uWindW: WU.uWind, uNz: NZ });
  return m;
}

// Merge geometries carrying position, normal and colour (and an optional aTop).
export function mergeGeos(geos) {
  const parts = geos.map(g => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), top = new Float32Array(total);
  let o = 0;
  for (const g of parts) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + n) * 3);
    if (g.attributes.aTop) top.set(g.attributes.aTop.array, o);
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('aTop', new THREE.BufferAttribute(top, 1));
  return out;
}
export function tintGeo(g, c) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); const col = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export function withTop(g) { g = g.index ? g.toNonIndexed() : g; g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, n = p.count, t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = (p.getY(i) - b.min.y) / Math.max(0.001, b.max.y - b.min.y); g.setAttribute('aTop', new THREE.BufferAttribute(t, 1)); return g; }

// A grass blade: a tapered, bent strip.
export function blade(angle, lean, h, w, segs = 2) {
  const ca = Math.cos(angle), sa = Math.sin(angle), px = -sa * w, pz = ca * w, pos = [];
  const pt = (t, side) => { const bend = lean * t * t, ww = (1 - t * 0.85) * side; return [ca * bend + px * ww, h * t * (1 - lean * 0.25 * t), sa * bend + pz * ww]; };
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs, a = pt(t0, 1), b = pt(t0, -1), c = pt(t1, 1), d = pt(t1, -1);
    pos.push(...a, ...b, ...c, ...c, ...b, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { n.setY(i, Math.abs(n.getY(i)) + 0.8); } n.needsUpdate = true; g.normalizeNormals();
  return g;
}
export function tussockGeo(seed, n = 14, h = 1, spread = 0.5) { const r = rng(seed), parts = []; for (let i = 0; i < n; i++) parts.push(blade(r() * Math.PI * 2, spread * (0.4 + r() * 0.8), h * (0.55 + r() * 0.6), 0.035 + r() * 0.025)); return withTop(mergeGeos(parts)); }

function displacedBlob(seed, detail, amt, sx, sy, sz, colA, colB, smoothN = false) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rng(seed), v = new THREE.Vector3();
  const h = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453; return s - Math.floor(s); };
  const map = new Map();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.x.toFixed(3) + v.y.toFixed(3) + v.z.toFixed(3); if (!map.has(k)) map.set(k, 1 + (h(v.x * 3, v.y * 3, v.z * 3) - 0.5) * amt + Math.sin(v.x * 2.3 + v.z * 1.7 + seed) * amt * 0.3); v.multiplyScalar(map.get(k)); p.setXYZ(i, v.x * sx, v.y * sy, v.z * sz); }
  g.computeVertexNormals();
  if (smoothN) { const nn = g.attributes.normal, acc = new Map(); for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); const a = acc.get(k) || [0, 0, 0]; a[0] += nn.getX(i); a[1] += nn.getY(i); a[2] += nn.getZ(i); acc.set(k, a); } for (let i = 0; i < p.count; i++) { const a = acc.get(p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3)); const L = Math.hypot(...a) || 1; nn.setXYZ(i, a[0] / L, a[1] / L, a[2] / L); } }
  const ng = g.index ? g.toNonIndexed() : g, np = ng.attributes.position, col = new Float32Array(np.count * 3), a = new THREE.Color(colA), b = new THREE.Color(colB), c = new THREE.Color();
  for (let i = 0; i < np.count; i++) { const t = h(Math.floor(np.getX(i) * 4), Math.floor(np.getY(i) * 4), Math.floor(np.getZ(i) * 4)); c.copy(a).lerp(b, t); if (np.getY(i) < 0) c.multiplyScalar(0.75); col.set([c.r, c.g, c.b], i * 3); }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!smoothN) ng.computeVertexNormals();
  return ng;
}
export function rockGeo(seed) {
  const g = displacedBlob(seed, 1, 0.6, 1, 0.55, 0.85, '#776f63', '#9a907c');
  // Lichen flecks on upward faces.
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i += 3) { const s = Math.sin(i * 7.31 + seed) * 43758.5; if (n.getY(i) > 0.5 && s - Math.floor(s) < 0.22) for (let k = 0; k < 3; k++) c.setXYZ(i + k, 0.78, 0.55, 0.26); }
  return g;
}
export function shrubGeo(seed, colA = '#7d8a6a', colB = '#a5ad8f') {
  const r = rng(seed), parts = [];
  for (let i = 0; i < 5; i++) { const b = displacedBlob(seed + i * 7, 2, 0.45, 0.7 + r() * 0.4, 0.55 + r() * 0.3, 0.7 + r() * 0.4, colA, colB, true); b.translate((r() - 0.5) * 1.1, 0.45 + r() * 0.35, (r() - 0.5) * 1.1); parts.push(b); }
  return withTop(mergeGeos(parts));
}

// Scattered tussocks, reeds, rocks, saltbush and fallen timber across the run (not in paddocks, roads or the yard).
export function groundCover(low, scene) {
  const out = { meshes: [] }, r = rng(808), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pv = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const water = (x, z) => distPoly(x, z, CREEK) < 6 || Math.hypot(x - DAM[0], z - DAM[1]) < 12;
  const free = (x, z) => !inAnyPad(x, z, -1.5) && !nearRoad(x, z, 5) && !inYard(x, z, 0.3) && !inBuilding(x, z) && !water(x, z) && Math.hypot(x + 24, z + 16) > 13;
  const grassMat = patch(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, vertexColors: true }), {
    key: 'tussock', vHead: 'attribute float aTop; uniform float uTime, uWind; varying float vTop; varying vec3 vIP;',
    vBegin: `vTop = aTop; vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vIP = ip.xyz; float ph = uTime * 1.6 + ip.x * 0.11 + ip.z * 0.07; transformed.x += (sin(ph) + 0.4 * sin(ph * 2.1)) * 0.1 * uWind * aTop * aTop; transformed.z += cos(ph * 0.8) * 0.05 * uWind * aTop * aTop;`,
    fHead: 'varying float vTop; varying vec3 vIP; uniform vec3 uDry, uLush, uTint; uniform float uGreen, uCloud, uTime;',
    uniforms: { uTint: { value: new THREE.Color(1, 1, 1) } },
    fColor: `float g = clamp(uGreen + (fbm3(vIP.xz * 0.0035) - 0.5) * 0.75 + (vnoise(vIP.xz * 0.21) - 0.5) * 0.5, 0.0, 1.0);
      vec3 tc = mix(uDry * vec3(1.12, 1.06, 0.92), uLush * vec3(0.92, 1.02, 0.9), g) * uTint;
      tc = mix(tc, uDry * vec3(1.25, 1.15, 0.95), smoothstep(0.75, 1.0, vTop) * 0.45);
      float cs = fbm3(vIP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018));
      diffuseColor.rgb = tc * (0.55 + 0.55 * vTop) * vColor * (1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs));`,
    fNormal: '#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif',
  });
  const place = (geo, mat, list, shadow = false) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, z, sc, sy = 1, tilt = 0, b = 1], i) => { q.setFromAxisAngle(up, r() * 6.283); if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt)); m4.compose(pv.set(x, heightAt(x, z) - 0.05, z), q, s.set(sc, sc * sy, sc)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setScalar(b)); });
    im.castShadow = shadow; im.receiveShadow = true; scene.add(im); out.meshes.push(im); return im;
  };
  // Tussocks.
  const tus = [], want = low ? 3500 : 9000;
  for (let tries = 0; tus.length < want && tries < want * 6; tries++) {
    const x = (r() - 0.5) * 520, z = -350 + r() * 640;
    if (!free(x, z)) { if (!(inAnyPad(x, z, -1.5) && !inAnyPad(x, z, 2.5) && r() < 0.45)) continue; }
    if (r() > 0.35 + 0.65 * (Math.sin(x * 0.05 + 1) * Math.cos(z * 0.043) * 0.5 + 0.5)) continue;
    tus.push([x, z, 0.8 + r() * 0.9, 0.8 + r() * 0.5, 0, 0.75 + r() * 0.45]);
  }
  const tg = [tussockGeo(1, 14, 1, 0.5), tussockGeo(2, 10, 1.3, 0.35), tussockGeo(3, 18, 0.7, 0.7)];
  out.tussocks = [0, 1].map(k => { const im = place(tg[k], grassMat, tus.filter((_, i) => i % 3 === k)); im.userData.scar = 'grass'; return im; });
  // The third set stands as photo cards (js/gfx/photos.js); model() builds them the old way if the photo never arrives.
  out.tuft = { list: tus.filter((_, i) => i % 3 === 2), model: () => { place(tg[2], grassMat, out.tuft.list).userData.scar = 'grass'; } };
  // Reeds along the creek.
  const reeds = [];
  for (let i = 0; i < CREEK.length - 1; i++) { const [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L; for (let k = 0; k < L / (low ? 2.6 : 1.1); k++) { const t = r(), side = r() < 0.5 ? -1 : 1, off = 4.5 + r() * 4; const x = lerp(ax, bx, t) + nx * off * side, z = lerp(az, bz, t) + nz * off * side; if (Math.abs(x) > 600 || Math.abs(z) > 500 || nearRoad(x, z, 6)) continue; reeds.push([x, z, 1 + r() * 0.8, 1.6 + r() * 0.8, 0, 0.7 + r() * 0.4]); } }
  const reedMat = grassMat.clone(); reedMat.onBeforeCompile = grassMat.onBeforeCompile; reedMat.customProgramCacheKey = () => 'reed';
  const reedU = { value: new THREE.Color(0.62, 0.95, 0.62) };
  const ob = grassMat.onBeforeCompile; reedMat.onBeforeCompile = sh => { ob(sh); sh.uniforms.uTint = reedU; };
  place(tussockGeo(9, 11, 1.4, 0.25), reedMat, reeds);
  // Rocks: outcrops on the Jump-Up, the creek banks and the low rises.
  const rocks = [];
  const outcrop = (cx, cz, n, rad, sc) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (nearRoad(x, z, 4) || inYard(x, z, 0.7) || inBuilding(x, z, 2)) continue; rocks.push([x, z, sc * (0.4 + r() * r() * 2.2), 0.8 + r() * 0.5, (r() - 0.5) * 0.4, 0.8 + r() * 0.35]); } };
  for (const [x, z] of [[120, -120], [160, -80], [100, -70], [150, -140]]) outcrop(x, z, 16, 14, 1);
  for (const [x, z] of [[-196, -150], [-208, -60], [-186, 150], [-90, 232]]) outcrop(x, z, 10, 9, 0.9);
  for (let i = 0; i < (low ? 14 : 30); i++) { const a = r() * 6.28, d = 470 + r() * 380; outcrop(Math.cos(a) * d * 1.2, Math.sin(a) * d - 20, 6, 12, 2.4); }
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 480, z = -240 + r() * 520; if (free(x, z)) rocks.push([x, z, 0.3 + r() * 0.6, 0.7, 0, 0.9]); }
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
  const rg = [rockGeo(3), rockGeo(8), rockGeo(13)];
  [0, 1, 2].forEach(k => place(rg[k], rockMat, rocks.filter((_, i) => i % 3 === k), true));
  // Saltbush and wattle scrub along fences, the creek and roadsides.
  const shrubs = [];
  for (let i = 0; i < (low ? 160 : 420); i++) {
    let x, z; const pick = r();
    if (pick < 0.4) { const i0 = Math.floor(r() * (CREEK.length - 1)), [ax, az] = CREEK[i0], [bx, bz] = CREEK[i0 + 1], t = r(); x = lerp(ax, bx, t) + (r() - 0.5) * 30; z = lerp(az, bz, t) + (r() - 0.5) * 30; }
    else if (pick < 0.75) { const c = Object.values(PAD_GEO)[Math.floor(r() * 7)], k = Math.floor(r() * 4), t = r(); x = lerp(c[k][0], c[(k + 1) % 4][0], t) + (r() - 0.5) * 7; z = lerp(c[k][1], c[(k + 1) % 4][1], t) + (r() - 0.5) * 7; }
    else { x = (r() - 0.5) * 900; z = -400 + r() * 800; }
    if (!free(x, z) || Math.abs(x) > 600) continue;
    shrubs.push([x, z, 0.9 + r() * 1.1, 0.8 + r() * 0.4, 0, 0.8 + r() * 0.35]);
  }
  // A few silvery saltbush mounds; the rest become leafy scrub (built by the world, which owns the leaf material).
  const shrubMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { key: 'shrub', fHead: 'uniform float uGreen;', fColor: 'diffuseColor.rgb *= 0.9 + uGreen * 0.15;' });
  place(shrubGeo(6, '#8a917c', '#b1b39f'), shrubMat, shrubs.filter((_, i) => i % 4 === 0), true).userData.scar = 'grass';
  out.scrub = shrubs.filter((_, i) => i % 4 !== 0);
  // Fallen limbs near the big gums by the creek.
  const logs = [];
  for (let i = 0; i < 34; i++) { const i0 = Math.floor(r() * (CREEK.length - 1)), [ax, az] = CREEK[i0], [bx, bz] = CREEK[i0 + 1], t = r(); const x = lerp(ax, bx, t) + (r() - 0.5) * 34, z = lerp(az, bz, t) + (r() - 0.5) * 34; if (!free(x, z) || Math.abs(x) > 500) continue; logs.push([x, z, 0.8 + r() * 0.8, 1, Math.PI / 2 + (r() - 0.5) * 0.2, 0.85 + r() * 0.3]); }
  const lg = new THREE.CylinderGeometry(0.28, 0.42, 7, 6, 3); lg.translate(0, 0, 0);
  const lp = lg.attributes.position; for (let i = 0; i < lp.count; i++) lp.setX(i, lp.getX(i) + Math.sin(lp.getY(i) * 0.6) * 0.35);
  lg.computeVertexNormals(); const logG = tintGeo(lg, '#a59b8c'); logG.translate(0, 0, -0.32);
  const logMesh = place(logG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), logs, true); logMesh.userData.scar = 'log';
  // Lay logs flat: their local Y is along the log, so rotate each about X and lift to the ground.
  logs.forEach(([x, z, sc], i) => { q.setFromEuler(new THREE.Euler(Math.PI / 2, r() * 6.28, 0, 'YXZ')); m4.compose(pv.set(x, heightAt(x, z) + 0.25, z), q, s.set(sc, sc, sc)); logMesh.setMatrixAt(i, m4); });
  out.counts = { tussocks: tus.length, reeds: reeds.length, rocks: rocks.length, shrubs: shrubs.length, logs: logs.length };
  return out;
}
