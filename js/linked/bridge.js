// The browser half of a linked station: how the game page talks to the OzBot hub when the hub opens it in a frame
// with ?linked=1. Without that in the address this file does nothing, and the game is the standalone game.
//
//   page -> hub   { kd: 'ready' }                      the page has loaded and wants its station
//                 { kd: 'month-request' }              the player pressed "Finish the month"
//                 { kd: 'month-done', state, report }  the month has been played and its cards answered
//                 { kd: 'state', state }               the player changed something (orders, sales)
//                 { kd: 'exit' }                       "Back to the map"
//   hub -> page   { oz: 'init', state }                the station to play (a linked save)
//                 { oz: 'month', economy }             go ahead, with the economy for the month
//                 { oz: 'blocked', reason }            not yet: a decision is owed on the map
import { loadStation, LINK_VERSION } from './adapter.js';

const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const on = params.has('linked') && typeof window !== 'undefined' && window.parent !== window;

let waiting = null, granted = null, stateTimer = null, onInit = null;
const send = msg => { try { window.parent.postMessage({ ...msg, link: LINK_VERSION }, '*'); } catch (e) { console.warn('hub link', e); } };
const plain = S => JSON.parse(JSON.stringify(S));

if (on) {
  document.documentElement.classList.add('kd-linked');
  window.addEventListener('message', e => {
    if (e.source !== window.parent) return;
    const d = e.data; if (!d || typeof d !== 'object' || !d.oz) return;
    if (d.oz === 'init' && onInit) { const f = onInit; onInit = null; f(d.state); }
    else if (d.oz === 'month' && waiting) { const w = waiting; waiting = null; w({ ok: true, economy: d.economy }); }
    else if (d.oz === 'blocked' && waiting) { const w = waiting; waiting = null; w({ ok: false, reason: d.reason }); }
  });
}

/** Ask the hub for the station to play. Resolves with a LinkedGame. */
export function fetchFarm() {
  return new Promise(res => { onInit = S => res(loadStation(S)); send({ kd: 'ready' }); });
}
/** Has the hub already cleared this month? */
export const cleared = game => granted === game.nextDate;
/** Ask the hub whether the month can run. Resolves true once the economy for the month is in the game. */
export function requestMonth(game, ui) {
  if (waiting) return Promise.resolve(false);
  return new Promise(res => {
    waiting = r => {
      if (r.ok) { try { game.setEconomy(r.economy); granted = game.nextDate; res(true); } catch (e) { console.warn(e); ui.toast('The station and the map are out of step. Go back to the map and open the station again.', true); res(false); } }
      else { ui.toast(r.reason || 'A decision is waiting for you on the map first.', true); res(false); }
    };
    send({ kd: 'month-request', date: game.nextDate });
  });
}
/** The month is over (cards answered): hand the station and its report back. */
export function monthDone(game, R) { granted = null; clearTimeout(stateTimer); send({ kd: 'month-done', state: plain(game.S), report: R.link }); }
// Between the month being played and its cards being answered the station is a month ahead of the map. Nothing is
// sent in that gap: the hand-back in monthDone carries the finished month.
const midMonth = game => granted !== null && game.nextDate !== granted;
/** Something changed mid-month. */
export function changed(game) { clearTimeout(stateTimer); stateTimer = setTimeout(() => { if (!midMonth(game)) send({ kd: 'state', state: plain(game.S) }); }, 400); }
export function exit(game) { clearTimeout(stateTimer); if (!midMonth(game)) send({ kd: 'state', state: plain(game.S) }); send({ kd: 'exit' }); }
