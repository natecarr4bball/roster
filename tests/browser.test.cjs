const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
let server,base;
test.before(async()=>{server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));const file=path.resolve(root,name);if(!file.startsWith(root+path.sep))throw Error('outside root');res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end('Not found');}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';});
test.after(async()=>{if(server)await new Promise(r=>server.close(r));});
async function flow(browserType,mobile){
 const browser=await browserType.launch({headless:true});
 try{
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 async function route(hash,heading){await page.goto(base+'#'+hash);await page.waitForFunction(h=>document.querySelector('h1')?.textContent.includes(h),heading);assert.ok((await page.locator('h1').first().textContent()).includes(heading));}
 await route('coach-search','Find the next fit');if(mobile)await page.locator('.tl-advanced summary').click();
 await page.locator('[data-rw-filter="sport"]').selectOption('Baseball');assert.ok(await page.locator('#rw-results .rw-recruit').count()>2);
 await page.locator('#rw-search').fill('LHP');assert.equal(await page.locator('#rw-results .rw-recruit').count(),1);
 await page.locator('#rw-results [data-rw="save"]').click();
 await page.locator('#rw-results [data-rw="compare"]').click();
 await route('coach-list','Your prospect board');
 await page.locator('[data-rw-stage="walker"]').selectOption('Visit planned');
 await page.locator('[data-rw="note"][data-id="walker"]').click();
 await page.locator('#rw-note textarea').fill('Demo scouting note');
 await page.locator('#rw-note button[type="submit"]').click();
 assert.ok(await page.getByText('Demo scouting note',{exact:true}).isVisible());
 await route('coach-compare','Compare prospects');assert.ok(await page.locator('.rw-compare thead th').filter({hasText:'Avery Walker'}).isVisible());
 await route('coach-team','Build your team list');
 await page.locator('[data-rw="team"][data-id="walker"]').click();assert.ok(await page.locator('.rw-list').getByText('Avery Walker',{exact:true}).isVisible());
 await route('coach-jobs','The next coaching chapter');
 await page.locator('[data-rw="job"][data-id="j1"]').click();assert.equal(await page.locator('[data-rw="job"][data-id="j1"]').getAttribute('aria-pressed'),'true');
 await route('matches','Find what matters');
 await page.locator('#rw-prefs select[name="division"]').selectOption('Division II');await page.locator('#rw-prefs button').click();
 assert.equal(await page.locator('.rw-fit').count(),50);
 await route('calendar','Keep your next step');await page.locator('#rw-event input[name="title"]').fill('Demo showcase');await page.locator('#rw-event input[name="date"]').fill('2027-01-15');await page.locator('#rw-event button').click();assert.ok(await page.getByText('Demo showcase',{exact:true}).isVisible());
 await route('feed','The work behind the game');await page.locator('#rw-post input[name="title"]').fill('<img src=x onerror=alert(1)>');await page.locator('#rw-post textarea').fill('Local example');await page.locator('#rw-post button').click();assert.equal(await page.locator('.rw-post h2').first().innerText(),'<img src=x onerror=alert(1)>');assert.equal(await page.locator('.rw-post h2 img').count(),0);await page.locator('.rw-post [data-rw="like"]').first().click();assert.equal(await page.locator('.rw-post [data-rw="like"]').first().getAttribute('aria-pressed'),'true');
 await route('stats','Make your game measurable');await page.locator('#rw-stats input[name="s0"]').fill('18');await page.locator('#rw-stats input[name="s1"]').fill('6');await page.locator('#rw-stats button').click();
 await route('resume','Make your introduction');assert.ok((await page.locator('.rw-resume').innerText()).includes('18 · 6'));
 await route('activity','Your activity center');await page.locator('[data-rw="read"]').click();
 await page.reload();assert.ok((await page.locator('.rw-metric strong').first().innerText())==='0');
 for(const [hash,h] of [['coach','The recruiting room'],['tools','Your recruiting toolkit'],['coach-search','Find the next fit'],['coach-compare','Compare prospects'],['coach-list','Your prospect board']]){await route(hash,h);const over=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);assert.ok(over<=3,hash+' horizontal overflow: '+over);}
 for(const hash of ['dashboard','profile','colleges','compare','journey','messages','plans','settings','home']){await page.goto(base+'#'+hash);await page.locator('#main').waitFor();}
 const timing=await page.evaluate(()=>performance.getEntriesByType('navigation').map(n=>({domContentLoadedMs:Math.round(n.domContentLoadedEventEnd),loadMs:Math.round(n.loadEventEnd)})));console.log('Navigation timing',mobile?'mobile WebKit':'desktop Chromium',timing);assert.deepEqual(errors,[]);
 await context.close();
 }finally{await browser.close();}
}
test('desktop Chromium recruiting and regression flows',{timeout:120000},()=>flow(chromium,false));
test('mobile WebKit recruiting and regression flows',{timeout:120000},()=>flow(webkit,true));
test('Chromium service worker caches the full offline workspace',{timeout:60000},async()=>{const browser=await chromium.launch();try{const context=await browser.newContext();const p=await context.newPage();await p.goto(base+'#coach');await p.locator('h1').waitFor();await p.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:15000});await context.setOffline(true);await p.reload();await p.getByRole('heading',{name:'The recruiting room.'}).waitFor();await p.locator('.rw-tabs a[href="#coach-search"]').click();await p.locator('#rw-results .rw-recruit').first().waitFor();assert.equal(await p.locator('#rw-results .rw-recruit').count(),24);assert.ok((await p.locator('.rw-results-meta').innerText()).includes('150 sample athletes'));await context.close();}finally{await browser.close();}});


