// The story's script: who is in it, what they say, and what follows from what the player does.
// The engine that plays it is story.js. The people come from docs/CAST.md; the remembered-action flag names
// follow CAST.md's "Remembered actions" table where one fits.
//
// Two years. Year one: home after the January fire, the neighbours, the two shared places (the ridge fire trail
// along the northern boundary and the Carrow Road crossing), a walk at each, the district meeting, and a hot
// December. Year two: Gran steps back, the Carrow place and the bank, the store, Hannah's decision, a
// hazard-reduction burn with the brigade and the station, and a second December.
//
// Kyle and Rhonda Hall are flagged for cultural review in CAST.md. Their lines here stay with their work,
// family and history in the district; the game does not invent cultural material for them.
//
// Format of a conversation: { cast, expr, place, title, nodes }. Each node has lines ([speaker id or '', text],
// '' for narration) and either choices, a `to` (Continue leads there) or `end`. A choice can have `if`, `sub`,
// `set` (flags), `rel` (standing changes), `mem` ([who, text], or a list of them), `pay` ([desc, account, $]),
// `act(g)`, and `to` (a node, 'walk:<id>', or a function of the game that picks one).
import { adjust, record } from './narrative.js';
import { full, trust, F, remember } from './story-util.js';
import { SITES } from './gfx/sites.js';
import { RUINS } from './gfx/outback.js';

// ---------- The people ----------
// Gus, Tom, Diane and Mel already live in the classic game; story mode gives them their CAST.md versions
// (the fields here override theirs). The rest are story-mode people.
export const PEOPLE = {
  gus: { name: 'Gus Pappas', role: 'Neighbour, north and east across the boundary', org: 'The Pappas place', c: ['#5D4B3E', '#352A22'], env: 'boundary-fence', exprs: ['neutral', 'angry', 'friendly', 'worried'],
    blurb: "Sheep and goats on the ridge, and four rows of his father's shiraz beside the house. The fire took his shearing shed, 400 sheep and nine kilometres of fence, and he was underinsured. Shouts first, then gives you his last tank of diesel.",
    open: ['Gus is out of the ute and talking before the engine stops.', 'Gus is at the boundary gate, arms folded.', "Gus doesn't get out of the ute."] },
  tom: { name: 'Tom Riley', role: 'Stockman, nine years on Kurrajong Downs', org: 'Kurrajong Downs', blurb: "Runs the stock, the shearing, the fences and the bore runs. Held the place together through the January fire while the family was elsewhere. Your grandfather promised him \"a share one day\" and never wrote it down.",
    open: ['Tom nods. For Tom, that is a speech.', 'Tom is at the yards.', 'Tom keeps working while you talk.'] },
  hannah: { name: 'Hannah Delaney', role: 'Young farmer, south down the creek', org: 'Leased block on the creek', c: ['#4f5848', '#2c3228'], env: 'creek-crossing', exprs: ['neutral', 'worried', 'pleased'],
    blurb: 'Ewes and a bit of cropping on a five-year lease with an option to buy. Two of the thirteen children at Yarran school are hers. She keeps spreadsheets and soil tests, and says what everyone else is thinking.',
    open: ['Hannah has a folder of numbers ready.', 'Hannah rings, straight to the point.', 'Hannah is polite. She has written down what you said last time.'] },
  rhonda: { name: 'Rhonda Hall', role: 'School bus driver and hall secretary', org: 'Yarran', c: ['#5b4a42', '#352a25'], env: 'creek-crossing', exprs: ['neutral', 'laughing', 'stern'],
    blurb: "Drives the school bus on the Carrow Road run and keeps the hall committee going. She cooked for your grandfather's shearing teams and knows every family and every story in the district.",
    open: ['Rhonda waves from the bus.', 'Rhonda catches you outside the hall.', 'Rhonda gives you a look before she says anything.'] },
  kyle: { name: 'Kyle Hall', role: 'Senior ranger, Bluebush Station', org: 'Bluebush Station', c: ['#4d4a3c', '#2c2a22'], env: 'fire-trail', exprs: ['neutral', 'amused', 'serious'],
    blurb: "Runs the fire breaks, bores and cattle on Bluebush, 30,000 ha of saltbush and sandhill country to the west, with a crew of four young rangers. Rhonda's nephew. Makes up his mind slowly.",
    open: ['Kyle lifts a hand from the yards.', 'Kyle hears you out.', 'Kyle is civil. That is all.'] },
  col: { name: 'Col Fraser', role: 'Captain, Yarran bushfire brigade', org: 'Volunteer', c: ['#5d4a40', '#352a24'], env: 'fire-trail', exprs: ['neutral', 'grim', 'approving'],
    blurb: 'Retired shearer. Eleven years captain of a brigade with one tanker, eleven members on paper and five who turn up. Held the line at the creek in January with four people.',
    open: ['Col pulls up in the brigade ute.', 'Col rings from the shed.', 'Col leaves a message. It is short.'] },
  shaz: { name: 'Shaz Doherty', role: 'Publican, the Royal Hotel', org: 'Main Street, Yarran', c: ['#5b5046', '#352e27'], env: 'main-street', exprs: ['neutral', 'wry', 'concerned'],
    blurb: 'Runs the Royal, the last pub in Yarran, and has kept the post office counter going since the store shut. Knows the district’s mood before anyone does.',
    open: ['Shaz pours you one before you ask.', 'Shaz looks up from the post.', 'Shaz serves you and says nothing else.'] },
  diane: { role: 'Rural Bank manager, Yarran branch', blurb: 'Has run the Yarran branch through two droughts and a flood. She is fair and careful, and she reads every page. Head office is reviewing the branch.' },
  mel: { role: 'Farm shop and stone mill', blurb: 'Came from a city bakery in Adelaide after burning out. Knows flour and customers, and is learning wheat and the district. She and Shaz have talked about the old store for a year.' },
};
// No opener: classic's "Marg drops by" does not fit a grandmother you live with.
export const GRAN = { open: null, role: 'Your grandmother · Mayor of Yarran Shire', org: 'Kurrajong Downs', blurb: 'Your grandmother. On this place since 1971, in her second term as mayor, and chair of the fire recovery committee. Dry, quick, and carrying more of the district than one person can.' };
// Who has a place in the District record, in order.
export const DISTRICT_PEOPLE = ['marg', 'tom', 'gus', 'hannah', 'rhonda', 'kyle', 'col', 'shaz'];
// In story mode the land that comes up for sale is the Carrow block (text only; the mechanics are classic's).
export const EVENT_TEXT = {
  kelly: { title: 'The Carrow block is for sale', from: 'Stock and station agent, Craig',
    body: (g, $) => { const price = g.S.macro.landIdx * 1.06; return `Neil Carrow has rung from Dubbo. He is putting the home block of the Carrow place on the market: 380 ha of grey clay over the creek, the gate still tied shut with wire. Likely around ${$(price)}/ha (${$(price * 380)}). Or he'd lease it to you for three years at ${$(price * 380 * 0.045)} a year. Your grandmother will have an opinion. So will Gus.`; },
    // What the classic choices say afterwards, in story mode's words. The loan keeps its name in the books.
    after: (g, i, said) => { const l = g.S.loans.find(x => x.id === 'kellyloan'); if (l) l.name = 'Carrow block loan (20 yr)';
      return i === 0 && typeof said === 'string' && said.startsWith("Kelly's Block") ? 'The Carrow block is yours: 380 ha of grey clay over the creek. Nobody has grazed it in years, so there is feed on it. Gran says Neil will be relieved and will not say so.' : said; } },
};
export const PAD_NAMES = { kelly: 'The Carrow block' };

// ---------- Shared numbers ----------
const TRAIL_FULL = 28000;
// With the station crew grading the western end and lending their dozer, the full repair costs less.
export const trailCost = g => (F(g.S).asked_kyle_properly && trust(g.S, 'kyle') >= 1 ? 22000 : TRAIL_FULL);
// How many of the six Carrow Road properties put in: more when people have seen you keep your word.
const crossingTakers = g => 3 + (trust(g.S, 'gus') >= 2 ? 1 : 0) + (F(g.S).trailSplit ? 1 : 0) + (trust(g.S, 'rhonda') >= 1 || trust(g.S, 'shaz') >= 2 ? 1 : 0);
const CROSSING = 33000;
const kyleCrew = g => F(g.S).asked_kyle_properly && trust(g.S, 'kyle') >= 1;

// ---------- Conversations ----------
export const C = {};

