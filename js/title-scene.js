// The living title: the title painting, brought gently to life.
// The ChatGPT painting (and its after-rain twin) is drawn through a small WebGL shader that moves parts of it:
//   sky      the clouds drift and billow (a two-phase flow, so nothing smears off the edge)
//   trees    the gum canopies sway in the wind, and the windmill turns
//   ground   gusts run through the grass and saltbush; cloud shadows slide across the paddocks
//   water    the dam shimmers
//   light    the low sun breathes as cloud crosses it; dust hangs over the plain in dry country,
//            the after-rain painting fades in over the dry one in a wet run
// On top, a 2D layer flies the odd flock of birds and a hawk, and floats dust motes in the low light.
// The mood (dry or after-rain) follows the saved farm. With no WebGL, or with reduced motion, the plain
// painting stays as it was. Regions (gums, windmill, dam, horizon, sun) are hand-placed for the current
// title-panorama composition; a new title painting needs them placed again. The wet twin must share the framing.
import * as Art from './assets.js';

const VERT = `attribute vec2 p; varying vec2 st; void main() { st = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
varying vec2 st;
uniform sampler2D dry, wet, mask;
uniform float t, wetK, dust, aspect, zoom;
uniform vec2 pan, focus;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float ell(vec2 uv, vec2 c, vec2 r, float soft) { vec2 d = (uv - c) / r; return 1.0 - smoothstep(1.0 - soft, 1.0, length(d)); }
vec3 paint(vec2 uv) { return mix(texture2D(dry, uv).rgb, texture2D(wet, uv).rgb, wetK); }
void main() {
  // Cover the screen like object-fit: cover, with a slow push-in and a little pointer parallax.
  vec2 s = vec2(st.x, 1.0 - st.y), k = vec2(1.0);
  float ia = 16.0 / 9.0; if (aspect > ia) k.y = ia / aspect; else k.x = aspect / ia;
  vec2 uv = focus + (s - 0.5) * k / zoom;
  float depth = smoothstep(0.38, 1.0, uv.y);
  uv += pan * (0.002 + 0.006 * depth);
  vec4 m = texture2D(mask, uv); // r sky, g canopy, b ground
  // Sky: two half-offset flows that cross-fade, so the clouds keep drifting without ever running out.
  float ph = t / 26.0, p1 = fract(ph), p2 = fract(ph + 0.5), w = abs(p1 - 0.5) * 2.0;
  float lift = clamp(1.0 - uv.y / 0.38, 0.0, 1.0);
  vec2 flow = vec2(-0.016, 0.0015) * lift + 0.004 * (vec2(fbm(uv * 3.0 + t * 0.01), fbm(uv * 3.0 + 9.0)) - 0.5);
  vec3 sky = mix(paint(uv + flow * (p1 - 0.5)), paint(uv + flow * (p2 - 0.5)), w);
  vec2 q = uv;
  // Gum canopies: a slow sway with quicker flutter on top, stronger toward the crowns.
  float gust = fbm(vec2(uv.x * 2.2 - t * 0.09, t * 0.05));
  vec2 sway = vec2(sin(t * 0.9 + uv.x * 14.0) * 0.6 + sin(t * 2.3 + uv.y * 60.0 + uv.x * 30.0) * 0.25, sin(t * 1.7 + uv.x * 40.0) * 0.12) * (0.4 + gust) * 0.0011;
  q += sway * m.g;
  // Grass and saltbush: gusts that roll across the paddock from the west, with a shiver in each tussock.
  float g2 = fbm(vec2(uv.x * 4.0 + t * 0.22, uv.y * 7.0));
  float shiver = sin(t * 3.1 + uv.x * 120.0 + uv.y * 260.0) * 0.35;
  q += vec2((g2 - 0.45) * 0.9 + shiver * g2, 0.0) * 0.0016 * m.b * depth;
  // The dam: a fine ripple in the reflection.
  float water = mix(ell(uv, vec2(0.945, 0.63), vec2(0.05, 0.07), 0.6), ell(uv, vec2(0.935, 0.61), vec2(0.065, 0.09), 0.6), wetK);
  q += water * vec2(sin(uv.y * 700.0 - t * 1.4) * 0.0011 + sin(uv.y * 1300.0 + t * 0.7) * 0.0004, sin(uv.x * 260.0 + t * 0.9) * 0.0005);
  // The windmill turns (not the tail vane, and not the tower seen behind the lower blades).
  vec2 wc = vec2(0.4323, 0.3065), wp = (uv - wc) * vec2(16.0 / 9.0, 1.0);
  float wr = length(wp), wm = 1.0 - smoothstep(0.0268, 0.029, wr);
  wm *= 1.0 - (1.0 - smoothstep(0.0035, 0.005, abs(wp.x))) * smoothstep(0.004, 0.008, wp.y);
  if (wm > 0.0) { float a = t * 0.75 + 2.0 * fbm(vec2(t * 0.04, 1.0)), ca = cos(a), sa = sin(a);
    vec2 rp = vec2(ca * wp.x - sa * wp.y, sa * wp.x + ca * wp.y); q = mix(q, wc + rp / vec2(16.0 / 9.0, 1.0), wm); }
  vec3 c = mix(paint(q), sky, m.r);
  // Light: cloud shadows sliding over the ground, the low sun breathing as cloud crosses it.
  float ground = smoothstep(0.38, 0.43, uv.y);
  float shade = smoothstep(0.46, 0.78, fbm(vec2(uv.x * 2.4 + t * 0.011, uv.y * 5.0 - t * 0.002)));
  c *= 1.0 - 0.16 * shade * ground;
  float breathe = 0.6 + 0.4 * fbm(vec2(t * 0.05, 3.0));
  vec2 sun = vec2(0.07, 0.35);
  float glow = exp(-length((uv - sun) * vec2(1.0, 1.7)) * 4.5);
  c += vec3(1.0, 0.62, 0.3) * glow * 0.16 * breathe * (1.0 - 0.6 * wetK);
  c *= 0.97 + 0.05 * breathe;
  // Dust over the plain in dry country, drifting with the wind.
  float band = smoothstep(0.32, 0.38, uv.y) * (1.0 - smoothstep(0.43, 0.6, uv.y));
  float haze = fbm(vec2(uv.x * 3.0 + t * 0.03, uv.y * 9.0));
  c = mix(c, vec3(0.86, 0.6, 0.4), band * haze * 0.18 * dust);
  // Water sparkle where the sky's light lies on the dam.
  float lum = dot(c, vec3(0.3, 0.55, 0.15));
  c += water * smoothstep(0.55, 0.8, lum) * pow(n(vec2(uv.x * 900.0, uv.y * 300.0 + t * 2.0)), 12.0) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`;

