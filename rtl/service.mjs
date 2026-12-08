import {createHmac, randomUUID} from 'node:crypto';
import {attributes, identity, identityName, catalogSize, combinedStats, copyRating, values, random, fromTier, rollPlayer, clamp, rosterCounts} from './catalog.mjs';
import {available, DEFAULT_PLAN, ENGINE_VERSION, passMix, roles, roleLabels, starterConflict, recommended, repairDepth, roleRating, unitRatings, gameInput, simulateGame} from './engine.mjs';
import {centralDay, centralTime, dayOffset, weekKey, weekSlots, leagues, regularSchedule, standings, nextBracket, placements,
  npcTeam, makeFranchise, trainingTerms, duration, upgradeCost, npcPlan, payouts, paidExhibitionLimit, exhibitionRewards} from './league.mjs';
import {gameStakes,kickoffAbsences,matchupNotes} from './gameday.mjs';
import {createDraft,draftTurnFor,draftTurn,draftView,draftQueueLimit,packPrices} from './draft.mjs';

export class GameError extends Error {
  constructor(code,message){super(message);this.code=code;}
}
const requireGame=(condition,message,code='failed-precondition')=>{if(!condition)throw new GameError(code,message);};
const count=(obj={})=>Object.keys(obj).length;
const idFor=(id,label)=>id+'_'+label;
const RESERVED_LIMIT=75;
const FRANCHISE_PAGE=150;
const teamPath=id=>'franchises/'+id;
const reservePath=id=>'players/'+id;
const schedulePath=id=>'fixtures/'+id;
const collectionPath=id=>'collectionLogs/'+id;
const rivalPath=(team,opponent)=>'rivalries/'+idFor(team,opponent);
const draftPath=id=>'drafts/'+id;
const recruitingGroups=[['QB','RB','WR','TE'],['OT','OG','C'],['DE','DT','LB'],['CB','FS','SS']];
const packView=({cards,...pack})=>({...pack,size:cards.length});
const publicTeam=({id,name,city,logo,npc,level,colors,abbreviation,ratings,coach,management})=>({id,name,city,logo,npc,level,colors,abbreviation,ratings,...(npc?{coach,management}:{})});
const money=(n,m=1)=>Number.isSafeInteger(n)&&n>=m&&n<=1000000;
const idValid=id=>typeof id==='string'&&/^[A-Za-z0-9_:-]{1,200}$/.test(id);
const text=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\u0000-\u001f]/.test(v);
const cleanProfile=p=>{
  requireGame(text(p?.name,2,26)&&text(p?.city,2,26)&&/^[A-Z0-9]{2,4}$/.test(p?.abbreviation||'')&&
    Number.isInteger(p?.logo)&&p.logo>=0&&p.logo<24&&p?.colors?.length===2&&p.colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)),'Enter a team name, city, abbreviation, logo and two colors.','invalid-argument');
  return {name:p.name.trim(),city:p.city.trim(),abbreviation:p.abbreviation,logo:p.logo,colors:[...p.colors]};
};
function cleanPlan(p){
  const plan=Object.fromEntries(Object.keys(DEFAULT_PLAN).map(k=>{
    requireGame(Number.isInteger(p?.[k])&&p[k]>=0&&p[k]<=100,'A coaching preference is out of range.','invalid-argument');
    return [k,p[k]];
  }));
  return {...plan,...passMix(plan)};
}
const starterMap=chart=>Object.fromEntries(Object.entries(chart).map(([role,[starter]])=>[role,starter]));
const roleConflictMessage=(role,other)=>(roleLabels[role]||role)+' and '+(roleLabels[other]||other)+' can share the field. Choose a different starter for one of those roles.';
function cleanDepth(t,depth) {
  requireGame(depth&&typeof depth==='object'&&!Array.isArray(depth),'Choose a valid depth chart.','invalid-argument');
  const owned=new Set(t.active.map(c=>c.id));
  const chart=Object.fromEntries(Object.keys(roles).map(role=>{
    const ids=depth[role]??[];
    requireGame(Array.isArray(ids)&&ids.length<=9&&new Set(ids).size===ids.length&&ids.every((id,i)=>owned.has(id)||(i===0&&id===null)),'A depth-chart player is unavailable.');
    return [role,ids];
  }));
  const starters=starterMap(chart);
  for(const [role,starter] of Object.entries(starters)){
    const other=starterConflict(starters,role,starter);
    if(other)throw new GameError('failed-precondition',roleConflictMessage(role,other));
  }
  return chart;
}
function assignStarter(team,copy,role,{exhibition=false,move=false,at=Date.now()}={}){
  requireGame(Object.hasOwn(roles,role),'Choose a valid role.','invalid-argument');
  requireGame(available({...copy,active:true},at),'Finish training before assigning this player.');
  const key=exhibition?'exhibitionDepth':'depth', chart=repairDepth(team[key]||team.depth,team.active);
  const previous=chart[role]?.[0], starters=starterMap(chart);
  const conflicts=[];
  for(let other=starterConflict(starters,role,copy.id);other;other=starterConflict(starters,role,copy.id)){
    requireGame(move,roleConflictMessage(role,other));
    starters[other]=null;
    conflicts.push(other);
  }
  starters[role]=copy.id;
  for(const other of conflicts){
    const swap=previous&&!starterConflict(starters,other,previous)?previous:null;
    starters[other]=swap;
    chart[other]=[swap,...chart[other].slice(1).filter(id=>id&&id!==swap)].slice(0,9);
  }
  chart[role]=[copy.id,...(chart[role]||[]).filter(id=>id&&id!==copy.id)].slice(0,9);
  team[key]=chart;
}
function replaceActive(team,copy) {
  team.active=team.active.map(p=>p.id===copy.id?copy:p);
}
function updateRatings(team){
  team.ratings=unitRatings(team.active);
}
function transactionEntry(tx,team,delta,kind,key,at,detail=''){
  requireGame(team.balance+delta>=0,'Your franchise has insufficient funds.');
  team.balance+=delta;
  const id=idFor(team.id,key);
  tx.set('ledger/'+id,{id,owner:team.id,at,delta,kind,detail,balance:team.balance});
}
function playerView(p){return {...p,...(p.training&&p.training.end<=Date.now()?{ready:true}:{})};}
function departedPlayers(saved,added=[]){
  const bytes=Buffer.alloc(Math.ceil(catalogSize/8));
  if(saved?.departed)Buffer.from(saved.departed,'base64').copy(bytes);
  for(const player of added)bytes[player>>3]|=1<<(player%8);
  return {
    bits:bytes.toString('base64'),
    has:player=>Boolean(bytes[player>>3]&(1<<(player%8)))
  };
}
function awardReserve(tx,owner,id,player,at,source){
  tx.set(reservePath(id),{id,player,owner,active:false,skills:{},trained:0,training:null,acquiredAt:at,source});
}
function addStats(dest,source) {
  const results={...dest};
  for(const [key,n] of Object.entries(source||{}))results[key]=key==='longestFG'?Math.max(results[key]||0,n):(results[key]||0)+n;
  return results;
}
function copyStatsGroup(copyId) {
  const scout=/^(npc-\d+-\d+)_scout_(\d{4})-(\d\d)-\d\d$/.exec(copyId);
  if(scout)return scout[1]+'_scout_'+scout[2]+'_q'+Math.ceil(Number(scout[3])/3);
  // Founding copy IDs retain their original club and slot when the player moves.
  const match=/^(.+)-([A-Z]+)-(\d+)$/.exec(copyId);
  if(!match)return null;
  const [,origin,position,slot]=match;
  if(!Object.hasOwn(rosterCounts,position)||Number(slot)>=rosterCounts[position])return null;
  const unit=['QB','RB','FB','WR','TE','OT','OG','C'].includes(position)?'offense':
    ['DE','DT','LB','CB','FS','SS'].includes(position)?'defense':'special';
  return origin+'_'+unit;
}

