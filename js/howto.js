// How to play: Marg's notes on the basics, in her own voice. One short chapter each on the goal, a month,
// the country, cattle, money, the district, the seasons and getting around. Opens from the title screen, the
// in-game menu and the H key. Presentation only: it changes nothing in the game.
import { portraitHtml } from './narrative.js';
import * as Art from './assets.js';

const TOUCH = () => matchMedia('(pointer: coarse)').matches;
const PAGE_KEY = 'bullwaddy-howto-page';

// Each chapter: [id, tab label, heading, body(story, touch)]. Body is trusted HTML written here.
const CHAPTERS = [
  ['goal', 'The goal', "What you're here for", () => `
    <p>You've got six years on Bullwaddy Station, seventy-two months. Grow what the station is worth, keep the country in good condition and stay on the right side of the bank.</p>
    <p>At the end the bank gives you a rating, from AAA at the top down to D. Net worth at market value counts most, but flog the country or let the debt get away from you and it shows.</p>
    <p>The gold banner under the station's name keeps that score for you all the way through: the bar is the bank's rating as it stands today, and the line beside it says how the herd is eating. Click it for the detail. The chip beside the date tells you the season, what the sky's doing and what fell in the gauge last month.</p>
    <p>A station makes money three ways: selling cattle, breeding more of them, and the lease gaining value as you put in waters and look after the grass. All three run on rain, and there's only one wet a year.</p>`],
  ['month', 'A month', 'How a month goes', (story, touch) => `
    <p>The game goes a month at a time, and nothing happens until you say so. Take as long as you like.</p>
    <p><b>Plan.</b> The line up the top tells you the one thing to do now. Press it and it takes you there. Under it, <b>This month</b> lists the rest. Anything marked <b>Due</b> wants a decision before the month's out.</p>
    <p><b>Finish the month.</b> When you're done, press <b>Finish the month</b>, bottom right${touch ? '' : ', or the Enter key'}. The weather comes through, grass grows or gets eaten, the musters you planned go ahead and the bills get paid while you watch.</p>
    <p><b>Read the report.</b> Then you get a short report: what was mustered, what was sold and for how much, calves weaned, cattle lost and how the feed is holding. Anything that needs you comes up as a card with a few choices. Pick one and carry on.</p>
    <p>Lost? Press <b>What now?</b> next to the line up the top and I'll tell you what I'd do.</p>`],
  ['country', 'Country', 'The country', (story, touch) => `
    <p>Eight paddocks are yours, 8,400 square kilometres all up, and our outstation sits over the western fence. ${touch ? 'Tap' : 'Click'} one, or open <b>Country</b> along the bottom for the plan of the lease, and you get its card.</p>
    <p><b>Water.</b> Cattle only graze within about five kilometres of a trough. A paddock with too few bores has grass nothing can reach. Putting down a bore opens that country up and adds to what the lease is worth. About one hole in ten comes up dry.</p>
    <p><b>Grass.</b> It grows from November to March and not again until the next wet. The card shows how many months of feed are left and how much of the year's growth has been eaten. Keep that under half and the country holds its condition. Eat more and next year's rain grows less.</p>
    <p><b>Adult equivalents.</b> Carrying capacity is counted in AE: the feed one 450 kilo steer needs. A cow with a calf counts as more than one, a weaner about half.</p>
    <p><b>Fire.</b> From August to November the grass is dry enough to burn. Grade the firebreaks before then, and think about an early burn, a cool fire lit from April to June, on country that is likely to go up.</p>`],
  ['cattle', 'Cattle', 'The cattle', () => `
    <p>The herd is Brahmans: breeders, their calves, and the steers and heifers growing out. Open <b>Cattle</b> to see every class, what it weighs and what it's worth.</p>
    <p><b>Mustering.</b> There are two rounds, April to July and August to October. Plan a muster on a paddock in <b>Country</b> and it happens when you finish the month. Helicopters and the camp bring the cattle to the yards, the calves are branded and weaned, and the sale cattle are drafted off.</p>
    <p><b>Selling.</b> Your sale policy says where each class goes. The Darwin boat pays best per kilo but only takes cattle from 260 to 350 kilos. Queensland stores take nearly anything. The meatworks takes old cows and heavy bullocks. Freight comes off every one.</p>
    <p><b>Breeding.</b> Set how many breeders to hold and how hard to cull. Cows in good condition at the end of the wet get back in calf. The branding rate, calves weaned for every hundred cows, is the number that tells you how the herd is going.</p>
    <p><b>Supplement.</b> Lick blocks help cattle use dry grass. They cost money every month, so weigh the cost against the calves and kilos they save.</p>`],
  ['money', 'Money', 'The money', () => `
    <p>Cash and what the station's worth sit up the top right. Press any of them to see more.</p>
    <p><b>Don't panic at red.</b> Wages, fuel and interest go out every month, and cattle are only sold in the dry. The bank's overdraft carries you through the wet. Interest runs on it, so you want to climb back above zero once the sales come in.</p>
    <p><b>Markets</b> shows what cattle, diesel and the dollar are doing. <b>Finance</b> is the bank: loans, the overdraft and how they see you. <b>Ledger</b> is the books. Cattle count as income as they are born and grow, so profit and cash can be a long way apart.</p>
    <p><b>Insurance</b> covers storm, fire, flood and the like. Nobody insures grass, but you can buy cover on the wet-season rain in September and October.</p>
    <p><b>Development</b> is where you spend on the place: solar pumps, yards, a road train, a helicopter. Each one shows whether it should pay for itself.</p>
    <p>Every new idea you meet goes into <b>The Station Almanac</b>, in plain words, with what it means here.</p>`],
  ['district', 'The district', 'The district', () => `
    <p>The Barkly is big and the people are few, so everyone knows everyone. Open <b>District</b> to see who you deal with, in Tennant Creek and beyond, and how they see you. <b>News</b> has what's happening on the tableland and in the markets.</p>
    <p>Everything you sell leaves by road train. Darwin is 1,050 kilometres one way and the Queensland saleyards about 900 the other. When the port shuts or the roads are cut, your cattle stay where they are.</p>
    <p>Now and then someone turns up with a proposition: agistment, a contract, an investor, a favour. Each comes as a card with a few choices and what they'd cost. People remember how you answer.</p>
    <p><b>People</b> is your stock camp. <b>Homestead</b> holds the station's story and the upgrades you earn along the way.</p>`],
  ['seasons', 'The seasons', 'The seasons', () => `
    <p>Out here there are two seasons that matter, and no two years are the same. Open <b>Weather</b> for the rain so far and the Bureau's outlook.</p>
    <ul class="ht-cal">
      <li><b>The wet</b><span>December to March. The grass grows. Roads are cut and nothing can be mustered or sold. Calves are born.</span></li>
      <li><b>Early dry</b><span>April and May. Roads open and the first round starts. The boats pay their best prices. Firebreaks and early burning.</span></li>
      <li><b>The dry</b><span>June to August. Mustering goes on. The books close on 30 June. The second round opens in August, and so does the fire season.</span></li>
      <li><b>Late dry and the build-up</b><span>September to November. The Bureau's outlook, rain cover on sale, the last musters in October. Hot, with the feed running down and storms about.</span></li>
    </ul>
    <p>About one wet in five fails. You can't change the weather, only how many cattle are on the place when it happens.</p>`],
  ['controls', 'Getting around', 'Getting around', (story, touch) => `
    <p>${touch ? 'Drag one finger to move around the station, pinch with two to come closer and twist to turn, and tap a paddock to open it.' : 'Drag to move around the station. Scroll or pinch to come closer (on a trackpad two fingers slide the view). Hold Shift, Option, Ctrl or Cmd and drag to turn and tilt. Click a paddock to open it.'} The buttons on the right do the same, and these are the same controls as the map of Australia. Everything else lives in the row of buttons along the bottom.</p>
    <dl class="ht-keys">
      <dt><kbd>Enter</kbd></dt><dd>Finish the month</dd>
      <dt><kbd>Space</kbd></dt><dd>Click whatever is under the pointer</dd>
      <dt><kbd>Tab</kbd></dt><dd>Move between buttons. <kbd>Enter</kbd> presses one</dd>
      <dt><kbd>1</kbd> to <kbd>4</kbd></dt><dd>Pick an answer on a card</dd>
      <dt><kbd>Esc</kbd></dt><dd>Close whatever's open</dd>
      <dt><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd></dt><dd>Move around</dd>
      <dt><kbd>J</kbd> <kbd>L</kbd></dt><dd>Turn the view (the arrow keys work too)</dd>
      <dt><kbd>I</kbd> <kbd>K</kbd></dt><dd>Tilt toward the horizon, or look down</dd>
      <dt><kbd>+</kbd> <kbd>−</kbd></dt><dd>Come closer, or back off</dd>
      <dt><kbd>P</kbd></dt><dd>Country (the paddocks), and <kbd>T</kbd> for Cattle (the stock)</dd>
      <dt><kbd>H</kbd></dt><dd>These notes</dd>
      <dt><kbd>C</kbd></dt><dd>Hide everything and just watch the station</dd>
      <dt><kbd>M</kbd></dt><dd>The menu</dd>
    </dl>
    <p><b>Settings</b> has bigger text, colours that suit colour blindness, words on screen for important sounds, and a switch to stop the camera moving about. Your station saves itself every month.</p>`],
];