// --- Year one ---
C.home = {
  cast: 'marg', expr: 'neutral', place: 'The verandah, Kurrajong Downs', title: 'Coming home', open: false,
  nodes: {
    start: { lines: g => [['', 'The verandah still smells of smoke when the wind comes from the north. Gran has a mug of tea waiting on the rail, and a folder under her arm that she pretends is not for you.'],
      ['', 'It is four years since you were last here, for the funeral, and you were back in Sydney by the Tuesday. Before that it was school holidays, the summers your parents could not agree on, and the ute tray down to the crossing with Pat.'],
      ['marg', "You made good time. Sit. You've still got the city on you. It wears off."],
      ['marg', "The hill paddocks are black to the fence. The house came through. Tom saved the woolshed and lost the machinery shed, and your grandfather's fences went the way of your grandfather."],
      ['marg', `The bank is patient for now. ${full(g.S.cash)} in the account after the clean-up, and Diane would like a plan by winter. So would I.`]],
      choices: [{ label: 'Ask what she needs from you', to: 'needs' }, { label: 'Ask about the district', to: 'district' }] },
    needs: { lines: () => [['marg', 'From you? Run this place properly. Keep the sheep alive through autumn. Get some feed back on the hill. Listen to Tom.'],
      ['marg', "From the district, more than I can give it. The fire trail on the ridge between us and the Pappas place hasn't been touched since January. The Carrow Road crossing is breaking up, so the bus goes the long way. And head office is talking about the bank branch, which would leave the Royal as the last thing open in town."]],
      choices: [{ label: 'Ask about the district', to: 'district' }, { label: 'Tell her what you mean to do', to: 'promise' }] },
    district: { lines: () => [['marg', "Gus Pappas lost his shearing shed and four hundred sheep, and he was underinsured. He'll shout at you. Let him. Then ask him what he needs, and listen to the second answer, not the first."],
      ['marg', "Hannah Delaney, down the creek, has two of the thirteen children at the school. Rhonda drives the bus and knows everything before it happens. Col Fraser has the brigade, what's left of it. Kyle Hall runs the fire breaks on Bluebush, and the district has been leaning on that crew for years without saying thank you."],
      ['marg', "The Carrows walked off in the millennium drought, owing the district money and goodwill. Their place is still sitting empty over the creek. The Hendersons went before that. You'll see their windmill from the trail. Nobody wants to be next."]],
      choices: [{ label: 'Tell her what you mean to do', to: 'promise' }] },
    promise: { lines: () => [['', 'Gran puts the folder on the rail beside the mug. Inside is a listing authority from Craig, the stock and station agent, filled in except for the signatures.'],
      ['marg', "I know why you came. You came because I rang, and I have never rung. And I know what you mean to do: patch it up, sort the insurance, sell it, and go back to Sydney and your sensible job. Don't look like that. Your mother told me, and I'd have guessed."],
      ['marg', "So here's my offer. Give it until next summer. If you still want to sell, I'll sign whatever you put in front of me."],
      ['', 'She closes the folder. She has always been good at waiting.']],
      choices: [
        { label: 'Shake on it: until next summer, and a real go', sub: 'A promise to her, and through her to the district', set: { promise: 'stay', promised_marg: 1 }, rel: [['marg', 2]], mem: ['marg', 'Shook on it: until next summer, and a real go.'], to: 'stay' },
        { label: 'Until next summer. But the farm comes first, not the district', sub: 'Honest, and she will hold you to it', set: { promise: 'farm', promised_marg: 1 }, mem: ['marg', 'Agreed to next summer, the farm first.'], to: 'farm' },
        { label: 'Until next summer. And teach me how you hold it all together', sub: 'Learn the district from the person who runs it', set: { promise: 'learn', promised_marg: 1 }, rel: [['marg', 1]], mem: ['marg', 'Agreed to next summer, and asked to learn how the district works.'], to: 'learn' },
      ] },
    stay: { lines: () => [['marg', "Then I'll hold you to it. Not to staying. To trying. Long enough for people to see you keep turning up. That's all trust is out here. Turning up, and then turning up again."]], end: true },
    farm: { lines: () => [['marg', "Fair. A farm that goes under helps nobody."], ['marg', "But the fire trail is your boundary as much as Gus's, and the crossing is your road as much as Hannah's. The district will come to you whether you go to it or not."]], end: true },
    learn: { lines: () => [['marg', "Nobody holds it together. You notice what's about to break and get there first. And you keep your word, so that when you ask, people come."], ['marg', 'Start with Gus. Do what you say you will. Then do it again.']], end: true },
  },
};
C.tom = {
  cast: 'tom', expr: 'tired', place: 'The yards, Kurrajong Downs', title: 'Tom', open: false,
  nodes: {
    start: { lines: () => [['', "Tom is drafting ewes in the yards with two dogs and no help. He finishes the mob before he looks up."],
      ['tom', "Mrs Kelly said you'd be down."],
      ['tom', "Nine years I've run the stock here. I'll keep doing it till someone tells me different. So. Are you here to run it, or to sell it?"]],
      choices: [
        { label: "Ask him what the place needs, and what he'd do", sub: 'He has worked this country for nine years. You have not', set: { asked_tom: 1 }, rel: [['tom', 2]], mem: ['tom', 'Asked his advice on the stock, first thing.'], to: 'asked' },
        { label: "Tell him nobody's selling, and you'll talk properly this week", sub: 'Reassuring, if you keep it', rel: [['tom', 1]], mem: ['tom', "Said nobody's selling."], to: 'reassured' },
        { label: "Tell him you'll be making the decisions from now on", sub: 'True. He will hear it a certain way', set: { overrode_tom: 1 }, rel: [['tom', -2]], mem: ['tom', "Said they'd be making the decisions now."], to: 'told' },
      ] },
    asked: { lines: () => [['tom', "...Right."], ['tom', "Get the weaners off the hill before the feed goes. Fix the Top Hill fence before Gus's lot come through it, because they will. And don't let anyone sell you hay in April. It's half the price in June if it rains, and if it doesn't rain you've got bigger problems."], ['', 'It is more than he has said to anyone in the family since the fire.']], end: true },
    reassured: { lines: () => [['tom', "Your grandfather used to say that."], ['', 'He opens the gate for the next mob.']], end: true },
    told: { lines: () => [['tom', 'Right you are.'], ['', 'He whistles up the dogs and goes back to work. He does not look up again.']], end: true },
  },
};
C.strays = {
  cast: 'gus', expr: 'angry', place: 'The northern boundary', title: "Gus's sheep are through the fence",
  nodes: {
    start: { lines: g => [['', "Sixty of Gus Pappas's ewes are in Top Hill, eating the first green pick you have had since the fire. The boundary fence is down for two hundred metres where it burnt. Gus's ute is at the gate."],
      ['gus', "They're mine, Kelly, before you ask. And before you say it: the Kellys never paid their half of this fence in 2009. My father did. So."],
      ...(F(g.S).asked_tom ? [['', 'Tom told you this would happen. Tom was right.']] : [])],
      choices: [
        { label: 'Help him muster them, and fix the fence together', sub: 'About $1,800 in wire and posts, and two days of your time', pay: [['Boundary fence repair with Gus Pappas', 'xRepairs', 1800]], set: { helpedStrays: 1, paid_fence_half: 1 }, rel: [['gus', 2]], mem: ['gus', 'Came and fixed the boundary fence with him, and paid for the wire.'], to: 'helped' },
        { label: 'Muster them back, then send him half the bill', sub: 'Fair by the book: $900 each', pay: [['Boundary fence repair, your half', 'xRepairs', 900]], set: { billedGus: 1, paid_fence_half: 1 }, rel: [['gus', -1]], mem: ['gus', 'Sent him half the fencing bill the week after the fire.'], to: 'billed' },
        { label: 'Tell him to come and get them', sub: 'Free. Your pasture takes the hit', set: { leftStrays: 1 }, rel: [['gus', -1]], mem: ['gus', 'Told him to come and get his own sheep.'], to: 'left' },
      ] },
    helped: { lines: () => [['', 'You work the dogs together. Gus talks for two days, mostly about his father. On the second afternoon he strains the last wire, looks at it for a long time, and goes quiet.'], ['gus', "Your grandfather would have sent me a bill."], ['gus', "Nick said you'd turn up. I said you wouldn't. Now he's insufferable."]], end: true },
    billed: { lines: () => [['', "Gus pays the invoice the same day. It comes in cash, exact, in an envelope with KELLY written on the front in capitals."], ['gus', "There. Square. For the fence."]], end: true },
    left: { lines: () => [['gus', 'Right. Right. Good to know, Kelly.'], ['', 'He gets them out by dark. The fence stays down until you fix it yourself.']], pay: [['Boundary fence repair', 'xRepairs', 1800]], end: true },
  },
};
C.trailer = {
  cast: 'gus', expr: 'neutral', place: 'Kurrajong Downs', title: "Gus's trailer", open: false,
  nodes: {
    start: { lines: g => [['', `You borrowed Gus's stock trailer to cart weaners to the Wirraway sale. ${trust(g.S, 'gus') >= 1 ? 'He lent it without being asked twice.' : 'He lent it with a look.'} It is due back Friday. There is another load you could do on Monday, and saving the carrier would save about $600.`],
      ['tom', "It's got sheep muck to the roof. Gus likes it hosed."]],
      choices: [
        { label: 'Hose it out and have it back on Friday', sub: 'Half a day, and you pay the carrier for Monday', pay: [['Stock carrier for the second load of weaners', 'xFreight', 600]], set: { returned_trailer: 1 }, rel: [['gus', 1], ['tom', 1]], mem: [['gus', 'Brought the trailer back on time, hosed out.'], ['tom', 'Hosed out Gus’s trailer before taking it back.']], to: 'back' },
        { label: 'Keep it over the weekend and do the second load', sub: 'Saves the carrier. Gus will notice', set: { kept_trailer: 1 }, rel: [['gus', -2]], mem: [['gus', 'Kept his trailer past the date.'], ['shaz', 'Gus told the bar about his trailer.']], to: 'kept' },
      ] },
    back: { lines: () => [['', 'Gus is not home. You leave it by his shed, clean, with a carton of beer on the drawbar.'], ['', 'That night Tom says Nick rang him to say his dad was "unbearable about it".']], end: true },
    kept: { lines: () => [['', 'Gus rings on Saturday morning. He does not shout, which is worse.'], ['gus', "When you're done with it, Kelly. No hurry. I only need it for my own sheep."]], end: true },
  },
};
C.pub = {
  cast: 'shaz', expr: 'concerned', place: 'The Royal Hotel, Yarran', title: 'The last pub in Yarran',
  nodes: {
    start: { lines: g => [['', 'Tuesday lunchtime. Two contractors in the dining room, the post in plastic tubs on the end of the bar, and nobody else.'],
      ['shaz', "I'll give it to you straight, darl, because your Gran always has with me."],
      ['shaz', "Winter's thin. Head office is reviewing the bank, and if the branch goes, nobody's driving forty k for a schooner. I'm next."],
      ['shaz', "What keeps me open is the farms using me. Shearers in the rooms, committee dinners, the post counter. Every crew that sleeps in Wirraway is one more reason to shut."],
      ...(F(g.S).kept_trailer ? [['shaz', "Also, Gus was in about his trailer. Twice."]] : F(g.S).helpedStrays ? [['shaz', "Gus was in last night, by the way. Said you fixed his fence. Said it like it hurt him."]] : []),
      ...(g.S.saga.crossing !== 'repaired' ? [['shaz', "And with the crossing out, the mail goes the long way round, and so does half my trade."]] : [])],
      choices: [
        { label: 'Book your shearers and contractors into the Royal', sub: 'About $220 a month dearer than putting them up in Wirraway. The pub gets a steady customer', set: { pubAccount: 1 }, rel: [['shaz', 2], ['marg', 1]], mem: ['shaz', 'Booked the shearing crew and contractors into the Royal.'], to: 'yes' },
        { label: 'Come in when you can, and leave the crews where they are', sub: 'No ongoing cost. It helps a little', set: { pubSome: 1 }, mem: ['shaz', 'Said they would come in when they could.'], to: 'some' },
        { label: "Tell her you can't afford it this year", sub: 'Honest', rel: [['shaz', -1]], mem: ['shaz', "Couldn't afford to use the pub this year."], to: 'no' },
      ] },
    yes: { lines: () => [['shaz', "Ta, darl. I'll tell Hannah. She's been waiting for someone to go first."], ['shaz', "And I'll keep the dining room for the meeting. It's got heating. The hall's got Rhonda's opinions about heating."]], end: true },
    some: { lines: () => [['shaz', "Every bit helps. It's just that bits don't pay the rent."]], end: true },
    no: { lines: () => [['shaz', "No. I know. Nobody can, this year."], ['shaz', 'Everyone gets one free pass with me, darl. That was yours.']], end: true },
  },
};
C.trail = {
  cast: 'col', expr: 'grim', place: 'The ridge fire trail, northern boundary', title: 'The fire trail',
  nodes: {
    start: { lines: g => [['col', "Tanker can't get past the Pappas gate. There's a tree across the trail at the east end and the culvert's gone at the west. If it goes up on the ridge again, I'm not sending anyone down a track with no way out."],
      ['col', "I don't care whose fault the trail is. I care whose job it is. Gus is walking it with you. Good luck."],
      F(g.S).helpedStrays ? ['gus', "We fixed the fence. Might as well look at the trail, Kelly."] : F(g.S).billedGus ? ['gus', "You going to bill me for the walk as well?"] : F(g.S).kept_trailer ? ['gus', "Got your own boots, have you? Or are you borrowing those too?"] : ['gus', "Let's get it over with."]],
      choices: [{ label: 'Walk the trail with Gus', to: 'walk:trail' }] },
  },
};
C.trailAfter = {
  cast: 'gus', expr: 'worried', place: 'The fire trail, eastern end', title: 'What Gus thinks', open: false,
  nodes: {
    start: { lines: g => [['gus', "Twenty-eight grand to do it properly, Col reckons. Grader, a new culvert, and someone to cut that tree. Half of it's mine. Bloody half of it's mine."],
      trust(g.S, 'gus') >= 1 && !F(g.S).billedGus ? ['gus', "You want to split it? Good. Your half starts at the gate, and mine starts when I see yours done. I'll find it by the meeting."] : ['gus', "And I haven't got half. I haven't got a shearing shed. Your Gran'll have a committee for it, I expect."],
      ['gus', "The western end runs into Bluebush. The station's been at the shire about it for years. Don't plan their end without asking them, or you'll hear about it. From Rhonda, mostly."]],
      choices: [{ label: 'Tell him it will go to the district meeting in August', set: { sawTrail: 1 }, to: 'end' }] },
    end: { lines: g => [['', (trust(g.S, 'gus') >= 1 ? 'Gus lifts two fingers off the wheel as he goes.' : 'Gus drives off without waving.') + ' At the gate he stops, winds down the window and shouts something about his father that you do not quite catch.']], end: true },
  },
};
C.bluebush = {
  cast: 'kyle', expr: 'neutral', place: 'Bluebush Station', title: 'Out to Bluebush', open: false,
  nodes: {
    start: { lines: () => [['', "Forty-five minutes west, the bitumen gives out and the country opens: saltbush to the horizon, a line of red sandhills, mulga dark along the creek lines. The station office is a transportable beside the cattle yards. Kyle Hall is welding a gate."],
      ['kyle', "You're the Kelly grandkid. Rhonda said you might come out. She also said you might not."]],
      choices: [
        { label: "Ask what the station needs from the trail, before anyone plans it", sub: 'Ask, rather than tell', set: { asked_kyle_properly: 1 }, rel: [['kyle', 2], ['rhonda', 1]], mem: [['kyle', 'Drove out to ask about the western end of the trail before anyone planned it.'], ['rhonda', 'Went out to Bluebush to ask Kyle properly.']], to: 'asked' },
        { label: 'Ask if his crew can do the western end before summer', sub: 'Direct. The district has asked this before', rel: [['kyle', -1]], mem: ['kyle', 'Came out to ask for the crew.'], to: 'crew' },
      ] },
    asked: { lines: () => [['kyle', "...Not many people ask that."],
      ['kyle', "Our breaks join yours at the western end. If your trail's broken, a fire on the ridge runs straight west into us. We've asked the shire to grade that end since I was a junior ranger. Happy to talk, though."],
      ['kyle', "If your lot are doing the trail properly, we'll grade the western end and bring the dozer for the culvert. That takes a fair bit off the bill. We're not doing it for nothing every time, mind. Fire doesn't care whose fence it is, but people should."]],
      choices: [
        { label: 'Ask him about the fuel on the ridge', to: 'fuel' },
        { label: 'Ask what this country means to his family', to: 'country' },
        { label: 'Thank him, and say you will put it to the meeting', to: 'thanks' },
      ] },
    crew: { lines: () => [['kyle', "Everyone wants the crew. The shire thanked us after January. A couple of families whose fences we saved didn't."], ['kyle', "Ask me again when you've got a plan for your own end. Then we'll talk."]], end: true },
    fuel: { lines: () => [['kyle', "Two years of growth on the ridge since the last cool burn, and the January fire skipped the top country. That's the load that worries me. The trail gets the tanker in. Getting the fuel down before it's needed is what keeps it out."], ['kyle', "Col and I have been arguing about a burn for the cool weather next year. You could come to that argument. It's a good one."]], to: 'thanks' },
    country: { lines: () => [['kyle', "That's a question for the old people, not me. Not with someone I've just met."], ['kyle', "But I'll tell you about the fuel any day you like."]], to: 'thanks' },
    thanks: { lines: () => [['kyle', 'Good. Tell your Gran I said hello. And tell Rhonda you came. She keeps score.']], end: true },
  },
};
C.crossing = {
  cast: 'hannah', expr: 'worried', place: 'Carrow Road crossing', title: 'The Carrow Road crossing', open: 'Hannah is waiting at the top of the crossing, with Rhonda and the bus.',
  nodes: {
    start: { lines: g => [['hannah', "The flash flood after the fire undercut the causeway. The bus won't cross it, and nor will the fuel truck. My two are on that bus an extra forty minutes each way."],
      ['hannah', "I'm not being dramatic. I'm telling you what forty minutes on a bus does to a five-year-old."],
      ['rhonda', "Nineteen years I've been driving that bus over that crossing. It's never been this bad, and nobody has come out to look at it."],
      ['hannah', F(g.S).pubAccount ? "Shaz says you've put your shearers in the Royal. Good. So somebody's gone first." : F(g.S).asked_kyle_properly ? "Rhonda says you went out to Bluebush and actually asked. That's more than the shire's done." : "I keep a note of who turns up. I'm not saying that to be unkind."]],
      choices: [{ label: 'Walk down and look at it with her', to: 'walk:crossing' }] },
  },
};
C.crossingAfter = {
  cast: 'hannah', expr: 'neutral', place: 'Carrow Road crossing', title: "Hannah's numbers", open: false,
  nodes: { start: { lines: () => [['hannah', "Thirty-three thousand to fix it properly. Six properties use Carrow Road."], ['hannah', "If six of us put in, it's fifty-five hundred each. If three of us do, it's eleven. It goes to the district meeting in August, and I'd like to walk in knowing who's with me."]],
    choices: [
      { label: "Tell her you'll back a shared repair", sub: 'A promise, not a payment. The money is settled at the August meeting', set: { backedCrossing: 1 }, rel: [['hannah', 1]], mem: ['hannah', 'Said they would back a shared repair of the crossing, before the meeting.'], to: 'end' },
      { label: "Tell her you'll decide at the meeting", to: 'end' },
    ] },
    end: { lines: () => [['hannah', 'Okay. Thanks for coming down. Most people just ring.']], end: true } },
};
C.crutching = {
  cast: 'tom', expr: 'neutral', place: 'Kurrajong Downs', title: 'Crutching at the Pappas place',
  nodes: {
    start: { lines: g => [['tom', "Nick rang. They're crutching at Pappas's Saturday, before shearing. With the shed gone they're doing it in the yards with a generator. They're short."],
      ['tom', trust(g.S, 'gus') >= 1 ? "Gus won't ask. I'll go. You could come." : "Gus won't ask you. I'm going anyway. Up to you."]],
      choices: [
        { label: 'Go with Tom on Saturday', sub: 'A day of hard work, and about $350 in fuel and a day of Tom’s wages', pay: [['Crutching at the Pappas place: fuel and a day of wages', 'xWages', 350]], set: { crutched_for_gus: 1 }, rel: [['gus', 2], ['tom', 1]], mem: [['gus', 'Turned up to crutch in his yards without being asked.'], ['tom', 'Came crutching at Pappas’s with him.']], to: 'went' },
        { label: "Tell Tom to go, and say you've got your own work", sub: 'Fair enough. Gus notices who comes', mem: ['tom', 'Sent him to crutch at Pappas’s and stayed home.'], to: 'stayed' },
      ] },
    went: { lines: () => [['', "The yards are dust and generator noise and four hundred wethers. Gus shouts at everyone equally, which Nick tells you later is how you know you are being treated as family."], ['gus', "You came Saturday. I had ten dollars with Nick that you would, Kelly. Don't tell him I said so."]], end: true },
    stayed: { lines: () => [['', 'Tom comes back at dark, filthy, and says nothing about it. On Monday he mentions that Gus asked whether you were sick.']], end: true },
  },
};
C.brigade = {
  cast: 'col', expr: 'neutral', place: 'The brigade shed, Yarran', title: 'Tuesday night',
  nodes: {
    start: { lines: g => [['', 'Five people, one tanker, a whiteboard with half of last season still on it. Col is going through the pumps with a torch.'],
      ['col', "Everyone wants the truck. Nobody wants to come to Tuesday training."],
      ['col', g.S.saga.trail === 'repaired' ? "The trail's done, and that's half of it. The other half is people who know what to do when the trail's on fire." : "We're going into summer with a broken trail and five volunteers. I'm not going to sugar it."]],
      choices: [
        { label: 'Put your name down, and come every Tuesday', sub: 'An evening a week of your time, about $400 a month in labour you are not doing on the farm', set: { joinedBrigade: 1, brigade_training: 1 }, rel: [['col', 2], ['kyle', 1]], mem: [['col', "Joined the brigade. Tuesdays, seven o'clock."], ['kyle', 'Joined the Yarran brigade.']], to: 'join' },
        { label: "Say you'll come when the farm allows", sub: 'He has heard that before', mem: ['col', "Said they'd come to training when the farm allows."], to: 'later' },
      ] },
    join: { lines: () => [['col', 'Bring boots. Not those.']], act: g => { g.S.saga.brigade = Math.min(1, g.S.saga.brigade + 0.1); }, end: true },
    later: { lines: () => [['col', "Right. The farm never allows. That's the trouble with farms."]], end: true },
  },
};
C.meeting = {
  cast: 'marg', expr: 'neutral', place: 'Yarran hall', title: 'The district meeting',
  nodes: {
    start: { lines: g => [['', "Thirty people in the hall, the urn going, the honour board from 1919 looking down. Rhonda has the minutes. Gran is in the chair. Gus stands at the back by the door. Hannah sits in the front row with a folder."],
      ...(F(g.S).asked_kyle_properly ? [['', 'Kyle Hall is there too, by the side wall, in a station shirt. Several people look surprised. Rhonda does not.']] : []),
      ['marg', 'Two items. The ridge fire trail, and the Carrow Road crossing. The shire has no money until next financial year, and summer is not waiting for next financial year.']],
      choices: [{ label: 'The fire trail first', to: 'trail' }] },
    trail: { lines: g => [
      ...(kyleCrew(g) ? [['kyle', "The station will grade the western end and bring the dozer for the culvert. That's six thousand off it. We've asked for that end to be done for ten years. Somebody asked us first this time."], ['col', 'Twenty-two thousand, then, to do it properly before November. Eleven each if the two places on it share it.']]
        : F(g.S).asked_kyle_properly ? [['kyle', "We'll talk about the western end when there's a plan for the rest of it."], ['col', 'Twenty-eight thousand to do it properly before November. Fourteen each if the two places on it share it.']]
        : [['col', 'Twenty-eight thousand to do it properly before November. Fourteen each if the two places on it share it.'], ['', 'Someone near the back mutters that the station should do the western end. Nobody has asked the station.']]),
      ['marg', 'Gus? It runs along your fence as much as ours.']],
      choices: [
        { label: g => `Offer to split it with Gus, ${full(trailCost(g) / 2)} each`, sub: 'Whether he can is up to Gus, and to how things stand between you', to: g => (trust(g.S, 'gus') >= 1 && !F(g.S).billedGus ? 'splitYes' : 'splitNo') },
        { label: g => `Pay for all of it, ${full(trailCost(g))}`, sub: 'The trail is fixed. How Gus takes it is another matter', act: g => { const c = trailCost(g); g.pay('Ridge fire trail repair', 'xRepairs', c); const s = g.S.saga; s.trail = 'repaired'; s.spent.district += c; F(g.S).paid_all_trail = 1; if (F(g.S).helpedStrays || F(g.S).crutched_for_gus) { adjust(g.S, [['gus', 1]]); remember(g.S, 'gus', 'Paid for the whole trail, quietly. Gus said he would pay it back in work at shearing.'); F(g.S).gusOwes = 1; } else { adjust(g.S, [['gus', -1]]); remember(g.S, 'gus', 'Paid for the whole trail in front of the district. "So I owe you. Great. That’s how it is now, is it?"'); } }, rel: [['col', 2]], mem: ['col', 'Paid to rebuild the ridge fire trail.'], to: 'crossing' },
        { label: 'Patch it: clear the tree and fill the washout, $6,000', sub: 'Cheap. It will hold a small fire, not a big one', pay: [['Ridge fire trail patched', 'xRepairs', 6000]], act: g => { g.S.saga.trail = 'patched'; g.S.saga.spent.district += 6000; }, mem: ['col', 'Patched the trail rather than rebuild it.'], to: 'crossing' },
        { label: 'Ask Gran to push the shire for a recovery grant', sub: '$3,000 for the engineering report. It might be done by summer, or not. It spends her influence', pay: [['Fire trail engineering report for the grant', 'xOther', 3000]], act: g => { g.S.saga.trail = 'grant'; g.S.saga.spent.district += 3000; }, set: { used_marg_influence: 1 }, rel: [['marg', -1]], mem: [['marg', 'Asked her to spend her influence on a grant for the trail.'], ['gus', 'Sent the trail to the shire and waited.']], to: 'crossing' },
      ] },
    splitYes: { lines: () => [['gus', "I said I'd find my half. I found it. Don't look so surprised, Kelly."], ['', 'A murmur goes round the hall. Somebody at the back says "about time", and nobody is sure who they mean.']], act: g => { const h = trailCost(g) / 2; g.pay('Ridge fire trail repair, your half', 'xRepairs', h); const s = g.S.saga; s.trail = 'repaired'; F(g.S).trailSplit = 1; s.spent.district += h; adjust(g.S, [['gus', 2], ['col', 2]]); if (kyleCrew(g)) { adjust(g.S, [['kyle', 1]]); remember(g.S, 'kyle', 'The station graded the western end of the trail.'); } remember(g.S, 'gus', 'Split the fire trail repair, half each.'); remember(g.S, 'col', 'Got the trail rebuilt with Gus.'); }, to: 'crossing' },
    splitNo: { lines: g => [['gus', F(g.S).billedGus ? "Half? Send me an invoice, Kelly. You're good at those." : "I haven't got it. I haven't got a shed. Tell Marg I said hello."], ['', 'Nobody looks at him. The silence in the hall is the kind that gets remembered.']],
      choices: [
        { label: g => `Pay for all of it, ${full(trailCost(g))}`, act: g => { const c = trailCost(g); g.pay('Ridge fire trail repair', 'xRepairs', c); const s = g.S.saga; s.trail = 'repaired'; s.spent.district += c; F(g.S).paid_all_trail = 1; adjust(g.S, [['gus', -1], ['col', 2]]); remember(g.S, 'gus', 'Paid for the whole trail after he said he could not.'); }, to: 'crossing' },
        { label: 'Patch it for $6,000', pay: [['Ridge fire trail patched', 'xRepairs', 6000]], act: g => { g.S.saga.trail = 'patched'; g.S.saga.spent.district += 6000; }, to: 'crossing' },
        { label: 'Offer to carry his half until after shearing', sub: 'You pay it all now. Gus pays his half back in September, if he can', act: g => { const c = trailCost(g); g.pay("Ridge fire trail repair, carrying Gus's half", 'xRepairs', c); const s = g.S.saga; s.trail = 'repaired'; F(g.S).gusLoan = c / 2; s.spent.district += c; adjust(g.S, [['gus', 2], ['col', 2]]); remember(g.S, 'gus', 'Carried his half of the trail until after shearing.'); }, to: 'crossing' },
      ] },
    crossing: { lines: () => [['hannah', "The crossing. Thirty-three thousand. Six properties use Carrow Road. I've done the numbers. If six of us put in, it's fifty-five hundred each. If three of us do, it's eleven."], ['rhonda', "And before anyone says it, the shire's not coming. I asked. Twice. In writing."]],
      choices: [
        { label: 'Put your hand up for a share', sub: 'What it costs depends on how many others put their hands up', to: g => (crossingTakers(g) >= 5 ? 'crossMost' : 'crossFew') },
        { label: 'Offer your tractor, loader and a week of work instead of cash', sub: 'About $3,000 in fuel and wages. Hannah has to agree', to: g => (trust(g.S, 'hannah') >= 1 ? 'kindYes' : 'kindNo') },
        { label: 'Leave it for the shire next year', sub: 'Free now. The detour and the bus run stay as they are', act: g => { adjust(g.S, [['hannah', -2], ['rhonda', -1]]); remember(g.S, 'hannah', 'Left the crossing for the shire.'); }, to: 'close' },
      ] },
    crossMost: { lines: g => { const n = Math.min(6, crossingTakers(g)), gus = trust(g.S, 'gus') >= 2, rest = n - 3 - (gus ? 1 : 0);
      const others = rest <= 0 ? '' : rest === 1 ? ', one of the Wirraway Road families' : ', both Wirraway Road families';
      return [['', `Hands go up around the hall: yours, Hannah's, Rhonda's for the hall committee${others}${gus ? ", and then, from the back, after a long moment, Gus's" : ''}. ${n === 6 ? 'All six properties.' : 'Five properties.'}`], ['hannah', n === 6 ? 'Fifty-five hundred each, then. Everyone. I did not think I would see that.' : 'Sixty-six hundred each, then. That I can do.']]; },
      act: g => { const n = Math.min(6, crossingTakers(g)), c = CROSSING / n; g.pay(`Carrow Road crossing repair, a ${n === 6 ? 'sixth' : 'fifth'} share`, 'xRepairs', c); g.S.saga.crossing = 'repaired'; g.S.saga.spent.district += c; F(g.S).paid_crossing_share = 1; adjust(g.S, [['hannah', 2], ['rhonda', 1]]); remember(g.S, 'hannah', 'Put a hand up for the crossing, and others followed.'); if (trust(g.S, 'gus') >= 2) remember(g.S, 'gus', 'Put his hand up for the crossing after you did.'); }, to: 'close' },
    crossFew: { lines: () => [['', 'Three hands. Yours, Hannah’s, and one of the Wirraway Road families. Gus looks at the floor. Other people look at Gus.'], ['hannah', "Eleven each, then. I'll find it. I don't know how yet."]], act: g => { const c = CROSSING / 3; g.pay('Carrow Road crossing repair, a third share', 'xRepairs', c); g.S.saga.crossing = 'repaired'; g.S.saga.spent.district += c; F(g.S).paid_crossing_share = 1; adjust(g.S, [['hannah', 2]]); remember(g.S, 'hannah', 'Paid a third of the crossing when others would not.'); remember(g.S, 'gus', 'Watched you pay for a crossing he uses.'); }, to: 'close' },
    kindYes: { lines: () => [['hannah', "Done. A loader's worth more to me than a cheque, as long as you actually turn up with it. I'll put it in writing."], ['rhonda', "And I'll bring the sandwiches. Somebody has to."]], pay: [['Carrow Road crossing: fuel and wages for a week of works', 'xWages', 3000]], act: g => { g.S.saga.crossing = 'repaired'; g.S.saga.spent.district += 3000; F(g.S).paid_crossing_share = 1; adjust(g.S, [['hannah', 2], ['rhonda', 1]]); remember(g.S, 'hannah', 'Brought the loader and did a week of work on the crossing.'); remember(g.S, 'rhonda', 'Turned up for the crossing works.'); }, to: 'close' },
    kindNo: { lines: () => [['hannah', "No offence, but I need money, not promises. I've had plenty of promises."]],
      choices: [
        { label: 'Put in a third share, $11,000', pay: [['Carrow Road crossing repair, a third share', 'xRepairs', 11000]], act: g => { g.S.saga.crossing = 'repaired'; g.S.saga.spent.district += 11000; F(g.S).paid_crossing_share = 1; adjust(g.S, [['hannah', 1]]); remember(g.S, 'hannah', 'Put in a third for the crossing.'); }, to: 'close' },
        { label: 'Leave it for the shire', act: g => { adjust(g.S, [['hannah', -2]]); remember(g.S, 'hannah', 'Left the crossing for the shire.'); }, to: 'close' },
      ] },
    close: { expr: g => (g.S.saga.trail === 'repaired' && g.S.saga.crossing === 'repaired' ? 'smiling' : g.S.saga.crossing !== 'repaired' && g.S.saga.trail !== 'repaired' ? 'stern' : 'neutral'),
      lines: g => [['marg', g.S.saga.trail === 'repaired' && g.S.saga.crossing === 'repaired' ? "Both items carried. I've chaired a lot of these meetings, and that is the first time it has happened before Christmas." : g.S.saga.crossing !== 'repaired' && g.S.saga.trail !== 'repaired' ? "That's what we can do, apparently. Rhonda has it in the minutes. Tea's in the urn." : "That's what we can do. Rhonda has it in the minutes. Tea's in the urn."], ['shaz', "Dining room's open after, darls. It's got heating."]], end: true },
  },
};
C.workingBee = {
  cast: 'rhonda', expr: 'laughing', place: 'Yarran hall', title: 'The hall roof',
  nodes: {
    start: { lines: () => [['rhonda', "The hall roof leaks over the honour board. Which is a disgrace. Working bee Saturday: we're replacing six sheets and the gutter on the south side."],
      ['rhonda', "I've told everyone you're coming, so you'd better."]],
      choices: [
        { label: 'Turn up on Saturday with a ladder and the ute', sub: 'A day off the farm, about $500 in labour and screws', pay: [['Hall working bee: a day of labour and materials', 'xWages', 500]], set: { working_bee: 1 }, rel: [['rhonda', 2], ['marg', 1], ['shaz', 1]], mem: [['rhonda', 'Came to the hall working bee with a ladder.'], ['marg', 'Went to the hall working bee.']], to: 'went' },
        { label: "Send a cheque for the sheets instead", sub: '$800, and you keep the day', pay: [['Donation to the hall roof', 'xOther', 800]], rel: [['rhonda', 1]], mem: ['rhonda', 'Sent a cheque for the hall roof.'], to: 'cheque' },
        { label: "Say you can't make it", rel: [['rhonda', -1]], mem: ['rhonda', 'Missed the hall working bee.'], to: 'no' },
      ] },
    went: { lines: () => [['', 'Eleven people, two ladders that should be thrown out, and a barbecue. By three the roof is sound. Rhonda tells three stories about your grandfather, two of which might be true.'], ['rhonda', "Your grandfather ate like a shearer and paid like a squatter. Your grandmother made up for both. You're shaping up more like her."]], end: true },
    cheque: { lines: () => [['rhonda', "Lovely. Money doesn't hold a ladder, mind. But lovely."]], end: true },
    no: { lines: () => [['rhonda', "No? Right. I'll tell them something. I'm good at telling them something."]], end: true },
  },
};

