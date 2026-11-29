// Small moments: the wireless in the kitchen as the month turns over at dusk, and (in story mode) Gran's notes
// left on the kitchen table. Presentation only. Everything here reads the game and never changes it: no money,
// no standing, and no draws from the game's random numbers (picks come from a hash of the month).
import { weatherOf, aridityOf } from './country.js';
import { trust } from './story-util.js';
import { BEATS, C } from './story-script.js';

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length) % list.length];
const pct = x => Math.round(x * 100) + ' per cent';
const aPct = x => { const n = Math.round(x * 100); return (n === 8 || n === 11 || n === 18 || (n >= 80 && n < 90) ? 'an ' : 'a ') + pct(x); };
const lastMem = (s, who) => ((s.mem && s.mem[who]) || []).slice(-1)[0]?.text || '';

// ---------- The wireless at dusk ----------
// One item from the evening bulletin, read as the month's timelapse runs from dusk into night.
export function radioLine(g, R) {
  const S = g.S, s = S.saga, m = R.m, t = R.t, story = !!s;
  const wx = weatherOf(S, m, aridityOf(S, m)), drought = S.mods && S.mods.drought > S.t;
  const items = [];
  const heard = (R.news || []).filter(n => !/^(You|Your)\b/.test(n));
  if (heard.length) items.push(['news', heard[0], 3]);
  // The weather.
  if (wx.kind === 'heat' || (wx.heat > 0.45 && [10, 11, 0, 1].includes(m))) items.push(['wx', story ? 'The fire danger rating for the Western Plains tomorrow is extreme. A total fire ban is in place across Yarran Shire.' : 'The fire danger rating for the district tomorrow is extreme, with a total fire ban in place.', 3]);
  else if (wx.kind === 'dust') items.push(['wx', 'Gusty north-westerly winds and raised dust across the plains this evening. Motorists are asked to use headlights.', 2]);
  else if (R.weather.frost) items.push(['wx', 'A frost warning tonight for the slopes and plains. Minus three expected in the low-lying country.', 2]);
  else if (R.weather.rain > R.weather.mean * 1.6) items.push(['wx', `Good falls across the district, up to ${Math.round(R.weather.rain * 1.1)} millimetres in places. More showers clearing by the weekend.`, 2]);
  else items.push(['wx', pick(['Fine and mild tomorrow, light winds. Overnight lows around eight.', 'Partly cloudy, the chance of a shower on the ranges. Light south-easterly winds.', 'Fine and dry across the plains. Winds tending north-westerly in the afternoon.'], t, 3), 1]);
  const f = S.climate && S.climate.forecast;
  if (f && [2, 3, 4, 8].includes(m)) items.push(['wx', `The Bureau's seasonal outlook gives ${aPct(f.el)} chance of a dry El Niño pattern, and ${pct(f.la)} of a wet La Niña.`, 2]);
  // The markets.
  items.push(['mkt', `At the saleyards today, trade lambs made around $${Math.round(g.lambPrice())} a head. Greasy wool is $${g.woolPrice().toFixed(2)} a kilo, and wheat about $${Math.round(g.price('wheat'))} a tonne at the silo.`, 1]);
  if (drought) items.push(['news', 'The district remains drought-declared. Assistance forms are available from the shire office and the Rural Financial Counselling Service.', 2]);
  // The district: community notices.
  if (story) {
    items.push(['dist', s.crossing === 'repaired' ? 'Carrow Road is open again at the creek crossing, and the school bus is back on its usual run.' : 'Carrow Road remains closed at the creek crossing to buses and heavy vehicles. Use the Wirraway road.', 2]);
    items.push(['dist', 'Yarran brigade: training is Tuesday at seven at the shed. New members welcome. Bring boots and a water bottle.', 1]);
    if (s.pubOpen) items.push(['dist', 'At the Royal in Yarran this Friday: the roast, and the meat tray raffle. Proceeds to the brigade.', 1]);
    if (s.store === 'open') items.push(['dist', 'The Yarran store is open on Main Street with fuel, post and fresh bread from the mill.', 1]);
    items.push(['dist', t >= 12 && s.flags.committee ? 'The fire recovery committee meets Thursday at the hall, under its new chair.' : 'Mayor Marg Kelly says the fire recovery committee meets Thursday at the hall, and she would like more than five people there this time.', 1]);
  } else {
    items.push(['dist', pick(['The show society is calling for volunteers for next month’s show. Ring the secretary.', 'The CWA street stall is on Saturday outside the post office, from eight until the scones run out.', 'The bushfire brigade is holding training on Tuesday night. New members welcome.'], t, 7), 1]);
  }
  // Rotate through the bulletin from month to month, but let the urgent items through first.
  const top = Math.max(...items.map(i => i[2]));
  const pool = hash(t, 11) < 0.55 ? items.filter(i => i[2] === top) : items;
  return pick(pool, t, 5)[1];
}

