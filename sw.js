/* Versioned application shell. A complete new cache must install before it can replace the old one. */
const PREFIX='roster-demo-'+encodeURIComponent(self.registration.scope)+'-';
const CACHE=PREFIX+'v15-studio-calendar';
const ASSETS=['./','./index.html','./styles.css','./app.js','./experience.js','./experience.css','./roster-logo.webp','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./showcase.js','./showcase.css','./BarlowCondensed-Bold.ttf','./athlete.webp','./highlight.webp','./campus-city.webp','./campus-lakeside.webp','./workspace-core.js','./workspace.js','./workspace.css','./studio-core.js','./studio.js','./studio.css'];
const SCOPE=new URL(self.registration.scope);
const assetURLs=new Set(ASSETS.map(p=>new URL(p,SCOPE).href));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(p=>new Request(new URL(p,SCOPE),{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||k==='roster-demo-v8-editorial')).map(k=>caches.delete(k)));await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  if(req.mode==='navigate'){
    event.respondWith((async()=>{const cache=await caches.open(CACHE);const shell=await cache.match(new URL('./index.html',SCOPE));return shell||fetch(req);})());return;
  }
  if(!assetURLs.has(u.href))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(req);if(hit)return hit;return fetch(req);})());
});