export class LeagueService {
  constructor(repo,{salt,now=Date.now}){
    requireGame(typeof salt==='string'&&salt.length>=20,'RTL server entropy is missing.');
    this.repo=repo;this.salt=salt;this.now=now;
  }
  seed(id){return createHmac('sha256',this.salt).update(id).digest('hex');}
  async team(id){return this.repo.get(teamPath(id));}
  async allTeams(humanOnly=false){
    const teams=[];
    for(let after=null;;){
      const data=await this.repo.query('franchises',humanOnly?[['npc','==',false]]:[],[['id','asc']],FRANCHISE_PAGE,after);
      teams.push(...data);
      if(data.length<FRANCHISE_PAGE)return teams;
      after=[data[data.length-1].id];
    }
  }
  async exhibitionOpponents(team,npcOnly){
    const rating=team.ratings.overall, field='ratings.overall';
    const capacity=24, distance=t=>Math.abs(t.ratings.overall-rating);
    const bands=[
      {op:'>=',direction:'asc',limit:capacity+1,rows:[]},
      {op:'<',direction:'desc',limit:capacity+1,rows:[]}
    ];
    let pending=bands;
    for(;;){
      await Promise.all(pending.map(async band=>{
        band.rows=await this.repo.query('franchises',[[field,band.op,rating]],[[field,band.direction]],band.limit);
      }));
      const closest=bands.flatMap(band=>band.rows).filter(t=>t.id!==team.id&&(!npcOnly||t.npc))
        .sort((a,b)=>distance(a)-distance(b)||a.id.localeCompare(b.id)).slice(0,capacity);
      const cutoff=closest.length===capacity?distance(closest.at(-1)):Infinity;
      // Look deeper only if a rating band could still supply a closer eligible opponent.
      pending=bands.filter(band=>band.rows.length===band.limit&&distance(band.rows.at(-1))<cutoff);
      if(!pending.length)return closest;
      for(const band of pending)band.limit*=2;
    }
  }
  async details(id){
    const team=await this.team(id);
    requireGame(team,'Franchise not found.','not-found');
    return publicTeam(team);
  }
  grantWelcomePack(tx,team){
    const id=idFor(team.id,'welcome'),rng=random(this.seed('recruiting:'+id));
    const owned=new Set(team.active.map(c=>c.player));
    const drafted=new Set();
    const select=(tier,eligible,min)=>{
      let player;
      do{player=identity(fromTier(rng,tier));}
      while(!eligible.includes(player.position)||drafted.has(player.position)||owned.has(player.id)||player.overall<min);
      drafted.add(player.position);
      return player.id;
    };
    const featured=select(1,recruitingGroups.flat(),65);
    const cards=[...recruitingGroups.map(positions=>select(0,positions,54)),featured];
    team.welcomePackId=id;
    tx.set('packs/'+id,{id,owner:team.id,kind:'welcome',level:0,season:weekKey(team.joinedAt),size:cards.length,cards,revealed:[],claimed:false});
  }
  async welcomePackFor(team){
    if(team.npc||team.welcomePackId)return team;
    return this.repo.transaction(async tx=>{
      const current=await tx.get(teamPath(team.id));
      if(!current.welcomePackId){
        this.grantWelcomePack(tx,current);
        tx.set(teamPath(team.id),current);
      }
      return current;
    });
  }
  async overview(id){
    const saved=await this.team(id);
    if(!saved)return {team:null};
    const team=await this.welcomePackFor(saved), at=this.now(), day=centralDay(at);
    const [stand,upcoming,recent,packs,reserve,exhibition]=await Promise.all([
      this.repo.get('control/season'),
      this.repo.query('fixtures',[['participants','array-contains',id],['status','==','scheduled']],[['scheduled','asc']],10),
      this.repo.query('fixtures',[['participants','array-contains',id],['status','==','final']],[['scheduled','desc']],8),
      this.repo.query('packs',[['owner','==',id]],[['season','desc']],40),
      this.repo.query('players',[['owner','==',id]],[['id','asc']],RESERVED_LIMIT),
      this.repo.get('allowances/'+id)
    ]);
    const packNext=packs.length===40?packs.at(-1).season:null;
    const season=stand?.week||null;
    const row=season?await this.repo.get('standings/'+season+'_'+team.level):null;
    const ids=new Set([...upcoming,...recent].flatMap(f=>f.participants));
    const loaded=new Set([...team.active,...reserve].map(copy=>copy.id));
    const unlistedTraining=(team.trainingIds||[]).filter(id=>!loaded.has(id));
    const next=upcoming[0], rivalId=next?.participants.find(opponent=>opponent!==id);
    const [opponents,extraTraining,welcome,rivalry,launch]=await Promise.all([
      Promise.all([...ids].map(opponent=>this.team(opponent))),
      Promise.all(unlistedTraining.map(id=>this.repo.get(reservePath(id)))),
      team.welcomePackId&&!packs.some(p=>p.id===team.welcomePackId)?this.repo.get('packs/'+team.welcomePackId):null,
      rivalId?this.repo.get(rivalPath(id,rivalId)):null,
      !next&&!season?this.repo.get('control/launch'):null
    ]);
    if(welcome)packs.push(welcome);
    const lineup={...team,depth:repairDepth(team.depth,team.active)};
    if(team.exhibitionDepth)lineup.exhibitionDepth=repairDepth(team.exhibitionDepth,team.active);
    const standing=row?.rows.find(r=>r.id===id)||null;
    const rival=opponents.find(opponent=>opponent?.id===rivalId);
    const nextWeek=season?dayOffset(season,7):launch?.week;
    const previous=recent[0];
    const awaitingPairing=!next&&standing&&stand&&!stand.complete&&(
      standing.wins+standing.losses<4||previous?.season===season&&previous.bracket==='regular'&&(standing.seed<=8||team.level>0)||
      previous?.season===season&&previous.bracket==='title'&&previous.winner===id&&previous.round<6);
    const gameWeek=next?{
      ...matchupNotes(rival?.recentTendencies), absences:kickoffAbsences(lineup,next.scheduled),
      stakes:gameStakes(next,next.season===season?standing:null,row?.rows.find(r=>r.seed===8)),
      rivalry:rivalry&&{games:rivalry.games,wins:rivalry.wins,losses:rivalry.losses,lastGame:rivalry.lastGame,
        lastPlayoffLoss:rivalry.lastPlayoffLoss}
    }:{nextSeason:!awaitingPairing&&nextWeek?weekSlots(nextWeek)[0]:null,awaitingPairing:!!awaitingPairing};
    return {team:lineup,season,seasonNumber:stand?.number||0,standing,gameWeek,upcoming,recent,reserve:reserve.map(playerView),
      reserveNext:reserve.length===RESERVED_LIMIT?reserve.at(-1).id:null,
      packs:packs.map(packView),packNext, extraTraining:extraTraining.filter(copy=>copy?.owner===id&&copy.training).map(playerView),
      dailyRecruit:{pack:team.dailyRecruit?.day===day?team.dailyRecruit:null,resetsAt:centralTime(dayOffset(day,1),0)},
      exhibition:exhibition?.day===day?exhibition.used:0,exhibitionLimit:paidExhibitionLimit,serverTime:at,
      opponents:opponents.filter(Boolean).map(publicTeam)};
  }
  async packs(uid,after){
    requireGame(typeof after==='string'&&after.length<=250,'Invalid pack page.','invalid-argument');
    const rows=await this.repo.query('packs',[['owner','==',uid]],[['season','desc']],40,[after]);
    return {rows:rows.map(packView),next:rows.length===40?rows.at(-1).season:null};
  }
  async roster(id,after=null){
    requireGame(!after||idValid(after),'Invalid reserve page.');
    const rows=await this.repo.query('players',[['owner','==',id]],[['id','asc']],RESERVED_LIMIT,after?[after]:null);
    return {rows:rows.map(playerView),next:rows.length===RESERVED_LIMIT?rows.at(-1).id:null};
  }
  async gate(tx,id,at){
    const control=await tx.get('control/barrier');
    requireGame(!control||control.done,'The league is processing a kickoff or season rollover. Try again shortly.');
    const season=await tx.get('control/season');
    if(season?.week&&!season.complete&&at>=centralTime(dayOffset(season.week,7),0))requireGame(false,'The league is opening the next season. Try again shortly.');
    if(!season)return;
    const week=await tx.get('seasonLeagues/'+season.week+'_'+(await tx.get(teamPath(id)))?.level);
    if(!week||!week.ids.includes(id))return;
    const nextRound=week.round+1;
    if(nextRound>=4&&nextRound<=6){
      const game=await tx.query('fixtures',[['participants','array-contains',id],['season','==',week.week],['round','==',nextRound],['status','==','scheduled']],[],1);
      if(!game.length)return;
    }
    const due=weekSlots(week.week)[nextRound];
    requireGame(due===undefined||at<due,'Your game plan is locked at kickoff. Management reopens after the official game is recorded.');
  }
  async obtain(tx,team,id){
    requireGame(idValid(id),'Unknown player.','invalid-argument');
    const owned=team.active.find(p=>p.id===id)||await tx.get(reservePath(id));
    requireGame(owned?.owner===team.id,'You do not own this player.','permission-denied');
    return owned;
  }
  async manage(uid,mode,p={},nonce=randomUUID()){
    requireGame(idValid(uid)&&idValid(nonce),'Invalid request.','invalid-argument');
    const at=this.now(),receipt='receipts/'+idFor(uid,nonce);
    return this.repo.transaction(async tx=>{
      const saved=await tx.get(receipt);
      if(saved)return saved.result;
      let team=await tx.get(teamPath(uid));
      if(mode==='create'){
        requireGame(!team,'Your account already manages a franchise.');
        team=makeFranchise(uid,cleanProfile(p),at);
        this.grantWelcomePack(tx,team);
        tx.set(teamPath(uid),team);
        tx.set(receipt,{id:idFor(uid,nonce),at,result:{id:uid}});
        transactionEntry(tx,{...team,balance:0},1000,'Franchise grant','founding',at);
        return {id:uid};
      }
      requireGame(team&&!team.npc,'Create your franchise first.');
      await this.gate(tx,uid,at);
      if(mode==='settings'){
        Object.assign(team,cleanProfile(p));
        team.preferences={motion:p.motion!==false,compact:p.compact===true,notifications:p.notifications!==false};
      } else if(mode==='plan') {
        const plan=cleanPlan(p.plan);
        if(p.preset){
          requireGame(text(p.preset,1,22)&&!['__proto__','constructor','prototype'].includes(p.preset),'Use a valid preset name.');
          requireGame(count(team.presets)<8||Object.hasOwn(team.presets,p.preset),'The preset list is full (8).');
          team.presets[p.preset]=plan;
        }
        team[p.exhibition?'exhibitionPlan':'plan']=plan;
      } else if(mode==='deletePreset'){
        requireGame(Object.hasOwn(team.presets,p.name),'Preset not found.');
        delete team.presets[p.name];
      } else if(mode==='depth'){
        team[p.exhibition?'exhibitionDepth':'depth']=p.auto?recommended(team.active,p.auto==='scheme',at):cleanDepth(team,p.depth);
      } else if(mode==='recruitingNeeds'){
        requireGame(Array.isArray(p.roles)&&p.roles.length<=3&&new Set(p.roles).size===p.roles.length&&p.roles.every(role=>Object.hasOwn(roles,role)),'Choose up to three different recruiting roles.','invalid-argument');
        team.recruitingNeeds=p.roles;
      } else if(mode==='assignRole'){
        const copy=team.active.find(c=>c.id===p.id);
        requireGame(copy,'Activate this player before assigning a role.');
        assignStarter(team,copy,p.role,{exhibition:p.exhibition===true,move:p.move===true,at});
      } else if(mode==='retireNumber'){
        const copy=await this.obtain(tx,team,p.id), number=p.number;
        requireGame(Number.isInteger(number)&&number>=0&&number<=99,'Choose a number from 0 to 99.');
        requireGame(at-copy.acquiredAt>=14*86400000,'A player needs at least 14 days with the club.');
        const honors=team.retiredNumbers||[];
        requireGame(!honors.some(h=>h.number===number||h.player===copy.player),'That number or player is already honored.');
        let snaps=0;
        for(let after=null;snaps<200;){
          const boards=await tx.query('leaderBoards',[['owner','==',uid],['period','==','all-time']],[['id','asc']],50,after);
          for(const board of boards)snaps+=board.players?.[copy.id]?.stats.snaps||0;
          if(boards.length<50)break;
          after=[boards.at(-1).id];
        }
        requireGame(snaps>=200,'A player needs 200 official snaps for this club.');
        team.retiredNumbers=[...honors,{number,player:copy.player,at}];
      } else if(mode==='upgrade'){
        const cost=upgradeCost(team.facility);
        requireGame(cost,'The facility is fully upgraded.');
        transactionEntry(tx,team,-cost,'Facility upgrade',nonce,at);
        team.facility++;
      } else if(mode==='activate'||mode==='reserve'){
        const copy=await this.obtain(tx,team,p.id);
        requireGame(!copy.listing,'Cancel the listing before changing this player’s roster status.');
        if(mode==='reserve'){
          requireGame(copy.active,'This player is already in reserve.');
          team.active=team.active.filter(c=>c.id!==copy.id);
          tx.set(reservePath(copy.id),{...copy,active:false});
        }else{
          requireGame(!copy.active,'This player is already active.');
          const existing=team.active.find(c=>c.player===copy.player);
          const swap=p.swap?team.active.find(c=>c.id===p.swap):null;
          requireGame(!p.swap||swap,'The selected active player is unavailable.');
          requireGame(!existing||swap?.id===existing.id,'Swap out the active copy of this identity first.');
          requireGame(swap||team.active.length<53,'The active roster is full. Select a player to swap.');
          if(swap){
            tx.set(reservePath(swap.id),{...swap,active:false});
            team.active=team.active.filter(c=>c.id!==swap.id);
          }
          team.active.push({...copy,active:true});
          tx.delete(reservePath(copy.id));
        }
        team.depth=repairDepth(team.depth,team.active);
        if(team.exhibitionDepth)team.exhibitionDepth=repairDepth(team.exhibitionDepth,team.active);
        if(mode==='activate'&&p.role)assignStarter(team,copy,p.role,{exhibition:p.exhibition===true,move:p.move===true,at});
        updateRatings(team);
      } else if(mode==='train'){
        const copy=await this.obtain(tx,team,p.id);
        requireGame(attributes.includes(p.attribute),'Choose a valid attribute.','invalid-argument');
        const terms=trainingTerms(combinedStats(copy)[p.attribute]);
        requireGame(terms&&!copy.training&&!copy.listing,'This training session is unavailable.');
        team.trainingIds ||= [];
        requireGame(team.trainingIds.length<team.facility,'All training slots are occupied.');
        const session={id:copy.id,owner:uid,attribute:p.attribute,start:at,end:at+terms.hours*3600000,cost:terms.cost};
        copy.training=session;
        team.trainingIds.push(copy.id);
        if(copy.active)replaceActive(team,copy);else tx.set(reservePath(copy.id),copy);
        tx.set('training/'+copy.id,session);
        transactionEntry(tx,team,-terms.cost,'Training',nonce,at,identity(copy.player).name);
      } else if(['sell','list','cancel'].includes(mode)){
        const copy=await this.obtain(tx,team,p.id);
        requireGame(!copy.active&&!copy.training,'Send the player to reserve and finish their training first.');
        if(mode==='cancel'){
          const listing=copy.listing&&await tx.get('listings/'+copy.listing);
          requireGame(listing?.status==='open'&&listing.seller===uid,'That listing is already closed.');
          tx.set('listings/'+listing.id,{...listing,status:'canceled',closed:at});
          delete copy.listing;
          tx.set(reservePath(copy.id),copy);
        }else{
          requireGame(!copy.listing,'This player is already listed.');
          requireGame(!copy.founding||copy.trained>=3,'Founding players unlock sales after three completed training sessions.');
          const identityData=identity(copy.player);
          if(mode==='sell'){
            requireGame((identityData.tier<3&&copy.trained<3)||p.confirm===true,'Confirm sale of this valuable player.');
            await this.rememberSale(tx,team,copy.player);
            transactionEntry(tx,team,values[identityData.tier],'Guaranteed sale',nonce,at,identityData.name);
            tx.delete(reservePath(copy.id));
          }else{
            requireGame(money(p.price,10),'Ask between $10 and $1,000,000.','invalid-argument');
            this.list(tx,team,copy,p.price,idFor(uid,nonce),at);
          }
        }
      } else if(mode==='buy'){
        await this.buyTx(tx,team,p.id,at,nonce);
      } else if(mode==='buyPack'){
        const level=p.level;
        requireGame(Number.isInteger(level)&&level>=0&&level<=4,'Choose a league pack.','invalid-argument');
        requireGame(level<=team.level,'Reach this league before buying its packs.');
        const id=idFor(uid,'purchase_'+nonce), rng=random(this.seed(id));
        const cards=Array.from({length:3},()=>rollPlayer(rng,level));
        const pack={id,owner:uid,kind:'purchase',level,purchasedAt:at,season:new Date(at).toISOString()+':'+nonce,
          size:cards.length,cards,revealed:[],claimed:false};
        transactionEntry(tx,team,-packPrices[level],'Pack purchase',nonce,at,leagues[level]);
        tx.set('packs/'+id,pack);
        tx.set(teamPath(uid),team);
        const result=packView(pack);
        tx.set(receipt,{id:idFor(uid,nonce),at,result});
        return result;
      } else if(mode==='dailyRecruit'){
        const day=centralDay(at), latest=team.dailyRecruit;
        if(latest?.day===day)return latest;
        requireGame(!latest||latest.day<day,'The recruiting day changed. Refresh to claim today’s player.');
        const id=idFor(uid,'recruit_'+day), copyId=id+'_0', rng=random(this.seed('recruiting:'+id));
        const player=fromTier(rng,Number(rng()<.05));
        const duplicate=team.active.some(c=>c.player===player)||
          (await tx.query('players',[['owner','==',uid],['player','==',player]],[],1)).length>0;
        const result={id,kind:'daily',day,level:0,size:1,revealed:[{index:0,player,id:copyId,duplicate}],claimed:true};
        team.dailyRecruit=result;
        awardReserve(tx,team.id,copyId,player,at,'Daily recruit');
        tx.set(teamPath(uid),team);
        tx.set(receipt,{id:idFor(uid,nonce),at,result});
        return result;
      } else if(mode==='reveal'){
        const id=p.id;
        requireGame(idValid(id),'Invalid pack.','invalid-argument');
        const pack=await tx.get('packs/'+id);
        requireGame(pack?.owner===uid,'Pack not found.','not-found');
        requireGame(p.all||Number.isInteger(p.index)&&p.index>=0&&p.index<pack.cards.length,'Choose a card.');
        const indices=p.all?pack.cards.map((_,i)=>i):[p.index];
        const seen=new Set(team.active.map(c=>c.player));
        for(const card of pack.revealed)seen.add(card.player);
        for(const i of indices){
          if(pack.revealed.some(c=>c.index===i))continue;
          const player=pack.cards[i];
          const prior=seen.has(player)||(await tx.query('players',[['owner','==',uid],['player','==',player]],[],1)).length>0;
          const copyId=pack.id+'_'+i;
          pack.revealed.push({index:i,player,id:copyId,duplicate:prior});
          const source=pack.kind==='welcome'?'Welcome pack':pack.kind==='purchase'?leagues[pack.level]+' pack':'Season '+pack.season+' reward';
          awardReserve(tx,team.id,copyId,player,at,source);
          seen.add(player);
        }
        pack.claimed=pack.revealed.length===pack.cards.length;
        tx.set('packs/'+pack.id,pack);
        const result=packView(pack);
        tx.set(receipt,{id:idFor(uid,nonce),at,result});
        return result;
      } else requireGame(false,'Unknown action.','invalid-argument');
      tx.set(teamPath(uid),team);
      const result={id:uid,mode};
      tx.set(receipt,{id:idFor(uid,nonce),at,result});
      return result;
    });
  }
  list(tx,team,copy,price,id,at){
    const base=identity(copy.player);
    const data={id,owner:team.id,seller:team.id,sellerName:team.city+' '+team.name,player:copy.player,copy:copy.id,
      name:base.name,position:base.position,tier:base.tier,rating:copyRating(copy),trained:copy.trained,
      skills:copy.skills,price,at,expires:at+duration,status:'open'};
    tx.set('listings/'+id,data);
    tx.set(reservePath(copy.id),{...copy,listing:id});
    return data;
  }
  async buyTx(tx,buyer,id,at,key){
    requireGame(idValid(id),'Invalid listing.','invalid-argument');
    const listing=await tx.get('listings/'+id);
    requireGame(listing?.status==='open'&&at<listing.expires,'This listing is no longer available.');
    requireGame(listing.seller!==buyer.id,'You already own this player.');
    const seller=await tx.get(teamPath(listing.seller)), copy=await tx.get(reservePath(listing.copy));
    requireGame(seller&&copy?.owner===seller.id&&copy.listing===id&&!copy.active&&!copy.training,'The player is no longer available.');
    await this.rememberSale(tx,seller,copy.player);
    const fee=Math.ceil(listing.price*.05);
    transactionEntry(tx,buyer,-listing.price,'Market purchase',key,at,listing.name);
    transactionEntry(tx,seller,listing.price-fee,'Market sale','sale_'+id,at,listing.name);
    const event={at,from:seller.id,to:buyer.id,fromName:seller.name,toName:buyer.name,price:listing.price,fee};
    tx.set('transfers/'+id,{id,copy:copy.id,...event});
    delete copy.listing;
    Object.assign(copy,{owner:buyer.id,acquiredAt:at,source:'Market purchase'});
    tx.set(reservePath(copy.id),copy);
    tx.set(teamPath(seller.id),seller);
    tx.set('listings/'+id,{...listing,status:'sold',buyer:buyer.id,closed:at,fee});
  }
  async markets(p={}){
    const order=p.sort==='price'?['price','asc']:p.sort==='rating'?['rating','desc']:['at','desc'];
    const filters=[['status','==','open']];
    if(Number.isInteger(p.tier)&&p.tier>=0&&p.tier<6)filters.push(['tier','==',p.tier]);
    else if(typeof p.position==='string'&&p.position)filters.push(['position','==',p.position]);
    const sort=[order,['id','asc']];
    requireGame(!p.after||Array.isArray(p.after)&&p.after.length===2&&Number.isFinite(p.after[0])&&idValid(p.after[1]),'Invalid market page.');
    const rows=await this.repo.query('listings',filters,sort,75,p.after||null);
    const list=rows.filter(x=>x.expires>this.now());
    return {rows:list,next:rows.length===75?[rows.at(-1)[order[0]],rows.at(-1).id]:null};
  }
  async completeTraining(session,at){
    await this.repo.transaction(async tx=>{
      const actual=await tx.get('training/'+session.id);
      if(!actual||actual.end>at)return;
      const team=await tx.get(teamPath(actual.owner));
      if(!team)return;
      const player=await this.obtain(tx,team,actual.id);
      const current=combinedStats(player)[actual.attribute], end=Math.min(99,current+1);
      player.skills[actual.attribute]=end;player.trained++;player.training=null;
      const id=idFor(actual.id,actual.end);
      tx.set('trainingHistory/'+id,{...actual,id,player:actual.id,previous:current,value:end,at:actual.end});
      tx.delete('training/'+actual.id);
      team.trainingIds=(team.trainingIds||[]).filter(id=>id!==actual.id);
      if(player.active){replaceActive(team,player);updateRatings(team);}else tx.set(reservePath(player.id),player);
      tx.set(teamPath(team.id),team);
    });
  }
  async expire(listing,at){
    await this.repo.transaction(async tx=>{
      const data=await tx.get('listings/'+listing.id);
      if(data?.status!=='open'||data.expires>at)return;
      const copy=await tx.get(reservePath(data.copy));
      if(copy?.listing===listing.id){delete copy.listing;tx.set(reservePath(copy.id),copy);}
      tx.set('listings/'+listing.id,{...data,status:'expired',closed:at});
    });
  }
  async bootstrapTeams(at){
    if(await this.repo.get('control/bootstrap'))return;
    for(let level=0;level<5;level++){
      for(let i=0;i<16;i++){
        const id='npc-'+level+'-'+i;
        if(await this.repo.get(teamPath(id)))continue;
        const team=npcTeam(level,i,at);
        await this.repo.transaction(async tx=>{if(!await tx.get(teamPath(id)))tx.set(teamPath(id),team);});
      }
    }
    await this.repo.transaction(async tx=>tx.set('control/bootstrap',{at}));
  }
  async openSeason(at,expectedWeek){
    const week=expectedWeek||weekKey(at);
    const control=await this.repo.get('control/season');
    if(control?.week===week)return;
    if(control&&!control.complete)return;
    const all=await this.allTeams();
    const enrolled=all.filter(t=>t.npc||t.joinedAt<centralTime(week,0));
    const newcomers=[];
    for(let level=0;level<5;level++){
      const field=enrolled.filter(t=>t.level===level);
      const beginners=field.filter(t=>t.npc&&t.ratings.overall<=58).length;
      const fillers=level===0?Math.max(0,8-beginners,16-field.length):Math.max(0,16-field.length);
      const adds=fillers+(level===0&&(field.length+fillers)%2?1:0);
      let n=0;
      for(let i=0;i<adds;i++){
        while(all.some(t=>t.id==='npc-'+level+'-'+n)||newcomers.some(t=>t.id==='npc-'+level+'-'+n))n++;
        const t=npcTeam(level,n++,at);
        newcomers.push(t);enrolled.push(t);
      }
    }
    for(const t of newcomers)await this.repo.transaction(async tx=>{
      if(!await tx.get(teamPath(t.id)))tx.set(teamPath(t.id),t);
    });
    for(let level=0;level<5;level++){
      const ids=enrolled.filter(t=>t.level===level).map(t=>t.id);
      const id=week+'_'+level;
      await this.repo.transaction(async tx=>{
        if(await tx.get('seasonLeagues/'+id))return;
        tx.set('seasonLeagues/'+id,{id,week,number:(control?.number||0)+1,level,ids,seeds:[],round:-1,complete:false});
        tx.set('standings/'+id,{id,week,level,rows:standings(ids,[])});
      });
      // Write fixture documents on every retry so a large field never depends on a bulk transaction.
      for(const game of regularSchedule(ids,week,level))await this.putFixture(game);
    }
    await this.repo.transaction(async tx=>{
      const current=await tx.get('control/season');
      if(!current||current.complete&&current.week!==week)tx.set('control/season',{week,complete:false,nextRound:0,number:(current?.number||0)+1});
    });
  }
  async putFixture(game){
    await this.repo.transaction(async tx=>{
      if(!await tx.get(schedulePath(game.id)))tx.set(schedulePath(game.id),game);
    });
  }
  async matchStats(id,mode,game,at,tx){
    const side=game.teams.findIndex(t=>t.id===id);
    const team=await tx.get(teamPath(id));
    if(!team)return;
    const cur=game.team[side], opp=game.team[1-side];
    const official=mode==='official';
    const record=official?'record':'exhibitionRecord';
    team[record] ||= {wins:0,losses:0};
    const won=game.winner===side;
    if(official&&won&&!team.record.wins)team.firstWin={id:game.id,at};
    team[record][game.winner===side?'wins':'losses']++;
    if(official){
      for(const copy of team.active){
        const action=game.participation[side][copy.id];
        if(action)copy.energy={at,value:Math.max(28,action.energy-action.snaps*.32)};
      }
      const previous=team.recentTendencies||[];
      team.recentTendencies=[{...cur,allowed:opp.points,game:game.id,at},...previous].slice(0,12);
    }
    const participants=Object.keys(game.players).filter(copyId=>Object.hasOwn(game.participation[side],copyId));
    const active=new Map(team.active.map(copy=>[copy.id,copy]));
    const missing=participants.filter(copyId=>!active.has(copyId));
    const backups=await tx.getMany(missing.map(reservePath));
    for(const copy of backups)if(copy)active.set(copy.id,copy);

    const known=participants.filter(copyId=>active.has(copyId));
    const year=official?game.season.slice(0,4):new Date(at).getUTCFullYear();
    const grouped=new Map();
    for(const copyId of known){
      const group=copyStatsGroup(copyId);
      const path=group?'statGroups/'+group+'_'+year:'playerStats/'+copyId;
      if(!grouped.has(path))grouped.set(path,{group,ids:[]});
      grouped.get(path).ids.push(copyId);
    }
    const periods=official?[
      {path:'leaderBoards/'+idFor(id,game.season),period:game.season},
      {path:'leaderBoards/'+idFor(id,'all-time_'+game.level+'_'+game.season.slice(0,4)),period:'all-time'}
    ]:[];
    const previous=await tx.getMany([...grouped.keys(),...periods.map(p=>p.path)]);
    const leagueStats=periods.map((_,i)=>previous[grouped.size+i]?.players||{});
    const statPeriods=official?['career',game.season]:['exhibition'];
    let index=0;
    for(const [path,{group,ids}] of grouped){
      const stored=previous[index++];
      const players=stored?.players||{};
      for(const copyId of ids){
        const copy=active.get(copyId), stat=game.players[copyId];
        const rows=(group?players[copyId]:stored?.periods)||{};
        for(const period of statPeriods)rows[period]=addStats(rows[period],stat);
        if(group)players[copyId]=rows;
        else tx.set(path,{id:copyId,player:copy.player,periods:rows});
        for(const board of leagueStats)board[copyId]={player:copy.player,stats:addStats(board[copyId]?.stats,stat)};
      }
      if(group)tx.set(path,{group,year,players});
    }
    for(const [i,{path,period}] of periods.entries()){
      tx.set(path,{id:path.split('/')[1],owner:id,level:game.level,period,players:leagueStats[i]});
    }
    if(official){
      const rival=game.teams[1-side], key=idFor(id,rival.id), path=rivalPath(id,rival.id), prev=await tx.get(path);
      const lastPlayoffLoss=!won&&game.bracket==='title'?{id:game.id,week:game.season}:prev?.lastPlayoffLoss;
      tx.set(path,{id:key,owner:id,rival:rival.id,name:rival.city+' '+rival.name,games:(prev?.games||0)+1,
        wins:(prev?.wins||0)+Number(won),losses:(prev?.losses||0)+Number(!won),lastGame:game.id,lastPlayoffLoss});
      transactionEntry(tx,team,payouts[game.level][won?0:1],'Official game',game.id,at);
    }
    tx.set(teamPath(id),team);
  }
  async playOfficial(fixture){
    const at=fixture.scheduled;
    const snapshot=await this.repo.transaction(async tx=>{
      const current=await tx.get(schedulePath(fixture.id));
      if(current.status==='final')return null;
      const existing=await tx.get('snapshots/'+fixture.id);
      if(existing)return existing;
      const [home,away]=await Promise.all(current.participants.map(id=>tx.get(teamPath(id))));
      const input=[gameInput(home,at),gameInput(away,at)];
      if(home.npc)input[0].plan=npcPlan(home,away.recentTendencies);
      if(away.npc)input[1].plan=npcPlan(away,home.recentTendencies);
      const snapshot={id:fixture.id,input,seed:this.seed(fixture.id),engine:ENGINE_VERSION,lockedAt:at};
      tx.set('snapshots/'+fixture.id,snapshot);
      return snapshot;
    });
    if(!snapshot)return;
    const result=simulateGame(...snapshot.input,snapshot.seed,{weather:random(snapshot.seed+'weather')()});
    await this.repo.transaction(async tx=>{
      const current=await tx.get(schedulePath(fixture.id));
      if(current.status==='final')return;
      result.id=fixture.id;result.season=fixture.season;result.level=fixture.level;result.bracket=fixture.bracket;
      this.writeReport(tx,result,{type:'official',at,participants:fixture.participants,bracket:fixture.bracket});
      tx.set(schedulePath(fixture.id),{...current,status:'final',score:result.score,winner:result.teams[result.winner].id});
      await this.matchStats(fixture.home,'official',result,at,tx);
      await this.matchStats(fixture.away,'official',result,at,tx);
    });
  }
  writeReport(tx,result,meta){
    const {events,quarters,...rest}=result;
    tx.set('reports/'+result.id,{...rest,quarters:{home:quarters[0],away:quarters[1]},...meta,chunkCount:Math.ceil(events.length/35)});
    for(let pos=0;pos<events.length;pos+=35){
      const index=pos/35;
      tx.set('eventChunks/'+result.id+'_'+index,{id:result.id+'_'+index,game:result.id,index,events:events.slice(pos,pos+35)});
    }
  }
  async report(uid,id){
    requireGame(idValid(id),'Invalid game ID.');
    const game=await this.repo.get('reports/'+id);
    requireGame(game&&(game.type==='official'||game.participants.includes(uid)),'Game report not available.','not-found');
    const [chunks,snap]=await Promise.all([
      this.repo.query('eventChunks',[['game','==',id]],[['index','asc']],30),this.repo.get('snapshots/'+id)
    ]);
    const names=Object.fromEntries((snap?.input||[]).flatMap(t=>t.roster.map(c=>[c.id,c.name])));
    return {...game,names,events:chunks.flatMap(c=>c.events)};
  }
  async finishRound(state,round){
    const all=await this.repo.query('fixtures',[['season','==',state.week],['level','==',state.level]],[['id','asc']],1600);
    const games=all.filter(g=>g.round===round);
    requireGame(games.length&&games.every(g=>g.status==='final'),'Some games still need processing.');
    let seeds=state.seeds;
    if(round<4){
      const rows=standings(state.ids,all);
      if(round===3)seeds=rows.map(r=>r.id);
      await this.repo.transaction(async tx=>tx.set('standings/'+state.id,{id:state.id,week:state.week,level:state.level,rows}));
    }
    const current={...state,seeds,round,complete:round===6};
    if(round>=3&&round<=5)for(const game of nextBracket({...current,games:all},state.level,round+1))await this.putFixture(game);
    if(round===6)current.placements=placements(seeds,all,state.level);
    await this.repo.transaction(async tx=>{
      const a=await tx.get('seasonLeagues/'+state.id);
      if(a.round<round)tx.set('seasonLeagues/'+state.id,current);
    });
  }
  async transition(week,at){
    const states=await Promise.all(leagues.map((_,i)=>this.repo.get('seasonLeagues/'+week+'_'+i)));
    if(!states.every(s=>s?.complete))return;
    const results=states.flatMap(s=>s.placements);
    const orders=Array.from({length:5},()=>[]);
    // Movements use an atomic membership epoch. Reward processing uses one transaction per team.
    for(const place of results){
      const club=await this.repo.transaction(async tx=>{
        const key=idFor(week,place.id), marker='outcomes/'+key;
        const previous=await tx.get(marker);
        if(previous?.draftClub)return previous.draftClub;
        const t=await tx.get(teamPath(place.id));
        const draftClub={id:t.id,npc:t.npc,name:t.city+' '+t.name,place:place.place};
        if(previous){
          tx.set(marker,{...previous,draftClub});
          if(!t.npc){t.latestDraft=week+'_'+place.level;tx.set(teamPath(t.id),t);}
          return draftClub;
        }
        tx.set(marker,{...place,id:key,owner:t.id,week,npc:t.npc,at,draftClub});
        if(!t.npc){
          t.latestDraft=week+'_'+place.level;
          if(place.place===1&&!t.firstTitle)t.firstTitle={week,level:place.level};
          if(place.next>place.level&&!t.firstPromotion)t.firstPromotion={week,level:place.next};
        }else await this.npcOffseason(tx,t,week,at);
        tx.set(teamPath(t.id),t);
        return draftClub;
      });
      orders[place.level].push(club);
    }
    const draftIds=orders.flatMap((order,level)=>order.length?[week+'_'+level]:[]);
    const closesAt=weekSlots(dayOffset(week,7))[0]-3600000;
    for(const [level,order] of orders.entries()){
      if(!order.length)continue;
      const id=week+'_'+level;
      await this.repo.transaction(async tx=>{
        if(await tx.get(draftPath(id)))return;
        const board=createDraft(id,week,level,order.sort((a,b)=>a.place-b.place),this.now(),closesAt,this.seed('draft:'+id));
        tx.set(draftPath(id),board);
      });
    }
    const upper=results.filter(p=>p.level!==p.next);
    await this.repo.transaction(async tx=>{
      const current=await tx.get('control/season');
      if(current?.week!==week||current.complete)return;
      const queued=await tx.get('control/activeDrafts');
      for(const row of upper){
        const team=await tx.get(teamPath(row.id));
        team.level=row.next;
        tx.set(teamPath(team.id),team);
      }
      tx.set('control/season',{...current,complete:true,endedAt:at});
      tx.set('control/activeDrafts',{ids:[...new Set([...(queued?.ids||[]),...draftIds])]});
    });
  }
  progressDraft(tx,board,at,manual=null){
    const open=new Set(board.pool), initially=board.picks.length;
    for(const pick of board.picks)open.delete(pick.player);
    for(let step=0;step<100;step++){
      const club=draftTurnFor(board);
      if(!club)break;
      const choosing=step===0&&manual!==null;
      if(!choosing&&!club.npc&&at<board.turnUntil)break;
      const index=board.picks.length;
      const queued=board.queues[club.id]?.find(player=>open.has(player));
      const fallback=club.npc?[...open].slice(0,8):[[...open][0]];
      const player=choosing?manual:queued??fallback[Math.floor(random(this.seed(board.id+':'+index))()*fallback.length)];
      const pickedAt=choosing?at:club.npc?board.turnSince:board.turnUntil;
      const copy=club.npc?null:'draft_'+board.id+'_'+index;
      const kind=choosing?'manual':club.npc?'npc':queued!==undefined?'queue':'auto';
      board.picks.push({club:club.id,player,kind,copy,at:pickedAt});
      open.delete(player);
      if(copy)awardReserve(tx,club.id,copy,player,pickedAt,leagues[board.level]+' draft · '+board.week);
      board.turnSince=pickedAt;
      board.turnUntil=Math.min(pickedAt+draftTurn,board.closesAt);
    }
    if(board.picks.length!==initially)tx.set(draftPath(board.id),board);
    return board;
  }
  async advanceDraft(id,at){
    const board=await this.repo.get(draftPath(id));
    const club=board&&draftTurnFor(board);
    if(!club||!club.npc&&at<board.turnUntil)return board;
    return this.repo.transaction(async tx=>this.progressDraft(tx,await tx.get(draftPath(id)),at));
  }
  async managerDraft(uid){
    const team=await this.team(uid);
    return team&&!team.npc?team.latestDraft:null;
  }
  async draft(uid){
    const id=await this.managerDraft(uid);
    const board=id&&await this.advanceDraft(id,this.now());
    return board?draftView(board,uid):null;
  }
  async draftQueue(uid,{players,board:asked}){
    const id=await this.managerDraft(uid);
    requireGame(id&&id===asked,'This draft board is no longer current.');
    requireGame(Array.isArray(players)&&players.length<=draftQueueLimit&&new Set(players).size===players.length&&players.every(Number.isInteger),
      'Save up to '+draftQueueLimit+' different players in your draft queue.','invalid-argument');
    return this.repo.transaction(async tx=>{
      const board=await tx.get(draftPath(id));
      requireGame(board&&draftTurnFor(board)&&this.now()<board.closesAt,'This draft is complete.');
      const remaining=draftView(board,uid).open;
      requireGame(players.every(player=>remaining.includes(player)),'A player on your list was already picked. Refresh the board.');
      board.queues[uid]=players;
      tx.set(draftPath(id),board);
      return draftView(board,uid);
    });
  }
  async draftPick(uid,{board:asked,turn,player}){
    requireGame(Number.isInteger(player)&&Number.isInteger(turn)&&turn>=0,'Choose a player from the draft board.','invalid-argument');
    const id=await this.managerDraft(uid);
    requireGame(id&&id===asked,'This draft board is no longer current.');
    const at=this.now();
    await this.advanceDraft(id,at);
    return this.repo.transaction(async tx=>{
      const board=await tx.get(draftPath(id));
      const previous=board?.picks[turn];
      if(previous?.club===uid&&previous.player===player)return draftView(board,uid);
      requireGame(board&&board.picks.length===turn&&draftTurnFor(board)?.id===uid&&at<board.turnUntil,
        'That pick is no longer on your clock. Refresh the draft board.');
      requireGame(board.pool.includes(player)&&!board.picks.some(p=>p.player===player),'That player has already been picked.');
      return draftView(this.progressDraft(tx,board,at,player),uid);
    });
  }
  async advanceDrafts(at){
    const pending=(await this.repo.get('control/activeDrafts'))?.ids||[];
    if(!pending.length)return;
    const completed=[];
    for(const id of pending){
      const board=await this.advanceDraft(id,at);
      if(!board||!draftTurnFor(board))completed.push(id);
    }
    if(completed.length)await this.repo.transaction(async tx=>{
      const current=await tx.get('control/activeDrafts');
      tx.set('control/activeDrafts',{ids:(current?.ids||[]).filter(id=>!completed.includes(id))});
    });
  }
  async npcOffseason(tx,t,week,at){
    const rng=random(this.seed('npc:'+week+'_'+t.id));
    const activeIds=new Set(t.active.map(p=>p.player));
    let changed=false;
    const turnover=.55+(t.management==='Rebuilder'?.2:0);
    if(rng()<turnover){
      const candidate=t.active.filter(c=>!c.training&&at-c.acquiredAt>21*86400000).sort((a,b)=>(b.acquiredAt===a.acquiredAt?0:a.acquiredAt-b.acquiredAt)||copyRating(b)-copyRating(a))[Math.floor(rng()*10)];
      if(candidate){
        const position=identity(candidate.player).position;
        const rating=copyRating(candidate);
        let player=null;
        const tier=rating>=80?(rng()<.50?3:2):rating>=67?(rng()<.35?2:1):rng()<.11?1:0;
        for(let n=0;n<100;n++){
          const roll=fromTier(rng,tier), value=identity(roll);
          if(!activeIds.has(roll)&&value.position===position){player=roll;break;}
        }
        if(player!==null){
          const prospect={id:t.id+'_scout_'+week,player,owner:t.id,active:true,skills:{},trained:0,training:null,acquiredAt:at,source:'NPC recruiting'};
          const fee=values[identity(player).tier];
          if(t.balance>=fee){
            transactionEntry(tx,t,-fee,'NPC recruiting',prospect.id,at);
            t.active=t.active.map(c=>c.id===candidate.id?prospect:c);
            this.list(tx,t,{...candidate,active:false},values[identity(candidate.player).tier]*2+copyRating(candidate)*6,candidate.id+'_turn_'+week,at);
            changed=true;
          }
        }
      }
    }
    if(changed){t.depth=recommended(t.active,true);updateRatings(t);}
    t.trainingIds ||= [];
    if(t.trainingIds.length===0&&rng()<(t.management==='Talent developer'?.85:.34)){
      const copy=t.active.find(c=>!c.training&&identity(c.player).tier>=1);
      const attribute=copy&&(identity(copy.player).position==='QB'?'shortAccuracy':'stamina');
      const terms=copy&&trainingTerms(combinedStats(copy)[attribute]);
      if(terms&&t.balance>terms.cost*3){
        const training={id:copy.id,owner:t.id,attribute,start:at,end:at+terms.hours*3600000,cost:terms.cost};
        copy.training=training;t.trainingIds.push(copy.id);
        tx.set('training/'+copy.id,training);
        transactionEntry(tx,t,-terms.cost,'NPC training',week+'_training',at);
      }
    }
  }
  async npcMarket(week,at){
    const teams=(await this.allTeams()).filter(t=>t.npc);
    const stock=await this.repo.query('listings',[['status','==','open']],[['at','desc']],140);
    for(const original of teams){
      const rng=random(this.seed('recruit:'+week+':'+original.id));
      if(rng()>(original.management==='Big spender'?.5:.23))continue;
      const key='recruit_'+week+'_'+original.id;
      const listing=stock.find(l=>l.seller!==original.id&&l.expires>at&&l.price<original.balance*.15&&
        !original.active.some(c=>c.player===l.player)&&original.active.some(c=>!c.training&&identity(c.player).position===l.position&&copyRating(c)+4<l.rating));
      if(!listing)continue;
      try{await this.repo.transaction(async tx=>{
        if(await tx.get('receipts/'+key))return;
        const buyer=await tx.get(teamPath(original.id));
        await this.buyTx(tx,buyer,listing.id,at,key);
        const purchased=await tx.get(reservePath(listing.copy));
        const replaced=buyer.active.filter(c=>!c.training&&identity(c.player).position===listing.position).sort((a,b)=>copyRating(a)-copyRating(b))[0];
        if(replaced&&!buyer.active.some(c=>c.player===purchased.player)&&copyRating(replaced)+4<copyRating(purchased)){
          buyer.active=buyer.active.map(c=>c.id===replaced.id?{...purchased,active:true}:c);
          tx.delete(reservePath(purchased.id));
          this.list(tx,buyer,{...replaced,active:false},values[identity(replaced.player).tier]+copyRating(replaced)*4,replaced.id+'_'+key,at);
          buyer.depth=recommended(buyer.active,true);updateRatings(buyer);
        }
        tx.set(teamPath(buyer.id),buyer);
        tx.set('receipts/'+key,{id:key,at,result:{id:listing.id}});
      });}catch(e){if(!(e instanceof GameError))throw e;}
    }
  }
  async tick(at=this.now(), deadline=at+390000){
    const currentWeek=weekKey(at);
    let control=await this.repo.get('control/season');
    const leagueDue=!control||(control.complete?control.week<currentWeek:weekSlots(control.week)[control.nextRound??0]<=at);
    if(!leagueDue){
      const [drafts,training,pending,expired,barrier]=await Promise.all([
        this.repo.get('control/activeDrafts'),
        this.repo.query('training',[['end','<=',at]],[['end','asc']],1),
        this.repo.query('snapshots',[['type','==','exhibition'],['status','==','pending']],[],1),
        this.repo.query('listings',[['status','==','open'],['expires','<=',at]],[['expires','asc']],1),
        control.complete?this.repo.get('control/barrier'):null
      ]);
      if(!training.length&&!pending.length&&!expired.length&&barrier?.done!==false){
        const boards=await Promise.all((drafts?.ids||[]).map(id=>this.repo.get(draftPath(id))));
        const draftDue=boards.some(board=>{
          const club=board&&draftTurnFor(board);
          return !club||club.npc||at>=board.turnUntil;
        });
        if(!draftDue)return {status:'complete',week:control.week};
      }
    }
    const token=randomUUID();
    const claimed=await this.repo.transaction(async tx=>{
      const hold=await tx.get('control/tick');
      if(hold&&hold.until>this.now())return false;
      tx.set('control/tick',{token,until:this.now()+450000});
      return true;
    });
    if(!claimed)return {status:'busy'};
    try{
      await this.advanceDrafts(at);
      control=await this.repo.get('control/season');
      if(!control){
        let launch=await this.repo.get('control/launch');
        if(!launch){
          launch={week:at<weekSlots(currentWeek)[0]?currentWeek:dayOffset(currentWeek,7)};
          await this.repo.transaction(async tx=>tx.set('control/launch',launch));
        }
        if(launch.week<=currentWeek){
          await this.openSeason(at,launch.week);
          control=await this.repo.get('control/season');
        }
        else {await this.bootstrapTeams(at);return {status:'waiting',week:launch.week};}
      }
      else if(control.complete&&control.week<currentWeek&&(await this.repo.get('control/barrier'))?.done!==false){
        await this.openSeason(at,dayOffset(control.week,7));
        control=await this.repo.get('control/season');
      }
      const week=control.week, slots=weekSlots(week);
      if(!control.complete&&week<=currentWeek){
        for(let round=control.nextRound??0;round<slots.length&&slots[round]<=at;round++){
          const kickoff=slots[round];
          await this.finishDueTraining(kickoff);
          for(let level=0;level<5;level++){
            const state=await this.repo.get('seasonLeagues/'+week+'_'+level);
            if(state.round>=round)continue;
            while(true){
              if(this.now()>deadline)return {status:'continuation'};
              const jobs=await this.repo.query('fixtures',[['season','==',week],['level','==',level],['round','==',round],['status','==','scheduled']],[],10);
              if(!jobs.length)break;
              for(let i=0;i<jobs.length;i+=3)await Promise.all(jobs.slice(i,i+3).map(g=>this.playOfficial(g)));
            }
            await this.finishRound(state,round);
          }
          if(round<slots.length-1){
            // A crash before this checkpoint is safe: completed leagues are skipped on retry.
            await this.repo.transaction(async tx=>{
              const state=await tx.get('control/season');
              if(state?.week===week&&!state.complete&&(state.nextRound??0)<=round){
                tx.set('control/season',{...state,nextRound:round+1});
              }
            });
          }else{
            await this.repo.transaction(async tx=>tx.set('control/barrier',{until:this.now()+450000,done:false}));
            await this.transition(week,kickoff);
            await this.advanceDrafts(at);
            control=await this.repo.get('control/season');
          }
        }
      }
      const barrier=await this.repo.get('control/barrier');
      if(barrier&&!barrier.done&&control.complete){
        await this.npcMarket(control.week,weekSlots(control.week)[6]);
        await this.repo.transaction(async tx=>tx.set('control/barrier',{until:0,done:true}));
      }
      await this.finishDueTraining(at);
      const pending=await this.repo.query('snapshots',[['type','==','exhibition'],['status','==','pending']],[],20);
      for(const snapshot of pending)await this.finishExhibition(snapshot);
      const expired=await this.repo.query('listings',[['status','==','open'],['expires','<=',at]],[['expires','asc']],300);
      for(let i=0;i<expired.length;i+=12)await Promise.all(expired.slice(i,i+12).map(row=>this.expire(row,at)));
      return {status:'complete',week};
    } finally {
      await this.repo.transaction(async tx=>{
        if((await tx.get('control/tick'))?.token===token)tx.delete('control/tick');
      });
    }
  }
  async finishDueTraining(at){
    for(;;){
      const due=await this.repo.query('training',[['end','<=',at]],[['end','asc']],120);
      for(let i=0;i<due.length;i+=10)await Promise.all(due.slice(i,i+10).map(t=>this.completeTraining(t,at)));
      if(due.length<120)return;
    }
  }
  async exhibitions(uid){
    const [reports,incoming,outgoing,daily,team]=await Promise.all([
      this.repo.query('reports',[['participants','array-contains',uid],['type','==','exhibition']],[['at','desc']],20),
      this.repo.query('challenges',[['target','==',uid]],[['at','desc']],15),
      this.repo.query('challenges',[['source','==',uid]],[['at','desc']],15),
      this.repo.get('allowances/'+uid),this.team(uid)
    ]);
    return {reports:reports.map(({id,teams,at,score,paid})=>({id,teams,at,score,paid})),incoming,outgoing,used:daily?.day===centralDay(this.now())?daily.used:0,
      limit:paidExhibitionLimit,rewards:exhibitionRewards(team?.level)};
  }
  async challenge(uid,target,nonce){
    requireGame(idValid(target)&&idValid(nonce)&&uid!==target,'Choose another human franchise.');
    return this.repo.transaction(async tx=>{
      const at=this.now(),key=idFor(uid,nonce),path='challenges/'+key;
      const previous=await tx.get(path);
      if(previous)return previous;
      const a=await tx.get(teamPath(uid)),b=await tx.get(teamPath(target));
      requireGame(a&&!a.npc&&b&&!b.npc,'Both managers need active human franchises.');
      const pairPath='control/challenge_'+idFor(uid,target);
      const pair=await tx.get(pairPath);
      const open=pair?await tx.get('challenges/'+pair.latest):
        (await tx.query('challenges',[['source','==',uid],['target','==',target],['status','==','pending']],[],1))[0];
      requireGame(open?.status!=='pending','A challenge is already waiting for that franchise.');
      const row={id:key,source:uid,target,status:'pending',at,sourceName:a.city+' '+a.name,targetName:b.city+' '+b.name};
      tx.set(path,row);
      tx.set(pairPath,{latest:key});
      return row;
    });
  }
  async exhibition(uid,{mode='practice',challenge=null,nonce}){
    requireGame(idValid(nonce)&&['paid','practice','accept','decline'].includes(mode),'Choose an exhibition mode.');
    const at=this.now(),day=centralDay(at);
    const key=mode==='accept'?'x_challenge_'+challenge:'x_'+idFor(uid,nonce);
    requireGame(idValid(key),'Invalid game identifier.');
    let search, searchRating;
    const snapshot=await this.repo.transaction(async tx=>{
      let old=await tx.get('snapshots/'+key);
      if(old){
        requireGame(old.owner===uid,'Exhibition not available.','not-found');
        return old;
      }
      const player=await tx.get(teamPath(uid));
      requireGame(player&&!player.npc,'Create a franchise first.');
      await this.gate(tx,uid,at);
      let opponent;
      if(mode==='accept'||mode==='decline'){
        requireGame(idValid(challenge),'Invalid challenge.');
        const row=await tx.get('challenges/'+challenge);
        requireGame(row?.target===uid&&row.status==='pending','The challenge is no longer pending.');
        if(mode==='decline'){
          tx.set('challenges/'+challenge,{...row,status:'declined',closed:at});
          return null;
        }
        opponent=await tx.get(teamPath(row.source));
        tx.set('challenges/'+challenge,{...row,status:'accepted',closed:at,game:key});
      }else{
        const saved=mode==='paid'?await tx.get('allowances/'+uid):null;
        const allowance=saved?.day===day?saved:{id:uid,day,used:0};
        requireGame(mode!=='paid'||allowance.used<paidExhibitionLimit,`All ${paidExhibitionLimit} paid exhibitions for today have been used.`);
        if(!search||searchRating!==player.ratings.overall){
          searchRating=player.ratings.overall;
          search=this.exhibitionOpponents(player,mode==='practice');
        }
        const local=await search;
        requireGame(local.length,'Matchmaking opens when the league is online.');
        if(mode==='paid'){
          const paidSeed=this.seed(day+':paid:'+uid+':'+allowance.used);
          opponent=await tx.get(teamPath(local[Math.floor(random(paidSeed)()*local.length)].id));
          allowance.used++;
          tx.set('allowances/'+uid,allowance);
        }else opponent=await tx.get(teamPath(local[Math.floor(random(this.seed(key))()*local.length)].id));
      }
      await this.gate(tx,opponent.id,at);
      const input=[gameInput(player,at,true),gameInput(opponent,at,true)];
      old={id:key,seed:this.seed(key),input,engine:ENGINE_VERSION,lockedAt:at,owner:uid,paid:mode==='paid',...(mode==='paid'?{rewards:exhibitionRewards(player.level)}:{}),type:'exhibition',status:'pending'};
      tx.set('snapshots/'+key,old);
      return old;
    });
    if(!snapshot)return {declined:true};
    return this.finishExhibition(snapshot);
  }
  async finishExhibition(snapshot) {
    const key=snapshot.id,at=snapshot.lockedAt;
    const existing=await this.repo.get('reports/'+key);
    if(existing)return {id:key,score:existing.score,paid:existing.paid};
    const result=simulateGame(...snapshot.input,snapshot.seed);
    result.id=key;result.season=null;result.level=null;
    return this.repo.transaction(async tx=>{
      const existing=await tx.get('reports/'+key);
      if(existing)return {id:key,score:existing.score,paid:existing.paid};
      const participants=result.teams.map(t=>t.id);
      this.writeReport(tx,result,{type:'exhibition',at,participants,paid:snapshot.paid,bracket:'exhibition'});
      tx.set('snapshots/'+key,{...snapshot,status:'complete'});
      for(const id of participants)await this.matchStats(id,'exhibition',result,at,tx);
      if(snapshot.paid){
        const team=await tx.get(teamPath(snapshot.owner));
        const win=participants[result.winner]===team.id;
        // Preserve the quoted reward on retries, including games started on the prior release.
        const {win:winPay,loss:lossPay}=snapshot.rewards||exhibitionRewards(0);
        transactionEntry(tx,team,win?winPay:lossPay,'Daily exhibition',key,at);
        tx.set(teamPath(team.id),team);
      }
      return {id:key,score:result.score,paid:snapshot.paid};
    });
  }
  async scouting(id){
    const team=await this.team(id);
    requireGame(team,'That franchise does not exist.','not-found');
    const recent=team.recentTendencies||[],sample=recent.length;
    const [control,fixtures]=await Promise.all([
      this.repo.get('control/season'),
      this.repo.query('fixtures',[['participants','array-contains',id],['status','==','final']],[['scheduled','desc']],8)
    ]);
    const standings=control&&await this.repo.get('standings/'+control.week+'_'+team.level);
    const availableRoster=team.active.filter(c=>available(c,this.now())).map(({id,player,skills,trained})=>({id,player,skills,trained}));
    const board=control&&await this.repo.get('leaderBoards/'+idFor(id,control.week));
    const production=Object.values(board?.players||{});
    const opponents=(await Promise.all([...new Set(fixtures.flatMap(g=>g.participants))].map(challenger=>this.team(challenger)))).filter(Boolean).map(publicTeam);
    return {team:publicTeam(team),record:team.record||{wins:0,losses:0},sample,recent,fixtures,opponents,production,
      standing:standings?.rows.find(r=>r.id===id)||null,roster:availableRoster};
  }
  async league(level,week){
    requireGame(Number.isInteger(level)&&level>=0&&level<5,'Choose a league.');
    const control=await this.repo.get('control/season');
    const selected=week||control?.week;
    if(!selected)return {level,week:null,fixtures:[],rows:[],teams:[],history:[],placements:[]};
    requireGame(/^\d{4}-\d\d-\d\d$/.test(selected),'Choose a season.');
    const [board,state,games,history]=await Promise.all([
      this.repo.get('standings/'+selected+'_'+level),this.repo.get('seasonLeagues/'+selected+'_'+level),
      this.repo.query('fixtures',[['season','==',selected],['level','==',level]],[['id','asc']],1600),
      this.repo.query('seasonLeagues',[['level','==',level],['complete','==',true]],[['week','desc']],52)
    ]);
    const teams=(await Promise.all((state?.ids||[]).map(id=>this.team(id)))).filter(Boolean).map(publicTeam);
    return {level,week:selected,rows:board?.rows||[],fixtures:games,placements:state?.placements||[],teams,
      history:history.map(s=>({week:s.week,champion:s.placements?.[0]?.id})),number:state?.number||control.number};
  }
  async profile(uid,copyId){
    requireGame(idValid(copyId),'Invalid player.');
    const team=await this.team(uid);
    const copy=team?.active.find(c=>c.id===copyId)||await this.repo.get(reservePath(copyId));
    requireGame(copy?.owner===uid,'This player is not in your collection.','not-found');
    const group=copyStatsGroup(copyId);
    const [stats,years,training,history]=await Promise.all([
      this.repo.get('playerStats/'+copyId),
      group?this.repo.query('statGroups',[['group','==',group]],[],300):[],
      this.repo.query('trainingHistory',[['player','==',copyId]],[['at','desc']],100),
      this.repo.query('transfers',[['copy','==',copyId]],[['at','desc']],100)
    ]);
    const totals={...stats?.periods};
    for(const {players} of years){
      for(const [period,stats] of Object.entries(players[copyId]||{}))totals[period]=addStats(totals[period],stats);
    }
    return {copy,stats:Object.entries(totals).sort(([a],[b])=>b.localeCompare(a)).map(([period,stats])=>({period,stats})),training,history};
  }
  async rememberSale(tx,team,player){
    if(team.npc)return;
    const path=collectionPath(team.id), log=await tx.get(path);
    if(departedPlayers(log).has(player))return;
    tx.set(path,{...log,departed:departedPlayers(log,[player]).bits});
  }
  async collection(uid){
    const [team,log]=await Promise.all([this.team(uid),this.repo.get(collectionPath(uid))]);
    requireGame(team&&!team.npc,'Create a franchise first.');
    const owned=new Set(team.active.map(copy=>copy.player));
    const collect=async (collection,field,direction,visit)=>{
      for(let after=null;;){
        const rows=await this.repo.query(collection,[['owner','==',uid]],[[field,direction]],100,after);
        for(const row of rows)visit(row);
        if(rows.length<100)return;
        after=[rows.at(-1)[field]];
      }
    };
    const backfill=async()=>{
      if(log?.imported)return log;
      const names=new Set();
      await collect('ledger','at','desc',event=>{
        if(['Guaranteed sale','Market sale'].includes(event.kind))names.add(event.detail);
      });
      const added=[];
      if(names.size)for(let id=0;id<catalogSize;id++)if(names.has(identityName(id)))added.push(id);
      return this.repo.transaction(async tx=>{
        const path=collectionPath(uid), current=await tx.get(path);
        if(current?.imported)return current;
        const recovered={departed:departedPlayers(current,added).bits,imported:true};
        tx.set(path,recovered);
        return recovered;
      });
    };
    const [,history]=await Promise.all([collect('players','id','asc',copy=>owned.add(copy.player)),backfill()]);
    const found=new Set(owned);
    const departed=departedPlayers(history);
    for(let id=0;id<catalogSize;id++)if(departed.has(id))found.add(id);
    return {owned:[...owned],found:[...found]};
  }
  async history(uid){
    const [results,ledger,headToHead]=await Promise.all([
      this.repo.query('outcomes',[['owner','==',uid]],[['week','desc']],104),
      this.repo.query('ledger',[['owner','==',uid]],[['at','desc']],50),
      this.repo.query('rivalries',[['owner','==',uid]],[['games','desc']],40)
    ]);
    return {results,ledger,headToHead};
  }
  async leaders(uid,p={}){
    const categories=['passYards','rushYards','receiveYards','tackles','sacks','interceptions'];
    const category=categories.includes(p.category)?p.category:categories[0];
    const season=await this.repo.get('control/season');
    const period=p.allTime?'all-time':p.week||season?.week;
    if(!period)return {rows:[],period:null,category};
    requireGame(p.allTime||/^\d{4}-\d\d-\d\d$/.test(period),'Choose a valid season.');
    const level=clamp(Number(p.level)||0,0,4);
    const filters=[['period','==',period],p.team?['owner','==',uid]:['level','==',level]];
    const totals=new Map();
    for(let after=null;;){
      const boards=await this.repo.query('leaderBoards',filters,[['id','asc']],120,after);
      for(const board of boards)for(const [copy,row] of Object.entries(board.players)){
        const key=idFor(board.owner,copy), prior=totals.get(key);
        totals.set(key,{copy,owner:board.owner,player:row.player,[category]:(prior?.[category]||0)+(row.stats[category]||0)});
      }
      if(boards.length<120)break;
      after=[boards.at(-1).id];
    }
    return {rows:[...totals.values()].filter(r=>r[category]>0).sort((a,b)=>b[category]-a[category]).slice(0,40),period,category};
  }

  async clubs(){
    return (await this.allTeams(true)).map(publicTeam);
  }
}
