// The farm's own sounds, placed where they happen: the windmill over the bore, the yard gates, the mobs out in
// their paddocks, the farm ute, field crickets after dark, the iron roof in the rain, and the brigade siren from
// town when there's a fire about. Everything here is synthesised (nothing to download or license). A recording
// in assets/audio replaces the matching voice when one is installed (see ART_ASSET_SPEC.md).
//
// The mix follows the day and the year (see mixNow):
//   dawn   birds loud, the mob calling, still air that carries a long way
//   midday in the heat the birds go quiet, the cattle camp under the trees, cicadas take over
//   dusk   kookaburras, the mob restless again, the first crickets
//   night  crickets (faster on a warm night, almost none in winter), frogs, owls; the windmill carries further
//   calves calling for their mothers late in the year; cicadas and fast crickets through the wet; the dry thin and quiet
// Distance: each source has a position on the farm. The ear is where the camera is looking (or where you stand
// on a walk), so zooming in on the windmill brings its creak close, and a mob across the farm is a faint, dull
// low in the open-air reverb. Sounds carry further in still night air and less in a strong wind.
// Volumes: land sounds go through the Ambience slider; the gate, ute, helicopter, road train and siren through Effects.
const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// Where things are (from gfx/buildings.js and gfx/layout.js).
export const SPOTS = { windmill: [2, -46], yard: [30, 12], gate: [-2, 30], house: [24, 14], road: [4, 300] };
// Mean air temperature by month (January first) on the Barkly Tableland: crickets and cicadas follow it.
const TEMP = [31, 30, 29, 26, 22, 19, 18, 21, 26, 30, 32, 32];

