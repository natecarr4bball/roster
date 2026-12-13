/* Roster: versioned release assets; online navigation prefers the latest deployed shell. */
const PREFIX='roster-demo-'+encodeURIComponent(self.registration.scope)+'-';
const RELEASE='18';
const CACHE=PREFIX+'v18-threadline';
const CODE=['styles.css','app.js','experience.js','experience.css','showcase.js','showcase.css','workspace-core.js','workspace.js','workspace.css','studio-core.js','studio.js','studio.css','threadline.js','threadline.css','threadline-mount.js'];
const ASSETS=['./','./index.html','./roster-logo.webp','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./BarlowCondensed-Bold.ttf','./jersey-mark.svg','./field-play.svg',...CODE.map(p=>'./'+p+'?v='+RELEASE)];
const SCOPE=new URL(self.registration.scope),shellURL=new URL('./index.html',SCOPE);
const assetURLs=new Set(ASSETS.map(p=>new URL(p,SCOPE).href));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(p=>new Request(new URL(p,SCOPE),{cache:'reload'})));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{await self.clients.claim();const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||k==='roster-demo-v8-editorial')).map(k=>caches.delete(k)));})());
});
async function navigation(req){
  // Don't cache a newer online shell into an older release's cache. A full release must install first.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
  try{const response=await fetch(req,{cache:'no-cache',signal:controller.signal});if(response.ok)return response;}catch{}finally{clearTimeout(timer);}
  const cache=await caches.open(CACHE);return (await cache.match(shellURL))||Response.error();
}
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==SCOPE.origin||!u.pathname.startsWith(SCOPE.pathname))return;
  if(req.mode==='navigate'&&(u.pathname===SCOPE.pathname||u.pathname===shellURL.pathname)){event.respondWith(navigation(req));return;}
  if(!assetURLs.has(u.href))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(req);return hit||fetch(req);})());
});

// Report only the active release identifier, never local or private demo state.
self.addEventListener('message',event=>{if(event.data?.type==='roster-release'&&event.ports[0])event.ports[0].postMessage(RELEASE);});
