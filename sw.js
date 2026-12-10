// Keep this version in sync with all browser asset URLs.
const VERSION='20261210.4';
const SCOPE=self.registration.scope;
const PREFIX='xiangqi-shell:'+SCOPE+':';
const CACHE=PREFIX+VERSION;
const versioned=['style.css','app.js','engine.js','rules.js','evaluation.js','search.js','worker.js','sound.js','icon.svg','manifest.webmanifest','icons/apple-touch-icon.png','icons/icon-192.png','icons/icon-512.png'];
const url=path=>new URL(path,SCOPE).href;
const entry=url('index.html');
const vendor=['vendor/stylesheets/93e3231/input.css','vendor/stylesheets/93e3231/base.css','vendor/stylesheets/93e3231/color.css'];
const assets=new Set([...versioned.map(path=>url(path+'?v='+VERSION)),...vendor.map(url)]);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([entry,...assets].map(href=>new Request(href,{cache:'reload'})));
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
 if(target.origin!==new URL(SCOPE).origin)return;
 if(request.mode==='navigate'&&(target.pathname===new URL(SCOPE).pathname||target.pathname===new URL(entry).pathname)){
  event.respondWith((async()=>{
   try{const response=await fetch(request,{cache:'no-cache'});if(response.ok)return response;}catch{}
   return (await caches.open(CACHE)).match(entry);
  })());
 }else if(assets.has(request.url)){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   return (await cache.match(request))||fetch(request);
  })());
 }
});
