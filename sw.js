// Keep this version in sync with all browser asset URLs.
const LEGACY='20261210.7';
const UI='20261216.2';
const BOARD='20261216.4';
const APP='20261216.5';
const ICONS='20261216.6';
const VERSION='20261216.7';
const SCOPE=self.registration.scope;
const PREFIX='xiangqi-shell:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const versioned=['engine.js','rules.js','evaluation.js','search.js','worker.js','sound.js'];
const url=path=>new URL(path,SCOPE).href;
const entry=url('index.html');
const games=['reversi','gomoku','go'];
const gameEntries=new Map(games.flatMap(game=>{
 const path='games/'+game+'/';
 return [[url(path),url(path+'index.html')],[url(path+'index.html'),url(path+'index.html')]];
}));
const assets=new Set([
 ...versioned.map(path=>url(path+'?v='+LEGACY)),
 url('style.css?v='+VERSION),url('app.js?v='+APP),url('shared/board-view.css?v='+BOARD),
 ...['icon.svg','manifest.webmanifest','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png'].map(path=>url(path+'?v='+ICONS)),
 ...['board-view.js','xiangqi-adapter.js','match.js'].map(path=>url('shared/'+path)),
 ...['game-list.js','game-worker.js'].map(path=>url('shared/'+path+'?v='+UI)),
 ...games.flatMap(game=>['index.html','icon.svg','game.js'].map(path=>url('games/'+game+'/'+path))),
 url('games/reversi/engine.js')
]);
const sharedStyles=new Set(['input.css','navbar.css','button.css','base.css','color.css'].map(path=>'https://lsong.org/stylesheets/'+path));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([entry,...assets].map(href=>new Request(href,{cache:'reload'})));
  // External styles are optional: a network failure must not block offline game installation.
  await Promise.allSettled([...sharedStyles].map(async href=>{
   const request=new Request(href,{mode:'no-cors',cache:'reload'});
   const response=await fetch(request);
   if(response.ok||response.type==='opaque')await cache.put(request,response);
  }));
 })());
 // Let existing games finish before switching the active worker.
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const target=new URL(request.url);
 if(sharedStyles.has(target.href)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{
    const response=await fetch(request);
    if(response.ok||response.type==='opaque'){await cache.put(request,response.clone());return response;}
    return (await cache.match(request))||response;
   }catch(error){const cached=await cache.match(request);if(cached)return cached;throw error;}
  })());
  return;
 }
 if(target.origin!==new URL(SCOPE).origin)return;
 const page=target.pathname===new URL(SCOPE).pathname||target.pathname===new URL(entry).pathname?entry:gameEntries.get(target.origin+target.pathname);
 if(request.mode==='navigate'&&page){
  event.respondWith((async()=>{
   try{const response=await fetch(request,{cache:'no-cache'});if(response.ok)return response;}catch{}
   return (await caches.open(CACHE)).match(page);
  })());
 }else if(assets.has(request.url)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   return (await cache.match(request))||fetch(request);
  })());
 }
});
