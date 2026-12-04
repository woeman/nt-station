// Photo textures for the 3D station (assets/textures, listed as gfx:<name> in js/assets.js). They are optional,
// like every other picture: the world is built first with its painted stand-ins, and each photo takes over when
// (and only if) it loads. Every surface that uses a photo shares the one image on the graphics card; a material
// that needs its own repeat gets a clone that points at the same image.
//   photo(name, opts)  -> Promise<THREE.Texture | null>
//   PHOTO              the ground photos as shared shader uniforms (flat stand-ins until the files arrive)
//   PHOTO_GLSL         the helpers the ground shaders use to lay a photo over the season's colour
import * as THREE from 'three';
import * as Art from '../assets.js';

const loader = new THREE.TextureLoader(), base = new Map();
function load(name) {
  if (!base.has(name)) base.set(name, Art.resolve(`gfx:${name}`).then(r => r ? new Promise(res => loader.load(r.url, t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; res(t); }, undefined, () => res(null))) : null).catch(() => null));
  return base.get(name);
}
// A plant cut-out: the see-through pixels of the picture are white underneath, and the smaller copies the graphics
// card makes for distance (mipmaps) would blend that white into the plant's edge, so far plants sparkle. Paint the
// plant's own average colour under the see-through part first.
function cutout(b) {
  try {
    const im = b.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data; let r = 0, g = 0, bl = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 200) { r += a[i]; g += a[i + 1]; bl += a[i + 2]; n++; }
    if (!n) return b; r /= n; g /= n; bl /= n;
    for (let i = 0; i < a.length; i += 4) { const k = a[i + 3] / 255; if (k < 0.98) { a[i] = a[i] * k + r * (1 - k); a[i + 1] = a[i + 1] * k + g * (1 - k); a[i + 2] = a[i + 2] * k + bl * (1 - k); } }
    x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t;
  } catch { return b; }
}
export async function photo(name, { repeat = null, rotate = 0, clampEdge = false, aniso = 4, plant = false } = {}) {
  const b = await load(name); if (!b) return null;
  if (plant) return cutout(b);
  if (!repeat && !rotate && !clampEdge && aniso === 4) return b;
  const t = b.clone(); // shares the image and its upload
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  if (rotate) { t.center.set(0.5, 0.5); t.rotation = rotate; }
  if (clampEdge) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

// Mean colour of each ground photo in linear light, so a 1 x 1 stand-in changes nothing until the photo loads,
// and so the shader can keep the season's own brightness and take only the photo's grain and hue.
const MEAN = { dirt: [0.518, 0.12, 0.038], gibber: [0.181, 0.075, 0.048], clay: [0.321, 0.119, 0.066], iron: [0.5, 0.188, 0.099], bark: [0.708, 0.613, 0.53], steel: [0.198, 0.201, 0.192] };
const FILE = { dirt: 'red-dirt', gibber: 'gibber-gravel', clay: 'cracked-clay', iron: 'banded-ironstone', bark: 'gum-bark-pale', steel: 'riveted-steel' };
const flat = ([r, g, b]) => { const c = new THREE.Color().setRGB(r, g, b).convertLinearToSRGB(); const t = new THREE.DataTexture(new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export const PHOTO = Object.fromEntries(Object.keys(MEAN).map(k => ['t' + k[0].toUpperCase() + k.slice(1), { value: flat(MEAN[k]) }]));
const lum = ([r, g, b]) => (0.3 * r + 0.59 * g + 0.11 * b).toFixed(4);
// photo2: one photo at two sizes, the second turned, so no repeat lines up with itself. lay: put the photo's grain
// (k) and some of its own colour (chroma) over a ground colour c, keeping c's brightness.
export const PHOTO_GLSL = `
uniform sampler2D tDirt, tGibber, tClay, tIron;
const float DIRT_L = ${lum(MEAN.dirt)}, GIBBER_L = ${lum(MEAN.gibber)}, CLAY_L = ${lum(MEAN.clay)}, IRON_L = ${lum(MEAN.iron)};
vec3 photo2(sampler2D t, vec2 p, float s1, float s2) { return 0.5 * (texture2D(t, p / s1).rgb + texture2D(t, (mat2(0.8, 0.6, -0.6, 0.8) * p) / s2 + 0.37).rgb); }
vec3 lay(vec3 c, vec3 t, float meanL, float k, float chroma) {
  float l = clamp(dot(t, vec3(0.3, 0.59, 0.11)) / meanL, 0.25, 2.4), cl = dot(c, vec3(0.3, 0.59, 0.11));
  return mix(c * mix(1.0, l, k), t * (cl / meanL), chroma * k);
}`;
export const BARK_L = lum(MEAN.bark), STEEL_L = lum(MEAN.steel);
// Fetch the ground photos and swap them into the shared uniforms. Resolves with how many arrived.
export async function loadGroundPhotos() {
  let n = 0;
  await Promise.all(Object.keys(MEAN).map(async k => { const t = await photo(FILE[k], k === 'dirt' ? { aniso: 8 } : {}); if (t) { const u = PHOTO['t' + k[0].toUpperCase() + k.slice(1)], old = u.value; u.value = t; old.dispose(); n++; } }));
  return n;
}