// --- Next summer: Gran's promise comes due ---
// In March she said: "Give it until next summer. If you still want to sell, I'll sign whatever you put in front
// of me." After the first December, she brings the folder back out. Selling ends the story there.
// The last December: did the fire stay off the place (held at the trail, or turned by the wind)?
const heldFire = g => !/crossed/.test(((g.S.saga.mem.col || []).slice(-1)[0] || {}).text || '');
const friends = g => DISTRICT_PEOPLE.filter(id => id !== 'marg' && trust(g.S, id) >= 2).length;
C.summer = {
  cast: 'marg', expr: 'thoughtful', place: 'The verandah, Kurrajong Downs', title: 'Next summer',
  nodes: {
    start: { lines: g => [['', `The year is nearly out. ${heldFire(g) ? 'The hill paddocks are brown, not black, and the smoke from the ridge has cleared.' : 'The hill paddocks are black again, and the smell of smoke has got into the curtains.'} Gran comes out with a mug of tea for you and the folder from March.`],
      ['marg', "It's summer. I said I'd ask, so I'm asking."],
      ['marg', "Craig's papers. I haven't touched them. And your old office rang the house on Tuesday. They'd have you back in February, same desk. I wrote the number down."],
      ['marg', friends(g) >= 3 ? 'Before you say anything: Rhonda knows, so the whole district knows, and half of them have rung me to say they hope you stay. I told them it was none of their business. It is a bit their business.'
        : friends(g) >= 1 ? "Some people would miss you. More than you'd think. I'm not going to tell you who." : "Nobody's going to beg you to stay. That's not how it works out here. They'll just notice if you go."],
      ['marg', "If you still want to sell, I'll sign whatever you put in front of me. I meant it in March and I mean it now."]],
      choices: [
        { label: "Tear up Craig's papers. You're staying", sub: 'Kurrajong Downs stays in the family, and the story goes on to a second year', set: { staying: 1, kept_promise_marg: 1 }, rel: [['marg', 2], ['tom', 1]], mem: [['marg', "Tore up Craig's papers. Staying."], ['tom', "Heard they're staying on."]], act: g => record(g.S, { kind: 'milestone', h: 'Staying on', b: "Next summer came, and you tore up the agent's papers." }), to: 'stay' },
        { label: 'Ask her for one more year before you decide', sub: 'Honest. The papers go back in the drawer, and the second year starts', set: { notYet: 1, kept_promise_marg: 1 }, mem: ['marg', 'Asked for one more year before deciding.'], to: 'notYet' },
        { label: 'Put the papers in front of her', sub: 'She signs, as she promised. The place goes on the market, and the second year is your last here', set: { soldUp: 1, sold_up: 1 }, rel: [['marg', -1], ['tom', -2]], mem: [['marg', 'Asked her to sign. She did.'], ['tom', 'Told him the place is being sold.']], act: g => { const s = g.S.saga; s.ending = 'sold'; record(g.S, { kind: 'setback', h: 'Kurrajong Downs is for sale', b: 'Next summer came, and Gran signed the listing, as she said she would.' }); }, to: 'sell' },
      ] },
    stay: { expr: 'smiling', lines: g => [['', 'The papers go into the stove. It is forty degrees and the stove is not lit, so Gran has to light it, which she does without a word.'],
      ['marg', g.S.saga.promise === 'farm' ? "You said the farm first. Fine. But you'll find the district doesn't stop at our fence. It never did." : "Good. I'll ring the office in Sydney and tell them. No, I won't. You will."],
      ['marg', "Next year I'm going to ask you for something, and you're going to say yes."]], end: true },
    notYet: { lines: () => [['', 'Gran puts the folder back in the drawer with your grandfather\'s things, the place where things go that can wait.'],
      ['marg', "Another year. That's fair. I gave your grandfather a year when he brought me out here, and look at me."]], end: true },
    sell: { expr: 'tired', lines: g => [['', 'Gran takes the pen out of her cardigan pocket. She reads every page, because she always reads every page, and then she signs where Craig has put the little yellow flags.'],
      ['marg', "There. I said I would."],
      ['marg', trust(g.S, 'tom') >= 2 ? "Tell Tom yourself, and tell him before Rhonda does. And see Craig puts him in the contract with the stock. Your grandfather owed him that much." : "Tell Tom yourself. Before Rhonda does."],
      ['', "Craig lists Kurrajong Downs in March. It will take the year to sell and settle. Until then the place is yours to run, and the district carries on around it, the way it did before you came home."]], end: true },
  },
};

