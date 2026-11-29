// Accessibility: shapes for paddock states (so nothing depends on colour alone), a colour-blind-safe palette,
// keyboard navigation (focus kept inside open dialogs and given back after, arrow keys along the dock, camera
// keys, a few letter shortcuts) and the plumbing the settings need. Presentation only: it never touches the
// game's numbers.
import { settings } from './settings.js';

const $ = s => document.querySelector(s);

// ---------- Paddock states: a shape for each, and colours that hold up for colour-blind players ----------
// Okabe and Ito's palette, picked so every pair differs in lightness as well as hue.
const CB = { wheat: '#E69F00', barley: '#F0E442', canola: '#56B4E9', sorghum: '#D55E00', pasture: '#009E73', stubble: '#C9BFA9', fallow: '#8C7F6B', neighbour: '#7B7F86' };
export const cbOn = () => settings.get('colours') === 'cb';
// The key for a paddock's state: the crop's id, 'sow-<crop>' while it goes in, 'pasture', 'sow-pasture',
// 'stubble', 'fallow' or 'neighbour'. Colour is the interface's usual colour for that state.
export function stateColour(key, colour) { if (!cbOn()) return colour; const k = key.replace(/^sow-/, ''); return CB[k] || colour; }
// The shape, as SVG markup inside a 12-unit box. Crops are filled; the same shape hollow means it is being sown.
function shapeBody(key, c) {
  const sow = key.startsWith('sow-'), k = key.replace(/^sow-/, ''), fill = sow ? 'none' : c, sw = sow ? 1.6 : 1, st = sow ? c : 'rgba(20,18,14,.55)';
  const a = `fill="${fill}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"`;
  switch (k) {
    case 'wheat': return `<circle cx="6" cy="6" r="4.6" ${a}/>`;
    case 'barley': return `<path d="M6 1.2L10.9 10.4H1.1Z" ${a}/>`;
    case 'canola': return `<path d="M6 .9L11.1 6 6 11.1 .9 6Z" ${a}/>`;
    case 'sorghum': return `<rect x="1.6" y="1.6" width="8.8" height="8.8" ${a}/>`;
    case 'pasture': return `<path d="M2.2 10.5L3.6 4M6 10.5V2.2M9.8 10.5L8.4 4" fill="none" stroke="${c}" stroke-width="${sow ? 1.3 : 1.9}" stroke-linecap="round"${sow ? ' stroke-dasharray="1.6 1.4"' : ''}/>`;
    case 'stubble': return `<path d="M2 10L5 2M6 10L9 2M10 10l1-3" fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'fallow': return `<circle cx="6" cy="6" r="4.2" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="6" cy="6" r="1.2" fill="${c}"/>`;
    default: return `<rect x="1.8" y="1.8" width="8.4" height="8.4" fill="none" stroke="${c}" stroke-width="1.4" stroke-dasharray="2 1.6"/>`;
  }
}
export function glyph(key, colour, size = 11) { return `<svg class="st-g" viewBox="0 0 12 12" width="${size}" height="${size}" aria-hidden="true" focusable="false">${shapeBody(key, colour)}</svg>`; }
export function glyphSvg(key, colour, x, y, s = 9) { return `<g transform="translate(${(x - s / 2).toFixed(1)} ${(y - s / 2).toFixed(1)}) scale(${(s / 12).toFixed(3)})" aria-hidden="true">${shapeBody(key, colour)}</g>`; }
// The legend for the Paddocks record, so the shapes are learnable.
export function legendHtml(CROPS, base) {
  const items = [...Object.keys(CROPS).map(k => [k, CROPS[k].name]), ['sow-wheat', 'Being sown'], ['pasture', 'Pasture'], ['stubble', 'Stubble'], ['fallow', 'Fallow'], ['neighbour', 'Neighbour']];
  return `<div class="st-legend" aria-label="Map key">${items.map(([k, l]) => `<span>${glyph(k, stateColour(k, base(k)), 12)}${l}</span>`).join('')}</div>`;
}

// ---------- Keyboard ----------
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';
const visible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
// The dialog on top, if any: a title-style sheet, then a conversation or event, then the game's modal card.
export function topDialog() {
  const sheets = document.querySelectorAll('.t-sheet'); if (sheets.length) return sheets[sheets.length - 1];
  const enc = $('#encounter'); if (enc && !enc.classList.contains('hidden')) return enc;
  const m = $('#modal'); if (m && !m.classList.contains('hidden')) return m;
  return null;
}
export const typing = e => e.target.matches?.('input, textarea, select, [contenteditable]');

export function installKeys({ world, ui, isTitle, howTo, menu }) {
  // Tab and Shift+Tab stay inside the open dialog.
  addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const d = topDialog(); if (!d) return;
    const f = [...d.querySelectorAll(FOCUSABLE)].filter(visible); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }, true);

  // Give focus back where it was when a dialog closes, rather than dropping it on the page.
  let opener = null, wasOpen = null;
  addEventListener('focusin', e => { const d = topDialog(); if (!d || !d.contains(e.target)) opener = e.target; }, true);
  const watch = () => {
    const d = topDialog();
    if (wasOpen && !d && (document.activeElement === document.body || !document.activeElement || !document.activeElement.isConnected)) {
      if (opener && opener.isConnected && visible(opener) && !opener.disabled) opener.focus({ preventScroll: true });
    }
    wasOpen = d;
  };
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: false, attributes: true, attributeFilter: ['class'] });
  for (const id of ['#modal', '#encounter', '#drawer']) { const el = $(id); if (el) new MutationObserver(watch).observe(el, { attributes: true, attributeFilter: ['class'] }); }

  // The drawer: opened from the keyboard, focus goes to its heading; closed with Esc, it goes back to the dock.
  const dTitle = $('#dTitle'); if (dTitle) dTitle.tabIndex = -1;
  document.addEventListener('click', e => {
    const b = e.target.closest('#dock [data-act="tab"], #todo [data-act="task"], #goal [data-goal="go"], .pl[data-act="pad"]');
    if (!b || e.detail !== 0) return; // only keyboard presses report detail 0
    setTimeout(() => { if (!$('#drawer').classList.contains('closed')) dTitle?.focus({ preventScroll: true }); }, 60);
  });

  addEventListener('keydown', e => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const dlg = topDialog(), title = isTitle(), busy = document.body.classList.contains('walking') || document.body.classList.contains('observing') || ui.busy;
    // Esc in the drawer: close it and return to the button that opened it.
    if (e.key === 'Escape' && !dlg && $('#drawer').contains(document.activeElement)) {
      const tab = ui.tab; setTimeout(() => $(`#dock [data-id="${tab}"]`)?.focus({ preventScroll: true }), 0); return;
    }
    // Arrow keys along the dock.
    if (e.target.closest?.('#dock') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      const bs = [...document.querySelectorAll('#dock button')].filter(visible), i = bs.indexOf(e.target.closest('button'));
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length;
      e.preventDefault(); bs[j]?.focus(); return;
    }
    if (dlg || title) return;
    // Letter shortcuts.
    const k = e.key.toLowerCase();
    if (!busy && (k === 'h' || k === '?')) { e.preventDefault(); howTo(); return; }
    if (!busy && k === 'm') { e.preventDefault(); menu(); return; }
    if (!busy && k === 'p') { e.preventDefault(); ui.openTab('paddocks'); return; }
    if (!busy && k === 's') { e.preventDefault(); ui.openTab('flock'); return; }
    // Camera keys, when nothing in the interface has focus.
    const free = document.activeElement === document.body || document.activeElement === $('#scene') || !document.activeElement;
    if (!free || world.walkState || world.flyAnim) return;
    const ctl = world.controls, cam = world.camera, off = cam.position.clone().sub(ctl.target);
    let did = true;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const a = (e.key === 'ArrowLeft' ? -1 : 1) * 0.12, x = off.x, z = off.z; off.x = x * Math.cos(a) - z * Math.sin(a); off.z = x * Math.sin(a) + z * Math.cos(a); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const r = off.length(), pol = Math.acos(Math.max(-1, Math.min(1, off.y / r))), np = Math.max(ctl.minPolarAngle, Math.min(ctl.maxPolarAngle, pol + (e.key === 'ArrowUp' ? -0.08 : 0.08)));
      const h = Math.hypot(off.x, off.z) || 1, s = Math.sin(np) * r / h; off.x *= s; off.z *= s; off.y = Math.cos(np) * r;
    }
    else if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') { const r = off.length(), nr = Math.max(ctl.minDistance, Math.min(ctl.maxDistance, r * (e.key === '-' || e.key === '_' ? 1.15 : 0.87))); off.multiplyScalar(nr / r); }
    else did = false;
    if (did) { e.preventDefault(); world.orbit = false; world.focusAnim = null; cam.position.copy(ctl.target).add(off); ctl.update(); }
  });
}
