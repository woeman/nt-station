// Living portraits: the people in conversations blink, breathe and talk.
// Each painted portrait is one still image, so the life is faked on a canvas laid over it:
//   blink    the skin just above each upper lid is stretched down over the eye for a moment, with a lash line
//   talk     the jaw drops a touch, in a syllable rhythm, while that person's lines are on the page
//   breathe  the portrait rises and settles very slightly, with the faintest sway
// The eye and mouth positions come from js/faces.js (written by tools/face-landmarks.py). When real layer
// files exist (assets/characters/layers/<id>-blink, -mouth-half, -mouth-open, see docs/PORTRAIT_PROMPT.md)
// they are used instead of the faked blink and jaw. Reduced motion turns all of it off. Presentation only.
import { FACES } from './faces.js';
import * as Art from './assets.js';
import { settings } from './settings.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const LAYERS = ['blink', 'mouth-half', 'mouth-open'];

// The portrait element's image key ("character:marg" or "character:marg:smiling") to its face record.
function faceFor(key) {
  const e = Art.MANIFEST[key]; return e ? FACES[e.file] || null : null;
}

class Life {
  constructor(el, img) {
    this.el = el; this.img = img; this.key = el.dataset.art; this.face = faceFor(this.key);
    this.id = this.key.split(':')[1]; this.neutral = this.key.split(':').length === 2;
    this.name = (el.dataset.alt || '').split(',')[0].split(' ')[0].toLowerCase();
    this.cv = document.createElement('canvas'); this.cv.className = 'p-life'; this.cv.setAttribute('aria-hidden', 'true');
    this.g = this.cv.getContext('2d'); img.after(this.cv);
    this.nextBlink = performance.now() + 800 + R() * 2500; this.blinkT = -1; this.double = false;
    this.talkUntil = 0; this.jaw = 0; this.jawT = 0; this.jawGoal = 0; this.layers = {};
    // Real layers, when installed, for the neutral portrait.
    if (this.neutral) for (const l of LAYERS) Art.resolve(`layer:${this.id}:${l}`).then(r => { if (!r) return; const i = new Image(); i.decoding = 'async'; i.onload = () => { this.layers[l] = i; }; i.src = r.url; });
    this.breathe();
    const loop = now => { if (!this.el.isConnected || !this.img.isConnected) return this.destroy(); this.raf = requestAnimationFrame(loop); this.frame(now); };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() { cancelAnimationFrame(this.raf); this.anims?.forEach(a => a.cancel()); this.cv.remove(); lives.delete(this); }
  breathe() {
    const kf = [{ transform: 'translateY(0) scale(1) rotate(0deg)' }, { transform: 'translateY(-0.35%) scale(1.006) rotate(0.12deg)' }];
    const o = { duration: 4200 + R() * 1400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' };
    try {
      this.anims = [this.img.animate(kf, o), this.cv.animate(kf, o)];
      const t = document.timeline.currentTime; this.anims.forEach(a => { a.startTime = t; });
    } catch { this.anims = []; }
  }
  say(chars) { const ms = clamp(chars / 15, 0.8, 9) * 1000; this.talkUntil = performance.now() + 350 + ms; this.talkFrom = performance.now() + 350; }
  // Fit: the image covers the box with object-position 50% 22% (see .portrait img in the CSS).
  fit() {
    const W = this.el.clientWidth, H = this.el.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (this.cv.width !== Math.round(W * d) || this.cv.height !== Math.round(H * d)) { this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); }
    const iw = this.img.naturalWidth, ih = this.img.naturalHeight, s = Math.max(W / iw, H / ih) * d;
    return { s, ox: (W * d - iw * s) * 0.5, oy: (H * d - ih * s) * 0.22, iw, ih };
  }
  frame(now) {
    const g = this.g; if (!this.img.naturalWidth) return;
    // Blink timing: every 2 to 6 seconds, sometimes twice.
    let k = 0;
    if (this.blinkT < 0 && now > this.nextBlink) this.blinkT = now;
    if (this.blinkT >= 0) {
      const e = (now - this.blinkT) / 150; k = e < 0.45 ? e / 0.45 : 1 - (e - 0.45) / 0.55;
      if (e >= 1) { this.blinkT = -1; k = 0; const again = !this.double && R() < 0.18; this.double = again; this.nextBlink = now + (again ? 140 : 2000 + R() * 4200); }
    }
    // Talking: a new syllable target every 80 to 170 ms, eased; closes between phrases.
    const talking = now < this.talkUntil && now > (this.talkFrom || 0);
    if (now > this.jawT) { this.jawT = now + 80 + R() * 90; this.jawGoal = talking ? (R() < 0.15 ? 0.05 : 0.35 + R() * 0.65) : 0; }
    this.jaw += (this.jawGoal - this.jaw) * 0.35;
    if (k <= 0.001 && this.jaw < 0.02) { if (this.drawn) { g.clearRect(0, 0, this.cv.width, this.cv.height); this.drawn = false; } return; }
    const f = this.fit(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height); this.drawn = true;
    g.setTransform(f.s, 0, 0, f.s, f.ox, f.oy);
    const L = this.layers;
    if (this.jaw >= 0.02) {
      if (L['mouth-open'] && L['mouth-half']) g.drawImage(this.jaw > 0.6 ? L['mouth-open'] : L['mouth-half'], 0, 0, f.iw, f.ih);
      else if (this.face) this.drawJaw(g, f, this.jaw);
    }
    if (k > 0.001) {
      if (L.blink) { if (k > 0.5) g.drawImage(L.blink, 0, 0, f.iw, f.ih); }
      else if (this.face) for (const eye of this.face.eyes) this.drawLid(g, f, eye, k);
    }
  }
  // One eyelid, closing by k (0 open, 1 shut), in image pixels.
  drawLid(g, f, [a, b, u, d], k) {
    const X = p => p[0] * f.iw, Y = p => p[1] * f.ih;
    const x0 = Math.min(X(a), X(b)), x1 = Math.max(X(a), X(b)), ew = x1 - x0;
    const top = Y(u), bot = Math.max(Y(d), top + ew * 0.2), eh = bot - top;
    const sx = x0 - ew * 0.12, sw = ew * 1.24, sy = top - eh * 1.7, sh = eh * 1.25;
    const dy = top - eh * 0.55, full = bot + eh * 0.25 - dy, dh = full * k;
    const o = this.off || (this.off = document.createElement('canvas')), q = o.getContext('2d');
    const ow = Math.ceil(sw), oh = Math.ceil(full); if (o.width < ow || o.height < oh) { o.width = Math.max(o.width, ow); o.height = Math.max(o.height, oh); }
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, o.width, o.height);
    q.drawImage(this.img, sx, sy, sw, sh, 0, 0, sw, dh);
    // The lash line along the closing edge, darker as the lid comes down.
    q.strokeStyle = `rgba(38, 24, 20, ${(0.55 * clamp((k - 0.35) / 0.65)).toFixed(3)})`; q.lineWidth = Math.max(1, eh * 0.16); q.lineCap = 'round';
    q.beginPath(); q.moveTo(ew * 0.12, dh - eh * 0.25); q.quadraticCurveTo(sw / 2, dh + eh * 0.05, sw - ew * 0.12, dh - eh * 0.25); q.stroke();
    // Soft oval edge, so the lid melts into the face.
    ovalMask(q, sw / 2, full * 0.5, sw * 0.5, full * 0.72, 0.72);
    g.drawImage(o, 0, 0, ow, oh, sx, dy, ow, oh);
  }
  // The jaw dropping by amt (0 to 1): the lower lip and chin slide down, with a dark gap between the lips.
  drawJaw(g, f, amt) {
    const X = p => p[0] * f.iw, Y = p => p[1] * f.ih, [m0, m1, ui, li] = this.face.mouth, ch = this.face.chin;
    const mx = (X(m0) + X(m1)) / 2, mw = Math.abs(X(m1) - X(m0)), seam = (Y(ui) + Y(li)) / 2;
    const chin = Y(ch), drop = (chin - seam) * 0.075 * amt;
    // The open mouth behind the lips: a soft, dark lens between the corners.
    const l0 = X(m0) + mw * 0.14 * Math.sign(X(m1) - X(m0)), l1 = X(m1) - mw * 0.14 * Math.sign(X(m1) - X(m0));
    g.save(); g.fillStyle = 'rgba(52, 26, 22, 0.62)'; g.shadowColor = 'rgba(52, 26, 22, 0.62)'; g.shadowBlur = Math.max(1, drop * f.s * 0.9);
    g.beginPath(); g.moveTo(l0, seam); g.quadraticCurveTo(mx, seam - drop * 0.25, l1, seam); g.quadraticCurveTo(mx, seam + drop * 1.9, l0, seam); g.fill(); g.restore();
    const sx = mx - mw * 0.95, sw = mw * 1.9, sy = seam, sh = chin + (chin - seam) * 0.25 - seam;
    const o = this.offJ || (this.offJ = document.createElement('canvas')), q = o.getContext('2d');
    const ow = Math.ceil(sw), oh = Math.ceil(sh); if (o.width < ow || o.height < oh) { o.width = Math.max(o.width, ow); o.height = Math.max(o.height, oh); }
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, o.width, o.height);
    q.drawImage(this.img, sx, sy, sw, sh, 0, 0, sw, sh);
    ovalMask(q, sw / 2, 0, sw * 0.5, sh, 0.55);
    g.drawImage(o, 0, 0, ow, oh, sx, sy + drop, ow, oh);
  }
}

