// The 3D station: flat Barkly country, the paddocks and their grass, coolibahs on the creek, the homestead
// yard, bores and yards, cattle, weather and light.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeComposer } from './gfx/post.js';
import { COSMETICS } from './data.js';
import { WU, NOISE, NZ, rng } from './gfx/shaderlib.js';
import { makeSky } from './gfx/sky.js';
import * as TX from './gfx/textures.js';
import { gumGeometry, treeMaterials, shrubGeometry } from './gfx/trees.js';
import { terrainMesh, paddockMaterial, waterMaterial, groundCover, mergeGeos, tintGeo, tussockGeo, shrubGeo } from './gfx/ground.js';
import { BuildingMethods, bakeLoose } from './gfx/buildings.js';
import { StationMethods } from './gfx/station.js';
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
import { PhotoMethods } from './gfx/photos.js';
import { ScatterLod, lighten, thin } from './gfx/lod.js';
import { PAD_GEO, PAD_LAND, CREEK, ROAD, TURKEY_NEST, outbackAt, creekWater, heightAt, lerp, smooth, distPoly, bilin, inAnyPad, inQuad, nearRoad, inYard, inBuilding } from './gfx/layout.js';
export { PAD_GEO, heightAt };
// A stable 0..1 hash of a position, for thinning scenery without touching any random stream.
const hash01 = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const COS = Object.fromEntries(COSMETICS.filter(c => c.options).map(c => [c.id, c.options.map(o => [o[0], o[2], o[3]])]));
const C = c => new THREE.Color(c);
const clamp01 = x => Math.max(0, Math.min(1, x));

// How each land type looks: bare soil, hayed-off grass, grass in the wet, how much greener (or not) it runs than
// the downs, and how thick the tussocks stand.
const LOOK = {
  mitchell: { soil: '#7f6c58', dry: '#cdb67c', lush: '#6f953f', lean: 0, cover: 1 },
  bluebush: { soil: '#6b6455', dry: '#b9ad7c', lush: '#5c8f47', lean: 0.22, cover: 1 },
  redsoil: { soil: '#a9583a', dry: '#d3b47a', lush: '#7f9c47', lean: 0.04, cover: 0.62 },
  scrub: { soil: '#8c5b40', dry: '#8f8a5e', lush: '#4f6c3a', lean: 0.05, cover: 0.75 },
  spinifex: { soil: '#bb6a41', dry: '#c8ae6e', lush: '#9aa55e', lean: -0.1, cover: 0.55 },
};
// Dry grass through the year: straw as it hays off, gold by June, grey-brown by October (0 = fresh straw, 1 = weathered grey).
const BLEACH = [0, 0, 0, 0.05, 0.15, 0.3, 0.45, 0.65, 0.85, 1, 0.9, 0.35];

