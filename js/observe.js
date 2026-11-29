// Observation mode: the interface steps aside and the station is shown through a set of composed shots.
// C or the Observe button enters; Esc, C or Return leaves at once. The camera is free between shots.
const $ = s => document.querySelector(s);

// [label, camera position, look target, time of day (null keeps it), caption]
const SHOTS = {
  wide: ['The run', [330, 120, 360], [0, 0, 0], null, 'Bullwaddy Station, on the Barkly Tableland'],
  homestead: ['Homestead', [70, 16, 78], [14, 4, 14], null, 'A long, low house under iron, with shade on every side'],
  yards: ['Yards', [78, 14, 44], [30, 2, 12], null, 'Steel yards and the loading ramp'],
  strip: ['Airstrip', [22, 20, 214], [-28, 2, 112], null, 'The strip, the windsock and the road out'],
  downs: ['Downs', [250, 34, 110], [115, 0, 19], null, 'Mitchell grass on Brolga Plain'],
  mob: ['The mob', [60, 16, -40], [9, 0, -112], null, 'Brahman breeders at Number 7 Bore'],
  bore: ['A bore', [-150, 12, -92], [-121, 3, -128], null, 'Pump, tank and trough: the grass is only worth what the water reaches'],
  creek: ['Creek', [-110, 16, 70], [-190, 0, 20], null, 'Coolibahs along the channels'],
  nest: ['Turkey nest', [-78, 18, 192], [-118, 2, 150], null, 'An earth tank holding water for the dry'],
  sky: ['Weather', [120, 8, 330], [0, 60, -200], null, 'Watching the sky'],
  dawn: ['Sunrise', [-260, 26, 280], [40, 10, -60], 6.55, 'First light on the downs'],
  dusk: ['Sunset', [260, 30, -140], [-60, 8, 80], 17.9, 'Last light, and the dust settling'],
  night: ['Night', [160, 70, 220], [0, 0, 0], 22.5, 'The Milky Way over the station'],
};
const ORDER = ['wide', 'homestead', 'yards', 'strip', 'downs', 'mob', 'bore', 'creek', 'nest', 'sky', 'dawn', 'dusk', 'night'];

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