export const LandMethods = {
  // ---------- Where the ear is ----------
  // x, z: the ear on the ground. fx, fz: which way the camera faces (for left and right).
  setEar(x, z, fx, fz) { this.ear = { x, z, fx, fz }; },
  // A source's distance (0 at the ear, 1 at `reach` metres) and pan (-1 left, 1 right) from where the ear is.
  at(x, z, reach = 400) {
    const e = this.ear || { x: 0, z: 40, fx: 0, fz: -1 }, dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1, fl = Math.hypot(e.fx, e.fz) || 1;
    return { dist: d / reach, pan: clamp(((dx * -e.fz + dz * e.fx) / (d * fl)) * 0.85 * clamp(d / 30), -1, 1) };
  },
  // The mobs, as the world has them: [{ x, z, n, calves }] (calves is the share of calves, 0 to 1).
  setMobs(list) { this.mobs = list || []; },

  // ---------- The mix ----------
  mixNow() {
    const h = this.tod, m = this.scene.month ?? 2, w = this.scene.wind ?? 0.4, heat = this.scene.heat || 0;
    const band = (a, b, f = 1) => clamp((h - a) / f) * clamp((b - h) / f);
    const dawn = band(4.8, 8.6, 0.8), dusk = band(17, 20.2, 0.8), night = h < 5.4 || h > 19.9 ? 1 : 0, day = band(6, 19.5, 2);
    const temp = TEMP[m] + 7 * Math.cos(((h - 15) / 24) * Math.PI * 2) + heat * 6;
    const spring = [10, 11, 0].includes(m), winter = [5, 6, 7].includes(m), summer = [11, 0, 1, 2].includes(m); // 'spring' here is calving time
    const noonHeat = band(11, 16, 1) * clamp((temp - 27) / 8);
    return {
      dawn, dusk, night, day, temp, spring, winter, summer, noonHeat,
      // Still, cool air (night, first light, little wind) carries sound a long way; a blow swallows it.
      carry: clamp((night * 0.8 + dawn * 0.6 + 0.2) * (1.2 - w)),
      birds: (0.35 + dawn * 1.3 + dusk * 0.6 + day * 0.5) * (1 - noonHeat * 0.65) * (spring ? 1.3 : winter ? 0.8 : 1) * (1 - night),
      stock: (0.45 + dawn * 0.8 + dusk * 0.9 + day * 0.3) * (1 - noonHeat * 0.55) * (night ? 0.3 : 1) * (spring ? 1.3 : 1),
      // Field crickets: almost nothing below about 12 degrees, then faster and thicker as it warms.
      crickets: night * clamp((temp - 12) / 12) * (1 - Math.min(0.8, w * 0.5)),
      yard: band(6.5, 18.5, 0.6),
    };
  },

  // ---------- Once a second, from Sound.tick ----------
  land(t, mix) {
    this.mix = mix;
    this.millTick(t);
    this.mobTick(mix);
    this.cricketTick(t, mix);
    this.roofTick(t);
    // Life about the yard by day: a gate now and then, and once in a while the ute heading out.
    if (mix.yard && !this.rainK && R() < 0.006 * mix.yard) { const [x, z] = R() < 0.6 ? SPOTS.yard : SPOTS.gate; const p = this.at(x, z, 420); if (p.dist < 1.3) this.gate(p.dist, p.pan); }
    if (mix.yard && R() < 0.0016 * mix.yard && !this.uteBusy) this.uteRun();
  },

  // ---------- The windmill ----------
  // The wheel turns with the wind; through its back gearing the pump rod makes one stroke every three-odd turns.
  // Each stroke: the rod squeals as it lifts, the head clanks at the top, and water gushes into the tank.
  setMill(rate) { this.millRate = rate; },
  millTick(t) {
    const rate = (this.millRate ?? 2.2 + (this.scene.wind ?? 0.4) * 2.4 * 1.1) / (Math.PI * 2) / 3.3, [x, z] = SPOTS.windmill, p = this.at(x, z, 280);
    if (p.dist > 1.35) { this.millPhase = (this.millPhase || 0) + rate; return; }
    let ph = this.millPhase || 0; const next = ph + rate;
    // Strokes that fall inside the coming second.
    for (let k = Math.ceil(ph); k < next; k++) this.millStroke(t + 0.05 + (k - ph) / rate, p.dist, p.pan, rate);
    this.millPhase = next;
  },
  millStroke(t, dist, pan, rate) {
    const c = this.ctx, b = this.loops.windmill;
    if (b instanceof AudioBuffer) { const s = this.src(b, false), g = c.createGain(); g.gain.value = 0.25; s.connect(g); this.place(g, dist, pan); s.start(t); return; }
    const out = c.createGain(); out.gain.value = 1; this.place(out, dist, pan);
    const up = 0.45 / Math.max(0.12, rate) * 0.5;
    // The rod lifting: a dry, wavering squeal through the pump head.
    if (R() < 0.85) {
      const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), f0 = 520 + R() * 160;
      o.type = 'sawtooth'; v.frequency.value = 9 + R() * 6; vg.gain.value = f0 * 0.03; v.connect(vg).connect(o.frequency);
      o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1.25 + R() * 0.3), t + up * 0.7); o.frequency.linearRampToValueAtTime(f0 * 1.1, t + up);
      f.type = 'bandpass'; f.frequency.value = f0 * 2.2; f.Q.value = 6; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.012, t + up * 0.3); g.gain.linearRampToValueAtTime(0.008, t + up * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + up);
      o.connect(f).connect(g).connect(out); o.start(t); v.start(t); o.stop(t + up + 0.05); v.stop(t + up + 0.05);
    }
    // The head at the top of the stroke: a knock of iron on iron.
    const tk = t + up;
    for (const [f, a, d] of [[310, 0.03, 0.12], [870, 0.02, 0.09], [1930, 0.012, 0.06], [3120, 0.006, 0.04]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * (0.97 + R() * 0.06); this.env(g, tk, a, 0.002, d); o.connect(g).connect(out); o.start(tk); o.stop(tk + d + 0.05); }
    // Water into the tank on the down stroke.
    const ws = this.src(this.white, false), wf = c.createBiquadFilter(), wg = c.createGain(), wt = tk + 0.1;
    wf.type = 'bandpass'; wf.frequency.value = 650 + R() * 300; wf.Q.value = 1.2; wg.gain.setValueAtTime(0, wt); wg.gain.linearRampToValueAtTime(0.02, wt + 0.12); wg.gain.linearRampToValueAtTime(0.0001, wt + 0.9);
    ws.connect(wf).connect(wg).connect(out); ws.start(wt, R()); ws.stop(wt + 1);
  },

  // ---------- The mobs ----------
  mobTick(mix) {
    const list = this.mobs;
    if (!list || !list.length) { if (R() < (this.scene.drought ? 0.05 : 0.03) * mix.stock) this.cattle(); return; }
    for (const m of list) {
      if (!m.n) continue;
      const p = this.at(m.x, m.z, 620); if (p.dist > 1.3) continue;
      // A big mob calls more often; a hungry one (a failed wet) more again.
      if (R() < 0.02 * Math.min(2.2, Math.sqrt(m.n / 8)) * mix.stock * (this.scene.drought ? 1.6 : 1)) this.low(p.dist + R() * 0.06, clamp(p.pan + (R() - 0.5) * 0.3, -1, 1), R() < (m.calves || 0) * (mix.spring ? 1.4 : 1));
    }
  },
  // A mob being worked (the helicopter overhead, or the dogs behind them): cows and calves calling to each other.
  stir(x, z) {
    if (!this.on || !this.ctx) return;
    let best = null, bd = 1e9; for (const m of this.mobs || []) { const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; best = m; } }
    const sx = best && bd < 160 ? best.x : x, sz = best && bd < 160 ? best.z : z, p = this.at(sx, sz, 620); if (p.dist > 1.3) return;
    const n = 3 + Math.floor(R() * 4), calves = best?.calves || 0.2;
    for (let i = 0; i < n; i++) setTimeout(() => this.low(p.dist + R() * 0.08, clamp(p.pan + (R() - 0.5) * 0.5, -1, 1), R() < calves * 1.3), 300 + i * (500 + R() * 900));
  },
  // One beast: a cow's long, low bellow that rises and falls away, or a calf's shorter, higher bawl. A sawtooth
  // (the voice) through two moving formants, "mm" opening to "ooh", with a little roughness on a cow.
  low(dist = 0.5, pan = 0, calf = false) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + 0.05, d = calf ? 0.5 + R() * 0.4 : 1.1 + R() * 0.9, f0 = calf ? 230 + R() * 70 : 92 + R() * 34;
    const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), mix = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0 * (calf ? 1.12 : 1.22), t + d * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.74, t + d);
    // The rough flutter in a cow's voice.
    vib.frequency.value = calf ? 9 + R() * 4 : 24 + R() * 10; vg.gain.value = f0 * (calf ? 0.03 : 0.045); vib.connect(vg).connect(o.frequency);
    f1.type = 'bandpass'; f1.Q.value = 3; f1.frequency.setValueAtTime(calf ? 420 : 260, t); f1.frequency.linearRampToValueAtTime(calf ? 760 : 480, t + d * 0.3); f1.frequency.linearRampToValueAtTime(calf ? 600 : 340, t + d);
    f2.type = 'bandpass'; f2.Q.value = 4; f2.frequency.setValueAtTime(calf ? 1300 : 800, t); f2.frequency.linearRampToValueAtTime(calf ? 1700 : 1050, t + d * 0.3); f2.frequency.linearRampToValueAtTime(calf ? 1400 : 850, t + d);
    lp.type = 'lowpass'; lp.frequency.value = calf ? 3000 : 1900; mix.gain.value = 1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(calf ? 0.016 : 0.024, t + d * 0.22); g.gain.setValueAtTime(calf ? 0.016 : 0.024, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.15);
    const f2g = c.createGain(); f2g.gain.value = 0.55;
    o.connect(f1).connect(mix); o.connect(f2).connect(f2g).connect(mix); mix.connect(lp).connect(g);
    this.place(g, dist, pan); o.start(t); vib.start(t); o.stop(t + d + 0.3); vib.stop(t + d + 0.3);
  },
  // Any beast, somewhere out on the run.
  cattle() { this.low(0.3 + R() * 0.6, R() * 1.2 - 0.6, R() < 0.15); },

  // ---------- The mustering helicopter ----------
  // A small piston helicopter working a paddock: the two-bladed rotor's slap (noise chopped at the blade rate),
  // a thump under it and the engine's drone. Call heli(true, x, z) as it moves; heli(false) when it lands.
  heli(on, x = 0, z = 0) {
    if (!this.ctx) return;
    if (!on) { const h = this.chopper; this.chopper = null; if (h) h.stop(); return; }
    if (!this.on) return;
    const c = this.ctx, p = this.at(x, z, 650);
    if (!this.chopper) {
      const out = c.createGain(); out.gain.value = 0;
      const nz = this.src(this.white), bf = c.createBiquadFilter(), chop = c.createGain(), blade = c.createOscillator(), bg = c.createGain();
      bf.type = 'bandpass'; bf.frequency.value = 700; bf.Q.value = 0.6; chop.gain.value = 0.45; blade.type = 'sawtooth'; blade.frequency.value = 17.5; bg.gain.value = 0.45;
      blade.connect(bg).connect(chop.gain); nz.connect(bf).connect(chop).connect(out);
      const th = c.createOscillator(), tg = c.createGain(), tb = c.createGain(); th.type = 'triangle'; th.frequency.value = 70; tg.gain.value = 0.5; tb.gain.value = 0.5; blade.connect(tb).connect(tg.gain); th.connect(tg).connect(out);
      const en = c.createOscillator(), ef = c.createBiquadFilter(), eg = c.createGain(); en.type = 'sawtooth'; en.frequency.value = 88; ef.type = 'lowpass'; ef.frequency.value = 520; eg.gain.value = 0.3; en.connect(ef).connect(eg).connect(out);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; const pn = c.createStereoPanner ? c.createStereoPanner() : null;
      let node = out; if (pn) node = out.connect(pn); node.connect(lp).connect(this.fx);
      const send = c.createGain(); send.gain.value = 0.2; lp.connect(send).connect(this.air || this.fx);
      for (const s of [nz, blade, th, en]) s.start();
      this.chopper = { out, lp, pn, blade, stop: () => { const t = c.currentTime; out.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => { for (const s of [nz, blade, th, en]) try { s.stop(); } catch { /* gone */ } try { lp.disconnect(); send.disconnect(); } catch { /* gone */ } }, 3500); } };
    }
    const h = this.chopper, t = c.currentTime, far = clamp(p.dist + Math.max(0, this.far || 0));
    h.lp.frequency.setTargetAtTime(500 + 6500 * Math.exp(-far * 2.4), t, 0.3); if (h.pn) h.pn.pan.setTargetAtTime(clamp(p.pan, -0.9, 0.9), t, 0.3);
    // The blade slap comes and goes as the machine turns towards and away from the ear.
    h.blade.frequency.setTargetAtTime(17.5 + Math.sin(t * 0.6) * 0.5, t, 0.5); h.out.gain.setTargetAtTime(0.085 / (1 + far * 2.6), t, 0.5);
  },

  // ---------- The road train ----------
  // A prime mover and three trailers pulling out with a load: air brakes let go, then a big diesel working up
  // through the gears. Call truck(true, x, z) as it moves; truck(false) once it has gone.
  truck(on, x = 0, z = 0) {
    if (!this.ctx) return;
    if (!on) { const e = this.roadTrain; this.roadTrain = null; if (e) e.stop(3); return; }
    if (!this.on) return;
    const p = this.at(x, z, 600), c = this.ctx;
    if (!this.roadTrain) {
      this.roadTrain = this.diesel(this.fx, p.dist, p.pan); this.roadTrain.t0 = c.currentTime;
      // Air brakes releasing: a short hiss.
      const s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + 0.05; f.type = 'highpass'; f.frequency.value = 3200;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); s.connect(f).connect(g); this.place(g, p.dist, p.pan, this.fx); s.start(t, R()); s.stop(t + 0.8);
    }
    const e = this.roadTrain, lv = e.put(Math.min(1.2, p.dist), p.pan), age = c.currentTime - e.t0;
    // Up through the gears: the revs climb and drop back with each change.
    e.set(950 + 520 * ((age / 3.2) % 1) + R() * 30, 0.95, 0.075 * lv, 0.5);
  },

  // ---------- Gates ----------
  // A steel station gate: the chain and latch, the hinge groaning as it swings, then the clang as it shuts.
  gate(dist = 0.15, pan = 0) {
    if (!this.on || !this.ctx) return;
    if (this.playBuf('gate', this.fx, 0.5, pan)) return;
    const c = this.ctx, t = c.currentTime + 0.03, out = c.createGain(); out.gain.value = 1; this.place(out, dist, pan, this.fx);
    // The chain lifted off the post.
    for (let i = 0, n = 3 + Math.floor(R() * 4); i < n; i++) { const tt = t + i * (0.05 + R() * 0.05), s = this.src(this.white, false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 3500 + R() * 3000; f.Q.value = 9; this.env(g, tt, 0.05, 0.001, 0.05); s.connect(f).connect(g).connect(out); s.start(tt, R()); s.stop(tt + 0.08); }
    // The hinge.
    const ht = t + 0.5, hd = 0.8 + R() * 0.6, o = c.createOscillator(), hf = c.createBiquadFilter(), hg = c.createGain(), am = c.createOscillator(), amg = c.createGain(), f0 = 170 + R() * 90;
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, ht); o.frequency.linearRampToValueAtTime(f0 * (1.5 + R() * 0.5), ht + hd * 0.6); o.frequency.linearRampToValueAtTime(f0 * 1.3, ht + hd);
    am.frequency.value = 18 + R() * 12; amg.gain.value = 0.5; hg.gain.value = 0;
    hf.type = 'bandpass'; hf.frequency.value = 1400; hf.Q.value = 3;
    const env = c.createGain(); env.gain.setValueAtTime(0.0001, ht); env.gain.linearRampToValueAtTime(0.01, ht + 0.1); env.gain.linearRampToValueAtTime(0.007, ht + hd * 0.8); env.gain.exponentialRampToValueAtTime(0.0001, ht + hd);
    am.connect(amg).connect(hg.gain); hg.gain.value = 0.5; o.connect(hf).connect(hg).connect(env).connect(out); o.start(ht); am.start(ht); o.stop(ht + hd + 0.05); am.stop(ht + hd + 0.05);
    // The clang: inharmonic partials of a long steel pipe frame, and the latch dropping in.
    const ct = ht + hd + 0.05;
    for (const [f, a, d] of [[196, 0.03, 1.6], [541, 0.02, 1.2], [1123, 0.012, 0.9], [1867, 0.008, 0.6], [2790, 0.005, 0.4]]) { const oo = c.createOscillator(), g = c.createGain(); oo.frequency.value = f * (0.97 + R() * 0.06); this.env(g, ct, a, 0.002, d); oo.connect(g).connect(out); oo.start(ct); oo.stop(ct + d + 0.05); }
    const lt = ct + 0.12, ls = this.src(this.white, false), lf = c.createBiquadFilter(), lg = c.createGain(); lf.type = 'bandpass'; lf.frequency.value = 2400; lf.Q.value = 4; this.env(lg, lt, 0.06, 0.001, 0.07); ls.connect(lf).connect(lg).connect(out); ls.start(lt, R()); ls.stop(lt + 0.1);
  },
  gateAt(x, z) { if (!this.on || !this.ctx) return; const p = this.at(x, z, 420); if (p.dist < 1.3) this.gate(p.dist, p.pan); },

  // ---------- Diesels: the farm ute, the passing traffic, the tractor ----------
  // A four-cylinder diesel: a buzzy fundamental at the firing rate, the knock of each injection (clatter), and an
  // exhaust note under it. set(rpm, load, k) changes the revs, how hard it's pulling, and how loud it is.
  diesel(bus = this.fx, dist = 0.4, pan = 0) {
    const c = this.ctx, out = c.createGain(); out.gain.value = 0;
    const fire = c.createOscillator(), sh = c.createWaveShaper(), curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; curve[i] = Math.tanh(x * 2.4); } sh.curve = curve;
    fire.type = 'sawtooth'; const body = c.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 320; body.Q.value = 2;
    const sub = c.createOscillator(); sub.type = 'sine'; const subG = c.createGain(); subG.gain.value = 0.5;
    // Clatter: bright noise chopped at the firing rate.
    const nz = this.src(this.white), nf = c.createBiquadFilter(), chop = c.createGain(), pulse = c.createOscillator(), pg = c.createGain(), clat = c.createGain();
    nf.type = 'bandpass'; nf.frequency.value = 2600; nf.Q.value = 1.4; pulse.type = 'square'; pg.gain.value = 0.5; chop.gain.value = 0.5; clat.gain.value = 0.25;
    pulse.connect(pg).connect(chop.gain); nz.connect(nf).connect(chop).connect(clat).connect(out);
    fire.connect(sh).connect(body).connect(out); sub.connect(subG).connect(out);
    let node = out; const pn = c.createStereoPanner ? c.createStereoPanner() : null; if (pn) { pn.pan.value = pan; node = out.connect(pn); }
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; node.connect(lp).connect(bus);
    const send = c.createGain(); send.gain.value = 0.15; lp.connect(send).connect(this.air || bus);
    fire.start(); sub.start(); nz.start(); pulse.start();
    const v = {
      out, pan: pn, lp,
      set: (rpm, load = 0.3, k = 1, tc = 0.4) => {
        const t = c.currentTime, f = (rpm / 60) * 2; // four cylinders, four-stroke: two firings a turn
        fire.frequency.setTargetAtTime(f, t, tc); sub.frequency.setTargetAtTime(f / 2, t, tc); pulse.frequency.setTargetAtTime(f, t, tc);
        body.frequency.setTargetAtTime(220 + load * 500 + rpm * 0.08, t, tc); clat.gain.setTargetAtTime(0.12 + 0.3 * (1 - load), t, tc);
        out.gain.setTargetAtTime(k, t, tc);
      },
      // Distance and direction: quieter and duller further off.
      put: (d, p, tc = 0.3) => { const t = c.currentTime, far = clamp(d + Math.max(0, this.far)); lp.frequency.setTargetAtTime(500 + 9000 * Math.exp(-far * 2.6), t, tc); send.gain.setTargetAtTime(0.08 + far * 0.5, t, tc); if (pn) pn.pan.setTargetAtTime(clamp(p, -0.9, 0.9), t, tc); return 1 / (1 + far * 3); },
      stop: (sec = 1) => { const t = c.currentTime; out.gain.setTargetAtTime(0, t, sec / 3); setTimeout(() => { for (const s of [fire, sub, nz, pulse]) try { s.stop(); } catch { /* gone */ } try { lp.disconnect(); send.disconnect(); } catch { /* gone */ } }, sec * 1000 + 300); },
    };
    v.put(dist, pan, 0.01);
    return v;
  },
  // The farm ute heading out: a door, the starter, a cold idle, then away down the track and out of hearing.
  uteRun() {
    if (!this.on || !this.ctx) return;
    const [x, z] = SPOTS.yard, p0 = this.at(x, z, 450); if (p0.dist > 1.2) return;
    this.uteBusy = true; const c = this.ctx, t = c.currentTime;
    this.thunk(p0.dist, p0.pan, t + 0.1);
    // The starter motor whirring until it catches.
    const st = c.createOscillator(), sf = c.createBiquadFilter(), sg = c.createGain(), sam = c.createOscillator(), samg = c.createGain(), t1 = t + 1.2;
    st.type = 'sawtooth'; st.frequency.setValueAtTime(95, t1); st.frequency.linearRampToValueAtTime(130, t1 + 1); sf.type = 'bandpass'; sf.frequency.value = 600; sf.Q.value = 1.5;
    sam.frequency.value = 7; samg.gain.value = 0.006; sam.connect(samg).connect(sg.gain); sg.gain.setValueAtTime(0, t1); sg.gain.linearRampToValueAtTime(0.012, t1 + 0.1); sg.gain.setValueAtTime(0.012, t1 + 0.95); sg.gain.linearRampToValueAtTime(0, t1 + 1.1);
    const so = c.createGain(); this.place(so, p0.dist, p0.pan, this.fx); st.connect(sf).connect(sg).connect(so); st.start(t1); sam.start(t1); st.stop(t1 + 1.2); sam.stop(t1 + 1.2);
    const e = this.diesel(this.fx, p0.dist, p0.pan), base = 0.05;
    setTimeout(() => e.set(1300, 0.6, base * e.put(p0.dist, p0.pan), 0.08), 2250);
    setTimeout(() => e.set(780, 0.1, base * e.put(p0.dist, p0.pan), 0.6), 2900);
    // Pulling away along the track to the north paddocks.
    const path = [SPOTS.yard, [0, -10], [-6, -40], [0, -80], [-40, -140]], t0 = Date.now() + 6500, dur = 16000;
    const step = () => {
      if (!this.on || !this.ctx) { e.stop(0.3); this.uteBusy = false; return; }
      const k = (Date.now() - t0) / dur;
      if (k > 1) { e.stop(1.5); this.uteBusy = false; return; }
      if (k >= 0) {
        const s = k * (path.length - 1), i = Math.min(path.length - 2, Math.floor(s)), f = s - i, px = path[i][0] + (path[i + 1][0] - path[i][0]) * f, pz = path[i][1] + (path[i + 1][1] - path[i][1]) * f, p = this.at(px, pz, 450);
        const gear = (k * 3) % 1, rpm = 1100 + gear * 1300, fade = clamp((1 - k) * 4);
        e.set(rpm, 0.7, base * e.put(p.dist, p.pan) * fade, 0.25);
      }
      setTimeout(step, 250);
    };
    setTimeout(step, 6500);
  },
  // A car door shutting: a low thump and a click.
  thunk(dist, pan, t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), out = c.createGain(); this.place(out, dist, pan, this.fx);
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.15); this.env(g, t, 0.12, 0.003, 0.18); o.connect(g).connect(out); o.start(t); o.stop(t + 0.25);
    const s = this.src(this.white, false), f = c.createBiquadFilter(), sg = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 2; this.env(sg, t, 0.04, 0.001, 0.05); s.connect(f).connect(sg).connect(out); s.start(t, R()); s.stop(t + 0.08);
  },

  // ---------- Night insects ----------
  // Field crickets: each one sits somewhere in the grass and chirps three or four quick pulses at a time. The warmer
  // the night, the faster they go (Dolbear's law); below about twelve degrees they fall silent.
  cricketTick(t, mix) {
    const k = mix.crickets; if (k < 0.03) return;
    this.chirpers ||= [];
    const want = Math.round(1 + k * 6 * (1 - Math.min(0.8, Math.max(0, this.far) * 1.6)));
    while (this.chirpers.length < want) {
      const g = this.ctx.createGain(); g.gain.value = 1;
      this.chirpers.push({ g, out: this.place(g, 0.15 + R() * 0.6, R() * 1.8 - 0.9), f: 4300 + R() * 600, ph: R(), pulses: 3 + Math.floor(R() * 2) });
    }
    const rate = clamp((mix.temp - 8) / 7, 0.35, 3.2); // chirps a second
    for (const [i, ch] of this.chirpers.entries()) {
      if (i >= want) continue;
      for (let n = 0; n < rate; n++) {
        const tt = t + 0.05 + (n + ch.ph) / rate + (R() - 0.5) * 0.02; if (R() < 0.12) continue; // they pause now and then
        const o = this.ctx.createOscillator(), g = this.ctx.createGain(), pw = 0.016, gap = 0.032; o.type = 'sine'; o.frequency.value = ch.f; g.gain.value = 0;
        for (let p = 0; p < ch.pulses; p++) { const a = tt + p * gap; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.01 * k, a + 0.003); g.gain.linearRampToValueAtTime(0, a + pw); }
        o.connect(g).connect(ch.g); o.start(tt); o.stop(tt + ch.pulses * gap + 0.02);
      }
    }
  },
  // Re-seat the crickets after a long gap (a new month, a walk) so they don't stay where they were.
  resetCrickets() { for (const ch of this.chirpers || []) try { ch.g.disconnect(); } catch { /* gone */ } this.chirpers = []; },

  // ---------- Rain on the iron ----------
  // The roof drums (a low, hollow body under the hiss), bigger drops ping off the sheets, the gutters run, and
  // when it stops the drips keep falling off the eaves into the tank for a while. On a walk the house is further
  // away, so there's less iron and more of the rain on the ground.
  roofTick(t) {
    const c = this.ctx, k = this.rainK || 0, near = this.walking ? 0.45 : 1;
    if (!this.roofG) {
      const d = this.src(this.brown), f = c.createBiquadFilter(), am = c.createOscillator(), amg = c.createGain(), mod = c.createGain();
      f.type = 'bandpass'; f.frequency.value = 150; f.Q.value = 1.6; am.frequency.value = 0.4; amg.gain.value = 0.35; mod.gain.value = 0.65; am.connect(amg).connect(mod.gain);
      this.roofG = c.createGain(); this.roofG.gain.value = 0; d.connect(f).connect(mod).connect(this.roofG).connect(this.amb); d.start(); am.start();
      const gt = this.src(this.white), gf = c.createBiquadFilter(), gm = c.createOscillator(), gmg = c.createGain(), gmod = c.createGain();
      gf.type = 'bandpass'; gf.frequency.value = 1100; gf.Q.value = 2.5; gm.frequency.value = 3.3; gmg.gain.value = 0.45; gmod.gain.value = 0.55; gm.connect(gmg).connect(gmod.gain);
      this.gutterG = c.createGain(); this.gutterG.gain.value = 0; gt.connect(gf).connect(gmod).connect(this.gutterG); this.place(this.gutterG, 0.12, 0.35); gt.start(); gm.start();
    }
    this.roofG.gain.setTargetAtTime(0.1 * k * near, t, 0.8);
    this.gutterG.gain.setTargetAtTime(k > 0.25 ? 0.03 * Math.min(1, k) * near : 0, t, 1.5);
    if (k > 0.1) { this.wetFor = Math.max(this.wetFor || 0, 6 + k * 20); for (let i = 0, n = Math.floor(k * 6 * near); i < n; i++) this.ping(t + R(), 0.6 * k); }
    // After the rain: drips off the eaves, slowing as they go.
    else if (this.wetFor > 0) { this.wetFor -= 1; const n = R() < this.wetFor / 12 ? 1 + Math.floor(R() * 2) : 0; for (let i = 0; i < n; i++) this.drip(t + R()); }
  },
  // A fat drop on a corrugated sheet: a short metallic ping.
  ping(t, k) {
    const c = this.ctx, f = 1700 + R() * 2200, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o2.frequency.value = f * 2.76; o2.connect(g);
    this.env(g, t, 0.012 * k, 0.001, 0.05 + R() * 0.05); o.connect(g).connect(this.amb); o.start(t); o2.start(t); o.stop(t + 0.15); o2.stop(t + 0.15);
  },
  // A drip into the tank: a little rising "plip".
  drip(t) {
    const c = this.ctx, f = 700 + R() * 500, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.05);
    this.env(g, t, 0.014, 0.002, 0.07); o.connect(g); this.place(g, 0.12, R() * 0.6 - 0.1); o.start(t); o.stop(t + 0.12);
  },

  // ---------- The brigade ----------
  // Fire about: the Yarran siren calls the volunteers in, a long mechanical wail rising and falling from town,
  // far off over the paddocks. A little later a tanker goes up the road, its siren and diesel coming and going.
  brigade() {
    if (!this.on || !this.ctx || this.sirenBusy) return;
    this.sirenBusy = true; setTimeout(() => { this.sirenBusy = false; }, 60000);
    this.music?.duckFor?.(32, 0.4);
    const c = this.ctx, t0 = c.currentTime + 0.3, out = c.createGain(); out.gain.value = 1; this.place(out, 0.9, -0.55, this.fx);
    // The town siren: a rotor's chopped tone, three wails.
    const o = c.createOscillator(), o2 = c.createOscillator(), chop = c.createOscillator(), cg = c.createGain(), am = c.createGain(), lp = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; chop.type = 'triangle'; cg.gain.value = 0.25; am.gain.value = 0.75; lp.type = 'lowpass'; lp.frequency.value = 1800; g.gain.value = 0;
    chop.connect(cg).connect(am.gain); const o2g = c.createGain(); o2g.gain.value = 0.25; o.connect(am); o2.connect(o2g).connect(am); am.connect(lp).connect(g).connect(out);
    let t = t0;
    for (let i = 0; i < 3; i++) {
      const rise = 4.5, hold = 2.5, fall = 5;
      for (const [n, k] of [[o, 1], [o2, 1.5]]) { n.frequency.setValueAtTime(120 * k, t); n.frequency.exponentialRampToValueAtTime(560 * k, t + rise); n.frequency.setValueAtTime(560 * k, t + rise + hold); n.frequency.exponentialRampToValueAtTime(150 * k, t + rise + hold + fall); }
      chop.frequency.setValueAtTime(20, t); chop.frequency.linearRampToValueAtTime(70, t + rise); chop.frequency.setValueAtTime(70, t + rise + hold); chop.frequency.linearRampToValueAtTime(25, t + rise + hold + fall);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + rise); g.gain.setValueAtTime(0.05, t + rise + hold); g.gain.linearRampToValueAtTime(0.0001, t + rise + hold + fall);
      t += rise + hold + fall + 0.8;
    }
    for (const n of [o, o2, chop]) { n.start(t0); n.stop(t + 0.2); }
    // The tanker on the road.
    setTimeout(() => this.tanker(), 21000);
  },
  tanker() {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, e = this.diesel(this.fx, 1, 0), [rx] = SPOTS.road;
    const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), pn = c.createStereoPanner ? c.createStereoPanner() : null, lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'square'; lfo.frequency.value = 0.28; lg.gain.value = 420; lfo.connect(lg).connect(o.frequency); o.frequency.value = 1050; lp.type = 'lowpass'; lp.frequency.value = 2400; g.gain.value = 0;
    let n = o.connect(lp).connect(g); if (pn) n = n.connect(pn); n.connect(this.fx); const send = c.createGain(); send.gain.value = 0.3; n.connect(send).connect(this.air || this.fx);
    o.start(); lfo.start();
    // Up the road from the south, past the gate, and on toward the ridge.
    const t0 = Date.now(), dur = 26000, z0 = 520, z1 = -40;
    const step = () => {
      const k = (Date.now() - t0) / dur;
      if (k > 1 || !this.on || !this.ctx) { g.gain.setTargetAtTime(0, c.currentTime, 0.5); e.stop(1.5); setTimeout(() => { try { o.stop(); lfo.stop(); n.disconnect(); } catch { /* gone */ } }, 2500); return; }
      const z = z0 + (z1 - z0) * k, p = this.at(rx, z, 650), prev = this.at(rx, z - (z1 - z0) / dur * 250, 650);
      // Doppler: higher as it comes, lower once it's past.
      const closing = (prev.dist - p.dist) * 650 / 0.25, dop = clamp(1 + closing / 340 * 0.6, 0.85, 1.15), lvl = 1 / (1 + Math.max(0, p.dist + this.far) * 3), fade = clamp(k * 8) * clamp((1 - k) * 6);
      const t = c.currentTime; o.detune.setTargetAtTime(1200 * Math.log2(dop), t, 0.2); g.gain.setTargetAtTime(0.03 * lvl * fade, t, 0.25); lp.frequency.setTargetAtTime(600 + 3500 * Math.exp(-p.dist * 2), t, 0.25); if (pn) pn.pan.setTargetAtTime(p.pan, t, 0.25);
      e.set(1900 * dop, 0.8, 0.06 * e.put(p.dist, p.pan) * fade, 0.25);
      setTimeout(step, 250);
    };
    step();
  },
};