// --- Year two ---
// The second year plays out from the next-summer choice:
//   staying  (tore up the papers): Gran hands over a piece of the district, and in October the place itself.
//   notYet   (one more year): the question stays open. Sydney rings in June; Hannah and Tom need an answer; and
//            next summer the folder comes out again, unless the player has already answered it.
//   sold     (Gran signed): a last year. The listing, Tom's future, the offers, and Gran packing up the house.
// s.decided is the notYet player's later answer ('stay' or 'sell'); s.ending is 'sold' or, for a notYet player who
// sells at the second summer, 'leaving'.
export const pathOf = g => { const s = g.S.saga, f = s.flags; return s.ending === 'sold' ? 'sold' : s.ending === 'leaving' || s.decided === 'sell' ? 'leaving' : f.notYet && s.decided !== 'stay' ? 'open' : 'stay'; };
const selling = g => ['sold', 'leaving'].includes(pathOf(g));
const notSold = g => g.S.saga.ending !== 'sold';
C.yearTwo = {
  cast: 'marg', expr: 'tired', place: 'The kitchen, Kurrajong Downs', title: 'Gran',
  nodes: {
    start: { lines: g => [['', 'Gran had a fall in the woolshed in February. Nothing broken, the doctor says, but she drives at night less now, and she has started leaving the folder on the table where you can see it.'],
      ['marg', "I've been mayor for six years and chair of the recovery committee since the smoke cleared. I can do one of them properly. Not both."],
      ['marg', F(g.S).notYet ? "You asked for another year, and you've got it. But the district doesn't wait while you make up your mind, so I'm asking anyway. Even if you go, the year's still yours to spend." : g.S.saga.promise === 'farm' ? "You tore up Craig's papers in December. You said the farm first, and you meant it, and the farm's on its feet. So I'm asking." : g.S.saga.promise === 'learn' ? "You tore up Craig's papers in December. You asked me how to hold it together. This is the part where I hand you a piece of it." : "You tore up Craig's papers in December. I'm asking what staying means now."]],
      choices: [
        { label: 'Take the chair of the fire recovery committee', sub: 'Your name on the hard decisions this year. About $300 a month in time off the farm', set: { committee: 1 }, rel: [['marg', 2], ['rhonda', 1], ['col', 1]], mem: [['marg', 'Took the chair of the fire recovery committee from her.'], ['rhonda', 'Took over the recovery committee.']], to: 'chair' },
        { label: "Say you'll back her up, but you can't chair it", sub: 'Help without the title', set: { committeeHelp: 1 }, rel: [['marg', 1]], mem: ['marg', "Said they'd back her up on the committee, but not chair it."], to: 'help' },
        { label: "Tell her honestly that the farm needs all of you this year", set: { committeeNo: 1 }, rel: [['marg', -1]], mem: ['marg', 'Said the farm needed all of them this year.'], to: 'no' },
      ] },
    chair: { expr: 'smiling', lines: () => [['marg', "Good. Rhonda will run you ragged, and Gus will shout at you in public. Let him. Hannah will tell you when you're wrong. Listen to her."], ['marg', "And you'll find out who only liked you because of me. That's useful too."]], end: true },
    help: { expr: 'thoughtful', lines: () => [['marg', "Then I'll keep the chair one more year and you'll do the driving. I'm not proud. I'm seventy-seven."]], end: true },
    no: { expr: 'stern', lines: () => [['marg', 'All right.'], ['', 'She picks up the folder and takes it with her. It is the first time you have seen her look her age.']], end: true },
  },
};
C.tomShare = {
  cast: 'tom', expr: 'worried', place: 'The woolshed, Kurrajong Downs', title: 'What Pat said',
  nodes: {
    start: { lines: g => [['', 'Tom asks to see you after work, which has never happened before. He has a beer for each of you and doesn’t open his.'],
      ['tom', "Your grandfather said I'd get a share one day. Of the place. He said it twice, once at the Royal with Gus there, so I didn't make it up."],
      ['tom', "It was never written down. I'm not asking for the place. I'm asking whether I've got a future here, or whether I should go and get one somewhere else while I'm young enough."],
      ...(F(g.S).overrode_tom ? [['tom', "You told me the first week that you'd be making the decisions. So I'm asking the person who makes them."]] : []),
      ...(pathOf(g) === 'open' ? [['tom', "And your Gran says you haven't decided whether you're staying. I can't plan round a maybe. Nobody can."]] : [])],
      choices: [
        { label: 'Write it down: a share of the wool cheque every year from now on', sub: 'About $2,400 a year, paid monthly, and his name on a piece of paper at last', set: { tomShare: 1 }, rel: [['tom', 3], ['marg', 1]], mem: [['tom', 'Wrote down the share Pat promised him.'], ['marg', "Kept Pat's word to Tom."]], act: g => { g.S.staff.morale = Math.min(100, (g.S.staff.morale || 70) + 15); }, to: 'yes' },
        { label: "Promise to sort it out properly with Gran and Sunil by next year", sub: 'Honest, and he will wait. Once', set: { tomLater: 1 }, rel: [['tom', 1]], mem: ['tom', 'Promised to sort out the share with Gran and Sunil by next year.'], to: 'later' },
        { label: "Tell him there isn't a share to give", sub: 'True, perhaps. He has an offer from a station out west', rel: [['tom', -3]], mem: ['tom', "Was told there wasn't a share to give."], act: g => { g.S.staff.morale = Math.max(0, (g.S.staff.morale || 70) - 20); }, to: 'no' },
      ] },
    yes: { lines: () => [['', 'Tom reads the page twice, folds it into his shirt pocket, and opens his beer.'], ['tom', 'Right.'], ['', 'From Tom, that is everything.']], end: true },
    later: { lines: () => [['tom', "Next year, then. I'll hold you to it. Your Gran will too."]], end: true },
    no: { lines: () => [['tom', "Right. Thanks for telling me straight."], ['', 'He finishes the season. In the yards you notice he has stopped telling you what he thinks.']], end: true },
  },
};
C.carrow = {
  cast: 'marg', expr: 'thoughtful', place: 'Over the creek, the Carrow place', title: 'The Carrow place', env: 'abandoned-homestead',
  nodes: {
    start: { lines: g => [['', "Neil Carrow rings from Dubbo. He hasn't set foot on the place since the millennium drought, and he says so before you ask."],
      ['', '"The windmill on the bore\'s stopped and the fences are down to the wire," he says. "Would someone look after it till it sells? Check the waters, keep the gates shut. You could run a few sheep on it for nothing."'],
      ['marg', "Neil owes half this district money and the other half an apology. He'll never pay either. The land isn't to blame, though."],
      ...(trust(g.S, 'hannah') >= 2 || trust(g.S, 'gus') >= 2 ? [['marg', "Gus and Hannah are both short of feed. If you took it on, they'd send stock. They'd pay agistment, too, if it's you asking."]] : [])],
      choices: [
        { label: "Take it on: fix the bore, check the waters, and take in the neighbours' stock", sub: 'About $400 a month in fuel and repairs. Gus and Hannah pay agistment if they trust you', set: { carrowCare: 1 }, pay: [['Carrow place: bore pump and gate repairs', 'xRepairs', 2500]], rel: [['marg', 1], ['hannah', 1]], mem: [['marg', 'Took on the Carrow place till it sells.'], ['hannah', 'Took her ewes on agistment at the Carrow place.']], to: 'yes' },
        { label: 'Tell Neil to ring Craig and sell it', sub: 'Not your problem', mem: ['marg', 'Left the Carrow place to Craig.'], to: 'no' },
      ] },
    yes: { lines: () => [['', 'The windmill at the Carrow bore turns for the first time in twenty years. Tom stands and watches it for a full minute, which for Tom is a celebration.']], end: true },
    no: { lines: () => [['marg', "Fair enough. Craig will put it in the paper with a photo taken in 1998."]], end: true },
  },
};
C.bank = {
  cast: 'diane', expr: 'concerned', place: 'The Rural Bank, Yarran branch', title: 'The branch review',
  nodes: {
    start: { lines: g => [['diane', "I'm not supposed to tell you this, so I'll say it as if it's public, because it will be by Friday. Head office is reviewing the Yarran branch. They count transactions and accounts. They don't count anything else."],
      ['diane', "If enough of the district's farm business is banked here, through this branch, with me, the numbers hold. If people move to phone banking in Dubbo, they don't."],
      ['shaz', "If the bank goes, I'm next. Nobody drives forty k for a schooner, darl."],
      ...(selling(g) ? [['diane', "I know the place is going. Your accounts are here until it settles, and whoever buys it will bank somewhere. It may as well be here."]] : [])],
      choices: [
        { label: 'Ask Gus and Hannah to move their accounts back to the branch with you', sub: 'Whether they will depends on how they feel about you', to: g => (trust(g.S, 'gus') + trust(g.S, 'hannah') >= 4 ? 'rallied' : 'tried') },
        { label: 'Write to head office as committee chair', if: g => F(g.S).committee, sub: 'Your name on the letter, with Marg and Rhonda behind it', set: { bankLetter: 1 }, rel: [['diane', 1], ['rhonda', 1]], mem: ['diane', 'Wrote to head office about the branch as recovery committee chair.'], to: 'letter' },
        { label: "Keep your own accounts here, and leave it at that", rel: [['diane', 1]], to: 'own' },
      ] },
    rallied: { lines: () => [['', 'Gus moves the Pappas accounts back the same week, loudly, so the whole bar hears about it. Hannah moves hers with a spreadsheet showing it costs her eleven dollars a year more and that she does not care.'], ['diane', "That's the first good week I've had since the fire."]], act: g => { g.S.saga.flags.bankRally = 1; adjust(g.S, [['diane', 2], ['shaz', 1]]); remember(g.S, 'diane', 'Got Gus and Hannah to move their accounts back to the branch.'); }, end: true },
    tried: { lines: g => [['', `${trust(g.S, 'gus') >= 2 ? 'Gus moves his accounts back, loudly.' : 'Gus says he will think about it, which means no.'} ${trust(g.S, 'hannah') >= 2 ? 'Hannah moves hers the next morning.' : 'Hannah says the Dubbo rate is better and she has the spreadsheet to prove it.'}`], ['diane', "It helps. I don't know yet if it helps enough."]], act: g => { adjust(g.S, [['diane', 1]]); g.S.saga.flags.bankTried = 1; }, end: true },
    letter: { lines: () => [['diane', "A letter from the recovery committee chair, with the mayor copied in. They'll read that, at least. Whether it changes the count is another question."]], end: true },
    own: { lines: () => [['diane', "Thank you. Truly. One account doesn't move a review. But thank you."]], end: true },
  },
};
C.store = {
  cast: 'shaz', expr: 'wry', place: 'The old general store, Main Street', title: 'The store',
  nodes: {
    start: { lines: g => [['', "The old general store still has its fuel bowser out the front and its last specials written on the window in shoe polish. Shaz has the key. Mel from the farm shop has a clipboard."],
      ['shaz', "Mel and I have been talking about this place for a year. Post counter, fuel, bread from her mill, the basics. Run it together. We need fifteen thousand to fit it out and get the bowser certified, and we can find ten."],
      ['mel', "The flour's sorted. The fridges are the problem. And the bowser. And the floor. But mostly the fridges."],
      ...(g.S.saga.pubOpen ? [] : [['shaz', "The Royal's gone, darl. This is the last go I've got in me."]])],
      choices: [
        { label: 'Put in $15,000 as a silent partner', sub: 'The whole fit-out. A small share of the takings once it opens, if the town holds', pay: [['Share in reopening the Yarran store', 'xOther', 15000]], set: { storeShare: 15000 }, rel: [['shaz', 2], ['mel', 2], ['marg', 1]], mem: [['shaz', 'Put up the money to reopen the store with her and Mel.'], ['mel', 'Backed the store reopening.']], to: 'all' },
        { label: 'Put in the $5,000 they are short', sub: 'Their gap, no more. A smaller share', pay: [['Share in reopening the Yarran store', 'xOther', 5000]], set: { storeShare: 5000 }, rel: [['shaz', 1], ['mel', 1]], mem: ['shaz', 'Put in the five thousand they were short for the store.'], to: 'gap' },
        { label: 'Wish them luck', sub: 'They will try anyway, with less', mem: ['shaz', 'Wished them luck with the store.'], to: 'luck' },
      ] },
    all: { lines: () => [['mel', "Oh my god. Fridges. We can have actual fridges."], ['shaz', 'You know you might lose that, darl.'], ['', 'You say you know. Shaz looks at you for a while, then puts the key in your hand to open the door.']], act: g => { g.S.saga.store = 'opening'; }, end: true },
    gap: { lines: () => [['shaz', "That gets the bowser certified. The fridges are second-hand from Dubbo, but they'll do."]], act: g => { g.S.saga.store = 'opening'; }, end: true },
    luck: { lines: () => [['shaz', "Ta. We'll need it."]], act: g => { g.S.saga.store = g.S.saga.pubOpen && g.S.saga.pub > 0.5 ? 'opening' : 'shut'; }, end: true },
  },
};
C.hannahChoice = {
  cast: 'hannah', expr: 'worried', place: "Hannah's kitchen", title: 'The option to buy',
  nodes: {
    start: { lines: g => [['', 'Hannah has the lease papers on the kitchen table, two spreadsheets and a cold cup of tea.'],
      ['hannah', "The option to buy runs out in November. Matt says it's my call, because I'm the one who's here. The school's at thirteen. Below ten, the department reviews it."],
      ['hannah', g.S.saga.crossing === 'repaired' ? "The crossing's fixed, the bus is on the short run, and Ruby's stopped crying on Sundays. That counts." : "The crossing's still out. Jack's on that bus an hour and a half a day. That counts too."],
      ['hannah', selling(g) ? "And you're selling. Everyone knows. So I'm not asking you to stay. I'm asking who's going to be on the other side of my fence." : pathOf(g) === 'open' ? "If you're selling, or thinking about it, just tell me. Your Gran won't say, and I'd rather know now." : "You're staying, Rhonda says. Good. Then I can ask you properly."]],
      choices: [
        { label: "Offer to share machinery and labour with her for the next three years", sub: 'Your seeder and Tom for her sowing, her trailer and casuals for yours. About $2,500 a year in fuel and time', set: { hannahShare: 1 }, pay: [['Machinery share with Hannah Delaney: fuel and wages', 'xWages', 2500]], rel: [['hannah', 2], ['tom', 1]], mem: ['hannah', 'Offered to share machinery and labour for three years.'], to: 'share' },
        { label: "Tell her you're staying, and that the district needs her family", if: g => pathOf(g) === 'stay', set: { toldHannahStaying: 1 }, rel: [['hannah', 1]], mem: ['hannah', 'Told her they were staying.'], to: 'stay' },
        { label: "Tell her you're staying. Mean it this time", sub: "A promise. It answers the question you asked Gran to leave open", if: g => pathOf(g) === 'open', act: g => { g.S.saga.decided = 'stay'; F(g.S).toldHannahStaying = 1; }, rel: [['hannah', 2], ['marg', 1]], mem: [['hannah', 'Told her they were staying, and meant it.'], ['marg', "Told Hannah they're staying before telling her."]], to: 'stayNow' },
        { label: 'Tell her the truth, and that you will push for a buyer who farms it', sub: 'Honest. What she does with it is up to her', if: selling, set: { toldHannahTruth: 1 }, rel: [['hannah', 1]], mem: ['hannah', 'Told her the truth about the sale.'], to: 'truth' },
        { label: 'Tell her to do what the numbers say', sub: 'Honest. Hard to hear', mem: ['hannah', 'Told her to follow the numbers.'], to: 'numbers' },
      ] },
    share: { lines: () => [['hannah', "That changes the numbers. I'll run them again tonight."], ['hannah', "Thank you. I mean it. I'm writing it down, mind."]], end: true },
    stay: { lines: () => [['hannah', "Okay. That helps. It's not a number, but it helps."]], end: true },
    stayNow: { lines: () => [['hannah', "You've decided? Properly?"], ['', 'You say you have. It is the first time you have said it out loud, and it is to Hannah Delaney in her kitchen, not to Gran.'], ['hannah', "Then you'd better go and tell your Gran before Rhonda does. Go on."]], end: true },
    truth: { lines: () => [['hannah', "Thanks. Whoever it is, I'll be over the fence with a spreadsheet the day they move in."], ['hannah', "And if it's Gus and me who end up buying a bit of it, don't act surprised. I've been running those numbers too."]], end: true },
    numbers: { lines: () => [['hannah', "Yeah. That's what I'd say too. I just wanted someone else to say it."]], end: true },
  },
};
C.burn = {
  cast: 'col', expr: 'neutral', place: 'The ridge, above the trail', title: 'Getting the fuel down',
  nodes: {
    start: { lines: g => [['', 'A still, cool morning. Col has a map spread on the bonnet of the brigade ute and a thermos of something that is not coffee. ' + (kyleCrew(g) || trust(g.S, 'kyle') >= 1 ? 'Kyle has brought two of his rangers and his own map.' : 'Kyle Hall is there with one ranger, and he is listening more than talking.')],
      ['col', `Two years of fuel on the ridge, and the January fire skipped the top country. If we're going to get it down, it's now, before the spring growth${g.S.saga.trail === 'blocked' ? '' : ', with the trail open'} and a cool change coming.`],
      ['kyle', "Small patches, early, on the cool days, with the trail as the break. If we get the weather, three days."],
      ['col', g.S.saga.trail === 'repaired' ? 'Trail is good enough to burn off. That makes it possible.' : g.S.saga.trail === 'patched' ? "I'll be honest, I don't love burning off a patched trail. We'll keep it small." : "Without the trail we can't burn off the ridge safely. We can slash the edges and hope."]],
      choices: [
        { label: g => g.S.saga.trail === 'blocked' ? 'Pay a contractor to slash a break along the ridge, $9,000' : 'Join the burn with your unit and pay the fuel and permits, $4,000', sub: g => g.S.saga.trail === 'blocked' ? 'The best you can do without the trail' : 'Three days, the brigade and the station crew, and your tank on the back of the ute', act: g => { const blocked = g.S.saga.trail === 'blocked', c = blocked ? 9000 : 4000; g.pay(blocked ? 'Contract slashing along the ridge' : 'Hazard-reduction burn on the ridge: fuel and permits', 'xRepairs', c); g.S.saga.hazard = blocked ? 'slashed' : 'burnt'; g.S.saga.spent.district += c; adjust(g.S, [['col', 2], ['kyle', 1]]); remember(g.S, 'col', blocked ? 'Paid to slash a break on the ridge.' : 'Did the ridge burn with the brigade and the station.'); remember(g.S, 'kyle', blocked ? 'Paid for slashing on the ridge.' : 'Burnt off the ridge with the station crew.'); }, to: 'done' },
        { label: "Leave the ridge as it is this year", sub: 'Free. Col will remember', act: g => { g.S.saga.hazard = 'none'; adjust(g.S, [['col', -1]]); remember(g.S, 'col', 'Left the ridge fuel for another year.'); }, to: 'left' },
      ] },
    done: { lines: g => [['', g.S.saga.hazard === 'burnt' ? 'Three days of smoke, slow and low, black patches stepping along the ridge, the trail holding them like a ruled line. On the third evening Kyle and Col argue for an hour about one patch and agree on everything else.' : "The contractor's slasher runs for a week. It is not a burn, and Col says so, but it is something."], ['kyle', "That'll do. Good work."]], end: true },
    left: { lines: () => [['col', "Your call. It's always somebody's call."]], end: true },
  },
};
C.nick = {
  cast: 'gus', expr: 'worried', place: 'The Pappas place', title: 'Nick',
  nodes: {
    start: { lines: g => [['', "Gus is sitting on the tailgate by his father's four rows of vines, which is where he sits when something is wrong."],
      ['gus', "Nick's got a job offer in Sydney. Warehouse. Good money. Twenty-four years old and he wants to go and stack boxes."],
      ['gus', selling(g) ? (trust(g.S, 'gus') >= 2 ? "You're going back yourself, Kelly, so don't look at me like that. But you tried it here. Talk to him. Tell him what you'd tell yourself." : "Never mind. You're off back to Sydney anyway.") : trust(g.S, 'gus') >= 2 ? "I'm asking you because you're the only person under fifty who's moved here instead of away. Talk to him. Or give him something worth staying for. I don't know." : "Never mind. Not your business, Kelly."]],
      choices: [
        { label: 'Offer Nick casual work through shearing and sowing, alongside Tom', sub: 'About $3,600 over the season. Tom and Nick are mates', if: g => trust(g.S, 'gus') >= 2 && !selling(g), set: { hiredNick: 1 }, pay: [['Casual wages: Nick Pappas through shearing and sowing', 'xWages', 3600]], rel: [['gus', 2], ['tom', 1]], mem: [['gus', 'Gave Nick work alongside Tom.'], ['tom', 'Took on Nick for the season.']], to: 'hired' },
        { label: 'Go and tell Nick what ten years in Sydney is actually like', sub: 'You would know', set: { toldNick: 1 }, rel: [['gus', 1]], mem: ['gus', 'Told Nick the truth about Sydney.'], to: 'city' },
        { label: "Tell Gus that Nick might come back if he goes and sees something first", rel: [['gus', 0]], mem: ['gus', 'Said Nick might come back if he went and saw something first.'], to: 'go' },
        { label: 'Leave it with Gus', to: 'leave' },
      ] },
    hired: { lines: () => [['', 'Nick turns up on Monday at six with Tom, and by Friday the two of them have rebuilt the Top Hill yards without being asked. Gus pretends he had nothing to do with it.'], ['gus', "He says he'll go to Sydney next year. He said that last year."]], end: true },
    city: { lines: () => [['', "You find Nick at the sheep yards and tell him the truth: the rent, the train at six-forty, the flat where you never met the neighbours, the job that was fine. Also the harbour on a winter morning, and that you don't regret going. He listens to all of it."],
      ['gus', "He says you made it sound good and bad at the same time. I said that's what makes it true. Thanks, Kelly."]], end: true },
    go: { lines: () => [['gus', "Maybe. My father went to Melbourne for two years before he came here. Came back with a wife and a vine cutting. Maybe."]], end: true },
    leave: { lines: () => [['gus', 'Yeah.']], end: true },
  },
};