test('keyboard skip link stays in the coach workspace and narrow layout does not overflow',{timeout:60000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({viewport:{width:320,height:700},serviceWorkers:'block'});const p=await context.newPage();await p.goto(base+'#coach-search');await p.getByRole('heading',{name:'Find the next fit.'}).waitFor();
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement?.classList.contains('skip')),true);await p.keyboard.press('Enter');
 assert.equal(await p.evaluate(()=>location.hash),'#coach-search');assert.equal(await p.evaluate(()=>document.activeElement?.id),'main');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=3));await context.close();
 }finally{await browser.close();}
});
test('malformed local storage is recovered without third-party requests or script execution',{timeout:60000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({serviceWorkers:'block'});await context.addInitScript(()=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('roster-demo-v1',JSON.stringify({version:1,profile:{name:123,bio:'<img src=x onerror=alert(1)>'},plan:'Pro',saved:['great-lakes','great-lakes','bad'],messages:{'great-lakes':[null]},highlights:[null,{title:'unsafe',type:'link',url:'javascript:alert(1)'},{title:'External sample',type:'link',url:'https://www.youtube.com/watch?v=dQw4w9WgXcQ'}],workspace:{events:[{id:'1',title:'invalid date',date:'2027-02-30'}]}}));sessionStorage.setItem('seeded','yes');}});
 const p=await context.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url());});
 await p.goto(base+'#profile');await p.locator('#main').waitFor();assert.equal(await p.locator('input[name="name"]').inputValue(),'Jordan Ellis');assert.equal(await p.locator('textarea[name="bio"]').inputValue(),'<img src=x onerror=alert(1)>');assert.equal(await p.getByText('unsafe',{exact:true}).count(),0);
 await p.goto(base+'#messages');await p.locator('.message-thread').waitFor();await p.goto(base+'#calendar');await p.getByRole('heading',{name:'Keep your next step in sight.'}).waitFor();assert.equal(await p.getByText('invalid date',{exact:true}).count(),0);
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});


test('coach refinements filter prospects and jobs and export a sample shortlist',{timeout:60000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({acceptDownloads:true,serviceWorkers:'block'});const p=await context.newPage();await p.goto(base+'#coach-search');await p.locator('#rw-results .rw-recruit').first().waitFor();
 await p.locator('[data-rw-filter="sport"]').selectOption('Baseball');await p.locator('[data-rw-filter="sort"]').selectOption('gpa');await p.locator('#rw-search').fill('Taylor Park');assert.ok((await p.locator('#rw-results .rw-recruit').first().innerText()).includes('Taylor Park'));
 await p.locator('#rw-results [data-rw="save"]').first().click();await p.locator('[data-rw-filter="savedOnly"]').selectOption('yes');assert.equal(await p.locator('#rw-results .rw-recruit').count(),1);
 await p.goto(base+'#coach-list');await p.locator('[data-rw="export-prospects"]').waitFor();const [download]=await Promise.all([p.waitForEvent('download'),p.locator('[data-rw="export-prospects"]').click()]);assert.equal(download.suggestedFilename(),'roster-sample-shortlist.csv');const csv=await fs.readFile(await download.path(),'utf8');assert.ok(csv.includes('Taylor Park'));assert.ok(!csv.includes('Avery Walker'));
 await p.goto(base+'#coach-jobs');await p.locator('#rw-job-search').fill('assistant');assert.equal(await p.locator('#rw-jobs .rw-recruit').count(),2);await p.locator('[data-rw-job="sport"]').selectOption('Baseball');assert.equal(await p.locator('#rw-jobs .rw-recruit').count(),1);await p.locator('#rw-jobs [data-rw="job"]').click();await p.locator('[data-rw-job="savedOnly"]').selectOption('yes');assert.equal(await p.locator('#rw-jobs .rw-recruit').count(),1);await context.close();
 }finally{await browser.close();}
});

