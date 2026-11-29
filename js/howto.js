// How to play: Gran's notes on the basics, in her own voice. One short chapter each on the goal, a month,
// paddocks, sheep, money, the district, the seasons and getting around. Opens from the title screen, the
// in-game menu and the H key. Presentation only: it reads whether a story farm is open and changes nothing.
import { portraitHtml } from './narrative.js';
import * as Art from './assets.js';

const TOUCH = () => matchMedia('(pointer: coarse)').matches;
const PAGE_KEY = 'kurrajong-howto-page';

// Each chapter: [id, tab label, heading, body(story, touch)]. Body is trusted HTML written here.
const CHAPTERS = [
  ['goal', 'The goal', "What you're here for", (story) => story ? `
    <p>You've come home after the fire, and you've said you'll give the place until next summer. That's the whole job, love: keep Kurrajong Downs ticking over for a year, and see if it gets under your skin.</p>
    <p>Keep the stock fed, get a crop in and off, keep the bank happy, and get to know the district. People out here remember what you do, and that matters as much as the money.</p>
    <p>Come next summer you'll decide whether to stay or sell, and I'll sign whatever you put in front of me. There's no wrong answer, and you can't really lose. A bad year is just a bad year. We've had plenty.</p>` : `
    <p>You've got five years on the place, sixty months. Grow what the farm is worth, keep the soil in good heart and stay on the right side of the bank.</p>
    <p>At the end the bank gives you a rating, from AAA at the top down to D. Net worth at market value counts most, but run the soil into the ground or let the debt get away from you and it shows.</p>
    <p>If you've not played before, try <b>Come Home</b> on the title screen first. It's the same farm, gentler, with me walking you through it.</p>`],
  ['month', 'A month', 'How a month goes', (story, touch) => `
    <p>The game goes a month at a time, and nothing happens until you say so. Take as long as you like.</p>
    <p><b>Plan.</b> The line up the top tells you the one thing to do now. Press it and it takes you there. Under it, <b>This month</b> lists the rest. Anything marked <b>Due</b> wants a decision before the month's out.</p>
    <p><b>Finish the month.</b> When you're done, press <b>Finish the month</b>, bottom right${touch ? '' : ', or the space bar'}. The weather comes through, crops grow, stock lamb and the bills get paid while you watch.</p>
    <p><b>Read the report.</b> Then you get a short report on how it went, and anything that needs you comes up as a card with a few choices. Pick one and carry on.</p>
    <p>Lost? Press <b>What now?</b> next to the line up the top and I'll tell you what I'd do.</p>`],
  ['paddocks', 'Paddocks', 'The paddocks', (story, touch) => `
    <p>Six paddocks are yours, each with its name floating over it, and there's a neighbour's block over the fence. ${touch ? 'Tap' : 'Click'} one, or open <b>Paddocks</b> along the bottom for the map, and you get its card: what's in it, how the soil is, and what you can do with it.</p>
    <p><b>Sowing.</b> Winter crops, wheat, barley and canola, go in from April to June. Sorghum, the summer crop, goes in from October to December. Outside those months the Sow button waits. I've usually picked the crop that pays best already, so pressing Sow is fine.</p>
    <p><b>Pasture.</b> Sow a paddock to pasture instead and it grows feed for the sheep. Cheaper than a crop, and it rests the soil.</p>
    <p><b>Harvest.</b> When a crop is ready the card says so and the header goes in as the month plays out. Then the grain is yours to sell or store.</p>
    <p><b>Soil.</b> Each paddock shows its soil out of 100. Crop it year after year and it wears down. Pasture and fallow give it a spell.</p>`],
  ['sheep', 'Sheep', 'The sheep', () => `
    <p>The flock is Merino ewes, kept for wool and lambs. Open <b>Sheep</b> to see how many you've got and what they're worth.</p>
    <p><b>Feed.</b> The feed bar is the one to watch. When the paddocks can't carry the flock, the rest is hand-fed, and that costs. In a dry spell, selling some ewes is often cheaper than feeding them.</p>
    <p><b>The year.</b> Lambs come in August, and shearing and the wool sale are in September. Sell the lambs in <b>Sheep</b> when the price suits. Any you still have in April go as hoggets.</p>
    <p>You can buy and sell ewes at the saleyards any month. The agents and the truck take a bit each way.</p>`],
  ['money', 'Money', 'The money', () => `
    <p>Cash and what the farm's worth sit up the top right. Press any of them to see more.</p>
    <p><b>Don't panic at red.</b> Seed and fertiliser get paid for when they go in, and the money comes back at harvest. The bank's overdraft carries you in between. Interest runs on it, so you want to climb back above zero after harvest.</p>
    <p><b>Markets</b> is where you sell grain, or store it in the silos for a better price. <b>Finance</b> is the bank: loans, the overdraft and how they see you. <b>Ledger</b> is the books, if you like that sort of thing.</p>
    <p><b>Insurance</b> covers fire, storm, flood and the like. When something goes wrong you choose whether to claim. Small claims are often cheaper to pay yourself.</p>
    <p>Every new idea you meet goes into <b>The Farmer's Almanac</b>, in plain words, with what it means here.</p>`],
  ['district', 'The district', 'The district', (story) => story ? `
    <p>Yarran's a small shire, and everyone knows everyone. Open <b>District</b> to see the neighbours and the town, how they're going, and what they remember about you. Drop in on anyone for a yarn.</p>
    <p>Some jobs are bigger than one farm. Gus wants the fire trail on the north boundary cleared. Six of us share the Carrow Road crossing, and nobody wants to pay first. Whether you pitch in changes how people see you, and what happens when the next fire or flood comes.</p>
    <p>Nobody keeps score out loud, but they don't forget. Help where you can, and say no when you have to. That's allowed.</p>` : `
    <p>Yarran's a small shire. Open <b>People</b> to see your staff and the neighbours, and <b>News</b> for what's happening around the valley.</p>
    <p>Now and then someone turns up with a proposition: a shared job, a contract, a favour. Each comes as a card with a few choices and what they'd cost. People remember how you answer.</p>
    <p><b>Business</b> is for bigger moves: buildings, machinery, a farm shop. <b>Homestead</b> holds the farm's story and the upgrades you earn along the way.</p>`],
  ['seasons', 'The seasons', 'The seasons', () => `
    <p>Out here the year runs on rain, and no two are the same. Open <b>Weather</b> for the rain so far, the dam and the Bureau's outlook.</p>
    <ul class="ht-cal">
      <li><b>Autumn</b><span>March to May. Winter sowing opens in April.</span></li>
      <li><b>Winter</b><span>June to August. Last sowing in June. The books close on 30 June. Lambs in August.</span></li>
      <li><b>Spring</b><span>September to November. Shearing, then harvest in October and November. Sorghum goes in.</span></li>
      <li><b>Summer</b><span>December to February. Fire season. Hot, dry and long.</span></li>
    </ul>
    <p>A wet year greens the place right up. A dry one turns it red and quiet, and everything costs more. You can't change the weather, only how ready you are for it.</p>`],
  ['controls', 'Getting around', 'Getting around', (story, touch) => `
    <p>${touch ? 'Drag one finger to turn the farm, pinch with two to come closer, and tap a paddock to open it.' : 'Drag to turn the farm, right-drag to slide it, and scroll to come closer. Click a paddock to open it.'} Everything else lives in the row of buttons along the bottom.</p>
    <dl class="ht-keys">
      <dt><kbd>Space</kbd></dt><dd>Finish the month</dd>
      <dt><kbd>Tab</kbd></dt><dd>Move between buttons. <kbd>Enter</kbd> presses one</dd>
      <dt><kbd>1</kbd>–<kbd>4</kbd></dt><dd>Pick an answer on a card</dd>
      <dt><kbd>Esc</kbd></dt><dd>Close whatever's open</dd>
      <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Turn the farm (or move along the buttons at the bottom)</dd>
      <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Tilt the view</dd>
      <dt><kbd>+</kbd> <kbd>−</kbd></dt><dd>Come closer, or back off</dd>
      <dt><kbd>P</kbd></dt><dd>Paddocks, and <kbd>S</kbd> for Sheep</dd>
      <dt><kbd>H</kbd></dt><dd>These notes</dd>
      <dt><kbd>C</kbd></dt><dd>Hide everything and just watch the farm</dd>
      <dt><kbd>M</kbd></dt><dd>The menu</dd>
    </dl>
    <p><b>Settings</b> has bigger text, colours that suit colour blindness, words on screen for important sounds, and a switch to stop the camera moving about. Your farm saves itself every month.</p>`],
];

let page = 0;
try { page = Math.max(0, Math.min(CHAPTERS.length - 1, +(sessionStorage.getItem(PAGE_KEY) || 0))); } catch { /* first page */ }

function html(story, at) {
  const [, , head, body] = CHAPTERS[at], touch = TOUCH(), who = story ? 'Gran' : 'Marg';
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

// Open the notes on `sheet` (title.js). `story` picks Gran's or Marg's version; `done` runs on close.
export function openHowTo(sheet, { story = true, done, at } = {}) {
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