let page = 0;
try { page = Math.max(0, Math.min(CHAPTERS.length - 1, +(sessionStorage.getItem(PAGE_KEY) || 0))); } catch { /* first page */ }

function html(story, at) {
  const [, , head, body] = CHAPTERS[at], touch = TOUCH(), who = 'Marg';
  const tabs = CHAPTERS.map(([id, label], i) => `<button role="tab" id="ht-t-${id}" aria-controls="ht-body" aria-selected="${i === at}" tabindex="${i === at ? 0 : -1}" data-ht="${i}">${label}</button>`).join('');
  return `<div class="ht">
    <div class="ht-head">${portraitHtml('marg', { size: 72, cls: 'mini' })}<div><div class="from">How to play · ${who}'s notes</div><h1>${head}</h1></div></div>
    <div class="ht-tabs" role="tablist" aria-label="How to play chapters">${tabs}</div>
    <div class="ht-body body" id="ht-body" role="tabpanel" aria-labelledby="ht-t-${CHAPTERS[at][0]}" tabindex="0">${body(story, touch)}</div>
    <div class="btns ht-nav">
      <button class="btn" data-ht="${at - 1}" ${at === 0 ? 'disabled' : ''}>Back</button>
      <span class="ht-pg" aria-hidden="true">${at + 1} of ${CHAPTERS.length}</span>
      ${at < CHAPTERS.length - 1 ? `<button class="btn primary" data-ht="${at + 1}">Next: ${CHAPTERS[at + 1][1]}</button>` : `<button class="btn primary" data-ht="done">Righto</button>`}
    </div></div>`;
}

