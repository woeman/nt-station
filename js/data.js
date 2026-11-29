// Static game data for the station: country, paddocks, cattle classes, markets, staff, investments.
// The concept almanac lives in concepts.js.
export { CATS, CONCEPTS, CONCEPT_COUNT } from './concepts.js';

export const STATION_NAME = 'Bullwaddy Station';
export const DISTRICT = 'the Barkly Tableland';
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// The north has two seasons that matter, with the build-up between them.
export const SEASON = ['The Wet', 'The Wet', 'The Wet', 'Early dry', 'Early dry', 'The Dry', 'The Dry', 'The Dry', 'Late dry', 'Build-up', 'Build-up', 'The Wet'];
// Long-run average rainfall (mm) on the Barkly, by calendar month: about 430 mm a year, nearly all of it from November to March.
export const RAIN_MEAN = [112, 104, 62, 12, 6, 4, 3, 2, 5, 16, 36, 70];
export const RAIN_YEAR = RAIN_MEAN.reduce((a, b) => a + b, 0);
export const WET_MONTHS = [10, 11, 0, 1, 2];          // November to March: the grass grows now or not at all
export const ROADS_CUT = [11, 0, 1, 2];               // December to March: black soil, no trucks in or out
export const MUSTER_MONTHS = [3, 4, 5, 6, 7, 8, 9];   // April to October
export const ROUND_OF = m => (m >= 3 && m <= 6 ? 1 : m >= 7 && m <= 9 ? 2 : 0);

// Land types. rue: kilograms of feed cattle can actually use, grown per hectare for each millimetre of effective rain.
// muster: how hard the country is to muster (cost multiplier). clean: share of cattle a muster gathers.
// fire: how readily it carries a late dry-season fire. burnGain: land condition gained from an early burn.
export const LAND = {
  mitchell: { name: 'Mitchell grass downs', rue: 2.0, muster: 1, clean: 0.95, fire: 1, burnGain: 0, colour: '#c9b06a' },
  bluebush: { name: 'Bluebush swamp and channels', rue: 2.4, muster: 1.15, clean: 0.9, fire: 0.5, burnGain: 0, colour: '#8fa67a' },
  redsoil: { name: 'Red soil with buffel grass', rue: 1.65, muster: 1.1, clean: 0.92, fire: 1.2, burnGain: 0.3, colour: '#c2815a' },
  scrub: { name: 'Lancewood and bullwaddy scrub', rue: 1.0, muster: 1.6, clean: 0.78, fire: 1.3, burnGain: 0.8, colour: '#7d8a5c' },
  spinifex: { name: 'Spinifex sandplain', rue: 0.68, muster: 1.3, clean: 0.85, fire: 1.8, burnGain: 1, colour: '#d9a55c' },
};

// km2: paddock size. waters: working bores and dams at the start. maxWaters: sites worth developing.
// Cattle graze within about 5 km of water, so each water opens up roughly 78 square kilometres.
export const WATER_KM2 = 78;
export const PADDOCKS = [
  { id: 'house', name: 'House Paddock', km2: 240, land: 'mitchell', waters: 3, maxWaters: 3, note: 'Homestead, yards and the weaner paddock.' },
  { id: 'brolga', name: 'Brolga Plain', km2: 1150, land: 'mitchell', waters: 8, maxWaters: 14, note: 'Open black-soil downs. The best breeder country on the place.' },
  { id: 'seven', name: 'Number 7 Bore', km2: 1300, land: 'mitchell', waters: 7, maxWaters: 16, note: 'Good downs, short of water in the far corners.' },
  { id: 'coolibah', name: 'Coolibah Creek', km2: 900, land: 'bluebush', waters: 6, maxWaters: 10, flood: true, note: 'Channels and swamps that flood in a big wet and stay green longest.' },
  { id: 'turkey', name: 'Turkey Nest', km2: 1050, land: 'redsoil', waters: 5, maxWaters: 12, note: 'Red country sown to buffel years ago. Responds fast to rain.' },
  { id: 'bullwaddy', name: 'Bullwaddy', km2: 1400, land: 'scrub', waters: 5, maxWaters: 12, note: 'Thick scrub. Cattle do well enough but are hard to find.' },
  { id: 'jumpup', name: 'Jump-Up', km2: 760, land: 'redsoil', waters: 3, maxWaters: 8, note: 'Stony rises along the eastern boundary.' },
  { id: 'desert', name: 'Desert Block', km2: 1600, land: 'spinifex', waters: 3, maxWaters: 10, note: 'Spinifex and sand to the south. Light carrying country that burns easily.' },
  { id: 'outstation', name: 'Lancewood Outstation', km2: 1900, land: 'mitchell', waters: 9, maxWaters: 20, neighbour: true, note: 'The block next door, with its own yards and quarters.' },
];
export const KM2_TOTAL = PADDOCKS.filter(p => !p.neighbour).reduce((s, p) => s + p.km2, 0);

