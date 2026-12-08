const CACHE='roster-demo-v8-editorial';
const ASSETS=['./','./index.html','./styles.css','./app.js','./experience.js','./experience.css','./roster-logo.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./showcase.js','./showcase.css','./BarlowCondensed-Bold.ttf','./athlete.png','./highlight.png','./campus-city.png','./campus-lakeside.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('roster-demo-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request).then(response=>{if(response.ok){const clone=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,clone));}return response;}).catch(()=>caches.match(event.request).then(cached=>cached||(event.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
