// Marg Kelly, the neighbour at Lancewood, walks the player through the first dry season and drops in with tips later.
// Steps run in order. t is the game month the step belongs to (0 = March, the end of the wet); a step whose month
// has passed is skipped. wait: 'next' (button), 'tab:x', 'pad:x', 'input:n', 'lt:x', 'advance',
// or a function polled until it returns true.
import { portraitHtml } from './narrative.js';
import * as Art from './assets.js';
const TOUCH = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
// On a touch screen Marg says tap, not click.
export const tapWords = t => (TOUCH() && typeof t === 'string' ? t.replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap').replace(/\bclicking\b/g, 'tapping') : t);
const $ = s => document.querySelector(s);
const money = n => { const a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1e6 ? `$${(a / 1e6).toFixed(2)}M` : a >= 1e4 ? `$${Math.round(a / 1e3)}k` : `$${Math.round(a).toLocaleString('en-AU')}`); };
const n0 = n => Math.round(n).toLocaleString('en-AU');

const sel = s => () => document.querySelector(s);
const inDrawer = s => () => { const d = $('#drawer'); return d && !d.classList.contains('closed') ? d.querySelector(s) : null; };
const dock = id => sel(`#dock [data-id="${id}"]`);
const anyMuster = g => Object.values(g.S.plan.muster || {}).some(Boolean);
const focus = (c, id) => { try { c.w.focus?.(id, 320); } catch { /* the scene may not know this paddock */ } };
const finish = (id, t, month, text, close = true) => ({ id, t, goal: `Finish ${month}`, target: sel('#advance'), wait: 'advance', enter: close ? c => c.ui.closeDrawer() : undefined, text: () => text });