test('original athlete experience retains profile edits, simulated pricing, messages and reset',{timeout:90000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'#home');await p.locator('a[href="#coach"].rw-coach-entry').waitFor();await p.goto(base+'#profile');await p.locator('#profile-form input[name="name"]').fill('Demo Athlete');await p.locator('#profile-form button[type="submit"]').click();await p.reload();assert.equal(await p.locator('#profile-form input[name="name"]').inputValue(),'Demo Athlete');
 await p.goto(base+'#plans');await p.locator('[data-action="billing"][data-value="annual"]').click();await p.locator('[data-action="choose-plan"][data-plan="Starter"]').click();assert.ok((await p.locator('#modal').innerText()).includes('$199/year'));assert.ok((await p.locator('#modal').innerText()).includes('Charged in this demo'));await p.locator('[data-action="confirm-plan"][data-plan="Starter"]').click();await p.waitForURL('**/#dashboard');await p.goto(base+'#plans');await p.reload();assert.equal(await p.locator('[data-action="billing"][data-value="annual"]').getAttribute('aria-pressed'),'true');
 await p.goto(base+'#messages');await p.locator('#message-text').fill('A fictional recruiting introduction.');await p.locator('#message-form button[type="submit"]').click();await p.getByText('A fictional recruiting introduction.',{exact:true}).waitFor();await p.reload();await p.getByText('A fictional recruiting introduction.',{exact:true}).waitFor();
 await p.goto(base+'#matches');await p.getByText('Detailed college fit starts with Pro.',{exact:true}).waitFor();
 await p.goto(base+'#settings');await p.locator('[data-action="reset"]').click();await p.locator('[data-action="confirm-reset"]').click();await p.waitForURL('**/#dashboard');await p.goto(base+'#profile');assert.equal(await p.locator('#profile-form input[name="name"]').inputValue(),'Jordan Ellis');assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});

test('Studio athlete command center, journey, search and appearance persist',{timeout:90000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'#dashboard');await p.getByText('Make today count.',{exact:true}).waitFor();
 await p.locator('[data-studio="theme"]').click();assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('st-dark')),true);await p.reload();assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('st-dark')),true);
 await p.locator('[data-studio="theme"]').click();await p.locator('[data-studio="collapse"]').click();assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('st-collapsed')),true);await p.locator('[data-studio="collapse"]').click();
 await p.goto(base+'#journey');await p.locator('[data-studio="school-detail"][data-id="great-lakes"]').click();await p.locator('#st-school-detail input[name="visit"]').fill('2027-04-15');await p.locator('#st-school-detail select[name="offer"]').selectOption('Discussion');await p.locator('#st-school-detail button[type="submit"]').click();await p.locator('.st-journey-extra').getByText('Discussion',{exact:true}).waitFor();await p.goto(base+'#calendar');await p.getByText('Campus visit · Great Lakes University',{exact:true}).waitFor();
 await p.goto(base+'#development');await p.locator('#st-goal input[name="title"]').fill('Improve command');await p.locator('#st-goal button[type="submit"]').click();await p.locator('[data-studio="goal-toggle"]').click();await p.locator('#st-performance input[name="metric"]').fill('Example velocity');await p.locator('#st-performance input[name="value"]').fill('85 mph');await p.locator('#st-performance input[name="date"]').fill('2027-04-01');await p.locator('#st-performance button[type="submit"]').click();await p.getByText('Example velocity · 85 mph',{exact:true}).waitFor();
 await p.goto(base+'#library');await p.locator('form[data-st-tag] select[name="category"]').first().selectOption('Training');await p.locator('form[data-st-tag] button[type="submit"]').first().click();await p.locator('#st-library-filter').selectOption('Training');assert.equal(await p.locator('form[data-st-tag]').count(),1);
 await p.goto(base+'#guardian');await p.locator('[data-st-guardian="0"]').check();await p.reload();assert.equal(await p.locator('[data-st-guardian="0"]').isChecked(),true);
 await p.goto(base+'#admin-demo');await p.locator('[data-st-report="report-1"]').selectOption('Resolved');await p.reload();assert.equal(await p.locator('[data-st-report="report-1"]').inputValue(),'Resolved');
 await p.goto(base+'#analytics');await p.getByText('Illustrative recruiting analytics',{exact:true}).waitFor();assert.equal(await p.locator('.st-chart-group').count(),7);
 await p.locator('[data-studio="search"]').click();await p.locator('#st-global-search').fill('Avery Walker');await p.locator('#st-search-results a').filter({hasText:'Avery Walker'}).click();await p.waitForURL(url=>url.hash.startsWith('#coach-search?q='));await p.locator('#rw-results .rw-recruit').filter({hasText:'Avery Walker'}).waitFor({state:'visible'});assert.equal(await p.locator('#rw-results .rw-recruit').count(),1);
 assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});
