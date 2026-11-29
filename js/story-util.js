// Small helpers shared by the story engine (story.js) and the story's script (story-script.js).
import { standing, esc } from './narrative.js';

export const full = n => (n < -0.5 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-AU');
export const paras = t => String(t).split(/\n\n+/).map(p => `<p>${esc(p)}</p>`).join('');
export const trust = (S, who) => standing(S, who);
export const F = S => S.saga.flags;
// Something a person will remember about the player. Shown in the District record, read by later scenes.
export function remember(S, who, text) { const m = S.saga.mem[who] || (S.saga.mem[who] = []); m.push({ t: S.t, text }); if (m.length > 10) m.shift(); }
export const sites = s => ({ trail: s.trail === 'grant' ? 'blocked' : s.trail, crossing: s.crossing });