export const STEPS = [
  // March: the wet is ending
  { id: 'intro', t: 0, goal: 'Listen to Marg', text: () => "G'day. I'm Marg Kelly. We've run Lancewood, over your western fence, for forty-one years, so I'll walk you through your first dry season. You can skip me any time, but I'd stick around until the first muster is done.", btn: 'Go on' },
  { id: 'where', t: 0, text: g => `Here's what you've got: a lease worth about ${money(g.landMarket())}, ${money(g.totalDebt())} owing to the bank and ${money(g.S.cash)} in the account. About ${n0(g.head())} Brahmans, ${n0(g.S.herd.breeders)} of them breeders, and ${g.waters()} bores and dams to water them.` },
  { id: 'look', t: 0, goal: 'Have a look around the station', text: () => (TOUCH() ? 'Have a look around first. Drag a finger to move across the station, pinch to zoom, and twist two fingers to turn it. Tap any paddock to work it.' : 'Have a look around first. Drag to move across the station, scroll or pinch to zoom, and hold Shift and drag to turn it (the J and L keys turn it too). Click any paddock to work it.') },
  { id: 'hud', t: 0, target: sel('#gauges'), text: () => "That's your scoreboard. Cash is what's in the bank, and it will sit below zero, in the overdraft, for a good part of every year. Net worth counts the lease at what it would sell for. Darwin steers is the price the boats are paying, and the last one is the rain this wet." },
  { id: 'todo', t: 0, target: sel('#todo'), text: () => "This is your list for the month. Anything marked Due needs doing before the month's out. Underneath is what's coming up, so nothing sneaks up on you." },
  { id: 'country', t: 0, goal: 'Open Country', target: dock('paddocks'), wait: 'tab:paddocks', show: c => c.ui.openTab('paddocks'), text: () => 'Open Country, down the bottom. That is the plan of the lease.' },
  { id: 'map', t: 0, target: inDrawer('.farm-map-wrap'), text: () => "Nine paddocks, though the western one is ours, not yours. The colour shows how much feed is in front of the cattle. Every dot is a water. Cattle only graze within about five kilometres of a trough, so country without water grows grass nothing eats." },
  { id: 'pad', t: 0, goal: 'Click Brolga Plain', target: inDrawer('.fm-pad[data-id="brolga"]'), wait: 'pad:brolga', show: c => c.ui.selectPaddock('brolga'), enter: c => focus(c, 'brolga'), text: () => 'Click Brolga Plain on the plan. It is your best breeder country.' },
  { id: 'card', t: 0, target: inDrawer('.meter'), text: () => "Every paddock gets a card like this. The bar is the one to watch: how much of this year's grass the cattle have eaten. Keep it under half by next March and the country holds its condition. Flog it and next year's rain grows less." },
  finish('finish0', 0, 'March', "That'll do for March. The roads are still cut, so nothing can be mustered or sold yet. Press Finish the month and watch it play out. You'll get a report on what happened and any decisions that come up."),
  // April: first round
  { id: 'cattle', t: 1, goal: 'Open Cattle', target: dock('flock'), wait: 'tab:flock', show: c => c.ui.openTab('flock'), text: () => 'April. The roads are open and mustering starts. Before you send the helicopters out, open Cattle and see where the sale cattle will go.' },
  { id: 'policy', t: 1, target: inDrawer('.item.sale'), enter: c => c.scrollTo('.item.sale'), text: () => "This is your sale policy. When a paddock is mustered, each class of cattle goes where you've said here. The Darwin boat pays the most per kilo, but only takes cattle between 260 and 350 kilos. You're a price taker: you pick the market and the month, never the price." },
  { id: 'muster', t: 1, goal: 'Plan a muster in Country', target: dock('paddocks'), wait: anyMuster, btn: "I'll do it later", show: c => c.ui.openTab('paddocks'), text: g => g.active().every(p => g.musterBlock(p.id)) ? "No mustering this month after all: the country is still too wet to get a camp in. It happens after a big March. Next month, open Country and press Muster all open paddocks. Press I'll do it later for now." : "Now plan a muster. Open Country and press Muster all open paddocks, or click one paddock and muster just that. Each muster costs about the same however many cattle are in the paddock, so it's a fixed cost." },
  { id: 'people', t: 1, goal: 'Open People', target: dock('people'), wait: 'tab:people', show: c => c.ui.openTab('people'), text: () => 'Mustering takes people. Open People.' },
  { id: 'labour', t: 1, target: inDrawer('.meter'), text: () => "If the work needed is more than the camp can supply, musters miss cattle and someone gets hurt. Contract musterers cost more by the month, but you only pay them in the months you book them. Book enough to cover the bar, or muster fewer paddocks at once." },
  { id: 'cash', t: 1, target: sel('#gauges'), text: () => "The station has been spending since the wet began and hasn't sold a beast. This month's sales are the first money in. That gap is why the overdraft exists. Just watch you don't hit the limit." },
  finish('finish1', 1, 'April', 'Finish April when you are ready. The report will show what came through the yards, the calves branded and what the cattle made.'),
  // May: markets and fire
  { id: 'markets', t: 2, goal: 'Open Markets', target: dock('markets'), wait: 'tab:markets', show: c => c.ui.openTab('markets'), text: () => 'May. Open Markets and see what your cattle are worth.' },
  { id: 'price', t: 2, target: inDrawer('.note'), text: () => "Cattle are priced in US dollars on the world market, then turned into Australian dollars. So a weaker dollar lifts your price. This box shows the sum, and you can't change any of it." },
  { id: 'three', t: 2, target: inDrawer('table.herd'), enter: c => c.scrollTo('table.herd'), text: () => 'Three markets, three roads. What matters is the net per head after freight, and whether your cattle fit the weight window. Darwin pays best early in the dry, when the boats are short of cattle.' },
  { id: 'burn', t: 2, target: sel('#todo'), text: () => "One more job for the early dry: fire. Grade the firebreaks from Country before August, and think about an early burn on the scrub and red country. You give up a little feed now so a late fire doesn't take the lot." },
  finish('finish2', 2, 'May', 'Finish May when you are done.'),
  // June: insurance and the books
  { id: 'insur', t: 3, goal: 'Open Insurance', target: dock('insurance'), wait: 'tab:insurance', show: c => c.ui.openTab('insurance'), text: () => "June. The financial year ends on the 30th and your insurance renews the day after. Open Insurance and have a look at what you're covered for." },
  { id: 'ins2', t: 3, target: inDrawer('.pol .rows'), enter: c => c.scrollTo('.pol .rows'), text: () => "Each policy shows the loss you'd expect in a year without it, and under that what the insurer expects to pay you after your excess. The premium is nearly always more than that payout. The gap is the insurer's costs and profit: it's the price of certainty. Insure what would sink you, and carry what wouldn't." },
  { id: 'register', t: 3, target: inDrawer('.risk'), enter: c => c.scrollTo('.risk'), text: () => "Further down is the risk register: every bad thing that can happen out here, with the real odds. Notice that nobody will insure you against a failed wet or a closed port. Those you manage yourself, with cattle numbers and cash." },
  finish('finish3', 3, 'June', 'Finish June and the books will close.'),
  // July: the ledger
  { id: 'ledger', t: 4, goal: 'Open the Ledger', target: dock('ledger'), wait: 'tab:ledger', show: c => c.ui.openTab('ledger'), text: () => 'The first year of books is done. Open the Ledger.' },
  { id: 'statements', t: 4, target: inDrawer('.tabs'), text: () => "Three statements. The income statement is profit, and with cattle that includes calves born and weight gained, well before anything is sold. The balance sheet is what you own and what you owe. The cash flow is where the money actually went. They rarely agree, and the gaps are the lesson." },
  finish('finish4', 4, 'July', "Finish July when you are ready. It's the last month of the first round, so any paddock not yet mustered waits for the second."),
  // September: the outlook
  { id: 'wx', t: 6, goal: 'Open Weather', target: dock('weather'), wait: 'tab:weather', show: c => c.ui.openTab('weather'), text: () => "September. The Bureau has put out its first outlook for the wet. Open Weather." },
  { id: 'wx2', t: 6, target: inDrawer('.prob'), enter: c => c.scrollTo('.prob'), text: () => "This is the biggest decision of the year. All your grass for the next twelve months grows between November and March. If the odds lean to a poor wet, sell down now while cattle are fat and the roads are open. Rain cover is on sale this month and next if you want it." },
  finish('finish6', 6, 'September', 'Finish September when you are ready.'),
  // October: development
  { id: 'biz', t: 7, goal: 'Open Development', target: dock('business'), wait: 'tab:business', show: c => c.ui.openTab('business'), text: () => 'October, the last mustering month. With the sale money in, have a look at Development.' },
  { id: 'npv', t: 7, target: inDrawer('.list'), text: () => 'Each investment shows its net present value at your borrowing rate. Positive means it should earn more than the money costs, if the assumptions hold. New bores are costed the same way on each paddock card, and they are how a station grows.' },
  { id: 'alm', t: 7, target: dock('almanac'), text: () => "And the Almanac keeps every idea you've bumped into, with what it means out here." },
  { id: 'bye', t: 7, keep: true, btn: 'Thanks, Marg', text: () => "That's your first dry season. The wet's coming, the roads will close, and there's nothing to do then but watch the sky. You'll be right. I'll lean over the fence if something new comes up." },
];

