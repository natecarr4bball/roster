const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const core=require('../workspace-core.js');
const studio=require('../studio-core.js');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('all browser scripts parse',()=>{for(const f of ['app.js','experience.js','showcase.js','workspace-core.js','workspace.js','studio-core.js','studio.js','threadline.js','threadline-mount.js','playbook.js','presentation.js','roster.js','sw.js'])assert.doesNotThrow(()=>new vm.Script(read(f),{filename:f}));});
test('fictional records are unique and include 15 sports',()=>{assert.equal(core.recruits.length,150);assert.equal(new Set(core.recruits.map(r=>r.id)).size,150);assert.equal(new Set(core.recruits.map(r=>r.sport)).size,15);});
test('search by position and combined sport/GPA',()=>{assert.equal(core.filterRecruits({q:' LHP '})[0].id,'walker');const hits=core.filterRecruits({sport:'Baseball',minGpa:3.7});assert.ok(hits.some(r=>r.id==='park'));assert.ok(hits.every(r=>r.sport==='Baseball'&&r.gpa>=3.7));});
test('graduation year, state, and shortlist filters',()=>{assert.equal(core.filterRecruits({year:2027}).length,core.recruits.filter(r=>r.year===2027).length);assert.equal(core.filterRecruits({region:'MI'}).length,core.recruits.filter(r=>r.region==='MI').length);assert.deepEqual(core.filterRecruits({savedOnly:true,saved:['ellis']}).map(r=>r.id),['ellis']);});
test('no matching athletes returns empty list',()=>assert.deepEqual(core.filterRecruits({q:'no such recruit'}),[]));
test('normalize removes unknown and duplicate IDs, constrains comparisons',()=>{const s=core.normalize({saved:['bad','ellis','ellis'],compare:['ellis','walker','reyes','james'],jobs:['j1','bad'],team:['walker','walker']});assert.deepEqual(s.saved,['ellis']);assert.equal(s.compare.length,3);assert.deepEqual(s.jobs,['j1']);assert.deepEqual(s.team,['walker']);});
test('shortlist stages are validated and counted',()=>{const s=core.normalize({saved:['ellis','walker'],stage:{ellis:'bad',walker:'Visit planned'}});assert.equal(s.stage.ellis,'Shortlisted');assert.equal(s.stage.walker,'Visit planned');assert.equal(core.progress(s.saved,s.stage).reduce((n,x)=>n+x.count,0),2);});
test('comparison toggle is bounded',()=>{assert.deepEqual(core.toggle(['ellis'],'ellis'),[]);assert.deepEqual(core.toggle(['ellis'],'walker',1),['ellis']);});
test('fit weights explain full, partial and unknown matches',()=>{const s={sports:['Soccer'],major:'Business, Education',division:'Division II',state:'MI'};assert.equal(core.schoolFit(s,{sport:'Soccer',major:'Business'},{division:'Division II',region:'MI'}).score,100);assert.equal(core.schoolFit(s,{sport:'Soccer',major:'Engineering'}).score,63);assert.equal(core.schoolFit(s,{}).score,null);});
test('malformed local data falls back and notes have bounds',()=>{assert.deepEqual(core.normalize(null).saved,[]);assert.equal(core.normalize({notes:{ellis:'x'.repeat(900)}}).notes.ellis.length,600);assert.equal(core.normalize({events:[{id:'1',title:'Test',date:'bad'}]}).events.length,0);});
test('stats survive JSON with empty positions',()=>{const stats=JSON.stringify(['','7','18']);assert.equal(core.normalize({stats:{Soccer:stats}}).stats.Soccer,stats);});
test('original pricing tiers and annual prices retained',()=>{const s=read('app.js');for(const [n,m,y] of [['Free',0,0],['Starter',19.99,199],['Pro',34.99,349],['Elite',59.99,599]])assert.ok(s.includes(n+':{monthly:'+m+',annual:'+y));});
test('entrypoint and offline assets include workspace files',()=>{
 const h=read('index.html'),sw=read('sw.js'),order=require('../scripts/pack.cjs');
 for(const f of ['workspace.css','studio.css','threadline.css','roster.js','ellis-23.webp','field-play.svg','territories.svg']){
   assert.ok(/\.(svg|webp)$/.test(f)?read('roster.js').includes(f):h.includes(f),f);
   assert.ok(sw.includes(f),f);assert.ok(fs.existsSync(path.join(root,f)),f);
 }
 for(const f of ['showcase.js','workspace-core.js','workspace.js','studio-core.js','studio.js','playbook.js','threadline-mount.js'])assert.ok(order.includes(f),f);
 assert.ok(order.indexOf('showcase.js')<order.indexOf('workspace-core.js'));assert.ok(order.indexOf('workspace-core.js')<order.indexOf('workspace.js'));
});
test('manifest preserves standalone install and icons',()=>{const m=JSON.parse(read('manifest.webmanifest'));assert.equal(m.display,'standalone');assert.ok(m.start_url.includes('#dashboard'));for(const i of m.icons)assert.ok(fs.existsSync(path.join(root,i.src)));});
test('new interface has guarded routes and escaped user text',()=>{const s=read('workspace.js');assert.ok(s.includes('Object.hasOwn(pages,route)'));assert.ok(s.includes('esc(resumeText())'));assert.ok(s.includes('esc(p.title)'));assert.ok(s.includes('esc(p.body)'));assert.ok(s.includes('esc(w.notes[r.id])'));});

