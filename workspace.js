/* Roster's two-sided recruiting workspace. Extends the existing app; no server or paid services. */
(function rosterWorkspace(){
  'use strict';
  const core=globalThis.RosterWorkspaceCore;
  if(!core)return;
  const coachTabs=[['coach','grid','Overview'],['coach-search','search','Discover'],['coach-list','bookmark','Shortlist'],['coach-compare','grid','Compare'],['coach-team','user','Team'],['coach-jobs','cap','Jobs'],['coach-planning','clock','Planning'],['coach-program','user','Program']];
  const athleteTabs=[['tools','grid','Recruiting tools'],['matches','cap','College fit'],['calendar','clock','Calendar'],['feed','play','Highlights feed'],['stats','edit','Sport stats'],['activity','message','Activity'],['resume','user','Recruiting résumé'],['analytics','grid','Analytics'],['development','edit','Development'],['library','play','Highlight library'],['guardian','shield','Guardian preview'],['admin-demo','shield','Safety preview']];
  const coachRoutes=new Set(coachTabs.map(x=>x[0])), athleteRoutes=new Set(athleteTabs.map(x=>x[0]));
  const f={q:'',sport:'',year:'',region:'',minGpa:'',sort:'',savedOnly:''};
  const jobFilters={q:'',sport:'',type:'',savedOnly:''};
  let w,resultPage=0,lastDiscoveryHash='';
  const byId=id=>core.recruits.find(r=>r.id===id);
  const short=x=>String(x??'').trim();
  const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const dateLabel=d=>{const x=new Date(`${d}T12:00:00`);return Number.isNaN(x.getTime())?'Date not set':x.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});};
  const dateValid=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const x=new Date(d+'T12:00:00Z');return !Number.isNaN(x.getTime())&&x.toISOString().slice(0,10)===d;};
  const sync=()=>{w=state.workspace=core.normalize(state.workspace);};
  function save(text){
    if(text){const wasFull=w.activity.length>=30;w.activity.unshift({text,date:new Date().toISOString()});w.activity=w.activity.slice(0,30);if(wasFull)w.seen=Math.max(0,w.seen-1);}
    state.workspace=core.normalize(w);w=state.workspace;persist();
  }
  const action=(a,label,id='',cls='btn light',more='')=>`<button type="button" class="${cls}" data-rw="${a}"${id?` data-id="${esc(id)}"`:''}${more?' '+more:''}>${label}</button>`;
  const link=(route,label,cls='btn light')=>`<a class="${cls}" href="#${route}">${label}</a>`;
  const option=(value,label,selected)=>`<option value="${esc(value)}"${String(value)===String(selected)?' selected':''}>${esc(label)}</option>`;
  const options=(list,current,empty='Any')=>option('',empty,current)+list.map(x=>option(x,x,current)).join('');
  const panel=(title,body,extra='')=>`<section class="panel rw-panel"><div class="panel-header"><h2>${title}</h2>${extra}</div><div class="panel-content">${body}</div></section>`;
  const empty=(text,route='',label='Explore')=>`<div class="rw-empty"><p>${text}</p>${route?link(route,label):''}</div>`;
  const demo='<p class="rw-disclaimer">Classroom demo · Fictional people and schools · No messages, applications, offers or payments are sent. Use sample information only.</p>';
  const tabs=(items,active)=>`<nav class="rw-tabs" aria-label="${coachRoutes.has(active)?'Coach tools':'Athlete tools'}">${items.map(([r,i,n])=>`<a href="#${r}"${r===active?' aria-current="page"':''}>${icon(i,17)}<span>${n}</span></a>`).join('')}</nav>`;
  const metric=(name,value,caption='')=>`<article class="rw-metric"><span>${name}</span><strong>${value}</strong>${caption?`<small>${caption}</small>`:''}</article>`;
  const header=(label,title,sub,cta='')=>`<div class="rw-heading"><div><div class="app-kicker">${label}</div><h1>${title}</h1><p>${sub}</p></div>${cta?`<div class="rw-actions">${cta}</div>`:''}</div>`;
  const coachHeading=(title,sub,cta='')=>header('COACH WORKSPACE / FREE DEMO',title,sub,cta);
  function coachShell(route,body){
    return `<div class="app-shell rw-coach-shell"><aside class="sidebar">${brand()}<div class="eyebrow">Coach workspace</div><nav class="side-links" aria-label="Coach navigation">${coachTabs.map(([r,i,n])=>`<a href="#${r}"${r===route?' class="active" aria-current="page"':''}>${icon(i)}${n}</a>`).join('')}</nav><div class="side-end"><div class="sidebar-note"><strong>Recruit with purpose.</strong>Organize sample prospects. No real recruiting activity.</div><a href="#dashboard">${icon('user',18)} Athlete workspace</a><a href="#home">${icon('globe',18)} Back to website</a></div></aside><div class="app-body"><header class="app-topbar">${brand()}<div class="breadcrumb">Roster / <strong>Coach workspace</strong></div><div class="user-pill"><span class="tag accent">Free coach demo</span>${link('dashboard','Athlete view')}</div></header><main class="app-main rw-main" id="main">${body}${demo}</main></div><nav class="app-bottom-nav rw-coach-mobile" aria-label="Mobile coach navigation">${[['coach','grid','Home'],['coach-search','search','Find'],['coach-list','bookmark','Saved'],['coach-jobs','cap','Jobs'],['dashboard','user','Athlete']].map(([r,i,n])=>`<a href="#${r}"${r===route?' class="active" aria-current="page"':''}>${icon(i,21)}${n}</a>`).join('')}</nav></div>`;
  }
  const avatar=r=>`<span class="rw-portrait rw-number" aria-hidden="true">${esc(r.jersey)}</span>`;
  function recruitCard(r){
    const saved=w.saved.includes(r.id), compare=w.compare.includes(r.id);
    return `<article class="rw-recruit rw-player" data-player="${r.id}"><div class="rw-recruit-top">${avatar(r)}<div><h3>${esc(r.name)}</h3><span class="rw-label">${esc(r.sport)} / ${esc(r.year)}</span><p>${esc(r.position)} · ${esc(r.city)}, ${esc(r.region)}</p></div></div><div class="rw-statline"><strong>${esc(r.stat)}</strong><span>${r.gpa.toFixed(1)} GPA</span></div><p class="small muted">${esc(r.note)}</p><div class="rw-actions">${action('profile','View profile',r.id,'btn')}${action('save',saved?'Saved':'Shortlist',r.id,'btn light',`aria-pressed="${saved}"`)}${action('compare',compare?'Selected':'Compare',r.id,'btn light',`aria-pressed="${compare}"`)}</div>${saved?`<small class="rw-label">${esc(w.stage[r.id])}</small>`:''}</article>`;
  }
  function selection(){
    const filters=Object.entries(f).filter(([k,v])=>v&&k!=='q').map(([k,v])=>({savedOnly:'Shortlist',sort:{year:'Earliest class',name:'By name',gpa:'Highest GPA'}[v],minGpa:'GPA ≥ '+v}[k]||v));
    return (currentRoute()==='coach-search'&&filters.length?`<div class="active-filters">${esc(filters.join(' · '))} ${action('clear','Clear','','text-btn')}</div>`:'')+
      (w.compare.length?`<div class="compare-strip"><span>Selected</span>${w.compare.map(id=>action('compare',esc(byId(id).name)+' '+icon('close',14),id,'remove-pick','aria-label="Remove '+esc(byId(id).name)+' from comparison"')).join('')}${link('coach-compare','Compare '+icon('arrow',16),'btn')}</div>`:'');
  }
  function results(){
    const list=core.filterRecruits({...f,savedOnly:f.savedOnly==='yes',saved:w.saved}),pageSize=24,pages=Math.max(1,Math.ceil(list.length/pageSize));resultPage=Math.max(0,Math.min(pages-1,resultPage));const visible=list.slice(resultPage*pageSize,(resultPage+1)*pageSize);
    return `<div class="rw-results-meta"><span role="status">${list.length} sample ${list.length===1?'athlete':'athletes'}</span><a href="#coach-compare">Compare (${w.compare.length}/3) ${icon('arrow',16)}</a></div>${selection()}<div class="rw-recruit-grid">${visible.map(recruitCard).join('')||empty('No athletes match these filters. Try another sport or year.')}</div>${pages>1?`<div class="st-pagination">${action('result-page','Previous',String(resultPage-1),'btn light',resultPage===0?'disabled':'')}<span>Page ${resultPage+1} of ${pages}</span>${action('result-page','Next',String(resultPage+1),'btn light',resultPage+1===pages?'disabled':'')}</div>`:''}`;
  }
  function searchPage(){
    return coachHeading('Find the next fit.','Filter fictional prospects by sport, class, state, GPA or position.')+tabs(coachTabs,'coach-search')+`<section class="panel rw-panel"><div class="panel-content rw-filter"><label class="field rw-search">Search athletes<input id="rw-search" type="search" value="${esc(f.q)}" placeholder="Name, position, city or statistic"></label><label class="field">Sport<select data-rw-filter="sport">${options([...new Set(core.recruits.map(x=>x.sport))],f.sport,'All sports')}</select></label><label class="field">Graduation year<select data-rw-filter="year">${options([...new Set(core.recruits.map(x=>x.year))].sort(),f.year,'All years')}</select></label><label class="field">State<select data-rw-filter="region">${options([...new Set(core.recruits.map(x=>x.region))].sort(),f.region,'All states')}</select></label><label class="field">Minimum GPA<select data-rw-filter="minGpa">${options(['3.0','3.5','3.7','3.9'],f.minGpa,'Any GPA')}</select></label><label class="field">Sort by<select data-rw-filter="sort">${option("", "Default order", f.sort)}${option("gpa","Highest GPA",f.sort)}${option("year","Earliest class",f.sort)}${option("name","Athlete name",f.sort)}</select></label><label class="field">Prospects<select data-rw-filter="savedOnly">${option("","All prospects",f.savedOnly)}${option("yes","Shortlisted only",f.savedOnly)}</select></label>${action('clear','Reset filters')}</div></section><div id="rw-results">${results()}</div>`;
  }
  function overview(){
    const counts=core.progress(w.saved,w.stage);
    return coachHeading('The recruiting room.','Discover new talent and organize your next steps.',link('coach-search','Discover athletes','btn'))+tabs(coachTabs,'coach')+`<div class="rw-metrics">${metric('Sample athletes',core.recruits.length,'Across '+new Set(core.recruits.map(r=>r.sport)).size+' sports')}${metric('Shortlisted',w.saved.length,'Your local prospect list')}${metric('Comparison',w.compare.length+'/3','Selected athletes')}${metric('Team list',w.team.length,'Illustrative roster')}</div><div class="rw-split">${panel('Recruiting pipeline',counts.map(s=>`<div class="rw-bar-row"><span>${s.name}</span><div class="rw-track"><span style="width:${w.saved.length?s.count/w.saved.length*100:0}%"></span></div><strong>${s.count}</strong></div>`).join('')+link('coach-list','Manage shortlist'))}${panel('Recruiting activity',w.activity.length?w.activity.slice(0,4).map(x=>`<p class="rw-activity-row">${esc(x.text)}</p>`).join(''):empty('Save a prospect to start your recruiting activity.'),link('activity','View all','text-btn'))}</div>${panel('Players to watch',`<div class="rw-recruit-grid">${core.recruits.slice(0,3).map(recruitCard).join('')}</div>`,link('coach-search','See all','text-btn'))}`;
  }
  function shortlist(){
    const occupied=stage=>w.saved.some(id=>w.stage[id]===stage);
    const board=[...core.prospectStages].sort((a,b)=>Number(occupied(b))-Number(occupied(a))).map(stage=>{
      const list=w.saved.filter(id=>w.stage[id]===stage).map(byId).filter(Boolean);
      return `<section class="rw-column" data-stage="${stage}"><div class="rw-column-title"><h2>${stage}</h2><span>${list.length}</span></div>
       ${list.length?'':'<div class="vacant">Move a prospect here using Stage.</div>'}
       ${list.map(r=>`<article class="rw-board-card" draggable="true" data-prospect="${r.id}">
        <div class="rw-recruit-top">${avatar(r)}<div><h3>${esc(r.name)}</h3><p>${esc(r.sport)} · ${esc(r.position)} · ${r.year}</p></div></div>
        <label class="field">Stage<select data-rw-stage="${r.id}">${core.prospectStages.map(s=>option(s,s,stage)).join('')}</select></label>
        <div class="rw-actions">${action('profile','Profile',r.id)}${action('compare',w.compare.includes(r.id)?'Selected':'Compare',r.id,'btn light',`aria-pressed="${w.compare.includes(r.id)}"`)}${action('note','Scouting note',r.id)}${action('draft','Draft message',r.id)}${action('save','Remove',r.id,'text-btn')}</div>
        ${w.notes[r.id]?`<p class="rw-note">${esc(w.notes[r.id])}</p>`:''}
       </article>`).join('')}</section>`;
    }).join('');
    return coachHeading('Your prospect board.','Set recruiting stages and keep notes on fictional athletes.',link('coach-search','Add prospects','btn')+action('export-prospects','Download shortlist','','btn light',w.saved.length?'':'disabled'))+tabs(coachTabs,'coach-list')+selection()+
      (w.saved.length?`<div class="rw-board">${board}</div>`:panel('No saved prospects',empty('Choose Shortlist in Discover to keep a player here.','coach-search','Find athletes')));
  }
  function statRows(list){
    const metrics=list.map(r=>Object.fromEntries(r.stat.split(' · ').map(stat=>{
      const [,value,key]=stat.match(/^([\d.:]+) (.+)$/)||[];
      return [key,value];
    })));
    const common=Object.keys(metrics[0]).filter(key=>key!=='undefined'&&metrics.every(m=>m[key]));
    if(list.length<2||new Set(list.map(r=>r.sport)).size>1||!common.length)return '';
    return common.map(key=>`<tr class="stat-diff"><th scope="row">${esc(key)}</th>${Playbook.comparison(key,metrics.map(m=>m[key]))}</tr>`).join('');
  }
  function compare(){
    const list=w.compare.map(byId).filter(Boolean);
    return coachHeading('Compare prospects.','Compare up to three athletes. Statistics use different units across sports.',link('coach-search','Choose athletes','btn'))+tabs(coachTabs,'coach-compare')+(!list.length?panel('Start a comparison',empty('Select up to three athletes from Discover.','coach-search','Find athletes')):`<div class="panel rw-compare-wrap" tabindex="0" role="region" aria-label="Scrollable athlete comparison"><table class="rw-compare"><caption>Sample athlete comparison</caption><thead><tr><th scope="col">Recruiting detail</th>${list.map(r=>`<th scope="col"><span class="compare-num">#${esc(r.jersey)}</span>${esc(r.name)}<br>${action('compare','Remove',r.id,'text-btn')}</th>`).join('')}</tr></thead><tbody>${[['Sport','sport'],['Position','position'],['Class','year'],['Location','city'],['GPA','gpa'],['Statistics','stat'],['Scouting note','note']].map(([label,key])=>`<tr><th scope="row">${label}</th>${list.map(r=>`<td>${esc(key==='city'?r.city+', '+r.region:r[key])}</td>`).join('')}</tr>`).join('')}${statRows(list)}${['skill','academics','fit'].map((key,i)=>`<tr><th scope="row">${['Skill','Academics','Program fit'][i]} / 5</th>${Playbook.comparison(key,list.map(r=>state.studio?.assessments?.[r.id]?.[key]||'—'))}</tr>`).join('')}<tr><th scope="row">Next action</th>${list.map(r=>`<td>${action('profile','Open profile',r.id)}</td>`).join('')}</tr></tbody></table></div>`);
  }
  function team(){
    return coachHeading('Build your team list.','Plan a sample roster and keep track of prospects you want to discuss.',link('coach-search','Discover athletes','btn'))+tabs(coachTabs,'coach-team')+panel('Team members',w.team.length?`<div class="rw-list">${w.team.map(byId).filter(Boolean).map(r=>`<div class="rw-list-row">${avatar(r)}<div><strong>${esc(r.name)}</strong><p class="small muted">${esc(r.sport)} · ${esc(r.position)} · ${r.year}</p></div>${action('team','Remove',r.id)}</div>`).join('')}</div>`:empty('Open a prospect profile and select Add to team list.','coach-search','Find athletes'))+panel('Available prospects',`<div class="rw-recruit-grid">${core.recruits.filter(r=>!w.team.includes(r.id)).slice(0,24).map(r=>`<article class="rw-recruit"><h3>${esc(r.name)}</h3><p>${esc(r.sport)} · ${esc(r.position)}</p>${action('team','Add to team list',r.id,'btn')}</article>`).join('')||empty('All sample athletes are on the team list.')}</div><p class="small muted">Showing up to 24 available athletes. Explore the full directory to add another prospect.</p>${link('coach-search','Discover all athletes')}`);
  }
  function jobsPage(){
    const list=core.filterJobs({...jobFilters,savedOnly:jobFilters.savedOnly==='yes',saved:w.jobs});
    return coachHeading('The next coaching chapter.','Explore fictional opportunities. Save jobs locally; no applications are submitted.')+tabs(coachTabs,'coach-jobs')+`<div class="rw-metrics">${metric('Sample openings',core.jobs.length)}${metric('Saved jobs',w.jobs.length)}</div><section class="panel rw-panel"><div class="panel-content rw-filter"><label class="field rw-search">Find jobs<input id="rw-job-search" type="search" value="${esc(jobFilters.q)}" placeholder="Role, institution or location"></label><label class="field">Sport<select data-rw-job="sport">${options([...new Set(core.jobs.map(j=>j.sport))],jobFilters.sport,'All sports')}</select></label><label class="field">Employment<select data-rw-job="type">${options([...new Set(core.jobs.map(j=>j.type))],jobFilters.type,'All types')}</select></label><label class="field">Listings<select data-rw-job="savedOnly">${option('','All listings',jobFilters.savedOnly)}${option('yes','Saved only',jobFilters.savedOnly)}</select></label>${action('clear-jobs','Reset job filters')}</div></section><div id="rw-jobs">${jobResults(list)}</div>`;
  }
  function jobResults(list){return `<p class="rw-results-meta" role="status">${list.length} sample ${list.length===1?'opportunity':'opportunities'}</p><div class="rw-recruit-grid">${list.map(j=>`<article class="rw-recruit"><span class="tag">${esc(j.type)} · ${esc(j.sport)}</span><h3>${esc(j.title)}</h3><strong>${esc(j.org)}</strong><p class="small muted">${esc(j.region)} · Fictional listing</p><p>${esc(j.description)}</p><div class="rw-actions">${action('job',w.jobs.includes(j.id)?'Saved':'Save opportunity',j.id,'btn',`aria-pressed="${w.jobs.includes(j.id)}"`)}${action('job-detail','View details',j.id)}</div></article>`).join('')||empty('No opportunities match. Try another filter.')}</div>`;
  }
  function toolsPage(){
    const unread=Math.max(0,w.activity.length-w.seen);
    const descriptions={matches:'Compare college preferences and understand your fit.',calendar:'Plan showcases, visits and follow-ups.',feed:'Browse fictional highlights and save a local update.',stats:'Add sport-specific performance details.',activity:'See activity created on this device.',resume:'Preview and download a recruiting résumé.',analytics:'Review local readiness and explicitly simulated analytics.',development:'Log performance benchmarks and goals.',library:'Organize highlight videos by category, season and skill.',guardian:'Explore a simulated parent and guardian safety checklist.','admin-demo':'Explore a fictional moderation queue.'};
    return header('ATHLETE WORKSPACE','Your recruiting toolkit.','Make every next step easier to organize.',link('coach','Explore coach workspace','btn'))+tabs(athleteTabs,'tools')+`<div class="rw-metrics">${metric('Profile completion',profilePercent()+'%')}${metric('Saved schools',state.saved.length)}${metric('Upcoming plans',w.events.filter(e=>e.date>=localDate()).length)}${metric('New activity',unread,'Local actions only')}</div><div class="rw-tool-grid">${athleteTabs.slice(1).map(([r,i,n])=>`<a class="rw-tool" href="#${r}">${icon(i,27)}<h2>${n}</h2><p>${descriptions[r]}</p><span>Explore ${icon('arrow',16)}</span></a>`).join('')}</div>`;
  }
  function gate(feature,plan='Pro'){return panel(`${feature} starts with ${plan}.`,`<p>Try a different membership in this demo. No payment is required.</p>${link('plans','View plans','btn')}`);}
  function matches(){
    return header('COLLEGE FIT / PRO','Find what matters to you.','A transparent preference score, not an admissions prediction.',link('colleges','Explore all colleges'))+tabs(athleteTabs,'matches')+(!can('pro')?gate('Detailed college fit'):`${panel('Your college preferences',`<p class="small muted">We use sport, academic interests, preferred division and state. Only preferences you enter are scored.</p><form id="rw-prefs" class="rw-filter"><label class="field">Preferred division<select name="division">${options([...new Set(schools.map(s=>s.division))],w.preferences.division,'Any division')}</select></label><label class="field">Preferred state<select name="region">${options([...new Set(schools.map(s=>s.state))],w.preferences.region,'Any state')}</select></label><button class="btn" type="submit">Update matches</button></form>`)}<div class="rw-recruit-grid">${schools.map(s=>({s,fit:core.schoolFit(s,state.profile,w.preferences)})).sort((a,b)=>(b.fit.score??-1)-(a.fit.score??-1)).map(({s,fit})=>`<article class="rw-recruit"><div class="row between">${crest(s)}<span class="rw-fit">${fit.score===null?'—':fit.score+'%'}</span></div><h3>${esc(s.name)}</h3><p class="small muted">${esc(s.city)}, ${esc(s.state)} · ${esc(s.division)}</p><ul class="rw-factor">${fit.factors.map(x=>`<li><span aria-label="${x.match?'Matches':'Does not match'}">${x.match?'✓':'—'}</span>${esc(x.label)} <small>${x.weight} pts</small></li>`).join('')}</ul><button class="btn light" data-action="college-detail" data-id="${s.id}">Explore school</button></article>`).join('')}</div>`);
  }
  function calendarPage(){
    const studio=globalThis.RosterStudioCore?.normalize(state.studio)||{goals:[],schoolDetails:{}};
    const entries=[...w.events.map(e=>({...e,custom:true})),...(state.saved||[]).flatMap(id=>{const t=state.journeyTasks?.[id],s=schools.find(x=>x.id===id),d=studio.schoolDetails[id];return [t?.due&&t.action&&s?{id,title:t.action+' · '+s.name,date:t.due,kind:'Follow-up',custom:false,route:'journey'}:null,d?.visit&&s?{id:'visit-'+id,title:'Campus visit · '+s.name,date:d.visit,kind:'Illustrative visit',custom:false,route:'journey'}:null].filter(Boolean)}),...studio.goals.filter(g=>!g.done&&g.due).map(g=>({id:g.id,title:g.title,date:g.due,kind:'Development goal',custom:false,route:'development'})),...(can('pro')&&state.reminder?.date?[{id:'general-reminder',title:state.reminder.title,date:state.reminder.date,kind:'Local reminder',custom:false,route:'dashboard'}]:[])].sort((a,b)=>a.date.localeCompare(b.date));
    return header('RECRUITING CALENDAR / STARTER','Keep your next step in sight.','A personal planner, not an official recruiting deadline calendar.')+tabs(athleteTabs,'calendar')+(!can('starter')?gate('Calendar','Starter'):`${panel('Add an event',`<form id="rw-event" class="rw-filter"><label class="field rw-search">Event<input name="title" maxlength="120" required placeholder="e.g. Baseball showcase"></label><label class="field">Date<input type="date" name="date" required value="${localDate()}"></label><label class="field">Type<select name="kind">${['Visit','Showcase','Follow-up','Other'].map(x=>option(x,x,'')).join('')}</select></label><button class="btn" type="submit">Add to calendar</button></form>`)}${panel('Your schedule',entries.length?`<div class="rw-list">${entries.map(e=>`<div class="rw-list-row"><span class="rw-date">${esc(dateLabel(e.date))}</span><div><strong>${esc(e.title)}</strong><p class="small muted">${esc(e.kind)}${e.date<localDate()?' · Past date':''}</p></div>${e.custom?action('event-remove','Remove',e.id):link(e.route||'journey','Manage')}</div>`).join('')}</div>`:empty('No dates planned yet. Add an event or a school follow-up.'))}`);
  }
  function feedPage(){
    const feed=[...w.feed,...core.posts];
    return header('ROSTER FEED','The work behind the game.','Sample updates from fictional athletes. Posts and reactions stay on this device.')+tabs(athleteTabs,'feed')+panel('Share a local update',`<form id="rw-post" class="rw-stack"><label class="field">Headline<input name="title" required maxlength="90" placeholder="Season update"></label><label class="field">Update<textarea name="body" maxlength="500" required placeholder="Use fictional information only."></textarea></label><button class="btn" type="submit">Publish locally</button></form>`)+`<div class="rw-feed">${feed.map(p=>{const r=byId(p.recruit);const local=!r,liked=w.likes.includes(p.id);return `<article class="panel rw-post"><div class="panel-content"><div class="rw-post-head">${r?avatar(r):'<span class="rw-portrait rw-number">R/</span>'}<div><strong>${r?esc(r.name):'Your local demo update'}</strong><p class="small muted">${esc(p.kind)} · ${r?'Fictional athlete':'Only on this device'}</p></div></div>${p.id==='p1'?'<img class="rw-feed-photo" src="./field-play.svg" alt="Illustrative soccer passing diagram" loading="lazy" width="1536" height="1024">':''}<h2>${esc(p.title)}</h2><p class="rw-note">${esc(p.body)}</p><div class="rw-actions">${action('like',liked?'Liked':'Like',p.id,'btn light',`aria-pressed="${liked}"`)}${r?action('profile','View sample athlete',r.id):action('post-remove','Delete local update',p.id)}</div></div></article>`}).join('')}</div>`;
  }
  function statsPage(){
    const labels=Playbook.metrics(state.profile), values=(()=>{try{const v=JSON.parse(w.stats[state.profile.sport]||'[]');return Array.isArray(v)?v:[];}catch{return (w.stats[state.profile.sport]||'').split('\n');}})();
    return header('ATHLETE PERFORMANCE','Make your game measurable.','Record your own illustrative stats. These are not verified performance data.',link('profile','Edit profile'))+tabs(athleteTabs,'stats')+panel('Season progression',Playbook.season())+panel(`${esc(state.profile.sport)} statistics`,`<form id="rw-stats" class="rw-stack">${labels.map((l,i)=>`<label class="field">${esc(l)}<input name="s${i}" maxlength="55" value="${esc(values[i]||'')}" placeholder="Enter an example"></label>`).join('')}<p class="small muted">Saving updates your local profile’s summary (up to 100 characters). It never changes official statistics.</p><button class="btn" type="submit">Save stats</button></form>`);
  }
  function activityPage(){
    const unread=Math.max(0,w.activity.length-w.seen);
    return header('RECRUITING ACTIVITY','Your activity center.','These are actions taken in this browser, not actual coach views or notifications.',action('read','Mark all read','','btn'))+tabs(athleteTabs,'activity')+`<div class="rw-metrics">${metric('New local activity',unread)}${metric('Saved prospects',w.saved.length)}${metric('Local updates',w.feed.length)}</div>`+panel('Recent activity',w.activity.length?w.activity.map((x,i)=>`<div class="rw-activity-row"><strong>${esc(x.text)}</strong><span class="small muted">${i<unread?'New · ':''}${esc(new Date(x.date).toLocaleString())}</span></div>`).join(''):empty('Activity appears as you use the recruiting tools.'));
  }
  const resumeText=()=>{const p=state.profile;return [p.name,p.sport+' · '+p.position+' · Class of '+p.year,p.school,p.city,'GPA: '+p.gpa,'Intended major: '+p.major,'Statistics: '+(p.statLine||'Not added'),p.bio,'Illustrative Roster demo profile — not verified.'].filter(Boolean).join('\n');};
  function resume(){
    return header('PLAYER RÉSUMÉ','Make your introduction.','A shareable text résumé using public-facing profile fields only. Review before sharing.',action('resume-download','Download résumé','','btn'))+tabs(athleteTabs,'resume')+panel('Résumé preview',`<pre class="rw-resume">${esc(resumeText())}</pre><p class="small muted">No private notes, coach drafts or calendar details are included.</p><div class="rw-actions">${action('resume-copy','Copy résumé')}${link('profile','Edit profile')}<button class="btn light" data-action="export-card">Download player card</button></div>`);
  }
  const studioPage=route=>globalThis.RosterStudio?.page(route,{w,core,header,coachHeading,tabs:r=>tabs(coachRoutes.has(r)?coachTabs:athleteTabs,r),panel,metric,link})||'<p>Loading workspace…</p>';
  const pages={analytics:()=>studioPage('analytics'),development:()=>studioPage('development'),library:()=>studioPage('library'),guardian:()=>studioPage('guardian'),'admin-demo':()=>studioPage('admin-demo'),'coach-planning':()=>studioPage('coach-planning'),'coach-program':()=>studioPage('coach-program'),coach:overview,'coach-search':searchPage,'coach-list':shortlist,'coach-compare':compare,'coach-team':team,'coach-jobs':jobsPage,tools:toolsPage,matches,calendar:calendarPage,feed:feedPage,stats:statsPage,activity:activityPage,resume};
  const previousRender=render;
  function extras(){
    const route=currentRoute();
    if(!['dashboard','profile','colleges','journey'].includes(route))return;
    const main=document.querySelector('#main'), footer=main?.querySelector('.bottom-note');if(!main)return;
    const rows={dashboard:[['tools','Recruiting toolkit'],['feed','Highlights feed'],['coach','Coach workspace']],profile:[['stats','Sport-specific stats'],['resume','Recruiting résumé']],colleges:[['matches','Detailed college fit']],journey:[['calendar','Recruiting calendar']]}[route]||[];
    const html=`<section class="panel rw-panel rw-entry"><div class="panel-header"><h2>${route==='dashboard'?'Explore more of Roster':'More recruiting tools'}</h2></div><div class="panel-content rw-actions">${rows.map(([r,l])=>link(r,l)).join('')}</div></section>`;
    if(footer)footer.insertAdjacentHTML('beforebegin',html);else main.insertAdjacentHTML('beforeend',html);
  }
  if(!navItems.some(n=>n[0]==='tools'))navItems.splice(navItems.findIndex(n=>n[0]==='settings'),0,['tools','grid','Tools']);
  for(const stage of ['Offer received','Committed'])if(!stages.includes(stage))stages.push(stage);
  render=function(preserveScroll=false){
    sync();const route=currentRoute();
    if(location.hash!==lastDiscoveryHash){lastDiscoveryHash=location.hash;if(route==='coach-search'){const p=new URLSearchParams(location.hash.split('?')[1]||'');if(p.has('q')||p.has('region')||p.has('sport')){Object.keys(f).forEach(k=>f[k]='');for(const k of ['q','region','sport'])f[k]=(p.get(k)||'').slice(0,120);resultPage=0;}}}
    if(Object.hasOwn(pages,route)){prepareExperience();const y=window.scrollY;
      const body=pages[route]();
      $('#root').innerHTML=coachRoutes.has(route)?coachShell(route,body):shell('tools',`<div class="rw-main">${body}${demo}</div>`);
      document.title=`${[...coachTabs,...athleteTabs].find(x=>x[0]===route)?.[2]||'Recruiting tools'} · Roster`;
      window.scrollTo(0,preserveScroll?y:0);return;
    }
    previousRender(preserveScroll);extras();
  };
  const redraw=()=>{
    const offset=$('.rw-board')?.scrollLeft||0;
    const active=document.activeElement;
    const controls=['data-rw','data-id','data-rw-filter','data-rw-job','data-rw-stage'];
    const selector=active?.id?'#'+CSS.escape(active.id):controls.filter(k=>active?.hasAttribute(k)).map(k=>'['+k+'="'+CSS.escape(active.getAttribute(k))+'"]').join('');
    render(true);
    if(offset&&$('.rw-board'))$('.rw-board').scrollLeft=offset;
    if(selector&&active!==document.activeElement&&!document.querySelector('#modal')?.open)document.querySelector('#main '+selector)?.focus({preventScroll:true});
  };
  function profileModal(r){
    const panel=$('#kit-report'),draft=panel?.dataset.id===r.id&&$('#modal').open?Object.fromEntries(new FormData(panel)):null;
    modal(esc(r.name),`<div class="rw-profile-modal"><div class="rw-recruit-top">${avatar(r)}<div><span class="tag">Fictional athlete</span><h3>${esc(r.name)}</h3><p>${esc(r.sport)} · ${esc(r.position)} · Class of ${r.year}</p></div></div><p>${esc(r.city)}, ${esc(r.region)} · ${r.gpa.toFixed(1)} GPA</p><div class="rw-statline">${esc(r.stat)}</div><p><strong>Observed strengths</strong><br>${esc(r.note)}</p><div class="rw-actions">${action('save',w.saved.includes(r.id)?'Remove from shortlist':'Shortlist athlete',r.id,'btn')}${action('compare',w.compare.includes(r.id)?'Remove comparison':'Compare athlete',r.id)}${action('team',w.team.includes(r.id)?'Remove from team':'Add to team list',r.id)}${action('note','Scouting note',r.id)}${action('draft','Draft message',r.id)}</div>${Playbook.report(r)}<p class="small muted">The demo uses fictional profiles. No real contact is possible.</p></div>`);
    if(draft)for(const [k,v] of Object.entries(draft))$('#kit-report').elements[k].value=v;
  }
  const idNew=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-rw]');
    if(!b){
      if(e.target.closest('[data-action="app-menu"]')){const m=$('#modal-content .workspace-menu');if(m&&!m.querySelector('.rw-menu-entry'))m.insertAdjacentHTML('beforeend',`<a class="btn light rw-menu-entry" href="#tools">${icon('grid',20)} Recruiting tools</a><a class="btn light" href="#coach">${icon('user',20)} Coach workspace</a>`);}
      return;
    }
    const a=b.dataset.rw,id=b.dataset.id||'',r=byId(id);sync();
    if(['profile','save','compare','team','note','draft'].includes(a)&&!r)return;
    if(a==='result-page'){resultPage=Math.max(0,Number(id)||0);const node=$('#rw-results');if(node){node.innerHTML=results();node.scrollIntoView({block:'start'});}return;}
    if(a==='clear'){resultPage=0;Object.keys(f).forEach(k=>f[k]='');redraw();$('#rw-search')?.focus({preventScroll:true});return;}
    if(a==='clear-jobs'){Object.keys(jobFilters).forEach(k=>jobFilters[k]='');redraw();$('#rw-job-search')?.focus({preventScroll:true});return;}
    if(a==='export-prospects'){if(!w.saved.length)return;const url=URL.createObjectURL(new Blob([core.prospectCsv(w.saved,w.stage)],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=url;el.download='roster-sample-shortlist.csv';document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);toast('Sample shortlist downloaded. Private notes are not included.');return;}
    if(a==='profile'){profileModal(r);return;}
    if(a==='note'||a==='draft'){const isNote=a==='note';modal(isNote?'Scouting note':'Local message draft',`<form id="rw-${a}" data-id="${r.id}" class="rw-stack"><p>${esc(r.name)} · Fictional prospect</p><label class="field">${isNote?'Private note on this device':'Message draft'}<textarea name="text" maxlength="600">${esc((isNote?w.notes:w.drafts)[id]||'')}</textarea></label><p class="small muted">This is not secure shared storage. Nothing is sent.</p><button type="submit" class="btn">Save locally</button></form>`);return;}
    if(a==='save'){const was=w.saved.includes(id);w.saved=core.toggle(w.saved,id);if(!was)w.stage[id]='Shortlisted';save((was?'Removed ':'Shortlisted ')+r.name);if($('#modal').open)profileModal(r);redraw();toast(was?'Prospect removed.':'Prospect shortlisted.');return;}
    if(a==='compare'){if(!w.compare.includes(id)&&w.compare.length>=3){toast('Compare up to three athletes. Remove one first.');return;}w.compare=core.toggle(w.compare,id,3);save();if($('#modal').open)profileModal(r);redraw();toast('Comparison updated.');return;}
    if(a==='team'){w.team=core.toggle(w.team,id);save((w.team.includes(id)?'Added to team: ':'Removed from team: ')+r.name);if($('#modal').open)profileModal(r);redraw();toast('Team list updated.');return;}
    if(a==='job'||a==='job-detail'){const j=core.jobs.find(x=>x.id===id);if(!j)return;if(a==='job-detail'){modal(esc(j.title),`<p>${esc(j.org)} · ${esc(j.region)} · Fictional listing</p><p>${esc(j.description)}</p><p class="small muted">No hiring process or real application is available.</p>${action('job',w.jobs.includes(id)?'Remove saved job':'Save opportunity',id,'btn')}`);return;}w.jobs=core.toggle(w.jobs,id);save((w.jobs.includes(id)?'Saved job: ':'Removed job: ')+j.title);if($('#modal').open)closeModal();redraw();toast('Saved jobs updated.');return;}
    if(a==='event-remove'){w.events=w.events.filter(x=>x.id!==id);save('Calendar event removed.');redraw();return;}
    if(a==='like'){if(![...core.posts,...w.feed].some(p=>p.id===id))return;w.likes=core.toggle(w.likes,id);save();redraw();document.querySelector(`[data-rw="like"][data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});return;}
    if(a==='post-remove'){w.feed=w.feed.filter(p=>p.id!==id);save('Local update removed.');redraw();return;}
    if(a==='read'){w.seen=w.activity.length;save();redraw();toast('Local activity marked read.');return;}
    if(a==='resume-copy'){if(navigator.clipboard?.writeText)navigator.clipboard.writeText(resumeText()).then(()=>toast('Résumé copied.')).catch(()=>toast('Copy is unavailable. Select the preview text instead.'));else toast('Copy is unavailable. Select the preview text instead.');return;}
    if(a==='resume-download'){const url=URL.createObjectURL(new Blob([resumeText()],{type:'text/plain;charset=utf-8'}));const el=document.createElement('a');el.href=url;el.download='roster-recruiting-resume.txt';document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  });
  const refreshJobs=()=>{const node=$('#rw-jobs');if(node)node.innerHTML=jobResults(core.filterJobs({...jobFilters,savedOnly:jobFilters.savedOnly==='yes',saved:w.jobs}));};
  document.addEventListener('input',e=>{if(e.target.id==='rw-search'){resultPage=0;f.q=e.target.value;const node=$('#rw-results');if(node)node.innerHTML=results();}if(e.target.id==='rw-job-search'){jobFilters.q=e.target.value;refreshJobs();}});
  document.addEventListener('change',e=>{const t=e.target;if(t.dataset.rwJob&&Object.hasOwn(jobFilters,t.dataset.rwJob)){jobFilters[t.dataset.rwJob]=t.value;refreshJobs();}if(t.dataset.rwFilter&&Object.hasOwn(f,t.dataset.rwFilter)){resultPage=0;f[t.dataset.rwFilter]=t.value;$('#rw-results').innerHTML=results();}if(t.dataset.rwStage&&w.saved.includes(t.dataset.rwStage)&&core.prospectStages.includes(t.value)){const id=t.dataset.rwStage;w.stage[id]=t.value;save(`${byId(id).name}: ${t.value}`);redraw();document.querySelector(`[data-rw-stage="${id}"]`)?.focus({preventScroll:true});}});
  document.addEventListener('submit',e=>{
    const form=e.target,kind=form.id;if(!['rw-note','rw-draft','rw-prefs','rw-event','rw-post','rw-stats'].includes(kind))return;
    e.preventDefault();sync();const data=new FormData(form);
    if(kind==='rw-note'||kind==='rw-draft'){const r=byId(form.dataset.id);if(!r)return;(kind==='rw-note'?w.notes:w.drafts)[r.id]=short(data.get('text')).slice(0,600);save(kind==='rw-note'?'Scouting note saved.':'Message draft saved locally.');closeModal();redraw();toast('Saved on this device.');return;}
    if(kind==='rw-prefs'){if(!can('pro'))return;w.preferences={division:short(data.get('division')),region:short(data.get('region'))};save('College preferences updated.');redraw();toast('College fit updated.');return;}
    if(kind==='rw-event'){if(!can('starter'))return;const title=short(data.get('title')),date=short(data.get('date'));if(!title||!dateValid(date)){toast('Enter a title and a valid date.');return;}if(w.events.length>=50){toast('Remove an event before adding another.');return;}w.events.push({id:idNew(),title,date,kind:short(data.get('kind'))});save('Calendar event added.');redraw();toast('Event saved locally.');return;}
    if(kind==='rw-post'){const title=short(data.get('title')),body=short(data.get('body'));if(!title||!body){toast('Add a headline and update.');return;}if(w.feed.length>=20){toast('Remove an older update first.');return;}w.feed.unshift({id:idNew(),title,body,kind:'Local update'});save('Local feed update added.');redraw();toast('Posted on this device only.');return;}
    if(kind==='rw-stats'){const sport=state.profile.sport;if(!Object.hasOwn(core.sportStats,sport)){toast('Choose a supported sport in your profile first.');return;}const stats=[0,1,2].map(i=>short(data.get('s'+i)).slice(0,55));Playbook.record(stats);w.stats[sport]=JSON.stringify(stats);state.profile.statLine=stats.filter(Boolean).join(' · ').slice(0,100);if(state.profileDraft)state.profileDraft.statLine=state.profile.statLine;save('Athlete statistics updated.');redraw();toast('Sport statistics saved.');}
  });
})();
