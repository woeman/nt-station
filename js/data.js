// Static game data: crops, paddocks, staff, investments and the concept almanac.

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SEASON = ['Summer', 'Summer', 'Autumn', 'Autumn', 'Autumn', 'Winter', 'Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer'];
// Long-run average rainfall (mm) for the fictional Yarran Valley, by calendar month.
export const RAIN_MEAN = [55, 50, 45, 38, 42, 40, 40, 40, 40, 48, 50, 52];

// sow: calendar months (0 = Jan) the crop can be sown. grow: months to maturity.
// yPot: potential yield t/ha. water: in-season water (mm) for full yield. cost: seed, chemicals,
// fuel and repairs per ha (excluding nitrogen). frost: sensitivity at flowering.
export const CROPS = {
  wheat: { name: 'Wheat', season: 'winter', sow: [3, 4, 5], grow: 7, yPot: 4.3, water: 290, cost: 365, frost: 0.8, cereal: true, colour: '#d8b45a' },
  barley: { name: 'Barley', season: 'winter', sow: [3, 4, 5], grow: 6, yPot: 4.9, water: 260, cost: 335, frost: 0.5, cereal: true, colour: '#c9a35b' },
  canola: { name: 'Canola', season: 'winter', sow: [3, 4], grow: 6, yPot: 2.1, water: 310, cost: 460, frost: 1.0, cereal: false, colour: '#e3cf3a' },
  sorghum: { name: 'Sorghum', season: 'summer', sow: [9, 10, 11], grow: 5, yPot: 5.2, water: 330, cost: 355, frost: 0, cereal: true, colour: '#a6543a' },
};
export const GRAINS = ['wheat', 'barley', 'canola', 'sorghum'];

export const PADDOCKS = [
  { id: 'creek', name: 'Creek Flat', ha: 210, soilType: 'Alluvial loam', fert: 1.12, frostProne: true, wet: true },
  { id: 'redgum', name: 'Red Gum', ha: 190, soilType: 'Clay loam', fert: 1.0 },
  { id: 'windmill', name: 'Windmill', ha: 240, soilType: 'Red loam', fert: 1.0 },
  { id: 'tophill', name: 'Top Hill', ha: 220, soilType: 'Sandy loam', fert: 0.88 },
  { id: 'stony', name: 'Stony Rise', ha: 260, soilType: 'Shallow stony', fert: 0.76 },
  { id: 'back', name: 'Back Paddock', ha: 230, soilType: 'Red loam', fert: 0.97 },
  { id: 'kelly', name: "Kelly's Block", ha: 380, soilType: 'Grey clay', fert: 1.04, neighbour: true },
];

export const STAFF = {
  farmhand: { name: 'Farmhand', wage: 5600, fte: 1, note: 'Full-time. Adds a full person of labour every month.' },
  agronomist: { name: 'Agronomist (retainer)', wage: 1900, fte: 0, note: 'Reveals the profit-maximising nitrogen rate, lifts yields about 4% and warns of frost and pests.' },
  manager: { name: 'Shop manager', wage: 5100, fte: 0, note: 'Required to open the farm shop. Morale affects sales.' },
};
export const CASUAL_WAGE = 7200; // per casual per month, includes 25% casual loading

export const INVEST = [
  { id: 'silos', name: 'Grain storage complex', cost: 240000, life: 25, benefit: 30000, concepts: ['holding-costs', 'seasonality', 'npv'],
    desc: 'Four 750 t silos with aeration. Lets you hold grain past the harvest price dip and sell when it suits you.',
    assume: 'Assumes 3,000 t stored a year earning about $14/t over harvest prices, less holding costs.' },
  { id: 'header', name: 'Own a header', cost: 420000, life: 10, benefit: 62000, concepts: ['make-buy', 'economies-of-scale', 'bottleneck'],
    desc: 'A second-hand combine harvester. No more waiting for the contractor, but it needs an operator at harvest and only pays with enough hectares.',
    assume: 'Saves $50/ha against the contractor on every cropped hectare, plus fewer weather delays, less extra labour.' },
  { id: 'solar', name: 'Solar and battery', cost: 130000, life: 20, benefit: 22800, concepts: ['npv', 'irr', 'capex-opex'],
    desc: 'A 60 kW array on the shed roofs and a battery for the bore pump. Cuts the power bill.',
    assume: 'Saves about $1,900 a month on electricity.' },
  { id: 'shop', name: 'Farm shop and stone mill', cost: 95000, life: 15, benefit: 30000, concepts: ['vertical-integration', 'market-structure', 'four-ps'],
    desc: 'Mill your own wheat into branded flour and sell it at the farm gate and online. Needs a shop manager.',
    assume: 'Depends entirely on your pricing and marketing. The estimate assumes a sensible price and steady promotion.' },
  { id: 'precision', name: 'Precision agriculture kit', cost: 110000, life: 8, benefit: 21000, concepts: ['innovation-adoption', 'npv'],
    desc: 'GPS autosteer, variable-rate spreading and yield mapping. Cuts seed, chemical and fertiliser use 6% and lifts yields 2%.',
    assume: 'Based on your current cropping area and input costs.' },
  { id: 'shelter', name: 'Shelterbelts and creek fencing', cost: 45000, life: 30, benefit: 6000, concepts: ['externality', 'natural-capital', 'stakeholders'],
    desc: 'Native tree belts along the paddock edges and fenced-off creek banks. Better lamb survival, healthier soil and a happier district.',
    assume: 'Lamb survival up 5%, soil health on pasture up each year. Benefits grow over time and are hard to price.' },
];