// A gentler set, one job at a time, used when a save asks for it. Every step carries a short goal for the goal strip.
export const GENTLE = [
  { id: 'g-hello', t: 0, goal: 'Listen to Marg', btn: 'All right', text: () => "Right. I'll give you one job at a time, and whatever it is, it's written up the top so you don't have to carry it in your head. Stuck? Press What now? and I'll tell you." },
  { id: 'g-look', t: 0, goal: 'Have a look around the station', wait: (g, c) => c.lookedAround(), btn: 'Next', text: () => (TOUCH() ? 'Have a look around first. Drag a finger to move about, pinch to come in closer, and twist two fingers to turn. Take your time.' : 'Have a look around first. Drag to move about, scroll or pinch to come in closer, and hold Shift and drag to turn (J and L turn too). Take your time.') },
  { id: 'g-country', t: 0, goal: 'Open Country', target: dock('paddocks'), wait: 'tab:paddocks', show: c => c.ui.openTab('paddocks'), text: () => 'Open Country, down the bottom, for the plan of the lease. The colours show how much feed the cattle have in front of them.' },
  finish('g-finish0', 0, 'March', "That's plenty for one month. Press Finish the month, bottom right, or the Enter key, and watch it play out."),
  { id: 'g-muster', t: 1, goal: 'Plan a muster in Country', target: dock('paddocks'), wait: anyMuster, btn: 'Leave it for now', show: c => c.ui.openTab('paddocks'), text: () => 'April, and the roads are open. Open Country and press Muster all open paddocks. That is how the calves get branded and the sale cattle get sold.' },
  { id: 'g-people', t: 1, goal: 'Open People and book contract musterers', target: dock('people'), wait: 'tab:people', show: c => c.ui.openTab('people'), text: () => 'A big muster needs more hands than you keep all year. Open People and book enough contract musterers to cover the bar.' },
  finish('g-finish1', 1, 'April', 'Finish April when you are ready. The sales come through as the month plays out.', false),
  { id: 'g-od', t: 2, goal: 'Hear Marg out about the money', target: sel('#hud .gauge'), wait: g => g.S.cash >= 0, btn: 'Righto', text: () => "Don't let a red number up the top frighten you. Wages and fuel go out all year and cattle are only sold in the dry. The bank's overdraft carries you in between. That's what it's for." },
  finish('g-finish2', 2, 'May', "When something needs you, it turns up on the list, top left, marked Due. Finish May whenever you're ready.", false),
  { id: 'g-ins', t: 3, goal: 'Open Insurance and look over your cover', target: dock('insurance'), wait: 'tab:insurance', show: c => c.ui.openTab('insurance'), text: () => "End of June. The books close and the insurance renews on the first. Open Insurance and just look at what you're covered for. You don't have to change a thing." },
  finish('g-finish3', 3, 'June', 'When you have had a read, finish June and the books close themselves.', false),
  { id: 'g-wx', t: 6, goal: 'Open Weather and read the outlook', target: dock('weather'), wait: 'tab:weather', show: c => c.ui.openTab('weather'), text: () => 'The Bureau has an outlook for the wet. Open Weather. If it leans dry, selling some cattle now is cheaper than watching them starve later.' },
  { id: 'g-bye', t: 7, keep: true, goal: 'Carry on', btn: 'Thanks, Marg', text: () => "That's you broken in. From here, the job up the top and the list underneath will keep you right, and What now? is always there." },
];

