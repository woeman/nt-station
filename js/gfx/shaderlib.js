// Shared GLSL: value noise, fbm, the farm's ground colouring and drifting cloud shadows.
import * as THREE from 'three';
import { OUTBACK_GLSL } from './layout.js';
import { PHOTO, PHOTO_GLSL } from './phototex.js';

// Value noise. The four corner values of each lattice cell sit in one texel of a small texture (uNz), so a
// sample is one texture read and three blends. It used to hash each corner in the shader: about fifty
// operations a sample, and the ground alone takes more than sixty samples for every pixel on screen, which made
// the ground's colouring the largest single cost of a frame. The pattern repeats every 256 cells, far too wide to see.
const NZ_SIZE = 256;
function noiseTexture() {
  const n = NZ_SIZE, r = rng(20261225), h = new Uint8Array(n * n), d = new Uint8Array(n * n * 4);
  for (let i = 0; i < h.length; i++) h[i] = Math.floor(r() * 256);
  const at = (x, y) => h[(y % n) * n + (x % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = (y * n + x) * 4; d[o] = at(x, y); d[o + 1] = at(x + 1, y); d[o + 2] = at(x, y + 1); d[o + 3] = at(x + 1, y + 1); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
/** The noise texture's uniform. Every material that includes NOISE needs it (patch() adds it; raw shaders add `uNz: NZ`). */
export const NZ = { get value() { return (NZ._t ||= noiseTexture()); }, set value(v) { NZ._t = v; } };
export const NOISE = `
uniform sampler2D uNz;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = p - i; vec2 u = f * f * (3.0 - 2.0 * f);
  vec4 c = texture2D(uNz, (i + 0.5) * ${1 / NZ_SIZE});
  return mix(mix(c.r, c.g, u.x), mix(c.b, c.a, u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return v; }
float fbm3(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++){ v += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return v; }
`;
export const GROUND = `
uniform vec3 uDry, uLush, uSoil, uRed, uSalt, uSand, uSkyRef; uniform float uGreen, uCloud, uTime, uWet, uArid, uWetG, uCreekDry;
${PHOTO_GLSL}
// Standing water after rain: puddles in the low spots, showing the sky.
float puddleAt(vec2 p, float slope) { return smoothstep(0.8 - 0.07 * uWetG, 0.84 - 0.07 * uWetG, vnoise(p * 0.11) * 0.6 + vnoise(p * 0.47) * 0.4) * smoothstep(0.25, 0.6, uWetG) * (1.0 - smoothstep(0.02, 0.07, slope)); }
${OUTBACK_GLSL}
// How far the country has turned towards the outback here: the whole farm in a dry run, the north always more so.
float aridAt(vec2 p) { float ob = outbackAt(p); return clamp(uArid * 0.62 + ob * (0.45 + 0.55 * uArid) + (fbm3(p * 0.0045 + 4.0) - 0.5) * 0.3, 0.0, 1.0); }
// Red earth with sand drifts, saltbush and bluebush speckle and gibber.
vec3 aridGround(vec2 p, float mid, float fine) {
  vec3 red = mix(uRed, uSand, smoothstep(0.42, 0.8, mid)) * (0.84 + 0.3 * fine);
  float salt = smoothstep(0.58, 0.78, vnoise(p * 0.55) * 0.7 + vnoise(p * 2.7) * 0.3);
  red = mix(red, uSalt * (0.85 + 0.25 * fine), salt * 0.62);
  float gib = step(0.86, vnoise(p * 4.1)) * smoothstep(0.5, 0.7, mid);
  return mix(red, uRed * 0.55, gib * 0.5);
}
vec3 groundColour(vec2 p, float slope) {
  float big = fbm3(p * 0.0035), mid = fbm(p * 0.021 + 3.1), fine = vnoise(p * 0.42), speck = vnoise(p * 2.3);
  float g = clamp(uGreen + (big - 0.5) * 0.75 + (mid - 0.5) * 0.4, 0.0, 1.0);
  vec3 grass = mix(uDry, uLush, g);
  grass = mix(grass, uDry * vec3(1.1, 1.02, 0.84), smoothstep(0.55, 0.82, mid) * 0.32 * (1.0 - g * 0.5));
  float bare = smoothstep(0.7, 0.9, mid * 0.62 + fine * 0.38 + (1.0 - g) * 0.1);
  vec3 c = mix(grass, uSoil, bare * 0.6);
  c = mix(c, uSoil * 0.86, smoothstep(0.05, 0.2, slope) * 0.6);
  float A = aridAt(p);
  c = mix(c, aridGround(p, mid, fine), smoothstep(0.3, 0.95, A + (mid - 0.5) * 0.25) * (1.0 - g * 0.5));
  // Rain-dark ground: wet soil is deeper and redder than dry, most where it is bare.
  c = mix(c, c * vec3(0.7, 0.62, 0.6), uWetG * 0.5 * (1.0 - g * 0.55));
  return c * (0.84 + 0.26 * fine + 0.1 * (speck - 0.5));
}
float cloudShade(vec2 p) { float cs = fbm3(p * 0.0016 + uTime * vec2(0.0045, 0.0018)); return (1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs)) * (1.0 - uWet * 0.24); }
`;
// World-space position in the vertex shader, instancing-aware.
export const WPOS = `
vec4 wPos4 = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
wPos4 = instanceMatrix * wPos4;
#endif
wPos4 = modelMatrix * wPos4; vWP = wPos4.xyz;`;

// Shared uniforms the whole scene reads: time, wind, season colours and cloud cover.
export const WU = {
  uTime: { value: 0 }, uWind: { value: 1 }, uScar: { value: 0 }, uRegrow: { value: 0 }, uCloud: { value: 0.3 }, uGreen: { value: 0.4 },
  uDry: { value: new THREE.Color('#bda46c') }, uLush: { value: new THREE.Color('#7f9450') }, uSoil: { value: new THREE.Color('#8b6143') }, uFlower: { value: 0 }, uFrost: { value: 0 }, uWet: { value: 0 },
  uWetG: { value: 0 }, uCreekDry: { value: 1 }, uSkyRef: { value: new THREE.Color('#9fb0bd') }, ...PHOTO,
  uArid: { value: 0.5 }, uRed: { value: new THREE.Color('#a2593b') }, uSalt: { value: new THREE.Color('#8e9886') }, uSand: { value: new THREE.Color('#c79b6b') },
};

// Patch a built-in material's shaders. key must be unique per variant, so three.js compiles each one.
export function patch(mat, o) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WU, o.uniforms || {}); sh.uniforms.uNz = NZ;
    let v = sh.vertexShader, f = sh.fragmentShader;
    v = v.replace('#include <common>', '#include <common>\n' + NOISE + (o.vHead || ''));
    if (o.vBegin) v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vBegin);
    if (o.vEnd) v = v.replace('#include <project_vertex>', o.vEnd + '\n#include <project_vertex>');
    f = f.replace('#include <common>', '#include <common>\n' + NOISE + (o.fHead || ''));
    if (o.fColor) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.fColor);
    if (o.fNormal) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + o.fNormal);
    if (o.fEnd) f = f.replace('#include <dithering_fragment>', o.fEnd + '\n#include <dithering_fragment>');
    sh.vertexShader = v; sh.fragmentShader = f;
    if (o.onShader) o.onShader(sh);
  };
  mat.customProgramCacheKey = () => o.key;
  return mat;
}
export function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