// Region mask, drawn once in painting coordinates (0..1 across, 0..1 down). Soft edges keep the warps seamless.
export function buildMask() {
  const W = 512, H = 288, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const layer = (draw, blur) => { const l = document.createElement('canvas'); l.width = W; l.height = H; const g = l.getContext('2d'); g.filter = `blur(${blur}px)`; draw(g); return l; };
  const ell = (g, cx, cy, rx, ry) => { g.beginPath(); g.ellipse(cx * W, cy * H, rx * W, ry * H, 0, 0, Math.PI * 2); g.fill(); };
  const TREES = [[0.925, 0.2, 0.08, 0.15], [0.79, 0.28, 0.09, 0.1], [0.69, 0.31, 0.055, 0.045], [0.57, 0.36, 0.04, 0.045], [0.37, 0.415, 0.025, 0.025], [0.213, 0.44, 0.015, 0.015], [0.9, 0.39, 0.09, 0.09]];
  // Sky (red): everything above the horizon, less the gums and the windmill that stand up into it.
  const sky = layer(g => {
    g.fillStyle = '#fff'; g.fillRect(-20, -20, W + 40, 0.365 * H + 20);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const [cx, cy, rx, ry] of TREES) ell(g, cx, cy, rx * 1.25, ry * 1.35);
    g.fillRect(0.405 * W, 0.26 * H, 0.062 * W, 0.16 * H); g.fillRect(0.485 * W, 0.335 * H, 0.05 * W, 0.08 * H); g.fillRect(0.56 * W, 0.32 * H, 0.24 * W, 0.12 * H);
  }, 3);
  const canopy = layer(g => { g.fillStyle = '#fff'; for (const [cx, cy, rx, ry] of TREES) ell(g, cx, cy - ry * 0.15, rx, ry * 0.8); }, 4);
  // Ground (blue): the paddock in front, kept off the homestead, sheds, silos and the fence line behind them.
  const ground = layer(g => {
    const gr = g.createLinearGradient(0, 0.5 * H, 0, 0.66 * H); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, '#fff');
    g.fillStyle = gr; g.fillRect(0, 0.5 * H, W, H);
    // ...but not the rocks, the gate and the fence posts, which should stand still.
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const [cx, cy, rx, ry] of [[0.55, 0.68, 0.045, 0.03], [0.69, 0.82, 0.095, 0.075], [0.875, 0.93, 0.115, 0.075], [0.633, 0.75, 0.035, 0.022], [0.58, 0.89, 0.065, 0.045]]) ell(g, cx, cy, rx, ry);
    g.fillRect(0.69 * W, 0.51 * H, 0.1 * W, 0.15 * H);
  }, 2);
  const px = l => l.getContext('2d').getImageData(0, 0, W, H).data;
  const out = x.createImageData(W, H), o = out.data, s = px(sky), cn = px(canopy), gd = px(ground);
  for (let i = 0; i < o.length; i += 4) { o[i] = s[i + 3]; o[i + 1] = cn[i + 3]; o[i + 2] = gd[i + 3]; o[i + 3] = 255; }
  x.putImageData(out, 0, 0);
  return c;
}

