import {VERSION as CRITTERFORGE_VERSION} from './critterforge/version.mjs?v=1.0.1';
import {Store,VERSION,humanError} from './store.mjs?v=1.2.0';
import {newRound} from './golf.mjs?v=1.2.0';
import {surface} from './courses.mjs?v=1.2.0';
import {mountGame} from './play.mjs?v=1.2.0';
import {mountEditor} from './editor.mjs?v=1.2.0';
import {setupClub,hero} from './club.mjs?v=1.5.1';
import {setupCompetition} from './competition.mjs?v=1.2.0';
import {$,btn,icon,esc,routeButton,toast,listen,working,heading} from './ui.mjs?v=1.2.0';

const host=$('#app'), top=$('#top'), bottom=$('#bottom');
const GARDEN_HASH='#backyard-bounty';
const RTL_HASH='#road-to-the-league';
const CRITTERFORGE_HASH='#critterforge';
const clubGames={garden:GARDEN_HASH,rtl:RTL_HASH,critterforge:CRITTERFORGE_HASH};
const landing=()=>Object.keys(clubGames).find(key=>clubGames[key]===location.hash)??'hub';
let active='auth', stamp=0, cleanup=()=>{}, syncLabel='Connecting', authMode='signin', authError='', unread=false, authReady=false;
let gameTicket=0;
const store=new Store(label=>{
  syncLabel=label;
  const node=$('#settings-sync');
  if(node)node.textContent=label;
});
const session={
  host,store,go,openGame,openEditor,
  is:route=>active===route,status:()=>store.offline?'Local practice saves':syncLabel,
  setUnread:x=>{unread=x;const b=$('#alert-button');if(b)b.innerHTML=icon('bell')+(x?'<span class="dot"></span>':'');}
};
const club=setupClub(session), competitions=setupCompetition(session);
const menu=[
  ['Home','home','home'],['Play','play','flag'],['Courses','explore','map'],['Compete','compete','cup'],['Golfer','golfer','person']
];
function navCurrent(key){
  if(active===key)return true;
  if(key==='explore'&&(active.startsWith('course/')||active==='workshop'))return true;
  return key==='compete'&&(['career','multi','leagues'].includes(active)||active.startsWith('competition/'));
}
function chrome(){
  const ready=!!store.user, hub=active==='hub', garden=active==='garden', football=active==='rtl', forge=active==='critterforge', clubGame=Object.hasOwn(clubGames,active), immersive=clubGame||['game','editor'].includes(active);
  const auth=['auth','profile'].includes(active);
  document.body.classList.toggle('immersive',immersive);
  document.body.classList.toggle('garden-mode',garden);
  document.body.classList.toggle('rtl-mode',football);
  document.body.classList.toggle('cf-mode',forge);
  if(!football)host.classList.remove('rtl','rtl-reduced');
  const clubPage=auth||hub||clubGame;
  const brand=clubPage?'The Rec Club':'Greenside Golf';
  document.title=forge?'Critterforge | The Rec Club':football?'Road to the League | The Rec Club':garden?'Backyard Bounty | The Rec Club':clubPage?brand:'Greenside Golf | The Rec Club';
  top.innerHTML='<div class="top-inner"><button class="brand" data-go="'+(auth?'auth':hub||clubGame?'hub':'home')+'" aria-label="'+brand+'">'+
    '<img src="./img/'+(clubPage?'rec-club.svg':'flag.svg')+'" alt=""><span><strong>'+(clubPage?'The Rec Club':'Greenside')+'</strong>'+
    (clubGame?'<small>Back to games</small>':clubPage?'':'<small>Golf</small>')+'</span></button>'+
    (ready&&!immersive&&!hub?'<div class="top-nav">'+menu.slice(1).map(([label,key])=>'<button data-go="'+key+'">'+esc(label)+'</button>').join('')+'</div>':'')+
    '<div class="top-right">'+(ready&&!immersive?'<button class="top-icon" aria-label="Notifications" id="alert-button" data-go="notifications">'+icon('bell')+(unread?'<span class="dot"></span>':'')+'</button>'+
      '<button class="top-icon" aria-label="Settings" data-go="settings">'+icon('settings')+'</button>':
      '<span class="label-tab">v'+(forge?CRITTERFORGE_VERSION:football?'1.2.3':garden?'4.6.1':VERSION)+'</span>')+'</div></div>';
  bottom.innerHTML=ready&&!hub&&!immersive?menu.map(x=>routeButton(...x)).join(''):'';
  [...top.querySelectorAll('[data-go]'),...bottom.querySelectorAll('[data-go]')].forEach(el=>{
    if(navCurrent(el.dataset.go))el.setAttribute('aria-current','page');
  });
}
function setRoute(route){
  if($('#dialog').open)$('#dialog').close();
  cleanup();cleanup=()=>{};competitions.clear();
  if(route==='auth'&&active!=='auth'){authMode='signin';authError='';}
  if(Object.hasOwn(clubGames,route)&&location.hash!==clubGames[route])history.replaceState(null,'',clubGames[route]);
  else if(Object.hasOwn(clubGames,active)&&!Object.hasOwn(clubGames,route)&&Object.values(clubGames).includes(location.hash))
    history.replaceState(null,'',location.pathname+location.search);
  active=route;stamp++;
  chrome();document.documentElement.scrollTop=0;
  return stamp;
}
const jump=(key,title,copy,id)=>'<button class="jump" data-go="'+id+'"><span class="tile-icon">'+icon(key)+'</span><span><h3>'+title+'</h3><p>'+copy+'</p></span></button>';
async function go(route){
  gameTicket++;
  if(!store.user&&!['auth','profile'].includes(route))route=store.identity?'profile':'auth';
  const t=setRoute(route);
  host.innerHTML='<p class="muted small" role="status">Loading clubhouse…</p>';
  try{
    if(route==='auth'){drawAuth();return;}
    if(route==='profile'){drawProfile();return;}
    if(route==='garden'){
      const {mountGarden}=await import('./garden.mjs?v=4.6.1');
      if(stamp!==t)return;
      const unmount=await mountGarden(host,{store,active:()=>stamp===t,go});
      if(stamp===t)cleanup=unmount;
      else unmount();
      return;
    }
    if(route==='rtl'){
      const {mountRTL}=await import('./rtl/ui.mjs?v=1.2.3');
      if(stamp!==t)return;
      const unmount=await mountRTL(host,{store,active:()=>stamp===t,go});
      if(stamp===t)cleanup=unmount;
      else unmount();
      return;
    }
    if(route==='critterforge'){
      const {mountCritterforge}=await import('./critterforge/ui.mjs?v=1.0.1');
      if(stamp!==t)return;
      const unmount=await mountCritterforge(host,{store,active:()=>stamp===t});
      if(stamp===t)cleanup=unmount;
      else unmount();
      return;
    }
    if(route==='compete'){
      host.innerHTML=heading('Compete','Chase the season title on your own or start something with friends.')+
        '<div class="three-col">'+jump('cup','Pro Career','Solo tour with fictional pros','career')+
        jump('people','Multiplayer Careers','Tour rounds that wait for your group','multi')+
        jump('flag','Leagues','Custom formats and schedules','leagues')+'</div>';return;
    }
    if(route.startsWith('course/')){await club.coursePage(...route.split('/').slice(1));return;}
    if(route.startsWith('competition/')){await competitions.detail(route.split('/')[1]);return;}
    if(['career','multi','leagues'].includes(route)){await competitions.listing(route);return;}
    if(typeof club[route]==='function'){await club[route]();return;}
    throw Error('This page is unavailable.');
  }catch(e){
    if(stamp!==t)return;
    host.innerHTML=heading('Couldn’t open this page')+'<div class="panel stack"><p class="error">'+esc(humanError(e))+'</p>'+
      btn('Go back','return-home',{style:'primary',icon:'left'})+'</div>';
    $('#return-home').onclick=()=>go(store.user?(Object.hasOwn(clubGames,route)?'hub':'home'):'auth');
  }
}
function drawAuth(){
  const signup=authMode==='signup';
  host.innerHTML='<div class="auth-layout">'+hero('Welcome to<br>The Rec Club','Play Greenside Golf, Backyard Bounty, Road to the League and Critterforge with your friends.','','The Rec Club')+
    '<section class="panel auth-card"><div><p class="eyebrow">The Rec Club account</p><h2>'+ (signup?'Create an account':'Sign in')+'</h2></div>'+
    '<div class="switch"><button id="auth-signin" class="'+(!signup?'on':'')+'">Sign in</button><button id="auth-signup" class="'+(signup?'on':'')+'">Create account</button></div>'+
    '<form class="stack" id="auth-form"><label>Email<input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="you@example.com"></label>'+
    '<label>Password<input type="password" name="password" required minlength="6" autocomplete="'+(signup?'new-password':'current-password')+'"></label>'+
    '<button class="button primary">'+(signup?'Create account':'Sign in')+'</button></form>'+
    (!signup?'<button class="link" id="reset-password">Reset password</button>':'')+
    '<div class="divider">or</div>'+btn('Continue with Google','google-signin')+
    btn('Practice on this device','local-practice',{icon:'flag'})+
    '<p class="auth-note">Practice Greenside Golf, Backyard Bounty and Critterforge on this device.</p>'+
    '<p id="auth-error" class="error" role="status">'+esc(authError||(!authReady?'Connecting to Firebase…':''))+'</p></section></div>';
  $('#auth-signin').onclick=()=>{authMode='signin';authError='';drawAuth();};
  $('#auth-signup').onclick=()=>{authMode='signup';authError='';drawAuth();};
  const fail=m=>{$('#auth-error').textContent=m;};
  $('#auth-form').onsubmit=e=>{
    e.preventDefault();const form=e.currentTarget,f=new FormData(form);
    working(form.querySelector('button'),async()=>{try{await store.sign(authMode,String(f.get('email')),String(f.get('password')));}catch(e){throw Error(humanError(e));}},fail);
  };
  $('#google-signin').onclick=e=>working(e.currentTarget,async()=>{
    try{await store.sign('google');}catch(e){throw Error(humanError(e));}
  },fail);
  listen('#reset-password','click',e=>working(e.currentTarget,async()=>{
    const email=$('[name=email]').value;
    if(!$('[name=email]').checkValidity())throw Error('Enter your account email.');
    try{await store.sign('reset',email);toast('If this account exists, a reset email is on its way.');}catch(err){throw Error(humanError(err));}
  },fail));
  $('#local-practice').onclick=e=>working(e.currentTarget,async()=>{await store.practice();go(landing());},fail);
}
function drawProfile(){
  host.innerHTML=heading('Choose your Rec Club username','Friends use your username to find you, and it appears on your game records.')+
    '<div class="panel stack" style="max-width:520px"><form id="golfer-form" class="stack">'+
    '<label>Username<input name="handle" minlength="3" maxlength="20" pattern="[a-zA-Z0-9_]{3,20}" autocomplete="username" required></label>'+
    '<p class="muted tiny">Three to twenty letters, numbers or underscores.</p><button class="button primary">Enter The Rec Club</button></form>'+
    btn('Sign out','profile-out',{style:'mini'})+'<p id="profile-error" class="error" role="status">'+esc(authError)+'</p></div>';
  $('#golfer-form').onsubmit=e=>{
    e.preventDefault();const f=new FormData(e.currentTarget),b=e.currentTarget.querySelector('button');
    working(b,async()=>{try{await store.createProfile(String(f.get('handle')));authError='';go(landing());}catch(err){throw Error(humanError(err));}},m=>$('#profile-error').textContent=m);
  };
  $('#profile-out').onclick=e=>working(e.currentTarget,async()=>{await store.logout();authError='';go('auth');});
}
async function openGame(course,round,{back='play',onScramble}={}){
  const request=++gameTicket,profile=await store.progression();
  if(request!==gameTicket)return;
  setRoute('game');
  cleanup=mountGame(host,{course,round,profile,outfit:store.user.outfit,audio:store.user.sound,onScramble,
    save:r=>store.saveRound(r),onBack:()=>go(back==='editor'?'workshop':back),onComplete:async r=>{
      if(r.competition)try{await competitions.submit(r);toast('Tournament score submitted.');}
      catch{toast('Tournament score saved on this device. It will sync when connectivity returns.');}
      if(back==='editor'){
        const drafts=await store.drafts(), draft=drafts.find(c=>c.id===r.courseId);
        if(draft){openEditor(draft);return;}
      }
      go(back);
    }});
}
function openEditor(course){
  gameTicket++;setRoute('editor');
  cleanup=mountEditor(host,{course,store,onBack:()=>go('workshop'),onPractice:async (c,h)=>{
    const snapshot=structuredClone(c);
    if(['water','ob'].includes(surface(snapshot,h.tee)))snapshot.paint.push({type:'tee',pts:[h.tee],r:8});
    if(surface(c,h.cup)!=='green')snapshot.paint.push({type:'green',pts:[h.cup],r:10});
    // Separate local snapshot IDs let older playtests resume after further draft edits.
    snapshot.id=c.id+'-test-'+crypto.randomUUID().slice(0,6);
    const r=newRound(snapshot,{order:[h.id],mode:'practice'});
    await store.setPracticeCourse(snapshot);await store.saveRound(r);
    openGame(snapshot,r,{back:'workshop'});
  }});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go]');
  if(!b)return;
  e.preventDefault();
  if(!store.user&&b.dataset.go==='auth'&&active==='profile')return;
  go(b.dataset.go);
});
go('auth');
store.connect((user,p)=>{
  authReady=true;authError='';
  if(store.offline)return;
  if(user&&p){if(active==='auth'||active==='profile')go(landing());}
  else if(user)go('profile');
  else if(active==='auth')drawAuth();
  else go('auth');
},(error,user)=>{
  authReady=true;authError=error;
  if(store.offline)return;
  if(user)go('profile');
  else if(active==='auth')drawAuth();
});
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
}