// The concept almanac. Each concept unlocks when it first matters in play.
export const CATS = ['Economics', 'Macro and trade', 'Finance', 'Accounting', 'Marketing', 'People', 'Operations', 'Strategy', 'Risk and insurance', 'Law and ethics'];
export const CONCEPTS = {
  'price-taker': ['Economics', 'Price taker', 'A business too small to influence the market price simply accepts it. In a perfectly competitive market, selling more does not push the price down for you.', 'Your wheat is a drop in a global ocean. You choose when and how you sell, never what the world price is.'],
  'supply-shock': ['Economics', 'Supply shocks', 'A sudden change in how much can be produced shifts the supply curve, moving the equilibrium price and quantity.', 'A drought or a conflict on the other side of the world can lift your grain price in a year your own crop is fine.'],
  'elasticity': ['Economics', 'Price elasticity of demand', 'The percentage change in quantity demanded for a 1% change in price. Above 1 is elastic: raising the price loses revenue. Below 1 is inelastic.', 'The farm shop chart shows how buyers react to your flour price. Steep falls in sales after a price rise mean demand is elastic.'],
  'diminishing-returns': ['Economics', 'Diminishing marginal returns', 'Adding more of one input while others stay fixed eventually adds less and less extra output.', 'The fertiliser curve flattens. The first 40 kg of nitrogen lifts yield far more than the next 40.'],
  'marginal-analysis': ['Economics', 'Marginal analysis (MR = MC)', 'Profit is maximised by expanding an activity until the extra revenue from one more unit equals its extra cost.', 'The best nitrogen rate is where the last kilogram adds grain worth exactly what that kilogram costs. Past that point you are paying for yield you lose money on.'],
  'limiting-factor': ['Economics', 'Complementary inputs', 'Some inputs only pay off together. Output is held back by whichever one is scarcest, the limiting factor.', 'Nitrogen is wasted in a dry season, because water, not nitrogen, is the binding constraint on yield.'],
  'opportunity-cost': ['Economics', 'Opportunity cost', 'The value of the best alternative you give up when you make a choice.', 'Feeding your own barley to sheep is not free. You give up the cash you could have sold it for.'],
  'comparative-advantage': ['Economics', 'Comparative advantage', 'Resources should be used where their relative advantage is greatest, even if they are not the best at anything in absolute terms.', 'Stony Rise grows poor crops but runs sheep nearly as well as anywhere. Graze the rocky country and crop the good flats.'],
  'economies-of-scale': ['Economics', 'Economies of scale', 'Average cost per unit falls as output rises, mainly because fixed costs are spread over more units.', 'A header costs the same to own whether it harvests 500 or 1,500 hectares. More hectares means a lower cost per hectare.'],
  'externality': ['Economics', 'Externalities', 'Costs or benefits that fall on people outside a transaction, so the market price ignores them.', 'Spray drift on a neighbour is a negative externality. Shelterbelts that house birds and store carbon create positive ones.'],
  'free-rider': ['Economics', 'Free-rider problem', 'When people can benefit from something without paying for it, too few choose to contribute and it is under-supplied.', 'Locust control only works if the whole district sprays. Each farmer is tempted to let the neighbours pay.'],
  'monopsony': ['Economics', 'Monopsony and buyer power', 'A market dominated by one large buyer lets that buyer push prices below competitive levels and dictate terms.', 'The supermarket lamb contract: one huge buyer, strict specifications, and a price that suits them.'],
  'market-structure': ['Economics', 'Perfect vs monopolistic competition', 'Identical products leave sellers with no pricing power. Differentiated products give each seller a downward-sloping demand curve they can price along.', 'Bulk wheat sells at the market price. Your own branded stone-milled flour lets you set the price yourself.'],
  'seasonality': ['Economics', 'Seasonal price patterns', 'Prices often dip when supply floods in at the same time each year and recover as it is used up.', 'At harvest everyone delivers at once, so local bids sag. Storage lets you wait for a better price, at a cost.'],
  'income-elasticity': ['Economics', 'Income elasticity of demand', 'How demand changes as incomes change. Luxury goods rise strongly with income and fall hard in a downturn.', 'Premium flour is a small luxury. Sales sag when consumer confidence slumps and jump at Christmas.'],
  'sunk-cost': ['Economics', 'Sunk costs', 'Money already spent that cannot be recovered. Good decisions compare only future costs and future benefits.', 'A frosted crop\'s sowing costs are gone either way. Whether to cut it for hay depends only on what happens next.'],

  'cash-rate': ['Macro and trade', 'The cash rate', 'The central bank\'s target interest rate for overnight loans between banks. It flows through to the rates on loans and deposits.', 'Your mortgage and overdraft are priced at the cash rate plus a margin. Every rate decision changes your repayments.'],
  'inflation': ['Macro and trade', 'Inflation', 'A sustained rise in the general price level, which erodes what each dollar can buy.', 'Fuel, fertiliser, wages and rates creep upward each month, squeezing your margins unless prices keep pace.'],
  'real-nominal': ['Macro and trade', 'Real vs nominal values', 'Nominal values are in current dollars. Real values strip out inflation to show true purchasing power.', 'A 3% pay rise when inflation is 4% is a real pay cut for your staff, and they notice.'],
  'exchange-rate': ['Macro and trade', 'Exchange rates', 'The price of one currency in terms of another. Commodities trade in US dollars, so a weaker Australian dollar raises local prices for exporters.', 'Watch AUD/USD. It moves your grain, wool and lamb prices even when world prices stand still.'],
  'trade-policy': ['Macro and trade', 'Tariffs and market access', 'A tariff is a tax on imports. A large importer imposing one can cut an exporter off from a market overnight.', 'When a big buyer slaps a duty on barley, the local barley price falls and growers switch crops.'],
  'fiscal-policy': ['Macro and trade', 'Fiscal policy', 'Government use of spending, taxes and concessions to support the economy or particular industries.', 'Drought loans and instant asset write-offs are fiscal policy aimed straight at farmers.'],
  'business-cycle': ['Macro and trade', 'The business cycle', 'Economies alternate between expansions and slowdowns, which shift consumer spending and business confidence.', 'Shop sales follow consumer confidence. A downturn hits luxuries like premium flour first.'],

  'tvm': ['Finance', 'Time value of money', 'A dollar today is worth more than a dollar in the future, because today\'s dollar can be invested to earn interest.', 'Every investment card discounts future savings back to today. A dollar saved in ten years is worth far less than one saved now.'],
  'amortisation': ['Finance', 'Loan amortisation', 'Each loan repayment pays the interest owing first, and the rest reduces the principal. Early repayments are mostly interest.', 'Your mortgage payment splits into interest, which is an expense, and principal, which is not. It just reduces what you owe.'],
  'npv': ['Finance', 'Net present value', 'The present value of an investment\'s future cash flows minus its upfront cost. A positive NPV means it earns more than your cost of capital.', 'Each investment shows its NPV at your borrowing rate. Positive means it should add value if the assumptions hold.'],
  'payback': ['Finance', 'Payback period', 'How many years until cumulative cash benefits repay the upfront cost. Simple, but it ignores the time value of money and anything after payback.', 'Solar pays back in about six years, but keeps saving for twenty. Payback alone undervalues it.'],
  'irr': ['Finance', 'Internal rate of return', 'The discount rate that makes an investment\'s NPV exactly zero. Accept if it beats your cost of capital.', 'If an investment\'s IRR is 12% and your loan costs 6.5%, it clears the hurdle with room to spare.'],
  'working-capital': ['Finance', 'Working capital and cash flow timing', 'The money tied up in running the business day to day. Costs arrive all year while income can arrive in lumps.', 'You pay for seed, fuel and wages for months before harvest pays you once. The overdraft bridges the gap.'],
  'debt-equity': ['Finance', 'Debt vs equity', 'Debt must be repaid with interest whatever happens. Equity investors share the profits and the risk, and often some control.', 'The family office\'s cash never has to be repaid, but they take a share of your profits every year.'],
  'leverage': ['Finance', 'Leverage', 'Using borrowed money to fund assets. It magnifies returns on equity in good years and losses in bad ones.', 'The higher your debt against your assets, the more a drought year hurts your equity.'],
  'hedging': ['Finance', 'Forward contracts and hedging', 'A forward contract fixes a price today for delivery later, trading away upside to cut price risk.', 'Lock in a harvest price now. If prices crash you are protected, but you must deliver even if your crop fails.'],
  'diversification': ['Finance', 'Diversification', 'Combining activities whose results do not move together reduces the variability of the whole.', 'Sheep, several crops and a shop rarely all have a bad year at once.'],
  'interest-rate-risk': ['Finance', 'Fixed vs variable rates', 'A fixed rate buys certainty about repayments. You win if rates rise, and lose if they fall.', 'Fixing your mortgage protects you from rate rises but locks you out of cuts.'],
  'credit-assessment': ['Finance', 'Credit assessment (the five Cs)', 'Lenders judge character, capacity to repay, capital, collateral and conditions before they lend.', 'The bank checks your equity ratio and your ability to service the loan before approving anything.'],
  'covenants': ['Finance', 'Loan covenants', 'Conditions written into a loan, such as a minimum equity ratio, that the borrower must keep or the lender can act.', 'Let your equity ratio sink below the bank\'s floor and they stop lending, then start asking hard questions.'],
  'counterparty-risk': ['Finance', 'Counterparty risk', 'The risk that the other party to a deal fails to pay or deliver what they promised.', 'A buyer offering a higher price on 60-day terms is only better if they actually pay.'],
  'fmd': ['Finance', 'Farm Management Deposits', 'An Australian scheme letting primary producers set aside pre-tax income in good years and draw it in bad years, smoothing income and tax.', 'Deposit in a strong year to cut this year\'s tax, then withdraw when drought hits. The withdrawal is taxed then.'],
  'lease-buy': ['Finance', 'Lease vs buy', 'Leasing keeps capital free and adds flexibility. Buying builds equity and may grow in value, but ties up capital and adds debt.', 'Buy Kelly\'s Block with a big loan, or lease it for a yearly rent and keep your balance sheet light.'],
  'valuation': ['Finance', 'Business valuation', 'What a business is worth: its assets at market value, or the present value of its expected future cash flows.', 'A takeover offer is only generous if it beats what the farm is worth to you, including its future profits.'],

  'double-entry': ['Accounting', 'Double-entry bookkeeping', 'Every transaction affects at least two accounts, with equal debits and credits, so assets always equal liabilities plus equity.', 'Every sale, wage and repayment on the farm appears in the journal as a debit and a matching credit.'],
  'accrual-cash': ['Accounting', 'Profit is not cash', 'Accrual accounting records income when earned and expenses when incurred, which rarely lines up with cash moving.', 'Lambs being born increases profit through their fair value, but not a cent of cash arrives until you sell them.'],
  'three-statements': ['Accounting', 'The three financial statements', 'The income statement shows performance over a period, the balance sheet shows position at a point in time, and the cash flow statement shows where cash came from and went.', 'Open the ledger at any time to see all three, updated every month.'],
  'depreciation': ['Accounting', 'Depreciation', 'Allocating the cost of a long-lived asset over its useful life. It is a real expense that uses no cash in the period.', 'Your machinery loses value every month. That is an expense on the income statement but not a cash payment.'],
  'biological-assets': ['Accounting', 'Biological assets (AASB 141)', 'Living animals and plants are measured at fair value less costs to sell. Produce is measured the same way at the point of harvest.', 'Your flock is revalued every month. Harvested grain enters the books at its market value on the day it comes off the paddock.'],
  'lcnrv': ['Accounting', 'Lower of cost and net realisable value', 'Inventory is carried at cost, but written down if its expected selling price, less selling costs, falls below that (AASB 102).', 'If grain prices fall while your silos are full, the stored grain is written down, an expense before you even sell it.'],
  'gross-margin': ['Accounting', 'Gross margin', 'Revenue minus the variable costs of an activity. Farmers compare gross margins per hectare to choose between enterprises.', 'Each paddock card estimates gross margin per hectare, the quickest way to compare crops.'],
  'break-even': ['Accounting', 'Break-even analysis', 'The level of sales, yield or price at which revenue just covers costs, so profit is zero.', 'The break-even yield tells you how badly a season can go before a crop loses money.'],
  'fixed-variable': ['Accounting', 'Fixed vs variable costs', 'Fixed costs stay the same whatever you produce. Variable costs move with activity.', 'Rates, salaries and insurance arrive whether you sow or not. Seed, fertiliser and harvesting only arrive if you do.'],
  'book-market': ['Accounting', 'Book value vs market value', 'Assets are often carried at historical cost, which can be far from what they would sell for today.', 'Your land sits in the books at what it cost, but the bank lends against what it would sell for.'],
  'closing-entries': ['Accounting', 'Closing entries', 'At year end, revenue and expense accounts are closed off to retained earnings, so the new year starts from zero.', 'Every 30 June the farm\'s books close. The year\'s profit moves into retained earnings.'],
  'matching': ['Accounting', 'The matching principle', 'Expenses are recognised in the same period as the revenue they help to earn.', 'On 30 June, the costs of crops still in the ground are carried forward as an asset, so they are matched against next year\'s harvest rather than this year\'s profit.'],
  'tax-losses': ['Accounting', 'Tax losses carried forward', 'A tax loss in one year can be carried forward to reduce taxable income in later profitable years.', 'A drought year\'s loss means paying less tax when the good year comes.'],
  'capex-opex': ['Accounting', 'Capital vs operating expenditure', 'Capital expenditure buys long-lived assets that go on the balance sheet. Operating expenditure is used up now and hits the income statement.', 'A new header is capex, depreciated over years. Its diesel is opex, expensed straight away.'],

  'four-ps': ['Marketing', 'The marketing mix (4 Ps)', 'Product, price, place and promotion: the four levers a business pulls to win customers.', 'Stone-milled flour is the product. You set the price, the farm gate and online store are the place, and your marketing spend is promotion.'],
  'adstock': ['Marketing', 'Brand awareness and advertising decay', 'Advertising builds awareness that carries over into later months but fades without reinforcement.', 'Stop spending on marketing and awareness slowly leaks away, along with your sales.'],
  'differentiation': ['Marketing', 'Differentiation', 'Making a product stand apart from rivals so customers will pay more or stay loyal.', 'When a rival shop opens, you can cut prices or double down on what makes yours different.'],
  'demand-estimation': ['Marketing', 'Estimating demand from data', 'Testing prices and recording sales reveals the shape of the demand curve and how elastic it is.', 'Try different flour prices over a few months and the scatter chart starts to show your demand curve.'],
  'word-of-mouth': ['Marketing', 'Viral demand and capacity', 'A sudden surge in attention can outstrip what you can supply, and unmet demand is lost revenue.', 'A food writer\'s post can sell out your mill. Without the capacity to meet it, the surge passes you by.'],

  'labour-capacity': ['People', 'Labour capacity', 'The work a team can do in a period. When demand for work exceeds it, jobs slip or people burn out.', 'Sowing, lambing and harvest all pile up in a few months. Without enough hands, sowing runs late and yields suffer.'],
  'casual-permanent': ['People', 'Casual vs permanent staff', 'Casual staff cost more per hour, usually a 25% loading in Australia, but you only pay them when you need them.', 'A harvest casual costs more per month than a farmhand, but you are not paying them in July.'],
  'morale': ['People', 'Morale and productivity', 'Motivated staff work harder and stay longer. Overwork, unfair pay and unsafe conditions drain morale.', 'Low-morale staff get less done and may quit at the worst possible moment.'],
  'principal-agent': ['People', 'The principal-agent problem', 'When someone acts on your behalf, their interests may not match yours. Incentive design tries to align them.', 'Pay the shop manager a share of sales and they push volume. Pay them a share of profit and they watch costs too.'],
  'whs': ['People', 'Work health and safety', 'Employers must provide a safe workplace. Fatigue and machinery are leading causes of farm injuries.', 'Overworked staff at harvest are far more likely to get hurt, with human, legal and financial costs.'],
  'turnover': ['People', 'Staff turnover costs', 'Replacing staff costs recruitment, training and lost output while the role sits empty.', 'If a farmhand quits, you pay to recruit and lose their labour for a month.'],

  'make-buy': ['Operations', 'Make or buy', 'Deciding whether to do something in-house or outsource it, weighing cost, control, timing and risk.', 'Own a header or hire a contractor? The contractor is cheaper at small scale, but may not turn up when rain is coming.'],
  'bottleneck': ['Operations', 'Capacity bottlenecks', 'The slowest step in a process sets the pace of the whole system.', 'In a busy harvest, the contractor\'s header is the bottleneck. Your grain waits in the paddock while storms roll in.'],
  'quality': ['Operations', 'Quality grades and premiums', 'Buyers pay more for products that meet tighter specifications.', 'Wheat is graded by protein. More nitrogen lifts protein, and a wet harvest can downgrade a crop to feed.'],
  'holding-costs': ['Operations', 'Inventory holding costs', 'Holding stock costs money: storage, insurance, spoilage risk and the cash tied up in it.', 'Grain in the silo costs about $1.50 a tonne a month to hold. It only pays if prices rise by more than that.'],
  'supply-chain': ['Operations', 'Supply chain disruption', 'A break anywhere between producer and customer can stall the whole chain.', 'A port strike backs up the grain system, and buyers widen the discount they offer at the farm gate.'],

  'vertical-integration': ['Strategy', 'Vertical integration', 'Moving up or down the supply chain to capture more of the value, such as processing your own raw materials.', 'Milling your own wheat into flour turns $350-a-tonne grain into thousands of dollars of product, with new costs and risks.'],
  'generic-strategies': ['Strategy', 'Porter\'s generic strategies', 'A business competes by being the lowest-cost producer, by differentiating, or by focusing on a niche.', 'Bulk grain is a cost game. The shop is a differentiation play. Trying to do both badly is the trap.'],
  'innovation-adoption': ['Strategy', 'Technology adoption', 'New technology spreads from innovators to laggards. Early adopters take more risk but may gain an edge.', 'Precision agriculture costs money up front and pays back through cheaper inputs and better yields.'],

  'expected-value': ['Risk and insurance', 'Expected value', 'The probability-weighted average of all possible outcomes. Good risk decisions weigh both likelihood and size.', 'A 60% chance of a dry winter is a forecast, not a certainty. Plan for the range, not just the likeliest case.'],
  'insurance': ['Risk and insurance', 'Insurance and risk pooling', 'Many people pay small premiums into a pool so the few who suffer losses can be paid. You swap an uncertain large loss for a certain small cost.', 'Multi-peril crop insurance pays out when your yield falls well short, whatever the cause.'],
  'moral-hazard': ['Risk and insurance', 'Moral hazard', 'Once insured, people may take less care, because someone else bears the loss. Insurers counter it by covering only part of the loss.', 'Crop cover only insures 70% of expected revenue, so you always keep some skin in the game.'],
  'adverse-selection': ['Risk and insurance', 'Adverse selection', 'When buyers know more about their risk than the insurer, the riskiest buy the most cover. Insurers respond by raising prices when risk is visible.', 'Once the Bureau declares El Nino, crop insurance premiums jump. Cover bought early is cheaper.'],
  'self-insurance': ['Risk and insurance', 'Self-insurance', 'Carrying a risk yourself, usually by holding reserves, instead of paying an insurer to carry it.', 'A healthy cash buffer or a stack of Farm Management Deposits lets you skip insurance and ride out a bad year.'],

  'excess': ['Risk and insurance', 'Excess (deductible)', 'The part of every claim the policyholder pays. A higher excess means a cheaper premium, because the small losses stay with you.', 'Pick a $25,000 excess and property cover gets about 18% cheaper, but every storm repair under $25k is yours to pay.'],
  'underinsurance': ['Risk and insurance', 'Underinsurance and the average clause', 'Insure property for less than it is worth and many policies pay only that same proportion of any claim.', 'Insure the buildings for 70% of their value and a $50,000 loss pays only $35,000, less the excess.'],
  'exclusions': ['Risk and insurance', 'Exclusions', 'Events a policy specifically does not cover, written into the fine print.', 'Farm property cover excludes flood unless you add it. Livestock cover excludes disease. Find out before you need it.'],
  'ncb': ['Risk and insurance', 'No-claims bonus and experience rating', 'Insurers reward claim-free years with discounts and load premiums after claims, pricing each customer partly on their own history.', 'A small claim can cost more in lost discounts and higher premiums than it pays out. Sometimes paying it yourself is cheaper.'],
  'parametric': ['Risk and insurance', 'Parametric (index) insurance', 'Cover that pays a set amount when a measured index crosses a trigger, such as rainfall at a weather station, with no loss assessment.', 'Rainfall cover pays automatically for every millimetre the season falls short at the district station, whether or not your crop suffered.'],
  'basis-risk': ['Risk and insurance', 'Basis risk', 'The gap between what an index measures and the loss you actually suffer.', 'The weather station is 20 km away. Your paddocks can be dry while the station catches a storm, and the policy pays nothing.'],
  'underwriting-cycle': ['Risk and insurance', 'The insurance cycle', 'Premiums swing between soft markets, when insurers compete on price, and hard markets after disasters drain their capital.', 'After a run of fires and floods every insurer in the district lifts prices at once, even for people who never claimed.'],
  'reinsurance': ['Risk and insurance', 'Reinsurance', 'Insurance for insurers. They pass part of their catastrophe risk to global reinsurers, whose prices flow through to customers.', 'When reinsurers charge more after a bad year somewhere in the world, your farm premiums rise too.'],
  'premium-pricing': ['Risk and insurance', 'How premiums are priced', 'A premium is roughly the expected loss plus a loading for the insurer\'s costs, capital and profit.', 'The Insurance tab shows each policy\'s expected yearly loss beside its premium. The gap is the price of certainty.'],
  'risk-aversion': ['Risk and insurance', 'Risk aversion', 'Most people prefer a certain small cost to a small chance of a ruinous loss, even when the gamble is cheaper on average.', 'Insurance loses money on average, by design. It earns its keep when a loss would sink you, much less when you could easily absorb it.'],
  'loss-ratio': ['Risk and insurance', 'Loss ratio', 'Claims paid divided by premiums earned. Insurers need it well under 100% to cover their costs and make a profit.', 'The Insurance tab tracks your own loss ratio. Over many years it should sit below 100%: that gap is what certainty costs.'],
  'risk-register': ['Risk and insurance', 'Risk registers', 'A list of what could go wrong, how likely each risk is and how bad it would be, used to decide what to insure, prevent or simply accept.', 'The risk register in the Insurance tab lists every peril on the farm, its odds and which policy, if any, covers it.'],
  'compulsory-insurance': ['Law and ethics', 'Compulsory insurance', 'Some cover is required by law because the cost of going without would fall on other people.', 'Every New South Wales employer must hold workers compensation insurance. You cannot cancel it to save money.'],
  'prepayments': ['Accounting', 'Prepaid expenses', 'Paying in advance creates an asset that is expensed month by month as the benefit is used up.', 'Insurance renews on 1 July and is paid upfront. The ledger moves one twelfth into expenses each month.'],
  'discretionary': ['Accounting', 'Discretionary spending', 'Spending that is chosen rather than needed to operate. It earns no return and is the first thing cut in a lean year.', 'A new roof colour or a front gate arch costs real money and adds nothing to profit. It is still your farm.'],
  'contracts': ['Law and ethics', 'Contracts are binding', 'A contract creates enforceable obligations. If you cannot perform, you usually owe the other party their loss.', 'If your crop falls short of a forward contract, you pay the buyer the cost of replacing the missing tonnes.'],
  'csr': ['Law and ethics', 'Corporate social responsibility', 'The idea that businesses should act on their social and environmental impacts, not only legal minimums.', 'Ending mulesing costs money and labour, but buyers, retailers and your reputation reward it.'],
  'natural-capital': ['Law and ethics', 'Natural capital', 'Natural assets like soil, water and vegetation provide a stream of economic value and can be run down or built up.', 'Soil health is an asset that never appears on the balance sheet, yet it drives every yield.'],
  'carbon-markets': ['Law and ethics', 'Carbon credits', 'Tradeable certificates for each tonne of carbon removed from the atmosphere or kept out of it. Projects must keep the carbon stored for decades.', 'Improve your soil carbon and you can earn credits each year, but you are locked into a 25-year commitment.'],
  'stakeholders': ['Law and ethics', 'Stakeholder theory', 'A business affects and depends on many groups beyond its owners: staff, customers, neighbours, community and environment.', 'Your reputation score tracks how the district sees you. It changes what buyers, staff and banks offer you.'],
};