test('uncompressed JS and CSS stay below a 350 KB classroom-demo budget',()=>{const names=Array.from(read('index.html').matchAll(/(?:src|href)="\.\/([^"]+\.(?:js|css))\?/g),m=>m[1]);assert.ok(names.includes('roster.js')&&names.length>=7);const bytes=names.reduce((n,f)=>n+fs.statSync(path.join(root,f)).size,0);console.log('JS + CSS bytes:',bytes);assert.ok(bytes<350000);});


test('local storage migration retains valid fields and rejects malformed records',()=>{
  const bootstrap=read('app.js').split('let state=readState()')[0];
  const ctx=vm.createContext({URL});
  const normalize=new vm.Script(bootstrap+'\nnormalizeDemoState').runInContext(ctx);
  const s=normalize({version:1,plan:'Pro',billing:'annual',profile:{name:42,sport:'Baseball',photo:'data:image/svg+xml;base64,AAAA',jersey:'14'},saved:['great-lakes','great-lakes','invalid'],messages:{'great-lakes':[null,{text:'valid'}],'unknown':[{text:'ignored'}]},highlights:[null,{title:'bad',type:'link',url:'javascript:alert(1)'},{title:'credential',type:'link',url:'https://a:b@example.com'},{title:'valid',type:'link',url:'https://example.com/video.mp4'}],journeyTasks:{'great-lakes':{action:'Visit',due:'2027-02-30'}},review:{schools:['great-lakes','invalid'],note:'Sample question'},workspace:{saved:['walker']}});
  assert.equal(s.profile.name,'Jordan Ellis');assert.equal(s.profile.sport,'Baseball');assert.equal(s.profile.photo,'');assert.equal(s.profile.jersey,'14');
  assert.equal(JSON.stringify(s.saved),'["great-lakes"]');assert.equal(s.messages['great-lakes'].length,1);assert.equal(s.messages['great-lakes'][0].text,'valid');assert.equal(s.highlights.length,1);assert.equal(s.highlights[0].title,'valid');
  assert.equal(s.journeyTasks['great-lakes'].due,'');assert.equal(s.review.schools.length,1);assert.equal(s.workspace.saved[0],'walker');assert.equal(s.billing,'annual');
});
test('workspace rejects impossible dates, duplicate IDs and collisions with fictional posts',()=>{
  const w=core.normalize({events:[{id:'1',title:'bad',date:'2027-02-29'},{id:'2',title:'valid',date:'2028-02-29'},{id:'2',title:'duplicate',date:'2028-03-01'}],feed:[{id:'p1',title:'collision'},{id:'x',title:'valid'},{id:'x',title:'duplicate'},{id:'',title:'empty ID'}],activity:[{text:'One'}],seen:29});
  assert.deepEqual(w.events.map(x=>x.title),['valid']);assert.deepEqual(w.feed.map(x=>x.title),['valid']);assert.equal(w.seen,1);
});
test('entrypoint restricts scripts, external frames and active content',()=>{const h=read('index.html');assert.ok(h.includes("script-src 'self'"));assert.ok(h.includes("object-src 'none'"));assert.ok(h.includes("frame-src https://www.youtube-nocookie.com https://player.vimeo.com"));assert.ok(h.includes("form-action 'self'"));assert.ok(!h.includes("script-src 'self' 'unsafe-inline'"));});


