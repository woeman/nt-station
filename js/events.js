// Event cards for the station. Each draws on one or more commerce concepts and usually asks for a decision.
// when(g, m): eligibility. scheduled: fires whenever eligible. forced: only fires when queued.
// choices(g) returns [{ label, sub, act(g) -> optional result text }].
const $ = n => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-AU');
const n0 = n => Math.round(n).toLocaleString('en-AU');
const ok = [{ label: 'Noted' }];
const DRY = [3, 4, 5, 6, 7, 8, 9];

export const SCHED = {
  recv(g, d) {
    if (g.rand() < 0.16) {
      g.post('Bad debt: Top End Livestock Traders went into administration', [['xOther', d.amt], ['recv', -d.amt]]);
      g.news(`Top End Livestock Traders collapsed owing you ${$(d.amt)}. Creditors may get a few cents in the dollar, years from now.`);
      g.learn('counterparty-risk');
    } else { g.post('Top End Livestock Traders paid its invoice', [['cash', d.amt], ['recv', -d.amt]], 'op:receipts'); g.news(`Top End Livestock Traders paid the ${$(d.amt)} it owed you, on time.`); }
  },
  access(g, d) { g.earn('Land access compensation', 'revOther', d.amt); },
  banEnds(g) { g.S.px.lx.shock = -0.12; g.news('Live export has resumed under new welfare rules. Boats are loading in Darwin again, though buyers are cautious and prices are soft.'); },
};