const GRASS_VS = `
attribute float aTop;
uniform float uTime, uWind;
varying float vTop; varying vec3 vWP;`;
const GRASS_BEGIN = `#include <begin_vertex>
  vTop = aTop;
  vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float ph = uTime * 1.7 + ip.x * 0.09 + ip.z * 0.06;
  float gust = 0.6 + 0.6 * sin(uTime * 0.6 - ip.x * 0.02 + ip.z * 0.01);
  float sway = (sin(ph) + 0.4 * sin(ph * 2.3 + 1.7)) * uWind * gust * aTop * aTop * 0.14;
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
    ctl.minDistance = 40; ctl.maxDistance = 1050; ctl.minPolarAngle = 0.28; ctl.maxPolarAngle = 1.4; ctl.screenSpacePanning = false;
    ctl.zoomSpeed = 0.8; ctl.rotateSpeed = 0.55;
    // On a touch screen: one finger turns, two pinch to zoom and slide. Fingers cover less ground than a mouse.
    ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    if (matchMedia('(pointer: coarse)').matches) { ctl.rotateSpeed = 0.8; ctl.panSpeed = 1.2; }
    this.U = { time: WU.uTime, wind: WU.uWind };
    this.clock = new THREE.Clock();
    this.tod = 16.2; this.rain = 0; this.dryness = 0; this.arid = 0.5; this.aridTarget = null; this.green = 0.4; this.cloud = 0.2; this.season = 'The Wet'; this.month = 2; this.bleach = 0;
    // The Top End's year on the horizon and the ground (js/country.js phaseOf): eased towards phaseT, like the aridity.
    this.phase = { towers: 0, humid: 0, shafts: 0, wetGround: 0, flood: 0, burn: 0, gold: 0 }; this.phaseT = null; this.restRain = 0;
    this.jobs = []; this.pads = {}; this.cattle = []; this.focusAnim = null; this.onPick = null; this.onHover = null;
    this.mats = {};
    if (!low) { const pp = makeComposer(R, this.scene, this.camera); this.composer = pp.composer; this.bloom = pp.bloom; this.grade = pp.grade; this.smoothing = pp.smoothing; }
    this.timings = {}; const T0 = performance.now(); let tp = T0;
    const step = (name, f) => { f(); const t = performance.now(); this.timings[name] = Math.round(t - tp); tp = t; };
    step('lights', () => this.buildLights()); step('sky', () => this.buildSky()); step('terrain', () => this.buildTerrain()); step('water', () => this.buildWater()); step('roads', () => this.buildRoads());
    step('paddocks', () => this.buildPaddocks()); step('trees', () => this.buildTrees()); step('yard', () => this.buildYard()); step('station', () => this.buildStation()); step('fences', () => this.buildFences());
    step('animals', () => { this.buildCattle(); this.buildRoos(); this.buildVehicles(); this.buildWeather(); this.buildBirds(); }); step('cosmetics', () => this.buildCosmetics()); step('moments', () => { this.buildDogs(); this.buildPassers(); });
    step('cover', () => { this.cover = groundCover(low, this.scene); this.buildScrub(this.cover.scrub); this.buildCountry(); }); step('outback', () => this.buildOutback()); step('scenery', () => this.buildScenery()); step('sites', () => this.buildSites()); step('atmos', () => { this.buildAtmos(); this.buildWeatherMoods(); });
    step('detail', () => this.buildLod());
    // Sculpted models replace their procedural stand-ins as they load; the world is complete without them.
    this.modelsReady = this.loadModels();
    // Photo textures take over from the painted stand-ins as they load (js/gfx/photos.js).
    this.photosReady = this.applyPhotos().catch(e => { console.warn('photo textures', e); try { this.cover?.tuft?.model(); } catch { /* already built */ } return null; });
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
    // 4096 on a desktop cost a quarter of each frame for edges nobody could tell apart.
    s.castShadow = true; const sm = this.low ? 1024 : 2048; s.shadow.mapSize.set(sm, sm);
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
    // The creek runs muddy when it runs at all.
    wm.uniforms.uDeep.value.set('#5b4a35'); wm.uniforms.uMud.value.set('#8a6c48');
    this.creekMesh = this.ribbon(CREEK, 17, 0, 0, 4, { material: wm, centre: creekWater });
    const dg = new THREE.CircleGeometry(15, 48); dg.rotateX(-Math.PI / 2);
    this.dam = new THREE.Mesh(dg, wr); this.dam.position.set(-24, heightAt(-24, -16) + 0.6, -16); this.scene.add(this.dam);
    // The turkey nest holds its water above the plain, inside the ring bank.
    const tg = new THREE.CircleGeometry(8.6, 40); tg.rotateX(-Math.PI / 2);
    this.nest = new THREE.Mesh(tg, wr); this.nest.position.set(TURKEY_NEST[0], heightAt(...TURKEY_NEST) + 0.5, TURKEY_NEST[1]); this.scene.add(this.nest);
  }

  buildRoads() {
    const M = this.mat('#5c4a3a'), from = this.scene.children.length;
    // Timber bridge over the creek.
    const by = heightAt(2, 236) + 0.9, tim = this.bridgeMat = new THREE.MeshStandardMaterial({ map: TX.timber(15, '#776350'), roughness: 0.9 });
    tim.map.repeat.set(2, 4);
    this.add(new THREE.BoxGeometry(8.5, 0.45, 18), 0, 2, by, 236, { material: tim });
    for (const s of [-1, 1]) { this.add(new THREE.BoxGeometry(0.25, 0.25, 18), 0, 2 + s * 4.1, by + 0.95, 236, { material: tim }); for (let i = 0; i < 6; i++) this.add(new THREE.BoxGeometry(0.25, 1.1, 0.25), 0, 2 + s * 4.1, by + 0.5, 228 + i * 3.2, { material: tim }); for (const z of [230, 242]) this.add(new THREE.CylinderGeometry(0.3, 0.3, 4.5, 6), '#4d3f33', 2 + s * 3.2, by - 2.4, z); }
    bakeLoose(this.scene, from); // the bridge timbers: one mesh instead of a dozen
  }

  makeTexture(kind) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 1024);
    const r = rng(9);
    for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.12})`; x.fillRect(r() * 256, r() * 1024, 1 + r() * 3, 1 + r() * 3); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }

  buildPaddocks() {
    this.texGrass = this.makeTexture('grass');
    this.grassGeo = tussockGeo(21, 13, 0.8, 0.5);
    for (const id in PAD_GEO) {
      const c = PAD_GEO[id];
      const g = new THREE.PlaneGeometry(1, 1, 32, 32);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = 1 - uv.getY(i); const [x, z] = bilin(c, u, v); p.setXYZ(i, x, heightAt(x, z) + 0.14, z); }
      g.computeVertexNormals();
      const lenU = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), lenV = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]);
      const uni = { uStem: { value: new THREE.Color() }, uHead: { value: new THREE.Color() }, uPast: { value: 0.3 }, uScald: { value: 0 }, uBurn: { value: 0 } };
      const mat = paddockMaterial(this.texGrass, uni);
      const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.userData.pad = id; this.scene.add(mesh);
      const [cx, cz] = bilin(c, 0.5, 0.5);
      const outline = this.outline(c, 0xffffff); outline.visible = false;
      const pd = this.pads[id] = { id, c, mesh, mat, outline, uni, lenU, lenV, land: PAD_LAND[id], look: LOOK[PAD_LAND[id]], center: new THREE.Vector3(cx, heightAt(cx, cz), cz), inst: null, state: null };
      this.setPlants(pd);
    }
  }
  outline(c, color) {
    const pts = []; for (let k = 0; k <= 4; k++) { const [ax, az] = c[k % 4], [bx, bz] = c[(k + 1) % 4]; for (let i = 0; i < 16; i++) { const x = lerp(ax, bx, i / 16), z = lerp(az, bz, i / 16); pts.push(new THREE.Vector3(x, heightAt(x, z) + 1.2, z)); } }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false, fog: false }));
    l.renderOrder = 10; this.scene.add(l); return l;
  }

  grassMaterial(pd) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uTime: WU.uTime, uWind: WU.uWind, uCloud: WU.uCloud, uNz: NZ }, pd.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GRASS_VS).replace('#include <begin_vertex>', GRASS_BEGIN);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + '\nuniform vec3 uStem, uHead; uniform float uCloud, uTime; varying float vTop; varying vec3 vWP;').replace('#include <color_fragment>',
        `#include <color_fragment>
        float pn = fbm3(vWP.xz * 0.03), pf = vnoise(vWP.xz * 0.6);
        vec3 cc = mix(uStem, uHead, smoothstep(0.58 - pn * 0.12, 0.86, vTop)) * (0.62 + 0.46 * vTop);
        cc *= 0.82 + 0.3 * pn + 0.1 * (pf - 0.5);
        cc = mix(cc, cc * vec3(1.08, 1.02, 0.86), smoothstep(0.55, 0.8, pn) * 0.5);
        float cs = fbm3(vWP.xz * 0.0016 + uTime * vec2(0.0045, 0.0018));
        diffuseColor.rgb = cc * vColor * (1.0 - uCloud * 0.36 * smoothstep(0.42, 0.68, cs));`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif');
    };
    m.customProgramCacheKey = () => 'grass';
    return m;
  }
  // A paddock's grass: tussocks scattered across it, thinner on the lighter country. Built once; sync() sets
  // how tall and what colour they stand.
  setPlants(pd) {
    const base = this.grassGeo, dens = (this.low ? 1.5 : 0.95) / Math.sqrt(pd.look.cover), gap = 3.0;
    const nr = Math.max(4, Math.round(pd.lenV / gap / dens)), nc = Math.max(4, Math.round(pd.lenU / gap / dens));
    const count = nr * nc;
    const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k]);
    const mesh = new THREE.InstancedMesh(geo, this.grassMaterial(pd), count);
    const r = rng(pd.id.length * 97 + pd.id.charCodeAt(0)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const v = (i + 0.5 + (r() - 0.5) * 0.9) / nr, u = (j + 0.5 + (r() - 0.5) * 0.9) / nc;
      const [x, z] = bilin(pd.c, Math.min(0.985, Math.max(0.015, u)), Math.min(0.985, Math.max(0.015, v)));
      p.set(x, heightAt(x, z) + 0.1, z); q.setFromAxisAngle(up, r() * 6.28);
      const sc = 2.3 * (0.85 + r() * 0.3); s.set(sc * 1.15, sc, sc * 1.15);
      m4.compose(p, q, s); mesh.setMatrixAt(k, m4);
      const b = 0.85 + r() * 0.25; col.setRGB(b, b, b * (0.95 + r() * 0.1)); mesh.setColorAt(k, col); k++;
    }
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false;
    mesh.userData.base = Array.from({ length: count }, (_, i) => { const mm = new THREE.Matrix4(); mesh.getMatrixAt(i, mm); return mm; });
    pd.inst = mesh; pd.growth = -1; this.scene.add(mesh);
  }
  setGrowth(pd, h) {
    if (!pd.inst || Math.abs(pd.growth - h) < 0.01) return; pd.growth = h;
    const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    pd.inst.userData.base.forEach((b, i) => { b.decompose(pos, q, s); m4.compose(pos, q, s.set(s.x, s.y * h, s.z)); pd.inst.setMatrixAt(i, m4); });
    pd.inst.instanceMatrix.needsUpdate = true;
  }

  // Sync the country with the simulation: each paddock's grass follows its feed, its land condition and the
  // season; a burnt paddock is black, then flushes green with the next rain.
  sync(game) {
    const S = game.S, t = S.t, grey = C('#96866c'), gold = C('#dcae52'), gk = (this.phaseT || this.phase).gold * 0.5;
    for (const p of S.paddocks) {
      const pd = this.pads[p.id]; if (!pd) continue;
      const run = !!(p.owned || p.leased), L = pd.look;
      pd.mesh.visible = run; if (pd.inst) pd.inst.visible = run;
      if (pd.fence) pd.fence.visible = run;
      if (!run) { pd.state = { run, feed: 0 }; continue; }
      const norm = Math.max(1, game.normalGrowth(p)), feed = Math.max(0, Math.min(1.4, p.feed / norm)), cond = clamp01((p.cond ?? 70) / 100);
      // Months since a wildfire (black for a season) or an early burn (a lighter, patchier scorch).
      const fireAge = t - (p.fireT ?? -99), burnAge = t - (p.burnT ?? -99);
      const char = Math.max(fireAge >= 0 && fireAge < 6 ? 1 - Math.max(0, fireAge - 1) / 5 : 0, burnAge >= 0 && burnAge < 4 ? 0.6 * (1 - Math.max(0, burnAge - 1) / 3) : 0);
      const flush = Math.min(fireAge, burnAge) < 9 && this.green > 0.35 ? 0.25 : 0;
      const g = clamp01(this.green + L.lean + (Math.min(1, feed) - 0.6) * 0.2 + flush);
      const dry = C(L.dry).lerp(gold, gk).lerp(grey, this.bleach * 0.7), grass = dry.clone().lerp(C(L.lush), g);
      const stem = pd.uni.uStem.value, head = pd.uni.uHead.value;
      stem.copy(grass).multiplyScalar(0.9); head.copy(grass).lerp(C('#e3d3a2'), 0.4 * (1 - g));
      const cover = clamp01(0.18 + 0.8 * Math.min(1, feed)) * (0.55 + 0.45 * cond) * L.cover;
      pd.mat.color.set(L.soil).lerp(grass, Math.min(0.92, cover)); pd.uni.uPast.value = 0.3 * cover;
      pd.uni.uScald.value = clamp01((62 - (p.cond ?? 70)) / 30) * 0.8;
      pd.uni.uBurn.value = char;
      let h = 0.22 + 0.78 * Math.min(1, feed) * (0.7 + 0.3 * cond);
      if (char > 0.02) { stem.lerp(C('#2a2622'), char * 0.9); head.lerp(C('#4a4339'), char * 0.9); h = Math.min(h, 0.15 + 0.5 * (1 - char) + flush); }
      this.setGrowth(pd, h);
      pd.state = { run, feed, cond, char, green: g };
    }
    this.syncAtmos(S);
    this.syncStation(S);
    this.updateHerd(S);
    this.applyCos(S.cos, S.farmName);
    // Water: the house dam and the turkey nest follow the season's storage, and the creek only runs in the wet.
    const dam = S.climate.dam ?? 0.6, m = (2 + t) % 12, wet = [11, 0, 1, 2].includes(m) || dam > 0.75;
    this.dam.position.y = heightAt(-24, -16) + 0.3 + dam * 1.5;
    this.nest.position.y = heightAt(...TURKEY_NEST) + 0.7 + dam * 1.5;
    this.creekFlow = wet ? clamp01(0.35 + dam * 0.8) : clamp01((dam - 0.45) * 1.6);
    // A very big month puts the creek over its banks; a dry bed cracks (the terrain shader reads uCreekDry).
    const flood = (this.phaseT || this.phase).flood || 0;
    this.creekMesh.visible = this.creekFlow > 0.04; this.creekMesh.position.y = (this.creekFlow - 0.85) * 1.5 + flood * 1.5;
    WU.uCreekDry.value = 1 - clamp01(this.creekFlow * 2.5);
    // Galahs and corellas feed on the best-grassed paddock.
    const best = S.paddocks.filter(p => this.pads[p.id]?.state?.run).sort((a, b) => this.pads[b.id].state.feed - this.pads[a.id].state.feed)[0];
    if (best) { const [x, z] = bilin(PAD_GEO[best.id], 0.45, 0.55); this.galahSpot = [x, z]; }
    this.syncWild(S);
  }

  // ---------- Fences: steel pickets, strainer assemblies at the corners, three plain wires. ----------
  // lines: [[a, b], ...] as [x, z] pairs. Returns a group, so a set of fences can be shown or hidden together.
  fenceRun(lines, seed = 55, birds = false) {
    const posts = [], strain = [], wire = [], r = rng(seed), G = new THREE.Group(); this.scene.add(G);
    const edge = (a, b, gap = 6.5) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / gap));
      for (let i = 0; i <= n; i++) {
        const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n);
        if (i === 0 || i === n) strain.push([x, z, Math.atan2(b[0] - a[0], b[1] - a[1]) + (i ? Math.PI : 0)]); else posts.push([x, z]);
        if (i > 0) { const px = lerp(a[0], b[0], (i - 1) / n), pz = lerp(a[1], b[1], (i - 1) / n); for (const hh of [0.45, 0.85, 1.25]) { const sag = 0.06; wire.push(px, heightAt(px, pz) + hh, pz, (px + x) / 2, heightAt((px + x) / 2, (pz + z) / 2) + hh - sag, (pz + z) / 2, (px + x) / 2, heightAt((px + x) / 2, (pz + z) / 2) + hh - sag, (pz + z) / 2, x, heightAt(x, z) + hh, z); } }
      }
    };
    for (const [a, b, gap] of lines) edge(a, b, gap);
    const pm = this.M.post, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    const pg = new THREE.BoxGeometry(0.14, 1.55, 0.12); pg.translate(0, 0.72, 0);
    const im = new THREE.InstancedMesh(pg, pm, posts.length); im.userData.scar = 'post';
    posts.forEach(([x, z], i) => { e.set((r() - 0.5) * 0.08, r() * 3, (r() - 0.5) * 0.08); q.setFromEuler(e); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, s.set(0.85 + r() * 0.35, 0.9 + r() * 0.2, 0.85 + r() * 0.35)); im.setMatrixAt(i, m4); if (birds) this.postTops.push([x, heightAt(x, z) - 0.05 + 1.495 * s.y, z]); });
    im.castShadow = true; im.receiveShadow = true; G.add(im);
    // Strainer: a thick post with a diagonal stay.
    const sg = mergeGeos([tintGeo((() => { const g = new THREE.CylinderGeometry(0.17, 0.2, 1.9, 7); g.translate(0, 0.85, 0); return g; })(), '#ffffff'), tintGeo((() => { const g = new THREE.CylinderGeometry(0.08, 0.09, 2.3, 5); g.translate(0, 1.15, 0); g.rotateX(0.95); g.translate(0, 0.05, 0); return g; })(), '#ffffff')]);
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(sg.attributes.position.count * 2).map((_, i) => (i % 2 ? sg.attributes.position.getY(i >> 1) / 2 : (i >> 1) % 7 / 7)), 2));
    const sm = new THREE.InstancedMesh(sg, pm, strain.length); sm.userData.scar = 'post';
    strain.forEach(([x, z, a], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); m4.compose(v.set(x, heightAt(x, z) - 0.05, z), q, s.set(1, 1, 1)); sm.setMatrixAt(i, m4); });
    sm.castShadow = true; sm.receiveShadow = true; G.add(sm);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    G.add(new THREE.LineSegments(wg, this.lineMat(0x55534d, 0.5)));
    return G;
  }
  buildFences() {
    // Post tops are kept for the birds that sit on them (gfx/wildlife.js).
    this.postTops = [];
    const sides = id => [0, 1, 2, 3].map(k => [PAD_GEO[id][k], PAD_GEO[id][(k + 1) % 4]]);
    const main = Object.keys(PAD_GEO).filter(id => id !== 'outstation').flatMap(sides);
    for (let i = 0; i < this.boundary.length - 1; i++) { const a = this.boundary[i], b = this.boundary[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) main.push([a, b, 6]); }
    this.fenceRun(main, 55, true);
    // The outstation's fences show only while it is yours to run.
    this.pads.outstation.fence = this.fenceRun(sides('outstation'), 57);
    // Subdivision fencing and laneways, once built: each big paddock split in four, with a lane down the middle of the run.
    const sub = [];
    for (const id of ['bullwaddy', 'seven', 'jumpup', 'coolibah', 'brolga', 'turkey', 'desert']) { const c = PAD_GEO[id]; sub.push([bilin(c, 0.5, 0), bilin(c, 0.5, 1), 9], [bilin(c, 0, 0.5), bilin(c, 1, 0.5), 9]); }
    for (const dz of [-4, 4]) sub.push([[-186, -45 + dz], [-52, -47 + dz], 9], [[70, -46 + dz], [192, -40 + dz], 9]);
    this.groups.fencing = this.fenceRun(sub, 59); this.groups.fencing.visible = false;
  }

  // ---------- Trees: coolibahs along the creek, a few shade trees round the homestead, lancewood and bullwaddy
  // ---------- Detail by distance (gfx/lod.js) ----------
  // The scattered things that are many, small and far: full detail near the camera, a light stand-in beyond.
  // Distances are set so the change happens while each thing is still only a few dozen pixels tall.
  buildLod() {
    const L = this.lod = new ScatterLod();
    const blob = cells => g => lighten(g, cells);
    for (const im of this.saltbushMeshes || []) L.add(im, { dist: 70, far: blob(4) });
    for (const im of this.torMeshes || []) L.add(im, { dist: 150, far: blob(6) });
    for (const im of this.breakawayMeshes || []) L.add(im, { dist: 220, far: blob(5) });
    for (const im of this.redgumMeshes || []) {
      L.add(im, { dist: 320, far: blob(16) });
      if (im.userData.leaves) L.add(im.userData.leaves, { dist: 320, far: g => thin(g, 2, 2, 1.4) });
    }
    for (const im of (this.cover?.tussocks || []).concat(this.farTussocks || [])) L.add(im, { dist: 150, far: g => thin(g, 4, 2, 1.5) });
    if (this.rooMesh) L.add(this.rooMesh, { dist: 140, far: blob(7), moving: true });
    if (this.emuMesh) L.add(this.emuMesh, { dist: 140, far: blob(7), moving: true });
  }

  // scrub in Bullwaddy paddock, and thin timber far out. The downs themselves are open grass. ----------
  buildTrees() {
    const r = rng(42);
    this.leafAtlas = TX.leafAtlas(); this.treeMat = treeMaterials(this.leafAtlas);
    this.jacarandaMat = treeMaterials(TX.leafAtlas([[6, 72, 50], [12, 74, 54], [2, 66, 46], [18, 70, 56]], 77, true)).leaves;
    if (!this.low) { this.treeMat.leaves.alphaToCoverage = true; this.jacarandaMat.alphaToCoverage = true; }
    const V = [['redgum', 1], ['redgum', 2], ['redgum', 3], ['box', 4], ['box', 5], ['tall', 6], ['stag', 7], ['sapling', 8], ['box', 9], ['mulga', 10]];
    const geos = V.map(([k, s]) => gumGeometry(s * 131, k)), far = V.map(([k, s]) => gumGeometry(s * 131 + 7, k, 1));
    const spots = [];
    const pick = (opts) => opts[Math.floor(r() * opts.length)];
    const free = (x, z) => !nearRoad(x, z, 6) && !inYard(x, z, 0.5) && !inBuilding(x, z, 3) && distPoly(x, z, CREEK) > 4 && !inAnyPad(x, z, 3);
    // Coolibahs line the creek.
    for (let i = 0; i < CREEK.length - 1; i++) { const [ax, az] = CREEK[i], [bx, bz] = CREEK[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 12); for (let k = 0; k < n; k++) { if (r() < 0.1) continue; const t = k / n, side = r() < 0.5 ? -1 : 1, off = 7 + r() * 9; const x = lerp(ax, bx, t) - (bz - az) / L * off * side, z = lerp(az, bz, t) + (bx - ax) / L * off * side; if (!free(x, z)) continue; spots.push([x, z, 0.9 + r() * 0.45, r() < 0.12 ? 6 : pick([0, 1, 2])]); } }
    // Box gums along the road, round the homestead, at paddock corners and as old paddock trees.
    for (let i = 0; i < ROAD.length - 1; i++) { const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 26); for (let k = 0; k < n; k++) { if (r() < 0.72) continue; const side = r() < 0.5 ? -1 : 1, x = lerp(ax, bx, k / n) + side * (11 + r() * 4), z = lerp(az, bz, k / n) + (r() - 0.5) * 6; if (free(x, z)) spots.push([x, z, 0.8 + r() * 0.3, pick([3, 4, 5, 8])]); } }
    for (const [x, z, v] of [[-50, -10, 3], [-30, 30, 5], [-18, 44, 4], [28, 40, 3], [52, -34, 8], [-44, 8, 4], [14, 46, 5], [-12, -30, 8], [56, 36, 7], [-44, 30, 7], [-22, 26, 8], [6, 16, 4]].filter(([x, z]) => !inBuilding(x, z, 1))) spots.push([x + (r() - 0.5) * 3, z + (r() - 0.5) * 3, 0.8 + r() * 0.3, v]);
    for (const [x, z, v] of [[130, -90, 3], [120, 20, 4], [-150, 20, 0], [-120, -10, 1], [110, 150, 4], [-95, 30, 6]]) spots.push([x, z, 1.0 + r() * 0.25, v]);
    for (const id in PAD_GEO) { const c = PAD_GEO[id]; for (const k of [0, 1, 2, 3]) if (r() < 0.2) { const x = c[k][0] + (r() - 0.5) * 8, z = c[k][1] + (r() - 0.5) * 8; if (free(x, z)) spots.push([x, z, 0.8 + r() * 0.35, pick([3, 4, 8, 0])]); } }
    // Lancewood and bullwaddy: thick, dark scrub across Bullwaddy paddock, thinning towards the downs.
    { const c = PAD_GEO.bullwaddy; for (let i = 0; i < (this.low ? 130 : 260); i++) { const u = 0.03 + r() * 0.94, v = 0.03 + r() * 0.94; if (r() < smooth(0.55, 1, u) * 0.6) continue; const [x, z] = bilin(c, u, v); spots.push([x, z, 0.85 + r() * 0.6, r() < 0.75 ? 9 : 7]); } }
    // Timber far out: a few clumps on the low rises, thinning into open country.
    const clumps = this.low ? 24 : 46;
    for (let i = 0; i < clumps; i++) {
      const a = r() * 6.28, d = 300 + r() * 560, cx = Math.cos(a) * d * 1.2, cz = Math.sin(a) * d - 20;
      if (cz > 300 && Math.abs(cx) < 60) continue;
      const n = 4 + Math.floor(r() * 10), rad = 18 + r() * 40;
      for (let k = 0; k < n; k++) { const x = cx + (r() - 0.5) * rad * 2, z = cz + (r() - 0.5) * rad * 2; if ((Math.abs(x) < 250 && z > -230 && z < 260) || inAnyPad(x, z, -8)) continue; spots.push([x, z, 0.85 + r() * 0.5, pick([3, 4, 5, 8, 0, 1])]); }
    }
    for (let i = 0; i < (this.low ? 70 : 130); i++) { const a = r() * 6.28, d = 260 + r() * 620; const x = Math.cos(a) * d * 1.2, z = Math.sin(a) * d - 20; if ((z > 300 && Math.abs(x) < 60) || (Math.abs(x) < 250 && z > -230 && z < 260) || inAnyPad(x, z, -8)) continue; spots.push([x, z, 0.8 + r() * 0.5, pick([0, 1, 3, 4, 8, 6])]); }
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
    this.groups = this.groups || {};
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
    if (this.houseTank) this.houseTank.material = A.mural ? this.muralMat : this.M.tank;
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
    // The sun stands high all year this far north: nearly overhead in the wet, a little lower in the dry.
    const maxEl = [1, 1, 0.97, 0.92, 0.86, 0.82, 0.83, 0.88, 0.94, 0.98, 1, 1][this.month ?? 2];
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
    // The season on the horizon: milky humid air in the build-up and the wet, a brown smoke layer in the early dry.
    const PH = this.phase, hum = PH.humid, brn = PH.burn, lit = 0.2 + day * 0.8;
    this.scene.fog.near -= hum * 170 + brn * 60; this.scene.fog.far -= hum * 620 + brn * 280;
    this.scene.fog.color.lerp(new THREE.Color('#d3d9d6').multiplyScalar(lit), hum * 0.45).lerp(new THREE.Color('#b3987a').multiplyScalar(lit), brn * 0.3);
    U.towers.value = PH.towers; U.shafts.value = PH.shafts; U.burn.value = brn; U.humid.value = hum;
    U.hazeCol.value.set('#e1e5e1').multiplyScalar(0.15 + day * 0.85).lerp(skyHor, 0.35);
    U.smokeCol.value.set('#8d7a69').multiplyScalar(0.18 + day * 0.72).lerp(new THREE.Color('#c97a44'), gold * 0.3 * day);
    WU.uSkyRef.value.copy(skyHor).lerp(skyTop, 0.55).multiplyScalar(0.9);
    this.hemi.intensity *= 1 + hum * 0.12; this.sun.intensity *= 1 - hum * 0.1 - brn * 0.06;
    if (this.wxA) this.applyWxLight(day);
    this._hemiBase = this.hemi.intensity;
    const key = Math.round(h * 6) + '|' + Math.round(cover * 10) + '|' + Math.round(wet * 10) + '|' + Math.round(haze * 10) + '|' + Math.round(this.arid * 8) + '|' + Math.round((this.wxA?.dust || 0) * 8) + '|' + Math.round((this.wxA?.storm || 0) * 8) + '|' + Math.round(this.phase.towers * 6) + Math.round(this.phase.humid * 6) + Math.round(this.phase.burn * 6);
    if (key !== this._envKey) { this._envKey = key; this.envDirty = true; }
  }
  setSeason(season, green, dryness, cloud, month = 2) {
    // Each part of the year rests at its own hour: steamy wet-season afternoons, clear early-dry mornings,
    // long gold evenings in the dry, and the hard white light of the build-up.
    this.restTod = { 'The Wet': 15.6, 'Early dry': 9.4, 'The Dry': 16.6, 'Late dry': 16.9, 'Build-up': 14.2 }[season] ?? 16.2;
    if (!this.anim && !this.observe && !this.holdTime) this.tod = this.restTod;
    this.season = season; this.month = month; this.bleach = BLEACH[month] ?? 0; this.green = green; this.rawGreen = green; this.dryness = dryness; this.cloud = cloud; WU.uCloud.value = Math.min(1, 0.25 + cloud * 0.6);
    this.applyGrass();
    // Wildflowers on the downs as the wet finishes.
    WU.uFlower.value = [2, 3].includes(month) ? Math.min(1, green * 1.1) : 0;
    this.setTime(this.tod);
  }

  // Grass colours follow the season's rain: green in the wet, straw as it hays off, grey-brown late in the dry.
  applyGrass() {
    const ad = Math.max(0, this.arid - 0.5) * 2, aw = Math.max(0, 0.5 - this.arid) * 2;
    WU.uDry.value.set('#cdb67c').lerp(new THREE.Color('#dcae52'), (this.phaseT || this.phase).gold * 0.5).lerp(new THREE.Color('#96866c'), this.bleach * 0.7).lerp(new THREE.Color('#c99d74'), ad * 0.35);
    WU.uGreen.value = Math.min(1, (this.rawGreen ?? this.green) * (1 - ad * 0.3) + aw * 0.12);
    WU.uLush.value.set('#6f953f').lerp(new THREE.Color('#86905e'), ad * 0.5).lerp(new THREE.Color('#5f9a44'), aw * 0.3);
  }
  // The edge country's mood, 0 (wet farmland) to 1 (dry outback). It eases across a few seconds, so a month
  // end shows the country turning. The first value is applied at once.
  setAridity(a, now = false) {
    const first = this.aridTarget === null; this.aridTarget = Math.max(0, Math.min(1, a));
    if (first || now || this.reduced) { this.arid = this.aridTarget; this.applyArid(); }
  }
  // The season's sky and ground (towers, humidity, rain shafts, wet ground, smoke, gold). The first value, a
  // loaded save and Reduce motion apply at once; otherwise the country turns over a few seconds.
  setPhase(P, now = false) {
    if (!P) return; const first = this.phaseT === null; this.phaseT = { ...this.phase, ...P };
    if (first || now || this.reduced) { Object.assign(this.phase, this.phaseT); this.applyPhase(); }
  }
  applyPhase() { WU.uWetG.value = this.phase.wetGround; this.applyGrass(); if (!this.anim) this.setTime(this.tod); }
  applyArid() {
    WU.uArid.value = this.arid; this._aridApplied = this.arid;
    if (this.grade) this.grade.uniforms.uArid.value = this.arid;
    this.applyGrass();
    if (this.outbackMats) for (const f of this.outbackMats) f(this.arid);
    if (!this.anim) this.setTime(this.tod);
  }

  // ---------- Month timelapse ----------
  playMonth(R, game, done) {
    const jobs = [];
    for (const id of R.jobs?.fire || []) jobs.push({ kind: 'fire', id });
    for (const id of R.jobs?.burn || []) jobs.push({ kind: 'burn', id });
    for (const id of R.jobs?.muster || []) jobs.push({ kind: 'muster', id });
    if ((R.sales || []).length) jobs.push({ kind: 'truck', head: R.sales.reduce((n, s) => n + (s.n || 0), 0) });
    const list = jobs.filter(j => j.kind === 'truck' || this.pads[j.id]).slice(0, 5);
    // Rain in the timelapse goes by the millimetres that fell, not by the month's average: 3 mm in July is a dry month.
    const mm = R.weather?.rain || 0;
    this._job = -1;
    this.monthStorm = !!R.weather?.storm || mm > 90;
    this.anim = { t: 0, tod0: this.tod, dur: this.reduced ? 0.01 : Math.max(5.5, 3.4 + list.length * 2.4), jobs: list, rain: clamp01((mm - 18) / 110), done, R, game };
  }
  skip() { if (this.anim) this.anim.t = this.anim.dur; }

  frame() {
    // While the living title painting covers the station, the world rests (js/title-scene.js).
    if (this.hold) { this.clock.getDelta(); return; }
    const raw = this.clock.getDelta(), dt = Math.min(0.05, raw); const T = this.U.time.value += dt;
    const ctl = this.controls;
    this.updateFly(dt);
    if (this.focusAnim && !this.flyAnim && !this.walkState) { const f = this.focusAnim; f.t = this.reduced ? 1 : Math.min(1, f.t + dt * 1.4); const e = 1 - Math.pow(1 - f.t, 3); ctl.target.lerpVectors(f.from, f.to, e); const dist = lerp(f.d0, f.d1, e); const dirv = this.camera.position.clone().sub(ctl.target).normalize(); this.camera.position.copy(ctl.target).add(dirv.multiplyScalar(dist)); if (f.t >= 1) this.focusAnim = null; }
    if (this.orbit && !this.walkState) { const a = dt * 0.035; const p = this.camera.position.clone().sub(ctl.target); p.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); this.camera.position.copy(ctl.target).add(p); }
    if (this.walkState) this.updateWalk(dt);
    else {
    // OzBot camera controls (js/oz-nav.js): WASD, arrows, the on-screen buttons and trackpad scrolling.
    if (this.nav && !this.observe && !this.flyAnim && this.nav.update(raw)) { this.orbit = false; this.focusAnim = null; }
    if (!this.observe && !this.flyAnim) { ctl.target.x = Math.max(-260, Math.min(260, ctl.target.x)); ctl.target.z = Math.max(-330, Math.min(280, ctl.target.z)); ctl.target.y = this._lockY ?? 0; }
    ctl.maxPolarAngle = this.observe ? 1.62 : 1.4; ctl.minDistance = this.observe ? 12 : 40;
    ctl.update();
    }
    if (this._sunAt && this._sunAt.distanceTo(ctl.target) > 40 && !this.anim) this.setTime(this.tod);
    // Keep the camera above the ground when it's low.
    const gy = heightAt(this.camera.position.x, this.camera.position.z) + 2.5; if (!this.walkState && this.camera.position.y < gy) this.camera.position.y = gy;
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
    this.U.wind.value = 0.7 + 0.5 * Math.sin(T * 0.3) + this.rain * 0.8;
    for (const f of this.fans || []) f.rotation.z -= dt * (2.2 + this.U.wind.value * 2.4);
    if (this.hoist) this.hoist.rotation.y += dt * 0.25 * this.U.wind.value;
    this.skyU.time.value = T;
    if (this.aridTarget !== null && Math.abs(this.aridTarget - this.arid) > 0.0005) { this.arid += (this.aridTarget - this.arid) * Math.min(1, dt * 0.5); if (Math.abs(this.arid - this._aridApplied) > 0.006 || Math.abs(this.aridTarget - this.arid) <= 0.0005) this.applyArid(); }
    if (this.phaseT) { let moved = false; for (const k in this.phase) { const d = this.phaseT[k] - this.phase[k]; if (Math.abs(d) > 0.003) { this.phase[k] += d * Math.min(1, dt * 0.45); moved = true; } else this.phase[k] = this.phaseT[k]; } if (moved && ((this._phN = (this._phN || 0) + 1) % 6 === 0 || this.anim)) this.applyPhase(); else if (!moved && this._phN) { this._phN = 0; this.applyPhase(); } }
    // Timelapse.
    const A = this.anim;
    if (A) {
      A.t += Math.min(raw, 0.25); const k = Math.min(1, A.t / A.dur);
      const a0 = A.tod0 ?? 16.2, seg = [[0, a0], [0.14, a0 + 3.2], [0.3, a0 + 13.2], [0.9, a0 + 23.6], [1, a0 + 24]];
      let tod = a0 + 24; for (let i = 0; i < seg.length - 1; i++) if (k <= seg[i + 1][0]) { const [k0, t0] = seg[i], [k1, t1] = seg[i + 1]; tod = t0 + (t1 - t0) * (k - k0) / (k1 - k0); break; }
      this.setTime(tod);
      const rainK = A.rain * Math.sin(Math.min(1, k * 1.25) * Math.PI);
      this.rain = rainK; this.rainMesh.visible = rainK > 0.02; if (this.onRain) this.onRain(rainK); this.rainMesh.material.opacity = 0.45 * rainK;
      this.playJobs(A, k, dt);
      if (k >= 1) {
        this.anim = null; this.rain = 0; this.monthStorm = false; this.rainMesh.visible = false; this.endJobs();
        this.setTime(this.restTod ?? 16.2); A.done && A.done();
      }
    }
    // Between months, a wet-season storm month keeps a thin rain falling (a third of the drops, no change to the light).
    if (!A) { const rr = this.restRain = this.wxA && this.wxA.storm > 0.6 && this.phase.shafts > 0.25 && !this.walkState && !this.hold ? Math.min(0.5, (this.wxA.storm - 0.6) * 1.1 + this.phase.shafts * 0.12) : 0; this.rainMesh.visible = rr > 0.03; if (rr > 0.03) this.rainMesh.material.opacity = 0.12 * rr + 0.03; }
    const drops = A ? this.rainN : Math.round(this.rainN * 0.35); if (this._drops !== drops) { this._drops = drops; this.rainMesh.geometry.setDrawRange(0, drops * 2); }
    if (this.rainMesh.visible) this.updateRain(dt);
    if (this.dust.visible || this.dustP.some(p => p.life > 0)) this.updateDust(dt);
    this.updateCattle(dt, T); this.updateStation(dt, T); this.updateDogs(dt, T); this.updatePassers(dt); this.updateRoos(dt, T); this.updateScenery(dt);
    this.updateBirds(dt); this.animCos(T); this.updateWeatherMoods(dt); this.updateAtmos(dt, T);
    if (this.selected) this.selected.outline.material.opacity = 0.55 + 0.35 * Math.sin(T * 3);
    // Re-light the environment from the sky when the light has changed (at most a few times a second).
    if (this.envDirty && T - this.envT > (this.low ? 1.2 : 0.3)) { this.envDirty = false; this.envT = T; this.updateEnv(); }
    if (this.grade) this.grade.uniforms.uSeed.value = (T * 60) % 97;
    this.lod.update(this.camera);
    this.shadowTick();
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.adapt(raw);
    if (this.onFrame) this.onFrame();
  }
  // The shadow map is redrawn on every second frame. Nearly everything that casts a shadow stands still, and the
  // few things that move (sheep, the ute, leaves in the wind) move too little in a sixtieth of a second for a
  // shadow one frame old to show. While the month plays the sun is sweeping the sky, so every frame is drawn.
  shadowTick(force = false) {
    const sm = this.renderer.shadowMap; sm.autoUpdate = false;
    this._shadowOdd = !this._shadowOdd;
    if (force || this.anim || this._shadowOdd || !this.sun.shadow.map) sm.needsUpdate = true;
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
      // A desktop or laptop: aim for a steady 45 frames a second or better. Resolution first, then the light
      // edge smoothing (the largest single saving, and the colour grade and glow stay), then shadow detail.
      // The post-processing itself is kept: measured on a laptop it is about a millisecond of the frame.
      // Each step waits for the next 90 frames to judge it.
      if (P.stage > 3) return;
      if (avg < 0.022) { P.stage = 4; return; }
      P.stage++;
      if (P.stage === 1) { if (this.renderer.getPixelRatio() > 1) { this.renderer.setPixelRatio(1); this.resize(); } else P.stage++; }
      if (P.stage === 2) { if (this.smoothing && this.composer) this.smoothing(true); else P.stage++; }
      if (P.stage === 3) this.lighten(1024);
      this.perfStage = P.stage;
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
    if (this.sun.shadow.mapSize.x > shadow) { this.sun.shadow.mapSize.set(shadow, shadow); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.renderer.shadowMap.needsUpdate = true; }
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
    const D = this.rainDrops; for (let i = 0, n = this._drops ?? D.length; i < n; i++) { const d = D[i]; d.y -= d.s * dt; if (d.y < 0) d.y += 140; const x = cx + d.x, z = cz + d.z, y = d.y + heightAt(cx, cz); a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x - 0.6, y - 3.2, z + 0.4); }
    a.needsUpdate = true;
  }

  // ---------- Interaction ----------
  bindPointer(canvas) {
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
    const hit = e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, this.camera); const hs = ray.intersectObjects(Object.values(this.pads).filter(p => p.mesh.visible).map(p => p.mesh)); return hs.length ? hs[0].object.userData.pad : null; };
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
    this.selected = (id && this.pads[id]) || null;
    if (this.selected) { const o = this.selected.outline; o.material.color.set(0xefe3c4); o.visible = true; }
  }
  focus(id, dist) {
    const to = id && this.pads[id] ? this.pads[id].center.clone().setY(0) : new THREE.Vector3(0, 0, 10);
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
Object.assign(World.prototype, BuildingMethods, StationMethods, FaunaMethods, AtmosMethods, WeatherMethods, SceneryMethods, OutbackMethods, SiteMethods, WalkMethods, ModelMethods, MomentMethods, WildlifeMethods, PhotoMethods);