// A shorter tour for anyone who turns the tutorial back on after the first year.
export const TOUR = [
  { id: 'tour1', text: () => "Back again? Here's the quick version.", btn: 'Go on' },
  { id: 'tour2', target: sel('#todo'), text: () => 'Your list for the month. Due items need doing before you finish it.' },
  { id: 'tour3', target: sel('#gauges'), text: () => 'Cash, net worth at market value, cattle on the place, what the Darwin boats are paying, the cash rate and the rain this wet.' },
  { id: 'tour4', target: sel('#dock'), text: () => 'Everything lives down here. Country is the paddocks, waters, mustering and fire. Cattle is the herd and where it sells. Then weather, markets, the bank, insurance, the books, the camp, development, the homestead, the district, the paper and the almanac.' },
  { id: 'tour5', target: sel('#advance'), btn: 'Thanks, Marg', text: () => "And when you're done for the month, finish it here." },
];

// One-off tips, shown when the tutorial isn't mid-step.
export const TIPS = [
  { id: 'overdraft', when: g => g.S.cash < 0, target: sel('#gauges'), text: g => `You're in the overdraft. Interest runs at the cash rate plus 4.25%, ${(g.S.macro.cash + 4.25).toFixed(2)}% at the moment, so get back above zero when the cattle money lands.` },
  { id: 'claim', when: g => g.S.ins.log.some(c => c.lodged), text: () => "That was your first claim. Each one costs your no-claims discount and loads the premium for three years, so small ones are often cheaper to pay yourself." },
  { id: 'uninsured', when: g => g.S.ins.log.some(c => !c.covered), target: dock('insurance'), text: () => 'Nobody to send that bill to. Have a look at the risk register in Insurance and decide what you can afford to carry yourself.' },
  { id: 'short', when: g => { const l = g.labourNow(); return l.need > l.supply * 1.03; }, target: dock('people'), text: () => "You're short of hands this month. Book contract musterers in People, or muster fewer paddocks, or cattle get missed and someone could get hurt." },
  { id: 'drought', when: g => g.S.mods.drought > g.S.t, text: () => "The wet's failed and the district is in drought. There'll be no new grass until next summer. Sell down early, while they're still worth something. Farm Management Deposits can come out early while the declaration lasts." },
  { id: 'shut', when: g => !!g.exportShut() && g.roadsOpen(), target: dock('flock'), text: () => "Darwin's shut. Anything set to go on the boat will be held in the paddock, eating. Queensland stores and the Townsville meatworks are still open, at a lower price a kilo. Have a look at your sale policy in Cattle." },
  { id: 'hungry', when: g => g.active().some(p => p.ae >= 20 && g.feedMonths(p) < 2 && !g.S.plan.muster[p.id]), target: dock('paddocks'), text: () => "One of your paddocks is nearly eaten out. Shift cattle to one with feed to spare, or sell some. Cattle that run out of grass lose weight, then calves, then their lives." },
  { id: 'ach', when: g => Object.keys(g.S.ach).length > 0, target: dock('homestead'), text: () => "You've unlocked an upgrade. Have a look in Homestead when you've got a minute." },
  { id: 'hard', when: g => g.S.ins.market > 1.12, target: dock('insurance'), text: () => "Insurers have put their prices up across the Territory after the recent disasters. It'll ease off in time, but your next renewal will sting." },
  { id: 'thin', when: g => g.equityRatio() < 0.56, target: dock('finance'), text: () => "Your equity's getting thin. The bank wants at least 50%, and below 35% they send in the receivers. Pay down debt or build some equity back." },
  { id: 'outstation', when: g => g.S.ev?.seen?.outstation, text: () => "That's our outstation. We're getting too old to run it. Buy it or lease it. I'd rather it went to someone who'll look after the country." },
  { id: 'wet', when: g => g.moy() === 11 && g.S.t > 6, text: () => "That's the roads gone until April. Nothing in, nothing out. The bills keep coming, so make sure there's enough overdraft left to see you through to the first muster." },
];