export const EVENTS = [
  {
    id: 'outlook', scheduled: true, when: (g, m) => m === 7, // drawn as August closes, so the card is read on 1 September from: 'Bureau of Meteorology', title: 'Wet season outlook',
    concepts: ['expected-value'],
    body: g => { const f = g.S.climate.forecast; return `The Bureau's first outlook for the coming wet gives a ${Math.round(f.el * 100)}% chance of El Nino (a late, lighter wet) and a ${Math.round(f.la * 100)}% chance of La Nina (an early, heavier one). A firmer call comes in November. Whatever falls between now and March is all the grass you get for a year, so this is the month to decide how many cattle to carry into it. Wet-season rainfall cover is on sale until the end of October.`; },
    choices: () => ok,
  },
  {
    id: 'annual', forced: true, from: 'Your accountant, Priya', title: 'The books are closed for the year',
    concepts: ['closing-entries', 'three-statements'],
    body: g => { const y = g.S.ledger.prev; return `${y.fy} is done. Net profit after tax was ${$(y.is.np)} on revenue of ${$(y.is.rev)}. Operating cash flow was ${$(y.cf.opT)}. You turned off ${n0(y.sold)} head. Tax for the year is ${$(y.tax)}, due in December${y.lossCF > 0 ? `, and you carry ${$(y.lossCF)} of tax losses forward` : ''}.${y.tax > 0 && y.is.pbt < y.taxable - 1 ? ` Tax is worked out on taxable income of ${$(y.taxable)}, not on the profit, because the herd is taxed as it is sold rather than as it grows. The annual report shows the working.` : ''} Return on assets came in at ${(y.ratios.roa * 100).toFixed(1)}%.`; },
    choices: () => [{ label: 'Open the annual report', act: () => 'open:annual' }, { label: 'Later' }],
  },
  {
    id: 'injury', forced: true, from: 'Your head stockman', title: 'An accident in the yards',
    concepts: ['whs', 'compulsory-insurance', 'morale'],
    fire: g => { g.S.ins.pol.workers.claims.push(g.S.t); g.S.ins.lastIncident = g.S.t; },
    body: () => `One of the ringers was hit by a gate when a cow charged in the drafting pound, at the end of a run of 14-hour days. The flying doctor took him to Mount Isa with a broken leg. He'll be off for two months. Workers compensation, which every employer must carry, pays his medical bills and most of his wages, but you pay the first week and your premium goes up. NT WorkSafe is asking what fatigue controls the camp has.`,
    choices: () => [
      { label: 'Pay for rehab and bring in a safety plan', sub: 'Costs $22,000 now, halves future incident risk and cuts the workers comp premium 20%', act: g => { g.pay('Injury costs and safety review', 'xOther', 22000); g.S.staff.training = true; g.S.staff.morale += 8; g.S.rep += 1; } },
      { label: 'Cover the minimum', sub: 'Costs $6,000, and morale and reputation take a hit', act: g => { g.pay('Injury costs not covered by workers compensation', 'xOther', 6000); g.S.staff.morale -= 15; g.S.rep -= 4; } },
    ],
  },
  {
    id: 'covenant', forced: true, from: 'Diane Kowalski, Rural Bank', title: 'The bank is worried',
    concepts: ['covenants', 'leverage', 'credit-assessment'],
    body: g => `Your equity ratio has slipped to ${(g.equityRatio() * 100).toFixed(0)}%, under our 50% covenant. If it falls below 35% we will appoint receivers. I need to see a plan to reduce debt or rebuild equity.`,
    // Only what can really be sold is offered: the last 500 breeders stay, and nothing leaves while the roads are cut.
    choices: g => {
      const n = g.roadsOpen() ? Math.min(1500, g.S.herd.breeders - 500) : 0;
      return [
        ...(n >= 100 ? [{ label: `Sell ${n.toLocaleString('en-AU')} breeders and put it against the loan`, sub: `Raises about ${$(n * g.netHead('south', 'culls'))} after freight`, act: g => { const before = g.S.cash; const r = g.destock('culls', n, 'south'); if (r) return r; g.repay('mortgage', Math.max(0, g.S.cash - before)); } }] : []),
        { label: 'Tell Diane you\'ll trade out of it', sub: n >= 100 ? 'No change. Risky if the season turns.' : g.roadsOpen() ? 'The herd is down to its last breeders, so there are no cows to sell. Risky if the season turns.' : 'The roads are cut, so no cattle can be sold until they dry. Risky if the season turns.' },
      ];
    },
  },
  {
    id: 'lxban', once: true, w: 0.9, when: (g, m) => g.S.t > 12 && [4, 5, 6].includes(m), from: 'Rural Wire', title: 'Live export suspended',
    concepts: ['sovereign-risk', 'trade-policy', 'diversification'],
    fire: g => { const k = 4 + Math.floor(g.rand() * 3); g.S.mods.lxBan = g.S.t + 1 + k; g.S.px.beef.shock -= 0.1; g.S.sched = g.S.sched || []; g.S.sched.push({ t: g.S.t + 1 + k, type: 'banEnds' }); },
    body: g => `After footage of cattle being mistreated in an overseas abattoir went to air, the federal government has suspended all live cattle exports until every animal can be traced to an approved facility. Nobody knows how long it will last. The boats in Darwin are leaving empty. Hundreds of thousands of northern cattle bred for that market now have nowhere to go but east, and the Queensland store market has already fallen. Feeder steers that sit through the wet will be too heavy for the boats by the time they sail again.`,
    choices: () => [
      // banOff: the sale policy was moved off the boat because of the suspension, so the to-do list can say when Darwin reopens.
      { label: 'Switch sale cattle to Queensland now', sub: 'A lower price a kilo, in a market that has already fallen, but the grass is saved', act: g => { for (const c of ['steers2', 'heifers2']) if (g.S.sell[c] === 'export') { g.S.sell[c] = 'south'; g.S.ev.flags.banOff = 1; } return 'Sale cattle will go east at the next muster.'; } },
      { label: 'Hold them and wait for the boats', sub: 'They eat grass and get heavier while you wait', act: g => { for (const c of ['steers2', 'heifers2']) if (g.S.sell[c] === 'export') { g.S.sell[c] = 'hold'; g.S.ev.flags.banOff = 1; } g.learn('holding-costs'); } },
    ],
  },
  {
    id: 'permits', cool: 22, w: 1.1, when: g => g.S.t > 5 && !(g.S.mods.lxBan > g.S.t), from: 'Northern Territory Livestock Exporters', title: 'Jakarta cuts import permits',
    concepts: ['trade-policy', 'sovereign-risk', 'price-taker'],
    fire: g => { g.S.px.lx.shock -= 0.16; },
    body: g => `Indonesia has issued permits for far fewer feeder cattle this quarter, saying it wants to be self-sufficient in beef. Exporters have dropped their Darwin price to $${g.priceKg('export', 'steers2').toFixed(2)} a kilo. Permits have been cut and restored before, and it usually lasts a few months.`,
    choices: () => ok,
  },
  {
    id: 'asiaboom', cool: 20, w: 1, when: g => g.S.t > 4 && !(g.S.mods.lxBan > g.S.t), from: 'Rural Wire', title: 'Boats can\'t find enough cattle',
    concepts: ['income-elasticity', 'supply-shock'],
    fire: g => { g.S.px.lx.shock += 0.14; },
    body: g => `Rising incomes in Indonesia and Vietnam are lifting beef demand, and a new feedlot buyer has entered the market. Exporters are short of cattle and have lifted the Darwin price to $${g.priceKg('export', 'steers2').toFixed(2)} a kilo. A forward contract would lock some of it in.`,
    choices: () => ok,
  },
  {
    id: 'noboats', cool: 14, w: 0.9, when: (g, m) => [4, 5, 6, 7, 8].includes(m) && !(g.S.mods.lxBan > g.S.t), from: 'Your exporter\'s agent', title: 'The boat is delayed',
    concepts: ['supply-chain', 'bottleneck'],
    fire: g => { g.S.mods.noBoats = g.S.t + 2; },
    body: () => 'The ship booked for next month has failed its inspection in Singapore and won\'t load in Darwin until it is fixed. Nothing goes on the water next month. Cattle mustered for the boat will have to go back to the paddock, go east, or wait in the export yards at your cost.',
    choices: () => ok,
  },
  {
    id: 'southdry', cool: 26, w: 0.9, when: g => g.S.t > 6, from: 'Rural Wire', title: 'Queensland is destocking',
    concepts: ['supply-shock', 'price-taker'],
    fire: g => { g.S.mods.southDry = g.S.t + 8; g.S.px.beef.shock -= 0.08; },
    body: () => 'Drought across western Queensland has saleyards full and meatworks booked out for weeks. Nobody down there is buying store cattle, and the price for anything trucked east has fallen about a fifth. The Darwin boats don\'t care what the weather is doing in Longreach.',
    choices: () => ok,
  },
  {
    id: 'southwet', cool: 26, w: 0.9, when: g => g.S.t > 6 && !(g.S.mods.southDry > g.S.t), from: 'Rural Wire', title: 'Restockers are chasing cattle',
    concepts: ['supply-shock', 'seasonality'],
    fire: g => { g.S.mods.southWet = g.S.t + 7; g.S.px.beef.shock += 0.08; },
    body: () => 'Flooding rain has broken the drought across Queensland and everyone with grass wants cattle to eat it. Store prices in the east have jumped, and northern heifers and weaners are suddenly worth trucking.',
    choices: () => ok,
  },
  {
    id: 'dogs', cool: 24, w: 1.1, when: (g, m) => [3, 4, 5].includes(m) && g.S.t > 1, from: 'Barkly Landcare', title: 'Wild dogs are on the move',
    concepts: ['free-rider', 'externality'],
    body: g => `Wild dog numbers are up after the wet, and calves are being bitten across the district. A coordinated aerial baiting run works only if nearly every station joins in, because dogs don't stop at fences. We're asking each lease for $9 a square kilometre (${$(g.active().reduce((s, p) => s + g.meta(p.id).km2, 0) * 9)} for you). Of course, if your neighbours all bait, you may get the benefit anyway.`,
    choices: g => { const cost = g.active().reduce((s, p) => s + g.meta(p.id).km2, 0) * 9; return [
      { label: 'Join the baiting run', sub: `${$(cost)}. Reputation up.`, act: g => { g.pay('Contribution to the district wild dog baiting run', 'xStock', cost); g.S.rep += 3; g.S.herd.dogs = true; return 'The run went ahead with nearly every station in. Calf losses stayed low.'; } },
      { label: 'Let the neighbours pay', sub: 'Free, unless too many think the same way', act: g => { g.S.rep -= 3; if (g.rand() < 0.45) { const H = g.S.herd, n = Math.round(H.calves * 0.08); H.calves -= n; return `Too many stations held back and the run was called off. Dogs took about ${n0(n)} of your calves.`; } return 'Enough neighbours paid. You got the benefit for free this time, and the district noticed.'; } },
    ]; },
  },
  {
    id: 'agistin', cool: 20, w: 1, when: (g, m) => [3, 4, 5, 6].includes(m) && !g.S.agist && g.herdAE() < g.ratedCapacity(false) * 0.95, from: 'A Queensland cattleman', title: 'Can you take some cattle?',
    concepts: ['opportunity-cost', 'carrying-capacity', 'natural-capital'],
    body: g => `A grazier from near Winton has run out of grass and wants to put 2,500 cows on agistment with you for nine months at $3.20 a head a week. That is about ${$(2500 * 3.2 * 39)} for the grass they eat. You are running ${n0(g.herdAE())} adult equivalents on country rated for ${n0(g.ratedCapacity(false))}.`,
    choices: () => [
      { label: 'Take them', sub: 'Good money if the feed holds. They eat like 2,900 of your own.', act: g => { g.S.agist = { head: 2500, ae: 2875, rate: 3.2, until: g.S.t + 9 }; g.spreadStock(); g.S.rep += 2; } },
      { label: 'Keep the grass for your own', sub: 'No income, no extra pressure on the country' },
    ],
  },
  {
    id: 'outstation', once: true, when: g => g.S.t > 14 && g.S.t < 52, w: 1.3, from: 'Stock and station agent, Craig', title: 'Lancewood Outstation is for sale',
    concepts: ['lease-buy', 'economies-of-scale', 'leverage'],
    body: g => { const p = g.pad('outstation'), cap = g.capacity(p), price = cap * g.S.macro.landIdx * 1.06; return `The family next door is selling up. Lancewood Outstation is 1,900 square kilometres of downs with nine waters, rated for about ${n0(cap)} adult equivalents. Bare of cattle it should make around ${$(price)}. Or they would lease it to you for three years at ${$(price * 0.04)} a year. More country spreads your camp, your plant and your overheads further, but you would have to find the cattle to stock it.`; },
    choices: g => { const p = g.pad('outstation'), price = g.capacity(p) * g.S.macro.landIdx * 1.06; const chk = g.bankCheck(price, price); return [
      { label: 'Buy it with a 20-year loan', sub: chk.ok ? `The bank will lend ${$(price)}` : `The bank would decline: ${g.bankWhy(chk)}`, act: g => { const c = g.bankCheck(price, price); if (!c.ok) return `Diane declined the loan: ${g.bankWhy(c)}.`; g.S.loans.push({ id: 'outloan', name: 'Lancewood Outstation loan (20 yr)', bal: price, margin: 2.6, months: 240, kind: 'term' }); g.post('Loan drawn for Lancewood Outstation', [['cash', price], ['loans', -price]], 'fin:draw'); g.post('Purchased the Lancewood Outstation lease, 1,900 sq km', [['land', price], ['cash', -price]], 'inv:assets'); p.owned = true; p.feed = g.capacity(p) * 3; g.learn('book-market'); return 'Lancewood is yours. It is bare of cattle: shift some across, breed up or buy in.'; } },
      { label: 'Lease it for three years', sub: `${$(price * 0.04)} a year, no debt`, act: g => { p.leased = true; p.feed = g.capacity(p) * 3; g.S.outLease = { rent: price * 0.04, until: g.S.t + 36 }; return 'The lease is signed. Lancewood is bare of cattle until you shift some in.'; } },
      { label: 'Let it go' },
    ]; },
  },
  {
    id: 'investor', once: true, when: g => g.S.t > 10, w: 0.8, from: 'Harrow Agricultural Fund', title: 'An equity partner',
    concepts: ['debt-equity', 'valuation'],
    body: g => { const amt = Math.round(g.netWorthMarket() * 0.16 / 100000) * 100000; return `A superannuation-backed fund wants exposure to northern beef. They offer ${$(amt)} in cash for 20% of the station company's after-tax profits, paid each September, indefinitely. No repayments and no interest, but a permanent claim on your profits and a seat at the table. Their offer implies your whole company is worth ${$(amt / 0.2)}. The market says your equity is worth ${$(g.netWorthMarket())}.`; },
    choices: g => { const amt = Math.round(g.netWorthMarket() * 0.16 / 100000) * 100000; return [
      { label: 'Accept the investment', sub: `+${$(amt)} cash now`, act: g => { g.S.investor = { share: 0.2, owed: 0, since: g.S.t }; g.post('Investor capital received from Harrow Agricultural Fund', [['cash', amt], ['invEq', -amt]], 'fin:equity'); } },
      { label: 'Decline politely' },
    ]; },
  },
  {
    id: 'fixrate', cool: 24, w: 0.8, when: g => g.S.t > 3 && !g.S.loans.find(l => l.id === 'mortgage')?.fixed, from: 'Diane Kowalski, Rural Bank', title: 'Fix your loan?',
    concepts: ['interest-rate-risk', 'cash-rate'],
    body: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); const fix = g.S.macro.cash + 2.4 + 0.35 + (g.S.macro.infl > 3 ? 0.25 : -0.1); return l ? `Your pastoral loan is on a variable ${g.loanRate(l).toFixed(2)}%. I can fix it for three years at ${fix.toFixed(2)}%. Markets ${g.S.macro.infl > 3 ? 'expect rates to rise' : 'think rates have peaked'}, but nobody really knows.` : 'Your pastoral loan is paid off.'; },
    choices: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); const fix = g.S.macro.cash + 2.4 + 0.35 + (g.S.macro.infl > 3 ? 0.25 : -0.1); return l ? [
      { label: `Fix at ${fix.toFixed(2)}% for 3 years`, act: g => { l.fixed = { rate: fix, until: g.S.t + 36 }; l.name = 'Pastoral loan (fixed)'; } },
      { label: 'Stay variable' },
    ] : ok; },
  },
  {
    id: 'trader', cool: 12, w: 1, when: (g, m) => DRY.includes(m) && g.S.herd.steers2 > 800 && g.roadsOpen(), from: 'Top End Livestock Traders', title: 'A better price, later',
    concepts: ['counterparty-risk', 'working-capital'],
    body: g => `A new trading outfit offers 12 cents a kilo over the going Queensland price for 600 of your feeder steers, picked up at your yards this week, payable in 60 days. They are privately owned, two years old, and nobody at the pub knows who backs them.`,
    choices: g => { const k = Math.min(600, g.S.herd.steers2), w = g.weight('steers2'), amt = k * w * 0.95 * (g.priceKg('south', 'steers2') + 0.12); return [
      { label: `Sell ${k} steers on terms`, sub: `${$(amt)} due in 60 days, and they pay the freight`, act: g => { g.S.herd.steers2 -= k; g.post(`Sold ${k} feeder steers to Top End Livestock Traders on 60-day terms`, [['recv', amt], ['livestock', -amt]]); g.S.sched = g.S.sched || []; g.S.sched.push({ t: g.S.t + 2, type: 'recv', amt }); g.spreadStock(); g.learn('accrual-cash'); } },
      { label: 'Stick with buyers you know' },
    ]; },
  },
  {
    id: 'fuel', once: true, w: 0.8, when: g => g.S.t > 6, from: 'Rural Wire', title: 'Diesel jumps',
    concepts: ['inflation', 'real-nominal', 'freight-costs'],
    fire: g => { g.S.mods.fuelShock = g.S.t + 6; g.S.mods.inflShock = g.S.t + 6; g.S.px.diesel.shock += 0.3; },
    body: () => 'Production cuts overseas have sent crude oil up 30%. Out here everything runs on diesel: the bore engines, the grader, the helicopter and every road train. Freight, mustering and the bore run all get dearer, and inflation is expected to rise for at least six months.',
    choices: () => ok,
  },
  {
    id: 'fxslump', cool: 20, w: 0.8, when: g => g.S.t > 3, from: 'Rural Wire', title: 'The Aussie dollar slides',
    concepts: ['exchange-rate'],
    fire: g => { g.S.mods.fxShock = { d: -0.012, until: g.S.t + 3 }; },
    body: () => 'Global investors are dumping riskier currencies, and the Australian dollar is falling. Bad news for anyone buying imported trucks or helicopters. Good news for exporters, because the same US-dollar price for cattle is now worth more Australian dollars.',
    choices: () => ok,
  },
  {
    id: 'recession', once: true, w: 0.7, when: g => g.S.t > 16, from: 'Rural Wire', title: 'The economy stalls',
    concepts: ['business-cycle', 'income-elasticity'],
    fire: g => { g.S.mods.recession = g.S.t + 8; g.S.px.beef.shock -= 0.06; },
    body: () => 'Two quarters of shrinking output and rising unemployment. Consumer confidence has slumped, and markets expect the Reserve Bank to cut rates. Households trade down from steak to mince, and restaurant orders for the better cuts have fallen away.',
    choices: () => ok,
  },
  {
    id: 'writeoff', once: true, when: (g, m) => m === 4 && g.S.t > 10, scheduled: true, from: 'Your accountant, Priya', title: 'Instant asset write-off',
    concepts: ['fiscal-policy', 'depreciation', 'capex-opex'],
    fire: g => { g.S.mods.writeOffWindow = g.S.t + 1; },
    body: () => "Last night's federal budget lets businesses deduct the full cost of new assets bought before 30 June, instead of depreciating them over years. Nothing changes in your accounts, which still depreciate, but your tax bill this year falls. If you were going to put down bores or buy plant anyway, June is the time.",
    choices: () => ok,
  },
  {
    id: 'droughtloan', once: true, when: g => g.S.mods.drought > g.S.t, from: 'Regional Investment Corporation', title: 'Drought support',
    concepts: ['fiscal-policy', 'debt-equity'],
    body: () => 'The Barkly is drought-declared. The government offers concessional drought loans: up to $2,000,000 at a fixed 2.75% for ten years, interest-only for the first two. Your Farm Management Deposits can also be withdrawn early without penalty while the declaration lasts.',
    choices: () => [
      { label: 'Take a $2,000,000 drought loan', sub: 'Cheap money to carry you through', act: g => { g.S.loans.push({ id: 'drought', name: 'Concessional drought loan (10 yr)', bal: 2000000, margin: 0, fixed: { rate: 2.75, until: 9999 }, months: 120, io: g.S.t + 24, kind: 'term' }); g.post('Concessional drought loan drawn', [['cash', 2000000], ['loans', -2000000]], 'fin:draw'); } },
      { label: 'Manage without it' },
    ],
  },
  {
    id: 'failedwet', cool: 11, w: 3, when: (g, m) => m === 3 && g.S.mods.drought > g.S.t && g.roadsOpen(), from: 'Your head stockman', title: 'There\'s no grass coming',
    concepts: ['sunk-cost', 'opportunity-cost', 'carrying-capacity'],
    body: g => `The wet was a fizzer and what you see in the paddocks now is all there is until next summer. You are carrying ${n0(g.herdAE())} adult equivalents. If they all stay, the country will be bare by September, cows will die and next year's calves won't come. Cattle sold now are in good order and the trucks can get in. Everyone else on the Barkly is doing the same sums.`,
    choices: g => [
      { label: 'Sell hard and early', sub: `All bullocks, most heifers and 2,000 of the oldest cows go east this month`, act: g => { g.destock('steers3', g.S.herd.steers3, 'meatworks'); g.destock('heifers2', g.S.herd.heifers2 * 0.6, 'south'); g.destock('culls', 2000, 'meatworks'); return 'The road trains took four days. The country that is left has a chance.'; } },
      { label: 'Send 3,000 cows away on agistment', sub: `${$(3000 * 4.2 * 35)} for eight months in Queensland, plus freight both ways`, act: g => { const cost = 3000 * 4.2 * 35 + 3000 * g.freight('south') * 2; g.pay('Agistment and freight for 3,000 cows sent to Queensland', 'xOther', cost); g.S.mods.away = { ae: 3450, until: g.S.t + 8 }; g.spreadStock(); return 'They will come home in calf if it rains.'; } },
      { label: 'Hold on and hope for early storms', sub: 'Costs nothing today' },
    ],
  },
  {
    id: 'wageclaim', cool: 11, w: 1.2, when: (g, m) => m === 6 && g.S.staff.hands > 0, from: 'Your head stockman', title: 'The mines are hiring',
    concepts: ['real-nominal', 'morale', 'turnover'],
    body: g => `Two of the ringers have been offered jobs driving trucks at a mine for nearly double the money. They'd rather stay with cattle, but the award rise doesn't keep up with what everything costs. Inflation is running at ${g.S.macro.infl.toFixed(1)}%. An extra 5% on top of the award would probably keep the camp together.`,
    choices: () => [
      { label: 'Pay the extra 5%', sub: 'Morale up, wage costs up for good', act: g => { g.S.macro.wageIdx *= 1.05; g.S.staff.morale += 14; } },
      { label: 'Award rate only', sub: 'Morale down, and someone may leave', act: g => { g.S.staff.morale -= 12; } },
    ],
  },
  {
    id: 'fmdscare', once: true, w: 0.7, when: g => g.S.t > 18, from: 'NT Chief Veterinary Officer', title: 'Foot-and-mouth next door',
    concepts: ['biosecurity', 'externality', 'expected-value'],
    fire: g => { g.S.px.lx.shock -= 0.08; g.S.px.beef.shock -= 0.05; },
    body: () => 'Foot-and-mouth disease has been confirmed in Indonesia, a few hundred kilometres from the Top End. Australia is free of it, and one case here would shut every beef export market overnight for a year or more. Markets are jumpy. The government is asking stations to tighten up: a wash-down bay at the grid, visitor logs, and no backpacker\'s boots off the plane without disinfecting.',
    choices: () => [
      { label: 'Build a wash-down bay and tighten the gate', sub: '$38,000. Reputation up.', act: g => { g.pay('Biosecurity: wash-down bay, signage and visitor controls', 'xOther', 38000); g.S.rep += 4; return 'Every vehicle through the grid is washed and logged. Buyers and the neighbours have noticed.'; } },
      { label: 'It\'s the government\'s job at the border', sub: 'Free. Most likely nothing happens.', act: g => { g.S.rep -= 2; } },
    ],
  },
  {
    id: 'carbon', once: true, when: g => g.S.t > 12, w: 1, from: 'Tablelands Carbon', title: 'An early burning carbon trial',
    concepts: ['carbon-markets', 'natural-capital', 'externality', 'stakeholders'],
    body: () => 'Late dry-season wildfires burn hot and release far more greenhouse gas than cool fires lit early in the dry. The government method for savanna fire management pays carbon credits for that shift, but only on country that gets more than 600 mm of rain in an average year. Bullwaddy gets about 430. Tablelands Carbon is running a trial for the drier country: a station that moves its fire to the early dry on scrub, red soil and spinifex country earns credits each June, sold to private buyers for about $34 each. A neighbouring Aboriginal ranger group, with years of early burning behind it, has offered to plan and light the burns with your camp. Joining costs $60,000 and commits the lease for 25 years.',
    choices: () => [
      { label: 'Join the trial and work with the rangers', sub: '$60,000 now. Income for every paddock burnt early, less for any that burn late.', act: g => { g.pay('Early burning carbon trial: joining fee and fire mapping', 'xOther', 60000); g.S.carbon = { since: g.S.t }; g.S.rep += 4; } },
      { label: 'Not now' },
    ],
  },
  {
    id: 'pipeline', once: true, w: 0.7, when: g => g.S.t > 8, from: 'A gas exploration company', title: 'They want to drill on the lease',
    concepts: ['pastoral-lease', 'stakeholders', 'contracts'],
    body: () => 'A gas explorer holds a permit over the south of the station and wants access for seismic lines and two test wells in the Desert Block. A pastoral lease gives you the grazing, not the minerals, so you cannot refuse, but they must agree compensation with you. They offer $180,000 a year for three years. Their trucks will cut up tracks, bring weeds and leave gates open. Native title holders are negotiating their own agreement.',
    choices: () => [
      { label: 'Sign their standard agreement', sub: '$180,000 a year for three years', act: g => { g.earn('Land access compensation', 'revOther', 180000); g.S.sched = g.S.sched || []; g.S.sched.push({ t: g.S.t + 12, type: 'access', amt: 180000 }, { t: g.S.t + 24, type: 'access', amt: 180000 }); return 'The first cheque has arrived. So have forty trucks.'; } },
      { label: 'Get a lawyer and negotiate', sub: '$25,000 in fees for better terms: weed wash-downs, a bore left behind, more money', act: g => { g.pay('Legal fees, land access agreement', 'xOther', 25000); g.earn('Land access compensation', 'revOther', 260000); g.S.sched = g.S.sched || []; g.S.sched.push({ t: g.S.t + 12, type: 'access', amt: 260000 }, { t: g.S.t + 24, type: 'access', amt: 260000 }); const p = g.pad('desert'); if (p.waters < g.meta('desert').maxWaters) p.waters++; g.S.rep += 2; return 'You held out for $260,000 a year, weed controls and one test hole cased as a stock bore in the Desert Block.'; } },
    ],
  },
  {
    id: 'buffel', once: true, w: 0.8, when: (g, m) => g.S.t > 6 && [8, 9, 10].includes(m), from: 'Your agronomist in Katherine', title: 'More buffel?',
    concepts: ['externality', 'natural-capital', 'stakeholders'],
    body: () => 'Buffel grass was brought in from Africa and grows more feed on red country than anything native. Seeding the Jump-Up from the air before the wet would lift what it carries. It also spreads where it isn\'t wanted, pushes out native grasses, burns hotter, and the neighbouring Aboriginal land trust and the parks service have both asked stations not to sow more of it.',
    choices: () => [
      { label: 'Seed the Jump-Up with buffel', sub: '$70,000. More feed, hotter fires, some unhappy neighbours.', act: g => { g.pay('Aerial seeding of buffel grass, Jump-Up', 'xOther', 70000); const p = g.pad('jumpup'); p.cond = Math.min(95, p.cond + 12); g.S.rep -= 4; } },
      { label: 'Leave the native pasture alone', sub: 'Reputation up', act: g => { g.S.rep += 2; } },
    ],
  },
  {
    id: 'fire', forced: true, from: 'Bushfires NT', title: 'Fire on the boundary',
    concepts: ['insurance', 'self-insurance', 'expected-value'],
    fire: g => { g.S.ins.market = Math.min(1.5, g.S.ins.market + 0.04); },
    body: g => { const P = g.S.ins.pol.property, breaks = g.active().some(p => p.breaks > g.S.t - 10); return `A fire lit by dry lightning is running on a 30-kilometre front on the station to the south, and tomorrow is forecast hot with a strong south-easterly. ${breaks ? 'Your breaks were graded this year, which gives a crew something to burn back from.' : 'Your firebreaks have not been graded this year.'} You can put the grader and the whole camp on it tonight and hire a water bomber. ${P.on ? `The buildings and fences are insured for ${Math.round(P.sum * 100)}% of their value with a $${P.excess.toLocaleString()} excess${g.S.ins.pol.livestock.on ? ', and the cattle are insured too' : ', but the cattle are not insured'}.` : 'The station is not insured.'} Nobody insures grass.`; },
    choices: () => {
      const burn = (g, k) => {
        const hit = g.active().filter(p => ['desert', 'bullwaddy', 'turkey', 'jumpup'].includes(p.id)).slice(0, k < 1 ? 1 : 3);
        for (const p of hit) { p.feed *= 1 - 0.6 * k; p.fireT = g.S.t; }
        const loss = (250000 + g.rand() * 650000) * g.propertyRV() / 7650000 * k, H = g.S.herd, n = Math.min(H.breeders - 500, Math.round((80 + g.rand() * 300) * k));
        g.addLoss('property', 'fire', 'Fire damage', k < 1 ? 'The front broke through in one place and took 40 km of fence and a set of yards before the camp pulled it up.' : 'The fire crossed the boundary on a wide front and took fences, tanks, poly pipe and an outstation camp.', loss, { cat: 0.08 });
        if (n > 0) { H.breeders -= n; g.addLoss('livestock', 'fire', 'Cattle lost in the fire', `${n} breeders were caught by the fire front. ${hit.map(p => g.meta(p.id).name).join(', ')} ${hit.length > 1 ? 'are' : 'is'} burnt black.`, n * g.valueHead('breeders'), { payLoss: false }); }
        return 'claim';
      };
      return [
        { label: 'Grader, camp and a water bomber', sub: '$45,000 tonight. Cuts the chance of losses a lot, but not to zero.', act: g => { g.pay('Back-burning, grader and water bomber', 'xFire', 45000); g.S.rep += 2; g.learn('risk-register'); const breaks = g.active().some(p => p.breaks > g.S.t - 10); if (g.rand() < (breaks ? 0.06 : 0.16)) return burn(g, 0.5); return 'The back-burn held on the boundary break. You lost a few kilometres of fence and nothing else.'; } },
        { label: 'Leave it to the volunteers', sub: 'Free, but about a 35% chance it gets in', act: g => { if (g.rand() < 0.35) return burn(g, 1); return 'The wind dropped overnight and the neighbours\' crew held it. You were lucky.'; } },
      ];
    },
  },
  {
    id: 'flood', forced: true, from: 'Rural Wire', title: 'Coolibah Creek comes down',
    concepts: ['insurance', 'exclusions', 'natural-capital'],
    fire: g => {
      const p = g.pad('coolibah'), H = g.S.herd, n = Math.min(H.breeders - 500, Math.round(p.ae / g.aePerHead() * (0.02 + g.rand() * 0.05)));
      g.addLoss('property', 'flood', 'Flood damage', 'Floodwater took out the creek crossings, 60 km of fencing and two sets of troughs, and cut the station road for five weeks.', (60000 + g.rand() * 120000) * g.propertyRV() / 7650000, { cat: 0.06 });
      if (n > 0) { H.breeders -= Math.round(n * 0.7); H.calves = Math.max(0, H.calves - Math.round(n * 0.3)); g.addLoss('livestock', 'flood', 'Cattle lost in the flood', `About ${n} head were swept away or bogged on the Coolibah Creek channels.`, n * g.valueHead('breeders') * 0.85, { payLoss: false }); }
      g.S.mods.roadsCut = g.S.t + 2; p.feed *= 1.25; p.cond = Math.min(95, p.cond + 2);
    },
    body: g => `A monsoon low sat over the Barkly for a week and Coolibah Creek ran a banker, kilometres wide. Fences and crossings are gone and cattle were caught on the channels. The station road is cut for another month. When it drains, the flooded country will grow more feed than anywhere on the place. ${g.S.ins.pol.property.flood ? 'You added flood cover to your property policy.' : 'Standard station property cover excludes flood unless you add it.'}`,
    choices: () => [{ label: 'See the damage', act: () => 'claim' }],
  },
  {
    id: 'bankreview', scheduled: true, when: (g, m) => m === 9 && g.S.t > 8, from: 'Diane Kowalski, Rural Bank', title: 'Annual bank review',
    concepts: ['credit-assessment', 'covenants'],
    body: g => { const c = g.bankCheck(0); return `Time for your yearly review. Equity ratio ${(c.eqr * 100).toFixed(0)}% (we need 50%), debt to lease value ${(c.lvr * 100).toFixed(0)}% (we cap at 60%), interest cover ${c.ic === null ? 'n/a' : c.ic.toFixed(1) + ' times'} (we want 1.5). Your overdraft limit is ${$(g.S.odLimit)}. The wet is coming: no cattle leave and no money arrives until April.`; },
    choices: g => { const c = g.bankCheck(0); return [
      { label: 'Ask for a bigger overdraft', sub: c.ok ? '+$750,000 limit, $6,000 fee' : `Unlikely: ${g.bankWhy(c)}`, act: g => { { const k = g.bankCheck(0); if (!k.ok) return `Diane says no until the numbers improve: ${g.bankWhy(k)}.`; } g.pay('Overdraft facility fee', 'xInt', 6000); g.S.odLimit += 750000; g.learn('working-capital'); return 'Approved. Your overdraft limit is now ' + $(g.S.odLimit) + '.'; } },
      { label: 'No changes' },
    ]; },
  },
  {
    id: 'takeover', once: true, w: 1.5, when: g => g.S.t > 48, from: 'Meridian Pastoral', title: 'A takeover offer',
    concepts: ['valuation', 'npv'],
    body: g => { const offer = g.netWorthMarket() * 1.06 + g.totalDebt(); return `Meridian Pastoral, which runs 400,000 head across the north for overseas pension funds, wants to buy the station company walk-in walk-out for ${$(offer)}, including taking over your ${$(g.totalDebt())} of debt. That values your equity about 6% above its market value, before counting what your future profits are worth to you. Accepting ends your time here.`; },
    choices: () => [
      { label: 'Sell to Meridian', sub: 'The game ends with a sale', act: g => { g.S.over = true; g.S.ended = 'sold'; g.S.saleBonus = g.netWorthMarket() * 0.06; } },
      { label: 'Not for sale' },
    ],
  },
];