// --- Year two, staying: Gran hands over the place ---
C.handover = {
  cast: 'marg', expr: 'tired', place: 'The kitchen, Kurrajong Downs', title: "Sunil's papers",
  nodes: {
    start: { lines: g => [['', "Sunil comes out from Yarran on a Thursday with his laptop and a folder thicker than Craig's ever was. Gran has made a sponge, which means it is serious."],
      ['marg', "I'm seventy-seven, and I had a fall in February, and I'm not going to pretend either of those things didn't happen."],
      ['sunil', 'Your grandmother wants the place to go to you now, not in a will. A family company, you as director, her as a director for as long as she wants. It costs about thirty-five hundred to set up properly. It saves a great deal more later, and a great deal of arguing.'],
      ['marg', F(g.S).tomLater ? "And you promised Tom you'd sort out what Pat said to him. This is where you do it, with Sunil writing it down." : F(g.S).tomShare ? "You've already put Tom's share on paper. Sunil will fold it in, so it stands whatever happens to me." : "Tom will want to know where he stands. He always does, and he never asks."]],
      choices: [
        { label: g => (F(g.S).tomLater || F(g.S).tomShare ? "Sign it, with Tom's share written into it" : 'Sign it, and put Tom in it as well'), sub: 'About $3,500 in fees. Kurrajong Downs becomes yours to run, on paper as well as in fact', set: { handover: 1, tomShare: 1 }, pay: [['Family company and succession plan: Sunil and the solicitor', 'xOther', 3500]], rel: [['marg', 2], ['tom', 2], ['sunil', 1]], mem: [['marg', 'Signed the succession papers with her.'], ['tom', "Put Pat's promise into the company papers."]], act: g => { g.S.staff.morale = Math.min(100, (g.S.staff.morale || 70) + 10); record(g.S, { kind: 'milestone', h: 'Kurrajong Downs is yours', b: 'Gran signed the place over, with Tom written in.' }); }, to: 'signed' },
        { label: "Tell her there's no hurry", sub: "Kind, and she won't thank you for it", rel: [['marg', -1]], mem: ['marg', "Said there was no hurry over the papers."], act: g => { if (F(g.S).tomLater) { adjust(g.S, [['tom', -2]]); remember(g.S, 'tom', 'The share was put off again.'); } }, to: 'noHurry' },
      ] },
    signed: { expr: 'smiling', lines: g => [['', 'Gran signs first, in the careful hand she uses for the shire. Then she pushes the pen across to you and cuts the sponge while you read.'],
      ['marg', "There. Now when the phone rings, it's for you."],
      ...(F(g.S).tomLater ? [['', "Tom reads his page in the yards that evening, twice, and folds it into his shirt pocket. He doesn't say anything. He doesn't have to."]] : [])], end: true },
    noHurry: { expr: 'stern', lines: g => [['marg', 'There is always a hurry at seventy-seven, love. You just can\'t hear it yet.'], ['', 'Sunil packs up his laptop very quietly.'], ...(F(g.S).tomLater ? [['', 'Tom hears about it from Rhonda by the weekend.']] : [])], end: true },
  },
};

// --- Year two, still deciding: Sydney rings, and the folder comes out again ---
C.office = {
  cast: 'marg', expr: 'thoughtful', place: 'The kitchen, Kurrajong Downs', title: 'Sydney rings',
  nodes: {
    start: { lines: () => [['', "It's the office. Your old manager, sounding exactly the same, on a line that keeps dropping out. There's a role from February. Senior, more money, the harbour out the window. They need an answer by the end of the month."],
      ['', 'Gran is at the sink, pretending to wash a mug that is already clean.'],
      ['marg', "I'm not listening. I'm just standing here."]],
      choices: [
        { label: 'Turn it down for good', sub: 'The question you asked her to leave open is answered. You are staying', act: g => { g.S.saga.decided = 'stay'; }, rel: [['marg', 2], ['tom', 1]], mem: [['marg', 'Turned down the Sydney job for good.'], ['tom', 'Heard they turned down a job in Sydney.']], to: 'stay' },
        { label: 'Ask for contract work instead, two days a week from here', sub: 'About $2,400 a month, and two days a week of you somewhere else. The question stays open', set: { contract: 1 }, mem: ['marg', 'Took contract work for the Sydney office, two days a week.'], to: 'contract' },
        { label: 'Take the job, from February', sub: 'Next summer Gran signs the papers after all. Better she hears it now than at Christmas', act: g => { g.S.saga.decided = 'sell'; }, rel: [['marg', -1], ['tom', -2]], mem: [['marg', 'Took the Sydney job, from February.'], ['tom', 'Heard they are going back to Sydney.']], to: 'take' },
      ] },
    stay: { expr: 'smiling', lines: () => [['', 'You hang up. Gran keeps washing the mug for a while.'], ['marg', "I'll ring your mother. No, I won't. You will."]], end: true },
    contract: { lines: () => [['marg', "Two days for them and five for here. That's seven. You always were bad at sums."], ['', 'She dries the mug and puts it away. It is not a yes and not a no, and she knows it.']], end: true },
    take: { expr: 'stern', lines: g => [['marg', 'Right.'], ['', "She dries her hands properly, the way she does before shire meetings."],
      ['marg', "Then you'll tell Tom yourself, today, and you'll tell Hannah before she buys anything. And you'll still do this year properly. People are owed that much."],
      ...(trust(g.S, 'marg') >= 3 ? [['marg', "I'm not angry with you. I'm sad. They look the same from where you're standing."]] : [])], end: true },
  },
};
C.drawer = {
  cast: 'marg', expr: 'stern', place: 'The verandah, Kurrajong Downs', title: 'The folder again',
  nodes: {
    start: { lines: g => [['', `The second summer. ${heldFire(g) ? (/crossed/.test((g.S.saga.mem.col || []).map(m => m.text).join(' ')) ? 'The fire stayed off the hill this time, and the black from last year has gone green-grey with new growth.' : 'The fire stayed off the hill again, and the black on it has gone green-grey with new growth.') : 'The hill paddocks are black again, and the smell of smoke is back in the curtains.'} Gran comes out with one mug of tea, not two, and the folder.`],
      ['marg', "You asked me for one more year, and I gave it to you. It's summer. You've had two of them."],
      ['marg', F(g.S).contract ? "You've had a foot in Sydney all year and a foot here. Nobody can farm like that, and nobody can be trusted like that either. Pick one." : "I'm not going to tell you what I want. You know what I want. I want you to tell me what you want."]],
      choices: [
        { label: "Tear up Craig's papers. You're staying", sub: 'Kurrajong Downs stays in the family', act: g => { g.S.saga.decided = 'stay'; F(g.S).staying = 1; record(g.S, { kind: 'milestone', h: 'Staying on', b: 'The second summer, and the papers went in the stove at last.' }); }, rel: [['marg', 2], ['tom', 2]], mem: [['marg', "Tore up Craig's papers, the second summer."], ['tom', "Heard they're staying on for good."]], to: 'stay' },
        { label: 'Put the papers in front of her', sub: 'She signs, as she promised in March of the first year. The place goes on the market', act: g => { const s = g.S.saga; s.decided = 'sell'; s.ending = 'leaving'; record(g.S, { kind: 'setback', h: 'Kurrajong Downs is for sale', b: 'The second summer, and Gran signed the listing after all.' }); }, rel: [['marg', -1], ['tom', -2]], mem: [['marg', 'Asked her to sign, the second summer. She did.'], ['tom', 'Told him the place is being sold.']], to: 'sell' },
      ] },
    stay: { expr: 'smiling', lines: () => [['', "This time you light the stove yourself."], ['marg', "Took you long enough. I'll have that second mug now."]], end: true },
    sell: { expr: 'tired', lines: () => [['', 'She signs where the little yellow flags are, two years late, and closes the folder.'], ['marg', "I said I would. I keep my word. You'd better go and keep yours to the people you made promises to this year."]], end: true },
  },
};
// The notYet player who took the Sydney job: at the second summer the folder only needs signing.
C.signing = {
  cast: 'marg', expr: 'tired', place: 'The verandah, Kurrajong Downs', title: 'The second summer',
  nodes: {
    start: { lines: g => [['', 'Gran has the folder out before you sit down. She has read it again. She always reads it again.'],
      ['marg', "February, you said. So I'll sign it now, and Craig can list it in March."],
      ['marg', trust(g.S, 'tom') >= 2 ? "Tom's staying on with the stock if the buyers want him. I asked him. Somebody had to." : "I've told Craig he's to ask the buyers about Tom. Somebody had to."]],
      choices: [{ label: 'Sit with her while she signs', act: g => { g.S.saga.ending = 'leaving'; record(g.S, { kind: 'setback', h: 'Kurrajong Downs is for sale', b: 'The second summer. Gran signed the listing, and you go back to Sydney in February.' }); }, mem: ['marg', 'Sat with her while she signed the listing.'], to: 'end' }] },
  },
};

