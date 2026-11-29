// The 3D farm: land, paddocks and crops, eucalypts, the homestead yard, animals, weather and light.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeComposer } from './gfx/post.js';
import { COSMETICS } from './data.js';
import { WU, NOISE, rng } from './gfx/shaderlib.js';
import { makeSky } from './gfx/sky.js';
import * as TX from './gfx/textures.js';
import { gumGeometry, treeMaterials, shrubGeometry } from './gfx/trees.js';
import { terrainMesh, paddockMaterial, neighbourMaterial, waterMaterial, groundCover, mergeGeos, tintGeo, withTop, blade, tussockGeo } from './gfx/ground.js';
import { BuildingMethods, mBox, gableRoof, hipRoof } from './gfx/buildings.js';
import { FaunaMethods } from './gfx/fauna.js';
import { AtmosMethods } from './gfx/atmos.js';
import { WeatherMethods } from './gfx/weather.js';
import { SceneryMethods } from './gfx/scenery.js';
import { OutbackMethods } from './gfx/outback.js';
import { SiteMethods } from './gfx/sites.js';
import { WalkMethods } from './gfx/walk.js';
import { ModelMethods } from './gfx/models.js';
import { MomentMethods } from './gfx/moments.js';
import { WildlifeMethods } from './gfx/wildlife.js';
import { FireScarMethods } from './gfx/firescar.js';
import { PAD_GEO, CREEK, ROAD, outbackAt, creekWater, heightAt, lerp, smooth, distPoly, bilin, inAnyPad, nearRoad, inYard, inBuilding } from './gfx/layout.js';
export { PAD_GEO, heightAt };
// A stable 0..1 hash of a position, for thinning scenery without touching any random stream.
const hash01 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const COS = Object.fromEntries(COSMETICS.filter(c => c.options).map(c => [c.id, c.options.map(o => [o[0], o[2], o[3]])]));

// ---------- Crop geometries (base at y = 0, about 1 unit tall) ----------
// Bend normals skywards so a field of plants shades like a canopy rather than a heap of prisms.
function upNormals(g, k = 0.9) { const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.y += k; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
function cerealGeo(heads = true, n = 9, seed = 7) {
  const parts = [], r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, h = 0.75 + r() * 0.35, lean = 0.1 + r() * 0.22;
    parts.push(blade(a, lean, h, 0.04));
    if (heads && i < 6) { const e = new THREE.CylinderGeometry(0.035, 0.055, 0.28, 5, 1, true); e.rotateZ((r() - 0.5) * 0.4); e.translate(Math.cos(a) * lean * 0.9, h + 0.06, Math.sin(a) * lean * 0.9); parts.push(e); }
  }
  return upNormals(withTop(mergeGeos(parts.map(p => tintGeo(p, '#ffffff')))), 0.55);
}
function canolaGeo() {
  const parts = [], r = rng(11);
  for (let i = 0; i < 7; i++) parts.push(blade(r() * Math.PI * 2, 0.3, 0.7 + r() * 0.2, 0.09));
  for (let i = 0; i < 6; i++) { const f = new THREE.IcosahedronGeometry(0.12 + r() * 0.07, 1); f.scale(1, 0.75, 1); f.translate((r() - 0.5) * 0.45, 0.86 + r() * 0.22, (r() - 0.5) * 0.45); parts.push(f); }
  return upNormals(withTop(mergeGeos(parts.map(p => tintGeo(p, '#ffffff')))), 0.7);
}
function sorghumGeo() {
  const parts = [], r = rng(5);
  const stalk = new THREE.CylinderGeometry(0.035, 0.055, 1.35, 5); stalk.translate(0, 0.67, 0); parts.push(stalk);
  for (let i = 0; i < 5; i++) { const b = blade(r() * Math.PI * 2, 0.5, 0.95, 0.075); b.translate(0, 0.15 + i * 0.12, 0); parts.push(b); }
  const head = new THREE.IcosahedronGeometry(0.11, 1); head.scale(1, 1.6, 1); head.translate(0, 1.48, 0); parts.push(head);
  return upNormals(withTop(mergeGeos(parts.map(p => tintGeo(p, '#ffffff')))), 0.7);
}

const C = c => new THREE.Color(c);
function cropColours(type, s) {
  const mix = (a, b, t) => C(a).lerp(C(b), Math.max(0, Math.min(1, t)));
  return cropColours0(type, s, mix).map(c => c.multiplyScalar(1.1));
}
function cropColours0(type, s, mix) {
  if (type === 'wheat' || type === 'barley') {
    const gold = type === 'wheat' ? '#c49a48' : '#cdb171';
    return [mix('#4c6a2c', gold, (s - 0.68) / 0.18), mix('#6a8a3a', type === 'wheat' ? '#d2ae5e' : '#d8c488', (s - 0.66) / 0.18)];
  }
  if (type === 'canola') {
    if (s < 0.5) return [C('#4a6a32'), C('#5c7c3a')];
    if (s < 0.78) return [C('#5d7a35'), mix('#c9c234', '#f5d726', (s - 0.5) / 0.12)];
    return [mix('#6b7340', '#8a7646', (s - 0.78) / 0.2), mix('#86843f', '#9a8048', (s - 0.78) / 0.2)];
  }
  if (type === 'sorghum') return [mix('#52702e', '#a08c55', (s - 0.75) / 0.25), mix('#6b8a3a', '#a4502a', (s - 0.55) / 0.3)];
  return [C('#6d7c3c'), C('#8a9550')];
}

const CROP_VS = `
attribute float aTop; attribute vec2 aUV;
uniform float uTime, uWind, uCut, uReveal, uPasses;
varying float vTop, vCut; varying vec3 vWP;
float done(float prog, vec2 uv) {
  float band = floor(uv.y * uPasses);
  float i = floor(prog); float f = prog - i;
  float dir = mod(band, 2.0) < 0.5 ? uv.x : 1.0 - uv.x;
  return band < i ? 1.0 : (band > i ? 0.0 : step(dir, f));
}`;
const CROP_BEGIN = `#include <begin_vertex>
  vTop = aTop;
  float cut = uCut > 0.0 ? done(uCut, aUV) : 0.0;
  float vis = uReveal < uPasses ? done(uReveal, aUV) : 1.0;
  vCut = cut;
  transformed.y *= mix(1.0, 0.16, cut) * vis;
  transformed.xz *= mix(1.0, 0.7, cut) * max(vis, 0.001);
  vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float ph = uTime * 1.7 + ip.x * 0.09 + ip.z * 0.06;
  float gust = 0.6 + 0.6 * sin(uTime * 0.6 - ip.x * 0.02 + ip.z * 0.01);
  float sway = (sin(ph) + 0.4 * sin(ph * 2.3 + 1.7)) * uWind * gust * aTop * aTop * 0.14 * (1.0 - cut);
  transformed.x += sway; transformed.z += sway * 0.5;
  vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`;