// Cattle classes. ae: adult equivalents, the feed each animal needs against a 450 kg steer.
// sale: whether the class is drafted for sale at a muster. w0: opening average liveweight, kg.
export const CLASSES = {
  breeders: { name: 'Breeders', one: 'breeder', ae: 1.15, w0: 430 },
  bulls: { name: 'Bulls', one: 'bull', ae: 1.4, w0: 700 },
  calves: { name: 'Calves at foot', one: 'calf', ae: 0.2, w0: 90 },
  steers1: { name: 'Weaner steers', one: 'weaner steer', ae: 0.5, w0: 185, sale: true },
  steers2: { name: 'Feeder steers', one: 'feeder steer', ae: 0.72, w0: 285, sale: true },
  steers3: { name: 'Bullocks', one: 'bullock', ae: 1, w0: 440, sale: true },
  heifers1: { name: 'Weaner heifers', one: 'weaner heifer', ae: 0.48, w0: 175, sale: true },
  heifers2: { name: 'Heifers', one: 'heifer', ae: 0.68, w0: 265, sale: true },
};
export const SALE_CLASSES = ['steers2', 'steers3', 'heifers2', 'steers1', 'heifers1', 'culls'];
export const SALE_NAMES = { steers2: 'Feeder steers', steers3: 'Bullocks', heifers2: 'Surplus heifers', steers1: 'Weaner steers', heifers1: 'Weaner heifers', culls: 'Cull cows' };

// Where cattle can go. freight: dollars a head at opening costs. spec: liveweight window in kg.
export const CHANNELS = {
  export: { name: 'Live export, Darwin', short: 'Darwin boat', freight: 96, km: 1050, spec: [260, 350], note: 'Feeder cattle shipped to feedlots in Indonesia and Vietnam. Best price per kilo, strict weight limit, and open only while the boats and permits are.' },
  south: { name: 'Store sale, Queensland', short: 'Queensland stores', freight: 78, km: 900, spec: [150, 520], note: 'Trucked east down the Barkly Highway to backgrounders and feedlots. Price follows the southern cattle market.' },
  meatworks: { name: 'Meatworks, Townsville', short: 'Meatworks', freight: 128, km: 1500, spec: [380, 900], note: 'Cull cows and heavy bullocks sold over the hooks. Lowest price per kilo, but it takes anything heavy enough.' },
  hold: { name: 'Hold', short: 'Hold', freight: 0, km: 0, spec: [0, 9999], note: 'Keep them another season. They put on weight, eat grass and carry price risk.' },
};
// The Darwin price through the year: boats are short of cattle after the wet and flooded with them by August.
export const EXPORT_SEASON = [1, 1, 1, 1.07, 1.05, 1.01, 0.98, 0.95, 0.95, 0.98, 1.03, 1.05];

