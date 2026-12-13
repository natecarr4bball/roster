/* Capture the actual v17 baseline and v18 design without publishing. */
const { chromium,webkit }=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'review-output'),baseline=fs.mkdtempSync(path.join(os.tmpdir(),'roster-v17-'));
fs.mkdirSync(out,{recursive:true});
const baseSha='ab2ab277f8045673fe71f89bcbf554ad7e5a1651';
execFileSync('git',['archive','--format=tar','-o',path.join(baseline,'base.tar'),baseSha],{cwd:root});execFileSync('tar',['xf',path.join(baseline,'base.tar'),'-C',baseline]);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
let upgradeMode=false;
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost');const before=u.pathname.startsWith('/before/roster/');const dir=before||upgradeMode?baseline:root,prefix=before?'/before/roster/':'/roster/';if(!u.pathname.startsWith(prefix))throw Error('prefix');const name=decodeURIComponent(u.pathname.slice(prefix.length))||'index.html',f=path.resolve(dir,name);if(!f.startsWith(dir+path.sep))throw Error('outside root');res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.statusCode=404;res.end('Not found');}});
const routes=['home','dashboard','profile','colleges','coach','coach-search','coach-list','coach-compare','plans'];
const report={baseSha,head:execFileSync('git',['rev-parse','HEAD'],{cwd:root}).toString().trim(),captures:[],checks:[]};
async function seed(p){await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('roster-demo-v1')||'{"version":1,"plan":"Pro"}');s.workspace={...s.workspace,saved:['ellis','walker'],compare:['ellis','walker'],stage:{ellis:'Shortlisted',walker:'Visit planned'}};localStorage.setItem('roster-demo-v1',JSON.stringify(s));});await p.reload();}
async function capture(browser,origin,width,height,before,engine='chromium'){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600,serviceWorkers:'block',reducedMotion:'reduce'});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const dir=path.join(out,before?'before':'after',engine,String(width));fs.mkdirSync(dir,{recursive:true});
 await p.goto(origin+'#dashboard');await p.locator('#main').waitFor();await seed(p);
 for(const route of !before&&[375,1440].includes(width)?[...routes,'compare','journey','messages','settings','tools','matches','calendar','feed','stats','activity','resume','analytics','development','library','guardian','admin-demo','coach-team','coach-jobs','coach-planning','coach-program']:routes){
  const start=errors.length;await p.goto(origin+'#'+route);await p.locator('#main').waitFor();await p.evaluate(()=>document.fonts.ready);if(!before&&route==='home')await p.locator('.tl-canvas-ready').waitFor({timeout:8000});await p.waitForTimeout(180);
  const metrics=await p.evaluate(()=>({scrollWidth:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,heading:document.querySelector('h1')?.textContent.trim(),release:document.querySelector('meta[name="roster-release"]')?.content}));
  const file=path.join(dir,route+'.jpg');await p.screenshot({path:file,type:'jpeg',quality:84,fullPage:route==='home'&&[375,1440].includes(width)});
  report.captures.push({engine,before,width,height,route,...metrics,errors:errors.slice(start),file:path.relative(out,file)});
 }
 if(!before&&width===1440){await p.goto(origin+'#dashboard');await p.locator('[data-studio="theme"]').click();await p.waitForTimeout(1800);await p.screenshot({path:path.join(dir,'dashboard-dark.jpg'),type:'jpeg',quality:84});}
 await context.close();
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,origin=base+'/roster/',old=base+'/before/roster/';
 try{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [w,h] of [[375,812],[1440,900]])await capture(browser,old,w,h,true);
  for(const [w,h] of [[375,812],[430,932],[768,1024],[1024,900],[1440,900],[1920,1080]])await capture(browser,origin,w,h,false);
  // Migrate an actual cached v17 installation to v18 on the same /roster/ URL.
  upgradeMode=true;
  const migration=await browser.newContext({viewport:{width:390,height:844}});
  try{const page=await migration.newPage();await page.goto(origin+'#dashboard');await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('roster-demo-v1')||'{"version":1,"plan":"Pro"}');s.profile={...s.profile,name:'Local Preview Athlete'};s.workspace={...s.workspace,saved:['walker'],notes:{walker:'Local v17 note'}};localStorage.setItem('roster-demo-v1',JSON.stringify(s));});upgradeMode=false;await page.reload();await page.waitForFunction(()=>document.querySelector('meta[name="roster-release"]')?.content==='18');await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await page.waitForFunction(async()=>{const names=await caches.keys();return names.some(n=>n.endsWith('v18-threadline'))&&!names.some(n=>n.endsWith('v17-mobile'));});await migration.setOffline(true);await page.reload();await page.locator('#main').waitFor();const result=await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('roster-demo-v1'));return {release:document.querySelector('meta[name="roster-release"]').content,name:s.profile.name,note:s.workspace.notes.walker};});if(result.release!=='18'||result.name!=='Local Preview Athlete'||result.note!=='Local v17 note')throw Error('Migration check failed: '+JSON.stringify(result));report.checks.push({name:'v17 to v18 same-path offline upgrade and local state retention',pass:true});}finally{upgradeMode=false;await migration.close();}
  const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:path.join(out,'video'),size:{width:1280,height:800}},serviceWorkers:'block'});const p=await context.newPage();
  await p.goto(origin+'#home');await p.locator('.tl-canvas-ready').waitFor();await p.waitForTimeout(1100);const b=await p.locator('#tl-jersey').boundingBox();await p.mouse.move(b.x+b.width*.55,b.y+b.height*.45);await p.mouse.down();await p.mouse.move(b.x+b.width*.72,b.y+b.height*.45,{steps:20});await p.mouse.up();await p.waitForTimeout(350);await p.locator('[data-tl="reset"]').click();await p.locator('#tl-athlete-select').scrollIntoViewIfNeeded();await p.locator('#tl-athlete-select').selectOption('walker');await p.locator('[data-tl="play"]').click();await p.waitForTimeout(1000);await p.locator('#tl-inspect').click();await p.locator('#rw-results .rw-recruit').filter({hasText:'Avery Walker'}).waitFor();await p.waitForTimeout(1000);await context.close();
 }finally{await browser.close();}
 const wb=await webkit.launch();try{await capture(wb,origin,430,932,false,'webkit');}finally{await wb.close();}
 }finally{fs.writeFileSync(path.join(out,'visual-report.json'),JSON.stringify(report,null,2));server.close();fs.rmSync(baseline,{recursive:true,force:true});}
 const issues=report.captures.filter(x=>!x.before&&(x.errors.length||x.scrollWidth-x.viewport>3));if(issues.length){console.log('Visual issues',JSON.stringify(issues));process.exitCode=1;}else console.log('Visual capture complete:',report.captures.length,'screens.');
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
