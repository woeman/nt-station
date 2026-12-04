// The goal strip: one line at the top of the screen saying what to do now, and a "What now?" button that
// has Marg, the neighbour, explain it and offer to take you there. It reads the tutorial step under
// way, then the month's to-do list, and otherwise points at Finish the month. It only reads the game; it
// never changes a number.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export class Guide {
  constructor(ui, coach) {
    this.ui = ui; this.coach = coach; this.el = $('#goal'); this.key = '';
    this.el.addEventListener('click', e => { if (e.target.closest('[data-goal="help"]')) this.help(); else if (e.target.closest('[data-goal="go"]')) this.go(); });
    setInterval(() => this.update(), 400);
  }
  get g() { return this.ui.g; }
  blocked() { return !$('#title').classList.contains('hidden') || this.ui.busy || !$('#modal').classList.contains('hidden') || this.ui.encOpenNow?.() || this.g.S.over; }

  // What the player should do now: { kind, text, why, act }.
  current() {
    const g = this.g, ui = this.ui, month = MONTHS[g.moy()];
    const step = this.coach?.goal();
    if (step) {
      const s = step.step, w = s.wait;
      const act = s.show ? () => s.show(this.coach) : w === 'advance' ? () => this.pulse() : null;
      return { kind: 'step', text: step.text, act, why: s.text(g) };
    }
    const tasks = ui.tasks(), due = tasks.find(t => t.due), open = tasks[0];
    const goTo = t => () => (t.act === 'pad' ? ui.selectPaddock(t.id) : ui.openTab(t.id));
    if (due) return { kind: 'due', text: due.text, act: goTo(due), why: `This one can't wait. ${stop(due.text)} Press Show me and I'll take you to it. When it's done, finish the month.` };
    if (open) return { kind: 'task', text: open.text, act: goTo(open), why: `Nothing's urgent this month. If you want something to do, here it is. ${stop(open.text)} Otherwise you can finish ${month} as it is.` };
    return { kind: 'finish', text: `Finish ${month} when you're ready`, act: () => this.pulse(), why: `You're all square for ${month}. Press Finish the month, bottom right (or the Enter key), and see what it brings.` };
  }
  update() {
    if (this.blocked()) { this.el.classList.add('hidden'); document.body.classList.remove('goal-finish'); return; }
    const c = this.current(), key = c.kind + '|' + c.text;
    document.body.classList.toggle('goal-finish', c.kind === 'finish' || (c.kind === 'step' && this.coach.cur()?.wait === 'advance'));
    this.cur = c;
    if (key === this.key && !this.el.classList.contains('hidden')) return;
    const fresh = key !== this.key; this.key = key;
    const label = { step: 'Now', due: 'Due', task: 'Next', finish: 'Next' }[c.kind];
    this.el.innerHTML = `<span class="g-k ${c.kind}">${label}</span><button class="g-t" data-goal="go" title="Take me there">${esc(c.text)}</button><button class="g-h" data-goal="help" aria-label="What should I do now?">What now?</button>`;
    this.el.classList.remove('hidden');
    if (fresh) { this.el.classList.remove('new'); void this.el.offsetWidth; this.el.classList.add('new'); }
  }
  // Click the goal itself: go straight there.
  go() { const c = this.cur; if (!c) return; this.ui.sound?.click?.(false); if (c.act) c.act(); else this.help(); }
  // "What now?": the tutorial step comes back if one is under way; otherwise a word from Marg.
  help() {
    const c = this.cur; if (!c) return; this.ui.sound?.click?.(false);
    if (c.kind === 'step' && this.coach.remind()) return;
    this.coach.say({ chapter: 'What now?', text: () => c.why, show: c.act ? () => c.act() : null, target: c.kind === 'finish' ? () => $('#advance') : null });
  }
  pulse() { const b = $('#advance'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); b.focus({ preventScroll: true }); }
}
// A task as a sentence of its own (task texts start with a capital and may name a place, so they are not folded into another sentence).
const stop = s => /[.!?]$/.test(s) ? s : s + '.';
