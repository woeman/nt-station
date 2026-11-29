// Music: scored cues used sparingly, in two families that follow the land.
//   wet: green, settled seasons (title theme, Paddock Seasons)
//   dry: outback and drought (Long Paddock, Empty Country)
//   sting: First Rain, once, when a drought breaks
// The family follows the season's dryness. A cue plays through, then the land has the floor again for a
// while (longer silences in dry country). Cues stream through a media element, so nothing large is decoded
// into memory. Missing files are fine: with no music installed this stays silent.
//
// Transitions: cues never stop dead. Each one runs on its own voice with its own fade, so two can overlap.
//   - The end of every cue is faded over its last few seconds, so a track that stops abruptly still breathes out.
//   - When the land swings the other way mid-cue (a green season drying off, or the rain coming back), the old
//     cue crossfades into one from the other family over about ten seconds, rather than cutting to silence.
//   - When a drought breaks, whatever is playing gives way to First Rain over a few seconds.
//   - The title theme gives way slowly when a farm begins, and the land has a minute before the first cue.
// Big sounds out on the land (the brigade siren, a close clap of thunder) duck the score for a moment.
// The title screen has its own mode: the title theme plays (after the browser allows sound, which needs a
// click or key press), rests a little and comes round again, until a farm begins.
import * as Art from './assets.js';

const FAMILY = { wet: ['seasons', 'title'], dry: ['long-paddock', 'empty-country'] };
const TAIL = 6; // seconds of fade at the natural end of a cue
let volOK = null;
const volumeWorks = () => { if (volOK === null) { try { const a = new Audio(); a.volume = 0.5; volOK = Math.abs(a.volume - 0.5) < 0.01; } catch { volOK = true; } } return volOK; };
const R = Math.random, between = (a, b) => a + R() * (b - a);

