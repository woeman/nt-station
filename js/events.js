// Event cards. Each draws on one or more commerce concepts and usually asks for a decision.
// when(g, m): eligibility. scheduled: fires whenever eligible. forced: only fires when queued.
// choices(g) returns [{ label, sub, act(g) -> optional result text }].
const $ = n => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-AU');
const ok = [{ label: 'Noted' }];

export const SCHED = {
  recv(g, d) {
    if (g.rand() < 0.16) {
      g.post('Bad debt: Pinnacle Commodities went into administration', [['xOther', d.amt], ['recv', -d.amt]]);
      g.news(`Pinnacle Commodities collapsed owing you ${$(d.amt)}. Creditors may get a few cents in the dollar, years from now.`);
      g.learn('counterparty-risk');
    } else { g.post('Pinnacle Commodities paid its invoice', [['cash', d.amt], ['recv', -d.amt]], 'op:receipts'); g.news(`Pinnacle Commodities paid the ${$(d.amt)} it owed you, on time.`); }
  },
  fertRise(g) { g.S.px.urea.shock += 0.18; g.news('Urea prices climbed again as the gas shortage dragged on.'); },
};

export const EVENTS = [
  {
    id: 'outlook', scheduled: true, when: (g, m) => m === 2, from: 'Bureau of Meteorology', title: 'Seasonal outlook',
    concepts: ['expected-value'],
    body: g => { const f = g.S.climate.forecast; return `The Bureau's winter outlook gives a ${Math.round(f.el * 100)}% chance of El Nino (drier) and a ${Math.round(f.la * 100)}% chance of La Nina (wetter). A firmer update comes in May. Premiums for multi-peril crop insurance will jump if an El Nino is declared, so cover bought at April sowing is cheaper.`; },
    choices: () => ok,
  },
  {
    id: 'annual', forced: true, from: 'Your accountant, Sunil', title: 'The books are closed for the year',
    concepts: ['closing-entries', 'three-statements'],
    body: g => { const y = g.S.ledger.prev; return `${y.fy} is done. Net profit after tax was ${$(y.is.np)} on revenue of ${$(y.is.rev)}. Operating cash flow was ${$(y.cf.opT)}. Tax for the year is ${$(y.tax)}, due in December${y.lossCF > 0 ? `, and you carry ${$(y.lossCF)} of tax losses forward` : ''}. Return on assets came in at ${(y.ratios.roa * 100).toFixed(1)}%.`; },
    choices: () => [{ label: 'Open the annual report', act: () => 'open:annual' }, { label: 'Later' }],
  },
  {
    id: 'injury', forced: true, from: 'Tom, your farmhand', title: 'An accident in the yards',
    concepts: ['whs', 'compulsory-insurance', 'morale'],
    fire: g => { g.S.ins.pol.workers.claims.push(g.S.t); g.S.ins.lastIncident = g.S.t; },
    body: g => `Tom was crushed against a gate while drafting sheep after a run of 14-hour days. He'll be off for two months. Workers compensation, which every employer must carry, pays his medical bills and most of his wages, but you pay the first week and your premium goes up. SafeWork is asking what fatigue controls you have in place.`,
    choices: () => [
      { label: 'Pay for physio and bring in a safety plan', sub: 'Costs $8,500 now, halves future incident risk and cuts the workers comp premium 20%', act: g => { g.pay('Injury costs and safety review', 'xOther', 8500); g.S.staff.training = true; g.S.staff.morale += 8; g.S.rep += 1; } },
      { label: 'Cover the minimum', sub: 'Costs $2,500, and morale and reputation take a hit', act: g => { g.pay('Injury costs not covered by workers compensation', 'xOther', 2500); g.S.staff.morale -= 15; g.S.rep -= 4; } },
    ],
  },
  {
    id: 'covenant', forced: true, from: 'Diane Kowalski, Rural Bank', title: 'The bank is worried',
    concepts: ['covenants', 'leverage', 'credit-assessment'],
    body: g => `Your equity ratio has slipped to ${(g.equityRatio() * 100).toFixed(0)}%, under our 50% covenant. If it falls below 35% we will appoint receivers. I need to see a plan to reduce debt or rebuild equity.`,
    choices: g => [
      { label: 'Sell 400 ewes and put it against the mortgage', sub: `Raises about ${$(400 * g.ewePrice() * 0.96)}`, act: g => { const before = g.S.cash; g.sellEwes(400); const raised = g.S.cash - before; g.repay('mortgage', raised); } },
      { label: 'Tell Diane you\'ll trade out of it', sub: 'No change. Risky if the season turns.' },
    ],
  },
  {
    id: 'fert-spike', w: 1.2, cool: 24, when: (g, m) => [0, 1, 2].includes(m) && g.S.t > 1, from: 'Rural Wire', title: 'Gas shortage hits fertiliser',
    concepts: ['supply-chain', 'inflation', 'hedging'],
    fire: g => { g.S.px.urea.shock += 0.2; },
    body: g => `A gas plant outage overseas has pushed urea to ${$(g.usd('urea') / g.S.macro.fx)}/t, and suppliers warn of further rises before sowing. Your reseller will lock today's price if you pay upfront for this season's nitrogen.`,
    choices: g => { const kg = 870 * 70; const cost = kg * g.nPrice(); return [
      { label: `Pre-buy ${Math.round(kg / 1000)} t of nitrogen now`, sub: `Costs ${$(cost)} today. Covers about 70 kg/ha on your crop paddocks.`, act: g => { g.pay('Nitrogen pre-purchased for the season', 'xFert', cost); g.S.mods.nPrepaid = (g.S.mods.nPrepaid || 0) + kg; g.S.sched = (g.S.sched || []); g.S.sched.push({ t: g.S.t + 1, type: 'fertRise' }); g.learn('hedging'); } },
      { label: 'Wait and buy at sowing', sub: 'Prices could rise further, or fall back.', act: g => { g.S.sched = (g.S.sched || []); if (g.rand() < 0.6) g.S.sched.push({ t: g.S.t + 1, type: 'fertRise' }); } },
    ]; },
  },
  {
    id: 'corridor', w: 1, cool: 18, when: g => g.S.t > 3, from: 'Rural Wire', title: 'Grain corridor closed',
    concepts: ['supply-shock', 'price-taker'],
    fire: g => { g.S.px.wheat.shock += 0.17; g.S.px.barley.shock += 0.1; g.S.px.canola.shock += 0.06; },
    body: g => `Fighting has closed a major Northern Hemisphere export corridor, removing millions of tonnes of wheat from world trade. Benchmark prices have jumped. Local wheat is now ${$(g.price('wheat'))}/t. Shocks like this fade as trade reroutes, so it may be a window to sell or forward-contract.`,
    choices: () => ok,
  },
  {
    id: 'bumper', w: 1, cool: 18, when: g => g.S.t > 5, from: 'Rural Wire', title: 'Record crops in the north',
    concepts: ['supply-shock', 'price-taker'],
    fire: g => { g.S.px.wheat.shock -= 0.13; g.S.px.canola.shock -= 0.08; g.S.px.barley.shock -= 0.08; },
    body: g => `Ideal weather across the American and European grain belts points to record harvests. Wheat futures have slumped, and local bids have followed to ${$(g.price('wheat'))}/t. Growers who forward-sold earlier in the year are looking smart.`,
    choices: () => ok,
  },
  {
    id: 'tariff', once: true, when: g => g.S.t > 8, w: 0.8, from: 'Rural Wire', title: 'Barley shut out of a key market',
    concepts: ['trade-policy', 'diversification'],
    fire: g => { g.S.mods.barleyTariff = g.S.t + 18; },
    body: () => 'The largest importer of Australian barley has imposed an 80% anti-dumping duty, effectively closing the market. Exporters are scrambling for new buyers in the Middle East and South-East Asia. Expect barley to trade about 20% weaker for at least 18 months.',
    choices: () => ok,
  },
  {
    id: 'strike', w: 0.8, cool: 20, when: g => g.S.t > 4, from: 'Rural Wire', title: 'Port strike backs up the grain chain',
    concepts: ['supply-chain'],
    fire: g => { g.S.mods.portStrike = g.S.t + 2; },
    body: () => 'Wharf workers at the export terminal have walked off over pay and rosters. Ships are queuing, receival sites are full, and traders have widened their farm-gate discount by about $26/t until it is resolved.',
    choices: () => ok,
  },
  {
    id: 'locusts', cool: 24, w: 1.1, when: (g, m) => [8, 9].includes(m) && g.S.paddocks.some(p => p.crop), from: 'Local Land Services', title: 'Locust bands hatching',
    concepts: ['free-rider', 'externality'],
    body: g => { const ha = g.S.paddocks.filter(p => p.crop).reduce((s, p) => s + g.meta(p.id).ha, 0); return `Plague locust nymphs are hatching across the district. Aerial spraying works only if almost everyone joins in. We're asking each landholder to contribute $14 per cropped hectare (${$(ha * 14)} for you). Of course, if your neighbours all pay, the swarm may never reach you anyway.`; },
    choices: g => { const ha = g.S.paddocks.filter(p => p.crop).reduce((s, p) => s + g.meta(p.id).ha, 0); return [
      { label: 'Contribute to the campaign', sub: `${$(ha * 14)}. Reputation up.`, act: g => { g.pay('Contribution to district locust campaign', 'xSeed', ha * 14); g.S.rep += 3; return 'The campaign knocked the bands down before they could fly. Your crops were barely touched.'; } },
      { label: 'Let the neighbours pay', sub: 'Free, unless too many think the same way', act: g => { g.S.rep -= 3; if (g.rand() < 0.45) { for (const p of g.S.paddocks.filter(p => p.crop)) p.crop.damage *= 0.84; return 'Too many landholders held back. The swarm got airborne and stripped about 16% of your standing crops.'; } return 'Enough neighbours paid. You got the benefit for free this time, and the district noticed.'; } },
    ]; },
  },
  {
    id: 'drift', cool: 30, w: 0.8, when: (g, m) => [8, 9, 10].includes(m) && g.S.paddocks.some(p => p.crop), from: 'Gus Pappas, your neighbour', title: 'Spray drift on the vineyard',
    concepts: ['externality', 'stakeholders'],
    body: g => `Gus says herbicide from your last spray run drifted onto his vineyard and scorched two rows of vines. He wants $22,000 for the lost crop. ${g.S.ins.pol.liability.on ? 'Your public liability policy covers damage you cause others, less a $1,000 excess.' : 'You have no public liability cover at the moment.'}`,
    choices: () => [
      { label: 'Accept responsibility', sub: 'Pay Gus, and claim it if you are insured', act: g => { g.addLoss('liability', 'drift', 'Spray drift claim', 'You accepted that your spray drifted onto the Pappas vineyard and agreed to pay for the damaged vines.', 22000); g.S.rep += 2; return 'claim'; } },
      { label: 'Dispute the claim', sub: 'Lawyers cost $6,000. You might win.', act: g => { g.pay('Legal fees, spray drift dispute', 'xOther', 6000); if (g.rand() < 0.55) { g.addLoss('liability', 'drift', 'Spray drift claim', 'The weather records backed Gus. You owe him for the vines, as well as your lawyers.', 22000); g.S.rep -= 5; return 'claim'; } g.S.rep -= 2; return 'The weather data showed the wind was blowing away from Gus that day. The claim was dropped, but the relationship is frosty.'; } },
    ],
  },
  {
    id: 'lambdeal', once: true, when: (g, m) => [9, 10].includes(m) && g.S.flock.lambs > 300, from: 'Coreway Supermarkets', title: 'A supermarket lamb contract',
    concepts: ['monopsony', 'contracts', 'hedging'],
    body: g => `Coreway, one of the two supermarket chains that buy most of the country's lamb, offers to take your whole drop for the next 12 months at a fixed ${$(g.lambPrice() * 0.95)} a head. That's about 5% under today's saleyard price, but guaranteed. Lambs outside their weight specification will be paid at 80%.`,
    choices: g => [
      { label: 'Sign the contract', sub: 'Certainty, at their price', act: g => { g.S.mods.lambContract = { price: g.lambPrice() * 0.95 * 0.97, until: g.S.t + 12 }; } },
      { label: 'Stay on the open market', sub: 'Keep the upside and the risk' },
    ],
  },
  {
    id: 'mulesing', once: true, when: g => g.S.t > 6, w: 1.2, from: 'Wool broker, Fiona', title: 'Retailers turn on mulesing',
    concepts: ['csr', 'differentiation', 'stakeholders'],
    body: () => 'Several global fashion brands will only buy wool from flocks that are not mulesed, a painful procedure to prevent flystrike. Non-mulesed wool now earns about a 12% premium, but the flock needs more checking, more chemical treatment over summer, and breeding for plainer bodies.',
    choices: () => [
      { label: 'Go non-mulesed', sub: '+12% wool price, extra summer labour and treatment costs, reputation up', act: g => { g.S.flock.mulesFree = true; g.S.rep += 6; } },
      { label: 'Keep mulesing for now', sub: 'Cheaper to run, but buyers and the public notice', act: g => { g.S.px.wool.shock -= 0.04; g.S.rep -= 3; } },
    ],
  },
  {
    id: 'carbon', once: true, when: g => g.S.t > 14, w: 1, from: 'Clean Energy Regulator', title: 'Soil carbon projects open',
    concepts: ['carbon-markets', 'natural-capital', 'externality'],
    body: g => { const avg = g.active().reduce((s, p) => s + p.soil, 0) / g.active().length; return `A new method lets farmers earn carbon credits for raising soil carbon. Each June your soil is measured, and gains above your baseline earn credits, worth about $34 a tonne. Losses must be paid back. Registration costs $15,000 and commits the farm for 25 years. Your average soil health is ${avg.toFixed(0)}.`; },
    choices: () => [
      { label: 'Register a project', sub: '$15,000 now, income for building soil', act: g => { g.pay('Carbon project registration and baseline survey', 'xOther', 15000); const avg = g.active().reduce((s, p) => s + p.soil, 0) / g.active().length; g.S.carbon = { base: avg, since: g.S.t }; g.S.rep += 2; } },
      { label: 'Not now' },
    ],
  },
  {
    id: 'kelly', once: true, when: g => g.S.t > 14 && g.S.t < 44, w: 1.3, from: 'Stock and station agent, Craig', title: "Kelly's Block is for sale",
    concepts: ['lease-buy', 'economies-of-scale', 'leverage'],
    body: g => { const ha = 380, price = g.S.macro.landIdx * 1.06; return `The Kellys are retiring. Their 380 ha of grey clay next door goes to auction, likely around ${$(price)}/ha (${$(price * ha)}). Or they'd lease it to you for three years at ${$(price * ha * 0.045)} a year. More hectares spread your machinery, labour and overheads further.`; },
    choices: g => { const price = g.S.macro.landIdx * 1.06 * 380; const chk = g.bankCheck(price, price); return [
      { label: 'Buy it with a 20-year loan', sub: chk.ok ? `The bank will lend ${$(price)}` : 'The bank would decline this loan', act: g => { const c = g.bankCheck(price, price); if (!c.ok) return 'Diane declined the loan. Your equity or servicing numbers are too thin.'; g.S.loans.push({ id: 'kellyloan', name: "Kelly's Block loan (20 yr)", bal: price, margin: 2.6, months: 240, kind: 'term' }); g.post("Loan drawn for Kelly's Block", [['cash', price], ['loans', -price]], 'fin:draw'); g.post("Purchased Kelly's Block, 380 ha", [['land', price], ['cash', -price]], 'inv:assets'); const p = g.pad('kelly'); p.owned = true; p.use = 'pasture'; g.learn('book-market'); return "Kelly's Block is yours. It's been run as pasture, so it's ready to graze or crop."; } },
      { label: 'Lease it for three years', sub: `${$(price * 0.045)} a year, no debt`, act: g => { const p = g.pad('kelly'); p.leased = true; p.use = 'pasture'; g.S.kellyLease = { rent: price * 0.045, until: g.S.t + 36 }; } },
      { label: 'Let it go' },
    ]; },
  },
  {
    id: 'investor', once: true, when: g => g.S.t > 10, w: 0.8, from: 'Harrow Family Office', title: 'An equity partner',
    concepts: ['debt-equity', 'valuation'],
    body: g => `A Sydney family office wants exposure to agriculture. They offer ${$(650000)} in cash for 20% of the farm company's after-tax profits, paid each September, indefinitely. No repayments and no interest, but a permanent claim on your profits and a seat at the table. Their offer implies your whole company is worth ${$(650000 / 0.2)}. The market says your equity is worth ${$(g.netWorthMarket())}.`,
    choices: () => [
      { label: 'Accept the investment', sub: '+$650,000 cash now', act: g => { g.S.investor = { share: 0.2, owed: 0, since: g.S.t }; g.post('Investor capital received from Harrow Family Office', [['cash', 650000], ['invEq', -650000]], 'fin:equity'); } },
      { label: 'Decline politely' },
    ],
  },
  {
    id: 'fixrate', cool: 24, w: 0.8, when: g => g.S.t > 3 && !g.S.loans.find(l => l.id === 'mortgage')?.fixed, from: 'Diane Kowalski, Rural Bank', title: 'Fix your mortgage?',
    concepts: ['interest-rate-risk', 'cash-rate'],
    body: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); const fix = g.S.macro.cash + 2.55 + 0.35 + (g.S.macro.infl > 3 ? 0.25 : -0.1); return l ? `Your mortgage is on a variable ${g.loanRate(l).toFixed(2)}%. I can fix it for three years at ${fix.toFixed(2)}%. Markets ${g.S.macro.infl > 3 ? 'expect rates to rise' : 'think rates have peaked'}, but nobody really knows.` : 'Your mortgage is paid off.'; },
    choices: g => { const l = g.S.loans.find(l => l.id === 'mortgage'); const fix = g.S.macro.cash + 2.55 + 0.35 + (g.S.macro.infl > 3 ? 0.25 : -0.1); return l ? [
      { label: `Fix at ${fix.toFixed(2)}% for 3 years`, act: g => { l.fixed = { rate: fix, until: g.S.t + 36 }; l.name = 'Rural mortgage (fixed)'; } },
      { label: 'Stay variable' },
    ] : ok; },
  },
  {
    id: 'contractor', cool: 12, w: 1.4, when: (g, m) => [8, 9].includes(m) && !g.S.own.header && g.S.paddocks.some(p => p.crop), from: 'Ray, your harvest contractor', title: 'Harvest is booked out',
    concepts: ['make-buy', 'bottleneck'],
    body: () => "Ray rings: it's a big year and every header in the district is booked. He can guarantee you a spot for a $12,000 priority fee. Otherwise you're in the queue, and if a storm comes through while your crop is waiting, it's your problem.",
    choices: () => [
      { label: 'Pay the priority fee', sub: '$12,000', act: g => { g.pay('Harvest priority booking fee', 'xContract', 12000); g.S.mods.contractorShort = 0; } },
      { label: 'Take your chances in the queue', act: g => { g.S.mods.contractorShort = g.S.t + 4; } },
    ],
  },
  {
    id: 'trader', cool: 10, w: 1.2, when: g => ['wheat', 'barley', 'canola', 'sorghum'].some(c => g.S.silo[c].t > 300), from: 'Pinnacle Commodities', title: 'A better price, later',
    concepts: ['counterparty-risk', 'working-capital'],
    body: g => { const c = ['wheat', 'canola', 'barley', 'sorghum'].find(c => g.S.silo[c].t > 300); return `A young trader from Pinnacle Commodities offers $20/t over the bulk handler's price for up to 800 t of your ${c}, payable in 60 days. Pinnacle is new, privately owned and unrated.`; },
    choices: g => { const c = ['wheat', 'canola', 'barley', 'sorghum'].find(c => g.S.silo[c].t > 300); const s = g.S.silo[c]; const tt = Math.min(800, s.t); const pr = g.price(c) + s.prem + 20; return [
      { label: `Sell ${Math.round(tt)} t to Pinnacle`, sub: `${$(tt * pr)} due in 60 days`, act: g => { const carry = s.v * tt / s.t; s.v -= carry; s.t -= tt; const amt = tt * pr; g.post(`Sold ${Math.round(tt)} t ${c} to Pinnacle on 60-day terms`, [['recv', amt], ['grain', -carry], ['revMkt', -(amt - carry)]]); g.S.sched = g.S.sched || []; g.S.sched.push({ t: g.S.t + 2, type: 'recv', amt }); g.learn('accrual-cash'); } },
      { label: 'Stick with the bulk handler' },
    ]; },
  },
  {
    id: 'influencer', cool: 12, w: 1.3, when: g => g.S.own.shop && g.S.staff.manager, from: 'Mel, your shop manager', title: 'Your flour has gone viral',
    concepts: ['word-of-mouth', 'adstock'],
    fire: g => { g.S.shop.viral = 0.9; g.S.shop.aware = Math.min(100, g.S.shop.aware + 15); },
    body: () => 'A Sydney food writer posted a video of her sourdough made with your stone-milled flour. Orders are pouring in. The mill can only grind so much a month, so some of this demand will go unmet.',
    choices: () => [
      { label: 'Run extra marketing this month', sub: '+$4,000 to ride the wave', act: g => { g.pay('Extra marketing to ride viral demand', 'xMkt', 4000); g.S.shop.aware = Math.min(100, g.S.shop.aware + 12); } },
      { label: 'Let it run its course' },
    ],
  },
  {
    id: 'rival', once: true, when: g => g.S.own.shop && g.S.shop.hist.length > 6, from: 'Mel, your shop manager', title: 'A rival shop opens',
    concepts: ['differentiation', 'generic-strategies', 'market-structure'],
    fire: g => { g.S.shop.rival = true; },
    body: () => 'A big operation 20 minutes down the highway has opened its own farm-gate store with cheaper flour in plain bags. Our foot traffic has dropped by about a fifth.',
    choices: () => [
      { label: 'Match them: cut your price 15%', sub: 'Compete on cost', act: g => { g.S.shop.price *= 0.85; g.learn('elasticity'); } },
      { label: 'Differentiate: heritage grains, better story', sub: '$15,000 for packaging and provenance', act: g => { g.pay('Heritage range, packaging and provenance story', 'xMkt', 15000); g.S.shop.aware = Math.min(100, g.S.shop.aware + 22); g.S.shop.rival = false; g.S.shop.cap += 600; return 'The heritage range stands apart. Customers who care about provenance are back, and you added a second millstone.'; } },
      { label: 'Do nothing' },
    ],
  },
  {
    id: 'incentive', once: true, when: g => g.S.own.shop && g.S.staff.manager && g.S.shop.hist.length > 3, from: 'Mel, your shop manager', title: 'Mel wants performance pay',
    concepts: ['principal-agent', 'morale'],
    body: () => "Mel has run the shop for a few months and asks for pay tied to results. She'd be happy with a commission on sales, or a share of the shop's profit. Each will change what she pays attention to.",
    choices: () => [
      { label: '5% commission on sales', sub: 'She pushes volume hard', act: g => { g.S.shop.incentive = 'commission'; g.S.staff.morale += 8; } },
      { label: '12% of shop profit', sub: 'She watches costs as well as sales', act: g => { g.S.shop.incentive = 'profit'; g.S.staff.morale += 8; } },
      { label: 'Keep her on salary', sub: 'Cheaper, but she may lose interest', act: g => { g.S.staff.morale -= 8; } },
    ],
  },
  {
    id: 'pricewar', cool: 30, w: 0.7, when: g => g.S.own.shop && g.S.shop.hist.length > 4, from: 'Rural Wire', title: 'Supermarket flour price war',
    concepts: ['market-structure', 'elasticity'],
    fire: g => { g.S.mods.priceWar = g.S.t + 4; },
    body: () => 'Both major supermarkets have cut home-brand plain flour to 99 cents a kilo. Premium flour is a different product, but some shoppers will drift. Expect softer sales for a few months.',
    choices: () => ok,
  },
  {
    id: 'recession', once: true, w: 0.7, when: g => g.S.t > 16, from: 'Rural Wire', title: 'The economy stalls',
    concepts: ['business-cycle', 'income-elasticity'],
    fire: g => { g.S.mods.recession = g.S.t + 8; },
    body: () => 'Two quarters of shrinking output and rising unemployment. Consumer confidence has slumped, retailers report weak spending, and markets expect the Reserve Bank to cut rates. Luxuries and treats are the first things households drop.',
    choices: () => ok,
  },
  {
    id: 'oil', once: true, w: 0.8, when: g => g.S.t > 6, from: 'Rural Wire', title: 'Oil price shock',
    concepts: ['inflation', 'real-nominal'],
    fire: g => { g.S.mods.fuelShock = g.S.t + 6; g.S.mods.inflShock = g.S.t + 6; g.S.px.urea.shock += 0.08; },
    body: () => 'OPEC-style production cuts have sent crude oil up 30%. Diesel, freight, chemicals and fertiliser are all getting dearer, and inflation is expected to rise for at least six months.',
    choices: () => ok,
  },
  {
    id: 'fxslump', cool: 20, w: 0.8, when: g => g.S.t > 3, from: 'Rural Wire', title: 'The Aussie dollar slides',
    concepts: ['exchange-rate'],
    fire: g => { g.S.mods.fxShock = { d: -0.012, until: g.S.t + 3 }; },
    body: () => 'Global investors are dumping riskier currencies, and the Australian dollar is falling. Bad news for anyone buying imported machinery or fertiliser. Good news for exporters, because the same US-dollar price for grain and wool is now worth more Australian dollars.',
    choices: () => ok,
  },
  {
    id: 'writeoff', once: true, when: (g, m) => m === 4 && g.S.t > 10, scheduled: true, from: 'Your accountant, Sunil', title: 'Instant asset write-off',
    concepts: ['fiscal-policy', 'depreciation', 'capex-opex'],
    fire: g => { g.S.mods.writeOffWindow = g.S.t + 1; },
    body: () => "Last night's federal budget lets small businesses deduct the full cost of new assets bought before 30 June, instead of depreciating them over years. Nothing changes in your accounts, which still depreciate, but your tax bill this year falls. If you were going to invest anyway, June is the time.",
    choices: () => ok,
  },
  {
    id: 'droughtloan', once: true, when: g => g.S.mods.drought > g.S.t, from: 'Regional Investment Corporation', title: 'Drought support',
    concepts: ['fiscal-policy', 'debt-equity'],
    body: () => 'The district is drought-declared. The government offers concessional drought loans: up to $400,000 at a fixed 2.75% for ten years, interest-only for the first two. Your Farm Management Deposits can also be withdrawn early without penalty while the declaration lasts.',
    choices: () => [
      { label: 'Take a $400,000 drought loan', sub: 'Cheap money to carry you through', act: g => { g.S.loans.push({ id: 'drought', name: 'Concessional drought loan (10 yr)', bal: 400000, margin: 0, fixed: { rate: 2.75, until: 9999 }, months: 120, kind: 'term' }); g.post('Concessional drought loan drawn', [['cash', 400000], ['loans', -400000]], 'fin:draw'); } },
      { label: 'Manage without it' },
    ],
  },
  {
    id: 'coldsnap', cool: 11, w: 2, when: (g, m) => m === 6, from: 'Bureau of Meteorology', title: 'Cold snap at lambing',
    concepts: ['expected-value', 'casual-permanent'],
    fire: g => { g.S.mods.coldSnap = g.S.t + 1; },
    body: g => `A polar outbreak is forecast for early August, right as your ewes start lambing. Newborn lambs die quickly in wind and sleet. ${g.S.own.shelter ? 'Your shelterbelts will cut the wind chill.' : 'Your paddocks have little shelter.'}`,
    choices: () => [
      { label: 'Hire a casual for August', sub: '$7,200 including casual loading', act: g => { g.S.staff.casual = Math.max(1, g.S.staff.casual); g.S.mods.coldSnapCover = g.S.t + 1; } },
      { label: 'Ride it out' },
    ],
  },
  {
    id: 'wageclaim', cool: 11, w: 1.2, when: (g, m) => m === 6 && g.S.staff.farmhand > 0, from: 'Tom, your farmhand', title: 'A pay conversation',
    concepts: ['real-nominal', 'morale'],
    body: g => `Tom says the award rise doesn't keep up with what everything costs. Inflation is running at ${g.S.macro.infl.toFixed(1)}%. He'd like an extra 4% on top of the award to stay.`,
    choices: () => [
      { label: 'Give him the extra 4%', sub: 'Morale up, wage costs up', act: g => { g.S.macro.wageIdx *= 1.04; g.S.staff.morale += 14; } },
      { label: 'Award rate only', sub: 'Morale down', act: g => { g.S.staff.morale -= 10; } },
    ],
  },
  {
    id: 'fire', forced: true, from: 'Rural Fire Service', title: 'Fire on the ridge',
    concepts: ['insurance', 'self-insurance', 'expected-value'],
    fire: g => { g.S.ins.market = Math.min(1.5, g.S.ins.market + 0.04); },
    body: g => { const P = g.S.ins.pol.property; return `A lightning strike has started a fire on the ridge two properties over, and the forecast is hot and windy. You can pay crews to cut firebreaks and stand by with water carts tonight. ${P.on ? `Your property is insured for ${Math.round(P.sum * 100)}% of its value with a $${P.excess.toLocaleString()} excess${g.S.ins.pol.livestock.on ? ', and the flock is insured too' : ', but the flock is not insured'}.` : 'Your property is not insured.'}`; },
    choices: () => {
      const burn = (g, k) => {
        const scale = g.propertyRV() / 900000, loss = (120000 + g.rand() * 300000) * scale * k, f = g.S.flock, n = Math.min(Math.max(0, f.ewes - 200), Math.round(f.ewes * (0.08 + g.rand() * 0.17) * k));
        g.addLoss('property', 'fire', 'Fire damage', k < 1 ? 'The front broke through one of your breaks and burned the hay shed and a run of fences before crews stopped it.' : 'The fire jumped the road and tore through the hay shed, the stock yards, fences and the old machinery shed.', loss, { cat: 0.08 });
        if (n > 0) { f.ewes -= n; g.addLoss('livestock', 'fire', 'Sheep lost in the fire', `${n} ewes were caught by the fire front. Pasture across Stony Rise and Top Hill is burnt black for months.`, n * g.ewePrice() * 0.96, { payLoss: false }); }
        g.S.mods.burnt = g.S.t + 4; for (const p of g.S.paddocks) if (p.crop && p.crop.type === 'sorghum') p.crop.damage *= 0.6;
        return 'claim';
      };
      return [
        { label: 'Cut breaks and stand by', sub: '$9,000 tonight. Cuts the chance of losses a lot, but not to zero.', act: g => { g.pay('Firebreaks and standby crews', 'xOther', 9000); g.S.rep += 2; g.learn('risk-register'); if (g.rand() < 0.08) return burn(g, 0.5); return 'The front turned at your breaks. You lost a few fence posts and nothing else.'; } },
        { label: 'Rely on the brigade', sub: 'Free, but about a 30% chance it reaches you', act: g => { if (g.rand() < 0.3) return burn(g, 1); return 'The brigade held the line on the ridge. You were lucky.'; } },
      ];
    },
  },
  {
    id: 'flood', forced: true, from: 'Rural Wire', title: 'The creek breaks its banks',
    concepts: ['insurance', 'exclusions', 'natural-capital'],
    fire: g => { const p = g.pad('creek'); if (p.crop) p.crop.damage *= 0.72; g.addLoss('property', 'flood', 'Flood damage', 'Floodwater wrecked the creek crossings, washed out a kilometre of fencing and soaked the hay.', (15000 + g.rand() * 25000) * g.propertyRV() / 900000, { cat: 0.06 }); },
    body: g => `Days of heavy rain sent the creek over Creek Flat. ${g.pad('creek').crop ? 'The crop there sat under water for two days, and a good part of it is gone.' : 'Nothing was planted there, but fences and crossings are wrecked.'} Floodwater also dumped fresh silt that will feed the soil. ${g.S.ins.pol.property.flood ? 'You added flood cover to your property policy.' : 'Standard farm property cover excludes flood unless you add it.'}`,
    choices: () => [{ label: 'See the damage', act: () => 'claim' }],
  },
  {
    id: 'bankreview', scheduled: true, when: (g, m) => m === 9 && g.S.t > 8, from: 'Diane Kowalski, Rural Bank', title: 'Annual bank review',
    concepts: ['credit-assessment', 'covenants'],
    body: g => { const c = g.bankCheck(0); return `Time for your yearly review. Equity ratio ${(c.eqr * 100).toFixed(0)}% (we need 50%), debt to land value ${(c.lvr * 100).toFixed(0)}% (we cap at 60%), interest cover ${c.ic === null ? 'n/a' : c.ic.toFixed(1) + ' times'} (we want 1.5). Your overdraft limit is ${$(g.S.odLimit)}.`; },
    choices: g => { const c = g.bankCheck(0); return [
      { label: 'Ask for a bigger overdraft', sub: c.ok ? '+$150,000 limit, $1,500 fee' : 'Unlikely while you miss the bank\'s tests', act: g => { if (!g.bankCheck(0).ok) return 'Diane says no until the numbers improve.'; g.pay('Overdraft facility fee', 'xInt', 1500); g.S.odLimit += 150000; g.learn('working-capital'); return 'Approved. Your overdraft limit is now ' + $(g.S.odLimit) + '.'; } },
      { label: 'No changes' },
    ]; },
  },
  {
    id: 'takeover', once: true, w: 1.5, when: g => g.S.t > 40, from: 'Agrimax Holdings', title: 'A takeover offer',
    concepts: ['valuation', 'npv'],
    body: g => { const offer = g.netWorthMarket() * 1.06 + g.totalDebt(); return `Agrimax, a listed agribusiness that runs 400,000 ha across three states, wants to buy your farm company outright for ${$(offer)}, including taking over your ${$(g.totalDebt())} of debt. That values your equity about 6% above its market value, before counting what your future profits are worth to you. Accepting ends your tenure here.`; },
    choices: g => [
      { label: 'Sell to Agrimax', sub: 'The game ends with a sale', act: g => { g.S.over = true; g.S.ended = 'sold'; g.S.saleBonus = g.netWorthMarket() * 0.06; } },
      { label: 'Not for sale' },
    ],
  },
];
