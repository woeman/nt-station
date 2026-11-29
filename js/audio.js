// The soundscape: layered, quiet and mostly outdoors. Three buses (ambience, effects, interface) under
// a master, each with its own volume. Every layer is synthesised, so the game has sound out of the box;
// a recording in assets/audio (see ART_ASSET_SPEC.md) replaces the matching layer when it is installed.
// Music is sparse and lives in music.js: scored cues that follow the land, with long silences between.
//
// Distance: every call from the land (birds, sheep, the windmill, frogs, thunder) is placed at a distance. Far
// sounds are quieter, duller and wetter (an open-air reverb), and a strong wind masks them. Zooming the camera
// out moves the listener up and away; a walk brings everything close. The weather mood (dust, storm, heat, from
// js/country.js) adds its own layers: a dust storm's roar and sand hiss, wind singing in the fence wire, cicadas
// in the heat, crows in dry country, frogs after rain, and thunder that arrives after the lightning by distance.
// The farm's own sounds (windmill, gates, mobs, the ute, crickets, the iron roof, the brigade siren) and the
// time-of-day and seasonal mix live in js/audio-land.js.
import * as Art from './assets.js';
import { Music } from './music.js';
import { LandMethods } from './audio-land.js';

const R = Math.random;
export class Sound {
  constructor() { this.on = false; this.ctx = null; this.vol = { master: 0.8, ambience: 0.8, effects: 0.8, ui: 0.6, music: 0.5 }; this.music = new Music(); this.scene = { month: 2, dry: 0, drought: false, wind: 0.4, arid: 0.5, dust: 0, storm: 0, heat: 0 }; this.tod = 16; this.focus = false; this.loops = {}; this.far = 0.2; this.walking = false; }
  start() {
    this.music.start();
    if (this.ctx) { this.ctx.resume(); this.on = true; this.master.gain.setTargetAtTime(this.vol.master * 0.7, this.ctx.currentTime, 0.4); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(); this.on = true;
    this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
    this.master.gain.setTargetAtTime(this.vol.master * 0.7, c.currentTime, 1.2);
    this.music.attach?.(c, c.destination);
    this.amb = c.createGain(); this.fx = c.createGain(); this.uiBus = c.createGain();
    for (const b of [this.amb, this.fx, this.uiBus]) b.connect(this.master);
    this.applyVol();
    this.brown = this.makeNoise(4, true); this.white = this.makeNoise(2, false);
    // Wind in the gums: a low body of moving air plus a leafy hiss that rises with each gust.
    const wn = this.src(this.brown), wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = 0.55;
    this.windGain = c.createGain(); this.windGain.gain.value = 0.16; this.windPan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
    wn.connect(wf).connect(this.windGain).connect(this.windPan).connect(this.amb); wn.start();
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.06; lg.gain.value = 160; lfo.connect(lg).connect(wf.frequency); lfo.start();
    const ln = this.src(this.white), lf = c.createBiquadFilter(); lf.type = 'bandpass'; lf.frequency.value = 5200; lf.Q.value = 0.4;
    this.leafGain = c.createGain(); this.leafGain.gain.value = 0.0; ln.connect(lf).connect(this.leafGain).connect(this.amb); ln.start();
    // Rain on iron: a bright hiss and a patter of tiny metallic ticks.
    const rn = this.src(this.white), rf = c.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1500;
    this.rainGain = c.createGain(); this.rainGain.gain.value = 0; rn.connect(rf).connect(this.rainGain).connect(this.amb); rn.start();
    const rr = this.src(this.brown), rrf = c.createBiquadFilter(); rrf.type = 'lowpass'; rrf.frequency.value = 500;
    this.rumbleGain = c.createGain(); this.rumbleGain.gain.value = 0; rr.connect(rrf).connect(this.rumbleGain).connect(this.amb); rr.start();
    // Night insects: a pulsing high tone, only after dark in the warm months.
    const cr = c.createOscillator(), crg = c.createGain(), am = c.createOscillator(), amg = c.createGain();
    cr.type = 'sine'; cr.frequency.value = 4400; am.type = 'square'; am.frequency.value = 26; amg.gain.value = 0.5; crg.gain.value = 0;
    am.connect(amg).connect(crg.gain); cr.connect(crg); this.cricketGain = c.createGain(); this.cricketGain.gain.value = 0; crg.connect(this.cricketGain).connect(this.amb); cr.start(); am.start();
    this.crg = crg;
    // Distant machinery: a low diesel note, faded in while a job is under way.
    const d1 = c.createOscillator(), d2 = c.createOscillator(), df = c.createBiquadFilter(); d1.type = 'sawtooth'; d2.type = 'sawtooth'; d1.frequency.value = 46; d2.frequency.value = 46.7; df.type = 'lowpass'; df.frequency.value = 180;
    this.dieselGain = c.createGain(); this.dieselGain.gain.value = 0; d1.connect(df); d2.connect(df); df.connect(this.dieselGain).connect(this.fx); d1.start(); d2.start();
    // Open air: a long, soft reverb that distant sounds are sent into.
    const ir = c.createBuffer(2, Math.floor(c.sampleRate * 2.6), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let l = 0; for (let i = 0; i < d.length; i++) { const e = i / d.length; l = l * 0.6 + (R() * 2 - 1) * 0.4; d[i] = l * Math.pow(1 - e, 2.4) * (i < c.sampleRate * 0.03 ? i / (c.sampleRate * 0.03) : 1); } }
    this.air = c.createConvolver(); this.air.buffer = ir; this.airOut = c.createGain(); this.airOut.gain.value = 0.55; this.air.connect(this.airOut).connect(this.amb);
    // Wind singing in the fence wire and the windmill stays: only in a real blow.
    const wh = this.src(this.white), whf = c.createBiquadFilter(); whf.type = 'bandpass'; whf.frequency.value = 1150; whf.Q.value = 22;
    const whl = c.createOscillator(), whlg = c.createGain(); whl.frequency.value = 0.09; whlg.gain.value = 240; whl.connect(whlg).connect(whf.frequency); whl.start();
    this.whistleGain = c.createGain(); this.whistleGain.gain.value = 0; wh.connect(whf).connect(this.whistleGain).connect(this.amb); wh.start();
    // A dust storm: a low roar of moving air and fine sand hissing on the iron.
    const dr = this.src(this.brown), drf = c.createBiquadFilter(); drf.type = 'lowpass'; drf.frequency.value = 320;
    this.roarGain = c.createGain(); this.roarGain.gain.value = 0; dr.connect(drf).connect(this.roarGain).connect(this.amb); dr.start();
    const sh = this.src(this.white), shf = c.createBiquadFilter(); shf.type = 'bandpass'; shf.frequency.value = 2900; shf.Q.value = 0.7;
    this.hissGain = c.createGain(); this.hissGain.gain.value = 0; sh.connect(shf).connect(this.hissGain).connect(this.amb); sh.start();
    // Cicadas in the heat: a dense, pulsing band high up that swells and falls away.
    const ci = this.src(this.white), cif = c.createBiquadFilter(); cif.type = 'bandpass'; cif.frequency.value = 5600; cif.Q.value = 7;
    const cam = c.createOscillator(), camg = c.createGain(), cpulse = c.createGain(); cam.type = 'square'; cam.frequency.value = 52; camg.gain.value = 0.5; cpulse.gain.value = 0.5;
    cam.connect(camg).connect(cpulse.gain); cam.start();
    this.cicadaGain = c.createGain(); this.cicadaGain.gain.value = 0; ci.connect(cif).connect(cpulse).connect(this.cicadaGain); this.place(this.cicadaGain, 0.35, 0.3); ci.start();
    this.timer = setInterval(() => this.tick(), 1000);
    this.loadRecordings();
  }
  makeNoise(sec, brown) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; }
  src(buf, loop = true) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = loop; return s; }
  // Recorded loops replace their synthesised stand-ins when present.
  async loadRecordings() {
    const map = { 'wind-gums': ['windGain', 0.5], 'rain-iron': ['rainGain', 1], 'night-crickets': ['cricketGain', 1] };
    for (const [k, [gainName, lvl]] of Object.entries(map)) {
      const r = await Art.resolve(`audio:${k}`); if (!r || !this.ctx) continue;
      try { const buf = await this.ctx.decodeAudioData(r.url.slice(0)); const s = this.src(buf), g = this.ctx.createGain(); g.gain.value = lvl; s.connect(g).connect(this[gainName]); s.start(); this.loops[k] = s; this.synthOff(gainName); } catch { /* keep the synth */ }
    }
    for (const k of ['magpies', 'thunder', 'gate', 'kookaburra', 'cockatoos', 'sheep-distant', 'windmill', 'radio-static']) {
      const r = await Art.resolve(`audio:${k}`); if (!r || !this.ctx) continue;
      try { this.loops[k] = await this.ctx.decodeAudioData(r.url.slice(0)); } catch { /* keep the synth */ }
    }
  }
  synthOff(gainName) { /* recordings are routed through the same gain; the synth source stays but is masked by a lower mix */ if (gainName === 'windGain') this.leafGain.gain.value = 0; }
  playBuf(k, bus, gain = 0.6, pan = 0, dist = 0.4) { const b = this.loops[k]; if (!(b instanceof AudioBuffer)) return false; const s = this.src(b, false), g = this.ctx.createGain(); g.gain.value = gain; s.connect(g); if (bus === this.amb) this.place(g, dist, pan); else { let n = g; if (this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(bus); } s.start(); return true; }

  applyVol() { if (!this.ctx) return; const t = this.ctx.currentTime, v = this.vol; this.amb.gain.setTargetAtTime(v.ambience * (this.focus ? 1.15 : 1), t, 0.3); this.fx.gain.setTargetAtTime(v.effects, t, 0.3); this.uiBus.gain.setTargetAtTime(v.ui * (this.focus ? 0.2 : 1), t, 0.3); if (this.on) this.master.gain.setTargetAtTime(v.master * 0.7, t, 0.3); }
  applyMusic() { this.music.setVolumes(this.vol.master, this.vol.music); }
  setVolumes(o) { for (const k of ['master', 'ambience', 'effects', 'ui', 'music']) if (o[k] !== undefined) this.vol[k] = o[k]; this.applyVol(); this.applyMusic(); }
  setFocus(f) { this.focus = f; this.applyVol(); this.music.setFocus(f); }
  setScene(s) { Object.assign(this.scene, s); this.setWind(this.scene.wind); this.music.setScene(this.scene); }
  setTod(tod) { this.tod = ((tod % 24) + 24) % 24; }
  stop() { this.music.stop(); if (!this.ctx) return; this.on = false; this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.3); }
  toggle() { this.on ? this.stop() : this.start(); return this.on; }
  setRain(k) { if (!this.ctx) return; const t = this.ctx.currentTime; this.rainGain.gain.setTargetAtTime(0.2 * k, t, 0.4); this.rumbleGain.gain.setTargetAtTime(0.12 * k, t, 0.6); this.rainK = k; }
  setWind(k) { if (!this.ctx) return; const t = this.ctx.currentTime; this.windGain.gain.setTargetAtTime((0.1 + 0.15 * k + 0.12 * (this.scene.dust || 0)) * (1 + Math.max(0, this.far) * 1.2), t, 0.8); }
  // A tractor at work during the month: a diesel pulling hard, out in a paddock, its revs wandering with the load.
  machinery(on, x, z, after = 0) {
    if (!this.ctx) return;
    this.dieselGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
    clearInterval(this.tracT); clearTimeout(this.tracW);
    if (on && after) { this.tracW = setTimeout(() => this.machinery(true, x, z), after * 1000); return; }
    if (!on) { this.tractor?.stop(2); this.tractor = null; return; }
    if (!this.on) return;
    const p = x === undefined ? { dist: 0.55, pan: 0 } : this.at(x, z, 500), e = this.tractor ||= this.diesel(this.fx, p.dist, p.pan);
    const go = () => { const q = x === undefined ? p : this.at(x, z, 500), lv = e.put(Math.min(1.2, q.dist), q.pan), t = this.ctx.currentTime; e.set(1550 + 180 * Math.sin(t * 0.7) + R() * 60, 0.85, 0.05 * lv, 0.6); };
    go(); this.tracT = setInterval(go, 700);
  }

  // Once a second: decide what the land is doing.
  tick() {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, h = this.tod, night = h < 5.5 || h > 19.8, dawn = h > 5 && h < 8.5, warm = [10, 11, 0, 1, 2].includes(this.scene.month);
    const S = this.scene, w = S.wind || 0.4, dust = S.dust || 0, storm = S.storm || 0, heat = S.heat || 0, arid = S.arid ?? 0.5;
    const day = Math.max(0, Math.min(1, (h - 6) / 2)) * Math.max(0, Math.min(1, (19.5 - h) / 2)), high = Math.max(0, this.far);
    // Gusts: two slow waves, sharper and stronger in a blow, moving across the stereo field.
    const gust = Math.max(0, Math.sin(t * 0.21) * Math.sin(t * 0.077 + 1) + (dust + storm * 0.5) * 0.35 * Math.max(0, Math.sin(t * 0.53 + 2))) * (0.4 + w);
    this.windGain.gain.setTargetAtTime((0.1 + 0.15 * w + 0.12 * dust) * (1 + high * 1.2) * (0.75 + 0.45 * gust), t, 0.9);
    if (this.windPan.pan) this.windPan.pan.setTargetAtTime(Math.sin(t * 0.045) * 0.45 * w, t, 2);
    this.leafGain.gain.setTargetAtTime(this.loops['wind-gums'] ? 0 : (0.012 + 0.03 * gust) * (1 - high * 0.8), t, 0.9);
    this.whistleGain.gain.setTargetAtTime(w > 0.6 ? Math.min(0.02, (w - 0.6) * 0.06 * gust) * (1 - high * 0.5) : 0, t, 0.6);
    this.roarGain.gain.setTargetAtTime(dust * (0.08 + 0.07 * gust), t, 1.2);
    this.hissGain.gain.setTargetAtTime(dust * (0.008 + 0.022 * gust) * (1 - high * 0.5), t, 0.5);
    // Cicadas come and go in waves through a hot day.
    const chorus = 0.5 + 0.5 * Math.sin(t * 0.11) * Math.sin(t * 0.037 + 2);
    this.cicadaGain.gain.setTargetAtTime(heat > 0.25 && dust < 0.3 && !this.rainK ? heat * day * 0.032 * chorus : 0, t, 1.6);
    const mix = this.mixNow();
    // A soft bed of distant insects under the chirping crickets (audio-land.js), only on a warm night.
    this.cricketGain.gain.setTargetAtTime(night && dust < 0.3 ? (warm ? 0.006 : 0.001) * mix.crickets * (1 - high * 0.7) : 0, t, 2);
    if (this.crg) this.crg.gain.value = 0.5;
    if (this.rainK > 0.3 && R() < 0.12 * this.rainK) this.thunderAt(0.15 + R() * 0.6);
    if (this.rainK > 0.15) this.ticks(this.rainK);
    // Storm light: thunder rolling round the horizon even before the rain.
    if (storm > 0.3 && !this.rainK && R() < 0.035 * storm) this.thunderAt(0.75 + R() * 0.25);
    // A dust storm keeps the birds down.
    const quiet = 1 - Math.min(0.85, dust * 1.1);
    this.land(t, mix);
    if (night) {
      if (R() < 0.02) this.owl();
      // Frogs after rain, in wet country: pobblebonks down on the creek.
      if (arid < 0.5 && (this.scene.dry < 0.3 || this.rainK) && R() < 0.35 * (0.5 - arid) * 2 + (this.rainK ? 0.3 : 0)) this.frog();
      return;
    }
    if (R() < (S.drought ? 0.09 : 0.15) * mix.birds * quiet) this.magpie();
    // Neighbours' kookaburras and cockatoos, far off down the creek (the farm's own call from where they are).
    if ((dawn || (h > 17 && h < 19.7)) && R() < 0.012 * quiet) this.kookaburra(0.75 + R() * 0.2, R() * 1.6 - 0.8, R() < 0.4 ? 2 : 1);
    if (R() < 0.012 * quiet) this.cockatoo(0.7 + R() * 0.25, R() * 1.6 - 0.8, 1);
    // Crows in dry country: the long, falling call of the outback.
    if (arid > 0.5 && R() < (0.015 + 0.05 * (arid - 0.5)) * quiet) this.crow();
  }
  crow() {
    if (this.playBuf('crow', this.amb, 0.4, R() * 1.4 - 0.7, 0.55)) return;
    const c = this.ctx, t0 = c.currentTime + 0.05, n = 2 + Math.floor(R() * 3), base = 520 + R() * 80, pv = R() * 1.4 - 0.7;
    const o = c.createOscillator(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain(); o.type = 'sawtooth'; g.gain.value = 0;
    f1.type = 'bandpass'; f1.frequency.value = 900; f1.Q.value = 3; f2.type = 'bandpass'; f2.frequency.value = 1500; f2.Q.value = 4;
    let t = t0;
    for (let i = 0; i < n; i++) { const d = i === n - 1 ? 0.75 : 0.32, fr = base * (1 - i * 0.04); o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * (i === n - 1 ? 0.7 : 0.86), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 0.04); g.gain.linearRampToValueAtTime(0.018, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); t += d + 0.22; }
    o.connect(f1).connect(mix); o.connect(f2).connect(mix); mix.connect(g); this.place(g, 0.4 + R() * 0.5, pv); o.start(t0); o.stop(t + 0.1);
  }
  // A pobblebonk: a single wooden "bonk", from somewhere along the creek.
  frog() {
    const c = this.ctx, t = c.currentTime + R() * 0.6, o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
    const f = 360 + R() * 140; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    this.env(g, t, 0.03, 0.004, 0.13); o.connect(g); this.place(g, 0.35 + R() * 0.55, R() * 1.6 - 0.8); o.start(t); o.stop(t + 0.2);
  }
  // Lightning from the world: thunder follows after the sound has crossed the distance (0 overhead, 1 far off).
  lightning(dist) { if (!this.on || !this.ctx) return; this.thunderAt(dist); }
  thunderAt(dist) {
    if (!this.on || !this.ctx) return;
    const d = Math.max(0, Math.min(1, dist)), delay = 300 + d * 7000;
    setTimeout(() => this.thunder(1.15 - d * 0.75, d), delay);
  }
  env(g, t, peak, a, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  pan(node, v) { if (!this.ctx.createStereoPanner) return node; const p = this.ctx.createStereoPanner(); p.pan.value = v; node.connect(p); return p; }
  // Put a sound out on the land at a distance (0 close, 1 far off). Distance and wind make it quieter and duller,
  // and send more of it into the open-air reverb.
  place(node, dist = 0.4, pan = 0, bus = this.amb) {
    // Still night air carries sound further; the camera's height takes it further off.
    const c = this.ctx, far = Math.max(0, Math.min(1, dist * (1 - 0.3 * (this.mix?.carry || 0)) + this.far)), w = this.scene.wind || 0.4;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600 + 13000 * Math.exp(-far * 2.4);
    const g = c.createGain(); g.gain.value = (1 / (1 + far * 2.6)) * (1 - Math.min(0.7, w * 0.5 * far + (this.scene.dust || 0) * 0.4 * far));
    let out = node.connect(lp).connect(g);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); out = out.connect(p); }
    out.connect(bus);
    if (this.air) { const send = c.createGain(); send.gain.value = 0.08 + far * 0.6; out.connect(send).connect(this.air); }
    return out;
  }
  // The camera's height over the farm (and whether we're on foot): high up, the land's calls are further off.
  setListener(alt, walking) { this.walking = walking; this.far = walking ? -0.15 : Math.max(0, Math.min(0.45, (alt - 70) / 1300)); }
  // Magpie carolling: liquid, gargled notes that leap and glide, with a soft harmonic.
  magpie() {
    if (this.playBuf('magpies', this.amb, 0.5, R() * 1.4 - 0.7)) return;
    const c = this.ctx, t0 = c.currentTime + 0.05, n = 4 + Math.floor(R() * 6), pv = R() * 1.6 - 0.8;
    const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2000; f.Q.value = 0.8;
    o.type = 'sine'; o2.type = 'triangle'; g.gain.value = 0; g2.gain.value = 0.3;
    let t = t0; const base = 700 + R() * 500;
    for (let i = 0; i < n; i++) { const fr = base * [1, 1.5, 1.25, 2, 1.68, 1.12, 2.5][Math.floor(R() * 7)], d = 0.08 + R() * 0.16; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * (0.82 + R() * 0.4), t + d); o2.frequency.setValueAtTime(fr * 2.01, t); o2.frequency.exponentialRampToValueAtTime(fr * 2 * (0.82 + R() * 0.4), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 0.02); g.gain.linearRampToValueAtTime(0.018, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d); t += d + 0.02 + R() * 0.07; }
    o.connect(g); o2.connect(g2).connect(g); this.place(g.connect(f), 0.25 + R() * 0.6, pv); o.start(t0); o2.start(t0); o.stop(t + 0.1); o2.stop(t + 0.1);
  }
  // Birds the world can see (gfx/wildlife.js) call from where they are: dist 0 close to 1 far off, pan -1 to 1.
  wild(kind, dist, pan, n = 1) {
    if (!this.on || !this.ctx) return;
    const q = 1 - Math.min(0.85, (this.scene.dust || 0) * 1.1);
    if (q < 0.4) return;
    if (kind === 'kookaburra') this.kookaburra(dist, pan, n);
    else if (kind === 'cockatoos') this.cockatoo(dist, pan, n);
    else if (kind === 'galahs') this.galahs(dist, pan, n);
  }
  // The laugh: a few low chuckles, a rising, rolling "koo-koo-kaa-kaa" in waves, then chuckles falling away.
  // n birds join in, each a little later, a touch higher or lower and placed a little apart.
  kookaburra(dist = 0.35 + R() * 0.55, pan = R() * 1.4 - 0.7, n = 1) {
    if (this.playBuf('kookaburra', this.amb, 0.4, pan, dist)) return;
    const t0 = this.ctx.currentTime + 0.05;
    for (let b = 0; b < Math.min(3, Math.max(1, n)); b++) this.laugh(t0 + (b ? 0.5 + b * 0.45 + R() * 0.5 : 0), Math.min(1, dist + (b ? R() * 0.1 : 0)), Math.max(-1, Math.min(1, pan + (b ? (R() - 0.5) * 0.7 : 0))), 1 + (b ? (R() - 0.5) * 0.16 : 0));
  }
  laugh(t0, dist, pan, k) {
    const c = this.ctx, o = c.createOscillator(), nz = this.src(this.white), ng = c.createGain(), env = c.createGain(), rough = c.createOscillator(), rg = c.createGain(), am = c.createGain();
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), out = c.createGain();
    o.type = 'sawtooth'; ng.gain.value = 0.35; env.gain.value = 0; am.gain.value = 0.65; rough.frequency.value = 58 + R() * 24; rg.gain.value = 0.35;
    f1.type = 'bandpass'; f1.Q.value = 2.4; f2.type = 'bandpass'; f2.frequency.value = 2700; f2.Q.value = 2.5;
    rough.connect(rg).connect(am.gain); o.connect(am); nz.connect(ng).connect(am); am.connect(env);
    env.connect(f1).connect(out); env.connect(f2); f2.connect(out); out.gain.value = 1.6;
    let t = t0;
    const syl = (f, d, peak, glide = 1.3) => {
      o.frequency.setValueAtTime(f * k, t); o.frequency.linearRampToValueAtTime(f * k * glide, t + d * 0.4); o.frequency.linearRampToValueAtTime(f * k * 0.9, t + d);
      f1.frequency.setValueAtTime(f * k * 1.8, t);
      env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(peak, t + d * 0.25); env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    };
    for (let i = 0, n = 3 + Math.floor(R() * 3); i < n; i++) { syl(430 + R() * 70, 0.1, 0.012 + i * 0.002, 1.15); t += 0.17 + R() * 0.05; }
    for (let i = 0; i < 6; i++) { syl(i % 2 ? 1100 : 680, 0.11, 0.02 + i * 0.003); t += 0.13; }
    const n = 12 + Math.floor(R() * 8), waves = 2 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) { const w = Math.sin((i / n) * Math.PI * waves); syl(950 + 450 * w + R() * 90, 0.085, 0.034 + 0.01 * w, 1.35); t += 0.088 + R() * 0.018; }
    for (let i = 0, m = 4 + Math.floor(R() * 3); i < m; i++) { syl(720 - i * 60, 0.11, 0.024 - i * 0.003, 1.1); t += 0.15 + i * 0.02; }
    this.place(out, dist, pan); o.start(t0); nz.start(t0); rough.start(t0); o.stop(t + 0.2); nz.stop(t + 0.2); rough.stop(t + 0.2);
  }
  // Sulphur-crested cockatoos: harsh, raspy screeches, several at once when the mob goes up.
  cockatoo(dist = 0.3 + R() * 0.6, pan = R() * 1.6 - 0.8, n = 1) {
    if (this.playBuf('cockatoos', this.amb, 0.35, pan, dist)) return;
    const t0 = this.ctx.currentTime + 0.05;
    for (let i = 0; i < Math.min(6, Math.max(1, n)); i++) this.screech(t0 + (i ? R() * 1.6 : 0), Math.min(1, dist + R() * 0.12), Math.max(-1, Math.min(1, pan + (R() - 0.5) * 0.5)));
  }
  screech(t, dist, pan) {
    const c = this.ctx, d = 0.45 + R() * 0.4, f0 = 1250 + R() * 550, o = c.createOscillator(), nz = this.src(this.white, false), ng = c.createGain(), mix = c.createGain(), rough = c.createOscillator(), rg = c.createGain(), am = c.createGain();
    const sh = c.createWaveShaper(), curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh(x * 3.2); } sh.curve = curve;
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(), out = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * 1.1, t + 0.07); o.frequency.linearRampToValueAtTime(f0 * 0.72, t + d);
    rough.frequency.value = 95 + R() * 50; rg.gain.value = 0.6; am.gain.value = 0.5; ng.gain.value = 0.7;
    f1.type = 'bandpass'; f1.frequency.value = 1900; f1.Q.value = 1.3; f2.type = 'bandpass'; f2.frequency.value = 3400; f2.Q.value = 2;
    rough.connect(rg).connect(am.gain); o.connect(mix); nz.connect(ng).connect(mix); mix.connect(am).connect(sh).connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.04, t + 0.03); g.gain.linearRampToValueAtTime(0.03, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    g.connect(f1).connect(out); g.connect(f2).connect(out); out.gain.value = 0.9;
    this.place(out, dist, pan); o.start(t); nz.start(t); rough.start(t); o.stop(t + d + 0.05); nz.stop(t + d + 0.05); rough.stop(t + d + 0.05);
  }
  // Galahs: a flock's high, squeaky "chet" contact calls, tumbling over one another.
  galahs(dist = 0.5, pan = 0, n = 1) {
    const c = this.ctx, t0 = c.currentTime + 0.05, m = 4 + Math.floor(R() * 5) * Math.max(1, Math.min(3, n));
    for (let i = 0; i < m; i++) {
      const t = t0 + R() * (0.8 + n * 0.4), f = 2500 + R() * 1100, d = 0.05 + R() * 0.05, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f * 0.78, t + d);
      this.env(g, t, 0.012, 0.006, d); o.connect(g); this.place(g, Math.min(1, dist + R() * 0.1), Math.max(-1, Math.min(1, pan + (R() - 0.5) * 0.5))); o.start(t); o.stop(t + d + 0.05);
    }
  }
  // A distant Merino: a bleat through two formants with a slight wobble.
  sheep() {
    if (this.playBuf('sheep-distant', this.amb, 0.35, R() * 1.2 - 0.6)) return;
    const c = this.ctx, t = c.currentTime + 0.05, d = 0.5 + R() * 0.4, o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(260 + R() * 80, t); o.frequency.linearRampToValueAtTime(220 + R() * 40, t + d); vib.frequency.value = 7 + R() * 3; vg.gain.value = 12; vib.connect(vg).connect(o.frequency);
    f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = 4; f2.type = 'bandpass'; f2.frequency.value = 1200; f2.Q.value = 5; mix.gain.value = 1;
    this.env(g, t, 0.016, 0.06, d); o.connect(f1).connect(mix); o.connect(f2).connect(mix); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; mix.connect(lp).connect(g);
    this.place(g, 0.3 + R() * 0.6, R() * 1.2 - 0.6); o.start(t); vib.start(t); o.stop(t + d + 0.2); vib.stop(t + d + 0.2);
  }
  owl() {
    const c = this.ctx, t = c.currentTime + 0.05; for (let i = 0; i < 2; i++) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(420, t + i * 0.6); o.frequency.linearRampToValueAtTime(380, t + i * 0.6 + 0.35); this.env(g, t + i * 0.6, 0.02, 0.05, 0.35); o.connect(g); this.place(g, 0.5, 0.5); o.start(t + i * 0.6); o.stop(t + i * 0.6 + 0.5); }
  }
  ticks(k) {
    const c = this.ctx, n = Math.floor(4 + 18 * k);
    for (let i = 0; i < n; i++) { const t = c.currentTime + R() * 1, s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 3000 + R() * 4000; f.Q.value = 12; this.env(g, t, 0.05 * k, 0.001, 0.04); s.connect(f).connect(g).connect(this.amb); s.start(t, R()); s.stop(t + 0.06); }
  }
  // Thunder: a close strike cracks before it rolls; a far one is only a long, low grumble.
  thunder(k = 1, dist = 0.4) {
    if (!this.on || !this.ctx) return; if (dist < 0.35 && k > 0.7) this.music.duckFor(5, 0.6); if (this.playBuf('thunder', this.fx, 0.6 * k, R() - 0.5)) return;
    const c = this.ctx, t = c.currentTime, len = 3 + dist * 3, b = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); let l = 0;
    const crack = Math.max(0, 0.5 - dist) * 2, rolls = 14 + R() * 18;
    for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (R() * 2 - 1)) / 1.02; const e = i / d.length; d[i] = l * 6 * Math.pow(1 - e, 1.4 + dist) * (0.55 + 0.45 * Math.sin(e * rolls)) * Math.min(1, e * (4 + 30 * crack)) + (crack && e < 0.04 ? (R() * 2 - 1) * crack * 0.6 * (1 - e / 0.04) : 0); }
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160 + 900 * Math.pow(1 - dist, 2); const g = c.createGain(); g.gain.value = 0.55 * k;
    let out = s.connect(f).connect(g); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = R() * 1.2 - 0.6; out = out.connect(p); } out.connect(this.fx);
    if (this.air) { const send = c.createGain(); send.gain.value = 0.2 + dist * 0.5; out.connect(send).connect(this.air); }
    s.start(t);
  }
  // Interface: paper and pencil rather than beeps.
  paper(k = 1) { if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime, s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 2600 + R() * 1200; f.Q.value = 0.7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * k, t + 0.04); g.gain.linearRampToValueAtTime(0.02 * k, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32); s.connect(f).connect(g).connect(this.uiBus); s.start(t, R()); s.stop(t + 0.35); }
  stamp() { if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.12); this.env(g, t, 0.12, 0.003, 0.16); o.connect(g).connect(this.uiBus); o.start(t); o.stop(t + 0.2); this.paper(0.4); }
  click(hi) { if (!this.on || !this.ctx) return; if (hi) return this.stamp(); const c = this.ctx, t = c.currentTime, s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = 3500; this.env(g, t, 0.03, 0.002, 0.04); s.connect(f).connect(g).connect(this.uiBus); s.start(t, R()); s.stop(t + 0.06); }
  radio() {
    if (!this.on || !this.ctx) return; if (this.playBuf('radio-static', this.uiBus, 0.4)) return;
    const c = this.ctx, t = c.currentTime, s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.5); f.Q.value = 3; this.env(g, t, 0.06, 0.05, 0.6); s.connect(f).connect(g).connect(this.uiBus); s.start(t, R()); s.stop(t + 0.8);
  }
  // ---------- Small moments (js/moments.js, js/gfx/moments.js) ----------
  // The kitchen wireless at dusk: a twist of the dial through static, then a far-off announcer's voice through a
  // small speaker and the house wall. Synthesised: a buzzy voice source through moving formants, word by word.
  wireless(sec) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    if (this.radioG) { const old = this.radioG; old.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => old.disconnect(), 1500); this.radioG = null; }
    if (!sec) return;
    const out = this.radioG = c.createGain(); out.gain.value = 0;
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320; lp.type = 'lowpass'; lp.frequency.value = 2600;
    out.connect(hp).connect(lp).connect(this.fx);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 0.4); out.gain.setValueAtTime(1, t + sec - 1.2); out.gain.linearRampToValueAtTime(0, t + sec);
    // Static as the dial turns, and a faint hiss under the voice.
    const st = this.src(this.white, false), sf = c.createBiquadFilter(), sg = c.createGain(); sf.type = 'bandpass'; sf.Q.value = 2.5; sf.frequency.setValueAtTime(700, t); sf.frequency.exponentialRampToValueAtTime(2200, t + 0.35); sf.frequency.exponentialRampToValueAtTime(1100, t + 0.6);
    sg.gain.setValueAtTime(0.05, t); sg.gain.linearRampToValueAtTime(0.004, t + 0.7); sg.gain.setValueAtTime(0.004, t + sec - 0.5); sg.gain.linearRampToValueAtTime(0, t + sec);
    st.connect(sf).connect(sg).connect(out); st.start(t, R()); st.stop(t + sec + 0.1);
    // The voice: syllables in words in phrases, pitch falling at the end of each phrase.
    const v = c.createOscillator(), vg = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain();
    v.type = 'sawtooth'; f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7; vg.gain.value = 0; mix.gain.value = 0.09;
    v.connect(f1); v.connect(f2); f1.connect(vg); f2.connect(vg); vg.connect(mix).connect(out);
    let k = t + 0.75; const end = t + sec - 0.9, F1 = [420, 560, 700, 380, 620], F2 = [900, 1250, 1700, 2100, 1100];
    while (k < end) {
      const words = 3 + Math.floor(R() * 5), base = 108 + R() * 14;
      for (let w = 0; w < words && k < end; w++) {
        const syl = 1 + Math.floor(R() * 3);
        for (let y = 0; y < syl && k < end; y++) {
          const d = 0.09 + R() * 0.1, i = Math.floor(R() * 5), fall = 1 - 0.12 * (w / words);
          v.frequency.setTargetAtTime(base * fall * (0.94 + R() * 0.14), k, 0.03);
          f1.frequency.setTargetAtTime(F1[i], k, 0.02); f2.frequency.setTargetAtTime(F2[(i + Math.floor(R() * 2)) % 5], k, 0.02);
          vg.gain.setTargetAtTime(0.55 + R() * 0.45, k, 0.015); vg.gain.setTargetAtTime(0.06, k + d * 0.75, 0.02);
          k += d;
        }
        k += 0.05 + R() * 0.08;
      }
      vg.gain.setTargetAtTime(0, k, 0.03); k += 0.3 + R() * 0.35;
    }
    v.start(t); v.stop(t + sec + 0.1);
  }
  // A vehicle on the road: a diesel and the gravel under it, by how close it is (0 to 1). Through the Effects slider.
  setEngine(k, pan = 0) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime, q = Math.max(0, Math.min(1, k)) * (1 - Math.min(0.6, Math.max(0, this.far)));
    if (!this.eng) {
      if (q <= 0.001) return;
      this.eng = this.diesel(this.fx, 0.5, pan);
      const gn = this.src(this.brown), gf = c.createBiquadFilter(); gf.type = 'bandpass'; gf.frequency.value = 1100; gf.Q.value = 0.8;
      this.gravelG = c.createGain(); this.gravelG.gain.value = 0; gn.connect(gf).connect(this.gravelG).connect(this.eng.out); gn.start(); this.gravelSrc = gn;
    }
    // Cruising in a high gear: revs rise a touch as it comes closer (and the gravel louder under it).
    this.eng.set(1500 + 500 * q, 0.5, 0.06 * q, 0.3); this.eng.put(1 - q, pan);
    this.gravelG.gain.setTargetAtTime(0.5 * q, t, 0.3);
    clearTimeout(this.engOff);
    if (q <= 0.001) this.engOff = setTimeout(() => { if (!this.eng) return; this.eng.stop(0.5); try { this.gravelSrc.stop(); } catch { /* gone */ } this.eng = null; }, 1500);
  }
  // Two short toots as someone pulls up at the house.
  toot(dist = 0.35) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t0 = c.currentTime + 0.05, lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1600; g.gain.value = 0; lp.connect(g); this.place(g, dist, 0.2);
    for (const [a, d] of [[0, 0.16], [0.26, 0.24]]) { for (const f of [392, 466]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(lp); o.start(t0 + a); o.stop(t0 + a + d); } g.gain.setValueAtTime(0.05, t0 + a); g.gain.setValueAtTime(0, t0 + a + d); }
  }
  // A working dog's bark, out on the paddock.
  bark(dist = 0.5, pan = 0) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, n = 1 + Math.floor(R() * 3), out = c.createGain(); out.gain.value = 1; this.place(out, dist, pan);
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + 0.05 + i * (0.22 + R() * 0.1), o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(520 + R() * 120, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.11); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.4;
      this.env(g, t, 0.07, 0.008, 0.12); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + 0.16);
    }
  }
  // A low swell under major scenes: felt more than heard.
  swell(k = 1) { if (!this.on || !this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sine'; o.frequency.value = 55; o2.type = 'sine'; o2.frequency.value = 82.4; f.type = 'lowpass'; f.frequency.value = 300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * k, t + 1.6); g.gain.linearRampToValueAtTime(0.0001, t + 5.5); o.connect(f); o2.connect(f); f.connect(g).connect(this.fx); o.start(t); o2.start(t); o.stop(t + 6); o2.stop(t + 6); }
  cue(kind, id) {
    if (!this.on) return;
    if (id === 'fire') this.brigade();
    if (kind === 'major') { this.swell(1); this.paper(0.8); if (id === 'fire' || id === 'flood') this.thunder(0.4); }
    else if (kind === 'minor') this.paper(1);
    else if (kind === 'paper') this.paper(1.2);
    else if (kind === 'radio') this.radio();
    else if (kind === 'rainbreak') { this.music.rainBreak(); this.thunder(1); setTimeout(() => { this.setRain(0.9); setTimeout(() => this.setRain(0.4), 6000); }, 900); }
  }
  monthStart(R) { if (R.weather.storm || R.weather.hail) setTimeout(() => this.thunder(0.8), 1800); }
  titleAmbience(on) { /* audio needs a user gesture; ambience starts with the first farm */ }
}
Object.assign(Sound.prototype, LandMethods);