test('Studio coach planning, program directory and pagination work',{timeout:90000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'#coach-search');assert.equal(await p.locator('#rw-results .rw-recruit').count(),24);await p.locator('[data-rw="result-page"]').last().click();assert.ok((await p.locator('.st-pagination').innerText()).includes('Page 2 of 7'));
 await p.goto(base+'#coach-planning');await p.locator('#st-need input[name="position"]').fill('Pitcher');await p.locator('#st-need input[name="target"]').fill('3');await p.locator('#st-need button[type="submit"]').click();await p.getByText('3 target players',{exact:true}).waitFor();
 await p.locator('#st-assessment select[name="skill"]').selectOption('5');await p.locator('#st-assessment textarea[name="note"]').fill('Sample scouting assessment');await p.locator('#st-assessment button[type="submit"]').click();await p.locator('[data-studio="watch-toggle"]').first().click();await p.getByText('Avery Walker',{exact:true}).waitFor();
 await p.locator('#st-coach-event input[name="title"]').fill('Sample scouting visit');await p.locator('#st-coach-event input[name="date"]').fill('2027-05-10');await p.locator('#st-coach-event button[type="submit"]').click();await p.getByText('Sample scouting visit',{exact:true}).waitFor();
 await p.goto(base+'#coach-program');assert.equal(await p.locator('#st-program option').count(),30);await p.locator('#st-program').selectOption('studio-coach-002');await p.reload();assert.equal(await p.locator('#st-program').inputValue(),'studio-coach-002');
 for(const hash of ['dashboard','journey','coach-planning','coach-program','analytics','development','library','guardian','admin-demo']){await p.goto(base+'#'+hash);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=3),hash+' overflow');}
 assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});

test('phone menus expose all new athlete and coach tools on mobile WebKit',{timeout:120000},async()=>{
 const browser=await webkit.launch();try{const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'#home');await p.locator('.st-mobile-launch a[href="#dashboard"]').click();await p.locator('.st-mobile-shortcuts').waitFor();assert.equal(await p.locator('meta[name="roster-release"]').getAttribute('content'),'23');
 for(const hash of ['analytics','development','library','calendar','guardian','admin-demo','coach','coach-planning','coach-program','coach-team','coach-jobs','coach-compare','dashboard']){
   await p.locator('.st-mobile-nav [data-studio="mobile-menu"]').click();await p.locator('#modal .st-mobile-menu a[href="#'+hash+'"]').click();await p.waitForURL(url=>url.hash==='#'+hash);await p.locator('.st-release-note').waitFor();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth<=3),hash+' overflow');
 }
 await p.locator('.st-mobile-nav [data-studio="mobile-menu"]').click();await p.locator('#modal [data-studio="theme"]').click();assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('st-dark')),true);
 await p.locator('.st-mobile-nav [data-studio="mobile-menu"]').click();await p.locator('#modal [data-studio="refresh-demo"]').click();await p.locator('.st-mobile-shortcuts').waitFor();assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('st-dark')),true);
 assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});
test('online phone refresh bypasses a stale cached shell and offline version still works',{timeout:60000},async()=>{
 const browser=await chromium.launch();try{const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await context.newPage();
 await p.goto(base+'#dashboard');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const original=await p.evaluate(async()=>{const name=(await caches.keys()).find(k=>k.endsWith('v23-present'));const c=await caches.open(name),key=new URL('index.html',location.href);const response=await c.match(key);const html=await response.text();await c.put(key,new Response('<html><body>Old cache</body></html>',{headers:{'Content-Type':'text/html'}}));return {name,html};});
 await p.reload();await p.locator('.st-mobile-shortcuts').waitFor();assert.equal(await p.locator('meta[name="roster-release"]').getAttribute('content'),'23');
 await p.evaluate(async({name,html})=>{const c=await caches.open(name);await c.put(new URL('index.html',location.href),new Response(html,{headers:{'Content-Type':'text/html'}}));},original);
 await context.setOffline(true);await p.reload();await p.locator('.st-mobile-nav [data-studio="mobile-menu"]').click();await p.locator('#modal .st-menu-link[href="#coach-planning"]').click();await p.getByRole('heading',{name:'Build the next roster.'}).waitFor();await context.close();
 }finally{await browser.close();}
});