export const CONCEPT_COUNT = Object.keys(CONCEPTS).length;

// Insurance policies offered by the broker. excess: choices; exF: premium factor for each.
export const POLICIES = {
  property: { name: 'Farm property', covers: 'Fire, bushfire, storm, hail and lightning damage to the homestead, sheds, silos, fences, yards and stored hay.', excludes: 'Flood, unless you add the flood extension. Wear and tear.', excess: [2500, 10000, 25000], exF: [1.15, 1, 0.82] },
  liability: { name: 'Public liability, $20M', covers: 'Claims from people you injure or whose property you damage: spray drift, a visitor hurt in the yards, a customer slipping in the shop.', excludes: 'Your own employees, who are covered by workers compensation. Deliberate acts.' },
  workers: { name: 'Workers compensation', covers: 'Medical bills and wages for staff hurt at work.', excludes: 'Nothing you can opt out of. It is compulsory for every employer in New South Wales.', compulsory: true },
  machinery: { name: 'Machinery breakdown', covers: 'Sudden mechanical and electrical breakdown of the tractor, seeder, sprayer and header.', excludes: 'Wear and tear and poor maintenance.', excess: [2500, 10000], exF: [1.12, 0.9] },
  livestock: { name: 'Livestock', covers: 'Sheep killed by fire, flood, lightning or accident, and stock theft.', excludes: 'Disease, flystrike, drought and starvation.', excess: [1000, 5000], exF: [1.1, 0.88] },
  bi: { name: 'Business interruption', covers: 'Lost farm shop profit while the shop is shut after insured damage, for up to six months.', excludes: 'Slow sales, price wars, or having no manager.', needs: 'shop' },
};
// The risk register: every chance event, with the odds the simulation actually uses.
export const PERILS = [
  ['Bushfire', 'December to February', 'A fire threatens about 5% of months, 8% in drought. Unchecked, about 30% reach you', '$120k to $420k of buildings and fences, and up to a quarter of the flock', 'property'],
  ['Severe storm', 'October to February', 'About 3% a month', '$12k to $55k of roofs and fences', 'property'],
  ['Flood', 'After very heavy rain, mostly in La Nina years', 'Rare, perhaps 1 year in 8', '$15k to $40k, plus crops on Creek Flat', 'flood'],
  ['Hail on crops', 'October and November', '10% a month while crops stand', '20% to 55% of one paddock', 'crop'],
  ['Frost at flowering', 'August and September', '18% a month, 32% in El Nino', 'Up to 45% of crops on low ground', 'mpci'],
  ['Dry season', 'Any year, likelier in El Nino', 'Roughly 1 year in 4', 'Lower yields and feed bills', 'drought'],
  ['Machinery breakdown', 'Mostly sowing and harvest months', 'About 10% in a busy month, 1.5% otherwise', '$15k to $50k', 'machinery'],
  ['Stock theft', 'Any month', 'About 2.5% a month', '60 to 180 ewes', 'livestock'],
  ['Lightning', 'November to February', 'About 3% a month', '10 to 40 sheep', 'livestock'],
  ['Flystrike outbreak', 'Wet months from November to March', 'Likely after heavy rain, worse if non-mulesed', 'Dead sheep and treatment', 'disease'],
  ['Staff injury', 'Any month, far likelier when overworked', '1% to 20% a month', 'Medical bills, wages, morale', 'workers'],
  ['Someone hurt on the farm', 'Any month, likelier with the shop open', 'About 0.15% a month, 0.4% with the shop open. One claim in ten is a serious injury', '$20k to $90k, or $250k to $1.4M if serious', 'liability'],
  ['Spray drift', 'Spraying season', 'Occasional', 'About $22k to a neighbour', 'liability'],
];

