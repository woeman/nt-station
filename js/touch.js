// Phones and tablets. Presentation and input only: nothing here touches the simulation.
//   - Marks the page: body.touch on a touch screen, body.phone on a small one, body.short on a phone on its side.
//   - Keeps --hud-b (the bottom of the top bar) and --coach-b (the bottom of Gran's panel) up to date, so the
//     coach panel and the records sheet can sit under the bar on a small screen without covering it.
//   - Sound: wakes the sound and music on the first tap anywhere (browsers only allow sound after one), and
//     again after the phone has been away (a call, the lock screen, another app). On a touch screen the
//     sound rests while the game is in the background, so it doesn't play on in a pocket.
//   - The dock scrolls sideways on a narrow phone; its fade-out edge goes once the end is reached.
const $ = s => document.querySelector(s);

export function isTouch() { return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 1 && !matchMedia('(pointer: fine)').matches; }
export function isPhone() { return isTouch() && Math.min(innerWidth, innerHeight) < 600; }

export function installTouch({ sound, wantSound }) {
  const root = document.documentElement, body = document.body;
  const classes = () => {
    body.classList.toggle('touch', isTouch());
    body.classList.toggle('phone', isPhone());
    body.classList.toggle('short', innerHeight <= 500);
  };
  classes(); addEventListener('resize', classes); addEventListener('orientationchange', () => setTimeout(classes, 200));

  // Where the top bar and Gran's panel end, for the layout of the panels under them.
  const hud = $('#hud'), coach = $('#coach');
  const measure = () => {
    const h = hud && !hud.classList.contains('hidden') ? hud.getBoundingClientRect() : null;
    root.style.setProperty('--hud-b', Math.round(h && h.height ? h.bottom : 0) + 'px');
    const r = $('#hudR')?.getBoundingClientRect();
    root.style.setProperty('--hudr-b', Math.round(h && h.height && r ? r.bottom : 0) + 'px');
    const c = coach && !coach.classList.contains('hidden') ? coach.getBoundingClientRect() : null;
    root.style.setProperty('--coach-b', Math.round(c && c.height ? c.bottom : 0) + 'px');
  };
  if (window.ResizeObserver) { const ro = new ResizeObserver(measure); hud && ro.observe(hud); coach && ro.observe(coach); }
  // The panels also come and go by class (hidden), which a resize observer doesn't always see.
  if (window.MutationObserver) { const mo = new MutationObserver(measure); for (const el of [hud, coach]) if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'] }); }
  addEventListener('resize', measure); measure();

  // Sound: a tap is what lets a phone browser play anything. Pointer up and touch end count as a tap on every
  // browser (pointer down doesn't, on Safari and Chrome for Android).
  const wake = () => {
    if (!wantSound()) return;
    const c = sound.ctx;
    if (c && c.state !== 'running' && sound.on) c.resume().catch(() => {});
    if (sound.on || sound.music.titleMode) sound.music.unlock();
  };
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, wake, { capture: true, passive: true });
  // Away and back: rest the sound while hidden on a touch screen, and bring it back on return.
  let paused = false;
  document.addEventListener('visibilitychange', () => {
    const c = sound.ctx, m = sound.music;
    if (document.hidden) {
      if (!isTouch()) return;
      paused = true;
      if (c && c.state === 'running') c.suspend().catch(() => {});
      m.pause();
    } else if (paused || (c && c.state !== 'running')) {
      paused = false;
      if (c && sound.on && wantSound()) c.resume().catch(() => {});
      if (m.paused) m.resume();
    }
  });

  // The dock's fade at the right edge says there are more records to scroll to; it goes at the end.
  const dock = $('#dock');
  if (dock) {
    const edge = () => dock.classList.toggle('at-end', dock.scrollLeft + dock.clientWidth >= dock.scrollWidth - 4);
    dock.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); setTimeout(edge, 500);
  }

  // Safari's own pinch-to-zoom on the interface would leave the page zoomed with no way back mid-game; the farm
  // has its own pinch (and the text size setting makes the interface bigger).
  document.addEventListener('gesturestart', e => { if (!e.target.closest?.('.dbody, .dossier, .card')) e.preventDefault(); });
}
