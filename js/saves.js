// Save slots. Three farms can be kept at once (story or classic, in any mix). Each slot holds the farm as it is
// now, plus an autosave taken at the start of every month, of which the last few are kept so a bad month, a
// crash mid-month or a damaged save never costs the whole farm.
//
// Storage (localStorage, all plain game.S JSON, so a slot reads exactly like the old single save):
//   kurrajong-slot-<n>            the farm in slot n (1..SLOTS)
//   kurrajong-auto-<n>-<at>       an autosave of slot n, taken at time <at> (ms)
//   kurrajong-saves               { v: 1, last: n } — the slot played most recently
// The old single save (kurrajong-save-v1) moves into slot 1 the first time this runs, and is only removed
// once slot 1 reads back identically.
export const SLOTS = 3, HISTORY = 3;
export const LEGACY = 'kurrajong-save-v1';
const INDEX = 'kurrajong-saves';
const slotKey = n => `kurrajong-slot-${n}`;
const AUTO = /^kurrajong-auto-(\d+)-(\d+)$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Storage can be missing (private windows) or full, so every call is guarded. set() reports whether it worked.
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
const get = k => { try { return ls()?.getItem(k) ?? null; } catch { return null; } };
const del = k => { try { ls()?.removeItem(k); } catch { /* storage unavailable */ } };
const put = (k, v) => { try { const s = ls(); if (!s) return false; s.setItem(k, v); return true; } catch { return false; } };
const keys = () => { const s = ls(), out = []; try { for (let i = 0; i < (s?.length || 0); i++) out.push(s.key(i)); } catch { /* none */ } return out; };

export const valid = S => !!S && typeof S === 'object' && [1, 2].includes(S.v) && Number.isFinite(S.t) && !!S.farmName;
const parse = raw => { if (!raw) return null; try { const S = JSON.parse(raw); return valid(S) ? S : undefined; } catch { return undefined; } };

export function dateOf(t) { const m = (2 + t) % 12, y = 2027 + Math.floor((2 + t) / 12); return `${MONTHS[m]} ${y}`; }
export function summary(S) { return valid(S) ? `${S.saga ? 'Story: ' : ''}${S.farmName}, ${dateOf(S.t)}` : null; }

function index() { try { const x = JSON.parse(get(INDEX) || '{}'); return x && typeof x === 'object' ? x : {}; } catch { return {}; } }
export function last() { const n = +index().last; return n >= 1 && n <= SLOTS ? n : null; }
export function setLast(n) { put(INDEX, JSON.stringify({ ...index(), v: 1, last: n })); }

// Autosaves of slot n, newest first: [{ key, at }].
function autosOf(n) {
  return keys().map(k => AUTO.exec(k || '')).filter(m => m && +m[1] === n).map(m => ({ key: m[0], at: +m[2] })).sort((a, b) => b.at - a.at);
}

// Move the old single save into slot 1. Safe to call every boot.
export function migrate() {
  const old = get(LEGACY); if (old === null) return false;
  if (get(slotKey(1)) !== null) {
    // Slot 1 is taken (shouldn't happen, but never overwrite a farm): use the first free slot, else keep it as an autosave.
    const free = firstFree();
    if (free) { if (put(slotKey(free), old) && get(slotKey(free)) === old) del(LEGACY); return true; }
    if (put(`kurrajong-auto-1-${Date.now()}`, old)) del(LEGACY);
    return true;
  }
  if (put(slotKey(1), old) && get(slotKey(1)) === old) { del(LEGACY); if (!last()) setLast(1); }
  return true;
}

// slot n: { n, S, sum, damaged, autos: [{ key, at, t, sum }] }. S is null for an empty slot.
export function read(n) {
  const raw = get(slotKey(n)), S = parse(raw);
  const autos = autosOf(n).map(a => { const A = parse(get(a.key)); return A ? { ...a, t: A.t, sum: summary(A) } : null; }).filter(Boolean);
  return { n, S: S || null, sum: summary(S), damaged: raw !== null && !S, autos };
}
export function list() { return Array.from({ length: SLOTS }, (_, i) => read(i + 1)); }
// A slot is free only when it holds nothing at all, not even earlier months of a damaged farm.
export function firstFree() { for (let n = 1; n <= SLOTS; n++) if (get(slotKey(n)) === null && !autosOf(n).length) return n; return null; }
export function any() { return list().some(s => s.S || s.autos.length || s.damaged); }
export function readAuto(key) { return parse(get(key)) || null; }

// Write with one retry: if storage is full, drop the oldest autosaves (never a slot) until it fits.
function write(k, v) {
  if (put(k, v)) return true;
  const all = keys().map(x => AUTO.exec(x || '')).filter(Boolean).map(m => ({ key: m[0], n: +m[1], at: +m[2] })).sort((a, b) => a.at - b.at);
  // Keep each slot's newest autosave to the last; spend the older ones first.
  const newest = new Set(Array.from({ length: SLOTS }, (_, i) => autosOf(i + 1)[0]?.key).filter(Boolean));
  const order = [...all.filter(a => !newest.has(a.key)), ...all.filter(a => newest.has(a.key))];
  for (const a of order) { if (a.key === k) continue; del(a.key); if (put(k, v)) return true; }
  return false;
}

export function save(n, S) { return write(slotKey(n), JSON.stringify(S)); }

// The month's autosave: one per month of play (taking it again for the same month just refreshes it), last HISTORY kept.
export function autosave(n, S, now = Date.now()) {
  const json = JSON.stringify(S);
  const same = autosOf(n).find(a => readAuto(a.key)?.t === S.t);
  if (same) del(same.key);
  const ok = write(`kurrajong-auto-${n}-${now}`, json);
  autosOf(n).slice(HISTORY).forEach(a => del(a.key));
  return ok;
}

export function remove(n) { del(slotKey(n)); autosOf(n).forEach(a => del(a.key)); if (last() === n) setLast(null); }
export function removeAll() { for (let n = 1; n <= SLOTS; n++) remove(n); del(LEGACY); del(INDEX); }

// The farm to offer on "Continue": the slot played last, else any filled slot.
export function current() { const l = last(); if (l && read(l).S) return l; return list().find(s => s.S)?.n ?? null; }

// When a slot is damaged, its newest readable autosave is the way back.
export function newestAuto(n) { return read(n).autos[0] || null; }