function loadImage(url) { return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
// Scale a painting down once to about the size it is shown at, so the moving picture doesn't sparkle.
function fit(img, w) { if (img.naturalWidth <= w) return img; const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * img.naturalHeight / img.naturalWidth); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c; }

export class LivingTitle {
  constructor(host, { low = false } = {}) {
    this.host = host; this.low = low; this.wet = 0; this.dust = 0.5; this.on = false; this.ready = false;
    this.t0 = performance.now(); this.pan = [0, 0]; this.panT = [0, 0]; this.birds = []; this.motes = []; this.nextFlock = 4;
  }
  // Returns false if the living painting can't run here (no WebGL, or no painting); the plain picture stays.
  async init() {
    const c = this.canvas = document.createElement('canvas'); c.className = 't-live'; c.setAttribute('aria-hidden', 'true');
    const gl = this.gl = c.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const [d, w] = await Promise.all([Art.resolve('branding:title'), Art.resolve('branding:title:wet')]);
    if (!d || d.key !== 'branding:title') return false;
    let dry, wet; try { [dry, wet] = await Promise.all([loadImage(d.url), w ? loadImage(w.url) : null]); } catch { return false; }
    const tw = Math.min(this.low ? 1920 : 2880, Math.max(1280, Math.ceil(Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(devicePixelRatio || 1, 1.5) * 1.12)));
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      const p = this.prog = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    } catch (e) { console.warn('Living title could not start:', e); return false; }
    const gp = this.prog; gl.useProgram(gp);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(gp, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, src, name) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); gl.uniform1i(gl.getUniformLocation(gp, name), unit); };
    const dryS = fit(dry, tw);
    tex(0, dryS, 'dry'); tex(1, wet ? fit(wet, tw) : dryS, 'wet'); tex(2, buildMask(), 'mask');
    this.hasWet = !!wet;
    this.u = Object.fromEntries(['t', 'wetK', 'dust', 'aspect', 'zoom', 'pan', 'focus'].map(k => [k, gl.getUniformLocation(gp, k)]));
    this.fx = document.createElement('canvas'); this.fx.className = 't-live t-fx'; this.fx.setAttribute('aria-hidden', 'true'); this.g2 = this.fx.getContext('2d');
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.fail(); });
    this.onMove = e => { this.panT = [(e.clientX / innerWidth - 0.5) * -1, (e.clientY / innerHeight - 0.5) * -1]; };
    this.onResize = () => this.resize();
    this.ready = true;
    return true;
  }
  fail() { this.stop(); this.canvas?.remove(); this.fx?.remove(); this.host.classList.remove('live'); this.ready = false; }
  // mood: { wet: 0..1 share of the after-rain painting, dust: 0..1 }
  setMood({ wet = 0, dust = 0.5 } = {}) { this.wet = this.hasWet ? wet : 0; this.dust = dust; }
  start() {
    if (!this.ready || this.on) return;
    this.on = true; this.host.append(this.canvas, this.fx); this.host.classList.add('live');
    this.t0 = performance.now(); this.last = this.t0; this.resize();
    addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('resize', this.onResize);
    const loop = now => { if (!this.on) return; this.raf = requestAnimationFrame(loop); if (document.hidden) return; this.frame(now); };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.on = false; cancelAnimationFrame(this.raf);
    removeEventListener('pointermove', this.onMove); removeEventListener('resize', this.onResize);
  }
  resize() {
    const r = Math.min(devicePixelRatio || 1, this.low ? 1 : 1.5) * (this.low ? 0.75 : 1);
    const w = Math.max(1, Math.round(innerWidth * r)), h = Math.max(1, Math.round(innerHeight * r));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.gl.viewport(0, 0, w, h); }
    const d = Math.min(devicePixelRatio || 1, 2); this.fx.width = Math.round(innerWidth * d); this.fx.height = Math.round(innerHeight * d); this.fxScale = d;
  }
  frame(now) {
    const gl = this.gl, u = this.u, t = (now - this.t0) / 1000, dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    // Ease the parallax toward the pointer, and the slow push-in the plain painting also had (60 s, easing out).
    for (const i of [0, 1]) this.pan[i] += (this.panT[i] - this.pan[i]) * Math.min(1, dt * 1.5);
    const e = Math.min(1, t / 60), zoom = 1.06 - 0.06 * (1 - Math.pow(1 - e, 3));
    gl.uniform1f(u.t, t + 40); gl.uniform1f(u.wetK, this.wet); gl.uniform1f(u.dust, this.dust);
    gl.uniform1f(u.aspect, innerWidth / innerHeight); gl.uniform1f(u.zoom, zoom * 1.012);
    gl.uniform2f(u.pan, this.pan[0], this.pan[1]); gl.uniform2f(u.focus, this.focusX(zoom * 1.012), 0.5);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.draw2d(t, dt, zoom);
  }
  // On tall screens, frame the homestead, windmill and silos rather than the empty middle of the paddock.
  focusX(zoom) { const a = innerWidth / innerHeight, ia = 16 / 9; if (a >= 1) return 0.5; const half = (a / ia) / zoom / 2; return Math.max(half, Math.min(1 - half, 0.58)); }
  // Painting coordinates to screen pixels on the effects canvas (matches the shader's cover mapping).
  toScreen(x, y, zoom) {
    const W = this.fx.width, H = this.fx.height, a = W / H, ia = 16 / 9; let kx = 1, ky = 1;
    if (a > ia) ky = ia / a; else kx = a / ia;
    const z = zoom * 1.012, fx = this.focusX(z);
    return [((x - fx) * z / kx + 0.5) * W, ((y - 0.5) * z / ky + 0.5) * H, W / kx * z];
  }
  draw2d(t, dt, zoom) {
    const g = this.g2, W = this.fx.width, H = this.fx.height; g.clearRect(0, 0, W, H);
    // Birds: now and then a loose flock crosses the sky toward the dam; a hawk circles high over the gums.
    if (t > this.nextFlock) {
      this.nextFlock = t + 22 + Math.random() * 30;
      const n = 4 + Math.floor(Math.random() * 9), y0 = 0.12 + Math.random() * 0.14, dir = Math.random() < 0.75 ? -1 : 1;
      for (let i = 0; i < n; i++) this.birds.push({ x: dir < 0 ? 1.06 + Math.random() * 0.08 : -0.06 - Math.random() * 0.08, y: y0 + (Math.random() - 0.5) * 0.05, vx: dir * (0.018 + Math.random() * 0.004), vy: (Math.random() - 0.5) * 0.002, ph: Math.random() * 6, f: 7 + Math.random() * 3, s: 0.0032 + Math.random() * 0.0012 });
    }
    g.strokeStyle = 'rgba(28, 24, 22, 0.78)'; g.lineCap = 'round'; g.lineJoin = 'round';
    const wing = (x, y, s, flap) => { g.lineWidth = Math.max(1, s * 0.28); g.beginPath(); g.moveTo(x - s, y - flap * s * 0.55); g.quadraticCurveTo(x - s * 0.45, y - s * 0.2 - flap * s * 0.2, x, y); g.quadraticCurveTo(x + s * 0.45, y - s * 0.2 - flap * s * 0.2, x + s, y - flap * s * 0.55); g.stroke(); };
    this.birds = this.birds.filter(b => {
      b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(t * 0.7 + b.ph) * 0.0006 * dt;
      const [sx, sy, sc] = this.toScreen(b.x, b.y, zoom); wing(sx, sy, b.s * sc, Math.sin(t * b.f + b.ph));
      return b.x > -0.2 && b.x < 1.2;
    });
    const a = t * 0.11, [hx, hy, hs] = this.toScreen(0.17 + Math.cos(a) * 0.05, 0.1 + Math.sin(a) * 0.018, zoom);
    wing(hx, hy, 0.0055 * hs, 0.15 + Math.sin(t * 0.5) * 0.12);
    // Dust motes and seed fluff drifting through the low light, more of them in dry country.
    const want = Math.round((this.low ? 18 : 42) * (0.35 + 0.65 * this.dust));
    while (this.motes.length < want) this.motes.push({ x: 0.35 + Math.random() * 0.65, y: 0.45 + Math.random() * 0.5, r: 0.5 + Math.random() * 1.6, v: 0.004 + Math.random() * 0.01, ph: Math.random() * 6, life: 0, max: 6 + Math.random() * 10 });
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) {
      m.life += dt; m.x -= m.v * dt; m.y += Math.sin(t * 0.6 + m.ph) * 0.0015 * dt - 0.0012 * dt;
      if (m.life > m.max || m.x < 0.3) Object.assign(m, { x: 0.4 + Math.random() * 0.6, y: 0.45 + Math.random() * 0.5, life: 0 });
      const k = Math.sin(Math.PI * m.life / m.max), [sx, sy] = this.toScreen(m.x, m.y, zoom), warm = 0.25 + 0.75 * Math.max(0, (m.x - 0.4) / 0.6);
      g.fillStyle = `rgba(255, ${200 + 30 * (1 - warm) | 0}, ${150 + 40 * (1 - warm) | 0}, ${(0.5 * k * warm).toFixed(3)})`;
      g.beginPath(); g.arc(sx, sy, m.r * this.fxScale, 0, Math.PI * 2); g.fill();
    }
  }
}