test('coach search sorts filtered results and supports shortlist-only discovery',()=>{const ranked=core.filterRecruits({sport:'Baseball',sort:'gpa'});assert.ok(ranked.every((r,i)=>i===0||ranked[i-1].gpa>=r.gpa));assert.ok(ranked.some(r=>r.id==='park'));assert.deepEqual(core.filterRecruits({savedOnly:true,saved:['walker','ellis'],sort:'name'}).map(x=>x.id),['walker','ellis']);});
test('job search combines employment, sport and saved filters',()=>{assert.deepEqual(core.filterJobs({q:'assistant',type:'Part-time'}).map(x=>x.id),['j1','j4']);assert.deepEqual(core.filterJobs({sport:'Baseball',savedOnly:true,saved:[]}),[]);assert.deepEqual(core.filterJobs({savedOnly:true,saved:['j2']}).map(x=>x.id),['j2']);});
test('prospect CSV exports only fictional fields and validated stages',()=>{const csv=core.prospectCsv(['walker'],{walker:'Visit planned'});assert.ok(csv.includes('"Avery Walker","Baseball","LHP","2027","Troy","MI","3.5","Visit planned"'));assert.ok(!csv.includes('Jordan Ellis'));assert.ok(!csv.includes('Scouting note'));assert.ok(!csv.includes('Message draft'));assert.ok(core.prospectCsv(['walker'],{walker:'=HYPERLINK("bad")'}).includes('"Shortlisted"'));});

test('unexpected stored profile keys and object values cannot break views',()=>{
  const bootstrap=read('app.js').split('let state=readState()')[0],ctx=vm.createContext({URL}),normalize=new vm.Script(bootstrap+'\nnormalizeDemoState').runInContext(ctx);
  const s=normalize({version:1,plan:{toString:null},profile:{sport:'constructor'},workspace:{}});
  assert.equal(s.plan,'Pro');assert.equal(s.profile.sport,'Soccer');
  const w=core.normalize({feed:[{id:'p9',title:'Update',body:{toString:null}}],activity:[{text:'Update',date:{toString:null}}],preferences:{division:{toString:null}}});
  assert.equal(w.feed[0].body,'');assert.equal(w.activity[0].date,'');assert.equal(w.preferences.division,'');
});

test('expanded catalog is deterministic, consistent and fictional',()=>{
 assert.equal(studio.schools.length,42);assert.equal(studio.coaches.length,30);assert.equal(core.jobs.length,25);assert.equal(studio.activity.length,210);
 assert.equal(new Set(studio.schools.map(s=>s.id)).size,42);assert.equal(new Set(studio.coaches.map(s=>s.id)).size,30);
 assert.ok(studio.coaches.every(c=>studio.schools.some(s=>s.id===c.school)));
 assert.ok(studio.activity.every(a=>studio.recruits[a.athlete]&&a.week>=1&&a.week<=7));
 assert.equal(studio.groupActivity().length,7);
});
test('Studio local model validates dates, duplicates, ratings and unsafe keys',()=>{
 const s=studio.normalize({theme:'invalid',goals:[{id:'a',title:'Run',due:'2027-02-30'},{id:'a',title:'Duplicate'}],performances:[{id:'x',sport:'Baseball',metric:'Velocity',value:'85 mph',date:'2027-04-01'},{id:'bad',metric:'x',value:'y',date:'invalid'}],assessments:{walker:{skill:99,academics:-1,fit:4,note:'Example'}},watch:['walker','walker','invalid space'],reports:{'report-1':'Resolved'},guardian:[true,false]});
 assert.equal(s.theme,'light');assert.equal(s.goals.length,1);assert.equal(s.goals[0].due,'');assert.equal(s.performances.length,1);
 assert.equal(s.assessments.walker.skill,5);assert.equal(s.assessments.walker.academics,1);assert.deepEqual(s.watch,['walker']);assert.equal(s.reports['report-1'],'Resolved');assert.deepEqual(s.guardian,[true,false,false,false]);
});
test('readiness represents completed checklist actions, not a recruiting prediction',()=>{
 const r=studio.readiness({name:'Sample',sport:'Baseball',position:'Pitcher',year:'2028',school:'Sample',city:'MI',gpa:'3.5',major:'Business',bio:'Example',statLine:'85 mph'},[{type:'link'}],['a','b','c']);assert.equal(r.score,100);assert.equal(r.items[4].done,false);assert.equal(studio.readiness({},[],[]).score,0);
});