export class Coach {
  constructor(ui, world) {
    this.ui = ui; this.w = world; this.el = $('#coach'); this.spot = $('#spot'); this.tip = null; this.hidden = true;
    this.face();
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const a = b.dataset.c; if (a === 'next') this.next(); if (a === 'show') { const s = this.cur(); s && s.show && s.show(this); } if (a === 'skip') this.skip(); if (a === 'tip') this.dismissTip(); if (a === 'tipShow') { const t = this.tip; this.dismissTip(); t && t.show && t.show(this); } });
    // 'Have a look around': a couple of seconds of the player turning or zooming the view.
    this.lookFrom = 0; this.lookedTotal = 0;
    this.w?.controls?.addEventListener?.('start', () => { this.lookFrom = performance.now(); });
    this.w?.controls?.addEventListener?.('end', () => { if (this.lookFrom) this.lookedTotal += Math.max(600, performance.now() - this.lookFrom); this.lookFrom = 0; });
    const loop = () => { requestAnimationFrame(loop); this.place(); };
    loop();
    setInterval(() => this.sync(), 300);
  }
  get g() { return this.ui.g; }
  // Marg's portrait. A story mode may recast her after the coach is built, so it is redrawn when that changes.
  face() { const k = !!globalThis.__kdStory; if (this._face === k) return; this._face = k; this.el.querySelector('.c-face').innerHTML = portraitHtml('marg', { size: 120 }); Art.hydrate(this.el); }
  get T() { const S = this.g.S; if (!S.tut) S.tut = { on: S.t === 0, i: 0, tips: {}, tour: false }; return S.tut; }
  list() {
    const T = this.T;
    if (T.gentle === undefined) { T.gentle = !!this.g.S.saga; if (T.gentle && T.on && !T.tour) T.i = 0; }
    return T.tour ? TOUR : T.gentle ? GENTLE : STEPS;
  }
  cur() { const T = this.T; return T.on ? this.list()[T.i] : null; }
  start(tourIfLate = true) { const T = this.T; T.on = true; T.i = 0; T.gentle = !!this.g.S.saga; T.tour = tourIfLate && this.g.S.t > 7; this.entered = null; this.sync(true); }
  skip() { const T = this.T; T.on = false; this.entered = null; this.hide(); this.ui.hooks.changed(); }
  // Called by the interface whenever the player does something.
  notify(type, a) {
    const s = this.cur(); if (!s || this.hidden && type !== 'advance') return;
    const w = s.wait; if (!w || typeof w === 'function') return;
    if (w === type || w === `${type}:${a}`) this.next();
  }
  next() { const T = this.T; T.i++; this.entered = null; if (T.i >= this.list().length) { T.on = false; T.tour = false; this.hide(); } this.ui.hooks.changed(); this.sync(true); }
  blocked() { return !$('#modal').classList.contains('hidden') || this.ui.busy || !$('#title').classList.contains('hidden'); }
  sync(force) {
    if (this.blocked()) return this.hide();
    const T = this.T, g = this.g;
    if (T.on) {
      let s = this.cur();
      while (s && !T.tour && !s.keep && s.t < g.S.t) { T.i++; s = this.cur(); }
      if (!s) { T.on = false; T.tour = false; }
      else if (T.tour || s.t === g.S.t || (s.keep && s.t <= g.S.t)) {
        if (typeof s.wait === 'function' && s.wait(g, this)) return this.next();
        if (this.entered !== s.id) { this.entered = s.id; s.enter && s.enter(this); this.render(s, false); }
        else if (force || this.hidden) this.render(s, false);
        return;
      }
    }
    // Tips appear only when Marg isn't mid-lesson.
    if (this.tip) { if (this.hidden) this.render(this.tip, true); return; }
    for (const t of TIPS) { let on = false; try { on = !T.tips[t.id] && t.when(g); } catch { on = false; } if (on) { this.tip = t; T.tips[t.id] = g.S.t; return this.render(t, true); } }
    this.hide();
  }
  lookedAround() { const t = this.lookedTotal + (this.lookFrom ? performance.now() - this.lookFrom : 0); if (this._lookStep !== this.entered) { this._lookStep = this.entered; this._lookBase = t; } return t - this._lookBase > 1800; }
  // The goal for the step under way, if the tutorial is running and the step has one.
  goal() { const s = this.cur(); if (!s || this.T.tour || (!s.keep && s.t !== this.g.S.t)) return null; const v = typeof s.goal === 'function' ? s.goal(this.g) : s.goal; return v ? { text: tapWords(v), step: s } : null; }
  // Bring the current step back up (after the player closed it with What now?), or say something one-off.
  remind() { const s = this.cur(); if (s && this.goal()) { this.entered = s.id; this.render(s, false); return true; } return false; }
  say(t) { this.tip = { id: 'say', ...t }; this.render(this.tip, true); }
  dismissTip() { this.tip = null; this.hide(); this.ui.hooks.changed(); setTimeout(() => this.sync(), 50); }
  scrollTo(q) { setTimeout(() => { const el = document.querySelector('#dBody ' + q); el && el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120); }
  render(s, isTip) {
    const g = this.g, list = this.list(), i = this.T.i;
    const waiting = !isTip && s.wait && s.wait !== 'next';
    const who = 'Marg Kelly';
    const chapter = isTip ? s.chapter || 'A word from next door' : this.T.tour ? 'Quick tour' : `Your first dry season: ${['March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November'][s.t] || ''}`;
    this.face();
    this.el.querySelector('.c-who b').textContent = who;
    this.el.querySelector('.c-who span').textContent = chapter;
    this.el.querySelector('.c-text').textContent = tapWords(s.text(g));
    let b = '';
    if (isTip) b = (s.show ? '<button class="btn small primary" data-c="tipShow">Show me</button><button class="btn small" data-c="tip">Got it</button>' : '<button class="btn small primary" data-c="tip">Got it</button>');
    else {
      if (waiting) { if (s.show) b += '<button class="btn small primary" data-c="show">Show me</button>'; if (s.btn) b += `<button class="btn small" data-c="next">${s.btn}</button>`; }
      else b += `<button class="btn small primary" data-c="next">${s.btn || 'Next'}</button>`;
      if (s.id !== 'bye' && s.id !== 'tour5') b += '<button class="c-skip" data-c="skip">Skip the tutorial</button>';
      b += `<span class="c-step">${i + 1} of ${list.length}</span>`;
    }
    this.el.querySelector('.c-btns').innerHTML = b;
    this.target = s.target || null;
    this.el.classList.remove('hidden'); document.body.classList.add('coaching'); this.hidden = false;
  }
  hide() { if (this.hidden) return; this.el.classList.add('hidden'); this.spot.classList.add('hidden'); document.body.classList.remove('coaching'); this.hidden = true; this.target = null; }
  place() {
    if (this.hidden || !this.target) { this.spot.classList.add('hidden'); return; }
    const el = this.target(); if (!el || !el.offsetParent && el.id !== 'advance' && !el.ownerSVGElement) { this.spot.classList.add('hidden'); return; }
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.bottom < 0 || r.top > innerHeight) { this.spot.classList.add('hidden'); return; }
    const p = 6, s = this.spot.style;
    s.left = (r.left - p) + 'px'; s.top = (r.top - p) + 'px'; s.width = (r.width + p * 2) + 'px'; s.height = (r.height + p * 2) + 'px';
    this.spot.classList.remove('hidden');
  }
}