export const STAFF = {
  hand: { name: 'Station hand', key: 'hands', wage: 5900, note: 'A ringer in the stock camp. Every hand adds a full person of labour, and keep is included.' },
  headStockman: { name: 'Head stockman', key: 'headStockman', wage: 8400, note: 'Runs the stock camp. Cleaner musters, better branding and fewer accidents.' },
  boreRunner: { name: 'Bore runner', key: 'boreRunner', wage: 6500, note: 'Checks every water twice a week. Without one, broken bores go unnoticed and cattle perish.' },
  cook: { name: 'Camp cook', key: 'cook', wage: 5700, note: 'Feeds the camp. Good food is most of morale out here.' },
  pilot: { name: 'Helicopter pilot', key: 'pilot', wage: 9800, note: 'Flies the station helicopter. Only worth having if you own one.' },
};
export const OWNER_PACKAGE = 9500;    // the manager's own salary, paid every month
export const CASUAL_WAGE = 8800;      // one contract musterer for a month, with their own horses or bike

export const SUPP = [
  { name: 'None', cost: 0, note: 'Cattle live on what the country grows. Cheapest, and they lose weight through the late dry.' },
  { name: 'Dry-season urea', cost: 1.9, note: 'Urea lick from June to November helps cattle digest dry grass, so they hold their weight and more cows get back in calf.' },
  { name: 'Urea and wet-season phosphorus', cost: 3.1, note: 'Adds phosphorus over the wet, when this country is short of it. Best weight gain and branding rate, highest cost.' },
];

export const INVEST = [
  { id: 'solar', name: 'Solar bore pumps', cost: 680000, life: 15, benefit: 150000, concepts: ['npv', 'irr', 'capex-opex'],
    desc: 'Replace the diesel pump engines on every bore with solar. Cuts the fuel bill and the bore run.',
    assume: 'Saves about $330 a month in diesel and servicing on each water.' },
  { id: 'telemetry', name: 'Remote water monitoring', cost: 230000, life: 8, benefit: 70000, concepts: ['innovation-adoption', 'npv'],
    desc: 'Tank level sensors and cameras that report by satellite. A failed bore is seen the same day, not at the next bore run.',
    assume: 'Fewer cattle lost at failed waters and a shorter bore run.' },
  { id: 'yards', name: 'Steel yards and trap yards', cost: 560000, life: 20, benefit: 95000, concepts: ['make-buy', 'bottleneck', 'npv'],
    desc: 'Portable panels and spear-gate trap yards on the main waters. Cattle walk in to drink and are drafted without a helicopter.',
    assume: 'Mustering costs fall about a quarter and a few sale cattle can be trapped in any dry month.' },
  { id: 'roadtrain', name: 'Own a road train', cost: 820000, life: 10, benefit: 170000, concepts: ['make-buy', 'economies-of-scale', 'fixed-variable'],
    desc: 'A prime mover and three double-deck trailers. No more waiting on carriers, but it needs a driver and only pays with enough cattle to cart.',
    assume: 'Freight falls about 40% on every beast sold. Uses half a station hand in trucking months.' },
  { id: 'heli', name: 'Own a mustering helicopter', cost: 540000, life: 10, benefit: 120000, concepts: ['make-buy', 'economies-of-scale', 'capex-opex'],
    desc: 'A two-seat mustering helicopter in your own hangar. Needs a pilot on the payroll.',
    assume: 'Mustering costs fall by half. The pilot adds about $118,000 a year in wages.' },
  { id: 'fencing', name: 'Subdivision fencing and laneways', cost: 940000, life: 25, benefit: 110000, concepts: ['natural-capital', 'carrying-capacity', 'npv'],
    desc: 'Split the big paddocks and link them with laneways so country can be spelled over the wet and cattle walked to the yards.',
    assume: 'Land condition improves each year, cattle are easier to move and branding lifts a little.' },
  { id: 'genetics', name: 'Herd improvement program', cost: 360000, life: 6, benefit: 140000, concepts: ['innovation-adoption', 'quality'],
    desc: 'Fertility-tested polled Brahman bulls, pregnancy testing every breeder and culling the ones that miss.',
    assume: 'About four more calves per hundred cows and faster-growing steers.' },
  { id: 'quarters', name: 'New quarters and kitchen', cost: 390000, life: 30, benefit: 30000, concepts: ['morale', 'turnover', 'stakeholders'],
    desc: 'Air-conditioned rooms, a proper kitchen and a recreation room. People stay when the living is decent.',
    assume: 'Higher morale, fewer people leaving mid-season. Hard to price.' },
];
// A new bore, tank, trough and pipeline. One hole in ten comes up dry.
export const BORE_COST = 190000, DRY_HOLE_COST = 62000, DRY_HOLE_ODDS = 0.1;