test('Threadline jersey and scouting story are interactive without changing local demo state',{timeout:60000},async()=>{
 const browser=await chromium.launch();try{const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'#home');await p.locator('#tl-jersey').scrollIntoViewIfNeeded();await p.locator('.tl-canvas-ready').waitFor();assert.ok(await p.getByRole('heading',{name:/Put your game out there/i}).isVisible());
 const canvas=p.locator('#tl-jersey'),before=await canvas.evaluate(c=>c.toDataURL());await canvas.focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(old=>document.querySelector('#tl-jersey').toDataURL()!==old,before);
 const saved=await p.evaluate(()=>localStorage.getItem('roster-demo-v1'));await p.locator('#tl-athlete-select').selectOption('walker');assert.ok((await p.locator('#tl-athlete-data').textContent()).includes('Avery Walker'));assert.equal(await p.evaluate(()=>localStorage.getItem('roster-demo-v1')),saved);
 await p.locator('#tl-inspect').click();await p.locator('#rw-results .rw-recruit').filter({hasText:'Avery Walker'}).waitFor();assert.equal(await p.locator('#rw-results .rw-recruit').count(),1);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test('Threadline sample card export retains PNG download and privacy boundaries',{timeout:45000},async()=>{
 const browser=await chromium.launch();try{const page=await browser.newPage({acceptDownloads:true,serviceWorkers:'block'});await page.goto(base+'#profile');await page.locator('[data-action="export-card"]').first().click();const link=page.locator('#card-export-preview a[download]');await link.waitFor({timeout:10000});assert.ok((await link.getAttribute('download')).endsWith('-roster-card.png'));assert.ok((await page.locator('#card-export-preview img').getAttribute('src')).startsWith('blob:'));const download=page.waitForEvent('download');await link.click();assert.ok((await download).suggestedFilename().endsWith('.png'));}finally{await browser.close();}
});

test('readiness opens the real form, validates links and preserves a local photo and featured clip', {timeout:60000},async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width:375,height:812},hasTouch:true,isMobile:true});
  await p.goto(base+'#dashboard');
  await p.locator('.kit-progress [data-action="add-highlight"]').tap();
  const form=p.locator('#highlight-form');
  await form.locator('[name="title"]').fill('Example reel');
  await form.locator('[name="url"]').fill('http://example.com/sample.mp4');
  await form.locator('[type=submit]').click();
  assert.match(await p.locator('#highlight-error').textContent(),/HTTPS/);
  await form.locator('[name="url"]').fill('https://example.com/sample.mp4');
  await form.locator('[type=submit]').click();
  assert.equal(await p.locator('.kit-track').getAttribute('aria-valuenow'),'100');
  await p.goto(base+'#profile');
  await p.locator('#athlete-photo').setInputFiles(path.join(root,'icon-192.png'));
  await p.locator('.ticket-portrait img[src^="data:image/jpeg"]').waitFor();
  await p.locator('[data-action=feature-highlight][data-index="1"]').click();
  await p.reload();
  assert.equal(await p.locator('.ticket-portrait img[src^="data:image/jpeg"]').count(),1);
  assert.equal(await p.locator('[data-action=feature-highlight]').first().getAttribute('data-index'),'1');
  await p.locator('[data-action="remove-photo"]').click();
  await p.locator('.ticket-portrait img[src$="ellis-23.webp"]').waitFor();
  await p.locator('.reel-poster[data-index="0"]').click();
  assert.ok(await p.locator('dialog .demo-pitch').isVisible());
 }finally{await browser.close()}
});

test('touch rotation, pause, offscreen drawing and keyboard reset', {timeout:60000},async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await p.addInitScript(()=>{
   const draw=CanvasRenderingContext2D.prototype.putImageData;
   window.framesDrawn=0;
   CanvasRenderingContext2D.prototype.putImageData=function(...args){
    if(this.canvas.id==='tl-jersey')window.framesDrawn++;
    return draw.apply(this,args);
   };
  });
  await p.goto(base);
  await p.waitForSelector('.tl-canvas-ready');
  const canvas=p.locator('#tl-jersey'),pause=p.locator('[data-tl=pause]');
  await pause.tap();await p.waitForTimeout(150);
  const snapshot=()=>canvas.evaluate(c=>c.toDataURL('image/webp',.35));
  async function still(){
   await p.waitForTimeout(170);
   const n=await p.evaluate(()=>window.framesDrawn);
   await p.waitForTimeout(300);
   assert.equal(await p.evaluate(()=>window.framesDrawn),n);
  }
  await still();
  await canvas.press('Home');await p.waitForTimeout(150);const start=await snapshot();
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:218}]:[]});
  await touch('touchStart',158);await touch('touchMove',197);await touch('touchMove',275);await touch('touchEnd');
  await p.waitForTimeout(170);assert.ok(await snapshot()!==start);
  await canvas.press('Home');await p.waitForTimeout(150);assert.ok(await snapshot()===start);
  await pause.tap();await p.locator('[data-action=about]').tap();await still();
  // The resumed jersey can settle in one frame, before press() resolves.
  const n=await p.evaluate(()=>window.framesDrawn);
  await p.keyboard.press('Escape');
  await p.waitForFunction(n=>window.framesDrawn>n,n);
  await p.locator('.tl-bottom a').tap();await p.waitForTimeout(1400);await still();
  await p.locator('#tl-athlete-select').selectOption('james');
  await p.locator('#tl-inspect').tap();await p.locator('[data-player=james]').waitFor();
  assert.equal(await p.locator('#rw-results .rw-player').count(),1);
 }finally{await b.close()}
});