// ---------- Gran's notes on the kitchen table ----------
// Each note: id, when it fits, the words, and how much it matters. Notes marked `again` may come back after a while.
const N = [];
const note = (id, pri, when, text, again) => N.push({ id, pri, when, text, again });
// What happened.
note('flood', 3, c => c.R.weather.rain > c.R.weather.mean * 1.7, c => `${c.R.weather.rain} mil in the gauge. I tipped it out, so don't go counting it twice. Your grandfather used to stand out in it with his hat off.`, true);
note('frost', 3, c => c.R.weather.frost, () => 'Frost on the windscreen at six. The lambs will want watching, and so will the pipe in the laundry.', true);
note('hail', 3, c => c.R.weather.hail || c.R.weather.storm, () => 'Storm on the roof at two in the morning. You slept through it. Have a look at the crops before you tell me it was nothing.', true);
note('drought', 3, c => c.drought, () => "Rang Dubbo about the drought forms. Don't sign anything from the bank until I've read it, and go easy on the dam.", true);
note('dust', 3, c => c.wx.kind === 'dust', () => "Dust in the bread bin again. I've put wet towels along the back door. Shut the west windows if it blows up.", true);
note('heat', 2, c => c.wx.kind === 'heat', () => "Forty-one in the shade by the tank stand. Water the dogs before you water yourself, and stay off the hill after lunch.", true);
note('fireHeld', 4, c => c.s.done.fire1 && !c.seen.fireHeld && /held/.test(lastMem(c.s, 'col')), () => 'Col rang to say the trail held. He sounded twenty years younger. So did I, I expect.');
note('fireTurned', 4, c => c.s.done.fire1 && /wind turned/.test(lastMem(c.s, 'col')), () => "The wind swung south-west before it got to the boundary. Col says we were lucky. Col hates lucky.");
note('fireBurnt', 4, c => c.s.done.fire1 && /crossed/.test(lastMem(c.s, 'col')), () => "Tom's out on Top Hill counting troughs. Take him a thermos and don't ask him how many.");
note('anniv', 4, c => c.m === 0 && c.S.t < 12, () => "A year since the fire. I'm going to sit in the car down by the creek for a while. Don't come looking. I'm all right.");
// Home from Sydney, and the year Gran asked for ("Give it until next summer").
note('sydneyPhone', 2, c => c.S.t >= 1 && c.S.t <= 5, () => "Your phone went twice while you were out. A Sydney number. I didn't answer it. I'm not your secretary.");
note('funeral', 2, c => c.S.t >= 3 && c.S.t <= 7, () => "Found the order of service from your grandfather's funeral in the dresser. You did the second reading. I never told you it was good. It was.");
note('citySpring', 2, c => c.m === 7 && c.S.t < 12, () => "Spring in Sydney is jacarandas and hay fever, you used to say. Here it's wattle and hay fever. Tablets are in the bathroom.");
note('summerSoon', 4, c => c.S.t === 8, () => "Nearly summer. I haven't forgotten what I said in March, and I know you haven't. Whatever you decide, tell me on the verandah, not on the phone.");
note('staying', 3, c => c.f.staying && c.S.t >= 10 && c.S.t <= 13, () => "Your Sydney mail came. I've put it in the drawer with your grandfather's, which is where things go that can wait.");
note('notYet', 3, c => c.f.notYet && c.S.t >= 10 && c.S.t <= 13, () => "Another year, you said. I've written it on the calendar. In pencil, mind.");
// The second year, by what was decided at next summer.
note('listed', 4, c => c.s.ending === 'sold' && c.S.t >= 12 && c.S.t <= 14, () => "Craig's sign is up at the front gate. I asked him to put it where I can't see it from the kitchen. He did, mostly.");
note('packing', 3, c => c.s.ending === 'sold' && c.S.t >= 18, () => "I've started on the linen press. Take what you want before the CWA gets it. Not the tea towels.");
note('february', 4, c => c.s.decided === 'sell' && c.s.ending !== 'sold' && c.S.t >= 15, () => "February, you told them. I've put it on the calendar. In pen this time.");
note('decided', 4, c => c.s.decided === 'stay' && c.f.notYet && c.S.t >= 14, () => "Rubbed out the pencil on the calendar. You know the one.");
note('contract', 2, c => c.f.contract && c.s.decided !== 'stay' && c.S.t >= 16, () => "Your laptop was still warm when I came in. Two days for them, you said. It's Wednesday.");
note('handover', 4, c => c.f.handover, () => "Sunil's papers are in the folder. Your name's on the front. I looked at it for a long time, and then I made a cup of tea.");
note('regrowth', 2, c => c.S.t >= 6 && c.S.t - (c.s.lastFire ?? -2) >= 6, c => `Green coming through the black on the ridge. ${c.f.asked_kyle_properly ? 'Kyle says' : 'Tom says'} the country does this every time. It still surprises me.`);
// How the district stands.
note('cash', 2, c => c.S.cash < 15000, () => 'Diane rang. She was very nice about it, which is worse. Ring her back before Friday.', true);
note('trailBlocked', 2, c => c.s.trail === 'blocked' && c.S.t >= 3, () => "Col rang. The tanker still can't get past that tree on the trail. He didn't say anything else. He didn't need to.");
note('trailDone', 3, c => c.s.trail === 'repaired', () => "Drove the trail on the way home. Graded, signed, and a tank at the junction. That's yours, that is.");
note('crossingOut', 2, c => c.s.crossing !== 'repaired' && c.S.t >= 4, () => 'Rhonda took the bus the long way again. Forty minutes each end, and the Delaney kids asleep on the back seat.');
note('crossingOpen', 3, c => c.s.crossing === 'repaired', () => 'Heard the school bus go over the crossing this morning. First time since the flood. I stood at the sink and listened to it.');
note('pubShut', 3, c => !c.s.pubOpen, () => "The Royal's shut. I went in to see Shaz and we sat at the bar with the lights off. Don't make a speech about it.");
note('storeOpen', 3, c => c.s.store === 'open', () => "Mel's bread, on the bench. Don't pick the crust off it before tea.");
note('brigade', 3, c => c.f.joinedBrigade, () => 'Your overalls are on the line. Tuesday, seven. Col likes people early, and he notices.');
note('fall', 3, c => c.s.done.yearTwo && c.S.t <= 14, () => "The doctor says I'm fine. I say I'm fine. Stop ringing Rhonda to check on me.");
note('chair', 3, c => c.f.committee, () => "Rhonda's minutes from Thursday, on your chair. The yellow highlighter is where you said you would do something.");
note('helper', 3, c => c.f.committeeHelp, () => "Council in Wirraway on Thursday. You're driving. I'll bring the scones and the bad news.");
note('folder', 3, c => c.f.committeeNo, () => 'Took the folder with me. Dinner is in the oven.');
note('hannahStays', 3, c => c.s.hannah === 'stays', () => 'Hannah rang. They bought the block. She cried, and then she read me the soil tests.');
note('hannahGoes', 3, c => c.s.hannah === 'leaving', () => "The Delaneys go after Christmas. There's a card on the bench for you to sign. Write something better than I did.");
note('bankShut', 3, c => c.s.bank === 'closed', () => 'The branch closes at Christmas. Diane rang me before she rang anyone else. That is the kind of woman she is.');
note('gusWine', 2, c => trust(c.S, 'gus') >= 2, () => "Gus left a bottle of his father's shiraz on the step. No note. That's the note.");
note('gusCold', 2, c => trust(c.S, 'gus') <= -1, () => "Gus drove past and didn't wave. Give it time. Or give him a reason.");
note('tomDogs', 2, c => trust(c.S, 'tom') >= 1 && c.S.t >= 3, () => "Tom says the dogs work better for you now. That's the most he's ever said about anybody, so take it.");
// The year going round.
const SEASONAL = {
  2: ["Council till late. Stew's in the fridge. Heat it properly, not that microwave business.", 'Gone to Wirraway for the mail. The kettle is full.'],
  3: ["Sowing weather, the radio reckons. The radio's been wrong since 1974. Look at the sky.", 'Rang your mother. She sends her love and a list of questions. I answered most of them.'],
  4: ['The stove is set, it just needs a match. The wood is damp, so be patient with it.', 'Bess got into the chook yard. Nobody died. She looks very pleased with herself.'],
  5: ['Recovery committee, then the CWA. Back late. The dogs have been fed, whatever they tell you.', 'There is soup. There is always soup in June.'],
  6: ["Ice on the trough at the yards. Tom broke it before you were up. Thank him.", 'Hot water bottle is in the linen press. Your grandfather would never use one either.'],
  7: ['Shearers booked for the end of the month. Count the chairs. They eat like it is a contest.', 'Nugget has a grass seed in his ear again. The tweezers are in the second drawer.'],
  8: ['Wattle is out along the creek. Your grandfather proposed under the one by the crossing, if you want to know. You did not ask.', 'Lambs at the back gate this morning, all legs. Go and have a look before breakfast.'],
  9: ["Brown snake on the back step. He has gone under the tank stand. Leave him be, and wear your boots.", "Swallows are back in the woolshed. Don't let Tom knock the nests down."],
  10: ['Header is booked for the twentieth if the weather holds. It will not.', 'Flies. Close the screen door. That is all.'],
  11: ['Christmas at the hall on the twenty-third. You are bringing the ham and the trestles. I have told everyone.', 'Hay is in. I counted the bales twice and Tom counted them three times.'],
  0: ['Too hot to cook. Cold meat and pickles in the fridge. The dogs are under the house, and so should you be.', 'Shire budget. Do not talk to me until Thursday.'],
  1: ["Gone to the hall. If the power goes off again, the torch is in the pantry where it has always been.", 'Checked the dam this morning. Lower than I like. You look at it too.'],
};

