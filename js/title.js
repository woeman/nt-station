// The title screen: brand, main menu, the new-enterprise sheet, the almanac and settings.
import { CONCEPTS, CATS } from './data.js';
import { CAST, portraitHtml, esc } from './narrative.js';
import * as Art from './assets.js';
import { settingsHtml } from './settings.js';
import { dateOf } from './saves.js';

const $ = s => document.querySelector(s);

export function sheet(html, { wide = false, onClick, onInput } = {}) {
  const el = document.createElement('div'); el.className = 't-sheet';
  el.innerHTML = `<div class="card paper ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(el);
  const close = () => { el.remove(); removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', key, true);
  el.addEventListener('click', e => { if (e.target === el) return close(); onClick && onClick(e, close, el); });
  if (onInput) el.addEventListener('input', e => onInput(e, el));
  Art.hydrate(el);
  setTimeout(() => (el.querySelector('input[type=text]') || el.querySelector('button'))?.focus({ preventScroll: true }), 30);
  return { el, close };
}

export function almanacHtml(known = {}) {
  const ids = Object.keys(CONCEPTS), n = ids.filter(k => known[k] !== undefined).length;
  let h = `<div class="report-band" style="height:120px"><div class="art" data-art-keys="branding:almanac"><div class="plate" data-mood="harvest"><div class="sun"></div><div class="trees"></div></div></div></div>`;
  h += `<div class="from">For the Barkly Tableland · ${ids.length} entries</div><h1>The Station Almanac</h1><div class="body"><p>Every commerce concept the station will teach you, and the people you will learn it from.${n ? ` Your saved station has met <b>${n}</b> of them.` : ''}</p></div>`;
  h += `<h3>Who's who on the Barkly</h3><div class="cols2" style="column-gap:20px">${Object.entries(CAST).map(([id, c]) => `<div class="person" style="grid-template-columns:48px minmax(0,1fr)">${portraitHtml(id, { size: 48, cls: 'mini' })}<div><div class="role">${esc(c.role)}</div><div class="t">${esc(c.name)}</div><div class="s">${esc(c.blurb)}</div></div></div>`).join('')}</div>`;
  h += `<h3>Concepts</h3><div class="alm-book">`;
  for (const cat of CATS) {
    h += `<h4>${esc(cat)}</h4>`;
    for (const id of ids.filter(k => CONCEPTS[k][0] === cat)) { const [, t, d] = CONCEPTS[id]; h += `<div class="entry"><b>${esc(t)}</b><span>${esc(d)}</span></div>`; }
  }
  h += `</div><div class="btns" style="margin-top:16px"><button class="btn primary" data-close>Close</button></div>`;
  return h;
}

export function newEnterpriseHtml(name) {
  return `<div class="from">A new enterprise</div><h1>Name the station</h1><div class="body"><p>You've taken over an 8,400 square kilometre cattle station on the Barkly Tableland in the Northern Territory, with about 24,000 Brahman cattle, a mortgage and six years to prove it can pay its way.</p><p>Muster, sell and breed. Put down bores, look after the grass, then learn to hedge, borrow, insure, hire and read your own balance sheet. All your rain comes in one wet season a year, and some years it does not come.</p></div>
    <label class="fld" style="margin:0 0 6px">The name on the gate</label><input type="text" id="nameIn" maxlength="24" value="${esc(name)}" autocomplete="off" aria-label="Station name">
    <div class="btns" style="margin-top:16px"><button class="btn primary" data-start style="min-height:46px;padding:0 22px">Take on the station</button><button class="btn" data-close>Not yet</button></div>`;
}

export { settingsHtml };

// Reset progress. From inside a station it deletes that station (and its earlier months) only; from the title it deletes
// every saved station. Settings are separate and kept unless asked.
export function resetHtml(sums = [], one = false) {
  const named = sums.length ? ` (${sums.map(x => `<b>${esc(x)}</b>`).join(', ')})` : '';
  const what = one ? `This deletes this station${named} and its earlier months: the story so far, the books, the tutorial and everything the almanac has noted. Your other saved stations stay.`
    : `This deletes ${sums.length > 1 ? `all ${sums.length} saved stations` : 'your saved station'}${named}, with their earlier months: the story so far, the books, the tutorial and everything the almanac has noted.`;
  return `<div class="from">Reset progress</div><h1>${one ? 'Delete this station?' : 'Start from scratch?'}</h1><div class="body"><p>${what} It can't be undone.</p><p>Your settings stay as they are${one ? '.' : ', unless you tick the box below.'}</p></div>
    ${one ? '' : '<label class="t-check"><input type="checkbox" id="resetAll"> Also put settings, graphics and sound back to their defaults</label>'}
    <div class="btns" style="margin-top:16px"><button class="btn danger" data-reset style="min-height:46px;padding:0 22px">${one ? 'Delete this station' : 'Delete my progress'}</button><button class="btn primary" data-close>Keep my station</button></div>`;
}