test('compare shared statistics directly from the shortlist and keep stage changes', {timeout:45000},async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({serviceWorkers:'block',viewport:{width:430,height:932}});
  await p.goto(base+'#coach-search?sport=Soccer');
  assert.match(await p.locator('.active-filters').innerText(),/Soccer/);
  const ids=await p.locator('#rw-results .rw-player').evaluateAll(rows=>rows.filter(row=>row.innerText.includes('goals')).slice(0,2).map(row=>row.dataset.player));
  assert.equal(ids.length,2);
  for(const id of ids)await p.locator(`[data-rw="save"][data-id="${id}"]`).click();
  await p.goto(base+'#coach-list');
  for(const id of ids)await p.locator(`.rw-board [data-rw="compare"][data-id="${id}"]`).click();
  await p.locator('[data-rw-stage="ellis"]').selectOption('Visit planned');
  await p.locator('.compare-strip a').click();await p.locator('.stat-diff').waitFor();
  assert.match(await p.locator('.stat-diff').first().textContent(),/goals/);
  await p.reload();assert.equal(await p.locator('.rw-compare thead th').count(),3);
  await p.goto(base+'#coach-list');assert.equal(await p.locator('[data-rw-stage=ellis]').inputValue(),'Visit planned');
 }finally{await b.close()}
});

test('mobile tour, sample tools and role handoff stay independent of saved work',{timeout:90000},async()=>{
 const browser=await webkit.launch();
 try{
  const p=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
  await p.goto(base+'#home');
  const tap=selector=>p.locator(selector).tap();
  const state=()=>p.evaluate(()=>localStorage.getItem('roster-demo-v1'));
  const original=await state();
  await tap('.tour-nav [data-kit=tour]');
  await p.locator('#tour-person').selectOption('walker');
  await tap('[data-kit=next]');
  assert.ok(await p.locator('.tour-play svg').isVisible());
  for(let i=0;i<3;i++)await tap('[data-kit=next]');
  assert.equal(await p.locator('.walk-name').isVisible(),true);
  assert.equal(await p.locator('.walk-name').innerText(),'Avery Walker');
  await p.locator('.walk [name=skill]').selectOption('5');
  await tap('[data-kit=next]');
  assert.match(await p.locator('.walk').innerText(),/Skill 5\/5/);
  await tap('[data-kit=next]');
  assert.match(await p.locator('.walk').innerText(),/Avery Walker is on the tour shortlist/);
  await tap('[data-kit=next]');
  await tap('.tryout .turn-card');
  assert.equal(await p.locator('.tryout .turn-card').getAttribute('aria-pressed'),'true');
  await tap('[data-kit=sample-ink][data-key="2"]');
  await tap('[data-kit=tab][data-key="1"]');
  await tap('[data-kit=region-sample][data-key=MI]');
  assert.match(await p.locator('#sample-schools').innerText(),/Great Lakes/);
  await tap('[data-kit=tab][data-key="2"]');
  await p.locator('#sample-versus').selectOption({index:2});
  assert.equal(await p.locator('#sample-diff .scale').count(),4);
  assert.equal(await state(),original);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});

test('player card finishes, clip review, geographic filters, visits and season history',{timeout:90000},async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  p.setDefaultTimeout(7000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const route=r=>p.goto(base+'#'+r);
  await route('dashboard');
  await p.locator('.stadium-portrait').click();
  await p.locator('[data-kit=ink][data-key="1"]').click();
  await p.locator('.turn-card').press('Enter');
  assert.equal(await p.locator('.turn-card').getAttribute('aria-pressed'),'true');
  await p.keyboard.press('Escape');await p.reload();
  assert.equal(await p.locator('.stadium-header').getAttribute('data-ink'),'1');
  await p.locator('.film-still').click();
  await p.locator('[data-kit=film]').click();
  await p.waitForFunction(()=>+document.querySelector('.film input').value>50);
  await p.locator('[data-kit=film]').click();
  await p.locator('.film input').press('End');
  assert.match(await p.locator('.film').innerText(),/Pass into space/);
  await p.keyboard.press('Escape');
  await route('colleges');
  await p.locator('[data-kit=map][data-key="1"]').click();
  const ohio=p.locator('.territory [data-kit=region-school][data-key=OH]');
  await ohio.press('Enter');
  assert.equal(await ohio.evaluate(el=>el.matches('[aria-pressed=true]:focus-visible')&&getComputedStyle(el).outlineWidth==='3px'),true);
  const list=await p.locator('.colleges-grid article').allTextContents();
  assert.ok(list.length&&list.every(t=>t.includes('OH')));
  await route('journey');await p.locator('.time-line button').first().click();
  await p.locator('#st-school-detail [name=visit]').fill('2028-05-08');
  await p.locator('#st-school-detail button[type=submit]').click();
  await p.locator('.time-line').getByText('Campus visit',{exact:true}).first().waitFor();
  await route('stats');
  for(const v of ['15','17']){
   await p.locator('#rw-stats [name=s0]').fill(v);
   await p.locator('#rw-stats button').click();
  }
  await p.reload();
  assert.equal(await p.locator('.season-plot circle').count(),2);
  assert.equal(await p.locator('.season strong').textContent(),'17');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});

test('coach drawer, ratings, draggable stage board, formation and territories',{timeout:90000},async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  p.setDefaultTimeout(7500);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'#coach-search');
  await p.locator('#rw-search').fill('Jordan Ellis');
  await p.locator('[data-rw=profile][data-id=ellis]').click();
  await p.locator('#kit-report [name=skill]').selectOption('4');
  await p.locator('#kit-report [name=academics]').selectOption('2');
  await p.locator('#kit-report [name=fit]').selectOption('5');
  await p.locator('#kit-report textarea').fill('Private rating note');
  await p.locator('#modal [data-rw=save]').click();
  assert.equal(await p.locator('#kit-report textarea').inputValue(),'Private rating note');
  await p.locator('#kit-report button').click();
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#rw-search').inputValue(),'Jordan Ellis');
  await p.goto(base+'#coach-list');
  await p.locator('[data-prospect=ellis]').dragTo(p.locator('[data-stage=Watching]'));
  await p.reload();
  assert.equal(await p.locator('[data-rw-stage=ellis]').inputValue(),'Watching');
  await p.locator('.rw-board [data-rw=profile]').first().click();
  assert.equal(await p.locator('#kit-report [name=skill]').inputValue(),'4');
  assert.equal(await p.locator('#kit-report [name=academics]').inputValue(),'2');
  assert.equal(await p.locator('#kit-report [name=fit]').inputValue(),'5');
  assert.equal(await p.locator('#kit-report textarea').inputValue(),'Private rating note');
  await p.keyboard.press('Escape');
  await p.goto(base+'#coach-planning');
  await p.locator('#st-planning-sport').selectOption('Soccer');
  await p.locator('[data-kit=unit][data-key="1"]').click();
  await p.locator('[data-unit="1"] [data-rw=team]').first().click();
  assert.match(await p.locator('[data-unit="1"]').innerText(),/1 on team/);
  await p.locator('[data-kit=region-coach][data-key=MI]').click();
  await p.waitForURL(url=>url.hash.includes('region=MI'));
  assert.equal(await p.locator('[data-rw-filter=sport]').inputValue(),'Soccer');
  assert.equal(await p.locator('[data-rw-filter=region]').inputValue(),'MI');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});

