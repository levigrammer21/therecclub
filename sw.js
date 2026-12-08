const CACHE='greenside-rec-club-2.4.2';
const SHELL=['./','./index.html','./style.css?v=1.2.0','./app.mjs?v=2.4.2','./courses.mjs?v=1.2.0','./coastal.mjs?v=1.2.0','./golf.mjs?v=1.2.0','./tour.mjs?v=1.2.0','./store.mjs?v=1.2.0','./render.mjs?v=1.2.0','./ui.mjs?v=1.2.0','./play.mjs?v=1.2.0','./editor.mjs?v=1.2.0','./competition.mjs?v=1.2.0','./club.mjs?v=1.5.1','./manifest.webmanifest?v=1.2.0','./img/flag.svg','./img/rec-club.svg','./img/lakeside.webp','./img/cypress-coast.webp','./img/aurora-links.webp','./img/lakeside-hero.webp','./img/magnolia.webp','./img/pebble.webp','./img/andrew.webp','./img/sawgrass.webp','./garden.css?v=4.6.1','./garden.mjs?v=4.6.1','./garden-core.mjs?v=4.6.1','./garden-map.mjs?v=4.6.1','./garden-store.mjs?v=4.6.1','./garden-catalog.mjs?v=4.6.1','./garden-crew.mjs?v=4.6.1','./garden-audio.mjs?v=4.6.1','./garden-music.mjs?v=4.6.1','./garden-holiday.mjs?v=4.6.1','./garden-inventory.mjs?v=4.6.1','./garden-patch-notes.mjs?v=4.6.1','./garden-stalks.mjs?v=4.6.1','./garden-incubators.mjs?v=4.6.1','./garden-landscape.mjs?v=4.6.1','./garden-plant-art.mjs?v=4.6.1','./garden-pet-art.mjs?v=4.6.1','./garden-tackle.mjs?v=4.6.1','./garden-quest-progress.mjs?v=4.6.1','./garden-endgame.mjs?v=4.6.1','./garden-endgame-ui.mjs?v=4.6.1','./garden-homestead.mjs?v=4.6.1','./garden-farm-map.mjs?v=4.6.1','./garden-homestead-ui.mjs?v=4.6.1','./garden-sprites.mjs?v=4.6.1','./garden-motion.mjs?v=4.6.1','./img/garden-crops-field.webp?v=4.6.0','./img/garden-crops-orchard.webp?v=4.6.0','./img/garden-crops-wonders.webp?v=4.6.0','./img/garden-pets-meadow.webp?v=4.6.0','./img/garden-pets-rare.webp?v=4.6.0','./img/garden-pets-winter.webp?v=4.6.0','./img/backyard-bounty.webp','./img/backyard-golden-carrot.webp','./img/rtl-stadium.webp','./rtl/style.css?v=1.2.2','./rtl/ui.mjs?v=1.2.3','./rtl/backend-config.mjs','./rtl/art.mjs','./rtl/catalog.mjs','./rtl/catalog.mjs?v=1.2.3','./rtl/engine.mjs','./rtl/engine.mjs?v=1.2.2','./rtl/gameday.mjs?v=1.2.2','./rtl/draft.mjs?v=1.2.0','./rtl/league.mjs'];
SHELL.push(...['ui.mjs?v=1.0.1','version.mjs?v=1.0.1','content.mjs','hybrids.mjs','world.mjs','battle-scene.mjs','creatures.mjs','combat.mjs?v=1.0.1','game.mjs?v=1.0.1','save.mjs?v=1.0.1','art.mjs','audio.mjs?v=1.0.1','style.css?v=1.0.1','hearthcross.webp','tile.webp','scenes/briarsteps.webp','bosses/briarsteps.webp'].map(file=>'./critterforge/'+file));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('greenside-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin){
    if(url.origin==='https://www.gstatic.com'&&url.pathname.startsWith('/firebasejs/11.10.0/'))
      e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(e.request))||fetch(e.request).then(response=>{
        if(response.ok)e.waitUntil(cache.put(e.request,response.clone()));
        return response;
      })));
    return;
  }
  const gameArt=url.pathname.startsWith(new URL('./critterforge/',self.registration.scope).pathname)&&
    /\/(scenes|bosses)\/[a-z-]+\.webp$/.test(url.pathname);
  const options=e.request.mode==='navigate'?{cache:'no-cache'}:{};
  e.respondWith(fetch(e.request,options).then(resp=>{
    if(resp.ok&&(gameArt||SHELL.some(p=>new URL(p,self.registration.scope).href===e.request.url))){
      const copy=resp.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)));
    }
    return resp;
  }).catch(async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(e.request))||(e.request.mode==='navigate'?await cache.match('./index.html'):Response.error());
  }));
});
