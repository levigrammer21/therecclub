import {hash, initialRoster, pick, random, packCards, copyRating, fromTier, clamp} from './catalog.mjs';
import {DEFAULT_PLAN, recommended, unitRatings} from './engine.mjs';

export const leagues=['High School','Division III','Division II','Division I','Pro'];
export const payouts=[[1000,250],[1250,315],[1500,375],[1750,440],[2000,500]];
export const paidExhibitionLimit=10;
const exhibitionPayouts=[[300,75],[400,100],[500,125],[600,150],[700,175]];
export const exhibitionRewards=level=>{
  const [win,loss]=exhibitionPayouts[level]||exhibitionPayouts[0];
  return {win,loss};
};
export const ZONE='America/Chicago';
const formatter=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const parts=now=>Object.fromEntries(formatter.formatToParts(now).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
const dateString=(y,m,d)=>[y,m,d].map((n,i)=>String(n).padStart(i===0?4:2,'0')).join('-');
export function centralDay(now) {
  const p=parts(now);
  return dateString(p.year,p.month,p.day);
}
const parseDate=key=>key.split('-').map(Number);
export function dayOffset(key,n) {
  const [y,m,d]=parseDate(key);
  const time=new Date(Date.UTC(y,m-1,d+n));
  return dateString(time.getUTCFullYear(),time.getUTCMonth()+1,time.getUTCDate());
}
export function weekKey(now) {
  const date=centralDay(now),[y,m,d]=parseDate(date);
  const weekday=new Date(Date.UTC(y,m-1,d)).getUTCDay();
  return dayOffset(date,-(weekday+6)%7);
}
export function centralTime(date,hour) {
  const [y,m,d]=parseDate(date);
  const wall=Date.UTC(y,m-1,d,hour);
  let guess=wall;
  for(let i=0;i<3;i++){
    const p=parts(guess);
    guess+=wall-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
  }
  return guess;
}
export const weekSlots=key=>[
  ...[0,1,2,3].map(i=>centralTime(dayOffset(key,i),20)),
  centralTime(dayOffset(key,5),12),centralTime(dayOffset(key,5),20),centralTime(dayOffset(key,6),20)
];
export const roundName=['Monday','Tuesday','Wednesday','Thursday','Quarterfinals','Semifinals','Championship'];
export function fixture(week,level,round,idx,home,away,bracket='regular') {
  return {id:[week,level,round,bracket,idx].join('_'),season:week,level,round,scheduled:weekSlots(week)[round],home,away,participants:[home,away],bracket,status:'scheduled'};
}
export function regularSchedule(ids,week,level) {
  if(ids.length<5||ids.length%2)throw Error('Competition requires an even field of six or more.');
  const ordered=[...ids].sort((a,b)=>hash(week+a)-hash(week+b)||a.localeCompare(b));
  const games=[];
  for(let round=0;round<4;round++){
    for(let i=0;i<ordered.length/2;i++){
      const a=ordered[i],b=ordered[ordered.length-1-i];
      const reverse=i===0 ? round%2===1 : i%2===0;
      games.push(fixture(week,level,round,i,reverse?b:a,reverse?a:b));
    }
    ordered.splice(1,0,ordered.pop());
  }
  const balance=Object.fromEntries(ids.map(id=>[id,games.filter(g=>g.home===id).length]));
  // Every team has degree four. Push surplus home games along a directed path to deficit teams.
  for(const root of ids){
    while(balance[root]>2){
      const todo=[root], seen=new Map([[root,null]]);
      let end=null;
      for(let i=0;i<todo.length&&!end;i++){
        for(const g of games.filter(g=>g.home===todo[i])){
          if(seen.has(g.away))continue;
          seen.set(g.away,g);
          todo.push(g.away);
          if(balance[g.away]<2){end=g.away;break;}
        }
      }
      if(!end)break;
      balance[root]--;balance[end]++;
      for(let at=end;at!==root;){
        const g=seen.get(at);at=g.home;
        [g.home,g.away]=[g.away,g.home];g.participants=[g.home,g.away];
      }
    }
  }
  return games;
}
export function standings(ids, games) {
  const result=Object.fromEntries(ids.map(id=>[id,{id,wins:0,losses:0,pointsFor:0,pointsAgainst:0,differential:0,sos:0,opponents:[],head:0}]));
  const finals=games.filter(g=>g.status==='final'&&g.bracket==='regular');
  for(const g of finals){
    [g.home,g.away].forEach((id,i)=>{
      const row=result[id],opponent=g.participants[1-i];
      if(!row) return;
      row.opponents.push(opponent);
      row.pointsFor+=g.score[i];row.pointsAgainst+=g.score[1-i];
      row.differential+=clamp(g.score[i]-g.score[1-i],-21,21);
      row.wins+=Number(g.score[i]>g.score[1-i]);row.losses+=Number(g.score[i]<g.score[1-i]);
    });
  }
  const pct=row=>row.wins/Math.max(1,row.wins+row.losses);
  for(const row of Object.values(result)){
    row.sos=row.opponents.reduce((n,id)=>n+(result[id]?pct(result[id]):0),0)/Math.max(1,row.opponents.length);
  }
  const groups=Map.groupBy(Object.values(result),pct);
  return [...groups.entries()].sort(([a],[b])=>b-a).flatMap(([,group])=>{
    const set=new Set(group.map(r=>r.id));
    const contested=finals.filter(g=>set.has(g.home)&&set.has(g.away));
    const eligible=group.length>1&&group.every(r=>contested.filter(g=>g.participants.includes(r.id)).length===group.length-1);
    if(eligible)for(const g of contested)result[g.participants[g.score[0]>g.score[1]?0:1]].head++;
    return group.sort((a,b)=>b.head-a.head||b.sos-a.sos||b.differential-a.differential||a.id.localeCompare(b.id));
  }).map((row,i)=>({...row,seed:i+1}));
}
export function nextBracket(league,level,round) {
  const [week,seeds,finished]=[league.week,league.seeds,league.games];
  const win=g=>g?.winner;
  if(round===4)return [
    ...[[0,7],[3,4],[1,6],[2,5]].map(([a,b],i)=>fixture(week,level,4,i,seeds[a],seeds[b],'title')),
    ...(level>0?[[8,15],[9,14],[10,13],[11,12]].map(([a,b],i)=>fixture(week,level,4,i,seeds[a],seeds[b],'survival')):[])
  ];
  const previous=finished.filter(g=>g.round===round-1&&g.bracket==='title').sort((a,b)=>a.id.localeCompare(b.id));
  if(round===5)return [fixture(week,level,5,0,win(previous[0]),win(previous[1]),'title'),fixture(week,level,5,1,win(previous[2]),win(previous[3]),'title')];
  return [fixture(week,level,6,0,win(previous[0]),win(previous[1]),'title')];
}
export function placements(seeds,games,level) {
  const title=round=>games.filter(g=>g.bracket==='title'&&g.round===round);
  const survivors=games.filter(g=>g.bracket==='survival');
  const sorted=ids=>ids.sort((a,b)=>seeds.indexOf(a)-seeds.indexOf(b));
  const finals=title(6)[0], losing=g=>g.participants.find(id=>id!==g.winner);
  const ordered=[finals.winner,losing(finals),...sorted(title(5).map(losing)),...sorted(title(4).map(losing)),
    ...(level===0?seeds.slice(8):[...sorted(survivors.map(g=>g.winner)),...sorted(survivors.map(losing))])];
  return ordered.map((id,i)=>({id,place:i+1,level,next:level<4&&i<4?level+1:level>0&&i>=12?level-1:level}));
}
export const coaching = {
  'Air Raid':{pass:83,spread:85,tempo:76,short:55,deep:23},
  'Ground and Pound':{pass:24,spread:20,redRun:88,outside:25,workload:75},
  'Defensive Mastermind':{blitz:37,runDefense:57,deepDefense:67,thirdBlitz:46},
  Aggressive:{fourth:77,blitz:61,deep:57,aggression:83,tempo:65},
  Balanced:{}, Adaptive:{}, Conservative:{fourth:18,blitz:15,deep:15,aggression:24},
  Creative:{screen:31,action:58,spread:72,scramble:59}, 'Clock Control':{tempo:22,clock:85,lead:91,pass:40}
};
export const management=['Powerhouse builder','Talent developer','Bargain hunter','Big spender','Conservative manager','Offensive specialist','Defensive specialist','Rebuilder','Inconsistent manager'];
const locations=['Red Mesa','Timber Ridge','Cedar Bluff','Iron Valley','Prairie Fork','Copper Creek','Briar County','Lone River','Blue Basin','Blackwater','Port Sterling','Granite Peak','Clear Lake','Cimarron','Whitecap','North Junction','Stillwater','Canyon Bend','Flint Hills','Coyote Flats','Lake Briar','Windfall','Pine Crossing','New Summit','Falcon Ridge','Fox Run','Garnet Point','Deep Fork','Elk Creek','Redwood','Torchlight','Ash Valley'];
const mascots=['Sentinels','Outriders','Wolves','Ironclads','Storm','Hawks','Ramparts','Vipers','Bison','Ridgebacks','Foxes','Comets','Titans','Hornets','Ravens','Bears','Wildfire','Lynx','Mustangs','Thunder','Marauders','Bolts','Coyotes','Bobcats','Falcons','Rams','Stallions','Badgers','Bulldogs','Condors','Spartans','Bighorns'];
export const palettes=[['#1d5c66','#e4b76f'],['#764353','#f7c597'],['#365486','#a0d4ee'],['#64368c','#d3b4fa'],['#28513e','#f6ca78'],['#9c432b','#f4dfce'],['#2c344e','#9ee0ce'],['#9b4148','#e3cec8']];
export function npcTeam(level,n,at) {
  const rng=random('rtl-npc-v1:'+level+':'+n),id='npc-'+level+'-'+n;
  const coach=Object.keys(coaching)[(n+level*3)%9], managementStyle=management[(n*2+level)%9];
  const [low,high]=[[50,58],[59,65],[66,72],[73,79],[80,86]][level];
  const target=(n % 4 === 0 && level===0)?54:Math.round(low+rng()*(high-low));
  const city=locations[(n+level*11)%locations.length],name=mascots[(n*3+level*7+Math.floor(n/32))%mascots.length];
  const active=initialRoster(id,id,target,false,at);
  return {id,city,name,npc:true,level,abbreviation:(city.split(' ').map(x=>x[0]).join('')+name[0]).slice(0,4),colors:palettes[(n+level)%palettes.length],logo:(n+level*5)%24,
    plan:{...DEFAULT_PLAN,...coaching[coach]},depth:recommended(active,true),active,
    coach,management:managementStyle,balance:2000+level*2500,facility:3,joinedAt:at,ratings:unitRatings(active)};
}
export function makeFranchise(id,profile,now) {
  const active=initialRoster('franchise-v1:'+id,id,53,true,now);
  return {id,...profile,npc:false,level:0,balance:1000,facility:3,joinedAt:now,plan:{...DEFAULT_PLAN},active,
    ratings:unitRatings(active),depth:recommended(active,true),presets:{},preferences:{motion:true}};
}
const durations=[[1,50],[2,100],[4,250],[8,500],[16,1250],[36,3000],[72,7500],[168,20000]];
export function trainingTerms(value) {
  const i=[39,49,59,69,79,89,94,98].findIndex(a=>value<=a);
  return i>=0?{hours:durations[i][0],cost:durations[i][1]}:null;
}
export const duration=72*3600000;
export const upgradeCost=slots=>({3:12000,4:30000,5:75000})[slots]||0;
export function rewardPack(season,placement,salt) {
  const id=season+'_'+placement.id;
  return {id,season,level:placement.level,place:placement.place,cards:packCards(salt+':pack:'+id,placement.level,placement.place),revealed:[],claimed:false};
}
export function npcPlan(team,opponentRecent=[]) {
  if(team.coach!=='Adaptive'||opponentRecent.length<3)return team.plan;
  const attempts=opponentRecent.reduce((n,g)=>n+g.pass+g.run,0);
  const pass=opponentRecent.reduce((n,g)=>n+g.pass,0)/Math.max(1,attempts);
  return {...team.plan,runDefense:Math.round(clamp(95-pass*85,15,84)),subDefense:Math.round(clamp(pass*103,23,86)),deepDefense:pass>.62?67:43};
}
export function npcReplacement(team,copy,season,serial) {
  const rng=random(team.id+':turnover:'+season+':'+serial);
  const natural=copyRating(copy);
  let best=null;
  for(let i=0;i<90;i++){
    const quality=natural>76?Math.floor(rng()*2)+1:Math.floor(rng()*2);
    const player=fromTier(rng,quality);
    const prospect={id:team.id+'-next-'+season+'-'+serial,player,skills:{},owner:team.id,trained:0,training:null,active:false,source:'NPC recruiting',acquiredAt:weekSlots(season)[6]};
    if(!best||copyRating(prospect)>copyRating(best))best=prospect;
  }
  return best;
}