test('presentation tour hands each player, program and grades to an isolated board',{timeout:120000},async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:1280,height:650},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  await p.goto(base+'#home');
  const saved=JSON.stringify({version:1,profile:{name:'Saved sample'},workspace:{notes:{walker:'Keep this note'}}});
  await p.evaluate(s=>localStorage.setItem('roster-demo-v1',s),saved);
  const intact=async()=>assert.equal(await p.evaluate(()=>localStorage.getItem('roster-demo-v1')),saved);
  for(const [id,name,sport] of [['ellis','Jordan Ellis','Soccer'],['walker','Avery Walker','Baseball'],['james','Morgan James','Basketball']]){
   await p.goto(base+'#home');
   if(id!=='walker')await p.locator('.present-start').click();
   await p.locator('.tour-nav [data-kit=tour]').click();
   await p.locator('#tour-person').selectOption(id);
   const next=p.locator('[data-kit=next]');
   await next.click();await next.click();
   const school=p.locator('#tour-school');await school.selectOption({index:1});
   const program=await school.locator('option:checked').innerText();
   await next.click();await next.click();
   for(const [k,v] of [['skill','4'],['academics','2'],['fit','5']])await p.locator('.walk [name='+k+']').selectOption(v);
   await next.click();await next.click();
   await p.locator('.walk a[href$="#coach-list"]').click();
   const card=p.locator('[data-prospect='+id+']');
   await card.waitFor();
   assert.ok((await card.innerText()).includes(program));
   assert.equal(await card.locator('select').inputValue(),'Shortlisted');
   await p.reload();
   await card.locator('[data-rw=profile]').click();
   assert.deepEqual(await p.locator('#kit-report select').evaluateAll(els=>els.map(e=>e.value)),['4','2','5']);
   await p.keyboard.press('Escape');
   const scenes=p.locator('.present-bar select');
   await scenes.selectOption('2');await p.locator('.stadium-copy').waitFor();
   assert.equal(await p.locator('.stadium-copy h1').textContent(),name);
   await p.locator('.film-still').click();await p.locator('.film input').press('End');
   await p.waitForFunction(()=>document.querySelector('.film output')?.textContent==='0:12');
   await p.keyboard.press('Escape');
   await scenes.selectOption('4');await p.waitForURL(url=>url.hash.startsWith('#coach-search'));
   await p.locator('[data-player='+id+']').waitFor();
   assert.equal(await p.locator('#rw-search').inputValue(),name);
   await scenes.selectOption('7');await p.locator('#st-planning-sport').waitFor();
   assert.equal(await p.locator('#st-planning-sport').inputValue(),sport);
   await intact();
   await p.locator('.start-over').click();await p.waitForURL(url=>url.hash==='#home'&&!url.search);
   await p.locator('.present-bar').waitFor();
   await scenes.selectOption('5');await p.locator('.rw-board').waitFor();
   assert.equal(await p.locator('[data-prospect=ellis]').count(),0);
   assert.ok(await p.locator('[data-prospect]').count()>=4);
   await scenes.selectOption('4');
   await p.locator('[data-player=ellis] [data-rw=save]').click();
   await p.locator('#advance').click();
   const first=p.locator('[data-prospect]').first();
   assert.equal(await first.getAttribute('data-prospect'),'ellis');
   assert.ok(await first.locator('.present-grade').evaluate(g=>g.getBoundingClientRect().bottom<=innerHeight));
   await p.locator('.leave').click();await p.locator('.present-start').waitFor();
   await p.locator('.tl-roles a[href="#dashboard"]').click();await p.locator('.stadium-copy').waitFor();
   assert.equal(await p.locator('.stadium-copy h1').textContent(),'Saved sample');
   await intact();
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});

