// Small moments: the radio in the homestead kitchen as the month turns over at dusk, and now and then a note
// from Tom, the head stockman, left on the office desk. Presentation only. Everything here reads the game and
// never changes it: no money, no standing, and no draws from the game's random numbers (picks come from a hash
// of the month).
import { weatherOf, aridityOf, yearRain } from './country.js';

const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length) % list.length];
const pct = x => Math.round(x * 100) + ' per cent';
const aPct = x => { const n = Math.round(x * 100); return (n === 8 || n === 11 || n === 18 || (n >= 80 && n < 90) ? 'an ' : 'a ') + pct(x); };
const safe = (fn, d) => { try { const v = fn(); return Number.isFinite(v) ? v : d; } catch { return d; } };

// ---------- The radio at dusk ----------
// One item from the evening country hour, read as the month's timelapse runs from dusk into night.
export function radioLine(g, R) {
  const S = g.S, m = R.m, t = R.t, W = R.weather || {};
  const wx = weatherOf(S, m, aridityOf(S, m)), drought = !!(S.mods && S.mods.drought > S.t);
  const rain = W.rain ?? 0, mean = W.mean ?? 0;
  const items = [];
  const heard = (R.news || []).filter(n => !/^(You|Your)\b/.test(n));
  if (heard.length) items.push(['news', heard[0], 3]);

  // The weather, by the time of year.
  const wet = [11, 0, 1, 2].includes(m), buildUp = [9, 10].includes(m);
  if (wet && rain > Math.max(150, mean * 1.5)) items.push(['wx', `The monsoon trough is sitting over the Barkly, with ${Math.round(rain)} millimetres in the gauge this month. The Tablelands Highway is closed to all traffic.`, 3]);
  else if (wet && rain < mean * 0.45) items.push(['wx', 'Another week of build-up weather with no rain in it. Stations across the tableland are still waiting for the wet to break.', 3]);
  else if (wet) items.push(['wx', pick(['Showers and storms across the Barkly tonight. Black soil roads are impassable, and station roads are closed to heavy vehicles.', 'A monsoon low is moving in from the Gulf. Falls of 25 to 50 millimetres are expected over the tableland.', 'Storms about the district this evening. Creek crossings are up, so check before you travel.'], t, 3), 2]);
  else if (buildUp && wx.storm) items.push(['wx', 'Dry storms across the Barkly this afternoon, with lightning and very little rain in them. Stations are asked to watch for fires.', 3]);
  else if (buildUp) items.push(['wx', pick(['Forty-one degrees at Tennant Creek today and no relief tonight. The first storms are building on the northern horizon.', 'Hot and humid across the tableland. Isolated afternoon storms, most of them missing most places.'], t, 3), 2]);
  else if (wx.kind === 'dust') items.push(['wx', 'Strong south-easterly winds and raised dust across the Barkly this evening. Road train drivers report poor visibility on the highway.', 2]);
  else if ([7, 8].includes(m)) items.push(['wx', 'A fire weather warning is current for the Barkly district. Cured grass, low humidity and fresh south-easterly winds. No burning off.', 2]);
  else if ([5, 6].includes(m)) items.push(['wx', pick(['Fine and dry. Cold on the downs overnight, down to six degrees, then 26 tomorrow.', 'Clear skies across the tableland and a light south-easterly. Good mustering weather.'], t, 3), 1]);
  else items.push(['wx', pick(['Fine across the Barkly. The country is drying off and the roads are open to road trains again.', 'Fine and warm, with light winds. The last of the surface water is going from the claypans.'], t, 3), 1]);
  const f = S.climate && S.climate.forecast;
  if (f && Number.isFinite(f.el) && Number.isFinite(f.la) && [8, 9, 10, 11].includes(m)) items.push(['wx', `The Bureau's outlook for the wet gives ${aPct(f.el)} chance of a dry El Niño pattern, and ${pct(f.la)} of a wet La Niña.`, 2]);

  // The markets.
  const boat = safe(() => g.priceKg('export', 'steers2', m), 0), qld = safe(() => g.priceKg('south', 'steers2', m), 0), cows = safe(() => g.priceKg('meatworks', 'culls', m), 0);
  let shut = null; try { shut = g.exportShut ? g.exportShut(m) : null; } catch { shut = null; }
  if (S.mods && S.mods.lxBan > S.t) items.push(['mkt', 'The live export trade remains suspended. Cattle booked for Darwin are being held on stations or trucked east.', 3]);
  else if (S.mods && S.mods.noBoats > S.t) items.push(['mkt', 'No boats are loading at Darwin this month. Exporters expect the next ship in a few weeks.', 2]);
  else if (!shut && boat) items.push(['mkt', `Boats are loading in Darwin. Feeder steers for Indonesia are making $${boat.toFixed(2)} a kilo delivered to the wharf.`, [3, 4, 5].includes(m) ? 2 : 1]);
  if (qld && cows) items.push(['mkt', `Store steers made around $${qld.toFixed(2)} a kilo in Queensland this week. Cull cows are $${cows.toFixed(2)} at the Townsville meatworks.`, 1]);
  if (drought) items.push(['news', 'The Barkly remains drought-declared after a failed wet. Stations are lightening off early, and agistment is hard to find.', 2]);

  // The station year, and the district.
  const year = {
    3: ['First round has started on the tableland. Helicopters are out from daylight, and the contract camps are booked into July.', 'Road trains are back on the Barkly Highway now the black soil has dried. Allow extra room when overtaking.'],
    4: ['First round musters are in full swing. Branding and weaning on most stations, and the first boat cattle on the road north.', 'The Tennant Creek races are on next Saturday. Station teams wanted for the tug of war.'],
    5: ['The end of the financial year is close. Accountants in Tennant Creek are asking stations to get their paperwork in.', 'The Brunette Downs races are on this month. Camp drafting from Thursday, and the ball on Saturday night.'],
    6: ['First round is winding up across the tableland. Weaners are on the trucks, and the camps get a week off.', 'The Barkly rodeo and campdraft is on this weekend. Nominations at the gate.'],
    7: ['Second round starts this month. Most stations are drawing off the last sale cattle and pregnancy testing the breeders.', 'Grader contractors are booked out cutting firebreaks. If your breaks are not in, they are late.'],
    8: ['Second round is under way. Waters are being checked twice a week now the surface water has gone.', 'Bushfires NT reminds stations that the late dry is the worst time for wildfire. Keep fire units fuelled and ready.'],
    9: ['The last musters are finishing before the heat. Bore runners are flat out, with cattle drinking twice what they did in June.', 'The build-up is here. The clinic in Tennant Creek reminds workers to drink water before they are thirsty.'],
    10: ['Calving has started on the tableland. The first storms are about, and any road train still to load should go this week.', 'Stations are getting their wet season stores in. The last trucks run before the roads close.'],
    11: ['The roads are closing for the wet. Mail and stores go by plane from now until March or April.', 'Most stock camps have finished up for the year. Stations are down to a skeleton crew over Christmas.'],
    0: ['The mail plane is running on Tuesdays and Fridays while the roads are cut. Have your bags at the strip by nine.', 'Calves are dropping across the Barkly. With the roads cut, the only way in or out is by air.'],
    1: ['The roads are still cut across the tableland. School of the Air goes back this week.', 'The wet is at its peak. Creeks are running, and stations are checking flood fences from the air.'],
    2: ['The country is drying out. Graders will be on the station roads as soon as the black soil carries them.', 'The wet is winding up. Stations are counting the rain and working out what the country will carry this year.'],
  }[m];
  if (year) items.push(['dist', pick(year, t, 7), 1]);

  // Rotate through the bulletin from month to month, but let the urgent items through first.
  const top = Math.max(...items.map(i => i[2]));
  const pool = hash(t, 11) < 0.55 ? items.filter(i => i[2] === top) : items;
  return pick(pool, t, 5)[1];
}