// --- Year two, sold: the last year ---
C.listing = {
  cast: 'marg', expr: 'stern', place: 'The front gate, Kurrajong Downs', title: 'For sale',
  nodes: {
    start: { lines: () => [['', "Craig comes out in March with a photographer from Dubbo, a sign for the front gate and a brochure that calls the place \"a rare opportunity in resilient country\"."],
      ['craig', "Corporates have been through since the fire. They like the water and they hate the people. No offence. There's a Melbourne fund, Meridian, that'll pay top dollar and run it with a manager. Or there's the neighbours, if you want to wait and see what they can scrape together."],
      ['marg', "He wanted to photograph the verandah. I told him the verandah's not for sale. He said it is, technically."]],
      choices: [
        { label: 'Ask Craig to offer it to the neighbours first', sub: 'Gus and Hannah get a month before it goes to the fund. They will likely offer less', set: { neighboursFirst: 1 }, rel: [['marg', 1], ['gus', 1], ['hannah', 1]], mem: [['marg', 'Asked Craig to offer the place to the neighbours first.'], ['gus', 'Offered him first go at Kurrajong Downs.'], ['hannah', 'Offered her first go at the creek country.']], to: 'first' },
        { label: 'Put it on the open market and take the best offer', sub: "Craig's advice. Probably the fund", set: { openMarket: 1 }, mem: ['marg', 'Put the place on the open market.'], to: 'open' },
      ] },
    first: { expr: 'thoughtful', lines: () => [['craig', "Your money. Well, your grandmother's money. I'll ring Gus. He'll shout. Then I'll ring Hannah. She'll send me a spreadsheet."], ['marg', 'Your grandfather would have done that. He would also have forgotten to ask for a deposit. Ask for a deposit.']], end: true },
    open: { lines: () => [['craig', "Sensible. Sign's going up Friday."], ['', 'Gran asks Craig to put the sign where she cannot see it from the kitchen window. He does, mostly.']], end: true },
  },
};
C.tomFuture = {
  cast: 'tom', expr: 'worried', place: 'The yards, Kurrajong Downs', title: 'What happens to Tom',
  nodes: {
    start: { lines: g => [['', 'Tom finishes the mob, shuts the gate, and stays leaning on it.'],
      ['tom', "Nine years, and now ten. Your grandfather said I'd get a share one day. I know that's gone with the place. I'm not asking about that."],
      ['tom', "I'm asking whether whoever buys it keeps me on, or whether I start ringing round now. There's a station out west wants a head stockman. They won't wait for ever."]],
      choices: [
        { label: 'Write him into the sale: the buyer keeps him on for two years', sub: 'It may cost something off the price. It is the least Pat owed him', set: { tomInContract: 1 }, rel: [['tom', 2], ['marg', 1]], mem: [['tom', 'Wrote him into the sale contract.'], ['marg', 'Wrote Tom into the sale.']], to: 'contract' },
        { label: 'Pay him a bonus for the ten years, and write him a reference', sub: '$6,000, and a letter that says what he did in the fire', pay: [['A bonus for Tom Riley: ten years on Kurrajong Downs', 'xWages', 6000]], set: { tomBonus: 1 }, rel: [['tom', 1]], mem: ['tom', 'Paid him a bonus and wrote him a reference.'], to: 'bonus' },
        { label: "Tell him he'll have to talk to the new owners", sub: 'True. He has heard true things before', rel: [['tom', -2]], mem: ['tom', 'Was told to talk to the new owners.'], act: g => { g.S.staff.morale = Math.max(0, (g.S.staff.morale || 70) - 15); }, to: 'owners' },
      ] },
    contract: { lines: () => [['tom', 'Two years. Right.'], ['', 'He opens the gate again for no reason, and shuts it.'], ['tom', "That's fair. That's more than fair."]], end: true },
    bonus: { lines: () => [['tom', "Thanks. I'll take the station job, I reckon. Better to go than be kept."]], end: true },
    owners: { lines: () => [['tom', 'Right.'], ['', 'By the end of the week there is a Wirraway phone number written on the woolshed wall in his handwriting.']], end: true },
  },
};
// Who wants to buy it: the neighbours, together, if they trust you and you gave them the chance; or the fund.
const neighboursCan = g => F(g.S).neighboursFirst ? trust(g.S, 'gus') + trust(g.S, 'hannah') >= 3 : trust(g.S, 'gus') >= 2 && trust(g.S, 'hannah') >= 2;
C.offers = {
  cast: 'craig', expr: 'pleased', place: "Craig's office, Main Street", title: 'The offers',
  nodes: {
    start: { lines: g => [['', 'Craig has two envelopes on his desk, or one envelope and a lot of talk.'],
      ['craig', "Meridian have come in strong. Very strong. They'd run it with a manager from Melbourne, put the hill paddocks under carbon, and keep the sheep on the flats for as long as the sheep pay."],
      ...(neighboursCan(g) ? [['craig', "And then there's this. Gus Pappas and Hannah Delaney, together, if you can believe it. Gus takes the hill and the north boundary, Hannah takes the creek country, and they keep Tom between them. It's a fair bit under Meridian. Her spreadsheet's very good. His handwriting's terrible."]]
        : [['craig', F(g.S).neighboursFirst ? "I gave the neighbours their month. Gus said he couldn't, loudly. Hannah said she couldn't, quietly. Nobody else came near it." : "Nobody local's in a position to bid. That's the truth of the district now."]])],
      choices: [
        { label: "Take the neighbours' offer", sub: 'Less money for the family. The land stays farmed by people who live here', if: neighboursCan, act: g => { g.S.saga.buyer = 'neighbours'; record(g.S, { kind: 'milestone', h: 'Sold to the neighbours', b: 'Gus Pappas and Hannah Delaney are buying Kurrajong Downs between them.' }); }, rel: [['gus', 2], ['hannah', 2], ['marg', 2], ['craig', -1]], mem: [['gus', 'Sold him the hill and the north boundary.'], ['hannah', 'Sold her the creek country.'], ['marg', 'Sold the place to Gus and Hannah.']], to: 'neighbours' },
        { label: "Take Meridian's offer", sub: 'The best price. A manager, carbon on the hill, and nobody from Yarran on the title', act: g => { g.S.saga.buyer = 'meridian'; record(g.S, { kind: 'setback', h: 'Sold to a fund', b: 'Meridian, from Melbourne, are buying Kurrajong Downs.' }); }, rel: [['craig', 1]], mem: [['marg', 'Sold the place to the Melbourne fund.'], ['gus', 'Sold out to a Melbourne fund.']], to: 'meridian' },
      ] },
    neighbours: { lines: () => [['craig', "I'll tell Meridian. They'll be surprised. People who don't live here usually are."], ['', 'Gus rings that night and shouts for a full minute about stamp duty, which is how you know he is happy.']], end: true },
    meridian: { lines: g => [['craig', "Good decision. The money's real."], ['', `The sign at the gate gets a red SOLD sticker on Friday. ${F(g.S).tomInContract ? "Meridian's manager rings Tom the same afternoon, because the contract says he has to." : 'Nobody from Meridian rings Tom.'}`]], end: true },
  },
};
C.lastSummer = {
  cast: 'marg', expr: 'tired', place: 'The homestead, Kurrajong Downs', title: 'Packing the house',
  nodes: {
    start: { lines: g => [['', "Gran has started on the linen press. Fifty years of tea towels, your grandfather's good shirts, a box of school reports with your name on them."],
      ['marg', g.S.saga.buyer === 'neighbours' ? "Hannah says I can keep the house and the garden till I'm ready. Gus says I can keep them till I'm dead. I'm taking Hannah's offer. It's less dramatic." : "Rhonda's found me the flat behind the shire offices. It's got a lemon tree. I'm told that's a selling point."],
      ['marg', "Take what you want before the CWA gets it. Don't take the tea towels. Nobody in Sydney has tea towels like that."]],
      choices: [
        { label: 'Ask her to come to Sydney with you', sub: 'She will say no. Asking still counts', rel: [['marg', 1]], mem: ['marg', 'Asked her to come to Sydney.'], to: 'sydney' },
        { label: "Help her pack, and take Pat's station book", sub: 'Fifty years of rain, in his handwriting', set: { stationBook: 1 }, rel: [['marg', 1]], mem: ['marg', "Took Pat's station book."], to: 'book' },
      ] },
    sydney: { expr: 'smiling', lines: () => [['marg', "To Sydney? I'm the mayor, love. Who'd answer the phone?"], ['', 'She keeps folding. After a while she says that it was a nice thing to ask, and that you are not to ask again.']], end: true },
    book: { lines: () => [['', 'The station book goes back to 1953. Rain every day, in blue ink, then black, then biro. The January fire is a single line in Gran\'s hand: "Fire. Everyone came."'], ['marg', 'Keep it up, wherever you are. Write down the weather. It helps.']], end: true },
  },
};

// --- The ending ---
// After the second December: Christmas at the hall, what becomes of the place, the district years later, and a last
// word from Gran. What you see follows the path (stay, leaving, sold to the neighbours or to the fund) and how the
// district has fared: the shared things that held or failed.
export function districtFate(g) {
  const s = g.S.saga, n = [s.trail === 'repaired', s.crossing === 'repaired', s.pubOpen, s.store === 'open', s.bank === 'kept', s.hannah === 'stays', s.brigade >= 0.6].filter(Boolean).length;
  return n >= 5 ? 'through' : n >= 3 ? 'holding' : 'thinning';
}
const colHeld = g => (g.S.saga.mem.col || []).filter(m => /held/.test(m.text)).length;
const fireNow = g => /crossed/.test(((g.S.saga.mem.col || []).slice(-1)[0] || {}).text || '');
const endPath = g => { const p = pathOf(g), b = g.S.saga.buyer; return p === 'sold' ? (b === 'neighbours' ? 'neighbours' : 'fund') : p === 'leaving' ? 'leaving' : 'stay'; };
C.ending = {
  cast: 'marg', expr: 'neutral', place: 'Yarran hall', title: 'Christmas at the hall', open: false, env: 'hall',
  nodes: {
    start: { expr: g => (districtFate(g) === 'thinning' ? 'tired' : 'smiling'),
      lines: g => { const s = g.S.saga, f = s.flags; return [
        ['', 'The twenty-third of December. Trestles down the middle of Yarran hall, the honour board from 1919, the urn going since four, and the ham you were told to bring.'],
        ['', s.hannah === 'stays' ? "Hannah's two are under the tables with Rhonda's grandkids, and Hannah is explaining a spreadsheet to someone who did not ask." : 'The Delaneys have come to say goodbye. Their ute is already packed for Dubbo, and Ruby will not let go of Rhonda’s hand.'],
        ['', s.pubOpen ? 'Shaz has brought the Royal’s good glasses and is charging nobody for anything, which she will regret in January.' : 'Shaz has brought a box of glasses from the Royal. The Royal has been shut for months, and she says they may as well get used.'],
        ['', s.store === 'open' ? 'Mel’s bread is on every table, and there is a queue for it anyway.' : ''],
        ['', F(g.S).asked_kyle_properly && trust(g.S, 'kyle') >= 1 ? 'Kyle Hall and the Bluebush crew have come in from the west. Col makes a speech and thanks them by name, which nobody has done before, and Kyle looks at the floor.' : ''],
        ['', trust(g.S, 'gus') >= 2 ? (f.hiredNick ? 'Gus arrives late with his father’s shiraz and Nick, who is staying another year. Gus tells everyone the wine is terrible.' : 'Gus arrives late with his father’s shiraz and tells everyone it is terrible.') : 'Gus stands by the door with his hat on, the way he did at the meeting, and leaves before the speeches.'],
        ['', fireNow(g) ? 'The hall smells faintly of smoke. The hill burnt again this December, and people are kind about it, which is worse.' : colHeld(g) >= 2 ? 'Col tells anyone who will listen that the trail held twice. He tells some of them twice.' : 'The December fire went round the district this year. People talk about it the way they talk about the weather, which is to say all night.'],
        ['marg', { through: endPath(g) === 'stay' ? "Look at that. Thirty-one people, and nobody's leaving. I've been mayor for seven years, and that has never once happened." : "Look at that. Thirty-one people, and only one of them leaving. I've been mayor for seven years, and that is the best Christmas I've had.", holding: 'Fewer than last year. More than I feared. I will take that.', thinning: "It's a smaller room than it used to be. It's still a room." }[districtFate(g)]],
      ]; },
      to: 'place' },
    place: { env: g => ({ stay: 'verandah', leaving: 'verandah-farewell', neighbours: 'boundary-fence', fund: 'verandah-farewell' })[endPath(g)], expr: g => (endPath(g) === 'stay' ? 'smiling' : 'tired'),
      place: g => (endPath(g) === 'leaving' ? 'Carrow Road' : 'Kurrajong Downs'), title: g => ({ stay: 'The new year', leaving: 'February', neighbours: 'March', fund: 'March' })[endPath(g)],
      lines: g => { const s = g.S.saga, f = s.flags, tom = trust(g.S, 'tom'); switch (endPath(g)) {
        case 'stay': return [
          ['', `On the first morning of the new year you are on the verandah before Gran is. ${fireNow(g) ? 'The hill is black again, and already there is a green haze along the creek.' : 'The hill is green-grey with new growth over the black.'} Tom's dogs are bringing the weaners down the creek flat.`],
          ['', f.handover ? 'Your name is on the company papers now, with Tom’s beside it.' : f.notYet ? 'It took you two summers to say it out loud. Nobody in Yarran is surprised that you did.' : ''],
          ['', f.committee ? 'In March Gran stands down as mayor. Rhonda puts your name forward for her seat on the shire before you can stop her, and minutes it.' : f.committeeHelp ? 'Gran does one more term as mayor. You do the driving.' : ''],
          ['', f.tomShare ? 'Tom stays. He does not say so. He just orders the rams for next year.' : tom <= -1 ? 'Tom takes the station job out west in February. He shakes your hand at the gate, and it is the most he has said in months.' : 'Tom stays on, for now. You notice that he has stopped looking at the job ads in the Land.'],
        ];
        case 'leaving': return [
          ['', 'In February you drive out with two bags and Pat’s old hat on the seat beside you.'],
          ['', s.crossing === 'repaired' ? 'At the crossing the school bus is coming the other way, on the short run. Rhonda flashes her lights and does not stop.' : 'You go the long way round the undercut crossing, the way the bus still does.'],
          ['', 'Craig sells the place in April to a family from Orange who have never run sheep. Gran says they will learn. Gus says they will not, and then lends them his dogs.'],
          ['', tom >= 1 ? 'Tom stays on with the new people. He rings you once, in May, to say the bore on Windmill is playing up, and then remembers it is not your bore any more.' : 'Tom goes out west to the station job before the place settles.'],
        ];
        case 'neighbours': return [
          ['', 'In March Gus’s ewes go through the gate onto Top Hill, and Gus stands at the gate counting them as if they might escape. Hannah’s fencing contractor is on the creek flats by the end of the week.'],
          ['', 'Tom works for both of them now, which he says is twice the bosses and half the sense.'],
          ['', 'Gran keeps the house and the garden, as Hannah offered. Gus mows the lawn without being asked, badly.'],
          ['', 'You go back to Sydney in March. The desk is the same. You keep a photo of the hill on it, the green coming through the black.'],
        ];
        default: return [
          ['', 'In March a white ute with a Melbourne fund’s logo on the door comes up the drive. The manager is twenty-nine, polite, and asks where the shops are.'],
          ['', 'By winter the hill paddocks are ripped and planted to carbon in long straight rows. The sheep are on the flats, then fewer of them, then the trucks come for the last of them.'],
          ['', f.tomInContract ? 'Tom stays the two years the contract says, and teaches the manager where the bores are. Most of them.' : 'Tom has gone out west to the station job. Nobody from Melbourne asked him to stay.'],
          ['', 'Gran moves into the flat behind the shire offices, the one with the lemon tree. You go back to Sydney in March.'],
        ];
      } },
      to: 'later' },
    later: { env: 'main-street', expr: g => (districtFate(g) === 'thinning' ? 'tired' : 'thoughtful'), place: 'Yarran', title: 'Years later',
      lines: g => { const s = g.S.saga, fate = districtFate(g), here = endPath(g) === 'stay'; return [
        ['', fate === 'through' ? `The school is still open, with fifteen on the bus. ${s.pubOpen ? 'The Royal still does a roast on Sundays.' : 'The store does the post and the papers now that the Royal is gone.'} The trail is graded every spring, whether or not anyone remembers why, and when the next big fire comes the brigade has eleven people who turn up.`
          : fate === 'holding' ? `The district holds on, the way districts do. ${s.hannah === 'stays' ? 'The school stays just above ten.' : 'The school drops to eleven, then ten, and the department comes to have a look.'} ${s.pubOpen ? 'The Royal opens three nights a week.' : 'The Royal stays shut, with its fuel bowser out the front.'} There is a working bee most months. Nobody calls it saved. Nobody calls it finished either.`
            : `${s.bank === 'closed' ? 'The bank goes, then the post counter. ' : ''}${s.hannah === 'leaving' ? 'The school drops below ten and the department starts its review. ' : ''}Craig puts another place on the market every year or two. The district doesn't end. It thins, the way the Carrows' fences did, one post at a time.`],
        ['', here ? (fate === 'thinning' ? 'You are still there, and Gran, and Tom, and in a district this size that is not nothing.' : 'They ring you first now, not Gran. You noticed.') : `Your name comes up ${s.pubOpen ? 'at the Royal' : s.store === 'open' ? 'at the store' : 'at the hall'} now and then, as the one who came home and tried. ${trust(g.S, 'gus') >= 2 ? 'Gus always says you should have stayed. He says it fondly.' : 'Gus says he always knew you would go. Nobody believes him.'}`],
      ]; },
      to: 'gran' },
    gran: { env: g => (endPath(g) === 'stay' ? 'verandah' : 'kitchen'), expr: g => (endPath(g) === 'fund' ? 'thoughtful' : 'smiling'), place: g => (endPath(g) === 'stay' ? 'The verandah, Kurrajong Downs' : 'On the phone'), title: 'Gran',
      lines: g => { const f = g.S.saga.flags; switch (endPath(g)) {
        case 'stay': return f.committee ? [['', 'The evening the shire elects her replacement, Gran sits on the verandah with a mug of tea and her feet on the rail, which she has never done in her life. The phone rings inside.'], ['marg', "There. Now when the phone rings, it's for you. Go on. It's ringing."]]
          : [['', 'Gran comes out to the verandah at dusk, the way she did the first evening you were home, and sits beside you without a word for a long time.'], ['marg', "You came because I rang. You stayed because you wanted to. I can tell the difference, even if Rhonda can't."]];
        case 'leaving': return [['', 'On a Sunday in March, Gran rings. She never rings.'], ['marg', "It rained. Forty mil in the gauge. I thought you'd want to know."], ['', 'You write it down on the pad by the phone, on a desk in Sydney, in blue ink, the way Pat did.']];
        case 'neighbours': return [['', 'Gran rings on a Sunday from the house, which is still her house.'], ['marg', "Gus has put the weaners on the hill too early. I told him. He shouted. It's just like old times. Come at Easter, love. Bring the station book."]];
        default: return [['', 'Gran rings on a Sunday from the flat behind the shire offices.'], ['marg', "They've planted trees on the hill. Rows of them. Your grandfather would have had a fit. It's not the worst thing. It's just not ours."], ['marg', 'The lemon tree is doing well, though. Come at Easter.']];
      } },
      end: true },
  },
};