// The note for this month, or null. Remembered in S.saga.notes (story-mode presentation state).
export function kitchenNote(g, R) {
  const S = g.S, s = S.saga; if (!s || S.t < 1 || s.complete) return null;
  s.notes ||= []; s.noteSeen ||= {};
  if (s.notes.some(n => n.t === S.t)) return s.notes.find(n => n.t === S.t);
  if (granSpokeThisMonth(S)) return null;
  const m = g.moy(), c = { g, S, s, f: s.flags, R, m, wx: weatherOf(S, m, aridityOf(S, m)), drought: !!(S.mods && S.mods.drought > S.t), seen: s.noteSeen };
  const fits = N.filter(n => { const last = s.noteSeen[n.id]; if (last !== undefined && !(n.again && S.t - last >= 7)) return false; try { return n.when(c); } catch { return false; } });
  let text, id;
  if (fits.length) { const top = Math.max(...fits.map(n => n.pri)), best = fits.filter(n => n.pri === top), n = pick(best, S.t, 17); id = n.id; text = n.text(c); }
  else { const list = SEASONAL[m] || SEASONAL[2]; const i = s.noteSeen['season' + m] === 0 ? 1 : 0; id = 'season' + m; text = list[Math.min(list.length - 1, i)]; s.noteSeen[id] = i; }
  if (!id.startsWith('season')) s.noteSeen[id] = S.t;
  const n = { t: S.t, text };
  s.notes.push(n); if (s.notes.length > 24) s.notes.shift();
  return n;
}

// ---------- On screen ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Did Gran talk to you herself this month? Then she didn't need to leave a note.
export function granSpokeThisMonth(S) {
  const s = S.saga; if (!s) return false;
  return BEATS.some(b => b.t === S.t && s.done[b.id] && [].concat(b.run).some(r => C[r]?.cast === 'marg' || r.startsWith('yearEnd') || r === 'finale'));
}
// The note, pinned at the side of the farm until it is folded away or the month turns.
export function showNote(n, sound) {
  hideNote(true);
  if (!n) return;
  const el = document.createElement('aside'); el.id = 'kitchenNote'; el.setAttribute('role', 'note'); el.tabIndex = 0;
  el.innerHTML = `<div class="nk">On the kitchen table</div><p>${esc(n.text)}</p><div class="ns">G.</div><small>Click to fold it away</small>`;
  document.body.appendChild(el);
  sound?.paper?.(0.9);
  const fold = () => { sound?.paper?.(0.6); hideNote(); };
  el.onclick = fold; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); fold(); } };
}
export function hideNote(now) {
  const el = document.getElementById('kitchenNote'); if (!el) return;
  if (now) { el.remove(); return; }
  el.classList.add('out'); setTimeout(() => el.remove(), 450);
}