// Keep only an oval of what is drawn on q, opaque to `inner` of the way out, fading to nothing at the edge.
function ovalMask(q, cx, cy, rx, ry, inner) {
  q.globalCompositeOperation = 'destination-in';
  q.save(); q.translate(cx, cy); q.scale(1, ry / rx);
  const r = q.createRadialGradient(0, 0, 0, 0, 0, rx);
  r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(inner, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  q.fillStyle = r; q.fillRect(-rx, -rx, rx * 2, rx * 2); q.restore();
  q.globalCompositeOperation = 'source-over';
}

const lives = new Set();
function scan() {
  if (settings.reduced()) { lives.forEach(l => l.destroy()); return; }
  document.querySelectorAll('#encounter .portrait.big-portrait.has-art, #coach .c-face .portrait.has-art').forEach(el => {
    const img = el.querySelector(':scope > img:not(.kd-twin)'); if (!img) return;
    const cur = [...lives].find(l => l.el === el);
    if (cur && cur.img === img) return; if (cur) cur.destroy();
    const life = new Life(el, img); lives.add(life);
    if (el.closest('#encounter')) speakEncounter(true);
  });
}

// Who is talking. In a conversation, lines are marked with the speaker's first name; the portrait
// talks for as long as its own new lines would take to say. Gran's coach card talks whenever its text changes.
let lastTalk = '';
function speakEncounter(force) {
  const enc = document.getElementById('encounter'); if (!enc) return;
  const body = enc.querySelector('.dossier .talk'); if (!body) return;
  const sig = body.textContent; if (sig === lastTalk && !force) return; lastTalk = sig;
  for (const l of lives) {
    if (!l.el.closest('#encounter')) continue;
    const mine = [...body.querySelectorAll('p.line')].filter(p => (p.querySelector('b')?.textContent || '').trim().toLowerCase() === l.name);
    const n = mine.reduce((s, p) => s + p.textContent.length, 0); if (n) l.say(n);
  }
}
let lastCoach = '';
function speakCoach() {
  const t = document.querySelector('#coach:not(.hidden) .c-text'); if (!t) return;
  const s = t.textContent; if (!s || s === lastCoach) return; lastCoach = s;
  for (const l of lives) if (l.el.closest('#coach')) l.say(s.length);
}

export function install() {
  if (typeof MutationObserver === 'undefined') return;
  let q = 0;
  const run = () => { q = 0; scan(); speakEncounter(); speakCoach(); };
  const mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); });
  for (const id of ['encounter', 'coach']) { const el = document.getElementById(id); if (el) mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], characterData: true }); }
  settings.on(k => { if (k === 'motion') scan(); });
}
if (typeof window !== 'undefined') window.__kdLife = { lives, scan };