// ---------- Tom's notes on the office desk ----------
// Each note: id, how much it matters, when it fits, and the words.
const N = [];
const note = (id, pri, when, text) => N.push({ id, pri, when, text });
note('fire', 4, c => c.R.jobs?.fire?.length, c => `Fire got into ${c.name(c.R.jobs.fire[0])}. We held it on the break where there was a break. I will take you out to look at the rest tomorrow.`);
note('flood', 3, c => c.rain > Math.max(180, c.mean * 1.6), c => `${Math.round(c.rain)} mil in the gauge. Coolibah Creek is a mile wide and the strip is too wet to land on. Nothing to do but watch the grass grow.`);
note('failed', 3, c => [0, 1, 2].includes(c.m) && c.yr < 0.7, () => 'Clouds every afternoon and nothing in them. If it has not rained properly by March we need to talk about numbers before first round, not after.');
note('drought', 3, c => c.drought && [3, 4, 5].includes(c.m), () => 'The feed will not see the breeders through to the storms. Better to truck them now in good order than cart them poor in October.');
note('muster', 2, c => c.R.jobs?.muster?.length, c => `${c.name(c.R.jobs.muster[0])} is mustered and through the yards. Tallies are in the book. The crew want Sunday off, and they have earned it.`);
note('burn', 2, c => c.R.jobs?.burn?.length, c => `Burnt ${c.name(c.R.jobs.burn[0])} while the grass was still green underneath. It went out by itself at dark, which is the idea.`);
note('trucks', 2, c => c.R.sales?.length, c => `Loaded ${c.head} head. ${c.head > 500 ? 'Six decks an hour once the ramp was working.' : 'An easy day for once.'} The drivers left at daylight to beat the heat.`);
note('dust', 2, c => c.wx.kind === 'dust', () => 'Dust came through at smoko and you could not see the workshop from the kitchen. Air filters on the pump engines will all need doing.');
note('heat', 2, c => c.wx.kind === 'heat', () => 'Forty-four on the verandah. Cattle are not walking far from water, so keep an eye on the feed around the bores.');
note('cash', 2, c => c.S.cash < 0, () => 'Diane from the bank rang the office twice. I said you were out at a bore. You will want to ring her back.');