export const POLICIES = {
  property: { name: 'Station property', covers: 'Fire, storm and lightning damage to the homestead, quarters, sheds, yards, tanks and boundary fences.', excludes: 'Flood, unless you add the flood extension. Wear and tear. Grass.', excess: [10000, 25000, 75000], exF: [1.15, 1, 0.82] },
  liability: { name: 'Public liability, $20M', covers: 'Claims from people you injure or whose property you damage: a fire that gets away, cattle on the highway, a contractor hurt in the yards.', excludes: 'Your own employees, who are covered by workers compensation. Deliberate acts.' },
  workers: { name: 'Workers compensation', covers: 'Medical bills and wages for staff hurt at work.', excludes: 'Nothing you can opt out of. It is compulsory for every employer in the Northern Territory.', compulsory: true },
  machinery: { name: 'Plant and machinery breakdown', covers: 'Sudden breakdown of the grader, trucks, generators and bore pumps.', excludes: 'Wear and tear and poor maintenance.', excess: [5000, 20000], exF: [1.12, 0.9] },
  livestock: { name: 'Livestock and transit', covers: 'Cattle killed by fire, flood, lightning or a truck rollover, and stock theft.', excludes: 'Disease, drought, starvation and cattle that perish at a failed water.', excess: [10000, 40000], exF: [1.1, 0.88] },
};
// The risk register: every chance event, with the odds the simulation uses.
export const PERILS = [
  ['Wildfire', 'August to November', 'Each paddock has a few per cent chance a month, more with heavy grass and no breaks', 'A third to two thirds of a paddock\'s feed, fences and sometimes cattle', 'property'],
  ['Severe storm', 'November to March', 'About 4% a month in the wet', '$25k to $110k of roofs, tanks and fences', 'property'],
  ['Flood', 'After very heavy rain, mostly in La Nina years', 'Rare, perhaps 1 year in 7', '$60k to $180k of fences and roads, and cattle on Coolibah Creek', 'flood'],
  ['Failed wet', 'Any year, likelier in El Nino', 'Roughly 1 year in 5', 'Little grass for a whole year: forced sales, deaths, fewer calves', 'drought'],
  ['Bore failure', 'Any month, worst in the heat', 'About 1% per water a month with a bore runner, 3% without', '$15k to $45k to fix, and cattle perish if it goes unseen', 'machinery'],
  ['Plant breakdown', 'Mostly mustering and trucking months', 'About 6% in a busy month, 2% otherwise', '$20k to $70k', 'machinery'],
  ['Cattle duffing', 'Dry season', 'About 2% a month', '80 to 300 head', 'livestock'],
  ['Lightning', 'October to February', 'About 3% a month', '15 to 60 head', 'livestock'],
  ['Road train rollover', 'Trucking months', 'About 1 load in 400', 'Up to 160 head', 'livestock'],
  ['Live export suspension', 'Any time', 'Rare, perhaps 1 year in 12', 'The Darwin market shuts for months', 'trade'],
  ['Staff injury', 'Any month, far likelier when overworked', '1% to 20% a month', 'Medical bills, wages, morale', 'workers'],
  ['Someone hurt on the station', 'Any month', 'About 0.2% a month. One claim in eight is a serious injury', '$30k to $120k, or $400k to $1.6M if serious', 'liability'],
];

