// Observation mode: the interface steps aside and the farm is shown through a set of composed shots.
// C or the Observe button enters; Esc, C or Return leaves at once. The camera is free between shots.
const $ = s => document.querySelector(s);

// [label, camera position, look target, time of day (null keeps it), caption]
const SHOTS = {
  wide: ['The run', [330, 120, 360], [0, 0, 0], null, 'Fourteen hundred hectares of the Yarran Valley'],
  homestead: ['Homestead', [-46, 14, 62], [-8, 4, 10], null, 'Weatherboard, iron and a deep verandah'],
  sheds: ['Sheds and silos', [78, 16, -48], [30, 6, 6], null, 'The working heart of the place'],
  paddocks: ['Paddocks', [-280, 38, 120], [-110, 0, 10], null, 'Creek Flat and Back Paddock'],
  flock: ['The flock', [-60, 18, -230], [-120, 0, -110], null, 'Merino ewes on Top Hill'],
  creek: ['Creek line', [-150, 14, 250], [-190, 0, 150], null, 'River red gums along the creek'],
  dam: ['House dam', [6, 10, -48], [-24, 0, -16], null, 'Windmill, trough and dam'],
  sky: ['Weather', [120, 8, 330], [0, 60, -200], null, 'Watching the sky'],
  dawn: ['Sunrise', [-260, 26, 280], [40, 10, -60], 6.55, 'First light over the valley'],
  dusk: ['Sunset', [260, 30, -140], [-60, 8, 80], 17.55, 'Last light on the paddocks'],
  night: ['Night', [160, 70, 220], [0, 0, 0], 22.5, 'The Milky Way over the farm'],
};
const ORDER = ['wide', 'homestead', 'sheds', 'paddocks', 'flock', 'creek', 'dam', 'sky', 'dawn', 'dusk', 'night'];

export class Observer {
  constructor(world, { canEnter = () => true, onEnter, onExit } = {}) {
    this.w = world; this.on = false; this.auto = false; this.canEnter = canEnter; this.onEnter = onEnter; this.onExit = onExit;
    this.bar = $('#observe'); this.cap = $('#shotTitle');
    this.bar.innerHTML = ORDER.map(k => `<button data-shot="${k}" aria-pressed="false">${SHOTS[k][0]}</button>`).join('') + '<span class="sep"></span><button data-obs="auto" aria-pressed="false">Auto tour</button><button data-obs="free">Free camera</button><span class="sep"></span><button data-obs="exit" class="exit">Return · Esc</button>';
    this.bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.shot) { this.stopAuto(); this.shot(b.dataset.shot); } else if (b.dataset.obs === 'auto') this.auto ? this.stopAuto() : this.startAuto(); else if (b.dataset.obs === 'free') { this.stopAuto(); this.mark(null); this.caption(null); } else if (b.dataset.obs === 'exit') this.exit(); });
    $('#observeBtn').addEventListener('click', () => this.toggle());
    addEventListener('keydown', e => {
      if (e.target.matches?.('input, textarea, select')) return;
      if (e.key === 'c' || e.key === 'C') { if (this.on) this.exit(); else if (this.canEnter()) this.enter(); }
      else if (this.on && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); this.exit(); }
      else if (this.on && /^[1-9]$/.test(e.key)) { this.stopAuto(); this.shot(ORDER[+e.key - 1]); }
    }, true);
    let idle; const wake = () => { if (!this.on) return; this.bar.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => this.on && this.bar.classList.add('idle'), 2600); };
    addEventListener('pointermove', wake); addEventListener('pointerdown', () => { if (this.on && this.auto) this.stopAuto(); wake(); });
    this.wake = wake;
  }
  toggle() { this.on ? this.exit() : this.canEnter() && this.enter(); }
  enter() {
    if (this.on) return; this.on = true;
    this.saved = { pos: this.w.camera.position.clone(), target: this.w.controls.target.clone(), tod: this.w.tod };
    document.body.classList.add('observing'); this.bar.classList.remove('hidden'); this.cap.classList.remove('hidden');
    this.w.observe = true; this.onEnter && this.onEnter(); this.wake();
    this.shot('wide');
  }
  exit() {
    if (!this.on) return; this.on = false; this.stopAuto();
    document.body.classList.remove('observing'); this.bar.classList.add('hidden'); this.caption(null); this.cap.classList.add('hidden');
    this.w.observe = false;
    if (this.saved) { this.w.setTime(this.saved.tod); this.w.flyTo(this.saved.pos, this.saved.target, this.w.reduced ? 0 : 0.9); }
    this.onExit && this.onExit();
  }
  mark(k) { this.bar.querySelectorAll('[data-shot]').forEach(b => b.setAttribute('aria-pressed', b.dataset.shot === k)); }
  caption(k) {
    clearTimeout(this.capT);
    if (!k) { this.cap.classList.add('out'); return; }
    const s = SHOTS[k]; this.cap.querySelector('b').textContent = s[0]; this.cap.querySelector('span').textContent = s[4];
    this.cap.classList.remove('out'); this.capT = setTimeout(() => this.cap.classList.add('out'), 4200);
  }
  shot(k) {
    const s = SHOTS[k]; if (!s) return;
    this.mark(k); this.caption(k);
    this.w.flyTo(s[1], s[2], this.w.reduced ? 0 : 3.2, { slow: true });
    this.w.setTime(s[3] ?? this.saved?.tod ?? 16.2);
  }
  startAuto() {
    this.auto = true; this.bar.querySelector('[data-obs="auto"]').setAttribute('aria-pressed', 'true');
    let i = Math.max(0, ORDER.indexOf(this.bar.querySelector('[data-shot][aria-pressed="true"]')?.dataset.shot || 'wide'));
    const step = () => { if (!this.auto) return; i = (i + 1) % (ORDER.length - 1); this.shot(ORDER[i]); this.autoT = setTimeout(step, 9000); };
    this.autoT = setTimeout(step, 400);
  }
  stopAuto() { this.auto = false; clearTimeout(this.autoT); const b = this.bar.querySelector('[data-obs="auto"]'); b && b.setAttribute('aria-pressed', 'false'); }
}
