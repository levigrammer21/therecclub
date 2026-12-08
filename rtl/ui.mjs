import {RTL_API} from './backend-config.mjs';
import {VERSION,rarities,amounts,catalogSize,positions,groups,attributes,identity,identityName,combinedStats,attributeName,copyRating,values,packOdds} from './catalog.mjs?v=1.2.3';
import {depthUnits,roles,roleLabels,roleRating,starterConflict,PLAN_GROUPS,DEFAULT_PLAN,passDepths,passMix,counters,available} from './engine.mjs?v=1.2.2';
import {leagues,roundName,trainingTerms,upgradeCost,ZONE} from './league.mjs';
import {emblem,logoNames,portrait} from './art.mjs';
import {fieldPosition,gameClock,gamePeriod,gameTimeline,replayPlays,roleFits} from './gameday.mjs?v=1.2.2';
import {packPrices,draftRounds,draftQueueLimit} from './draft.mjs?v=1.2.0';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Number(n||0).toLocaleString('en-US');
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—';
const ct=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const date=value=>value?ct.format(value):'—';
const rname=key=>roleLabels[key]||key;
const btn=(name,action,value='',style='',disabled=false)=>`<button type="button" class="rtl-b ${style}" data-action="${action}" data-value="${esc(value)}" ${disabled?'disabled':''}>${name}</button>`;
const opt=(v,l,s)=>`<option value="${esc(v)}" ${String(v)===String(s)?'selected':''}>${esc(l)}</option>`;
const field=(label,body)=>`<label class="rtl-field">${label}${body}</label>`;
const select=(name,candidates,value,attrs='')=>`<select name="${name}" ${attrs}>${candidates.map(c=>Array.isArray(c)?opt(...c,value):opt(c,c,value)).join('')}</select>`;
const input=(name,type='text',value='',rest='')=>`<input name="${name}" type="${type}" value="${esc(value)}" ${rest}>`;
const panel=(body,style='')=>`<section class="rtl-panel ${style}">${body}</section>`;
const head=(title,copy='',action='')=>`<header class="rtl-page-head"><div><h2>${title}</h2>${copy?`<p class="rtl-muted">${copy}</p>`:''}</div>${action}</header>`;
const empty=(title,copy='')=>panel(`<h3>${title}</h3>${copy?`<p class="rtl-muted">${copy}</p>`:''}`,'flat');
const submit=title=>`<button class="rtl-b primary" type="submit">${title}</button>`;
const chip=(name,action,value,current)=>btn(name,action,value,current===value?'selected':'ghost');
const table=(columns,rows)=>`<table><thead><tr>${columns.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(item=>'<td>'+item+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
const tile=(title,copy,action='')=>`<div class="rtl-tile-row"><div><strong>${title}</strong><br><small>${copy}</small></div>${action}</div>`;
const kpi=(v,l)=>`<div class="rtl-kpi"><b>${v}</b><small>${l}</small></div>`;
const hero=(title,sub,copy,compact=false)=>`<section class="rtl-hero ${compact?'compact':''}"><div><p class="rtl-kicker">${title}</p><h1>${sub}</h1><p>${copy}</p></div></section>`;
const teamLabel=t=>t?esc(t.city+' '+t.name):'TBD';
const cleanName=t=>teamLabel(t);
const statLabel={passYards:'Passing yards',rushYards:'Rushing yards',receiveYards:'Receiving yards',tackles:'Solo tackles',sacks:'Sacks',interceptions:'Interceptions'};
const statName=k=>statLabel[k]||attributeName(k);
const packTitle=p=>p.kind==='welcome'?'Welcome pack':p.kind==='daily'?'Daily recruit':
  leagues[p.level]+(p.kind==='purchase'?' pack':' reward pack');
const trainingPageSize=8;
const modes=[['home','Office','home'],['roster','Roster','person'],['league','League','cup'],['exhibition','Play','flag'],['depth','Depth chart','list'],['plan','Game plan','book'],['market','Market','market'],['training','Training','bolt'],['packs','Packs','layers'],['collection','Collection log','book'],['draft','Draft room','layers'],['scouting','Scouting','eye'],['games','Game center','flag'],['statistics','Statistics','stats'],['history','Trophy room','cup'],['settings','Settings','settings']];
const seasonNumber=n=>Number(n).toLocaleString('en-US');
const planTips={
  outside:'More sweeps and outside zone. Lower settings send more runs between the tackles.',tempo:'Higher tempo uses less clock between plays and tires your players faster.',
  scramble:'Lets mobile quarterbacks escape pressure and keep the ball more often.',action:'Fake a handoff on more non-screen passes to test defenders’ play recognition.',
  screen:'Quick throws behind the line help against pressure and rely on yards after the catch.',spread:'More wide-receiver sets open space. Lower settings favor heavier sets.',
  targets:'Give your best receiving options more looks. Lower settings spread targets around.',workload:'Keep your lead back involved on more snaps instead of rotating often.',
  thirdPass:'Raise the pass lean on third downs. Down and distance also influence the call.',fourth:'Go for it more often when a punt or field goal is also an option.',
  redRun:'Lean on runs inside the opponent’s 20-yard line.',clock:'Manage the late-game clock more actively, including timeouts and spikes.',
  lead:'With a late lead, run more often and use more clock.',comeback:'When trailing late, pass more often and play faster.',
  runDefense:'Commit more resources against the run. That opens space for passes.',man:'Choose more man coverage. A setting of zero uses zone on every call.',
  blitz:'Send extra rushers for pressure, leaving fewer defenders in coverage.',aggression:'Play for more pressure and turnovers, with more exposure to big plays.',
  deepDefense:'Protect over the top and give receivers more room underneath.',subDefense:'Use nickel and dime more often to defend passing situations.',
  contain:'Hold the edges to keep scrambling quarterbacks in the pocket.',interior:'Focus more of the front on runs between the tackles.',
  thirdBlitz:'Adjust pressure calls on third down. The base blitz setting still matters.',redDefense:'Commit more to stopping the run inside your own 20.',
  protect:'When ahead late, prioritize stopping big plays.',prevent:'Concede shorter completions to protect against deep passes in late lead situations.',
  rbRotation:'Higher settings give rested backs more opportunities.',wrRotation:'Higher settings cycle receivers and tight ends more often.',
  lineRotation:'Give rested linemen more snaps. Lower settings favor continuity.',frontRotation:'Rotate defensive linemen and linebackers to keep them fresh.',
  backRotation:'Rotate defensive backs more as fatigue builds.'
};
const icons={
  home:'M3 10 12 3l9 7v10h-6v-6H9v6H3z',person:'M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM4 21v-2a8 5 0 0 1 16 0v2Z',
  cup:'M8 3h8v7a4 4 0 0 1-8 0Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v6m-5 1h10',
  flag:'M5 22V4m0 1h8l2 2h5v9h-7l-2-2H5',list:'M7 6h14M7 12h14M7 18h14M3 6h1m-1 6h1m-1 6h1',
  book:'M4 4h6l2 2 2-2h6v15h-6l-2 2-2-2H4zm8 2v15',market:'M3 10h18l-2-6H5Zm2 0v10h14V10m-9 10v-6h4v6',
  bolt:'m13 2-9 12h7l-1 8 10-12h-7z',layers:'m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5',
  eye:'M2 12q10-12 20 0Q12 24 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 1 0 6 0',stats:'M4 20h16M6 17v-4m6 4V8m6 9V4',
  settings:'M12 8a4 4 0 1 1 0 8 4 4 0 1 1 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  more:'M5 12h.2m6.8 0h.2m6.8 0h.2'
};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
function card(copy, colors, action='player', note=''){
  const p=identity(copy.player), tag=[copy.training?'In training':'',copy.listing?'Listed':'',copy.trained?'+'+copy.trained+' training':'',note].filter(Boolean).join(' · ');
  const tagName=action?'button':'article', actual=action?`type="button" data-action="${action}" data-value="${esc(copy.id)}"`:'';
  return `<${tagName} ${actual} class="rtl-card" data-tier="${p.tier}"><span class="rtl-number">${copyRating(copy)}<i>${p.position}</i></span>${emblem(p.signature||p.id%12,colors)}${portrait(p,colors)}<span class="rtl-rarity">${rarities[p.tier]}</span><strong>${esc(p.name)}</strong><small>${p.archetype}</small>${tag?`<span class="rtl-tag">${tag}</span>`:''}</${tagName}>`;
}
function teamForm(team,mode){
  const colors=team?.colors||['#254a60','#d7f878'];
  return `<form class="rtl-form" data-form="${mode}">
  <div class="rtl-grid">${field('Team name',input('name','text',team?.name,'required minlength="2" maxlength="26" autocomplete="off" placeholder="Night Hawks"'))}${field('City or location',input('city','text',team?.city,'required minlength="2" maxlength="26" autocomplete="off" placeholder="Stroud"'))}</div>
  <div class="rtl-grid three">${field('Abbreviation',input('abbreviation','text',team?.abbreviation,'required minlength="2" maxlength="4" placeholder="STH" autocapitalize="characters"'))}${field('Primary color',input('primary','color',colors[0]))}${field('Secondary color',input('secondary','color',colors[1]))}</div>
  <fieldset style="border:0;margin:0;padding:0"><legend>Team logo</legend><div class="rtl-logo-grid">${logoNames.map((name,i)=>`<label title="${name}"><input type="radio" name="logo" value="${i}" aria-label="${name}" ${(team?.logo??0)===i?'checked':''}><span data-logo="${i}">${emblem(i,colors)}</span></label>`).join('')}</div></fieldset>
  ${mode==='settings'?`<label class="rtl-check"><input name="motion" type="checkbox" ${team.preferences?.motion!==false?'checked':''}> Animate card reveals</label><label class="rtl-check"><input name="compact" type="checkbox" ${team.preferences?.compact?'checked':''}> Use compact player lists</label><label class="rtl-check"><input name="notifications" type="checkbox" ${team.preferences?.notifications!==false?'checked':''}> Show franchise alerts on the office screen</label>`:''}
  <div class="rtl-row">${submit(mode==='create'?'Found franchise':'Save franchise settings')}</div></form>`;
}
function resultRow(f,map={},id='',hidden=false){
  if(f.teams){map={...map,...Object.fromEntries(f.teams.map(t=>[t.id,t]))};f={...f,home:f.teams[0].id,away:f.teams[1].id};}
  const label=(key)=>map[key]?.abbreviation||map[key]?.name||key?.replace(/^npc-/,'Club ')||'TBD';
  const title=esc(label(f.away))+' @ '+esc(label(f.home));
  if(hidden)return tile(title,'Game complete · Score hidden',btn('Watch game','watch',f.id,'primary'));
  const summary=f.score?`${f.score[0]}–${f.score[1]}`:date(f.scheduled);
  const status=f.winner&&id?(f.winner===id?'Win · ':'Loss · '):'';
  return tile(title,status+summary+(f.bracket&&f.bracket!=='regular'?' · '+esc(f.bracket):''),f.score?btn('Report','report',f.id):'');
}
function eventDescription(e,n){
  const label=id=>esc(n[id]||((id||'').includes('emergency')?'Emergency squad player':'Player'));
  const actor=label(e.actor), target=label(e.target), yards=(e.yards>0?'+':'')+(e.yards||0)+' yd', late=e.timeout!==undefined?' · timeout':'';
  if(e.kind==='pass')return (e.interception?`${actor} intercepted by ${label(e.defender)}`:e.complete?`${actor} to ${target}, ${yards}`:`${actor} ${e.throwAway?'throws it away':'incomplete'+(e.target?' to '+target:'')}`)+(e.lost?' · fumble lost':'')+late;
  if(['run','scramble','kneel','sack'].includes(e.kind))return `${actor} · ${e.concept||e.kind}, ${yards}${e.lost?' · fumble lost':''}${late}`;
  if(e.kind==='field goal')return `${actor} · ${e.distance}-yard field goal ${e.made?'made':'missed'}`;
  if(e.kind==='penalty')return `${e.call} · ${e.yards} yards`;
  if(e.kind==='touchdown')return `${actor} · touchdown`;
  if(e.kind==='safety')return `${actor} · safety`;
  if(e.kind==='punt')return `${actor} · ${e.distance}-yard punt${e.touchback?' · touchback':e.fair?' · fair catch':' · '+yards+' return'}`;
  if(e.kind==='kickoff')return e.touchback?'Kickoff · touchback':`${label(e.returner)} returns the kickoff ${yards}`;
  if(e.kind==='onside')return 'Onside kick · '+(e.recovered?'recovered by kicking team':'recovered by receiving team');
  if(['extra-point','two-point','overtime try'].includes(e.kind))return `${actor} · ${e.kind} ${e.made?'good':'failed'}`;
  return e.kind==='downs'?'Turnover on downs':e.kind==='spike'?'Quarterback spikes the ball':esc(e.kind);
}
const matchup=(a,b,score=null)=>`<div class="rtl-scoreboard">${[a,b].map((t,i)=>`${i?score?`<div class="rtl-score">${score[0]} – ${score[1]}</div>`:'<div class="rtl-versus">VS</div>':''}<div>${emblem(t?.logo,t?.colors)}<strong>${t?esc(t.name):'TBD'}</strong><small>${t?esc(t.city):''}</small></div>`).join('')}</div>`;
const countdown=n=>`<time data-countdown="${n}" datetime="${new Date(n).toISOString()}">${date(n)}</time>`;
const countdownText=(n,now)=>{
  const min=Math.max(0,Math.ceil((n-now)/60000));
  if(!min)return 'Due now';
  const hours=Math.floor(min/60);
  return hours>=24?Math.floor(hours/24)+'d '+hours%24+'h':hours?hours+'h '+min%60+'m':min+'m';
};

export async function mountRTL(host,{store,active,go,call:override}){
  let data=null,page='home',selected=null,error='',disposed=false,working=false,info='',flashTimer=null,filter={},marketData=null,marketKey='',clockSkew=0;
  let rosterMode='active',depthMode='official',depthTab='offense',planMode='official',leagueLevel=null,leagueWeek='',leagueTab='standings',reportTab='summary',reportQuarter='all',reportSort='snaps',statistics={};
  let detail=null,clubs=[],catalogVisible=18,pack=null,compare=null,trainingId='',trainingAttribute='stamina',lastAction=null;
  const trainingFilter={name:'',position:'',group:''};
  let trainingLimit=trainingPageSize;
  let timeline=null, plays=[], replayIndex=-1, replayTimer=null, replaySpeed=1, seenGames=new Set(), seenOwner='', lastKickoffRefresh=0;
  let lineupRole='',lineupQuery='',lineupPool='active',lineupScroll=0,oddsLevel=null;
  let collectionData=null,collectionChoice=null,collectionLimit=24,collectionFilter={status:'found',tier:'',name:''};
  let draftPosition='',draftLimit=18,draftProspect=null,lastDraftRefresh=0;
  host.classList.add('rtl');
  function status(){
    const el=host.querySelector('.rtl-status');
    if(el)el.textContent=info;
  }
  function tell(msg){
    info=msg;status();
    clearTimeout(flashTimer);
    flashTimer=setTimeout(()=>{info='';status();},3600);
  }
  const getNow=()=>Date.now()+clockSkew;
  async function call(action,payload={},nonce){
    if(override)return override(action,payload,nonce);
    const user=store.auth?.currentUser;
    if(!user)throw Error('Sign in through The Rec Club to manage a football franchise.');
    const response=await fetch(RTL_API,{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
      body:JSON.stringify({data:{action,payload,nonce}}),signal:AbortSignal.timeout(45000)
    });
    const result=await response.json().catch(()=>{throw Error('The football server is temporarily unavailable. Your franchise is saved.');});
    if(result.error)throw Error(result.error.message||'The league could not process this request.');
    return result.result??result.data;
  }
  const names=()=>Object.fromEntries(clubs.map(t=>[t.id,t]));
  const allOwned=()=>[...data.team.active,...data.reserve];
  const own=id=>allOwned().find(c=>c.id===id);
  async function update(){
    data=await call('overview');
    clockSkew=(data.serverTime||Date.now())-Date.now();
    if(data.team&&seenOwner!==data.team.id){
      seenOwner=data.team.id;
      try{seenGames=new Set(JSON.parse(localStorage.getItem('rtl-seen-games:'+seenOwner))||[]);}
      catch{seenGames=new Set();}
    }
    if(data.opponents)clubs=[...new Map([...clubs,...data.opponents].map(t=>[t.id,t])).values()];
    if(data.team&&leagueLevel===null)leagueLevel=data.team.level;
  }
  function revealResult(id){
    seenGames.add(id);
    try{localStorage.setItem('rtl-seen-games:'+seenOwner,JSON.stringify([...seenGames].slice(-250)));}catch{}
  }
  const resultIsHidden=f=>!!f.score&&!seenGames.has(f.id)&&
    (f.participants?.includes(data.team.id)||f.teams?.some(t=>t.id===data.team.id)||[f.home,f.away].includes(data.team.id));
  const scoreRow=(f,map,id)=>resultRow(f,map,id,resultIsHidden(f));
  function pauseReplay(){clearInterval(replayTimer);replayTimer=null;}
  function goPage(next){
    pauseReplay();
    page=next;
    lineupRole='';
    detail=null;error='';compare=null;
  }
  const manage=(mode,data,nonce)=>call('manage',{mode,data},nonce);
  function nav(){
    return `<aside class="rtl-sidebar"><div class="rtl-brand-lock">${emblem(8)}<span class="rtl-brand">Road to<br>the League</span></div><nav class="rtl-nav" aria-label="Football navigation">
      ${modes.map(([key,label,icon],i)=>`<button type="button" data-action="nav" data-value="${key}" class="${i>=4?'rtl-nav-secondary':''}" ${page===key?'aria-current="page"':''}>${ico(icon)}${esc(label)}</button>`).join('')}
      <button type="button" data-action="nav" data-value="more" class="rtl-nav-more" ${page==='more'?'aria-current="page"':''}>${ico('more')}More</button></nav>
      <p class="rtl-footer">Version ${VERSION}</p></aside>`;
  }
  function office(){
    const {team,standing,upcoming,recent,season,packs,exhibition}=data;
    const record=standing?standing.wins+'–'+standing.losses:'0–0';
    const next=upcoming[0], opponents=names();
    const rivalId=next?(next.home===team.id?next.away:next.home):null;
    const rival=opponents[rivalId], week=data.gameWeek||{};
    const legal=team.active.filter(c=>available(c,getNow())).length;
    const waiting=packs.filter(p=>!p.claimed).length, busy=team.trainingIds?.length||0;
    const welcome=packs.find(p=>p.kind==='welcome'&&!p.claimed);
    const unwatched=recent.find(resultIsHidden);
    const notice=unwatched?panel(tile('Your game is ready','Watch play by play with the score hidden until you start.',btn('Watch game','watch',unwatched.id,'primary')),'rtl-game-ready'):
      team.preferences?.notifications!==false&&waiting&&!welcome?panel(tile('You have unopened packs','',btn('Open packs','nav','packs','primary')),'rtl-notify'):'';
    const nextDate=next?.scheduled||week.nextSeason;
    const kickoff=nextDate?date(nextDate):'';
    const recruiting=packs.find(p=>p.kind==='welcome');
    const recruit=recruiting?.revealed.find(c=>own(c.id)&&!c.duplicate);
    const firstPractice=!team.exhibitionRecord?.wins&&!team.exhibitionRecord?.losses;
    const firstWeek=!(team.record?.wins||team.record?.losses)&&(welcome||firstPractice);
    const onboarding=firstWeek?panel(head('Get your team on the field')+
      (welcome?tile('Open your welcome pack','Five recruits join your reserves as you reveal them.',btn('Open pack','open-pack',welcome.id,'primary')):
        recruit?tile('Find a role for your recruits','Compare them with your current starters.',btn('Review recruit','player',recruit.id)):tile('Set your lineup','Choose your starters and specialists.',btn('Depth chart','nav','depth')))+
      (firstPractice?tile('Try your first exhibition','See your team in action before the next official kickoff.',btn('Play practice','exhibit','practice')):'')):'';
    const briefing=next?panel(head('Next kickoff',kickoff,`<span class="rtl-kicker">${countdown(next.scheduled)}</span>`)+
      matchup(team,rival)+`<p class="rtl-stakes">${esc(week.stakes||'League game')} · ${next.home===team.id?'Home':'Away'}</p>`+
      (week.rivalry&&!unwatched?`<p class="rtl-muted">${week.rivalry.wins}–${week.rivalry.losses} against this opponent${week.rivalry.lastPlayoffLoss?' · They knocked you out the week of '+esc(week.rivalry.lastPlayoffLoss.week):''}.</p>`:'')+
      (week.notes?.length?`<div class="rtl-stack">${week.notes.map(note=>`<div class="rtl-brief"><strong>${esc(note.title)}</strong><small>${esc(note.evidence)} over ${week.games} official ${week.games===1?'game':'games'}.${week.games<4?' Small sample.':''}</small><p>${esc(note.tip)}</p></div>`).join('')}</div>`:
        '<p class="rtl-muted">Scouting will show tendencies once this opponent has played official games.</p>')+
      (week.absences?.length?`<div class="rtl-brief rtl-absence"><strong>${week.absences.length} listed ${week.absences.length===1?'starter will':'starters will'} miss kickoff</strong>${week.absences.map(a=>`<small>${esc(a.name)} · ${esc(a.roles.map(rname).join(', '))} · Training ends ${date(a.end)}</small>`).join('')}${btn('Review depth chart','nav','depth')}</div>`:'')+
      `<div class="rtl-row">${rivalId?btn('Full scouting report','scout',rivalId):''}${btn('Game plan','nav','plan')}${next.scheduled<=getNow()?btn('Check for result','reload'):''}</div>`,'rtl-next-game'):
      panel(head(week.nextSeason?'Next season':'Next kickoff',kickoff)+`<p class="rtl-muted">${week.awaitingPairing?'Your next matchup will appear when this round is resolved.':week.nextSeason?'Matchups appear when the next season opens.':'The league is preparing its next schedule.'}</p>`,'rtl-next-game');
    return hero(esc(leagues[team.level])+(season?' · Season '+data.seasonNumber+' · '+esc(season):''),esc(team.name),esc(team.city)+' · Franchise office',true)+
      notice+
      `<div class="rtl-kpis">${kpi(team.ratings.overall,'Team OVR')}${kpi(unwatched?'—':record,'Season record')}${kpi(unwatched?'—':standing?'#'+standing.seed:'—','League seed')}${kpi(money(team.balance),'Balance')}</div>`+
      onboarding+
      `<div class="rtl-grid">${briefing}${
      panel(head('Franchise operations')+
        tile('Roster readiness',`${legal} of ${team.active.length} active players available`,btn('Lineup','nav','depth'))+
        tile('Training facility',`${busy} of ${team.facility} slots occupied`,btn('Training','nav','training'))+
        tile('Packs',waiting?`${waiting} pack${waiting===1?'':'s'} ready`:'Buy league packs with franchise cash',btn('Packs','nav','packs'))+
        tile('Season draft',team.latestDraft?'Review your latest season draft':'Three rounds after the season ends',btn('Draft room','nav','draft'))+
        dailyRecruitRow()+
        tile('Daily exhibitions',`${Math.max(0,(data.exhibitionLimit??3)-exhibition)} paid games remaining`,btn('Play','nav','exhibition','primary')))} </div>`+
      panel(head('Recent games','',btn('Game center','nav','games'))+(recent.length?recent.slice(0,5).map(f=>scoreRow(f,opponents,team.id)).join(''):'<p class="rtl-muted">Official games will appear here after kickoff.</p>'));
  }
  function roster(){
    const t=data.team, source=rosterMode==='active'?t.active:data.reserve;
    const activeIds=new Set(t.active.map(c=>c.player)),cmp=filter.sort||'overall';
    let list=source.filter(c=>{
      const p=identity(c.player);
      return (!filter.name||p.name.toLowerCase().includes(filter.name.toLowerCase()))&&(!filter.position||p.position===filter.position)&&(!filter.rarity||Number(filter.rarity)===p.tier);
    });
    list=list.sort((a,b)=>(cmp==='overall'?copyRating(b)-copyRating(a):cmp==='name'?identity(a.player).name.localeCompare(identity(b.player).name):combinedStats(b)[cmp]-combinedStats(a)[cmp]));
    return head('Roster','Your active team and reserve collection.',btn('Depth chart','nav','depth','primary'))+
      `<div class="rtl-segment">${chip('Active · '+t.active.length+'/53','roster-mode','active',rosterMode)}${chip('Reserve','roster-mode','reserve',rosterMode)}</div>`+
      panel(`<form data-form="roster-filter" class="rtl-filter">${field('Player name',input('name','search',filter.name,'placeholder="Search roster"'))}${field('Position',select('position',[['','All positions'],...positions,'UTIL'],filter.position))}${field('Rarity',select('rarity',[['','All rarities'],...rarities.map((r,i)=>[i,r])],filter.rarity))}${field('Sort by',select('sort',[['overall','Overall'],['name','Name'],...attributes.map(a=>[a,attributeName(a)])],cmp))}${submit('Apply filters')}</form>`)+
      (!list.length?empty('No matching players',rosterMode==='reserve'?'Weekly packs, purchases and demoted players appear here.':'Adjust the roster filters.'):
       t.preferences?.compact?panel(list.slice(0,catalogVisible).map(c=>tile(esc(identity(c.player).name),identity(c.player).position+' · '+copyRating(c)+' OVR · '+trainingRole(c),btn('Profile','player',c.id))).join('')):
       `<div class="rtl-card-grid">${list.slice(0,catalogVisible).map(c=>card(c,t.colors,'player',!c.active&&activeIds.has(c.player)?'Duplicate':c.active?trainingRole(c):'')).join('')}</div>`)+
      (list.length>catalogVisible?btn('Show more players','roster-expand'):'')+(rosterMode==='reserve'&&data.reserveNext?btn('Load more reserves','reserve-next'):'');
  }
  const currentDepth=()=>depthMode==='exhibition'?data.team.exhibitionDepth||data.team.depth:data.team.depth;
  function lineupChoices(){
    const role=lineupRole, chart=currentDepth(), people=lineupPool==='active'?data.team.active:data.reserve;
    const starters=Object.fromEntries(Object.entries(chart).map(([key,slots])=>[key,slots[0]]));
    const query=lineupQuery.trim().toLowerCase(), current=own(chart[role]?.[0]);
    const choices=people.filter(c=>!query||(identity(c.player).name+' '+identity(c.player).position).toLowerCase().includes(query))
      .map(copy=>({copy,base:identity(copy.player),fit:roleRating(combinedStats(copy),role)}))
      .sort((a,b)=>Number(b.base.position===roles[role])-Number(a.base.position===roles[role])||b.fit-a.fit||a.base.name.localeCompare(b.base.name));
    const list=choices.map(({copy,base,fit})=>{
      const conflicts=Object.keys(starters).filter(other=>starterConflict({[other]:starters[other]},role,copy.id));
      const outgoing=lineupSwap(copy), currentChoice=current?.id===copy.id;
      const unavailable=!available({...copy,active:true},getNow())||copy.listing;
      const reason=currentChoice?'Current starter':copy.listing?'Listed':unavailable?'In training':outgoing?'Sends '+esc(identity(outgoing.player).name)+' to reserve':
        conflicts.length?'Moves from '+conflicts.map(other=>esc(rname(other))).join(', '):!copy.active&&data.team.active.length>=53?'Open profile to choose a roster swap':'';
      const locked=unavailable||currentChoice;
      const needsSwap=!copy.active&&data.team.active.length>=53&&!outgoing;
      return `<div class="rtl-lineup-choice" ${currentChoice?'data-current="true"':''}><span class="rtl-training-ovr"><b>${fit}</b><small>FIT</small></span>
        <span><strong>${esc(base.name)}</strong><small>${base.position} · ${copyRating(copy)} OVR · ${trainingRole(copy)}</small>${reason?`<small>${reason}</small>`:''}</span>
        ${needsSwap&&!locked?btn('Profile','player',copy.id):btn(currentChoice?'Starter':outgoing?'Swap':conflicts.length?'Move':'Start','lineup-select',copy.id,currentChoice?'ghost':'',locked)}</div>`;
    }).join('');
    return (list||'<p class="rtl-muted">No players match. Try a name or position abbreviation.</p>')+
      (lineupPool==='reserve'&&data.reserveNext?btn('Load more reserves','reserve-next'):'');
  }
  function lineupSwap(copy){
    if(copy.active)return null;
    const roster=data.team.active;
    return roster.find(c=>c.player===copy.player)||
      (roster.length>=53?roster.find(c=>c.id===currentDepth()[lineupRole]?.[0]):null);
  }
  function depth(){
    const chart=currentDepth();
    if(lineupRole){
      return head('Choose '+rname(lineupRole)+' starter',depthMode==='official'?'Official lineup':'Exhibition lineup',btn('Back to depth chart','lineup-close'))+
        panel(`<div class="rtl-segment">${chip('Active roster','lineup-pool','active',lineupPool)}${chip('Reserves','lineup-pool','reserve',lineupPool)}</div>
          ${field('Find a player',input('lineup-query','search',lineupQuery,'autocomplete="off" placeholder="Name or position"'))}
          <p class="rtl-muted">Natural matches appear first. Fit is the player’s rating for this role.</p>
          <div class="rtl-lineup-list" data-lineup-choices>${lineupChoices()}</div>`);
    }
    const unit=depthTab==='specialists'?Object.keys(roleLabels):depthUnits[depthTab].filter(role=>!Object.hasOwn(roleLabels,role));
    const roster=data.team.active.map(c=>({...c,stats:combinedStats(c)}));
    const players=role=>[['','Automatic'],...roster.map(c=>({c,fit:roleRating(c.stats,role)}))
      .sort((a,b)=>b.fit-a.fit||a.c.id.localeCompare(b.c.id))
      .map(({c,fit})=>[c.id,identity(c.player).name+' · '+fit+(c.training?' · Training':'')])];
    return head('Depth chart','Tap Change to pick a starter. Open Backups to edit the order.')+
      `<div class="rtl-segment">${chip('Official lineup','depth-mode','official',depthMode)}${chip('Exhibition lineup','depth-mode','exhibition',depthMode)}</div>`+
      `<div class="rtl-segment">${[['offense','Offense'],['defense','Defense'],['special','Special teams'],['specialists','Specialists']].map(([v,label])=>chip(label,'depth-tab',v,depthTab)).join('')}</div>`+
      panel(`<div class="rtl-row">${btn('Auto-fill lineup','auto-depth','overall','primary')}${btn('Auto-fill specialist fits','auto-depth','scheme')}</div>
        <p class="rtl-muted">Both fill natural starters first and rank backups by position rating. Specialist fits favor skills for situational roles.</p>`)+
      panel(`<form data-form="depth" class="rtl-form">
      ${unit.map(r=>{
        const current=own(chart[r]?.[0]), choices=players(r);
        const starter=current?esc(identity(current.player).name):'Automatic';
        const fit=current?roleRating(combinedStats(current),r)+' FIT'+(current.training?' · In training':''):'Best available at kickoff';
        return `<div class="rtl-lineup-slot"><div class="rtl-lineup-row"><div><small>${rname(r)}</small><strong>${starter}</strong><small>${fit}</small></div>
          ${btn('Change','lineup-open',r,'',false)}</div>
          ${input(r+'-0','hidden',chart[r]?.[0]??'')}<details><summary>Backups</summary><div class="rtl-grid">${[1,2].map(i=>
            field('Backup '+i,select(r+'-'+i,choices,chart[r]?.[i]??''))).join('')}</div></details></div>`;
      }).join('')}<div>${submit('Save backup order')}</div></form>`);
  }
  function plan(){
    const t=data.team, saved={...DEFAULT_PLAN,...(detail?.preset||(planMode==='exhibition'?t.exhibitionPlan:t.plan)||t.plan)};
    const config={...saved,...passMix(saved)};
    const labels={short:'Short',medium:'Medium',deep:'Deep'};
    const slider=(k,title,help=planTips[k],percent=false)=>`<label class="rtl-plan-setting"><strong>${title}</strong><span class="rtl-range-row">
      <input type="range" min="0" max="100" name="${k}" value="${config[k]}" aria-describedby="rtl-plan-${k}"><output>${config[k]}${percent?'%':''}</output></span>
      <small id="rtl-plan-${k}">${help}</small></label>`;
    return head('Game plan','Tune your offense, defense and personnel for the matchup.')+
      `<div class="rtl-segment">${chip('Official plan','plan-mode','official',planMode)}${chip('Exhibition plan','plan-mode','exhibition',planMode)}</div>`+
      (Object.keys(t.presets).length?panel('<h3>Saved presets</h3>'+Object.keys(t.presets).map(k=>tile(esc(k),'Coaching preset',`<div class="rtl-row">${btn('Load','load-preset',k)}${btn('Delete','delete-preset',k,'danger')}</div>`)).join('')):'')+
      panel(`<form data-form="plan" class="rtl-form"><p class="rtl-muted">Official plans lock at kickoff. Preferences guide the play calls as down, distance and score change.</p>
        <section class="rtl-plan-mixes">
          ${slider('pass','Run / pass balance','Your base play call mix. Move right for more passes. Situational settings can change the actual mix.',true)}
          <div class="rtl-mix" data-run-mix><span data-run>Run ${100-config.pass}%</span><span data-pass>Pass ${config.pass}%</span></div>
          <h3>Passing depth</h3><p class="rtl-muted">Shares of non-screen passes. Moving one slider redistributes the other two to keep the total at 100%.</p>
          <div class="rtl-grid three">${Object.entries(labels).map(([key,label])=>slider(key,label+' passes',({short:'Safer throws underneath.',medium:'Work intermediate windows.',deep:'Go for bigger gains with more risk.'})[key],true)).join('')}</div>
          <div class="rtl-mix" data-depth-mix>${Object.entries(labels).map(([key,label])=>`<span data-mix="${key}">${label} ${config[key]}%</span>`).join('')}</div>
        </section>
      ${Object.entries(PLAN_GROUPS).map(([group,options])=>`<details><summary>${group}</summary><div class="rtl-grid">${Object.entries(options)
        .filter(([k])=>k!=='pass'&&!passDepths.includes(k)).map(([k,title])=>slider(k,title)).join('')}</div></details>`).join('')}
      ${field('Preset name (optional)',input('preset','text','','maxlength="22" placeholder="Friday night game plan"'))}<div>${submit('Save game plan')}</div></form>`);
  }
  function trainingRole(copy){
    if(!copy.active)return 'Reserve';
    return Object.values(data.team.depth).some(ids=>ids[0]===copy.id)?'Starter':'Bench';
  }
  function trainingResults(){
    const name=trainingFilter.name.trim().toLowerCase(),{position,group}=trainingFilter;
    const matching=allOwned().filter(copy=>{
      const player=identity(copy.player);
      return !copy.training&&!copy.listing&&(!name||player.name.toLowerCase().includes(name))&&
        (!position||player.position===position)&&(!group||trainingRole(copy)===group);
    }).map(copy=>({copy,ovr:copyRating(copy)})).sort((a,b)=>b.ovr-a.ovr||identity(a.copy.player).name.localeCompare(identity(b.copy.player).name));
    const reserveMore=data.reserveNext&&(!group||group==='Reserve');
    return (matching.length?`<p class="rtl-muted rtl-training-count" role="status">${matching.length} eligible ${matching.length===1?'player':'players'}</p>
      <div class="rtl-training-list">${matching.slice(0,trainingLimit).map(({copy,ovr})=>{
        const player=identity(copy.player),role=trainingRole(copy);
        return `<button type="button" class="rtl-training-choice" data-action="pick-trainee" data-value="${esc(copy.id)}"><span class="rtl-training-ovr"><b>${ovr}</b><small>OVR</small></span>
          <span class="rtl-training-label"><strong>${esc(player.name)}</strong><small>${player.position} · ${role}</small></span><span class="rtl-training-arrow" aria-hidden="true">›</span></button>`;
      }).join('')}</div>`:'<p class="rtl-muted" role="status">No eligible players match. Try another name or filter.</p>')+
      `<div class="rtl-row">${matching.length>trainingLimit?btn('Show more players','training-more'):''}${reserveMore?btn('Load more reserves','reserve-next'):''}</div>`;
  }
  function training(){
    const t=data.team, copy=own(trainingId), c=copy&&!copy.training&&!copy.listing?copy:null;
    const trainings=[...new Map([...allOwned(),...(data.extraTraining||[])].filter(p=>p.training).map(p=>[p.id,p])).values()];
    const rating=c?combinedStats(c)[trainingAttribute]:null, terms=rating===null?null:trainingTerms(rating);
    const upcoming=c?.active&&terms?data.upcoming.filter(f=>f.scheduled<=getNow()+terms.hours*3600000):[];
    const full=(t.trainingIds?.length||0)>=t.facility;
    const picker=()=>panel(head('Choose a player')+
      `<div class="rtl-training-filters">${field('Search players',input('training-name','search',trainingFilter.name,'placeholder="Player name" autocomplete="off"'))}
      ${field('Position',select('training-position',[['','All positions'],...positions,'UTIL'],trainingFilter.position))}
      ${field('Roster role',select('training-group',[['','All players'],'Starter','Bench','Reserve'],trainingFilter.group))}</div>
      <div class="rtl-stack" data-training-results>${trainingResults()}</div>`);
    const selected=c?panel(`<div class="rtl-row rtl-between"><div tabindex="-1" data-training-focus><h3>${esc(identity(c.player).name)}</h3>
      <p class="rtl-muted">${copyRating(c)} OVR · ${identity(c.player).position} · ${trainingRole(c)}</p></div>${btn('Change player','clear-trainee')}</div>
      <form data-form="train" class="rtl-form">${field('Attribute',select('train-attribute',attributes.map(a=>[a,attributeName(a)]),trainingAttribute))}
      <p>${rating}${terms?' → '+(rating+1)+' · '+money(terms.cost)+' · '+terms.hours+' hours':' · Maximum rating'}</p>
      ${terms?`<p class="rtl-muted">Estimated completion ${date(getNow()+terms.hours*3600000)}. ${trainingRole(c)==='Starter'?'This player is a listed starter. ':''}${!c.active?'This player is in reserve.':upcoming.length?upcoming.length+' scheduled game(s) may be missed.':'No currently scheduled games within the session.'}</p>`:''}
      <div>${terms?`<button class="rtl-b primary" type="submit" ${full?'disabled':''}>${full?'All training slots occupied':'Start training'}</button>`:''}</div></form>`):picker();
    return head('Training facility',`${t.trainingIds?.length||0} of ${t.facility} slots in use. Training continues while you are away.`)+
      selected+
      panel('<h3>Active sessions</h3>'+(trainings.length?trainings.map(p=>tile(esc(identity(p.player).name),
        identity(p.player).position+' · '+copyRating(p)+' OVR · '+trainingRole(p)+' · '+attributeName(p.training.attribute),countdown(p.training.end))).join(''):'<p class="rtl-muted">All training slots are available.</p>'))+
      panel(head('Facility upgrade',upgradeCost(t.facility)?'Add one simultaneous training slot.':'Your facility has all six slots.',upgradeCost(t.facility)?btn('Upgrade · '+money(upgradeCost(t.facility)),'upgrade','','primary'):''));
  }
  function player(){
    const {copy,stats,training,history}=detail, p=identity(copy.player), t=data.team, figures=combinedStats(copy);
    const same=t.active.filter(c=>identity(c.player).position===p.position).sort((a,b)=>copyRating(b)-copyRating(a));
    const alternatives=t.active.filter(c=>c.id!==copy.id).sort((a,b)=>Number(identity(b.player).position===p.position)-Number(identity(a.player).position===p.position)||copyRating(a)-copyRating(b));
    const occupied=t.active.find(c=>c.player===copy.player&&c.id!==copy.id);
    const needRoom=!copy.active&&(t.active.length>=53||!!occupied);
    const fits=roleFits(copy,t,t.recruitingNeeds);
    const assignable=!copy.training&&!copy.listing;
    const compare=roleFitPanel(copy,t,assignable?fit=>{
      if(fit.starter?.id===copy.id)return '<small>Currently starts here</small>';
      if(copy.active&&starterConflict(Object.fromEntries(Object.entries(t.depth).map(([role,slots])=>[role,slots[0]])),fit.role,copy.id))return '<small>Shares the field with one of this player’s other roles</small>';
      if(!needRoom)return btn('Start at '+esc(rname(fit.role)),'start-role',fit.role);
      const candidates=(occupied?[occupied]:alternatives).map(c=>[c.id,identity(c.player).name+' · '+identity(c.player).position+' · '+copyRating(c)+' OVR']);
      return `<details><summary>Start at ${esc(rname(fit.role))}</summary><form class="rtl-form" data-form="start-role">
        ${input('role','hidden',fit.role)}${field('Move to reserves',select('swap',[['','Choose a player'],...candidates],'','required'))}
        <div>${submit('Swap and assign starter')}</div></form></details>`;
    }:null,fits);
    const honor=(getNow()-copy.acquiredAt>=14*86400000&&(stats.find(s=>s.period==='career')?.stats.snaps||0)>=200&&
      !t.retiredNumbers?.some(h=>h.player===copy.player))?
      panel(head('Retire a number','Available to players with 14 days on the roster and 200 official snaps for this franchise.')+
        `<form data-form="retire-number" class="rtl-form">${field('Number to honor',input('number','number','','required min="0" max="99" step="1"'))}<div>${submit('Retire number')}</div></form>`):'';
    return head(esc(p.name),p.archetype+' · '+p.position+' · '+Math.floor(p.inches/12)+' ft '+p.inches%12+' in · '+p.pounds+' lb',btn('Roster','nav','roster'))+
    `<div class="rtl-grid">${panel(`<div class="rtl-card-profile">${card(copy,t.colors,'')}</div><p class="rtl-muted">${copy.active?'Active roster':'Reserve collection'} · ${esc(copy.source)} · ${date(copy.acquiredAt)}</p>`)+panel(head('Roster decisions')+
      `<p>${same.length?esc(identity(same[0].player).name)+' leads your '+p.position+' group at '+copyRating(same[0])+' OVR.':'Your roster has no active natural '+p.position+'.'}</p>
      <div class="rtl-row">${copy.active?btn('Move to reserve','move-reserve',copy.id):!copy.listing&&t.active.length<53&&!t.active.some(c=>c.player===copy.player)?btn('Activate','activate',copy.id,'primary'):''}${!copy.training&&!copy.listing?btn('Train player','select-train',copy.id):''}${copy.listing?btn('Cancel listing','cancel-list',copy.id):''}</div>
      ${!copy.active&&!copy.listing&&t.active.length?`<form data-form="swap" class="rtl-form">${field('Swap with active player',select('swap',alternatives.filter(c=>!t.active.some(x=>x.player===copy.player)||c.player===copy.player).map(c=>[c.id,identity(c.player).name+' · '+copyRating(c)])))}<div>${submit('Swap into active roster')}</div></form>`:''}
      ${!copy.active&&!copy.training&&!copy.listing?copy.founding&&copy.trained<3?`<p class="rtl-muted">Founding player sales unlock after three completed sessions.</p>`:`<form class="rtl-form" data-form="list-player">${field('Asking price',input('price','number','','required min="10" max="1000000" placeholder="USD"'))}<div class="rtl-row">${submit('List on market')}${btn('Sell for '+money(values[p.tier]),'sell',copy.id,'danger')}</div></form>`:''}`)} </div>`+
    compare+honor+panel(head('Effective position ratings')+`<div class="rtl-grid three">${positions.map(k=>`<div class="rtl-stat">${k}<b>${copyRating(copy,k)}</b></div>`).join('')}</div>`)+
    panel(head('Attributes')+Object.entries(groups).map(([label,words],i)=>`<details ${i===0?'open':''}><summary>${label}</summary><div class="rtl-grid">${words.split(' ').map(key=>`<div class="rtl-stat">${attributeName(key)}<b>${figures[key]}${copy.skills[key]?' <small>(+'+(figures[key]-p.stats[key])+')</small>':''}</b></div>`).join('')}</div></details>`).join(''))+
    panel(head('Statistics and player history')+(stats.length?stats.map(s=>`<details><summary>${esc(s.period==='career'?'Official career':s.period==='exhibition'?'Exhibition totals':s.period)}</summary><div class="rtl-grid">${Object.entries(s.stats).filter(([,n])=>n!==0).map(([k,v])=>`<div class="rtl-stat">${statName(k)}<b>${v}</b></div>`).join('')}</div></details>`).join(''):'<p class="rtl-muted">Game statistics will appear after this player takes the field.</p>')+
    '<details><summary>Training history</summary>'+(training.length?training.map(s=>tile(attributeName(s.attribute),s.previous+' → '+s.value+' · '+date(s.at))).join(''):'<p class="rtl-muted">No completed sessions.</p>')+'</details>'+
    '<details><summary>Ownership history</summary>'+(history.length?history.map(h=>tile(esc(h.fromName)+' to '+esc(h.toName),money(h.price)+' · '+date(h.at))).join(''):'<p class="rtl-muted">No previous transfers.</p>')+'</details>');
  }
  function roleFitPanel(copy,team,action=null,fits=roleFits(copy,team,team.recruitingNeeds)){
    if(!fits.length)return '';
    return panel(head('How this player fits')+fits.slice(0,3).map(fit=>{
      const {role,rating,starter,baseline,delta}=fit;
      const favored=team.recruitingNeeds?.includes(role);
      return `<div class="rtl-brief rtl-fit"><div><strong>${esc(rname(role))}</strong><small>${favored?'Recruiting priority · ':''}${starter?
        'Current starter '+esc(identity(starter.player).name)+' · '+baseline:'Starter set to Automatic'}</small></div>
        <div class="rtl-fit-rating"><b>${rating}</b><small>${delta===null?'Role rating':delta>0?'+'+delta+' upgrade':delta===0?'Even fit':delta+' vs starter'}</small></div>
        ${action?`<div class="rtl-fit-action">${action(fit)}</div>`:''}</div>`;
    }).join(''));
  }
  function market(){
    const {rows=[],next}=marketData||{}, t=data.team;
    const f=filter, position=f.fit, priority=f.recruitRole;
    const many=rows.filter(l=>{
      const copy={player:l.player,skills:l.skills}, stats=combinedStats(copy);
      return (!f.name||l.name.toLowerCase().includes(f.name.toLowerCase()))&&(!f.seller||l.sellerName.toLowerCase().includes(f.seller.toLowerCase()))&&
        (!f.position||l.position===f.position)&&(!f.rarity||l.tier===Number(f.rarity))&&(!f.minimum||l.price>=Number(f.minimum))&&(!f.maximum||l.price<=Number(f.maximum))&&
        (!f.rating||(position?copyRating(copy,position):l.rating)>=Number(f.rating))&&(!f.trained||l.trained>0)&&(!f.attribute||stats[f.attribute]>=Number(f.attributeMin||1));
    });
    if(priority)many.sort((a,b)=>roleRating(combinedStats(b),priority)-roleRating(combinedStats(a),priority)||a.price-b.price);
    const comp=rows.find(l=>l.id===compare);
    const positionsWithUtil=[...positions,'UTIL'];
    const needs=t.recruitingNeeds||[], choices=[['','Any role'],...Object.keys(roles).map(role=>[role,rname(role)])];
    return head('Player market',money(t.balance)+' available · Listings expire in 72 hours.',btn('Your ledger','nav','history'))+
      panel(head('Recruiting needs',needs.length?'Sort listings by fit for a role.':'Save up to three roles you want to upgrade.')+
        (needs.length?`<div class="rtl-row">${needs.map(role=>chip(esc(rname(role)),'recruit-market',role,priority)).join('')}${priority?btn('Clear role','recruit-market'):''}</div>`:'')+
        `<details><summary>Edit priorities</summary><form class="rtl-form" data-form="recruiting-needs"><div class="rtl-grid three">
        ${[0,1,2].map(i=>field('Role '+(i+1),select('need-'+i,choices,needs[i]||''))).join('')}</div><div>${submit('Save recruiting needs')}</div></form></details>`)+
      panel(`<form data-form="market-filter" class="rtl-form"><div class="rtl-filter">
      ${field('Player',input('name','search',f.name,'placeholder="Find by name"'))}${field('Natural position',select('position',[['','Any'],...positionsWithUtil],f.position))}
      ${field('Rarity',select('rarity',[['','Any'],...rarities.map((v,i)=>[i,v])],f.rarity))}${field('Sort',select('sort',[['recent','Recently listed'],['price','Lowest price'],['rating','Highest overall']],f.sort))}
      </div><details><summary>More filters</summary><div class="rtl-filter">
      ${field('Seller',input('seller','search',f.seller))}${field('Effective position',select('fit',[['','Natural'],...positions],f.fit))}
      ${field('Minimum OVR',input('rating','number',f.rating,'min="1" max="99"'))}${field('Minimum price',input('minimum','number',f.minimum,'min="0"'))}
      ${field('Maximum price',input('maximum','number',f.maximum,'min="0"'))}${field('Attribute',select('attribute',[['','Any'],...attributes.map(a=>[a,attributeName(a)])],f.attribute))}
      ${field('Minimum attribute',input('attributeMin','number',f.attributeMin,'min="1" max="99"'))}<label class="rtl-check"><input type="checkbox" name="trained" ${f.trained?'checked':''}> Trained players only</label>
      </div></details><div>${submit('Search market')}</div></form>`)+
      (comp?panel(head('Compare '+esc(comp.name),'',btn('Close comparison','compare',''))+
        `<p>${esc(comp.name)} rates ${copyRating(comp,position||comp.position)} at ${position||comp.position}. ${t.active.length?'Your best active fit is '+Math.max(...t.active.map(p=>copyRating(p,position||comp.position)))+'.':''}</p>`+
        `<div class="rtl-grid three">${positions.map(p=>`<div class="rtl-stat">${p}<b>${copyRating(comp,p)}</b></div>`).join('')}</div>`)+
        roleFitPanel(comp,t,null,roleFits(comp,t,priority?[priority,...needs.filter(r=>r!==priority)]:needs)):'')+
      (many.length?`<div class="rtl-card-grid">${many.map(l=>`<section class="rtl-panel flat">${card({...l,id:l.id},names()[l.seller]?.colors, 'compare', money(l.price))}<small>${esc(l.sellerName)} · ${countdown(l.expires)}</small>
      ${priority?`<small>${roleRating(combinedStats(l),priority)} at ${esc(rname(priority))}</small>`:''}<div class="rtl-row">${l.seller!==t.id?btn('Buy','buy',l.id,'primary',t.balance<l.price):btn('Cancel','cancel-list',l.copy)} ${btn('Compare','compare',l.id)}</div></section>`).join('')}</div>`:empty('No matching listings',next?'Continue to the next batch for more results.':'New listings appear as managers put reserve players on sale.'))+
      (next?btn('Load more listings','market-next'):'');
  }
  function league(){
    const l=detail, map={...names(),...Object.fromEntries(l.teams.map(t=>[t.id,t]))}, uid=data.team.id;
    const standingRows=l.rows.map(r=>[`<strong>${r.seed}. ${esc(map[r.id]?.abbreviation||map[r.id]?.name||r.id)}</strong>${r.id===uid?' <small>you</small>':''}`,r.wins+'–'+r.losses,pct(r.sos,1),r.differential,btn('Scout','scout',r.id)]);
    return head('League',l.week?'Season '+(l.number||'')+' · Week of '+esc(l.week):'The first season is being scheduled.')+
      panel(`<form data-form="league-filter" class="rtl-filter">${field('League',select('level',leagues.map((v,i)=>[i,v]),leagueLevel))}${field('Season',select('week',[['','Current season'],...l.history.map(h=>[h.week,h.week])],leagueWeek))}${submit('View league')}</form>`)+
      `<div class="rtl-segment">${[['standings','Standings'],['schedule','Schedule'],['bracket','Playoffs']].map(([v,label])=>chip(label,'league-tab',v,leagueTab)).join('')}</div>`+
      (leagueTab==='standings'?panel((standingRows.length?table(['Team','W–L','SoS','Diff',''],standingRows):'<p class="rtl-muted">Standings are published when the season opens.</p>')+
        '<details><summary>Tiebreakers</summary><p>Win percentage, head-to-head wins among fully connected tied teams, mean opponent win percentage, point differential capped at 21 per game, then franchise ID. Head-to-head applies to two tied teams if they played each other.</p></details>'):
       leagueTab==='schedule'?panel(l.fixtures.length?roundName.map((label,i)=>`<details ${i===0?'open':''}><summary>${label}</summary>${l.fixtures.filter(f=>f.round===i).map(f=>scoreRow(f,map,uid)).join('')||'<p class="rtl-muted">Pairings pending.</p>'}</details>`).join(''):'<p class="rtl-muted">Fixtures appear when the season opens.</p>'):
       panel(['title','survival'].filter(k=>k==='title'||leagueLevel>0).map(k=>`<div><h3>${k==='title'?'Championship bracket':'Survival bracket'}</h3>${l.fixtures.filter(g=>g.bracket===k).map(f=>scoreRow(f,map,uid)).join('')||'<p class="rtl-muted">The regular season determines playoff seeds.</p>'}</div>`).join('')+
        (l.placements.length?'<h3>Final placements</h3>'+l.placements.map(p=>tile(p.place+'. '+cleanName(map[p.id]),p.next>p.level?'Promoted to '+leagues[p.next]:p.next<p.level?'Relegated to '+leagues[p.next]:'Retained '+leagues[p.level])).join(''):'')+
        '<p class="rtl-muted">Four quarterfinal winners promote below Pro. Four survival losses result in relegation above High School.</p>'));
  }
  function scouting(){
    const x=detail;if(!x)return head('Scouting','Find a matchup or open a franchise from the league standings.')+
      panel(head('Next opponent')+(data.upcoming[0]?btn('Open scouting report','scout',data.upcoming[0].home===data.team.id?data.upcoming[0].away:data.upcoming[0].home,'primary'):'<p class="rtl-muted">Your next official opponent appears here when seeded.</p>')+btn('Browse standings','nav','league'));
    const t=x.team,s=x.sample;
    const total=k=>x.recent.reduce((n,r)=>n+(typeof r[k]==='number'?r[k]:0),0);
    const average=k=>s?(total(k)/s).toFixed(1):'—';
    const tend=k=>Object.entries(x.recent.reduce((all,row)=>{
      for(const [k2,v] of Object.entries(row[k]||{}))all[k2]=(all[k2]||0)+v;
      return all;
    },{})).sort((a,b)=>b[1]-a[1]).map(([k,v])=>esc(k)+' '+v).join(' · ');
    const pass=total('pass')/Math.max(1,total('pass')+total('run'));
    const observations=s?[pass>.62?'This team favors passing. Consider nickel personnel and coverage behind your rush.':pass<.38?'This team favors running. Consider a heavier front and gap discipline.':'This team has used a mixed offense.',
      t.ratings.offense>t.ratings.defense+3?'Its offensive unit rates higher than its defense.':t.ratings.defense>t.ratings.offense+3?'Its defensive unit rates higher than its offense.':'Its unit ratings are close.']:[];
    return head(cleanName(t),leagues[t.level]+' · '+x.record.wins+'–'+x.record.losses+(x.standing?' · Seed '+x.standing.seed:''),btn('League','nav','league'))+
      `<div class="rtl-kpis">${kpi(t.ratings.overall,'Team OVR')}${kpi(t.ratings.offense,'Offense')}${kpi(t.ratings.defense,'Defense')}${kpi(s,'Games studied')}</div>`+
      panel(head('Historical tendencies',s?s<4?'Small sample · '+s+' official game(s)':'Last '+s+' official games':'No official game data yet.')+
        `<div class="rtl-grid">${[['Pass rate',pct(total('pass'),total('pass')+total('run'))],['Rush rate',pct(total('run'),total('pass')+total('run'))],['Passing yards',average('passYards')],['Rushing yards',average('rushYards')],['Points for',average('points')],['Points allowed',average('allowed')],['Turnovers',average('turnovers')],['Sacks',average('sacks')],['Blitz rate',pct(total('blitz'),total('defensivePlays'))],['Third down',pct(total('thirdMade'),total('third'))],['Red-zone TDs',pct(total('redTD'),total('redTrips'))]].map(([k,v])=>`<div class="rtl-stat">${k}<b>${v}</b></div>`).join('')}</div>`+
        ['formations','shells','coverage'].map(k=>tend(k)?`<p class="rtl-muted">${attributeName(k)} · ${tend(k)}</p>`:'').join('')+
        observations.map(p=>`<p>${p}</p>`).join(''))+
      panel(head('Available roster')+`<details><summary>View ${x.roster.length} players</summary>${x.roster.sort((a,b)=>copyRating(b)-copyRating(a)).map(c=>tile(esc(identity(c.player).name),identity(c.player).position+' · '+copyRating(c)+' OVR')).join('')}</details>`)+
      panel(head('This season’s production')+(x.production?.length?
        [['passYards','QB'],['rushYards','Rushing'],['receiveYards','Receiving'],['sacks','Pass rush']].map(([k,group])=>{
          const best=x.production.filter(r=>r.stats[k]).sort((a,b)=>b.stats[k]-a.stats[k])[0];
          return best?tile(esc(identity(best.player).name),group+' · '+best.stats[k]+' '+statName(k).toLowerCase()):'';
        }).join(''):'<p class="rtl-muted">Production appears after the next official game.</p>'))+
      panel(head('Recent results')+(x.fixtures.length?x.fixtures.map(f=>scoreRow(f,{...names(),...Object.fromEntries((x.opponents||[]).map(t=>[t.id,t]))},t.id)).join(''):'<p class="rtl-muted">No completed official games.</p>'));
  }
  const todaysRecruit=()=>getNow()<data.dailyRecruit?.resetsAt?data.dailyRecruit.pack:null;
  function dailyRecruitRow(){
    if(!data.dailyRecruit)return '';
    const claimed=todaysRecruit();
    return `<div ${claimed?`data-recruit-reset="${data.dailyRecruit.resetsAt}"`:''}>${
      tile('Daily recruit',claimed?'Claimed today · Resets at midnight Central':'One free player each day',
        claimed?btn('View recruit','view-daily'):btn('Claim player','claim-daily','','primary'))}</div>`;
  }
  function packOddsTable(odds){
    const pool=amounts.reduce((n,amount,i)=>n+(odds[i]?amount:0),0);
    return `<p class="rtl-muted">${seasonNumber(pool)} distinct players in the pool. Each card rolls independently. Duplicates are possible.</p>
      <div class="rtl-odds">${table(['Rarity','Chance per card','Players in pool'],odds.map((n,i)=>[
        `<strong class="rtl-tier-ink" data-tier="${i}">${rarities[i]}</strong>`,n/1000+'%',seasonNumber(n?amounts[i]:0)
      ]))}</div>`;
  }
  function collectionLog(){
    const {found,owned}=detail, foundSet=new Set(found), ownedSet=new Set(owned);
    const collected=amounts.map((_,i)=>found.filter(id=>collectionTier(id)===i).length);
    const title=head('Collection log',seasonNumber(found.length)+' of '+seasonNumber(catalogSize)+' discovered',
      `<div class="rtl-row">${btn('Refresh','collection-refresh')}${btn('Packs','nav','packs')}</div>`);
    if(collectionChoice!==null){
      const p=identity(collectionChoice);
      const status=ownedSet.has(p.id)?'In your collection':foundSet.has(p.id)?'Previously owned':'Undiscovered';
      return title+panel(head(esc(p.name),status,btn('Back to collection','collection-back'))+
        `<div class="rtl-card-profile">${card({id:p.id,player:p.id,skills:{}},data.team.colors,'')}</div>`+
        kpi(p.position,'Natural position')+kpi(p.overall,'Base OVR'));
    }
    const {name,tier,status}=collectionFilter, query=name.trim().toLowerCase();
    const source=status==='owned'?owned:status==='found'?found:Array.from({length:catalogSize},(_,i)=>i);
    const matching=source.filter(id=>(tier===''||collectionTier(id)===Number(tier))&&(!query||identityName(id).toLowerCase().includes(query)));
    const list=(status==='all'?matching:matching.sort((a,b)=>b-a)).slice(0,collectionLimit);
    return title+panel(`<div class="rtl-collection-progress">${collected.map((n,i)=>`<div>
      <strong class="rtl-tier-ink" data-tier="${i}">${rarities[i]}</strong><small>${seasonNumber(n)} / ${seasonNumber(amounts[i])}</small>
      <progress class="rtl-replay-progress" aria-label="${rarities[i]} discovered" value="${n}" max="${amounts[i]}"></progress></div>`).join('')}</div>`)+
      panel(`<form data-form="collection-filter" class="rtl-filter">${field('Name',input('name','search',name,'placeholder="Find a player"'))}
      ${field('Rarity',select('tier',[['','All rarities'],...rarities.map((r,i)=>[i,r])],tier))}
      ${field('Show',select('status',[['found','Discovered'],['owned','Currently owned'],['all','Full catalog']],status))}
      ${submit('Apply filters')}</form>`)+
      (list.length?`<div class="rtl-card-grid">${list.map(id=>card({id,player:id,skills:{}},data.team.colors,'collection-player',
        ownedSet.has(id)?'Owned':foundSet.has(id)?'Previously owned':'Undiscovered')).join('')}</div>`:empty('No matching players','Try another name or rarity.'))+
      (matching.length>list.length?btn('Show more players','collection-more'):'');
  }
  function collectionTier(id){
    let cutoff=0;
    return amounts.findIndex(amount=>id<(cutoff+=amount));
  }
  function packs(){
    const t=data.team;
    if(pack){
      const seen=new Map(pack.revealed.map(c=>[c.index,c]));
      const welcome=pack.kind==='welcome', daily=pack.kind==='daily', purchased=pack.kind==='purchase';
      const description=welcome?'One Uncommon and four Common players. Revealed players join your reserves.':
        daily?'Claimed '+esc(pack.day)+' · Added to your reserves':purchased?'Purchased '+date(pack.purchasedAt):
          'Week of '+esc(pack.season)+' · Finish #'+pack.place;
      const odds=welcome?'<p class="rtl-muted">Guaranteed four Common and one Uncommon across five recruiting roles. The pool is limited by position and rating.</p>':
        packOddsTable(daily?[95000,5000,0,0,0,0]:packOdds[pack.level]);
      return head(packTitle(pack),description,btn('All packs','pack-back'))+
        panel(`<details><summary>Pack odds and player pool</summary>${odds}</details>`)+
        `<div class="rtl-row">${!pack.claimed?btn('Reveal all','reveal','all','primary'):''}${daily?'':`<span class="rtl-muted">${seen.size}/${pack.size} cards revealed</span>`}</div>
        <div class="rtl-card-grid">${Array.from({length:pack.size},(_,i)=>{
          if(!seen.has(i))return `<button type="button" class="rtl-pack cardback" data-level="${pack.level}" data-kind="${welcome?'welcome':'league'}" data-action="reveal" data-value="${i}">${emblem(8)}<strong>Reveal card</strong><small>Card ${i+1}</small></button>`;
          const c=seen.get(i), fit=roleFits(own(c.id)||{...c,skills:{}},t,t.recruitingNeeds)[0];
          const note=(c.duplicate?'Duplicate · ':'')+(fit?rname(fit.role)+' '+fit.rating+(fit.delta>0?' · +'+fit.delta+' vs starter':''):'');
          return `<div class="rtl-reveal">${card({...c,skills:{}},t.colors,'player',note)}</div>`;
        }).join('')}</div>`;
    }
    const ordered=[...data.packs].sort((a,b)=>Number(a.claimed)-Number(b.claimed)||Number(b.kind==='welcome')-Number(a.kind==='welcome'));
    const viewing=oddsLevel??t.level;
    return head('Player packs',money(t.balance)+' available in your franchise',btn('Collection log','nav','collection'))+
      panel(head('Pack shop','Each pack contains three players. Promotion unlocks packs from higher leagues.')+
        leagues.map((league,level)=>tile(league+' pack',t.level<level?'Unlocks in '+league:'3 players · '+money(packPrices[level]),
          `<div class="rtl-row">${btn('Odds','pack-odds',level,viewing===level?'selected':'ghost')}${
          btn(t.level<level?'Locked':'Buy · '+money(packPrices[level]),'buy-pack',level,t.level===level?'primary':'',level>t.level||t.balance<packPrices[level])}</div>`)).join(''))+
      panel(head(leagues[viewing]+' pack odds','Three players per pack',btn('Draft room','nav','draft'))+packOddsTable(packOdds[viewing]),'rtl-pack-odds-panel')+
      (data.dailyRecruit?panel(dailyRecruitRow()):'')+
      head('Your packs')+
      (ordered.length?`<div class="rtl-card-grid">${ordered.map(p=>{
        const welcome=p.kind==='welcome', purchased=p.kind==='purchase';
        return `<button type="button" class="rtl-pack" data-level="${p.level}" data-kind="${welcome?'welcome':'league'}" data-action="open-pack" data-value="${esc(p.id)}">${emblem(8)}<strong>${packTitle(p)}</strong><small>${p.size} players · ${p.claimed?'Opened':welcome||purchased?'Ready to open':'Finish #'+p.place}</small><span>${welcome?'Franchise recruiting':purchased?date(p.purchasedAt):esc(p.season)}</span></button>`;
      }).join('')}</div>`:empty('No packs yet','Purchased packs will appear here.'))+
      (data.packNext?btn('Load older packs','packs-next'):'');
  }
  function draftRoom(){
    const board=detail, team=data.team;
    const header=head('Draft room',board?leagues[board.level]+' · Week of '+esc(board.week):'',btn('Packs','nav','packs'));
    if(!board)return header+empty('The draft opens after the season','Pick order follows the final standings in all three rounds.');
    const {order,picks,open,rank,onClock,turnUntil,queue}=board, count=order.length;
    const clubNames=new Map(order.map(c=>[c.id,c.name]));
    const round=Math.floor(picks.length/count)+1, pick=picks.length%count+1;
    const yourTurn=onClock?.id===team.id, availableOnClock=yourTurn&&getNow()<turnUntil;
    const owns=picks.filter(choice=>choice.club===team.id);
    const choices=draftPosition?open.filter(player=>identity(player).position===draftPosition):open;
    const pickLabel=choice=>choice.kind==='npc'?'NPC pick':choice.kind==='queue'?'From queue':choice.kind==='auto'?'Auto-pick':'Manager pick';
    const progress=panel(head(onClock?(yourTurn?'You’re on the clock':esc(onClock.name)+' is on the clock'):'Draft complete',
      onClock?`Round ${round} of ${draftRounds} · Pick ${pick} of ${count} · Your slot #${rank}`:'Three rounds · Your slot #'+rank,
      btn('Refresh board','draft-refresh'))+
      (onClock?`<p class="rtl-stakes">Pick deadline ${countdown(turnUntil)} · Draft closes ${date(board.closesAt)}</p>
        <p class="rtl-muted">Each manager gets up to 20 minutes. Save a ranked queue for picks you might miss.</p>`:'')+
      `<progress class="rtl-replay-progress" aria-label="Draft progress" value="${picks.length}" max="${count*draftRounds}"></progress>`,'rtl-draft-status');
    const personal=panel(head('Your picks',owns.length+' of '+draftRounds+' made')+
      (owns.length?owns.map(choice=>tile(esc(identity(choice.player).name),
        identity(choice.player).position+' · '+identity(choice.player).overall+' OVR · '+pickLabel(choice),btn('Player','player',choice.copy))).join(''):
        '<p class="rtl-muted">Your selections will join your reserves.</p>'));
    const log=panel(head('Draft order and results')+Array.from({length:draftRounds},(_,i)=>{
      const roundPicks=picks.slice(i*count,(i+1)*count);
      return `<details><summary>Round ${i+1} · ${roundPicks.length}/${count} picked</summary>${order.map((club,j)=>{
        const choice=roundPicks[j], prospect=choice&&identity(choice.player);
        return tile('#'+(j+1)+' '+esc(clubNames.get(club.id)),prospect?esc(prospect.name)+' · '+prospect.position+' · '+prospect.overall+' OVR · '+pickLabel(choice):club.npc?'NPC franchise':'Awaiting pick');
      }).join('')}</details>`;
    }).join(''));
    if(!onClock)return header+progress+personal+log;
    const shortlist=panel(head('Your ranked queue',queue.length+' of '+draftQueueLimit+' saved')+
      (queue.length?queue.map((player,index)=>tile((index+1)+'. '+esc(identity(player).name),identity(player).position+' · '+identity(player).overall+' OVR',
        `<div class="rtl-row">${btn('Move up','draft-move',index,'',index===0)}${btn('Remove','draft-remove',player)}</div>`)).join(''):
        '<p class="rtl-muted">Add prospects from the board. If you miss your turn, the draft takes your highest available choice or the best available player.</p>'));
    const prospect=draftProspect!==null&&open.includes(draftProspect)?draftProspect:null;
    const preview=prospect!==null?panel(head(esc(identity(prospect).name),'',btn('Back to board','draft-back'))+
      `<div class="rtl-card-profile">${card({id:prospect,player:prospect,skills:{}},team.colors,'')}</div>`+
      `<div class="rtl-row">${availableOnClock?btn('Draft '+esc(identity(prospect).name),'draft-pick',prospect,'primary'):''}
      ${btn(queue.includes(prospect)?'Remove from queue':'Add to queue',queue.includes(prospect)?'draft-remove':'draft-add',prospect,'',queue.length>=draftQueueLimit&&!queue.includes(prospect))}</div>`+
      roleFitPanel({id:prospect,player:prospect,skills:{}},team)):null;
    const prospects=preview||panel(head('Prospect pool',open.length+' of '+(open.length+picks.length)+' prospects available')+
      `<p class="rtl-muted">${rarities.map((r,i)=>r+' '+open.filter(id=>collectionTier(id)===i).length).join(' · ')}</p>`+
      `<form class="rtl-filter" data-form="draft-filter">${field('Position',select('position',[['','All positions'],...positions,'UTIL'],draftPosition))}<div>${submit('Filter prospects')}</div></form>`+
      (choices.length?`<div class="rtl-card-grid">${choices.slice(0,draftLimit).map(player=>card({id:player,player,skills:{}},team.colors,'draft-prospect',queue.includes(player)?'On your queue':'')).join('')}</div>`:
        '<p class="rtl-muted">No prospects match that position.</p>')+
      (choices.length>draftLimit?btn('Show more prospects','draft-more'):''));
    return header+progress+personal+prospects+shortlist+log;
  }
  function exhibition(){
    const x=detail,t=data.team, others=clubs.filter(c=>!c.npc&&c.id!==t.id);
    const limit=x.limit??3, {win,loss}=x.rewards??{win:300,loss:75};
    return head('Exhibitions','Experiment with your lineup and game plan any day.')+
      `<div class="rtl-grid">${panel(head('Random matchup',`${Math.max(0,limit-x.used)} of ${limit} paid games left today`)+
      `<p class="rtl-muted">Your league pays $${win} for a win or $${loss} for a loss. Paid games reset at midnight Central time.</p>`+
      `<div class="rtl-row">${btn('Play for rewards','exhibit','paid','primary',x.used>=limit)}${btn('Practice game','exhibit','practice')}</div>`)}${panel(head('Challenge a manager','Friendlies are played when the other manager accepts.')+
       (others.length?`<form data-form="challenge" class="rtl-form">${field('Human franchise',select('target',others.map(c=>[c.id,c.city+' '+c.name])))}<div>${submit('Send challenge')}</div></form>`:'<p class="rtl-muted">Other human franchises will appear here once they are founded.</p>'))}</div>`+
      panel(head('Challenges')+(x.incoming.length||x.outgoing.length?[...x.incoming,...x.outgoing].map(c=>tile(esc(c.source===t.id?'To '+c.targetName:'From '+c.sourceName),esc(c.status)+' · '+date(c.at),c.game?btn('Watch game','watch',c.game):c.target===t.id&&c.status==='pending'?`<div class="rtl-row">${btn('Accept','accept',c.id,'primary')}${btn('Decline','decline',c.id)}</div>`:'')).join(''):'<p class="rtl-muted">No challenges yet.</p>'))+
      panel(head('Exhibition games',x.reports.some(resultIsHidden)?'Score hidden for unwatched games':t.exhibitionRecord?t.exhibitionRecord.wins+' wins · '+t.exhibitionRecord.losses+' losses':'No games played yet')+x.reports.map(r=>scoreRow(r,names(),t.id)).join(''));
  }
  function games(){
    return head('Game center','Watch your official games or revisit a completed report.',btn('Full league schedule','nav','league'))+
      (data.recent.length?panel(data.recent.map(f=>scoreRow(f,names(),data.team.id)).join('')):empty('No completed official games','Play an exhibition to see a full match report.'))+
      btn('Exhibition results','nav','exhibition');
  }
  function replayBoard(){
    const g=detail, frame=plays[replayIndex], event=frame?.play;
    const finished=replayIndex>=plays.length-1&&replayIndex>=0, score=frame?.score||[0,0];
    const side=frame?.side??0, offense=g.teams[side], defense=g.teams[1-side];
    const note=event?gamePeriod(event.q)+' · '+gameClock(event.clock):'Q1 · 15:00';
    const yard=pos=>7+pos*.86;
    const spot=event&&fieldPosition(event.spot,offense.abbreviation,defense.abbreviation);
    const playType=event?.kind==='pass'?'Pass':event?.kind==='run'?'Run':event?.kind==='kickoff'?'Kickoff':attributeName(event?.kind||'kickoff');
    const duration=(replaySpeed===1?1150:replaySpeed===2?650:410)+'ms';
    const motion=frame?`style="--snap:${yard(frame.start)}%;--end:${yard(frame.end)}%;--via:${yard(frame.via??frame.end)}%;--motion:${duration}"`:'';
    const line=frame?.firstDown===null||!frame?'':`<i class="rtl-live-chain" style="left:${yard(frame.firstDown)}%"></i>`;
    const past=plays.slice(0,replayIndex+1).slice(-6).reverse();
    const direction=side===0?'→':'←';
    return head('Watch game',date(g.at),btn('Game center','nav','games'))+
      panel(`<div class="rtl-live-bar"><span>${finished?'Final':replayTimer?'Playing replay':'Game replay'}</span><b>${note}</b>
        <span>${event?.drive?'Drive '+event.drive:'Kickoff'}</span></div>
        <div class="rtl-live-score">${g.teams.map((team,i)=>`<div class="rtl-live-team ${event&&i===side?'possession':''}">${emblem(team.logo,team.colors)}
          <span><strong>${esc(team.abbreviation)}</strong><small>${esc(team.name)}</small></span><b>${score[i]}</b></div>`).join('')}</div>
        <div class="rtl-live-stadium" aria-hidden="true"><div class="rtl-live-turf" ${motion}>
          <div class="rtl-live-end left" style="--team:${esc(g.teams[1].colors?.[0]||'#34506a')}">${esc(g.teams[1].abbreviation)}</div>
          <div class="rtl-live-end right" style="--team:${esc(g.teams[0].colors?.[0]||'#34506a')}">${esc(g.teams[0].abbreviation)}</div>
          <div class="rtl-live-yardlines"></div>
          <div class="rtl-live-yards">${[10,20,30,40,50,40,30,20,10].map(y=>`<b>${y}</b>`).join('')}</div>
          <div class="rtl-live-yards bottom">${[10,20,30,40,50,40,30,20,10].map(y=>`<b>${y}</b>`).join('')}</div>
          ${frame?`<i class="rtl-live-snap"></i>${line}<i class="rtl-live-track" style="left:${yard(Math.min(frame.start,frame.end))}%;width:${Math.abs(frame.end-frame.start)*.86}%"></i>
            <span class="rtl-live-marker ${frame.flight?'flight':''}`+(frame.via!==null?' return':'')+`"><i></i></span>
            ${frame.signal?`<b class="rtl-live-call">${esc(frame.signal)}</b>`:''}`:`<span class="rtl-live-call pregame">Ready for kickoff</span>`}
        </div></div>
        <div class="rtl-live-play"><div class="rtl-live-situation"><span>${event?esc(offense.abbreviation)+' '+direction:'Kickoff'}</span>
          <span>${event?.offense?event.down+' &amp; '+event.need+' · '+esc(spot):esc(playType)}</span></div>
          <strong>${event?eventDescription(event,g.names):'Start the replay to follow every snap.'}</strong></div>
        <div class="rtl-row rtl-live-controls">
          ${btn(replayTimer?'Pause':replayIndex<0?'Play game':'Play','replay-toggle','','primary',finished)}
          ${btn('Next play','replay-next','','',finished)}${btn('Next drive','replay-drive','','ghost',finished)}
          ${btn(replaySpeed+'× speed','replay-speed','','ghost')}${btn(finished?'Match report':'Skip to final','replay-finish','','ghost')}
        </div>
        <progress class="rtl-replay-progress" aria-label="Replay progress" value="${replayIndex+1}" max="${Math.max(1,plays.length)}"></progress>`,'rtl-watch')+
      (past.length?panel(head('Recent plays')+past.map(({play:e})=>`<div class="rtl-report-event"><small>${gamePeriod(e.q)} · ${gameClock(e.clock)}</small><div>${eventDescription(e,g.names)}</div></div>`).join('')):'');
  }
  function replayNext(to=replayIndex+1){
    replayIndex=Math.min(to,plays.length-1);
    if(replayIndex>=plays.length-1){
      pauseReplay();
      revealResult(detail.id);
    }
  }
  function replayDrive(){
    const active=plays[replayIndex]?.play;
    const next=active?plays.findIndex(({play},i)=>i>replayIndex&&(play.drive!==active.drive||play.q!==active.q)):0;
    if(next>=0)replayNext(next);
    else replayNext(plays.length-1);
  }
  function runReplay(){
    replayTimer=setInterval(()=>{
      if(disposed||!active()||page!=='watch'){pauseReplay();return;}
      if(document.visibilityState==='hidden')return;
      const focused=document.activeElement?.dataset.action;
      replayNext();render();
      if(focused?.startsWith('replay-'))host.querySelector(`[data-action="${focused}"]`)?.focus({preventScroll:true});
    },replaySpeed===1?1800:replaySpeed===2?1000:600);
  }
  function replayToggle(){
    if(replayTimer){pauseReplay();return;}
    if(replayIndex<0)replayNext();
    if(replayIndex<plays.length-1)runReplay();
  }
  function cycleReplaySpeed(){
    replaySpeed=replaySpeed===4?1:replaySpeed*2;
    if(replayTimer){pauseReplay();runReplay();}
  }
  function replayFinish(){
    pauseReplay();
    revealResult(detail.id);
    page='report';
    reportTab='summary';reportQuarter='all';
    window.scrollTo(0,0);
  }
  function gameDebrief(g){
    const side=g.teams.findIndex(t=>t.id===data.team.id);
    const turns=(timeline||gameTimeline(g.events)).turns;
    const list=turns.map(({label,event,score})=>tile(esc(label),
      `${gamePeriod(event.q)} · ${gameClock(event.clock)} · ${score.join('–')}`,`<span class="rtl-turn-play">${eventDescription(event,g.names)}</span>`)).join('');
    if(side<0)return list?panel(head('Turning points')+list):'';
    const us=g.team[side],them=g.team[1-side];
    const explosive=g.events.filter(e=>e.side===1-side&&e.kind==='pass'&&e.complete&&e.yards>=20).length;
    const notes=[];
    if(them.third)notes.push(`They converted ${them.thirdMade} of ${them.third} third downs.`);
    if(explosive)notes.push(`Your defense allowed ${explosive} ${explosive===1?'completion':'completions'} of 20+ yards.`);
    if(us.turnovers||them.turnovers)notes.push(`You gave up ${us.turnovers} ${us.turnovers===1?'turnover':'turnovers'} and forced ${them.turnovers}.`);
    return panel(head('Turning points')+list+
      (notes.length?`<p class="rtl-muted">${esc(notes.join(' '))}</p>`:'')+
      `<div class="rtl-row">${btn('Review game plan','nav','plan')}${btn('Review lineup','nav','depth')}</div>`);
  }
  function report(){
    const g=detail,[a,b]=g.teams,h=g.team[0],v=g.team[1],half=g.quarters.home;
    const top=Object.entries(g.players).map(([id,p])=>[id, (p.passYards||0)*.08+(p.rushYards||0)*.2+(p.receiveYards||0)*.19+(p.tackles||0)*2+(p.touchdowns||0)*6+(p.sacks||0)*8+(p.interceptions||0)*8]).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const name=id=>esc(g.names[id]||'Emergency squad player');
    const teamsMap=Object.fromEntries(g.teams.map((t,i)=>[t.id,i]));
    const allStats=Object.entries(g.players).filter(([id])=>g.names[id]).sort((a,b)=>(b[1][reportSort]||0)-(a[1][reportSort]||0));
    const sclock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    const statTable=[['Total yards',h.yards,v.yards],['Passing',h.passYards,v.passYards],['Rushing',h.rushYards,v.rushYards],['Completion rate',pct(h.completion,h.pass),pct(v.completion,v.pass)],['Third down',h.thirdMade+'/'+h.third,v.thirdMade+'/'+v.third],['Red-zone TDs',h.redTD+'/'+h.redTrips,v.redTD+'/'+v.redTrips],['Turnovers',h.turnovers,v.turnovers],['Sacks',h.sacks,v.sacks],['Penalties',h.penalties+'–'+h.penaltyYards,v.penalties+'–'+v.penaltyYards],['Possession',sclock(h.poss),sclock(v.poss)]];
    const content={
      summary:()=>gameDebrief(g)+panel(head('Team comparison')+table(['',''+esc(a.abbreviation),esc(b.abbreviation)],statTable))+
        panel(head('Coaching analysis')+`<p>${cleanName(g.teams[g.winner])} won ${g.score[g.winner]}–${g.score[1-g.winner]}. ${h.turnovers!==v.turnovers?'The turnover margin favored '+cleanName(h.turnovers<v.turnovers?a:b)+'.':''}</p><p class="rtl-muted">${esc(a.abbreviation)} threw on ${pct(h.pass,h.pass+h.run)} of run/pass plays and converted ${pct(h.thirdMade,h.third)} on third down. ${esc(b.abbreviation)} threw on ${pct(v.pass,v.pass+v.run)} and converted ${pct(v.thirdMade,v.third)}.</p>`+
        '<h3>Top performers</h3>'+top.map(([id])=>tile(name(id),Object.entries(g.players[id]).filter(([k,n])=>['passYards','rushYards','receiveYards','sacks','tackles','interceptions'].includes(k)&&n).map(([k,n])=>n+' '+statName(k).toLowerCase()).join(' · '))).join(''))+
        panel(head('Scoring summary')+g.scoring.map(e=>tile(eventDescription(e,g.names),'Q'+e.q+' · '+sclock(e.clock)+' · '+esc(g.teams[e.side].abbreviation))).join('')),
      box:()=>panel(head('Individual box score')+`<form data-form="box-sort" class="rtl-filter">${field('Sort by',select('sort',counters.map(c=>[c,statName(c)]),reportSort))}${submit('Sort players')}</form>`+
        allStats.map(([id,s])=>`<details><summary>${name(id)} · ${s[reportSort]||0} ${statName(reportSort).toLowerCase()}</summary><div class="rtl-grid">${Object.entries(s).filter(([,n])=>n).map(([k,n])=>`<div class="rtl-stat">${statName(k)}<b>${n}</b></div>`).join('')}</div></details>`).join('')),
      play:()=>panel(head('Play by play')+`<div class="rtl-segment">${['all',...new Set(g.events.map(e=>String(e.q)))].map(q=>chip(q==='all'?'All':'Q'+q,'report-quarter',q,reportQuarter)).join('')}</div>`+
        g.events.filter(e=>reportQuarter==='all'||String(e.q)===reportQuarter).map(e=>`<div class="rtl-report-event"><small>Q${e.q} ${sclock(e.clock)}</small><div>${eventDescription(e,g.names)}<br><small>${e.oform?esc(e.oform+' · '+e.dform+' · '+e.coverage)+' · ':''}${e.down} &amp; ${e.need} at ${e.spot}</small></div></div>`).join('')),
      drives:()=>panel(head('Drive summaries')+g.drives.map(d=>tile(esc(g.teams[d.side].abbreviation)+' · '+esc(d.outcome||'End of period'),`Q${d.quarter} · Start ${d.start} · ${d.plays} plays · ${d.yards} yd · ${sclock(d.seconds)}`)).join('')),
      usage:()=>panel(head('Player participation','Energy shown at the final whistle.')+g.participation.map((side,i)=>`<details ${i===0?'open':''}><summary>${esc(g.teams[i].abbreviation)}</summary>${table(['Player','Snaps','Energy'],Object.entries(side).sort((a,b)=>b[1].snaps-a[1].snaps).map(([id,x])=>[name(id),x.snaps,x.energy+'%']))}</details>`).join(''))
    };
    return head('Final score',esc(g.type==='official'?leagues[g.level]+' · '+g.season:'Exhibition')+' · '+date(g.at),
      `<div class="rtl-row">${btn('Watch replay','replay-start')}${btn('Game center','nav','games')}</div>`)+
      panel(matchup(a,b,g.score)+table(['Team',...half.map((_,i)=>i>=4?'OT'+(i-3):'Q'+(i+1)),'Final'],g.teams.map(t=>[esc(t.abbreviation),...(t.id===a.id?g.quarters.home:g.quarters.away),g.score[teamsMap[t.id]]])))+
      `<div class="rtl-segment">${[['summary','Summary'],['box','Box score'],['play','Plays'],['drives','Drives'],['usage','Participation']].map(([k,v])=>chip(v,'report-tab',k,reportTab)).join('')}</div>`+
      content[reportTab]();
  }
  function statisticsPage(){
    const d=detail;
    return head('Statistics','Official league leaders and franchise production.')+
      panel(`<form data-form="stats-filter" class="rtl-filter">${field('Category',select('category',Object.entries(statLabel),d.category))}
      ${field('League',select('level',leagues.map((l,i)=>[i,l]),statistics.level??data.team.level))}
      ${field('Season beginning',input('week','date',d.period==='all-time'?'':d.period))}<label class="rtl-check"><input type="checkbox" name="allTime" ${statistics.allTime?'checked':''}> All-time records</label><label class="rtl-check"><input type="checkbox" name="team" ${statistics.team?'checked':''}> My franchise</label>${submit('Update leaders')}</form>`)+
      (d.rows.length?panel(table(['Player','Club',statLabel[d.category]],d.rows.map(x=>[esc(identity(x.player).name),esc(names()[x.owner]?.abbreviation||x.owner.slice(0,7)),x[d.category]]))):empty('No totals for this selection','Official leaderboards update when games finish.'));
  }
  function history(){
    const d=detail, t=data.team;
    const totals=d.results.reduce((a,r)=>(a[0]+=Number(r.place===1),a[1]+=Number(r.next>r.level),a[2]+=Number(r.next<r.level),a),[0,0,0]);
    const historic=[...d.results].reverse(), firstTitle=historic.find(r=>r.place===1)||t.firstTitle;
    const earnedPromotion=historic.find(r=>r.next>r.level);
    const firstPromotion=earnedPromotion?{week:earnedPromotion.week,level:earnedPromotion.next}:t.firstPromotion;
    const milestones=[t.firstWin&&tile('First official win',date(t.firstWin.at),btn('Watch game','watch',t.firstWin.id)),
      firstPromotion&&tile('First promotion','Week of '+esc(firstPromotion.week)+' · '+leagues[firstPromotion.level]),
      firstTitle&&tile('First championship','Week of '+esc(firstTitle.week)+' · '+leagues[firstTitle.level])].filter(Boolean);
    return head('Trophy room','Franchise history and financial activity.')+
      `<div class="rtl-kpis">${kpi(totals[0],'Titles')}${kpi(totals[1],'Promotions')}${kpi(totals[2],'Relegations')}${kpi((t.record?.wins||0)+'–'+(t.record?.losses||0),'Official record')}</div>`+
      panel(head('Franchise firsts')+(milestones.length?milestones.join(''):'<p class="rtl-muted">Your first official win, promotion, and title will appear here.</p>'))+
      panel(head('Retired numbers')+(t.retiredNumbers?.length?
        [...t.retiredNumbers].sort((a,b)=>a.number-b.number).map(h=>tile(esc(identity(h.player).name),date(h.at),`<strong class="rtl-retired-number">#${h.number}</strong>`)).join(''):
        '<p class="rtl-muted">Honor a player from their profile after 14 days with the club and 200 official snaps.</p>'))+
      panel(head('Season finishes')+(d.results.length?d.results.map(r=>tile('#'+r.place+' · '+leagues[r.level],r.week+(r.next!==r.level?' · Moved to '+leagues[r.next]:''))).join(''):'<p class="rtl-muted">Your first finish is recorded when a season ends.</p>'))+
      panel(head('Head-to-head records')+(d.headToHead?.length?d.headToHead.map(r=>tile(esc(r.name),r.wins+'–'+r.losses+(r.lastPlayoffLoss?' · Last playoff loss '+esc(r.lastPlayoffLoss.week):''),btn('Last meeting','watch',r.lastGame))).join(''):'<p class="rtl-muted">Official opponents appear here after kickoff.</p>'))+
      panel(head('Transaction ledger',money(t.balance)+' available')+(d.ledger.length?d.ledger.map(l=>tile(esc(l.kind),date(l.at)+(l.detail?' · '+esc(l.detail):''),`<strong>${l.delta<0?'−':'+'}${money(Math.abs(l.delta))}</strong>`)).join(''):'<p class="rtl-muted">No transactions recorded.</p>'));
  }
  function render(){
    if(disposed||!active())return;
    const oldScroll=window.scrollY;
    let html;
    if(!data){
      const guest=store.offline;
      html=hero('The Rec Club','Road to<br>the League','Build your team. Earn your place.')+
        panel(head(guest?'Sign in to play':error?'The football clubhouse is unavailable':'Connecting to your franchise')+
        `<p class="rtl-muted">${guest?'Use your Rec Club account for your franchise, weekly competitions and player market.':error?'The league service could not be reached.':'Loading your Rec Club account and league data.'}</p>`+
        (guest?`<button type="button" class="rtl-b primary" data-action="sign-in">Return to sign in</button>`:error?btn('Try again','reload','','primary'):'')+btn('The Rec Club','hub'));
    }else if(!data.team){
      html=hero('The Rec Club','Road to<br>the League','Build your team. Earn your place.')+
        panel(head('Found your franchise','Start in High School with a 53-player roster, a five-player welcome pack, and $1,000.')+teamForm(null,'create'));
    }else{
      const content={home:office,roster,depth,plan,training,player,market,league,scouting,packs,collection:collectionLog,draft:draftRoom,exhibition,games,watch:replayBoard,report,statistics:statisticsPage,history,
        settings:()=>head('Franchise settings','Road to the League · Version '+VERSION)+panel(teamForm(data.team,'settings'))+btn('Return to The Rec Club','hub'),
        more:()=>head('Franchise menu')+`<div class="rtl-grid">${modes.map(([k,l,i])=>btn(ico(i)+' '+esc(l),'nav',k)).join('')}</div>`};
      const needs=['player','league','exhibition','watch','report','statistics','history','collection'];
      const view=needs.includes(page)&&!detail?empty(error?'Page unavailable':'Loading league data',error?esc(error):''):content[page]();
      html=`<div class="rtl-shell">${nav()}<div class="rtl-content">${view}</div></div>`;
    }
    host.classList.toggle('rtl-reduced',data?.team?.preferences?.motion===false);
    host.innerHTML=html+`<p class="rtl-error" role="alert">${esc(error)}</p><output class="rtl-status" role="status" aria-live="polite">${esc(info)}</output>`;
    tickers();
    if(oldScroll>0)window.scrollTo(0,oldScroll);
  }
  function tickers(){
    host.querySelectorAll('[data-countdown]').forEach(n=>n.textContent=countdownText(Number(n.dataset.countdown),getNow()));
    const recruit=host.querySelector('[data-recruit-reset]');
    if(!working&&recruit&&getNow()>=Number(recruit.dataset.recruitReset))render();
  }
  async function navigation(next,value){
    const old=page;
    goPage(next);
    filter=old===page?filter:{};
    if(next!=='packs')pack=null;
    if(next==='draft'&&old!==next){draftPosition='';draftLimit=18;draftProspect=null;}
    render();
    if(next==='league'){
      detail=await call('league',{level:leagueLevel,week:leagueWeek||undefined});
      clubs=[...new Map([...clubs,...detail.teams].map(t=>[t.id,t])).values()];
    }else if(next==='market'){
      const key=JSON.stringify(filter);
      if(marketKey!==key||!marketData){marketData=await call('markets');marketKey=key;}
    }else if(next==='collection'){
      collectionChoice=null;
      detail=collectionData??=await call('collection');
    }else if(next==='draft')detail=await call('draft');
    else if(next==='scouting'&&value)detail=await call('scouting',{id:value});
    else if(next==='exhibition'){
      const [games,humans]=await Promise.all([call('exhibitions'),call('clubs')]);
      detail=games;clubs=[...new Map([...clubs,...humans].map(t=>[t.id,t])).values()];
    }else if(next==='player'){detail=await call('profile',{id:value});selected=value;}
    else if(next==='report'||next==='watch'){
      detail=await call('report',{id:value});
      timeline=gameTimeline(detail.events);
      plays=replayPlays(detail.events);
      replayIndex=-1;
      if(next==='report')revealResult(value);
      reportTab='summary';reportQuarter='all';
    }
    else if(next==='history')detail=await call('history');
    else if(next==='statistics')detail=await call('leaders',{level:data.team.level,...statistics});
    window.scrollTo(0,0);
  }
  async function operation(elem, fn){
    if(working)return;
    working=true;error='';
    if(elem){elem.disabled=true;elem.setAttribute('aria-busy','true');}
    try{await fn();}
    catch(e){error=e?.message==='Failed to fetch'?'The league service could not be reached. Check your connection and try again.':(e?.message||'Try again shortly.');}
    finally{working=false;render();}
  }
  async function mutation(mode,payload,label,refresh=true){
    const token=JSON.stringify([mode,payload]);
    if(lastAction?.key!==token)lastAction={key:token,nonce:crypto.randomUUID()};
    const response=await manage(mode,payload,lastAction.nonce);
    lastAction=null;
    if(['dailyRecruit','reveal','buy','sell'].includes(mode))collectionData=null;
    if(refresh)await update();
    if(label)tell(label);
    return response;
  }
  function showPack(value){
    if(!value)return;
    goPage('packs');pack=value;
    window.scrollTo(0,0);
  }
  const actionHandlers={
    hub:()=>go('hub'),
    'sign-in':async()=>{await store.logout();go('auth');},
    reload:async()=>{await update();},
    nav:navigation,
    'roster-mode':async v=>{rosterMode=v;catalogVisible=18;},
    'roster-expand':async()=>{catalogVisible+=24;},
    'reserve-next':async()=>{
      const next=await call('reserve',{after:data.reserveNext});
      data.reserve.push(...next.rows);data.reserveNext=next.next;catalogVisible+=24;
    },
    player:v=>navigation('player',v), scout:v=>navigation('scouting',v), report:v=>navigation('report',v),watch:v=>navigation('watch',v),
    'replay-start':()=>{page='watch';replayIndex=-1;window.scrollTo(0,0);},
    'replay-next':()=>{pauseReplay();replayNext();},'replay-drive':()=>{pauseReplay();replayDrive();},'replay-toggle':replayToggle,
    'replay-speed':cycleReplaySpeed,'replay-finish':replayFinish,
    'depth-mode':async v=>{depthMode=v;},'depth-tab':async v=>{depthTab=v;},
    'auto-depth':v=>mutation('depth',{auto:v,exhibition:depthMode==='exhibition'},'Recommended lineup saved.'),
    'lineup-open':role=>{
      lineupRole=role;lineupQuery='';lineupPool='active';lineupScroll=window.scrollY;
      window.scrollTo(0,0);
    },
    'lineup-close':closeLineup,
    'lineup-pool':v=>{lineupPool=v;},
    'lineup-select':async id=>{
      const copy=own(id), swap=lineupSwap(copy);
      const payload={id,role:lineupRole,exhibition:depthMode==='exhibition',move:true,swap:swap?.id};
      await mutation(copy.active?'assignRole':'activate',payload,identity(copy.player).name+' starts at '+rname(lineupRole)+'.');
      closeLineup();
    },
    'plan-mode':async v=>{planMode=v;detail=null;},
    'load-preset':async v=>{detail={preset:data.team.presets[v]};},
    'delete-preset':async v=>{await mutation('deletePreset',{name:v},'Preset removed.');detail=null;},
    upgrade:async()=>{
      if(window.confirm('Upgrade the training facility for '+money(upgradeCost(data.team.facility))+'?'))await mutation('upgrade',{},'Training facility upgraded.');
    },
    'select-train':async v=>{trainingId=v;await navigation('training');},
    'pick-trainee':async id=>{
      trainingId=id;
      requestAnimationFrame(()=>host.querySelector('[data-training-focus]')?.focus());
    },
    'clear-trainee':async()=>{
      trainingId='';
      requestAnimationFrame(()=>host.querySelector('[name="training-name"]')?.focus());
    },
    'training-more':async()=>{trainingLimit+=trainingPageSize;},
    'start-role':role=>startRole(role),
    'recruit-market':v=>{filter={...filter,recruitRole:v};compare=null;},
    'move-reserve':async v=>{await mutation('reserve',{id:v},'Player moved to reserve.');detail=await call('profile',{id:v});},
    activate:async v=>{await mutation('activate',{id:v},'Player activated.');detail=await call('profile',{id:v});},
    sell:async v=>{
      if(!window.confirm('Permanently sell '+identity(detail.copy.player).name+'?'))return;
      await mutation('sell',{id:v,confirm:true},'Player sold.');await navigation('roster');
    },
    'cancel-list':async v=>{
      await mutation('cancel',{id:v},'Listing canceled.');
      if(page==='player')detail=await call('profile',{id:v});
      else {marketData=await call('markets',marketPayload());compare=null;}
    },
    buy:async v=>{
      const listing=marketData.rows.find(l=>l.id===v);
      if(!window.confirm('Buy '+listing.name+' for '+money(listing.price)+'?'))return;
      await mutation('buy',{id:v},'Player added to reserve.');
      marketData=await call('markets',marketPayload());compare=null;
    },
    compare:async v=>{compare=v||null;if(compare)window.scrollTo(0,0);},
    'market-next':async()=>{
      const more=await call('markets',{...marketPayload(),after:marketData.next});
      marketData={rows:[...marketData.rows,...more.rows],next:more.next};
    },
    'league-tab':async v=>{leagueTab=v;},
    'report-tab':async v=>{reportTab=v;},'report-quarter':async v=>{reportQuarter=v;},
    'open-pack':async v=>showPack(data.packs.find(p=>p.id===v)),
    'pack-back':async()=>{pack=null;},
    'pack-odds':v=>{
      oddsLevel=Number(v);
      requestAnimationFrame(()=>host.querySelector('.rtl-pack-odds-panel')?.scrollIntoView({block:'nearest'}));
    },
    'collection-player':v=>{collectionChoice=Number(v);window.scrollTo(0,0);},
    'collection-back':()=>{collectionChoice=null;},
    'collection-refresh':async()=>{detail=collectionData=await call('collection');},
    'collection-more':()=>{collectionLimit+=24;},
    'buy-pack':async value=>{
      const level=Number(value);
      if(window.confirm('Buy a '+leagues[level]+' pack for '+money(packPrices[level])+'?'))
        showPack(await mutation('buyPack',{level},'Pack purchased.'));
    },
    'packs-next':async()=>{
      const next=await call('packs',{after:data.packNext});
      data.packs=[...new Map([...data.packs,...next.rows].map(p=>[p.id,p])).values()];
      data.packNext=next.next;
    },
    'draft-prospect':player=>{draftProspect=Number(player);window.scrollTo(0,0);},
    'draft-back':()=>{draftProspect=null;},
    'draft-more':()=>{draftLimit+=18;},
    'draft-refresh':async()=>{detail=await call('draft');},
    'draft-add':v=>saveDraftQueue([...detail.queue,Number(v)]),
    'draft-remove':v=>saveDraftQueue(detail.queue.filter(id=>id!==Number(v))),
    'draft-move':async v=>{
      const i=Number(v), queue=[...detail.queue];
      if(i<=0||i>=queue.length)return;
      [queue[i-1],queue[i]]=[queue[i],queue[i-1]];
      await saveDraftQueue(queue);
    },
    'draft-pick':async v=>{
      const player=Number(v);
      if(!window.confirm('Use this pick on '+identity(player).name+'?'))return;
      detail=await call('draftPick',{board:detail.id,turn:detail.picks.length,player});
      collectionData=null;
      draftProspect=null;
      await update();
      tell(identity(player).name+' joins your reserves.');
    },
    'claim-daily':async()=>showPack(await mutation('dailyRecruit',{},'Daily recruit added to reserves.')),
    'view-daily':async()=>showPack(todaysRecruit()),
    reveal:async v=>{pack=await mutation('reveal',{id:pack.id,...(v==='all'?{all:true}:{index:Number(v)})},'');},
    exhibit:async v=>playExhibition(v),
    accept:async v=>playExhibition('accept',v),
    decline:async v=>{await playExhibition('decline',v);await navigation('exhibition');}
  };
  function closeLineup(){
    const role=lineupRole;
    lineupRole='';
    requestAnimationFrame(()=>{
      window.scrollTo(0,lineupScroll);
      host.querySelector(`[data-action="lineup-open"][data-value="${role}"]`)?.focus({preventScroll:true});
    });
  }
  async function saveDraftQueue(players){
    detail=await call('draftQueue',{board:detail.id,players});
    tell('Draft queue saved.');
  }
  function marketPayload(){
    return {sort:filter.sort,tier:filter.rarity?Number(filter.rarity):null,position:filter.position};
  }
  async function startRole(role,swap){
    const copy=detail.copy;
    await mutation(copy.active?'assignRole':'activate',{id:copy.id,role,swap},'Starter assigned at '+rname(role)+'.');
    detail=await call('profile',{id:copy.id});
  }
  async function playExhibition(mode,challenge){
    const token='exhibit:'+mode+':'+(challenge||'');
    if(lastAction?.key!==token)lastAction={key:token,nonce:crypto.randomUUID()};
    const result=await call('exhibition',{mode,challenge},lastAction.nonce);
    lastAction=null;
    await update();
    if(result.id){await navigation('watch',result.id);tell(result.paid?'Daily exhibition recorded.':'Exhibition ready to watch.');}
  }
  const asProfile=f=>({name:f.name,city:f.city,abbreviation:f.abbreviation.toUpperCase(),logo:Number(f.logo),colors:[f.primary,f.secondary],
    motion:!!f.motion,compact:!!f.compact,notifications:!!f.notifications});
  const forms={
    create:async f=>{await mutation('create',asProfile(f),'Your franchise is ready.');},
    settings:async f=>{await mutation('settings',asProfile(f),'Settings saved.');},
    'roster-filter':async f=>{filter=f;catalogVisible=18;},
    'collection-filter':f=>{collectionFilter=f;collectionLimit=24;},
    'market-filter':async f=>{filter={...f,recruitRole:filter.recruitRole};marketData=await call('markets',marketPayload());marketKey=JSON.stringify(filter);compare=null;},
    'recruiting-needs':async f=>{await mutation('recruitingNeeds',{roles:[...new Set([f['need-0'],f['need-1'],f['need-2']].filter(Boolean))]},'Recruiting needs saved.');},
    'draft-filter':async f=>{draftPosition=f.position;draftLimit=18;},
    'start-role':async f=>{await startRole(f.role,f.swap);},
    'retire-number':async f=>{
      if(window.confirm('Add #'+f.number+' and '+identity(detail.copy.player).name+' to the Trophy Room?'))
        await mutation('retireNumber',{id:detail.copy.id,number:Number(f.number)},'Number retired in the Trophy Room.');
    },
    'league-filter':async f=>{const next=Number(f.level),different=next!==leagueLevel;leagueLevel=next;leagueWeek=different?'':f.week;await navigation('league');},
    'stats-filter':async f=>{statistics={level:Number(f.level),team:!!f.team,allTime:!!f.allTime,category:f.category,week:f.week||undefined};await navigation('statistics');},
    'box-sort':async f=>{reportSort=f.sort;},
    plan:async f=>{
      const plan=Object.fromEntries(Object.keys(DEFAULT_PLAN).map(k=>[k,Number(f[k])]));
      await mutation('plan',{plan,exhibition:planMode==='exhibition',preset:f.preset.trim()},'Game plan saved.');detail=null;
    },
    depth:async f=>{
      const exhibition=depthMode==='exhibition',depth={...currentDepth()};
      for(const r of Object.keys(roles)){
        if(!Object.hasOwn(f,r+'-0'))continue;
        const starter=f[r+'-0']||null;
        const backups=[...new Set([f[r+'-1'],f[r+'-2'],...(depth[r]?.slice(3)||[])].filter(id=>id&&id!==starter))];
        depth[r]=starter||backups.length?[starter,...backups.slice(0,8)]:[];
      }
      await mutation('depth',{depth,exhibition},'Depth chart saved.');
    },
    train:async f=>{
      await mutation('train',{id:trainingId,attribute:f['train-attribute']},'Training started.');
      trainingId='';
    },
    swap:async f=>{
      await mutation('activate',{id:selected,swap:f.swap},'Active roster updated.');
      detail=await call('profile',{id:selected});
    },
    'list-player':async f=>{
      await mutation('list',{id:selected,price:Number(f.price)},'Player listed for sale.');
      detail=await call('profile',{id:selected});
    },
    challenge:async f=>{
      const key='challenge:'+f.target;
      if(lastAction?.key!==key)lastAction={key,nonce:crypto.randomUUID()};
      await call('challenge',{target:f.target},lastAction.nonce);lastAction=null;
      await navigation('exhibition');tell('Challenge sent.');
    }
  };
  function clicked(e){
    const b=e.target.closest('[data-action]');
    if(!b||!host.contains(b)||!actionHandlers[b.dataset.action])return;
    e.preventDefault();
    operation(b,()=>actionHandlers[b.dataset.action](b.dataset.value));
  }
  function submitted(e){
    const form=e.target, handler=forms[form.dataset.form];
    if(!handler)return;
    e.preventDefault();
    operation(form.querySelector('[type=submit]'),()=>handler(Object.fromEntries(new FormData(form))));
  }
  function changed(e){
    const {name,value}=e.target;
    if(name==='training-position'||name==='training-group'){
      trainingFilter[name==='training-position'?'position':'group']=value;
      refreshTrainingResults();
    }else if(name==='train-attribute'){
      trainingAttribute=value;
      render();
      host.querySelector('[name="train-attribute"]')?.focus({preventScroll:true});
    }
  }
  function refreshTrainingResults(){
    trainingLimit=trainingPageSize;
    const results=host.querySelector('[data-training-results]');
    if(results)results.innerHTML=trainingResults();
  }
  function edited(e){
    if(e.target.name==='training-name'){
      trainingFilter.name=e.target.value;
      refreshTrainingResults();
    }
    if(e.target.name==='lineup-query'){
      lineupQuery=e.target.value;
      host.querySelector('[data-lineup-choices]').innerHTML=lineupChoices();
    }
    if(e.target.type==='range'){
      const {name,value,form}=e.target;
      e.target.nextElementSibling.value=value+(['pass',...passDepths].includes(name)?'%':'');
      if(name==='pass'){
        form.querySelector('[data-run]').textContent='Run '+(100-Number(value))+'%';
        form.querySelector('[data-pass]').textContent='Pass '+value+'%';
      }else if(passDepths.includes(name)){
        const weights=Object.fromEntries(passDepths.map(key=>[key,Number(form.elements[key].value)]));
        const mix=passMix(weights,name);
        for(const [key,percent] of Object.entries(mix)){
          const slider=form.elements[key], segment=form.querySelector(`[data-mix="${key}"]`);
          slider.value=percent;
          slider.nextElementSibling.value=percent+'%';
          segment.textContent=attributeName(key)+' '+percent+'%';
        }
      }
    }
    if(['primary','secondary'].includes(e.target.name)){
      const form=e.target.form, colors=[form.elements.primary.value,form.elements.secondary.value];
      form.querySelectorAll('[data-logo]').forEach(node=>{node.innerHTML=emblem(Number(node.dataset.logo),colors);});
    }
  }
  host.addEventListener('click',clicked);host.addEventListener('submit',submitted);
  host.addEventListener('change',changed);host.addEventListener('input',edited);
  const interval=setInterval(()=>{
    tickers();
    const now=getNow(), scheduled=data?.upcoming?.[0]?.scheduled;
    if(page==='home'&&!working&&scheduled&&now>=scheduled&&now-scheduled<900000&&now-lastKickoffRefresh>=45000){
      lastKickoffRefresh=now;
      operation(null,update);
    }
    if(page==='draft'&&detail?.onClock&&!working&&document.visibilityState==='visible'&&now-lastDraftRefresh>=30000&&
      (detail.onClock.id!==data.team.id||now>=detail.turnUntil)){
      lastDraftRefresh=now;
      const previous=detail;
      call('draft').then(board=>{
        if(!working&&page==='draft'&&detail===previous&&board?.picks.length!==previous.picks.length){detail=board;render();}
      }).catch(()=>{});
    }
  },15000);
  render();
  if(!store.offline){
    try{
      await update();

    }catch(e){error=e.message||'Football service unavailable.';}
    render();
  }
  return ()=>{
    disposed=true;clearInterval(interval);clearTimeout(flashTimer);pauseReplay();
    if(active())host.classList.remove('rtl','rtl-reduced');
    host.removeEventListener('click',clicked);host.removeEventListener('submit',submitted);
    host.removeEventListener('change',changed);host.removeEventListener('input',edited);
  };
}