export class World {
  constructor(canvas, { low = false } = {}) {
    this.low = low;
    // A tablet on High starts a little lighter than a desktop (resolution and shadow detail); adapt() steps
    // down further if it still struggles.
    this.touch = matchMedia('(pointer: coarse)').matches;
    const R = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1 : this.touch ? 1.25 : 1.5));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xd8b99a, 420, 1500);
    this.camera = new THREE.PerspectiveCamera(30, 1, 2, 6000);
    this.camera.position.set(235, 140, 330);
    const ctl = this.controls = new OrbitControls(this.camera, canvas);
    ctl.target.set(0, 0, 10); ctl.enableDamping = true; ctl.dampingFactor = 0.08;
    ctl.minDistance = 40; ctl.maxDistance = 950; ctl.minPolarAngle = 0.28; ctl.maxPolarAngle = 1.4; ctl.screenSpacePanning = false;
    ctl.zoomSpeed = 0.8; ctl.rotateSpeed = 0.55;
    // On a touch screen: one finger turns, two pinch to zoom and slide. Fingers cover less ground than a mouse.
    ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    if (matchMedia('(pointer: coarse)').matches) { ctl.rotateSpeed = 0.8; ctl.panSpeed = 1.2; }
    this.U = { time: WU.uTime, wind: WU.uWind };
    this.clock = new THREE.Clock();
    this.tod = 16.2; this.rain = 0; this.dryness = 0; this.arid = 0.5; this.aridTarget = null; this.green = 0.4; this.cloud = 0.2; this.season = 'Autumn';
    this.jobs = []; this.pads = {}; this.sheep = []; this.focusAnim = null; this.onPick = null; this.onHover = null;
    this.mats = {};
    if (!low) { const pp = makeComposer(R, this.scene, this.camera); this.composer = pp.composer; this.bloom = pp.bloom; this.grade = pp.grade; }
    this.timings = {}; const T0 = performance.now(); let tp = T0;
    const step = (name, f) => { f(); const t = performance.now(); this.timings[name] = Math.round(t - tp); tp = t; };
    step('lights', () => this.buildLights()); step('sky', () => this.buildSky()); step('terrain', () => this.buildTerrain()); step('water', () => this.buildWater()); step('roads', () => this.buildRoads());
    step('neighbours', () => this.buildNeighbours()); step('paddocks', () => this.buildPaddocks()); step('trees', () => this.buildTrees()); step('yard', () => this.buildYard()); step('fences', () => this.buildFences());
    step('animals', () => { this.buildSheep(); this.buildRoos(); this.buildVehicles(); this.buildWeather(); this.buildBirds(); }); step('cosmetics', () => this.buildCosmetics()); step('moments', () => { this.buildDogs(); this.buildPassers(); });
    step('cover', () => { this.cover = groundCover(low, this.scene); this.buildScrub(this.cover.scrub); }); step('outback', () => this.buildOutback()); step('scenery', () => this.buildScenery()); step('sites', () => this.buildSites()); step('scar', () => this.buildFireScar()); step('atmos', () => { this.buildAtmos(); this.buildWeatherMoods(); });
    // Sculpted models replace their procedural stand-ins as they load; the world is complete without them.
    this.modelsReady = this.loadModels();
    this.setTime(this.tod);
    this.bindPointer(canvas);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.running = true;
    const loop = () => { if (!this.running) return; requestAnimationFrame(loop); this.frame(); };
    // Compile every shader up front (in parallel where the browser can) so the first frames don't stall.
    this.ready = (R.compileAsync ? R.compileAsync(this.scene, this.camera) : Promise.resolve()).catch(() => {}).then(() => loop());
  }

  // Lines aren't lit, so their colour follows the daylight by hand.
  lineMat(color, opacity) { const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity }); m.userData.base = new THREE.Color(color); (this.lineMats ||= []).push(m); return m; }
  mat(color, opts = {}) {
    const key = color + JSON.stringify(opts);
    if (!this.mats[key]) this.mats[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, flatShading: true, ...opts });
    return this.mats[key];
  }
  add(geo, color, x, y, z, opts = {}, parent = this.scene) {
    const m = new THREE.Mesh(geo, opts.material || this.mat(color, opts.m || {}));
    m.position.set(x, y, z); if (opts.ry) m.rotation.y = opts.ry; if (opts.rx) m.rotation.x = opts.rx; if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== false; m.receiveShadow = true; parent.add(m); return m;
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xbfd4e6, 0x8a7350, 0.6); this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight(0xffe2b0, 2.6);
    s.castShadow = true; const sm = this.low ? 1024 : this.touch ? 2048 : 4096; s.shadow.mapSize.set(sm, sm);
    const sc = s.shadow.camera; sc.left = -280; sc.right = 280; sc.top = 280; sc.bottom = -280; sc.near = 10; sc.far = 1500;
    s.shadow.bias = -0.0006; s.shadow.normalBias = this.low ? 2.2 : 1.1; s.shadow.radius = 2;
    this.scene.add(s); this.scene.add(s.target);
    this.moon = new THREE.DirectionalLight(0x8ea3d6, 0); this.moon.position.set(-200, 300, 200); this.scene.add(this.moon);
    this.yardLight = new THREE.PointLight(0xffb36b, 0, 70, 1.6); this.yardLight.position.set(-4, 7.5, 20); this.scene.add(this.yardLight);
  }

  buildSky() {
    const sky = makeSky(); this.sky = sky.mesh; this.skyU = sky.u; this.scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.sky.geometry, this.sky.material));
    this.pmrem = new THREE.PMREMGenerator(this.renderer); this.envT = -1;
    this.scene.environmentIntensity = 0.55;
    const sp = [], sz = [], r = rng(2);
    for (let i = 0; i < 1600; i++) { const th = r() * Math.PI * 2, ph = Math.acos(0.04 + r() * 0.96); sp.push(Math.sin(ph) * Math.cos(th) * 2800, Math.cos(ph) * 2800, Math.sin(ph) * Math.sin(th) * 2800); sz.push(r()); }
    // The Milky Way: a denser band of faint stars across the sky.
    for (let i = 0; i < 2600; i++) { const t = r() * Math.PI * 2, w = (r() - 0.5) * 0.28 * (r() + 0.3); const v = new THREE.Vector3(Math.cos(t), w, Math.sin(t)).normalize().applyAxisAngle(new THREE.Vector3(1, 0, 0.3).normalize(), 1.05); if (v.y < 0.02) continue; v.multiplyScalar(2800); sp.push(v.x, v.y, v.z); sz.push(r() * 0.4); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(sz, 1));
    this.starU = { op: { value: 0 } };
    this.stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: this.starU,
      vertexShader: 'attribute float aS; varying float vS; void main(){ vS = aS; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.9999; gl_PointSize = 1.0 + aS * 2.2; }',
      fragmentShader: '#include <common>\nuniform float op; varying float vS; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)); gl_FragColor = vec4(vec3(0.9, 0.94, 1.0) * (0.6 + vS * 1.8), a * op * (0.35 + vS));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.stars.frustumCulled = false; this.scene.add(this.stars);
  }
  updateEnv() { if (this.envRT) this.envRT.dispose(); this.envRT = this.pmrem.fromScene(this.envScene, 0.03, 1, 100); this.scene.environment = this.envRT.texture; }

  buildTerrain() { this.terrain = terrainMesh(this.low); this.terrainMat = this.terrain.material; this.scene.add(this.terrain); }

  ribbon(pts, width, color, lift = 0.12, segLen = 4, opts = {}) {
    const pos = [], uv = [], dense = [];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / segLen)); for (let k = 0; k < n; k++) dense.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]); }
    dense.push(pts[pts.length - 1]);
    let along = 0;
    for (let i = 0; i < dense.length - 1; i++) {
      const [ax, az] = dense[i], [bx, bz] = dense[i + 1]; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1; const nx = -dz / L * width / 2, nz = dx / L * width / 2;
      const ha = opts.centre ? opts.centre(ax, az) : null, hb = opts.centre ? opts.centre(bx, bz) : null;
      const q = [[ax + nx, az + nz, ha], [ax - nx, az - nz, ha], [bx + nx, bz + nz, hb], [bx - nx, bz - nz, hb]].map(([x, z, hc]) => [x, (opts.flat ?? hc ?? heightAt(x, z)) + lift, z]);
      pos.push(...q[0], ...q[2], ...q[1], ...q[2], ...q[3], ...q[1]);
      const v0 = along / 10, v1 = (along + L) / 10; along += L;
      uv.push(0, v0, 0, v1, 1, v0, 0, v1, 1, v1, 1, v0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, opts.material || new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; this.scene.add(m); return m;
  }

  buildWater() {
    const wm = this.waterMat = waterMaterial(this.skyU), wr = this.waterMatRound = waterMaterial(this.skyU, true);
    wr.uniforms.uDeep.value.set('#46442f'); wr.uniforms.uMud.value.set('#76603f');
    this.creekMesh = this.ribbon(CREEK, 17, 0, 0, 4, { material: wm, centre: creekWater });
    const dg = new THREE.CircleGeometry(15, 48); dg.rotateX(-Math.PI / 2);
    this.dam = new THREE.Mesh(dg, wr); this.dam.position.set(-24, heightAt(-24, -16) + 0.6, -16); this.scene.add(this.dam);
  }

  buildRoads() {
    const M = this.mat('#5c4a3a');
    // Timber bridge over the creek.
    const by = heightAt(2, 236) + 0.9, tim = new THREE.MeshStandardMaterial({ map: TX.timber(15, '#776350'), roughness: 0.9 });
    tim.map.repeat.set(2, 4);
    this.add(new THREE.BoxGeometry(8.5, 0.45, 18), 0, 2, by, 236, { material: tim });
    for (const s of [-1, 1]) { this.add(new THREE.BoxGeometry(0.25, 0.25, 18), 0, 2 + s * 4.1, by + 0.95, 236, { material: tim }); for (let i = 0; i < 6; i++) this.add(new THREE.BoxGeometry(0.25, 1.1, 0.25), 0, 2 + s * 4.1, by + 0.5, 228 + i * 3.2, { material: tim }); for (const z of [230, 242]) this.add(new THREE.CylinderGeometry(0.3, 0.3, 4.5, 6), '#4d3f33', 2 + s * 3.2, by - 2.4, z); }
    // Power poles and sagging lines along the road.
    const poles = []; for (let i = 0; i < 9; i++) { const z = 400 - i * 44, x = 14; const y = heightAt(x, z); this.add(new THREE.CylinderGeometry(0.2, 0.3, 11, 6), '#5c4a3a', x, y + 5.5, z); this.add(new THREE.BoxGeometry(3.4, 0.22, 0.22), '#5c4a3a', x, y + 10.5, z); for (const dx of [-1.4, 1.4]) this.add(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 5), '#d9d6c8', x + dx, y + 10.75, z, { cast: false }); poles.push([x, y + 10.6, z]); }
    poles.push([10, heightAt(10, 36) + 8.6, 36]);
    const pl = [];
    for (let i = 0; i < poles.length - 1; i++) for (const dx of [-1.4, 1.4]) { const a = poles[i], b = poles[i + 1]; for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, sag = t => Math.sin(t * Math.PI) * 1.1; pl.push(lerp(a[0], b[0], t0) + dx * (i === poles.length - 2 ? 1 - t0 : 1), lerp(a[1], b[1], t0) - sag(t0), lerp(a[2], b[2], t0), lerp(a[0], b[0], t1) + dx * (i === poles.length - 2 ? 1 - t1 : 1), lerp(a[1], b[1], t1) - sag(t1), lerp(a[2], b[2], t1)); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pl, 3));
    this.scene.add(new THREE.LineSegments(lg, this.lineMat(0x2a2420, 0.55)));
  }

  // A patchwork of neighbouring farms out to the hills, with their own homesteads and tree lines.
  buildNeighbours() {
    const r = rng(31);
    this.neigh = [];
    const tex = this.makeTexture('rows'), matR = neighbourMaterial(tex), matP = neighbourMaterial(null);
    this.farmsteads = [];
    for (let gx = -9; gx <= 9; gx++) for (let gz = -8; gz <= 8; gz++) {
      const cx = gx * 125 + (r() - 0.5) * 30, cz = gz * 120 + (r() - 0.5) * 30;
      if (Math.abs(cx) < 250 && cz > -230 && cz < 260) continue;
      if (Math.hypot(cx / 1.2, cz + 20) > 1000 || r() < 0.22) continue;
      const w = 50 + r() * 45, d = 48 + r() * 40, a = (r() - 0.5) * 0.3;
      const c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [cx + x * Math.cos(a) - z * Math.sin(a) + (r() - 0.5) * 10, cz + x * Math.sin(a) + z * Math.cos(a) + (r() - 0.5) * 10]);
      // Keep clear of the farm itself and the creek's corridor.
      const pts = [...c, bilin(c, 0.5, 0.5), bilin(c, 0.5, 0), bilin(c, 0.5, 1), bilin(c, 0, 0.5), bilin(c, 1, 0.5)];
      if (pts.some(([x, z]) => (Math.abs(x) < 236 && z > -236 && z < 266) || distPoly(x, z, CREEK) < 26)) continue;
      // Out in the edge country the paddock patchwork gives way to open saltbush plain.
      const obn = outbackAt(cx, cz); if (obn > 0.55 || (obn > 0.15 && hash01(cx, cz) < obn * 1.4)) continue;
      const g = new THREE.PlaneGeometry(1, 1, 12, 12), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const [x, z] = bilin(c, uv.getX(i), 1 - uv.getY(i)); p.setXYZ(i, x, heightAt(x, z) + 0.6, z); }
      g.computeVertexNormals();
      const kind = Math.floor(r() * 5), m = (kind < 3 ? matR : matP).clone();
      m.onBeforeCompile = (kind < 3 ? matR : matP).onBeforeCompile; m.customProgramCacheKey = (kind < 3 ? matR : matP).customProgramCacheKey;
      const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; this.scene.add(mesh); this.neigh.push({ m: mesh, kind, v: r(), c });
      if (r() < 0.07) this.farmsteads.push([c[0][0] + (c[1][0] - c[0][0]) * 0.1, c[0][1] + 8]);
    }
    // Distant homesteads: a house, a shed, a tank and a few gums.
    const roofs = [this.mat('#a7adab', { metalness: 0.4, roughness: 0.5 }), this.mat('#8d4a32', { roughness: 0.7 })], walls = this.mat('#e0d6c2');
    for (const [x, z] of this.farmsteads) {
      const y = heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r() * 6; this.scene.add(g);
      this.add(new THREE.BoxGeometry(12, 3.6, 9), 0, 0, 1.8, 0, { material: walls }, g);
      this.add(hipRoof(12, 9, 2.6), 0, 0, 3.6, 0, { material: roofs[0] }, g);
      this.add(new THREE.BoxGeometry(18, 6, 11), 0, 22, 3, -6, { material: this.mat('#c3c7c3', { metalness: 0.3 }) }, g);
      this.add(gableRoof(18, 11, 2, 0.4), 0, 22, 6, -6, { material: roofs[1] }, g);
      this.add(new THREE.CylinderGeometry(2, 2, 3, 12), '#b9bfbd', 9, 1.5, 6, { m: { metalness: 0.5 } }, g);
      this.farmTreeSpots = this.farmTreeSpots || [];
      for (let i = 0; i < 6; i++) this.farmTreeSpots.push([x + (r() - 0.5) * 50, z + (r() - 0.5) * 40]);
    }
  }
  tintNeighbours(month, green) {
    const pal = {
      winter: ['#6c8a43', '#7a904e', '#94725a', '#8f9e5a', '#a7a26a'], spring: ['#6a8c3f', '#e3cf38', '#7d9a4b', '#87a054', '#9da866'],
      summer: ['#c9ad6c', '#b89a62', '#9c7658', '#d1b77a', '#a8955f'], autumn: ['#b8a06a', '#9f7c5a', '#c2a374', '#a99a62', '#c2a66c'],
    };
    const key = [5, 6, 7].includes(month) ? 'winter' : [8, 9, 10].includes(month) ? 'spring' : [11, 0, 1].includes(month) ? 'summer' : 'autumn';
    const red = new THREE.Color('#a8744f'), dry = Math.max(0, this.arid - 0.3) * 0.7;
    for (const n of this.neigh) { const c = pal[key][(n.kind + Math.floor(n.v * 3)) % 5]; n.m.material.color.set(c).lerp(red, dry * (0.6 + n.v * 0.4)).multiplyScalar(0.9 + n.v * 0.16); }
    this._tintArgs = [month, green];
  }
  makeTexture(kind) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 1024);
    const r = rng(kind === 'rows' ? 4 : 9);
    if (kind === 'rows') {
      for (let i = 0; i < 32; i++) { const y = i * 32; const g = x.createLinearGradient(0, y, 0, y + 32); g.addColorStop(0, 'rgba(0,0,0,0.28)'); g.addColorStop(0.3, 'rgba(0,0,0,0.06)'); g.addColorStop(0.55, 'rgba(255,255,255,0.2)'); g.addColorStop(0.8, 'rgba(0,0,0,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0.28)'); x.fillStyle = g; x.fillRect(0, y, 256, 32); }
      for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '30,20,10' : '255,250,240'},${0.08 + r() * 0.16})`; x.beginPath(); x.ellipse(r() * 256, r() * 1024, 1 + r() * 3.5, 1 + r() * 2, r() * 3, 0, 7); x.fill(); }
    }
    for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.12})`; x.fillRect(r() * 256, r() * 1024, 1 + r() * 3, 1 + r() * 3); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  buildPaddocks() {
    this.texRows = this.makeTexture('rows'); this.texGrass = this.makeTexture('grass');
    this.geos = { cereal: cerealGeo(true), barley: cerealGeo(true, 10, 9), canola: canolaGeo(), sorghum: sorghumGeo(), grass: tussockGeo(21, 13, 0.8, 0.5), stubble: cerealGeo(false, 6, 3) };
    for (const id in PAD_GEO) {
      const c = PAD_GEO[id];
      const g = new THREE.PlaneGeometry(1, 1, 32, 32);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = 1 - uv.getY(i); const [x, z] = bilin(c, u, v); p.setXYZ(i, x, heightAt(x, z) + 0.14, z); }
      g.computeVertexNormals();
      const lenU = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), lenV = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]);
      const uni = { uCut: { value: 0 }, uReveal: { value: 99 }, uPasses: { value: 7 }, uStem: { value: new THREE.Color() }, uHead: { value: new THREE.Color() }, uStub: { value: new THREE.Color('#c7ae76') }, uPast: { value: 0 }, uScald: { value: 0 }, uBurn: { value: 0 } };
      const mat = paddockMaterial(this.texRows, uni);
      const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.userData.pad = id; this.scene.add(mesh);
      const [cx, cz] = bilin(c, 0.5, 0.5);
      const outline = this.outline(c, 0xffffff); outline.visible = false;
      this.pads[id] = { id, c, mesh, mat, outline, uni, lenU, lenV, center: new THREE.Vector3(cx, heightAt(cx, cz), cz), kind: null, inst: null, state: null };
    }
  }
  outline(c, color) {
    const pts = []; for (let k = 0; k <= 4; k++) { const [ax, az] = c[k % 4], [bx, bz] = c[(k + 1) % 4]; for (let i = 0; i < 16; i++) { const x = lerp(ax, bx, i / 16), z = lerp(az, bz, i / 16); pts.push(new THREE.Vector3(x, heightAt(x, z) + 1.2, z)); } }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false, fog: false }));
    l.renderOrder = 10; this.scene.add(l); return l;
  }

  cropMaterial(pd) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTime: WU.uTime, uWind: WU.uWind, uCloud: WU.uCloud }, pd.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CROP_VS).replace('#include <begin_vertex>', CROP_BEGIN);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + '\nuniform vec3 uStem, uHead, uStub; uniform float uCloud, uTime; varying float vTop, vCut; varying vec3 vWP;').replace('#include <color_fragment>',
        `#include <color_fragment>
        float pn = fbm3(vWP.xz * 0.03), pf = vnoise(vWP.xz * 0.6);
        vec3 cc = mix(uStem, uHead, smoothstep(0.58 - pn * 0.12, 0.86, vTop)) * (0.62 + 0.46 * vTop);
        cc *= 0.82 + 0.3 * pn + 0.1 * (pf - 0.5);
        cc = mix(cc, cc * vec3(1.08, 1.02, 0.86), smoothstep(0.55, 0.8, pn) * 0.5);
        cc *= mix(1.0, 0.74 + 0.5 * vnoise(vWP.xz * 9.0 + vWP.y * 11.0), smoothstep(0.7, 0.92, vTop));
        float cs = fbm3(vWP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018));
        diffuseColor.rgb = mix(cc, uStub * (0.75 + 0.3 * vTop), vCut) * vColor * (1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs));`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif');
    };
    m.customProgramCacheKey = () => 'crop';
    return m;
  }
  // Rebuild a paddock's plants for a new kind (crop type, pasture, stubble or bare).
  setPlants(pd, kind) {
    if (pd.kind === kind) return;
    if (pd.inst) { this.scene.remove(pd.inst); pd.inst.material.dispose(); pd.inst.dispose(); pd.inst = null; }
    pd.kind = kind; if (kind === 'bare') return;
    const geoKey = kind === 'wheat' ? 'cereal' : kind === 'pasture' ? 'grass' : kind;
    const base = this.geos[geoKey];
    const dens = this.low ? 1.4 : 0.85;
    const rowsGap = kind === 'pasture' ? 3.0 : kind === 'stubble' ? 3.6 : 2.7, colGap = kind === 'pasture' ? 3.0 : kind === 'stubble' ? 3.2 : 2.1;
    const nr = Math.max(4, Math.round(pd.lenV / rowsGap / dens)), nc = Math.max(4, Math.round(pd.lenU / colGap / dens));
    const count = nr * nc;
    const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k]);
    const uvA = new Float32Array(count * 2);
    const mesh = new THREE.InstancedMesh(geo, this.cropMaterial(pd), count);
    const r = rng(pd.id.length * 97 + kind.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    let k = 0;
    const jitter = kind === 'pasture' ? 0.9 : 0.25;
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const v = (i + 0.5 + (r() - 0.5) * jitter) / nr, u = (j + 0.5 + (r() - 0.5) * (kind === 'pasture' ? 0.9 : 0.6)) / nc;
      const uu = Math.min(0.985, Math.max(0.015, u)), vv = Math.min(0.985, Math.max(0.015, v));
      const [x, z] = bilin(pd.c, uu, vv);
      p.set(x, heightAt(x, z) + 0.1, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      const sc = (kind === 'pasture' ? 2.3 : 2.8) * (0.85 + r() * 0.3); s.set(sc * 1.15, sc, sc * 1.15);
      m4.compose(p, q, s); mesh.setMatrixAt(k, m4);
      const b = 0.85 + r() * 0.25; col.setRGB(b, b, b * (0.95 + r() * 0.1)); mesh.setColorAt(k, col);
      uvA[k * 2] = uu; uvA[k * 2 + 1] = vv; k++;
    }
    geo.setAttribute('aUV', new THREE.InstancedBufferAttribute(uvA, 2));
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false;
    mesh.userData.base = Array.from({ length: count }, (_, i) => { const mm = new THREE.Matrix4(); mesh.getMatrixAt(i, mm); return mm; });
    pd.inst = mesh; pd.growth = -1; this.scene.add(mesh);
  }
  setGrowth(pd, h) {
    if (!pd.inst || Math.abs(pd.growth - h) < 0.005) return; pd.growth = h;
    const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    pd.inst.userData.base.forEach((b, i) => { b.decompose(pos, q, s); m4.compose(pos, q, s.set(s.x, s.y * h, s.z)); pd.inst.setMatrixAt(i, m4); });
    pd.inst.instanceMatrix.needsUpdate = true;
  }

  // Sync paddock visuals with simulation state.
  sync(game) {
    const S = game.S;
    for (const p of S.paddocks) {
      const pd = this.pads[p.id]; if (!pd) continue;
      const farmed = p.owned || p.leased;
      let kind = 'bare'; const soil = new THREE.Color(p.id === 'creek' ? '#5d4535' : p.id === 'kelly' ? '#6f6250' : '#7a4f36');
      const stem = pd.uni.uStem.value, head = pd.uni.uHead.value;
      pd.uni.uPast.value = 0;
      if (p.crop) {
        kind = p.crop.type; const s = p.crop.stage; const [a, b] = cropColours(kind, s); stem.copy(a); head.copy(b);
        const hMul = kind === 'sorghum' ? 1.25 : kind === 'canola' ? 1.05 : 1;
        this.setPlants(pd, kind); this.setGrowth(pd, (0.14 + 0.86 * Math.min(1, s / 0.65)) * hMul);
        pd.mat.map = this.texRows; pd.mat.color.copy(soil).lerp(a, Math.min(0.75, s * 1.3)).lerp(b, s > 0.6 ? (s - 0.6) * 0.8 : 0);
      } else if (p.use === 'pasture' || !farmed) {
        kind = 'pasture'; const g = farmed ? this.green : this.green * 0.6;
        stem.set('#8d8a4f').lerp(C('#567037'), g); head.set('#c4ad6f').lerp(C('#7f9a48'), g);
        if (p.estab > 0) { stem.lerp(C('#6a8a3a'), 0.5); }
        this.setPlants(pd, 'pasture'); this.setGrowth(pd, p.estab > 0 ? 0.35 : 0.55 + this.green * 0.45);
        pd.mat.map = this.texGrass; pd.mat.color.set('#a99a62').lerp(C('#6a8040'), Math.min(1, g * 1.1)); pd.uni.uPast.value = farmed ? 0.85 : 0.7;
      } else if (p.sinceHarvest < 9) {
        kind = 'stubble'; stem.set('#b89a62'); head.set('#d1bb85');
        this.setPlants(pd, 'stubble'); this.setGrowth(pd, Math.max(0.25, 0.6 - p.sinceHarvest * 0.04));
        pd.mat.map = this.texRows; pd.mat.color.set('#c4a66c').lerp(soil, Math.min(0.55, p.sinceHarvest / 14));
      } else { this.setPlants(pd, 'bare'); pd.mat.map = this.texRows; pd.mat.color.copy(soil); }
      if (p.order && p.order.kind === 'sow') pd.mat.color.multiplyScalar(0.92);
      // The land remembers: tired soil scalds, drought bleaches the feed, fire leaves the hills black.
      const drought = S.mods.drought > S.t, burnt = S.mods.burnt > S.t && ['tophill', 'stony'].includes(p.id) && kind === 'pasture';
      pd.uni.uScald.value = farmed ? Math.max(0, Math.min(1, (58 - p.soil) / 26)) * (kind === 'pasture' ? 0.6 : 1) + (drought && kind !== 'pasture' ? 0.25 : 0) : 0;
      pd.uni.uBurn.value = burnt ? Math.min(1, (S.mods.burnt - S.t) / 3) : 0;
      if (drought && kind === 'pasture') { stem.lerp(C('#a48e5c'), 0.55); head.lerp(C('#c9b07a'), 0.6); this.setGrowth(pd, 0.38); pd.mat.color.lerp(C('#b49a6a'), 0.5); }
      if (burnt) { stem.set('#2a2622'); head.set('#4a4339'); this.setGrowth(pd, 0.12 + 0.3 * (1 - pd.uni.uBurn.value)); }
      pd.uni.uCut.value = 0; pd.uni.uReveal.value = 99;
      pd.mat.needsUpdate = true;
      pd.state = { kind, farmed };
      if (p.id === 'kelly') { this.kellySign.visible = !farmed; }
    }
    this.syncAtmos(S);
    const own = S.own;
    this.groups.silos.visible = own.silos; this.groups.solar.visible = own.solar; this.groups.shop.visible = own.shop;
    this.groups.header.visible = own.header; this.groups.shelter.visible = own.shelter;
    this.updateFlock(S.flock, S);
    this.applyCos(S.cos, S.farmName);
    const dam = S.climate.dam; this.dam.position.y = heightAt(-24, -16) + 0.3 + dam * 1.5; this.creekMesh.position.y = (Math.min(1, dam) - 0.7) * 1.4;
    // Galahs feed on whichever paddock has grain or stubble.
    const feed = S.paddocks.find(p => p.crop && p.crop.stage > 0.75) || S.paddocks.find(p => !p.crop && p.sinceHarvest < 6) || S.paddocks.find(p => p.id === 'creek');
    if (feed) { const [x, z] = bilin(PAD_GEO[feed.id], 0.45, 0.55); this.galahSpot = [x, z]; }
    this.syncWild(S);
  }

  // ---------- Fences: split-timber posts, strainer assemblies at the corners, three plain wires. ----------
  buildFences() {
    const posts = [], strain = [], wire = [], r = rng(55);
    const edge = (a, b, gap = 6.5) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / gap));
      for (let i = 0; i <= n; i++) {
        const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n);
        if (i === 0 || i === n) strain.push([x, z, Math.atan2(b[0] - a[0], b[1] - a[1]) + (i ? Math.PI : 0)]); else posts.push([x, z]);
        if (i > 0) { const px = lerp(a[0], b[0], (i - 1) / n), pz = lerp(a[1], b[1], (i - 1) / n); for (const hh of [0.45, 0.85, 1.25]) { const sag = 0.06; wire.push(px, heightAt(px, pz) + hh, pz, (px + x) / 2, heightAt((px + x) / 2, (pz + z) / 2) + hh - sag, (pz + z) / 2, (px + x) / 2, heightAt((px + x) / 2, (pz + z) / 2) + hh - sag, (pz + z) / 2, x, heightAt(x, z) + hh, z); } }
      }
    };
    for (const id in PAD_GEO) { const c = PAD_GEO[id]; for (let k = 0; k < 4; k++) edge(c[k], c[(k + 1) % 4]); }
    for (let i = 0; i < this.boundary.length - 1; i++) { const a = this.boundary[i], b = this.boundary[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) edge(a, b, 6); }
    const pm = this.M.post, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    const pg = new THREE.BoxGeometry(0.14, 1.55, 0.12); pg.translate(0, 0.72, 0);
    const im = new THREE.InstancedMesh(pg, pm, posts.length); im.userData.scar = 'post';
    // Post tops are kept for the birds that sit on them (gfx/wildlife.js).
    this.postTops = [];
    posts.forEach(([x, z], i) => { e.set((r() - 0.5) * 0.08, r() * 3, (r() - 0.5) * 0.08); q.setFromEuler(e); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, s.set(0.85 + r() * 0.35, 0.9 + r() * 0.2, 0.85 + r() * 0.35)); im.setMatrixAt(i, m4); this.postTops.push([x, heightAt(x, z) - 0.05 + 1.495 * s.y, z]); });
    im.castShadow = true; im.receiveShadow = true; this.scene.add(im);
    // Strainer: a thick post with a diagonal stay.
    const sg = mergeGeos([tintGeo((() => { const g = new THREE.CylinderGeometry(0.17, 0.2, 1.9, 7); g.translate(0, 0.85, 0); return g; })(), '#ffffff'), tintGeo((() => { const g = new THREE.CylinderGeometry(0.08, 0.09, 2.3, 5); g.translate(0, 1.15, 0); g.rotateX(0.95); g.translate(0, 0.05, 0); return g; })(), '#ffffff')]);
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(sg.attributes.position.count * 2).map((_, i) => (i % 2 ? sg.attributes.position.getY(i >> 1) / 2 : (i >> 1) % 7 / 7)), 2));
    const sm = new THREE.InstancedMesh(sg, pm, strain.length); sm.userData.scar = 'post';
    strain.forEach(([x, z, a], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, s.set(1, 1, 1)); sm.setMatrixAt(i, m4); });
    sm.castShadow = true; sm.receiveShadow = true; this.scene.add(sm);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    this.scene.add(new THREE.LineSegments(wg, this.lineMat(0x55534d, 0.5)));
  }

  // ---------- Trees: river red gums on the creek, box gums in the paddocks, remnant woodland on the hills. ----------
  buildTrees() {
    const r = rng(42);
    this.leafAtlas = TX.leafAtlas(); this.treeMat = treeMaterials(this.leafAtlas);
    this.jacarandaMat = treeMaterials(TX.leafAtlas([[262, 52, 60], [270, 48, 64], [255, 44, 56], [276, 40, 68]], 77, true)).leaves;
    if (!this.low) { this.treeMat.leaves.alphaToCoverage = true; this.jacarandaMat.alphaToCoverage = true; }
    const V = [['redgum', 1], ['redgum', 2], ['redgum', 3], ['box', 4], ['box', 5], ['tall', 6], ['stag', 7], ['sapling', 8], ['box', 9]];
    const geos = V.map(([k, s]) => gumGeometry(s * 131, k)), far = V.map(([k, s]) => gumGeometry(s * 131 + 7, k, 1));
    const spots = [];
    const pick = (opts) => opts[Math.floor(r() * opts.length)];
    const free = (x, z) => !nearRoad(x, z, 6) && !inYard(x, z, 0.5) && !inBuilding(x, z, 3) && distPoly(x, z, CREEK) > 4 && !inAnyPad(x, z, 3);
    // River red gums line the creek.
    for (let i = 0; i < CREEK.length - 1; i++) { const [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 12); for (let k = 0; k < n; k++) { if (r() < 0.1) continue; const t = k / n, side = r() < 0.5 ? -1 : 1, off = 7 + r() * 9; const x = lerp(ax, bx, t) - (bz - az) / L * off * side, z = lerp(az, bz, t) + (bx - ax) / L * off * side; if (!free(x, z)) continue; spots.push([x, z, 0.9 + r() * 0.45, r() < 0.12 ? 6 : pick([0, 1, 2])]); } }
    // Box gums along the road, round the homestead, at paddock corners and as old paddock trees.
    for (let i = 0; i < ROAD.length - 1; i++) { const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 26); for (let k = 0; k < n; k++) { if (r() < 0.25) continue; const side = r() < 0.5 ? -1 : 1, x = lerp(ax, bx, k / n) + side * (11 + r() * 4), z = lerp(az, bz, k / n) + (r() - 0.5) * 6; if (free(x, z)) spots.push([x, z, 0.8 + r() * 0.3, pick([3, 4, 5, 8])]); } }
    for (const [x, z, v] of [[-50, -10, 3], [-30, 30, 5], [-18, 44, 4], [28, 40, 3], [52, -34, 8], [-44, 8, 4], [14, 46, 5], [-12, -30, 8], [56, 36, 7], [-44, 30, 7], [-22, 26, 8], [6, 16, 4]].filter(([x, z]) => !inBuilding(x, z, 1))) spots.push([x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, 0.8 + r() * 0.3, v]);
    for (const [x, z, v] of [[-110, -110, 0], [-140, -80, 6], [130, -90, 3], [120, 20, 0], [150, 40, 1], [-110, 140, 2], [110, 150, 4], [-95, 0, 6]]) spots.push([x, z, 1.15 + r() * 0.25, v]);
    for (const id in PAD_GEO) { const c = PAD_GEO[id]; for (const k of [0, 1, 2, 3]) if (r() < 0.6) { const x = c[k][0] + (r() - 0.5) * 8, z = c[k][1] + (r() - 0.5) * 8; if (free(x, z)) spots.push([x, z, 0.8 + r() * 0.35, pick([3, 4, 8, 0])]); } }
    // Remnant woodland: clumps on the hills and in gullies, thinning into open country.
    const clumps = this.low ? 60 : 115;
    for (let i = 0; i < clumps; i++) {
      const a = r() * 6.28, d = 300 + r() * 560, cx = Math.cos(a) * d * 1.2, cz = Math.sin(a) * d - 20;
      if (cz > 300 && Math.abs(cx) < 60) continue;
      const n = 4 + Math.floor(r() * 10), rad = 18 + r() * 40;
      for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * rad * 2, z = cz + (r() - 0.5) * rad * 2; if (Math.abs(x) < 250 && z > -230 && z < 260) continue; spots.push([x, z, 0.85 + r() * 0.5, pick([3, 4, 5, 8, 0, 1])]); }
    }
    for (let i = 0; i < (this.low ? 170 : 330); i++) { const a = r() * 6.28, d = 260 + r() * 620; const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d - 20; if ((z > 300 && Math.abs(x) < 60) || (Math.abs(x) < 250 && z > -230 && z < 260)) continue; spots.push([x, z, 0.8 + r() * 0.5, pick([0, 1, 3, 4, 8, 6])]); }
    for (const [x, z] of this.farmTreeSpots || []) spots.push([x, z, 0.8 + r() * 0.3, pick([3, 4, 8])]);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    // Near trees get full detail and cast shadows; trees out towards the horizon are simpler and don't.
    const placeAll = (list, parent, set = geos, shadow = true) => set.forEach((g, gi) => {
      const b = list.filter(s => s[3] === gi); if (!b.length) return;
      const mats = b.map(([x, z, s]) => { q.setFromAxisAngle(up, r() * 6.28); return m4.compose(v.set(x, heightAt(x, z) - 0.3, z), q, sc.set(s, s * (0.9 + r() * 0.2), s)).clone(); });
      const wood = new THREE.InstancedMesh(g.wood, this.treeMat.wood, b.length); mats.forEach((mm, i) => wood.setMatrixAt(i, mm)); wood.castShadow = shadow; wood.receiveShadow = true; wood.computeBoundingSphere(); parent.add(wood);
      if (g.leaves) { const lv = new THREE.InstancedMesh(g.leaves, this.treeMat.leaves, b.length); mats.forEach((mm, i) => lv.setMatrixAt(i, mm)); lv.customDepthMaterial = this.treeMat.depth; lv.castShadow = shadow; lv.receiveShadow = true; lv.computeBoundingSphere(); parent.add(lv); wood.userData.leaves = lv; }
      // Near river red gums can be swapped for the sculpted model (gfx/models.js).
      if (set === geos && parent === this.scene && V[gi][0] === 'redgum') (this.redgumMeshes ||= []).push(wood);
    });
    // Past the northern boundary the timber thins to scattered mulga (built with the rest of the edge country).
    const kept = spots.filter(([x, z]) => { const ob = outbackAt(x, z); return !(ob > 0.25 && hash01(x * 1.7, z * 1.3) < ob * 0.9); }); spots.length = 0; spots.push(...kept);
    const isFar = ([x, z]) => Math.hypot(x, z - 10) > 400;
    placeAll(spots.filter(s => !isFar(s)), this.scene); placeAll(spots.filter(isFar), this.scene, far, false);
    this.treeCount = spots.length;
    // Shelterbelts appear when built: young gums along the paddock edges.
    const sb = this.groups = this.groups || {}; sb.shelter = new THREE.Group(); this.scene.add(sb.shelter);
    const belt = []; for (const id of ['tophill', 'stony', 'creek', 'back', 'redgum']) { const c = PAD_GEO[id]; for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16; belt.push([lerp(c[0][0], c[1][0], t) + (r() - 0.5) * 2, lerp(c[0][1], c[1][1], t) - 3.5 + (r() - 0.5) * 2, 0.75 + r() * 0.35, r() < 0.7 ? 7 : 8]); } }
    placeAll(belt, sb.shelter);
  }

  // Leafy scrub: wattles and young gums in clumps along fences and the creek.
  buildScrub(spots) {
    const r = rng(91), geos = [shrubGeometry(3, 18, 1.4, 1.8), shrubGeometry(4, 14, 1.2, 1.4), shrubGeometry(5, 22, 1.6, 2.4)];
    const tints = [new THREE.Color(1, 1, 1), new THREE.Color(0.92, 1.0, 0.9), new THREE.Color(1.08, 1.05, 0.95)];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    geos.forEach((g, gi) => {
      const list = spots.filter((_, i) => i % 3 === gi); if (!list.length) return;
      const im = new THREE.InstancedMesh(g, this.treeMat.leaves, list.length);
      list.forEach(([x, z, s], i) => { q.setFromAxisAngle(up, r() * 6.28); m4.compose(v.set(x, heightAt(x, z) - 0.1, z), q, sc.setScalar(s)); im.setMatrixAt(i, m4); im.setColorAt(i, tints[(i + gi) % 3].clone().multiplyScalar(0.9 + r() * 0.2)); });
      im.customDepthMaterial = this.treeMat.depth; im.castShadow = true; im.receiveShadow = true; this.scene.add(im);
    });
  }

  applyCos(cos, name) {
    const A = cos.active, pick = (id, opt) => (COS[id].find(o => o[0] === opt) || COS[id][0]);
    this.roofMat.color.set(pick('roof', A.roof)[1]); this.wallMat.color.set(pick('walls', A.walls)[1]); this.uteMat.color.set(pick('ute', A.ute)[1]);
    const sg = pick('sign', A.sign); this.setSign(name, [sg[1], sg[2]]);
    for (const k in this.cosG) this.cosG[k].visible = !!A[k];
    for (const m of this.smallSilos) m.material = A.mural ? this.muralMat : this.siloMetal;
    if (A.arch && this._archName !== name) { this._archName = name; const x = this.archCanvas.getContext('2d'); x.fillStyle = '#3b2e24'; x.fillRect(0, 0, 1024, 180); x.fillStyle = '#e8d6a0'; x.textAlign = 'center'; x.textBaseline = 'middle'; let size = 104; x.font = `800 ${size}px "Big Shoulders Stencil Display", "Big Shoulders Stencil", Impact, sans-serif`; while (x.measureText(name.toUpperCase()).width > 960 && size > 40) { size -= 4; x.font = `800 ${size}px "Big Shoulders Stencil Display", "Big Shoulders Stencil", Impact, sans-serif`; } x.fillText(name.toUpperCase(), 512, 96); this.archTex.needsUpdate = true; }
  }
  animCos(T) {
    if (this.tail && this.cosG.kelpie.visible) this.tail.rotation.y = Math.sin(T * 9) * 0.6;
    if (this.cosG.chooks.visible) this.hens.forEach((h, i) => { h.children[0].position.y = 0.42 - Math.max(0, Math.sin(T * 2.2 + i * 1.7)) * 0.12; h.children[1].position.y = 0.72 - Math.max(0, Math.sin(T * 2.2 + i * 1.7)) * 0.3; });
    if (this.cosG.swing.visible) this.swing.rotation.z = Math.sin(T * 1.1) * 0.12 * (0.6 + this.U.wind.value * 0.3);
  }
  focusPoint(x, z, dist = 150) { this.focusAnim = { t: 0, from: this.controls.target.clone(), to: new THREE.Vector3(x, 0, z), d0: this.camera.position.distanceTo(this.controls.target), d1: dist }; }

  // ---------- Weather ----------
  buildWeather() {
    const n = this.low ? 1500 : 5000, p = new Float32Array(n * 6); this.rainN = n;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.rainMesh = new THREE.LineSegments(g, this.lineMat(0xc4ced6, 0.35)); this.rainMesh.material.depthWrite = false;
    this.rainMesh.frustumCulled = false; this.rainMesh.visible = false; this.scene.add(this.rainMesh);
    const r = rng(77); this.rainDrops = Array.from({ length: n }, () => ({ x: (r() - 0.5) * 500, y: r() * 140, z: (r() - 0.5) * 500, s: 70 + r() * 40 }));
  }

  // ---------- Light and time ----------
  setTime(tod) {
    this.tod = tod;
    const h = ((tod % 24) + 24) % 24;
    const ang = (h - 6) / 12 * Math.PI;
    const maxEl = { Summer: 1.0, Autumn: 0.78, Winter: 0.62, Spring: 0.82 }[this.season] || 0.8;
    const el = Math.sin(ang) * maxEl;
    const dir = new THREE.Vector3(Math.cos(ang) * 0.95, el, -0.45).normalize();
    this.sun.position.copy(dir).multiplyScalar(700).add(this.controls.target); this.sun.target.position.copy(this.controls.target); this._sunAt = this.controls.target.clone();
    const day = smooth(-0.08, 0.25, el), gold = 1 - smooth(0.08, 0.5, el), dusk = smooth(-0.12, 0.02, el) * (1 - smooth(0.02, 0.18, el));
    const wet = this.rain, haze = this.dryness, ad = Math.max(0, this.arid - 0.5) * 2, aw = Math.max(0, 0.5 - this.arid) * 2;
    const cover = Math.min(1, (this.cloud * 0.75 + wet * 0.6) * (1 - ad * 0.45) + aw * 0.12); WU.uWet.value = wet;
    const sunCol = new THREE.Color('#ffd7a3').lerp(new THREE.Color('#ff9348'), gold * 0.85).lerp(new THREE.Color('#fff3df'), smooth(0.4, 0.9, el));
    this.sun.color.copy(sunCol); this.sun.intensity = day * (3.4 - gold * 0.8) * (1 - wet * 0.72) * (1 - cover * 0.22) * (1 + ad * 0.12 - aw * 0.1);
    this.moon.intensity = (1 - day) * 0.38;
    this.moon.position.set(-260, 320, 180).add(this.controls.target); this.moon.target = this.sun.target;
    const skyTop = new THREE.Color('#3f5f84').lerp(new THREE.Color('#4a71a0'), smooth(0.1, 0.7, el));
    const skyHor = new THREE.Color('#e4cfae').lerp(new THREE.Color('#f0a066'), gold * 0.6).lerp(new THREE.Color('#c6d0d2'), smooth(0.3, 0.8, el));
    const nightTop = new THREE.Color('#060a17'), nightHor = new THREE.Color('#172034');
    skyTop.lerp(nightTop, 1 - day); skyHor.lerp(nightHor, 1 - smooth(-0.15, 0.1, el));
    skyHor.lerp(new THREE.Color('#ff7446'), dusk * 0.55); skyTop.lerp(new THREE.Color('#5a4a7a'), dusk * 0.35);
    const grey = new THREE.Color('#8d949a').multiplyScalar(0.35 + day * 0.65);
    skyTop.lerp(grey, wet * 0.85); skyHor.lerp(grey.clone().multiplyScalar(1.1), wet * 0.8);
    skyHor.lerp(new THREE.Color('#d2a676').multiplyScalar(0.4 + day * 0.6), haze * 0.45);
    // The edge country: a hard blue sky over a bleached horizon in a dry run, a soft humid grey-green in a wet one.
    skyTop.lerp(new THREE.Color('#2f5f9e').multiplyScalar(0.3 + day * 0.7), ad * 0.35 * day); skyHor.lerp(new THREE.Color('#eadcc4').multiplyScalar(0.35 + day * 0.65), ad * 0.4 * (1 - dusk));
    skyTop.lerp(new THREE.Color('#7d8f9c').multiplyScalar(0.3 + day * 0.7), aw * 0.3); skyHor.lerp(new THREE.Color('#b9c6c3').multiplyScalar(0.35 + day * 0.65), aw * 0.3);
    const U = this.skyU;
    U.top.value.copy(skyTop); U.hor.value.copy(skyHor); U.sunDir.value.copy(dir); U.sunCol.value.copy(sunCol).multiplyScalar(day * (1 - wet)); U.glow.value = 0.6 + gold;
    U.cover.value = 0.18 + cover * 0.75; U.night.value = 1 - day;
    U.cloudLit.value.set('#fff6e8').lerp(new THREE.Color('#ffb27a'), gold * 0.7).lerp(new THREE.Color('#9aa0a8'), wet * 0.7).multiplyScalar(0.12 + day * 0.95);
    U.cloudDark.value.set('#9a9ca8').lerp(new THREE.Color('#7a6070'), gold * 0.5).lerp(new THREE.Color('#5a5f66'), wet * 0.8).multiplyScalar(0.1 + day * 0.8);
    this.scene.fog.color.copy(skyHor).lerp(skyTop, 0.22 * day).lerp(new THREE.Color('#c4c6c4').multiplyScalar(0.2 + day * 0.8), 0.2); this.scene.fog.near = 600 - haze * 260 - wet * 300 - aw * 60; this.scene.fog.far = 2300 - haze * 800 - wet * 1100 + ad * 300 - aw * 220;
    this.scene.fog.color.lerp(new THREE.Color('#d9b48e').multiplyScalar(0.2 + day * 0.8), ad * 0.22).lerp(new THREE.Color('#b8c4bd').multiplyScalar(0.2 + day * 0.8), aw * 0.2);
    this.hemi.color.copy(skyTop).lerp(new THREE.Color('#b9bcb8'), 0.6); this.hemi.groundColor.set('#7a6447').lerp(new THREE.Color('#8f5a3a'), ad * 0.6).multiplyScalar(0.4 + day * 0.6);
    this.hemi.intensity = 0.2 + day * (0.45 + aw * 0.06);
    this.scene.environmentIntensity = 0.2 + day * 0.35;
    this.starU.op.value = (1 - smooth(-0.2, 0.05, el)) * (1 - wet) * (1 - cover * 0.6);
    const night = 1 - smooth(-0.1, 0.06, el);
    for (const m of this.lineMats || []) m.color.copy(m.userData.base).multiplyScalar(0.12 + 0.88 * day);
    this.waterMat.uniforms.uDay.value = this.waterMatRound.uniforms.uDay.value = 0.1 + 0.9 * day;
    this.windowMat.emissiveIntensity = night * 2.6; this.yardLight.intensity = night * 220;
    if (this.bulbMat) this.bulbMat.emissiveIntensity = 0.25 + night * 3.5;
    this.renderer.toneMappingExposure = 1.0 + gold * 0.06 - wet * 0.1 + night * 0.3 + ad * 0.03;
    if (this.wxA) this.applyWxLight(day);
    this._hemiBase = this.hemi.intensity;
    const key = Math.round(h * 6) + '|' + Math.round(cover * 10) + '|' + Math.round(wet * 10) + '|' + Math.round(haze * 10) + '|' + Math.round(this.arid * 8) + '|' + Math.round((this.wxA?.dust || 0) * 8) + '|' + Math.round((this.wxA?.storm || 0) * 8);
    if (key !== this._envKey) { this._envKey = key; this.envDirty = true; }
  }
  setSeason(season, green, dryness, cloud, month = 3) {
    // Each season rests at its own hour: hard summer afternoons, gold autumn evenings, misty winter mornings, fresh spring mornings.
    this.restTod = { Summer: 14.9, Autumn: 16.3, Winter: 8.7, Spring: 10.4 }[season] ?? 16.2;
    if (!this.anim && !this.observe && !this.holdTime) this.tod = this.restTod;
    this.season = season; if (this.neigh) this.tintNeighbours(month, green); this.green = green; this.rawGreen = green; this.dryness = dryness; this.cloud = cloud; WU.uCloud.value = Math.min(1, 0.25 + cloud * 0.6);
    this.applyGrass();
    WU.uFlower.value = [8, 9, 10].includes(month) ? Math.min(1, green * 1.4) : 0;
    this.setTime(this.tod);
  }

  // Pasture colours follow the season's rain and the edge country's mood.
  applyGrass() {
    const ad = Math.max(0, this.arid - 0.5) * 2, aw = Math.max(0, 0.5 - this.arid) * 2;
    WU.uDry.value.set('#c8b583').lerp(new THREE.Color('#d0b27a'), this.dryness).lerp(new THREE.Color('#c99d74'), ad * 0.55);
    WU.uGreen.value = Math.min(1, (this.rawGreen ?? this.green) * (1 - ad * 0.35) + aw * 0.32);
    WU.uLush.value.set('#7f9a50').lerp(new THREE.Color('#90995a'), this.dryness * 0.5).lerp(new THREE.Color('#86905e'), ad * 0.5).lerp(new THREE.Color('#6f9a4e'), aw * 0.35);
  }
  // The edge country's mood, 0 (wet farmland) to 1 (dry outback). It eases across a few seconds, so a month
  // end shows the country turning. The first value is applied at once.
  setAridity(a, now = false) {
    const first = this.aridTarget === null; this.aridTarget = Math.max(0, Math.min(1, a));
    if (first || now || this.reduced) { this.arid = this.aridTarget; this.applyArid(); }
  }
  applyArid() {
    WU.uArid.value = this.arid; this._aridApplied = this.arid;
    if (this.grade) this.grade.uniforms.uArid.value = this.arid;
    this.applyGrass(); if (this.neigh && this._tintArgs) this.tintNeighbours(...this._tintArgs);
    if (this.outbackMats) for (const f of this.outbackMats) f(this.arid);
    if (!this.anim) this.setTime(this.tod);
  }

  // ---------- Month timelapse ----------
  playMonth(R, game, done) {
    const jobs = [];
    for (const id of R.jobs.harvest) jobs.push({ kind: 'harvest', id });
    for (const id of R.jobs.sow) jobs.push({ kind: 'sow', id });
    const rainy = R.weather.rain / Math.max(1, R.weather.mean);
    this._job = -1;
    this.monthStorm = !!(R.weather.storm || R.weather.hail);
    this.anim = { t: 0, tod0: this.tod, dur: this.reduced ? 0.01 : Math.max(5.5, 3 + jobs.length * 2.2), jobs, rain: Math.min(1, Math.max(0, (rainy - 0.7) * 0.9)), done, R, game, frost: R.weather.frost, synced: false };
    for (const j of jobs) { const pd = this.pads[j.id]; if (j.kind === 'harvest') { const lh = game.pad(j.id).lastHarvest; if (lh) { this.setPlants(pd, lh.type); this.setGrowth(pd, lh.type === 'sorghum' ? 1.25 : 1); const [a, b] = cropColours(lh.type, 1); pd.uni.uStem.value.copy(a); pd.uni.uHead.value.copy(b); } } }
    for (const j of jobs) if (j.kind === 'sow') { const pd = this.pads[j.id]; const p = game.pad(j.id); if (p.crop) { this.setPlants(pd, p.crop.type); this.setGrowth(pd, 0.16); const [a, b] = cropColours(p.crop.type, 0); pd.uni.uStem.value.copy(a); pd.uni.uHead.value.copy(b); pd.uni.uReveal.value = 0; } }
  }
  skip() { if (this.anim) this.anim.t = this.anim.dur; }

  frame() {
    // While the living title painting covers the farm, the world rests (js/title-scene.js).
    if (this.hold) { this.clock.getDelta(); return; }
    const raw = this.clock.getDelta(), dt = Math.min(0.05, raw); const T = this.U.time.value += dt;
    const ctl = this.controls;
    this.updateFly(dt);
    if (this.focusAnim && !this.flyAnim && !this.walkState) { const f = this.focusAnim; f.t = this.reduced ? 1 : Math.min(1, f.t + dt * 1.4); const e = 1 - Math.pow(1 - f.t, 3); ctl.target.lerpVectors(f.from, f.to, e); const dist = lerp(f.d0, f.d1, e); const dirv = this.camera.position.clone().sub(ctl.target).normalize(); this.camera.position.copy(ctl.target).add(dirv.multiplyScalar(dist)); if (f.t >= 1) this.focusAnim = null; }
    if (this.orbit && !this.walkState) { const a = dt * 0.035; const p = this.camera.position.clone().sub(ctl.target); p.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); this.camera.position.copy(ctl.target).add(p); }
    if (this.walkState) this.updateWalk(dt);
    else {
    if (!this.observe && !this.flyAnim) { ctl.target.x = Math.max(-260, Math.min(260, ctl.target.x)); ctl.target.z = Math.max(-240, Math.min(280, ctl.target.z)); ctl.target.y = this._lockY ?? 0; }
    ctl.maxPolarAngle = this.observe ? 1.62 : 1.4; ctl.minDistance = this.observe ? 12 : 40;
    ctl.update();
    }
    if (this._sunAt && this._sunAt.distanceTo(ctl.target) > 40 && !this.anim) this.setTime(this.tod);
    // Keep the camera above the ground when it's low.
    const gy = heightAt(this.camera.position.x, this.camera.position.z) + 2.5; if (!this.walkState && this.camera.position.y < gy) this.camera.position.y = gy;
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
    this.U.wind.value = 0.7 + 0.5 * Math.sin(T * 0.3) + this.rain * 0.8;
    if (this.fan) this.fan.rotation.z -= dt * (2.2 + this.U.wind.value * 2.4);
    if (this.hoist) this.hoist.rotation.y += dt * 0.25 * this.U.wind.value;
    this.skyU.time.value = T;
    if (this.aridTarget !== null && Math.abs(this.aridTarget - this.arid) > 0.0005) { this.arid += (this.aridTarget - this.arid) * Math.min(1, dt * 0.5); if (Math.abs(this.arid - this._aridApplied) > 0.006 || Math.abs(this.aridTarget - this.arid) <= 0.0005) this.applyArid(); }
    // Timelapse.
    const A = this.anim;
    if (A) {
      A.t += Math.min(raw, 0.25); const k = Math.min(1, A.t / A.dur);
      const a0 = A.tod0 ?? 16.2, seg = [[0, a0], [0.14, a0 + 3.2], [0.3, a0 + 13.2], [0.9, a0 + 23.6], [1, a0 + 24]];
      let tod = a0 + 24; for (let i = 0; i < seg.length - 1; i++) if (k <= seg[i + 1][0]) { const [k0, t0] = seg[i], [k1, t1] = seg[i + 1]; tod = t0 + (t1 - t0) * (k - k0) / (k1 - k0); break; }
      this.setTime(tod);
      const rainK = A.rain * Math.sin(Math.min(1, k * 1.25) * Math.PI);
      this.rain = rainK; this.rainMesh.visible = rainK > 0.02; if (this.onRain) this.onRain(rainK); this.rainMesh.material.opacity = 0.45 * rainK;
      const n = A.jobs.length;
      this.workHeader.visible = false; this.workTractor.visible = false; this.seeder.visible = false; this.dust.visible = false;
      if (n) {
        const jk = Math.min(0.999, Math.max(0, (k - 0.32) / 0.56)) * n, ji = Math.floor(jk), jf = jk - ji, j = A.jobs[ji];
        if (this.onJob && j && k > 0.32 && k < 0.88 && this._job !== ji) { this._job = ji; this.onJob(j); }
        if (j && k > 0.32 && k < 0.88) {
          const pd = this.pads[j.id], passes = pd.uni.uPasses.value, prog = jf * passes;
          const i = Math.floor(prog), f = prog - i, u = i % 2 === 0 ? f : 1 - f, v = (i + 0.5) / passes;
          const [x, z] = bilin(pd.c, u, v), [x2, z2] = bilin(pd.c, Math.min(1, Math.max(0, u + (i % 2 === 0 ? 0.02 : -0.02))), v);
          const veh = j.kind === 'harvest' ? this.workHeader : this.workTractor;
          veh.visible = true; veh.position.set(x, heightAt(x, z) + 0.2, z); veh.rotation.y = Math.atan2(x2 - x, z2 - z);
          if (j.kind === 'harvest') { pd.uni.uCut.value = prog + 0.0001; this.emitDust(x, heightAt(x, z) + 3, z, dt); if (this.reel) this.reel.rotation.x += dt * 4; }
          else { pd.uni.uReveal.value = prog; this.seeder.visible = true; const back = new THREE.Vector3(0, 0, -7).applyAxisAngle(new THREE.Vector3(0, 1, 0), veh.rotation.y); this.seeder.position.set(x + back.x, heightAt(x + back.x, z + back.z) + 0.1, z + back.z); this.seeder.rotation.y = veh.rotation.y; if (Math.random() < 0.5) this.emitDust(x + back.x, heightAt(x, z) + 1, z + back.z, dt, 2); }
          for (let q = 0; q < ji; q++) { const pq = this.pads[A.jobs[q].id]; if (A.jobs[q].kind === 'harvest') pq.uni.uCut.value = passes + 1; else pq.uni.uReveal.value = 99; }
        }
      }
      WU.uFrost.value = A.frost ? Math.max(0, 1 - Math.abs(k - 0.36) / 0.1) * 0.8 : 0;
      if (k >= 1) {
        this.anim = null; this.rain = 0; this.monthStorm = false; this.rainMesh.visible = false; this.workHeader.visible = false; this.workTractor.visible = false; this.seeder.visible = false; this.dust.visible = false; WU.uFrost.value = 0;
        this.setTime(this.restTod ?? 16.2); A.done && A.done();
      }
    }
    if (this.rainMesh.visible) this.updateRain(dt);
    if (this.dust.visible || this.dustP.some(p => p.life > 0)) this.updateDust(dt);
    this.updateSheep(dt, T); this.updateDogs(dt, T); this.updatePassers(dt); this.updateRoos(dt, T); this.updateScenery(dt);
    this.updateBirds(dt); this.animCos(T); this.updateWeatherMoods(dt); this.updateAtmos(dt, T);
    if (this.selected) this.selected.outline.material.opacity = 0.55 + 0.35 * Math.sin(T * 3);
    // Re-light the environment from the sky when the light has changed (at most a few times a second).
    if (this.envDirty && T - this.envT > (this.low ? 1.2 : 0.3)) { this.envDirty = false; this.envT = T; this.updateEnv(); }
    if (this.grade) this.grade.uniforms.uSeed.value = (T * 60) % 97;
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.adapt(raw);
    if (this.onFrame) this.onFrame();
  }
  // If the first seconds run slowly, step the cost down: resolution first, then bloom and shadow detail. A
  // desktop settles once it runs well. A phone or tablet keeps watching (they slow down as they warm up) and
  // has two more steps: the post-processing (the Low look), then lower resolution and softer shadows.
  adapt(raw) {
    const P = this._perf ||= { n: 0, t: 0, stage: 0 };
    if (P.stage > 4 || document.hidden || raw > 0.5) return;
    P.n++; P.t += raw; if (P.n < (this.touch ? 120 : 90)) return;
    const avg = P.t / P.n; P.n = 0; P.t = 0;
    if (!this.touch) {
      if (P.stage > 2) return;
      if (avg < 0.026) { P.stage = 3; return; }
      P.stage++;
      if (P.stage === 1 && this.renderer.getPixelRatio() > 1) { this.renderer.setPixelRatio(1); this.resize(); }
      else if (P.stage <= 2) { this.lighten(2048); P.stage = 3; }
      return;
    }
    if (avg < 0.036) return; // about 28 frames a second or better: leave it be
    P.stage++;
    if (P.stage === 1) { if (this.renderer.getPixelRatio() > 1) { this.renderer.setPixelRatio(1); this.resize(); } else P.stage++; }
    if (P.stage === 2) { if (this.bloom?.enabled) this.lighten(1024); else P.stage++; }
    if (P.stage === 3) { if (this.composer) { this.composer.dispose?.(); this.composer = null; this.bloom = null; } else P.stage++; }
    if (P.stage === 4) { this.renderer.setPixelRatio(0.8); this.resize(); this.lighten(512); P.stage = 5; }
    this.perfStage = P.stage;
  }
  lighten(shadow) {
    if (this.bloom) this.bloom.enabled = false;
    if (this.sun.shadow.mapSize.x > shadow) { this.sun.shadow.mapSize.set(shadow, shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
  }
  emitDust(x, y, z, dt, n = 6) {
    this.dust.visible = true;
    for (let i = 0; i < n; i++) { const p = this.dustP.find(q => q.life <= 0); if (!p) break; p.x = x + (Math.random() - 0.5) * 6; p.y = y; p.z = z + (Math.random() - 0.5) * 6; p.vy = 2 + Math.random() * 3; p.life = 1.6; }
  }
  updateDust(dt) {
    const a = this.dust.geometry.attributes.position;
    this.dustP.forEach((p, i) => { if (p.life > 0) { p.life -= dt; p.y += p.vy * dt; p.x += dt * 3; } a.setXYZ(i, p.x, p.life > 0 ? p.y : -999, p.z); });
    a.needsUpdate = true; this.dust.visible = true;
  }
  updateRain(dt) {
    const a = this.rainMesh.geometry.attributes.position, c = this.camera.position, t = this.controls.target;
    const cx = (c.x + t.x) / 2, cz = (c.z + t.z) / 2;
    this.rainDrops.forEach((d, i) => { d.y -= d.s * dt; if (d.y < 0) d.y += 140; const x = cx + d.x, z = cz + d.z, y = d.y + heightAt(cx, cz); a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x - 0.6, y - 3.2, z + 0.4); });
    a.needsUpdate = true;
  }

  // ---------- Interaction ----------
  bindPointer(canvas) {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
    const hit = e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, this.camera); const hs = ray.intersectObjects(Object.values(this.pads).map(p => p.mesh)); return hs.length ? hs[0].object.userData.pad : null; };
    // A tap picks a paddock; a drag turns the farm. Fingers wobble more than a mouse, and a second finger
    // (a pinch or a two-finger slide) means the touch was never a tap.
    const fingers = new Set(); let multi = false;
    canvas.addEventListener('pointerdown', e => { fingers.add(e.pointerId); if (fingers.size > 1) multi = true; down = [e.clientX, e.clientY, performance.now()]; this.orbit = false; });
    const lift = e => { fingers.delete(e.pointerId); if (!fingers.size) setTimeout(() => { if (!fingers.size) multi = false; }, 0); };
    canvas.addEventListener('pointerup', e => {
      const was = multi; lift(e); if (!down || was) { if (!fingers.size) down = null; return; }
      const touch = e.pointerType !== 'mouse', slop = touch ? 12 : 6;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < slop && (!touch || performance.now() - down[2] < 600)) { const id = hit(e); this.onPick && this.onPick(id); }
      down = null;
    });
    canvas.addEventListener('pointercancel', e => { lift(e); down = null; });
    canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || down) return; const id = hit(e); if (id !== this.hoverId) { if (this.hoverId && this.pads[this.hoverId] !== this.selected) this.pads[this.hoverId].outline.visible = false; this.hoverId = id; if (id && this.pads[id] !== this.selected) { const o = this.pads[id].outline; o.material.color.set(0xffffff); o.material.opacity = 0.5; o.visible = true; } canvas.style.cursor = id ? 'pointer' : 'grab'; } });
  }
  select(id) {
    if (this.selected) { this.selected.outline.visible = false; }
    this.selected = id ? this.pads[id] : null;
    if (this.selected) { const o = this.selected.outline; o.material.color.set(0xefe3c4); o.visible = true; }
  }
  focus(id, dist) {
    const to = id ? this.pads[id].center.clone().setY(0) : new THREE.Vector3(0, 0, 10);
    if (id && this.panelOffset) { const right = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(-1); to.addScaledVector(right, (dist ?? 300) * this.panelOffset); }
    this.focusAnim = { t: 0, from: this.controls.target.clone(), to, d0: this.camera.position.distanceTo(this.controls.target), d1: dist ?? (id ? 300 : 560) };
  }
  groundAt(x, z) { return heightAt(x, z); }
  project(v) { const p = v.clone().project(this.camera); const r = this.renderer.domElement.getBoundingClientRect(); return { x: (p.x * 0.5 + 0.5) * r.width, y: (-p.y * 0.5 + 0.5) * r.height, vis: p.z < 1 && p.z > -1 }; }
  resize() {
    const c = this.renderer.domElement, w = c.clientWidth || window.innerWidth, h = c.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
  }
}
Object.assign(World.prototype, BuildingMethods, FaunaMethods, AtmosMethods, WeatherMethods, SceneryMethods, OutbackMethods, SiteMethods, WalkMethods, ModelMethods, MomentMethods, WildlifeMethods, FireScarMethods);