test('mobile release versions all JS and CSS and prefers online navigation with offline fallback',()=>{
 const h=read('index.html'),sw=read('sw.js');assert.ok(h.includes('name="roster-release" content="23"'));
 for(const match of h.matchAll(/(?:src|href)="\.\/([^"]+\.(?:js|css))([^"]*)"/g))assert.equal(match[2],'?v=23',match[1]);
 assert.ok(sw.includes("const RELEASE='23'"));assert.ok(sw.includes("cache:'no-cache'"));assert.ok(sw.includes('cache.match(fallback)'));assert.ok(read('studio.js').includes('function mobileMenu()'));
});
test('development trends only compare the same metric and measurement unit',()=>{
 const trend=studio.performanceTrend([{metric:'Velocity',value:'85 mph',date:'2027-04-01'},{metric:'Velocity',value:'87 mph',date:'2027-04-02'},{metric:'Velocity',value:'140 km/h',date:'2027-03-31'},{metric:'Sprint',value:'5 s',date:'2027-03-30'}]);
 assert.equal(trend.unit,'mph');assert.deepEqual(trend.rows.map(r=>r.number),[85,87]);assert.equal(studio.performanceTrend([{metric:'Velocity',value:'85 mph',date:'2027-04-01'}]),null);
 assert.equal(studio.normalize({watch:['walker','unknown'],schoolDetails:{unknown:{visit:'2027-05-01'}}}).watch.length,1);
 assert.deepEqual(studio.normalize({schoolDetails:{unknown:{visit:'2027-05-01'}}}).schoolDetails,{});
});

test('Threadline assets are procedural, local and mounted after existing workspace',()=>{
 const h=require('../scripts/pack.cjs'),sw=read('sw.js');assert.ok(h.indexOf('threadline.js')<h.indexOf('showcase.js'));assert.ok(h.indexOf('studio.js')<h.indexOf('threadline-mount.js'));assert.ok(sw.includes('ellis-23.webp'));assert.ok(sw.includes('field-play.svg'));for(const n of ['showcase.js','workspace.js'])assert.ok(!/\.\/(?:athlete|highlight|campus-city|campus-lakeside)\.webp/.test(read(n)),n);assert.ok(read('threadline.js').includes('prefers-reduced-motion'));assert.ok(read('threadline.js').includes('IntersectionObserver'));
});

test('presentation entry keeps its optional files separate and available offline',()=>{
 const home=read('index.html'),entry=read('present.html'),sw=read('sw.js');
 assert.ok(entry.includes('<body data-present>'));
 assert.ok(!home.includes('presentation.js')&&!home.includes('presentation.css'));
 for(const file of ['presentation.js','presentation.css']){
  assert.ok(entry.includes(file+'?v=23')&&sw.includes(file+'?v=23'));
 }
 assert.ok(entry.indexOf('presentation.js')<entry.indexOf('roster.js'));
 assert.ok(sw.includes('./present.html'));
 assert.ok(!read('presentation.js').includes('localStorage'));
});