test('short projector and laptop windows keep the hero, tour and closing controls in view',{timeout:90000},async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({serviceWorkers:'block',reducedMotion:'reduce'});p.setDefaultTimeout(7000);
  for(const [width,height] of [[1280,650],[1280,720],[1024,768],[1366,768],[1440,900]]){
   await p.setViewportSize({width,height});
   await p.goto(base+'present.html?start#home');await p.locator('.tl-canvas-ready').waitFor();
   await p.evaluate(()=>document.fonts.ready);
   assert.ok(await p.locator('.tl-bottom a,.tl-controls button').evaluateAll(els=>els.length===3&&els.every(e=>e.getBoundingClientRect().bottom<=innerHeight)));
   await p.locator('.tour-nav [data-kit=tour]').click();
   for(let i=0;i<7;i++){
    const action=p.locator('[data-kit=next]');
    assert.ok(await action.evaluate(el=>el.getBoundingClientRect().bottom<=el.closest('dialog').getBoundingClientRect().bottom),width+' step '+i);
    await action.click();
   }
   await p.locator('.present-bar select').selectOption('9');
   await p.locator('.finale .tl-canvas-ready').waitFor();
   assert.match(await p.locator('h1').textContent(),/Beyond the stats/);
   assert.ok(await p.locator('.finale .tl-controls').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1));
  }
 }finally{await b.close()}
});

test('phone presentation works offline including reset, the animated close and exit',{timeout:65000},async()=>{
 const b=await chromium.launch();try{
  const ctx=await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  const p=await ctx.newPage();p.setDefaultTimeout(11000);
  await p.goto(base+'#home');await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await p.locator('.present-start').tap();
  await p.locator('.present-bar').waitFor();
  await p.locator('#advance').tap();
  await p.locator('#tl-athlete-select').selectOption('walker');
  await p.locator('#advance').tap();await p.locator('.stadium-copy').waitFor();
  assert.equal(await p.locator('.stadium-copy h1').textContent(),'Avery Walker');
  await p.reload();await p.locator('.stadium-copy').waitFor();
  assert.equal(await p.locator('.stadium-copy h1').textContent(),'Avery Walker');
  await p.locator('.present-bar select').selectOption('9');
  await p.locator('.finale .tl-canvas-ready').waitFor();
  await p.locator('[data-tl=pause]').tap();
  assert.equal(await p.locator('[data-tl=pause]').getAttribute('aria-pressed'),'true');
  await p.locator('.start-over').tap();await p.locator('.tour-nav').waitFor();
  await p.locator('.present-bar select').selectOption('2');await p.locator('.stadium-copy').waitFor();
  assert.equal(await p.locator('.stadium-copy h1').textContent(),'Jordan Ellis');
  await p.locator('.leave').tap();await p.locator('.present-start').waitFor();
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('roster-presentation-1')),null);
 }finally{await b.close()}
});

test('the Roster mark and base styles survive empty CDN responses and a stale homepage',{timeout:60000},async()=>{
 const browser=await chromium.launch();
 try{
  const ctx=await browser.newContext({viewport:{width:650,height:850}});
  let stale=false,retries=0,oldLogo=0;
  await ctx.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(stale&&url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<title>Old Roster</title>'});
   if(url.pathname==='/roster-logo.webp'){oldLogo++;return route.fulfill({contentType:'image/webp',body:''})}
   if(url.pathname==='/styles.css'){
    if(!url.searchParams.has('retry'))return route.fulfill({contentType:'text/css',body:''});
    retries++;
   }
   return route.continue();
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(12000);
  const check=async()=>{
   await p.locator('.tl-nav .brand img').evaluate(img=>img.decode());
   assert.ok(await p.locator('.tl-nav .brand img').evaluate(img=>img.naturalWidth>0));
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('.tl-nav .brand')).textDecorationLine==='none');
  };
  await p.goto(base+'index.html?v=23#home');
  await check();
  assert.ok(retries>0);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const bytes=await p.evaluate(async()=>{
   const cache=await caches.open((await caches.keys()).find(k=>k.endsWith('v23-present')));
   return (await (await cache.match('./styles.css?v=23')).text()).length;
  });
  assert.ok(bytes>0);
  stale=true;
  await p.goto(base);await check();
  await ctx.setOffline(true);await p.reload();await check();
  assert.equal(oldLogo,0);
 }finally{await browser.close()}
});
