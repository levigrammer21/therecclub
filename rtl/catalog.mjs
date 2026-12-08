export const VERSION = '1.2.3';
export const CATALOG_VERSION = 'rtl-catalog-1';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hash = value => {
  let n = 2166136261;
  for (const char of String(value)) n = Math.imul(n ^ char.codePointAt(0), 16777619);
  return n >>> 0;
};
export function random(seed) {
  let n = typeof seed === 'number' ? seed : hash(seed);
  return () => {
    n = (n + 0x6D2B79F5) | 0;
    let t = Math.imul(n ^ n >>> 15, n | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export const rarities = ['Common', 'Uncommon', 'Rare', 'Elite', 'Legendary', 'Generational'];
export const amounts = [12000, 8000, 3500, 1200, 250, 50];
export const ranges = [[44, 59], [57, 70], [67, 79], [76, 87], [83, 93], [91, 96]];
export const values = [50, 125, 350, 1000, 3000, 10000];
export const rosterCounts = { QB:3, RB:4, FB:1, WR:6, TE:3, OT:4, OG:4, C:2, DE:4, DT:4, LB:6, CB:5, FS:2, SS:2, K:1, P:1, LS:1 };
export const positions = Object.keys(rosterCounts);
export const groups = {
  Physical:'speed acceleration agility strength balance stamina jumping changeDirection',
  Mental:'iq awareness recognition composure discipline decision',
  Passing:'throwPower shortAccuracy mediumAccuracy deepAccuracy onRun pocket pressure releaseSpeed',
  Rushing:'vision security breakTackle trucking elusiveness juke spin',
  Receiving:'catching traffic spectacular shortRoute mediumRoute deepRoute receiverRelease',
  Blocking:'runBlock passBlock impactBlock technique leadBlock',
  Defense:'tackle hitPower pursuit shed powerRush finesseRush man zone press interception tracking',
  'Special teams':'kickPower kickAccuracy puntPower puntAccuracy returnSkill snapping'
};
export const attributes = Object.values(groups).flatMap(group => group.split(' '));
const names = { iq:'Football IQ', recognition:'Play recognition', decision:'Decision-making', onRun:'Throw on the run', pressure:'Pressure handling', pocket:'Pocket awareness', traffic:'Catch in traffic', spectacular:'Spectacular catching', technique:'Blocking technique', shed:'Block shedding', man:'Man coverage', zone:'Zone coverage', press:'Press coverage', interception:'Interception ability', tracking:'Ball tracking', security:'Carrying security', vision:'Ball carrier vision', snapping:'Long snapping', returnSkill:'Return ability', receiverRelease:'Release against coverage', changeDirection:'Change of direction' };
export const attributeName = key => names[key] || key.replace(/[A-Z]/g, c => ' ' + c.toLowerCase()).replace(/^./, c => c.toUpperCase());
const weight = spec => Object.fromEntries(spec.split(' ').map(part => {
  const [key, value] = part.split(':');
  return [key, Number(value || 1)];
}));
export const weights = Object.fromEntries(Object.entries({
  QB:'shortAccuracy:4 mediumAccuracy:4 deepAccuracy:2 throwPower:3 decision:4 pocket:2 pressure:3 releaseSpeed:2 onRun:1 awareness:2 iq:1',
  RB:'vision:4 security:4 speed:2 acceleration:3 balance:3 breakTackle:4 elusiveness:2 trucking:3 stamina:1 agility:1',
  FB:'leadBlock:5 impactBlock:3 runBlock:3 strength:3 security:2 vision:1 trucking:2 balance:2 catching:1',
  WR:'catching:5 traffic:3 speed:4 acceleration:3 shortRoute:2 mediumRoute:2 deepRoute:2 receiverRelease:2 agility:2 awareness:1 spectacular:1',
  TE:'catching:3 traffic:4 shortRoute:3 mediumRoute:2 runBlock:3 passBlock:2 strength:2 jumping:1 receiverRelease:1 awareness:1',
  OT:'passBlock:6 technique:5 runBlock:3 strength:3 balance:3 agility:1 awareness:2',
  OG:'runBlock:6 passBlock:5 technique:5 strength:4 balance:3 awareness:2 impactBlock:2',
  C:'technique:5 passBlock:4 runBlock:4 iq:3 awareness:2 strength:2 balance:2 snapping:1',
  DE:'powerRush:5 finesseRush:5 shed:4 acceleration:3 strength:3 tackle:2 pursuit:2 recognition:1 iq:1',
  DT:'shed:5 strength:5 tackle:3 powerRush:4 impactBlock:2 pursuit:2 recognition:2 balance:2',
  LB:'tackle:5 recognition:4 pursuit:4 shed:3 iq:4 hitPower:3 zone:2 speed:1 stamina:1',
  CB:'man:5 zone:4 speed:4 agility:3 press:3 recognition:2 changeDirection:2 interception:2 tracking:2',
  FS:'zone:5 tracking:4 interception:4 recognition:4 speed:3 pursuit:3 tackle:2 awareness:1',
  SS:'zone:4 recognition:4 hitPower:4 tackle:3 interception:3 pursuit:3 speed:2 tracking:2 man:1',
  K:'kickAccuracy:7 kickPower:6 composure:2 discipline:1',
  P:'puntAccuracy:6 puntPower:6 composure:1 discipline:1',
  LS:'snapping:10 discipline:2 composure:2 technique:1'
}).map(([position, spec]) => [position, weight(spec)]));
const denominators = Object.fromEntries(positions.map(p => [p, Object.values(weights[p]).reduce((a,b) => a+b, 0)]));
export function overall(stats, position) {
  if (position === 'UTIL') return Math.round(['RB','SS','WR','LB','CB','FS','TE'].reduce((n,p) => n + overall(stats,p),0) / 7 + 1);
  const rating = Object.entries(weights[position]).reduce((n,[key,w]) => n + stats[key] * w, 0);
  return Math.round(rating / denominators[position]);
}
const first = ('Aaron Abel Abram Ace Adam Adrian Alec Alex Alonzo Alton Amos Andre Andres Andrew Anthony Anton Archer Arlo Arnold Arthur Asa Asher August Avery Banks Barrett Beau Beckett Ben Bennett Blake Boone Brady Brandon Brett Brooks Bruce Byron Cade Caleb Callan Calvin Camden Cameron Carey Carson Casen Casey Cash Cecil Chandler Charlie Chase Chris Clint Clyde Cody Colby Cole Colin Conrad Cooper Corey Cruz Cyrus Dakota Dale Dallas Dalton Damon Dane Daniel Darius Darren Davis Dawson Dean Deacon Declan Deon Derek Devin Devon Dexter Diego Dillon Dominic Donovan Dorian Drew Duke Dustin Easton Eddie Edgar Eli Elias Ellis Elmer Emerson Emmett Enzo Eric Ethan Ezra Felix Finn Fletcher Ford Forrest Foster Frank Gabriel Garrett Gavin George Graham Grant Hayes Harrison Hector Henry Holden Holt Houston Hudson Hugo Hunter Ian Isaac Isaiah Ivan Jace Jack Jacob Jalen James Jared Jarrett Jason Javier Jay Jaylen Jensen Jesse Joel Jonah Jordan Joseph Jude Julian Julius Kane Keaton Keith Kellen Kelton Kendall Kent Khalil Knox Kobe Kody Kylan Lance Landon Lane Lawson Ledger Lee Lennox Leo Leon Levi Lewis Liam Lincoln Logan Louis Luca Luke Mack Maddox Malcolm Malik Marcus Mario Mason Mateo Matias Maverick Max Micah Miles Milo Morgan Myles Nash Nate Nathan Neil Nico Nolan Noah Noel Oakley Odin Oliver Omar Orson Oscar Otis Owen Parker Paul Paxton Peyton Pierce Porter Quincy Quinn Rafael Raheem Ramsey Reed Reid Remy Reuben Rex Rhys Rhett Riley River Roman Ronan Rory Ross Rowan Royal Ruben Ryan Ryder Sam Samson Saul Sawyer Scott Seth Shane Shawn Silas Simeon Spencer Sterling Stone Tate Theo Titus Tobias Todd Trace Travis Trey Tristan Troy Tucker Tyler Urban Victor Wade Walker Warren Waylon Wells Wesley Weston Wilder Will Wyatt Xander Xavier Yosef Zane Zion').split(' ');
const last = ('Abbott Acevedo Adkins Aguilar Aiken Albert Aldridge Allen Alston Alvarado Alvarez Andrews Archer Armstrong Ashby Atkinson Avery Bailey Baird Baldwin Banks Barker Barrett Barton Bates Bauer Baxter Beck Bell Bennett Benson Benton Berry Black Blair Bolton Bond Booker Bosch Bowen Boyd Boyle Brady Brandt Briggs Brooks Brown Bryant Burke Burns Butler Byrne Cain Caldwell Calloway Campbell Cano Carey Carlson Carver Casey Castillo Castro Cates Chambers Chan Chandler Chang Chapman Chavez Chen Childers Clark Clayton Cody Cole Coleman Collins Conley Cook Cooper Cormier Cortez Cox Crane Cross Cruz Curtis Dale Dalton Daniels Daugherty Davenport Dean Delaney Delgado Dennis Diaz Dillon Dixon Dodson Doyle Drake Dunn Duran Dyer Easton Eaton Edwards Ellis Emerson Espinoza Evans Everett Farrell Faulkner Fields Fisher Fitzgerald Fleming Flores Foley Ford Foster Fowler Fox Franco Franklin Fraser Frost Fuller Gaines Gallegos Garcia Gardner Garner Garrison Garza Gates Gibbs Gilbert Gill Glenn Gomez Goodwin Gordon Gould Graham Graves Green Griffin Guerra Guerrero Guthrie Guzman Hadley Hale Hall Hampton Hancock Hansen Harding Hardy Harper Harrington Harris Hart Harvey Hawkins Hayes Heath Henderson Herrera Hicks Hill Hines Hogan Holland Holt Hopkins Horton House Howard Howell Huang Hughes Hunt Hunter Hurst Ingram Irwin Iverson Jackson Jacobs James Jarvis Jenkins Jensen Jimenez Johns Johnson Jones Jordan Kane Keller Kelley Kent Kerr Kim King Klein Knox Lamb Lambert Lane Lang Lara Larson Lawson Lee Leonard Lewis Lin Little Lloyd Logan Long Lopez Lowe Luna Lyons Mack Madden Malone Mann Marsh Martin Martinez Mason Massey Mathews Maxwell May McBride McCann McCoy Medina Mendez Mercer Miles Miller Mills Mitchell Monroe Montgomery Moore Mora Morales Moreno Morgan Morris Morton Moss Munoz Murphy Murray Myers Nash Neal Nelson Newman Newton Nguyen Nichols Nolan Norris Norton Ochoa Olsen Ortiz Osborne Owen Pace Page Palmer Park Parker Parks Patel Payne Pena Perez Perry Peters Pierce Porter Powell Pratt Price Quinn Ramos Ramsey Ray Reed Reeves Reid Reyes Rice Richard Rios Rivera Robbins Roberts Robertson Robinson Rocha Rodgers Rodriguez Rogers Romero Rose Ross Rowe Roy Ruiz Russell Sanders Santana Santos Shaw Shelton Sherman Silva Simmons Sims Singh Smith Snow Snyder Soto Sparks Spencer Steele Stevens Stewart Stone Sutton Tate Taylor Thomas Thompson Torres Tran Tucker Turner Tyler Underwood Valdez Vargas Vega Wade Wagner Walker Wallace Walsh Ward Warner Warren Watson Watts Weaver Webb Weber Wells West White Wiley Williams Willis Wilson Wong Woods Wright Wyatt Yang Young Zamora').split(' ');
const archetypes = {
  QB:['Pocket Surgeon','Dual Threat','Vertical Distributor'], RB:['Power Back','Cutback Runner','Receiving Back'],
  FB:['Lead Blocker','Short-Yardage Back','H-Back'], WR:['Vertical Threat','Route Technician','Possession Receiver'],
  TE:['Seam Target','Inline Blocker','Move Tight End'], OT:['Blindside Protector','Drive Blocker','Mobile Tackle'],
  OG:['Mauler','Pass Protector','Pulling Guard'], C:['Line Captain','Anchor','Reach Blocker'],
  DE:['Speed Rusher','Power Edge','Run Setter'], DT:['Gap Plug','Interior Disruptor','Two-Gap Anchor'],
  LB:['Field General','Downhill Striker','Coverage Backer'], CB:['Press Specialist','Zone Reader','Recovery Corner'],
  FS:['Deep Centerfielder','Ball Tracker','Coverage Safety'], SS:['Box Safety','Hybrid Safety','Robber'],
  K:['Distance Leg','Precision Kicker','Clutch Kicker'], P:['Field Flipper','Directional Punter','Hang-Time Punter'],
  LS:['Precision Snapper','Coverage Snapper','Steady Specialist']
};
const physical = {
  QB:[74,220], RB:[71,216], FB:[72,241], WR:[73,199], TE:[77,251], OT:[78,316], OG:[76,315], C:[75,304],
  DE:[76,267], DT:[76,316], LB:[74,239], CB:[72,192], FS:[73,202], SS:[73,214], K:[72,185], P:[74,205], LS:[75,243], UTIL:[74,223]
};
const specials = [
  ['Reid Grammer','RB','The Bulldozer',96,{trucking:99,breakTackle:99,strength:98,balance:97,stamina:95,speed:87,vision:98,security:97,acceleration:95,elusiveness:92,agility:92}],
  ['Evan Grammer','UTIL','The Swiss Army Knife',96,{awareness:97,strength:94,speed:95,agility:96,stamina:98,acceleration:96,balance:96,jumping:95,changeDirection:94,iq:96,recognition:95,decision:94,composure:92,discipline:88,throwPower:92,shortAccuracy:93,mediumAccuracy:92,deepAccuracy:89,onRun:95,pocket:90,pressure:91,releaseSpeed:92,vision:96,security:96,breakTackle:96,trucking:94,elusiveness:96,juke:95,spin:93,catching:96,traffic:96,spectacular:94,shortRoute:96,mediumRoute:94,deepRoute:93,receiverRelease:95,runBlock:88,passBlock:81,impactBlock:87,technique:78,leadBlock:92,tackle:96,hitPower:96,pursuit:96,shed:86,powerRush:86,finesseRush:94,man:93,zone:96,press:90,interception:94,tracking:94,kickPower:84,kickAccuracy:78,puntPower:86,puntAccuracy:78,returnSkill:96,snapping:75}],
  ['Carter McElvany','LB','The Enforcer',97,{hitPower:99,iq:99,recognition:99,tackle:98,shed:95,speed:88,pursuit:97,zone:92,stamina:95,strength:96}],
  ['Jorden McElvany','WR','The Speed Demon',96,{speed:99,acceleration:99,catching:99,agility:97,traffic:95,shortRoute:94,mediumRoute:94,deepRoute:94,receiverRelease:95,awareness:90,spectacular:97}],
  ['Lincoln Eskridge','QB','The Dual Threat',95,{throwPower:94,shortAccuracy:95,deepAccuracy:92,speed:94,onRun:97,awareness:94,mediumAccuracy:96,pressure:95,pocket:92,releaseSpeed:95,decision:97,iq:95,acceleration:95,vision:91,security:92,elusiveness:90}],
  ['Landry Eskridge','SS','The Ball Hawk',96,{interception:99,recognition:97,hitPower:98,zone:98,pursuit:96,speed:94,tackle:94,tracking:96,man:92}],
  ['Brock Monson','OG','The Brick Wall',97,{strength:99,passBlock:99,runBlock:99,technique:98,balance:98,awareness:94,impactBlock:88}],
  ['Niko Grant','DE','The Wrecking Ball',95,{powerRush:99,finesseRush:99,shed:99,strength:98,acceleration:98,iq:55,recognition:62,tackle:93,pursuit:93}]
];
const offsets = amounts.map((_, i) => amounts.slice(0,i).reduce((a,b)=>a+b,0));
export const catalogSize = amounts.reduce((a,b)=>a+b,0);
const curatedStart = catalogSize - specials.length;
export function identityName(index) {
  const combination=(index*41771+7837)%(first.length*last.length);
  return specials[index-curatedStart]?.[0]||first[combination%first.length]+' '+last[Math.floor(combination/first.length)];
}
const cache = new Map();
function naturalAttributes(rng, position, quality) {
  const primary = weights[position] || {};
  const unit = Object.values(groups).find(spec => spec.includes(Object.keys(primary)[0] || '-'));
  const stats = Object.fromEntries(attributes.map(key => {
    const usable = primary[key] || ['stamina','discipline','awareness','iq','recognition','balance'].includes(key);
    const secondary = unit?.split(' ').includes(key);
    const baseline = usable ? quality : secondary ? quality-12 : Math.min(73,quality-22);
    const spread = usable ? 25 : 34;
    return [key, clamp(Math.round(baseline + (rng() + rng() - 1) * spread), 1, 99)];
  }));
  if (position !== 'UTIL') {
    const keys = Object.keys(primary);
    for (let step=0; step < 80 && overall(stats,position) !== quality; step++) {
      const delta = Math.sign(quality - overall(stats,position));
      const key = pick(rng,keys);
      stats[key] = clamp(stats[key]+delta*2,1,99);
    }
  }
  return stats;
}
export function identity(index) {
  if (!Number.isInteger(index) || index < 0 || index >= catalogSize) throw RangeError('Unknown player identity.');
  if (cache.has(index)) return cache.get(index);
  const tier = offsets.findLastIndex(offset => offset <= index);
  const rng = random(hash(CATALOG_VERSION + ':' + index));
  const special = specials[index - curatedStart];
  const position = special?.[1] || positions[((index-offsets[tier])*7 + tier*3) % positions.length];
  const [low, high] = ranges[tier];
  const target = special?.[3] || Math.round(low + (rng()+rng())/2*(high-low));
  const stats = naturalAttributes(rng,position,target);
  if (special) Object.assign(stats,special[4]);
  if (!special && position === 'RB') {
    stats.trucking = Math.min(96,stats.trucking);
    stats.breakTackle = Math.min(96,stats.breakTackle);
    stats.strength = Math.min(96,stats.strength);
  }
  if (!special) stats.hitPower = Math.min(98,stats.hitPower);
  const [height, w] = physical[position];
  const visualSeed = hash('rtl-portrait-v1:' + index);
  const player = Object.freeze({
    id:index, name:identityName(index),
    position, tier, overall:overall(stats,position), stats:Object.freeze(stats),
    inches:height + Math.floor(rng()*7)-3, pounds:w+Math.floor(rng()*39)-19,
    archetype:special?.[2] || pick(rng,archetypes[position]), visualSeed,
    portrait:Object.freeze({skin:visualSeed%8, helmet:(visualSeed>>>3)%5, mask:(visualSeed>>>7)%4, stripe:(visualSeed>>>11)%6, body:(visualSeed>>>15)%4, visor:(visualSeed>>>20)%3}),
    signature:special ? index-curatedStart+1 : 0
  });
  cache.set(index,player);
  return player;
}
export const combinedStats = copy => ({ ...identity(copy.player).stats, ...copy.skills });
export function copyRating(copy, atPosition=identity(copy.player).position) {
  return overall(combinedStats(copy),atPosition);
}
export function fromTier(rng, tier) {
  return offsets[tier] + Math.floor(rng() * amounts[tier]);
}
export function initialRoster(seed, teamId, target=55, human=true, at=0) {
  const rng = random(seed);
  const used = new Set();
  return positions.flatMap(p => Array.from({length:rosterCounts[p]}, (_,slot) => {
    const desired = target + Math.round((rng()+rng()-1)*8);
    const tiers = human ? [0] : ranges.flatMap(([a,b],i) => desired >= a-2 && desired <= b+2 && i<5 ? [i] : []);
    let best = null;
    for (let i=0; i<95; i++) {
      const tier = pick(rng,tiers);
      const posOffset = (positions.indexOf(p)-tier*3+positions.length*2)*5 % positions.length;
      const candidates = Math.ceil((amounts[tier]-posOffset)/positions.length);
      const id = offsets[tier] + posOffset + Math.floor(rng()*candidates)*positions.length;
      if (used.has(id)) continue;
      const candidate = identity(id);
      if (!best || Math.abs(candidate.overall-desired)<Math.abs(best.overall-desired)) best = candidate;
      if (best.overall===desired) break;
    }
    if (!best) throw Error('Could not complete the starting roster.');
    used.add(best.id);
    return {id:teamId+'-'+p+'-'+slot,player:best.id,skills:{},training:null,trained:0,founding:human,owner:teamId,acquiredAt:at,source:'Founding roster',active:true};
  }));
}
export const packOdds = [
  [85000,13000,1800,180,19,1],[70000,24000,5000,900,90,10],[55000,32000,10000,2500,450,50],
  [40000,37000,17000,5000,900,100],[25000,40000,23000,9000,2700,300]
];
export const packSize = placement => [8,7,6,6,5,5,5,5,4,4,4,4][placement-1] || 3;
export function rollPlayer(rng,league){
  let roll=Math.floor(rng()*100000);
  const tier=packOdds[league].findIndex(probability=>(roll-=probability)<0);
  return fromTier(rng,tier);
}
export function packCards(seed, league, place) {
  const rng = random(seed);
  return Array.from({length:packSize(place)},()=>rollPlayer(rng,league));
}