// Achievements unlock cosmetic upgrades.
export const ACHIEVEMENTS = {
  'first-harvest': ['First harvest', 'Bring in your first crop.'],
  'big-harvest': ['Bumper year', 'Harvest 3,000 t in one financial year.'],
  'concepts-15': ['Quick learner', 'Discover 15 concepts.'],
  'concepts-35': ['Well read', 'Discover 35 concepts.'],
  'concepts-60': ['Walking almanac', 'Discover 60 concepts.'],
  'profit-300': ['Good year', 'Make $300,000 net profit in a financial year.'],
  'nw-5m': ['Five million', 'Reach $5 million net worth at market value.'],
  'lambs-1000': ['Lamb seller', 'Sell 1,000 lambs.'],
  'equity-80': ['Lightly geared', 'Reach an equity ratio of 80%.'],
  'rep-70': ['Pillar of the district', 'Reach a reputation of 70.'],
  'shop-3000': ['Flour power', 'Sell 3,000 bags of flour in a month.'],
  'hedge-win': ['Good hedge', 'Deliver a forward contract above the spot price.'],
  'drought': ['Drought survivor', 'Come through a drought declaration without forced sales.'],
  'safe-year': ['Safe hands', 'Go 12 months without an insurance claim or an injury.'],
};
// Cosmetic upgrades. Slots have options; the rest are installed or not. All are purely visual.
export const COSMETICS = [
  { id: 'roof', name: 'Roof colour', ach: 'profit-300', cost: 22000, desc: 'Re-sheet the homestead and machinery shed roofs.', options: [['galv', 'Galvanised', '#9da6a4'], ['red', 'Heritage red', '#8d3d2c'], ['ocean', 'Deep ocean', '#3f5a6e'], ['woodland', 'Woodland grey', '#5e6a61'], ['paperbark', 'Paperbark', '#c9b99a']] },
  { id: 'walls', name: 'Homestead paint', ach: 'nw-5m', cost: 9500, desc: 'Repaint the weatherboards.', options: [['white', 'Weatherboard white', '#e2d8c3'], ['cream', 'Heritage cream', '#e9d39e'], ['sage', 'Sage green', '#9fae8e'], ['charcoal', 'Charcoal', '#4a4d4c']] },
  { id: 'ute', name: 'Ute colour', ach: 'lambs-1000', cost: 4500, desc: 'A respray for the farm ute.', options: [['white', 'Fleet white', '#e6e2d8'], ['red', 'Holden red', '#a8312a'], ['ochre', 'Outback ochre', '#b8742f'], ['black', 'Midnight', '#26292b']] },
  { id: 'sign', name: 'Shed sign', ach: 'equity-80', cost: 1200, desc: 'Repaint the sign on the machinery shed.', options: [['classic', 'Wheat on green', '#2f3a33', '#e8d6a0'], ['red', 'White on red', '#8e2f24', '#f3ede0'], ['steel', 'Black on steel', '#b9bfbf', '#1f2322']] },
  { id: 'bales', name: 'Hay bale stack', ach: 'first-harvest', cost: 0, desc: 'Round bales of your own hay stacked by the shed.' },
  { id: 'kelpie', name: 'Kelpie on the ute', ach: 'concepts-15', cost: 1500, desc: 'A red kelpie riding on the ute tray.' },
  { id: 'mural', name: 'Silo mural', ach: 'big-harvest', cost: 14000, desc: 'A local artist paints the old silos with the valley at harvest.' },
  { id: 'jacaranda', name: 'Jacaranda tree', ach: 'concepts-35', cost: 400, desc: 'Purple blooms beside the homestead.' },
  { id: 'arch', name: 'Front gate arch', ach: 'concepts-60', cost: 7500, desc: 'A timber arch over the drive with the farm name.' },
  { id: 'garden', name: 'Garden and lawn', ach: 'rep-70', cost: 3500, desc: 'A lawn, hedges and roses around the homestead.' },
  { id: 'lights', name: 'Festoon lights', ach: 'shop-3000', cost: 900, desc: 'Warm lights strung along the verandah, best after dark.' },
  { id: 'chooks', name: 'Chook pen', ach: 'hedge-win', cost: 600, desc: 'A coop and a few hens scratching about.' },
  { id: 'swing', name: 'Rope swing at the dam', ach: 'drought', cost: 150, desc: 'A tyre swing off the old gum by the dam.' },
  { id: 'vegies', name: 'Vegie patch', ach: 'safe-year', cost: 300, desc: 'Raised beds behind the homestead.' },
];