const ago = at => { const m = Math.round((Date.now() - at) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
const yearOf = S => S.saga ? `Story, year ${1 + Math.floor(S.t / 12)}` : `Year ${Math.min(6, 1 + Math.floor(S.t / 12))} of 6`;

// The load screen: every slot, each with its earlier months (the monthly autosaves) and a two-step delete.
export function slotsHtml(slots, current) {
  const card = s => {
    const head = `<div class="slot-n">Slot ${s.n}${s.n === current ? ' · last played' : ''}</div>`;
    const earlier = s.autos.length ? `<div class="slot-earlier hidden" id="earlier${s.n}"><div class="slot-note">Saved at the start of each month. Going back keeps the station as it is now in this list too, so it can be undone.</div>${s.autos.map(a => `<button class="slot-auto" data-slot="${s.n}" data-do="restore" data-key="${esc(a.key)}"><b>${esc(dateOf(a.t))}</b><span>${ago(a.at)}</span></button>`).join('')}</div>` : '';
    const del = `<div class="slot-del hidden" id="del${s.n}"><span>Delete this station and its earlier months? It can't be undone.</span><button class="btn danger" data-slot="${s.n}" data-do="sure">Delete</button><button class="btn" data-slot="${s.n}" data-do="keep">Keep it</button></div>`;
    const more = s.autos.length ? `<button class="btn" data-slot="${s.n}" data-do="earlier" aria-expanded="false">Earlier months (${s.autos.length})</button>` : '';
    if (!s.S && !s.damaged && !s.autos.length) return `<div class="slot empty">${head}<div class="slot-t">Empty</div><div class="slot-s">A new station will go here.</div></div>`;
    if (!s.S) return `<div class="slot damaged">${head}<div class="slot-t">This save couldn't be read</div><div class="slot-s">${s.autos.length ? 'An earlier month is still safe.' : 'Nothing earlier was kept.'}</div>
      <div class="slot-btns">${s.autos.length ? `<button class="btn primary" data-slot="${s.n}" data-do="restore" data-key="${esc(s.autos[0].key)}">Restore ${esc(dateOf(s.autos[0].t))}</button>` : ''}${more}<button class="btn" data-slot="${s.n}" data-do="delete">Delete</button></div>${earlier}${del}</div>`;
    return `<div class="slot">${head}<div class="slot-t">${esc(s.S.farmName)}</div><div class="slot-s">${esc(dateOf(s.S.t))} · ${esc(yearOf(s.S))}${s.S.over ? ' · finished' : ''}</div>
      <div class="slot-btns"><button class="btn primary" data-slot="${s.n}" data-do="play">Play</button>${more}<button class="btn" data-slot="${s.n}" data-do="delete">Delete</button></div>${earlier}${del}</div>`;
  };
  return `<div class="from">Saved stations</div><h1>Load a station</h1><div class="body"><p>Up to ${slots.length} stations can be kept. Each one saves as you play, and the start of its last few months is kept in case you want to go back.</p></div>
    <div class="slots">${slots.map(card).join('')}</div>
    <div class="btns" style="margin-top:16px"><button class="btn" data-close>Back</button></div>`;
}

// Every slot is full: pick which station a new one replaces. The Replace button then names that station.
export function pickSlotHtml(slots) {
  return `<div class="from">A fresh start</div><h1>Which station makes way?</h1><div class="body"><p>All ${slots.length} save slots are full. Pick the station the new one replaces. That station and its earlier months will be deleted.</p></div>
    <div class="slots pick">${slots.map(s => `<button class="slot" data-pick="${s.n}" data-name="${esc(s.S ? s.S.farmName : `slot ${s.n}`)}" aria-pressed="false"><div class="slot-n">Slot ${s.n}</div><div class="slot-t">${esc(s.S ? s.S.farmName : 'Unreadable save')}</div><div class="slot-s">${s.S ? `${esc(dateOf(s.S.t))} · ${esc(yearOf(s.S))}` : ''}</div></button>`).join('')}</div>
    <div class="btns" style="margin-top:16px"><button class="btn danger" data-go disabled style="min-height:46px;padding:0 22px">Pick a station</button><button class="btn primary" data-close>Not yet</button></div>`;
}

// A slot that won't read is never deleted on its own: offer its newest earlier month instead.
export function damagedHtml(back) {
  return `<div class="from">Saved station</div><h1>That save couldn't be read</h1><div class="body"><p>${back ? `It hasn't been deleted. The game kept the start of earlier months, and the newest is <b>${esc(back.sum || '')}</b>.` : "It hasn't been deleted, but no earlier month was kept for it. You can delete it from Load a Station."}</p></div>
    <div class="btns" style="margin-top:16px">${back ? '<button class="btn primary" data-go style="min-height:46px;padding:0 22px">Go back to that month</button>' : ''}<button class="btn" data-close>Not now</button></div>`;
}