const SEASONAL = {
  2: ['Took the ute as far as the first creek. Still running, but the black soil is firming up. Give it three weeks.', 'Grass is as high as the bonnet on Brolga Plain. Seeded, too. That is money in the bank if we do not flog it.'],
  3: ['Grader is out on the road to the highway. Horses are shod and the chopper is booked. First round whenever you say.', 'Counted the plant: two bikes need tyres and the old Toyota needs a clutch. Parts are on the mail plane.'],
  4: ['Branding fire going from daylight. The calves are bigger than last year, which says something about the wet.', 'Weaners are on hay in the yards and bawling all night. Give them a week and they settle.'],
  5: ['Cold enough for a jumper at the yards this morning. Cattle handle better in this weather, and so do people.', 'Priya wants the stock numbers for the end of June. I have given her the muster tallies.'],
  6: ['First round is done. The camp is pulling the shoes off the horses for a fortnight.', 'Frost in the low country along the creek. The grass has no green left in it now. What is there is what we have.'],
  7: ['Second round starts Monday. Breaks are graded on the south side, and I want the rest done before September.', 'The bore at Number 7 was down a day before anyone saw it. No losses, but that is how it happens.'],
  8: ['Waters twice a week from now on. A tank that takes a week to empty in June lasts two days in October.', 'Wind from the south-east all week and the grass is like paper. One spark from a grader blade would do it.'],
  9: ['Too hot to work cattle after ten. We start at four in the morning and are in the shade by smoko.', 'Storm clouds to the north every afternoon. Nothing in them yet. The cattle know, though. They are walking.'],
  10: ['First calves on the ground in House Paddock. Storms about most afternoons now, and most of them miss us.', 'Stores are in for the wet: flour, fuel, tyres and enough avgas to matter. If it is not here now it comes by plane.'],
  11: ['Road is shut at the creek. Most of the camp flew out for Christmas this morning. It is quiet without them.', 'Green pick coming through the old grass after the storms. The cows will chase it, so watch they do not get bogged.'],
  0: ['Rain on the roof all night. Went round the house bores on the bike, since nothing else will get through.', 'Calves everywhere on the high ground. Dingoes about too. I have seen tracks at two of the waters.'],
  1: ['Mail plane brought the parts and took the tax papers. The pilot says the whole tableland is green from the air.', 'Fixed flood fences on the creek as far as I could walk. The rest waits until the water drops.'],
};

// The note for this month, or null. Which months get one, and which note, follow from the month's number, so
// the same month always shows the same note and nothing is stored in the game.
export function kitchenNote(g, R) {
  const S = g.S; if (!R || S.t < 1 || S.over) return null;
  const m = g.moy(), W = R.weather || {}, name = id => { try { return g.meta(id).name; } catch { return 'the paddock'; } };
  const c = { g, S, R, m, rain: W.rain ?? 0, mean: W.mean ?? 0, yr: yearRain(S, m), wx: weatherOf(S, m, aridityOf(S, m)), drought: !!(S.mods && S.mods.drought > S.t), name, head: (R.sales || []).reduce((s, x) => s + (x.n || 0), 0) };
  const fits = N.filter(n => { try { return !!n.when(c); } catch { return false; } });
  const top = fits.length ? Math.max(...fits.map(n => n.pri)) : 0;
  // Something worth a note always gets one. Otherwise Tom writes about every second month.
  if (top >= 3 || (top && hash(S.t, 29) < 0.7)) { try { return { t: S.t, text: pick(fits.filter(n => n.pri === top), S.t, 17).text(c) }; } catch { /* fall through */ } }
  if (hash(S.t, 31) > 0.45) return null;
  const list = SEASONAL[m] || SEASONAL[2];
  return { t: S.t, text: list[Math.floor(S.t / 12) % list.length] };
}

// ---------- On screen ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// The note, pinned at the side of the station until it is folded away or the month turns.
export function showNote(n, sound) {
  hideNote(true);
  if (!n) return;
  const el = document.createElement('aside'); el.id = 'kitchenNote'; el.setAttribute('role', 'note'); el.tabIndex = 0;
  el.innerHTML = `<div class="nk">On the office desk</div><p>${esc(n.text)}</p><div class="ns">Tom</div><small>Click to fold it away</small>`;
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
