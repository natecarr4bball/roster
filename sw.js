/* Roster: versioned release assets; online navigation prefers the latest deployed shell. */
const PREFIX='roster-demo-'+encodeURIComponent(self.registration.scope)+'-';
const RELEASE='23';
const CACHE=PREFIX+'v23-present';
const CODE=['styles.css','experience.css','showcase.css','workspace.css','studio.css','threadline.css','roster.js'];
const ASSETS=['./','./index.html','./present.html','./presentation.js?v=23','./presentation.css?v=23','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./BarlowCondensed-Bold.woff2','./dm-sans.woff2','./ellis-23-small.webp','./ellis-23.webp','./field-play.svg','./territories.svg',...CODE.map(p=>'./'+p+'?v='+RELEASE)];
const SCOPE=new URL(self.registration.scope),shellURL=new URL('./index.html',SCOPE);
const assetURLs=new Set(ASSETS.map(p=>new URL(p,SCOPE).href));
async function pageRelease(response){
  const html=await response.clone().text();
  return Number(html.match(/name="roster-release" content="(\d+)"/)?.[1]||0);
}
// Validate the bytes before promoting this version. A stale or empty 200 is not an offline copy.
async function precache(cache,path){
  const target=new URL(path,SCOPE),url=new URL(target);
  const page=path==='./'||path.endsWith('.html');
  for(let attempt=0;attempt<2;attempt++){
    if(attempt)url.searchParams.set('retry',RELEASE);
    const response=await fetch(url,{cache:'reload'});
    if(!response.ok)continue;
    if(page ? await pageRelease(response)!==Number(RELEASE) : !(await response.clone().arrayBuffer()).byteLength)continue;
    await cache.put(target,response);
    return;
  }
  throw Error('Incomplete Roster release: '+path);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(ASSETS.map(path=>precache(cache,path)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{await self.clients.claim();const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||k==='roster-demo-v8-editorial')).map(k=>caches.delete(k)));})());
});
async function navigation(req,fallback=shellURL){
  // Don't cache a newer online shell into an older release's cache. A full release must install first.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4500);
  try{const response=await fetch(req,{cache:'no-cache',signal:controller.signal});if(response.ok&&await pageRelease(response)>=Number(RELEASE))return response;}catch{}finally{clearTimeout(timer);}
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
