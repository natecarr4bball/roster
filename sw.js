/* Roster: versioned release assets; online navigation prefers the latest deployed shell. */
const PREFIX='roster-demo-'+encodeURIComponent(self.registration.scope)+'-';
const RELEASE='22';
const CACHE=PREFIX+'v22-present';
const CODE=['styles.css','experience.css','showcase.css','workspace.css','studio.css','threadline.css','roster.js'];
const ASSETS=['./','./index.html','./present.html','./presentation.js?v=22','./presentation.css?v=22','./roster-logo.webp','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./BarlowCondensed-Bold.woff2','./dm-sans.woff2','./ellis-23-small.webp','./ellis-23.webp','./field-play.svg','./territories.svg',...CODE.map(p=>'./'+p+'?v='+RELEASE)];
const SCOPE=new URL(self.registration.scope),shellURL=new URL('./index.html',SCOPE);
const assetURLs=new Set(ASSETS.map(p=>new URL(p,SCOPE).href));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(p=>new Request(new URL(p,SCOPE),{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{await self.clients.claim();const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||k==='roster-demo-v8-editorial')).map(k=>caches.delete(k)));})());
});
async function navigation(req,fallback=shellURL){
  // Don't cache a newer online shell into an older release's cache. A full release must install first.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
  try{const response=await fetch(req,{cache:'no-cache',signal:controller.signal});if(response.ok)return response;}catch{}finally{clearTimeout(timer);}
  const cache=await caches.open(CACHE);return (await cache.match(fallback))||Response.error();
}
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  if(req.mode==='navigate'&&(u.pathname===SCOPE.pathname||u.pathname===shellURL.pathname)){event.respondWith(navigation(req));return;}
  if(req.mode==='navigate'&&u.pathname===new URL('./present.html',SCOPE).pathname){
    event.respondWith(navigation(req,new URL('./present.html',SCOPE).href));return;
  }
  if(!assetURLs.has(u.href))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(req);return hit||fetch(req);})());
});

// Report only the active release identifier, never local or private demo state.
self.addEventListener('message',event=>{if(event.data?.type==='roster-release'&&event.ports[0])event.ports[0].postMessage(RELEASE);});