// Open the notes on `sheet` (title.js). `story` is accepted for older callers and ignored; `done` runs on close.
export function openHowTo(sheet, { story = false, done, at } = {}) {
  if (at !== undefined) page = at;
  const s = sheet(html(story, page), {
    wide: true,
    onClick(e, close) {
      const b = e.target.closest('[data-ht]'); if (!b) return;
      if (b.dataset.ht === 'done') { close(); done && done(); return; }
      go(+b.dataset.ht, !!b.closest('.ht-tabs'));
    },
  });
  s.el.classList.add('ht-sheet');
  const card = s.el.querySelector('.card');
  const go = (i, tabFocus) => {
    page = Math.max(0, Math.min(CHAPTERS.length - 1, i));
    try { sessionStorage.setItem(PAGE_KEY, page); } catch { /* not kept */ }
    card.innerHTML = html(story, page); Art.hydrate(card); card.scrollTop = 0;
    (tabFocus ? card.querySelector('[role="tab"][aria-selected="true"]') : card.querySelector('.ht-nav .primary') || card.querySelector('.ht-nav .btn'))?.focus({ preventScroll: true });
  };
  // Arrow keys move along the chapter tabs, the usual way for a tab list.
  card.addEventListener('keydown', e => {
    if (!e.target.closest('.ht-tabs')) return;
    const k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (!k) return;
    e.preventDefault(); e.stopPropagation(); go(k === -99 ? 0 : k === 99 ? CHAPTERS.length - 1 : page + k, true);
  });
  return s;
}