export const ACHIEVEMENTS = {
  'first-muster': ['First round', 'Finish your first muster.'],
  'big-turnoff': ['Big turn-off', 'Sell 9,000 head in one financial year.'],
  'concepts-15': ['Quick learner', 'Discover 15 concepts.'],
  'concepts-35': ['Well read', 'Discover 35 concepts.'],
  'concepts-60': ['Walking almanac', 'Discover 60 concepts.'],
  'profit-1m': ['Good year', 'Make $1 million net profit in a financial year.'],
  'nw-100m': ['Hundred million', 'Reach $100 million net worth at market value.'],
  'brand-70': ['Fertile herd', 'Brand 70 calves per hundred breeders.'],
  'equity-85': ['Lightly geared', 'Reach an equity ratio of 85%.'],
  'rep-70': ['Pillar of the Barkly', 'Reach a reputation of 70.'],
  'waters-60': ['Well watered', 'Run 60 working waters.'],
  'hedge-win': ['Good hedge', 'Deliver a forward contract above the spot price.'],
  'drought': ['Failed wet survivor', 'Come through a failed wet without forced sales.'],
  'safe-year': ['Safe hands', 'Go 12 months without an insurance claim or an injury.'],
};
// Cosmetic upgrades. Slots have options; the rest are installed or not. All are purely visual.
export const COSMETICS = [
  { id: 'roof', name: 'Roof colour', ach: 'profit-1m', cost: 38000, desc: 'Re-sheet the homestead and workshop roofs.', options: [['galv', 'Galvanised', '#9da6a4'], ['red', 'Heritage red', '#8d3d2c'], ['ocean', 'Deep ocean', '#3f5a6e'], ['woodland', 'Woodland grey', '#5e6a61'], ['paperbark', 'Paperbark', '#c9b99a']] },
  { id: 'walls', name: 'Homestead paint', ach: 'nw-100m', cost: 14000, desc: 'Repaint the homestead.', options: [['white', 'Station white', '#e2d8c3'], ['cream', 'Heritage cream', '#e9d39e'], ['sage', 'Sage green', '#9fae8e'], ['charcoal', 'Charcoal', '#4a4d4c']] },
  { id: 'ute', name: 'Ute colour', ach: 'big-turnoff', cost: 5500, desc: 'A respray for the bore runner\'s ute.', options: [['white', 'Fleet white', '#e6e2d8'], ['red', 'Bulldust red', '#a8312a'], ['ochre', 'Outback ochre', '#b8742f'], ['black', 'Midnight', '#26292b']] },
  { id: 'sign', name: 'Workshop sign', ach: 'equity-85', cost: 1800, desc: 'Repaint the station brand on the workshop.', options: [['classic', 'Cream on green', '#2f3a33', '#e8d6a0'], ['red', 'White on red', '#8e2f24', '#f3ede0'], ['steel', 'Black on steel', '#b9bfbf', '#1f2322']] },
  { id: 'bales', name: 'Hay stack', ach: 'first-muster', cost: 0, desc: 'Round bales for the weaners stacked by the yards.' },
  { id: 'kelpie', name: 'Dog on the ute', ach: 'concepts-15', cost: 1500, desc: 'A red cattle dog riding on the ute tray.' },
  { id: 'mural', name: 'Tank mural', ach: 'waters-60', cost: 16000, desc: 'A local artist paints the homestead tank with brolgas on the plain.' },
  { id: 'jacaranda', name: 'Poinciana tree', ach: 'concepts-35', cost: 600, desc: 'Red blooms beside the homestead in the build-up.' },
  { id: 'arch', name: 'Front gate arch', ach: 'concepts-60', cost: 9500, desc: 'A steel arch over the grid with the station name and brand.' },
  { id: 'garden', name: 'Garden and lawn', ach: 'rep-70', cost: 6500, desc: 'A watered lawn and bougainvillea around the homestead.' },
  { id: 'lights', name: 'Festoon lights', ach: 'brand-70', cost: 900, desc: 'Warm lights strung along the verandah, best after dark.' },
  { id: 'chooks', name: 'Chook pen', ach: 'hedge-win', cost: 600, desc: 'A coop and a few hens scratching about.' },
  { id: 'swing', name: 'Swing at the turkey nest', ach: 'drought', cost: 150, desc: 'A tyre swing over the homestead dam.' },
  { id: 'vegies', name: 'Vegie patch', ach: 'safe-year', cost: 400, desc: 'Shade-cloth beds behind the kitchen.' },
];