export class Music {
  constructor() {
    this.vol = 0.5; this.master = 0.8; this.duck = 1; this.dip = 1; this.on = false;
    this.cur = null; this.gone = [];
    this.family = 'wet'; this.dry = 0; this.drought = false;
    this.next = 0; this.last = {}; this.first = true; this.titleMode = false; this.blocked = false; this.paused = false;
  }
  // The cue playing now (older code and the console read these).
  get el() { return this.cur?.el || null; }
  get id() { return this.cur?.id || null; }
  setVolumes(master, music) { this.master = master; this.vol = music; if (music <= 0.001) this.fadeOut(1.5); else if (this.titleMode && !this.cur) this.play('title'); this.apply(); }
  setFocus(f) { this.duck = f ? 0.55 : 1; this.apply(); }
  start() {
    if (this.on) return; this.on = true;
    // A short breath before the first cue, so the farm is heard before the score.
    this.next = Date.now() + (this.first ? 12000 : 25000);
    clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 1000);
  }
  stop() { this.on = false; this.titleMode = false; clearTimeout(this.tt); clearInterval(this.timer); this.fadeOut(0.8); }
  // Title screen: bring in the title theme (crossfading out whatever in-game cue was playing).
  startTitle() {
    if (this.titleMode) return; this.titleMode = true; this.first = false; clearTimeout(this.tt);
    if (this.cur && this.cur.id === 'title') return;
    this.play('title', 4, 3);
  }
  // A farm begins: the title theme gives way, and the land has a minute before any in-game cue.
  stopTitle(sec = 3) { if (!this.titleMode) return; this.titleMode = false; clearTimeout(this.tt); if (this.id === 'title') this.fadeOut(Math.max(sec, 5), 45000); }
  // Browsers hold back sound until the player clicks or presses a key; call this from that first gesture.
  unlock() { if (!this.blocked || !this.cur) return; const v = this.cur; this.blocked = false; v.level = 0; this.apply(); v.el.play().then(() => this.fade(v, 1, 4)).catch(() => { this.blocked = true; }); }
  // Away from the tab on a phone: rest every voice, then pick up where they were.
  pause() { for (const v of this.voices()) if (!v.el.paused) { v.el.pause(); v.held = true; } this.paused = true; }
  resume() { this.paused = false; for (const v of this.voices()) if (v.held) { v.held = false; v.el.play().catch(() => { this.blocked = true; }); } }
  // `arid` (0 wet farmland, 1 dry outback, from js/country.js) is used when present; otherwise the
  // older `dry` value (0 to 0.8) from applySeason.
  setScene({ dry = 0, drought = false, arid } = {}) {
    this.dry = dry; this.drought = drought;
    // A little hysteresis so a borderline month does not flip the score back and forth.
    const k = typeof arid === 'number' ? arid : dry / 0.8, d = this.family === 'dry';
    const want = drought || k > (d ? 0.4 : 0.55) ? 'dry' : 'wet';
    if (want === this.family) return;
    this.family = want;
    // The land has turned: crossfade into the other family rather than stopping.
    if (this.cur && !this.titleMode && this.cur.id !== 'first-rain' && !FAMILY[want].includes(this.cur.id)) this.play(this.pick(), 9, 10);
  }
  // The drought breaks: whatever was playing gives way to the release cue.
  rainBreak() {
    if (!this.on || this.vol <= 0.001) return;
    this.next = Date.now() + 60000; this.play('first-rain', 1.5, 3);
  }
  // A big sound on the land: dip the score under it for a few seconds, then bring it back.
  duckFor(sec = 6, k = 0.45) {
    clearTimeout(this.dipT); this.dipTo(k, 0.8);
    this.dipT = setTimeout(() => this.dipTo(1, 3), sec * 1000);
  }
  dipTo(k, sec) {
    clearInterval(this.dipF); const from = this.dip, t0 = Date.now(), ms = sec * 1000;
    this.dipF = setInterval(() => { const e = Math.min(1, (Date.now() - t0) / ms); this.dip = from + (k - from) * e; this.apply(); if (e >= 1) clearInterval(this.dipF); }, 80);
  }
  pick() { const pool = FAMILY[this.family]; return pool.filter(k => k !== this.last[this.family])[Math.floor(R() * (pool.length - 1 || 1))] || pool[0]; }
  tick() {
    if (!this.on || this.titleMode || this.vol <= 0.001 || this.cur || Date.now() < this.next) return;
    const id = this.first && this.family === 'wet' ? 'title' : this.pick();
    this.first = false; this.play(id);
  }
  // Start a cue on a fresh voice. Whatever was playing fades out over `cross` seconds as it comes in.
  async play(id, fadeIn = id === 'first-rain' ? 1.5 : 6, cross = 2) {
    const urls = await Art.streamUrls(`music:${id}`);
    if (!urls.length || !(this.on || this.titleMode) || this.vol <= 0.001) { if (!this.cur) this.rest(); return; }
    if (this.cur?.id === id && !this.cur.tailing) return;
    if (this.cur) this.retire(this.cur, cross);
    if (FAMILY.wet.includes(id)) this.last.wet = id; else if (FAMILY.dry.includes(id)) this.last.dry = id;
    const el = new Audio(); el.preload = 'metadata'; el.volume = 0; // streams as it plays; nothing downloads ahead while the browser holds back autoplay
    const v = { id, el, level: 0, gain: null, src: null, fader: null, tailing: false };
    let i = 0; const tryNext = () => { if (i >= urls.length) { if (this.cur === v) { this.cur = null; this.kill(v); this.rest(); } return; } el.src = urls[i++]; el.play().then(() => { if (this.cur === v) this.blocked = false; }).catch(e => { if (e && e.name === 'NotAllowedError' && this.cur === v) this.blocked = true; }); };
    el.onerror = tryNext;
    // Breathe out over the last few seconds, so no cue stops dead.
    el.ontimeupdate = () => { const left = el.duration - el.currentTime; if (this.cur === v && !v.tailing && isFinite(left) && el.duration > TAIL * 3 && left < TAIL) { v.tailing = true; this.fade(v, 0, Math.max(0.5, left - 0.2)); } };
    el.onended = () => { if (this.cur === v) { this.cur = null; this.rest(); } this.kill(v); };
    this.cur = v; this.route(v); tryNext(); this.fade(v, 1, fadeIn);
  }
  // A voice on its way out: fade it, then let it go.
  retire(v, sec) { if (!v) return; if (this.cur === v) this.cur = null; v.tailing = true; this.gone.push(v); this.fade(v, 0, sec, () => this.kill(v)); }
  voices() { return [this.cur, ...this.gone].filter(Boolean); }
  // Silence between cues: the land is most of the score. Dry country gets longer silences.
  rest() { if (this.titleMode) { clearTimeout(this.tt); this.tt = setTimeout(() => { if (this.titleMode && !this.cur) this.play('title'); }, 20000); return; } const [a, b] = this.family === 'dry' ? [120, 300] : [70, 200]; this.next = Date.now() + between(a, b) * 1000; }
  apply() { for (const v of this.voices()) this.level(v); }
  level(v) {
    const g = Math.max(0, Math.min(1, v.level * this.vol * this.master * this.duck * this.dip));
    if (v.gain) { v.el.volume = 1; v.gain.gain.value = g; } else v.el.volume = g;
  }
  // Phones and tablets on iOS ignore a media element's volume, so fades and the music slider would do nothing
  // there. When that's the case, the music is played through the sound's own audio graph and faded there.
  attach(ctx, out) { this.ctx = ctx; this.out = out; }
  route(v) {
    if (!this.ctx || volumeWorks()) return;
    try { const src = this.ctx.createMediaElementSource(v.el), g = this.ctx.createGain(); g.gain.value = 0; src.connect(g).connect(this.out || this.ctx.destination); v.gain = g; v.src = src; }
    catch { v.gain = null; }
  }
  // Equal-power curves, so a crossfade doesn't sag in the middle.
  fade(v, target, sec, done) {
    clearInterval(v.fader); const from = v.level, t0 = Date.now(), ms = Math.max(50, sec * 1000), up = target > from;
    v.fader = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms), e = up ? Math.sin(k * Math.PI / 2) : 1 - Math.cos(k * Math.PI / 2); v.level = from + (target - from) * e; this.level(v); if (k >= 1) { clearInterval(v.fader); v.fader = null; done && done(); } }, 60);
  }
  fadeOut(sec, gap) { const v = this.cur; if (!v) return; this.cur = null; this.retire(v, sec); if (gap) this.next = Date.now() + gap; else this.rest(); }
  kill(v) {
    if (!v) return; clearInterval(v.fader); this.gone = this.gone.filter(x => x !== v); if (this.cur === v) this.cur = null;
    const el = v.el; el.onended = el.onerror = el.ontimeupdate = null;
    try { el.pause(); el.removeAttribute('src'); el.load(); } catch { /* already gone */ }
    try { v.src?.disconnect(); v.gain?.disconnect(); } catch { /* already gone */ }
    if (!this.cur && !this.gone.length) this.paused = false;
  }
}