// Quick visits from the District record: a few lines that reflect where things stand. Once a month each.
export const CHAT = {
  marg: g => { const s = g.S.saga, y2 = g.S.t >= 12, p = pathOf(g); return [['marg', y2 ? (p === 'sold' ? (s.buyer ? (s.buyer === 'neighbours' ? 'Gus came to measure the woolshed. He measured it three times and then sat in it for an hour.' : "Meridian's man rang to ask where the bore runs are. I told him. I didn't tell him which ones lie.") : "Craig rang. He says interest is strong. He says that about everything.") : p === 'leaving' ? "February, then. I've told the CWA I'll need a lift to Wirraway on Thursdays. Don't look at me like that." : p === 'open' ? (F(g.S).contract ? "Your laptop's been on the kitchen table since Monday. So has the folder. I'm not saying anything." : "I'm not asking. I'm just sitting here.") : F(g.S).committee ? "You're chairing, and nobody's resigned yet. That's a good start." : F(g.S).committeeNo ? "I'm managing. I'm tired, that's all. Don't look at me like that." : "I'm managing. Don't look at me like that.") : g.S.t >= 9 ? (s.ending === 'sold' ? "Craig wants photos in February, before the hill browns off. I told him the hill's always brown." : F(g.S).notYet ? "The folder's in the drawer. I haven't looked at it. Much." : "I keep finding bits of Craig's papers in the stove. I'm leaving them there.") : g.S.t >= 6 ? "Summer's coming. I haven't forgotten what I said in March, and I know you haven't. You don't have to tell me yet." : s.promise === 'stay' ? "You're turning up. People notice. Rhonda noticed first, which means everyone knows." : s.promise === 'farm' ? "The farm's looking better. Col says the trail's the next worry. I'm only passing it on." : "Today's lesson: the meeting is decided before the meeting. Go and see people."], ['marg', g.S.cash < -300000 ? 'And watch that overdraft. Diane rings me when she gets nervous, which she should not do, and does.' : 'Have a cup of tea before you go.']]; },
  tom: g => [['tom', selling(g) ? (F(g.S).tomInContract ? "Two years with whoever it is. I'll show them where the bores are. Most of them." : 'Stock is fine. I am fine.') : F(g.S).tomShare ? (F(g.S).hiredNick ? 'Ewes are in good nick. Nick reckons the yards are his idea now.' : 'Ewes are in good nick. I ordered the drench. Put it on my share.') : trust(g.S, 'tom') >= 2 ? "Feed's holding on the creek flats. I'd keep the weaners off the hill another month." : trust(g.S, 'tom') <= -1 ? "Stock's fine." : "Bore on Windmill's playing up. I'll sort it."]],
  gus: g => [['gus', trust(g.S, 'gus') >= 2 ? "Kelly! Come and try the shiraz. It's terrible. My father's was worse." : trust(g.S, 'gus') <= -1 ? 'Tell Marg I said hello.' : g.S.saga.done.nick ? (F(g.S).hiredNick ? "Nick's still here. Don't say anything. He'll go contrary." : "Hay's dear. Everything's dear. Nick's packing.") : "Hay's dear. Everything's dear. Nick wants to go to Sydney."]],
  hannah: g => [['hannah', g.S.saga.hannah === 'leaving' ? "We've got a rental in Dubbo from January. The kids have stopped asking. I haven't stopped thinking about it." : g.S.saga.hannah === 'stays' ? "We signed. I've got a mortgage now. I keep reading it like it's going to change." : g.S.saga.crossing === 'repaired' ? "The bus is back on the short run. Jack thinks it's a miracle. I think it's arithmetic." : "Still the long way round. I've worked out how many hours that is this term. You don't want to know."]],
  rhonda: g => [['rhonda', trust(g.S, 'rhonda') >= 2 ? "Your grandfather ate like a shearer and paid like a squatter. You're shaping up more like your Gran." : !g.S.saga.done.meeting ? "Meeting's coming up. I've told everyone you're coming, so you'd better." : trust(g.S, 'rhonda') <= -1 ? "It's all in the minutes, love. Everything's in the minutes." : "Bus was full this morning. Well. Thirteen. That's full for us."]],
  kyle: g => [['kyle', trust(g.S, 'kyle') >= 2 ? "Saturday good for you? I'll bring the boys. You bring the lunch." : F(g.S).asked_kyle_properly ? "Fuel's drying off on the sandhills. Early season, I reckon." : "Busy week. Bores."]],
  col: g => [['col', g.S.saga.trail === 'repaired' ? 'Trail is the best it has been since I took the brigade. Drove the tanker down it last week.' : g.S.saga.trail === 'patched' ? "The patch'll hold a grass fire. Don't ask it to hold a bad day." : 'Every week that trail stays blocked is a week closer to summer.'], ...(F(g.S).joinedBrigade ? [['col', 'See you Tuesday.']] : [['col', "Training's Tuesday, seven o'clock, brigade shed. Bring boots."]])],
  shaz: g => [['shaz', !g.S.saga.pubOpen ? (g.S.saga.store === 'open' ? "I do the post from the store now, darl. Mel's bread, the papers, and me behind the counter. It's not the Royal. It's something." : g.S.saga.store === 'opening' ? "The Royal's shut, but Mel and I have the keys to the store. Fridges first. Then we'll see." : "The Royal's shut, darl. I still come in some mornings and sit at the bar. Habit.") : g.S.saga.store === 'open' ? "Store's taking more than I thought. Mel's bread sells out by ten." : g.S.saga.pub > 0.65 ? "Two more farms are sending their crews to me. I've put the roast back on Sundays." : g.S.saga.pub < 0.35 ? "I've told Australia Post I might not renew the counter. Don't tell your Gran yet, darl." : "Holding on. Gus was in last night. Said a lot. Most of it about you."]],
};
// Gran's face when you sit with her: tired in the hard months, stern when the overdraft is out of hand.
export const CHAT_EXPR = { marg: g => (g.S.cash < -300000 ? 'stern' : g.S.t >= 12 && (selling(g) || F(g.S).committeeNo) ? 'tired' : g.S.t >= 12 && pathOf(g) === 'open' ? 'thoughtful' : 'neutral') };
export const PLACES = { marg: ['The kitchen, Kurrajong Downs', 'A cup of tea with Gran'], tom: ['The yards', 'A word with Tom'], gus: ['The Pappas place', 'Calling in on Gus'], hannah: ["Hannah's kitchen", 'Calling in on Hannah'], rhonda: ['Yarran hall', 'Catching Rhonda at the hall'], kyle: ['Bluebush Station', 'Out to Bluebush'], col: ['The brigade shed', 'Calling in on Col'], shaz: ['The Royal Hotel', 'A drink at the Royal'] };

// ---------- Walks ----------
export const WALKS = {
  trail: { with: 'gus', name: 'The ridge fire trail', path: [[-215, -194], [-170, -196], [-128, -202], [-112, -203], [-70, -201], [-55, -201], [-20, -200], [28, -202], [52, -203], [100, -205], [124, -206]],
    stops: [
      { at: 1, look: [-200, -230], text: 'The boundary fence on the north side of the trail is charcoal posts and loose wire for as far as you can see. The Pappas side is the same.', say: ['gus', 'It came through here at about forty k an hour. You could hear it before you saw it. Like a train, Kelly.'] },
      { at: 2, look: [SITES.culvert[0], SITES.culvert[1], -1], text: 'The culvert is gone. The pipe lies in two pieces in a gully the flood cut straight across the trail. No tanker gets past this.', say: ['gus', "That's the shire's pipe. The shire's not coming."] },
      { at: 5, look: [RUINS.windmill[0], RUINS.windmill[1], 16], text: "Where the north track crosses the trail you can see up the red road to the Hendersons' old place: the windmill stopped, the verandah down at one end, a pepper tree still green by the back door.", say: ['gus', 'Ron Henderson walked off in the drought before last. Good bloke. Nobody fixed anything for him either.'] },
      { at: 8, look: [SITES.fallenTree[0], SITES.fallenTree[1]], text: 'A big box gum, burnt through at the base, lies right across the trail. It will take a contractor and a day to cut it up and drag it clear.', say: ['gus', 'My father used to say that tree was here before the Kellys. He said it to your grandfather, mostly.'] },
      { at: 10, look: [SITES.gusShed[0], SITES.gusShed[1]], text: 'From the eastern end you can see the Pappas place: the house standing, four rows of old vines beside it, and a square of ash and black posts where the shearing shed was.', say: ['gus', "Fifty years of shearing in that shed. Underinsured. Leanne told me. I didn't listen."] },
    ] },
  crossing: { with: 'hannah', name: 'Carrow Road crossing', path: [[-120, 79], [-150, 78], [-172, 77], [-180, 76.5], [-185, 76]],
    stops: [
      { at: 1, look: [-197, 76], text: 'The road down to the creek is scoured to bare clay, with gravel fanned out across the flat where the water came over the top.', say: ['hannah', 'It was a metre over the causeway at the peak. I have a photo. I have several photos.'] },
      { at: 3, look: [SITES.gauge[0], SITES.gauge[1]], text: 'The depth gauge leans downstream. Its red marks go up to two metres, and there is flood trash caught at the top of it.', say: ['rhonda', "I won't take the bus over if that gauge shows anything at all. I've got thirteen kids on it, and two of them are hers."] },
      { at: 4, look: [-197, 74, -1], text: "The causeway slabs have tipped where the water undercut them. One has dropped half a metre. Branches and fence wire are jammed against the downstream side. Over the creek, the Carrows' empty house watches the road.", say: ['hannah', "Thirty-three thousand to fix it properly, the contractor says. The shire says next financial year. My kids say they're sick of the bus."] },
    ] },
};

// ---------- What happens when ----------
// t is the game month a beat opens at (0 = March of the first year, 12 = March of the second). Each runs
// once, in this order, when its month comes and its condition (if any) holds. `run` names a conversation, a
// built-in scene (fire:1, fire:2, yearEnd:1, finale), or a conversation followed by another.
export const BEATS = [
  { id: 'home', t: 0, run: ['home', 'tom'] },
  { id: 'strays', t: 1, run: 'strays' },
  { id: 'pub', t: 2, run: 'pub' },
  { id: 'trailer', t: 2, run: 'trailer' },
  { id: 'trail', t: 3, run: ['trail', 'trailAfter'] },
  { id: 'bluebush', t: 3, run: 'bluebush', optional: { label: 'Drive out to Bluebush Station and talk to Kyle Hall', sub: 'Forty-five minutes west. Gus said not to plan their end without asking', skip: 'Plan the western end without the station' } },
  { id: 'crossing', t: 4, run: 'crossing' },
  { id: 'crutching', t: 4, run: 'crutching' },
  { id: 'meeting', t: 5, run: 'meeting' },
  { id: 'brigade', t: 6, if: g => !F(g.S).joinedBrigade, run: 'brigade' },
  { id: 'workingBee', t: 7, run: 'workingBee' },
  { id: 'fire1', t: 9, run: 'fire:1' },
  { id: 'year1', t: 9, run: ['summer', 'yearEnd:1'] },
  // The second year: what happens depends on the next-summer choice (see pathOf, above C.yearTwo).
  { id: 'yearTwo', t: 12, if: notSold, run: 'yearTwo' },
  { id: 'listing', t: 12, if: g => !notSold(g), run: 'listing' },
  { id: 'carrow', t: 13, if: notSold, run: 'carrow' },
  { id: 'tomShare', t: 14, if: notSold, run: 'tomShare' },
  { id: 'tomFuture', t: 14, if: g => !notSold(g), run: 'tomFuture' },
  { id: 'bank', t: 14, run: 'bank' },
  { id: 'office', t: 15, if: g => pathOf(g) === 'open', run: 'office' },
  { id: 'store', t: 15, run: 'store' },
  { id: 'hannahChoice', t: 16, run: 'hannahChoice' },
  { id: 'burn', t: 17, run: 'burn' },
  { id: 'offers', t: 17, if: g => !notSold(g), run: 'offers' },
  { id: 'nick', t: 18, run: 'nick' },
  { id: 'handover', t: 19, if: g => pathOf(g) === 'stay', run: 'handover' },
  { id: 'lastSummer', t: 20, if: g => !notSold(g), run: 'lastSummer' },
  { id: 'fire2', t: 21, run: 'fire:2' },
  { id: 'drawer', t: 21, if: g => g.S.saga.flags.notYet && g.S.saga.decided !== 'stay', run: g => (g.S.saga.decided === 'sell' ? 'signing' : 'drawer') },
  { id: 'finale', t: 21, run: ['ending', 'finale'] },
];

// ---------- The district's month ----------
// Money that follows from the state of shared things, the slow drift of the pub and store, and the results that
// come due. Returns the news items for the month.
export function districtMonth(g) {
  const S = g.S, s = S.saga, f = s.flags, m = g.moy(), news = [];
  const say = (t, who, mem) => { news.push(t); if (who) remember(S, who, mem); };
  if (s.crossing !== 'repaired' && S.t >= 1) g.pay('Freight and mail detour while the Carrow Road crossing is out', 'xFreight', 650);
  // The Royal.
  if (s.pubOpen) {
    s.pub = Math.max(0, Math.min(1, s.pub - 0.02 + (f.pubAccount ? 0.05 : f.pubSome ? 0.015 : 0) - (s.crossing !== 'repaired' ? 0.02 : 0) + (trust(S, 'shaz') >= 2 ? 0.01 : 0) + (s.store === 'open' ? 0.02 : 0) - (s.bank === 'closed' ? 0.03 : 0)));
    if (f.pubAccount) g.pay('Shearers and contractors put up at the Royal (dearer than Wirraway)', 'xOther', 220);
    if (s.pub < 0.18 && S.t > 3) { s.pubOpen = false; say('Shaz Doherty has closed the Royal and handed back the post office counter. The nearest pub, meals and post are now in Wirraway, forty kilometres away.', 'shaz', 'The Royal closed.'); record(S, { kind: 'setback', h: 'The Royal closed', b: 'The last pub in Yarran, and the post office counter with it.' }); }
  } else if (s.store !== 'open') g.pay('Post, parcels and meals for crews from Wirraway', 'xOther', 300);
  // The brigade.
  s.brigade = Math.max(0, Math.min(1, s.brigade + (s.trail === 'repaired' ? 0.05 : s.trail === 'patched' ? 0.02 : 0) + (f.joinedBrigade ? 0.03 : 0) + (f.asked_kyle_properly && trust(S, 'kyle') >= 1 ? 0.01 : 0) - 0.015));
  if (f.joinedBrigade) g.pay('Brigade training: an evening a week of your time', 'xWages', 400);
  // The grant: decided in October of the first year.
  if (s.trail === 'grant' && S.t === 7) {
    if (g.rand() < 0.45 + 0.1 * Math.max(0, trust(S, 'marg'))) { s.trail = 'repaired'; say("The shire's recovery grant came through. Contractors rebuilt the ridge fire trail in a fortnight.", 'marg', 'Her grant for the trail came through.'); }
    else { s.trail = 'blocked'; say('The recovery grant for the ridge fire trail was knocked back. The trail goes into summer as it is.', 'marg', 'Her grant for the trail was knocked back.'); }
  }
  // A patched trail does not survive a second winter.
  if (s.trail === 'patched' && S.t === 15) { s.trail = 'blocked'; say('The winter rain washed out the patch on the ridge fire trail. Col says it is back to where it was, only with less excuse.', 'col', 'The patch on the trail washed out.'); }
  // Shearing in September: reciprocity, paid in work.
  if (m === 8) {
    if (f.gusLoan) { if (trust(S, 'gus') >= 2) { g.earn('Gus Pappas repaid his half of the fire trail', 'revOther', f.gusLoan); say(`Gus Pappas left an envelope in the mailbox: ${full(f.gusLoan)}, exact, with KELLY on the front in capitals.`, 'gus', 'Paid back his half of the trail after shearing.'); } else news.push('Gus says he cannot pay his half of the trail this year.'); f.gusLoan = 0; }
    if (trust(S, 'gus') >= 2 || f.gusOwes) { g.earn('Gus and Nick worked your shearing in exchange', 'revOther', 4200); news.push("Gus and his son Nick turned up for your shearing without being asked. Labour swap, Gus says, loudly. That's about four thousand dollars you didn't spend on a contract crew."); f.gusOwes = 0; }
  }
  // Year two.
  if (F(S).committee && S.t >= 12) g.pay('Recovery committee: time off the farm', 'xWages', 300);
  if (f.tomShare) g.pay("Tom Riley's share of the wool cheque, as written down", 'xWages', 200);
  if (f.carrowCare) { g.pay('Carrow place: fuel, water checks and repairs', 'xRepairs', 400); const ag = (trust(S, 'gus') >= 2 ? 450 : 0) + (trust(S, 'hannah') >= 2 ? 450 : 0); if (ag) g.earn('Agistment on the Carrow place', 'revOther', ag); }
  if (f.hannahShare && m === 4) g.earn("Hannah's casuals and trailer for your sowing", 'revOther', 1800);
  if (f.contract && S.t >= 16 && S.t <= 21 && pathOf(g) === 'open') { g.earn('Contract work for your old Sydney office, two days a week', 'revOther', 2400); s.brigade = Math.max(0, s.brigade - 0.01); }
  if (s.store === 'opening' && S.t === 17) { s.store = 'open'; say('The Yarran general store has reopened: post, fuel, and bread from Mel’s mill. There was a queue.', 'shaz', 'Reopened the store with Mel.'); record(S, { kind: 'milestone', h: 'The store reopened', b: 'Post, fuel and bread on Main Street again.' }); }
  if (s.store === 'open' && f.storeShare) g.earn('Your share of the Yarran store takings', 'revOther', Math.round(f.storeShare * 0.009));
  // The bank review, decided in October of the second year.
  if (S.t === 19 && !s.bank) {
    const score = (f.bankRally ? 2 : f.bankTried ? 1 : 0) + (f.bankLetter ? 1 : 0) + (s.store === 'open' ? 1 : 0) + (s.pubOpen ? 1 : 0) + (s.crossing === 'repaired' ? 1 : 0);
    if (score >= 3) { s.bank = 'kept'; say('Head office has kept the Yarran branch open "for now". Diane Kowalski says that in banking, "for now" is a long time.', 'diane', 'The branch survived the review.'); record(S, { kind: 'milestone', h: 'The bank stayed', b: 'The Yarran branch survived its review.' }); }
    else { s.bank = 'closed'; say('The Rural Bank will close its Yarran branch at Christmas. Accounts move to Dubbo. Diane Kowalski has been offered a job there.', 'diane', 'The branch was closed.'); record(S, { kind: 'setback', h: 'The bank is closing', b: 'Yarran branch to close at Christmas.' }); }
  }
  if (s.bank === 'closed') g.pay('Banking and paperwork trips to Dubbo', 'xOther', 150);
  // Hannah decides in November of the second year.
  if (S.t === 20 && !s.hannah) {
    // Who will be over the fence counts too: a neighbour who has said they are staying, or the creek country to buy.
    const fence = s.buyer === 'neighbours' ? 2 : s.buyer === 'meridian' ? -1 : pathOf(g) === 'stay' && f.toldHannahStaying ? 1 : pathOf(g) === 'leaving' ? -1 : 0;
    const score = (s.crossing === 'repaired' ? 2 : 0) + (trust(S, 'hannah') >= 3 ? 1 : 0) + (f.hannahShare ? 2 : 0) + (s.store === 'open' ? 1 : 0) + (s.bank === 'kept' ? 1 : 0) + fence;
    if (score >= 4 || s.buyer === 'neighbours') { s.hannah = 'stays'; say(s.buyer === 'neighbours' ? 'Hannah and Matt Delaney have taken up the option on their block, and the creek country from Kurrajong Downs with it. Yarran school keeps its thirteen.' : 'Hannah and Matt Delaney have taken up the option to buy their block. Yarran school keeps its thirteen.', 'hannah', 'Took up the option to buy. Staying.'); record(S, { kind: 'milestone', h: 'The Delaneys are staying', b: 'Hannah bought the block. The school keeps its numbers.' }); }
    else { s.hannah = 'leaving'; say('The Delaneys have let their option lapse and will move to Dubbo after Christmas. Yarran school will open next year with eleven students.', 'hannah', 'Let the option lapse. Leaving after Christmas.'); record(S, { kind: 'setback', h: 'The Delaneys are leaving', b: 'Yarran school drops to eleven.' }); }
  }
  for (const n of news) g.news(n, 'district');
  return news;
}

// ---------- The December fires ----------
// Each year's fire risk, and the text either way. Returns { risk, kyleHere, gusHere }.
export function fireOdds(g, year) {
  const S = g.S, s = S.saga, f = s.flags;
  let risk = year === 1 ? 0.6 : 0.58;
  if (s.trail === 'repaired') risk -= year === 1 ? 0.36 : 0.3; else if (s.trail === 'patched') risk -= 0.14;
  risk -= 0.18 * s.brigade;
  const gusHere = trust(S, 'gus') >= 2, kyleHere = f.asked_kyle_properly && trust(S, 'kyle') >= 1;
  if (gusHere) risk -= 0.06; if (kyleHere) risk -= 0.06; if (f.joinedBrigade) risk -= 0.04;
  if (year === 2) risk -= s.hazard === 'burnt' ? 0.18 : s.hazard === 'slashed' ? 0.1 : 0;
  return { risk: Math.max(0.04, Math.min(0.9, risk)), gusHere, kyleHere };
}
export function fireText(g, year, burnt, o) {
  const s = g.S.saga, f = s.flags;
  const start = year === 1 ? "A dry lightning storm on the sixteenth started a fire out past the Hendersons' place." : 'A week of forty-degree days, then a dry change, then a header fire on a farm two properties north.';
  if (!burnt) {
    const crew = [f.joinedBrigade && 'you on the hose', o.gusHere && "Gus already there with his old dozer, widening the break", o.kyleHere && 'the Bluebush crew holding the western end'].filter(Boolean);
    if (s.trail === 'repaired') return `${start} It ran south on a hot northerly and hit the ridge fire trail at four in the afternoon. Col had the tanker on the trail${crew.length ? `, with ${crew.join(', ')},` : ''} and it stopped there.${year === 2 && s.hazard === 'burnt' ? ' Where the ridge had been burnt off in the cool, it came out of the timber at walking pace and lay down.' : ''} It did not cross.`;
    return `${start} The wind swung south-west before it reached the boundary, and it burnt out in the saltbush. ${s.trail === 'patched' ? 'Col says the patched trail might have held. Might.' : "Col drove the blocked trail the next morning and didn't say anything at all."}`;
  }
  return `${start} It ran south on a hot northerly and crossed the ridge fire trail ${s.trail === 'patched' ? 'where the patch gave way' : s.trail === 'blocked' ? 'at the fallen tree' : 'at the western end, on a gust nobody could have held'}. Col and the brigade held it at your yards. The hill paddocks are black again.`;
}

// ---------- Year-end summaries ----------
const BUYER = { neighbours: 'Gus Pappas and Hannah Delaney, between them.', meridian: 'Meridian, a fund from Melbourne, with a manager.' };
export function yearEndRows(g, year) {
  const S = g.S, s = S.saga, f = s.flags, p = pathOf(g), place = { repaired: 'rebuilt', patched: 'patched', blocked: 'blocked', grant: 'waiting on the grant' }[s.trail];
  const last = (id, n = 1) => (s.mem[id] || []).slice(-n).map(m => m.text).join(' ');
  const rows = [['The farm', `${full(S.cash)} in the bank. ${full(s.spent.district)} spent on shared things so far.`]];
  if (year === 1) rows.push(['Next summer', s.ending === 'sold' ? 'Gran signed the listing. Kurrajong Downs goes on the market in March.' : f.notYet ? 'You asked for one more year. The papers are back in the drawer.' : "You tore up the agent's papers. You're staying."], ['Gus Pappas', last('gus', 2)], ['Hannah Delaney', last('hannah')], ['Tom Riley', last('tom')]);
  else {
    if (p === 'sold') rows.push(['Kurrajong Downs', s.buyer ? `Sold to ${BUYER[s.buyer]} It settles in March.` : 'On the market. It settles in March.']);
    else if (p === 'leaving') rows.push(['Kurrajong Downs', 'Gran signed the listing at the second summer. You go back to Sydney in February.']);
    else rows.push(['Kurrajong Downs', f.handover ? 'Yours to run, on paper too. Gran signed it over in October.' : f.notYet ? 'Staying. You decided in the end, and the papers went in the stove.' : 'Staying. The papers went in the stove a year ago.']);
    rows.push(['Gran', last('marg')], ['Tom Riley', last('tom')], ['Gus Pappas', last('gus', 2)], ['Hannah Delaney', s.hannah === 'stays' ? (s.buyer === 'neighbours' ? 'Bought her block and the creek country. Staying, with Ruby and Jack at Yarran school.' : 'Bought the block. Staying, with Ruby and Jack at Yarran school.') : 'Leaving for Dubbo after Christmas.'], ['Kyle Hall', last('kyle') || 'You never went out to Bluebush.']);
  }
  rows.push(['The district', [`Fire trail ${place}.`, `Carrow Road crossing ${s.crossing === 'repaired' ? 'repaired' : 'still undercut'}.`, `The Royal ${s.pubOpen ? (s.pub > 0.55 ? 'is holding on' : 'is struggling') : 'has closed'}.`, year === 2 ? `The store ${s.store === 'open' ? 'is open again' : 'is still shut'}.` : '', year === 2 ? `The bank ${s.bank === 'kept' ? 'stayed' : 'is closing'}.` : '', `The brigade is ${Math.round(s.brigade * 100)}% ready.`].filter(Boolean).join(' ')]);
  return rows.filter(r => r[1]);
}
// Gran's face on the year-end card.
export function yearEndLook(g, year) {
  const p = pathOf(g), f = g.S.saga.flags;
  if (year === 1) return p === 'sold' ? 'tired' : f.notYet ? 'thoughtful' : 'smiling';
  if (p === 'sold' || p === 'leaving') return 'tired';
  return f.committeeNo && !f.handover ? 'thoughtful' : 'smiling';
}
export function granLine(g, year) {
  const s = g.S.saga, f = s.flags, p = pathOf(g);
  if (year === 1) {
    if (s.ending === 'sold') return "So that's the year. You gave it a proper go, and you were honest at the end, which is more than the Carrows managed. One more year, while Craig finds a buyer. Then ring me from Sydney. Not just at Christmas.";
    if (f.notYet) return "Another year, then. You can tell me which way you're leaning whenever you like. I'll pretend I hadn't noticed.";
    return s.promise === 'farm' ? "You said the farm first, and you meant it, and the farm's still here. The district noticed what you did anyway. It always does." : s.promise === 'learn' ? "So. What did you learn? Don't tell me. Tell Rhonda. She'll put it in the minutes." : "You stayed. That's the whole of it, really.";
  }
  if (p === 'sold') return s.buyer === 'neighbours' ? "Two years. You came home, you gave it a go, and when you sold it you sold it to people who live here. Gus has already told me what he's doing with the hill. Twice. Ring me from Sydney. Not just at Christmas." : "Two years. It's sold, and the money's good, and Craig's very pleased with himself. Meridian's manager rang about the bores. He sounds a nice enough young man. Ring me from Sydney, love. Not just at Christmas.";
  if (p === 'leaving') return "Two summers. You took your year, and then you took another one, and you were honest at the end of it. That's more than most. Go back to your harbour. And write down the weather, wherever you are.";
  if (f.committee) return "Two years. You've got the committee, half the district's phone numbers, and Gus shouting at you in public, which means he respects you. And I'm standing down in March. Rhonda's already minuted it, so don't bother arguing with either of us.";
  if (f.committeeHelp) return "Two years. You drove me to every meeting and never once told me I was wrong in front of anyone. I'll do one more term. Then it's yours, if you want it. Think about it.";
  if (f.notYet) return f.contract ? "Two years. You kept a foot in Sydney the whole time, and then you put it down here. Good. Ring your old office and tell them. No, I'll do it. I've been looking forward to it." : "Two years. You took your time deciding, and then you decided. Craig's papers went in the stove, and I didn't have to light it.";
  if (f.handover) return "Two years. The place is in your name, Tom's in the papers, and I've got a sponge tin to myself again. The district's another matter. It always will be.";
  return "Two years. The farm's on its feet, and that was what you promised me, in the end. The district's another matter. It always will be.";
}
