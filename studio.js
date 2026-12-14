/* Roster Studio UI. Extension of the existing local-only application. */
(function(){
 'use strict';
 const C=globalThis.RosterStudioCore,W=globalThis.RosterWorkspaceCore;
 if(!C||!W)return;
 const e=esc, q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
 const S=()=>{state.studio=C.normalize(state.studio);return state.studio;};
 const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,12);
 const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
 const dateLabel=d=>d?formatDate(d):'Not scheduled';
 const button=(a,t,id='',extra='')=>'<button type="button" class="btn light st-button" data-studio="'+e(a)+'" data-id="'+e(id)+'" '+extra+'>'+e(t)+'</button>';
 const link=(r,t)=>'<a class="btn light st-button" href="#'+e(r)+'">'+e(t)+'</a>';
 const opt=(v,t,s)=>'<option value="'+e(v)+'"'+(String(v)===String(s)?' selected':'')+'>'+e(t)+'</option>';
 const opts=(a,s)=>a.map(v=>opt(v,v,s)).join('');
 const field=(title,name,content)=>'<label class="field">'+e(title)+content+'</label>';
 const input=(name,value='',extra='')=>'<input name="'+e(name)+'" value="'+e(value)+'" '+extra+'>';
 const select=(name,values,current)=>'<select name="'+e(name)+'">'+opts(values,current)+'</select>';
 const textarea=(name,value='',max=240)=>'<textarea name="'+e(name)+'" maxlength="'+max+'">'+e(value)+'</textarea>';
 const submit=t=>'<button class="btn" type="submit">'+e(t)+'</button>';
 const marks={
   'Featured highlight':'M3 4h18v16H3z M10 8l6 4-6 4z M3 8h3m-3 4h3m-3 4h3M18 8h3m-3 4h3m-3 4h3',
   'Upcoming dates':'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
   'Your season at a glance':'M3 4v16h18M6 15l5-6 4 3 6-8m-5 0h5v5',
   'College recommendations':'M2 10l10-6 10 6-10 5z M6 12v5l6 3 6-3v-5m3-2v7'
 };
 const mark=t=>Object.hasOwn(marks,t)?'<svg aria-hidden="true" class="kit-mark" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+marks[t]+'"/></svg>':'';
 const panel=(title,body,kicker='')=>'<section class="panel st-panel"><div class="panel-header"><h2>'+mark(title)+e(title)+'</h2>'+ (kicker?'<span class="st-kicker">'+e(kicker)+'</span>':'')+'</div><div class="panel-content">'+body+'</div></section>';
 const metric=(label,value,sub='')=>'<div class="st-metric"><span>'+e(label)+'</span><strong>'+e(value)+'</strong><small>'+e(sub)+'</small></div>';
 const metrics=items=>'<div class="st-metrics">'+items.map(x=>metric(...x)).join('')+'</div>';
 const grid=(items)=>'<div class="st-grid">'+items.join('')+'</div>';
 const form=(id,body,extra='')=>'<form id="st-'+id+'" class="st-form" '+extra+'>'+body+'</form>';
 const empty=t=>'<p class="st-empty">'+e(t)+'</p>';
 const disclaimer=t=>'<p class="st-disclaimer">'+e(t)+'</p>';
 const row=(a,b,action='')=>'<div class="st-row"><div><strong>'+e(a)+'</strong><p>'+e(b)+'</p></div>'+action+'</div>';
 const knownAthlete=id=>W.recruits.find(r=>r.id===id);
 const knownSchool=id=>schools.find(s=>s.id===id);
 const localWorkspace=()=>W.normalize(state.workspace);
 let planningSport='Baseball', libraryCategory='', selectedAthlete='walker';
 if(show)show.plan=p=>{planningSport=p.sport;selectedAthlete=p.id};
 function logAction(text){const w=localWorkspace(),full=w.activity.length>=30;w.activity.unshift({text,date:new Date().toISOString()});w.activity=w.activity.slice(0,30);if(full)w.seen=Math.max(0,w.seen-1);state.workspace=w;}
 function commit(message,redraw=true){persist();if(redraw)render(true);if(message)toast(message);}
 function heading(route,ctx,title,sub){
   return (route.startsWith('coach-')?ctx.coachHeading(title,sub):ctx.header('ROSTER STUDIO / DEMO',title,sub))+ctx.tabs(route);
 }
 function readinessPanel(){
   const ready=C.readiness(state.profile,state.highlights,state.saved);
   return panel('Recruiting readiness', '<div class="st-readiness"><div class="st-ring" style="--st-progress:'+ready.score+'%"><strong>'+ready.score+'%</strong></div><div><h3>Your next moves</h3><p class="muted">A checklist of completed local profile steps, not a prediction of recruitment.</p></div></div><div class="st-progress-list">'+ready.items.map(i=>row((i.done?'✓ ':'○ ')+i.name,i.done?'Complete':'Suggested next step',link(i.route,i.done?'Review':'Open'))).join('')+'</div>','LOCAL CHECKLIST');
 }
 function dashboard(){
   const w=localWorkspace(),s=S(),ready=C.readiness(state.profile,state.highlights,state.saved);
   if(show&&state.highlights.some(h=>h.type==='sample')){
    ready.items[1].done=true;
    ready.score=ready.items.slice(0,4).filter(x=>x.done).length*25;
   }
   const nextDates=[...w.events.map(v=>({title:v.title,date:v.date})),...state.saved.flatMap(id=>{const t=state.journeyTasks?.[id],d=s.schoolDetails[id],school=knownSchool(id);return [t?.due&&t.action?{title:t.action+' · '+school?.name,date:t.due}:null,d?.visit?{title:'Campus visit · '+school?.name,date:d.visit}:null].filter(Boolean);})].filter(v=>v.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
   const matches=schools.map(x=>({school:x,fit:W.schoolFit(x,state.profile,w.preferences).score??0})).sort((a,b)=>b.fit-a.fit).slice(0,3);
   const required=ready.items.slice(0,4),next=required.find(x=>!x.done);
   const action=next?next.route:'colleges';
   const summary=`<section class="kit-progress">
    <div><h2>Profile readiness</h2><strong>${ready.score}%</strong></div>
    <div class="kit-track" role="progressbar" aria-label="Profile readiness" aria-valuenow="${ready.score}" aria-valuemin="0" aria-valuemax="100" style="--done:${ready.score}%"></div>
    <p>${required.filter(x=>x.done).length} of 4 steps complete</p>
    ${next===required[1]?`<button class="btn" data-action="add-highlight">${next.name} ${icon('arrow',18)}</button>`:`<a class="btn" href="#${action}">${next?next.name:'Explore colleges'} ${icon('arrow',18)}</a>`}
    </section>`;
   const clip=state.highlights[featuredHighlightIndex()];
   return '<section class="st-dashboard"><div class="kit-row">'+athleteSummary()+summary+'</div>'+
    '<div class="st-section-head"><h2>Make today count.</h2>'+link('calendar','Open calendar')+'</div>'+
     '<div class="st-grid studio-home"><div>'+
     panel('Featured highlight',clip?(clip.type==='sample'?'<button class="film-still" data-action="play-highlight" data-index="'+featuredHighlightIndex()+'" aria-label="Review illustrated clip"><img src="./field-play.svg" alt="">'+icon('play',32)+'</button>':'')+row(clip.title,clip.type==='sample'?'Sample play':'Player card','<button class="btn light" data-action="play-highlight" data-index="'+featuredHighlightIndex()+'">'+icon('play',16)+' Play</button>'):empty('Choose a highlight for your player card.')+link('profile','Add a highlight'))+
     panel('Upcoming dates',nextDates.length?nextDates.map(x=>row(x.title,dateLabel(x.date))).join(''):empty('Add your next showcase, visit or follow-up.')+link('calendar','Add a date'))+'</div><div>'+
     panel('Your season at a glance',Playbook.season()+row(state.profile.sport||'Your sport',state.profile.statLine||'Add your first statistics',link('stats','Edit'))+row('Development goals',s.goals.filter(g=>g.done).length+' of '+s.goals.length+' complete · '+s.performances.length+' benchmarks',link('development','Track'))+row('Highlight library',state.highlights.length+' demo links',link('library','Organize')),'PERFORMANCE')+
     panel('College recommendations',can('pro')?matches.map(({school,fit})=>row(school.name,'Preference fit: '+fit+'% · Fictional program','<button type="button" class="btn light" data-action="college-detail" data-id="'+e(school.id)+'">View</button>')).join('')+link('matches','All matches'):empty('Detailed college fit is available in the Pro demo.')+link('plans','View plans'),'MATCHING')+'</div></div>'+
     '<div class="st-quick">'+link('analytics','Recruiting analytics')+link('calendar','Open calendar')+link('activity','Activity center')+link('guardian','Guardian preview')+'</div></section>';
 }
 function analytics(ctx){
   const s=S(),w=localWorkspace(),groups=C.groupActivity(),max=Math.max(1,...groups.flatMap(g=>[g.views,g.highlights,g.interest]));
   const bar=(v,cls)=>'<span class="st-chart-bar '+cls+'" style="--height:'+Math.round(v/max*100)+'%" title="'+v+' illustrative events"><span>'+v+'</span></span>';
   const chart='<div class="st-chart" role="img" aria-label="Fictional sample cohort activity by week">'+groups.map(g=>'<div class="st-chart-group"><div class="st-chart-bars">'+bar(g.views,'views')+bar(g.highlights,'highlights')+bar(g.interest,'interest')+'</div><small>W'+g.week+'</small></div>').join('')+'</div><div class="st-legend"><span>■ Profile views</span><span>■ Highlight views</span><span>■ Interest examples</span></div>';
   return heading('analytics',ctx,'Know your next move.','Understand your own local progress and explore a clearly labeled fictional analytics example.')+
     readinessPanel()+metrics([['Saved colleges',state.saved.length,'Actual local demo actions'],['Message drafts',Object.values(state.messages).reduce((n,v)=>n+v.length,0),'Not sent'],['Local activity',w.activity.length,'This browser'],['Goals complete',s.goals.filter(g=>g.done).length,'This browser']])+
     (can('pro')?panel('Illustrative recruiting analytics',disclaimer('SIMULATED COHORT DATA — not your profile views, coach interest or real recruiting activity.')+metrics([['Sample records',C.activity.length,'Fictional cohort'],['Profile views',C.activity.filter(r=>r.kind==='Sample profile view').length,'Illustrative'],['Highlight views',C.activity.filter(r=>r.kind==='Sample highlight view').length,'Illustrative'],['Interest examples',C.activity.filter(r=>r.kind==='Sample interest').length,'Illustrative']])+chart+'<details><summary>Inspect fictional activity examples</summary>'+C.activity.slice(0,12).map(r=>row(r.kind,'Week '+r.week+' · '+C.recruits[r.athlete].name)).join('')+'</details>','SIMULATED'):panel('Detailed analytics starts with Pro',link('plans','View plans')));
 }
 function trendPanel(records){
   const trend=C.performanceTrend(records);if(!trend)return panel('Performance trend',empty('Log at least two measurements for the same metric and unit to show a trend.'));
   const max=Math.max(...trend.rows.map(r=>r.number)),min=Math.min(0,...trend.rows.map(r=>r.number)),range=max-min||1;
   return panel(trend.metric+' · recent measurements','<div class="st-trend" role="img" aria-label="'+e(trend.metric+' measurement history')+'">'+trend.rows.map(r=>'<div class="st-trend-row"><span>'+e(dateLabel(r.date))+'</span><div class="st-trend-track"><span style="width:'+Math.max(2,Math.min(100,100*(r.number-min)/range))+'%"></span></div><strong>'+e(r.value)+'</strong></div>').join('')+'</div>'+disclaimer('Compare measurements using the same unit. Higher values are not necessarily better.'));
 }
 function development(ctx){
   const s=S(),sport=state.profile.sport;
   const records=s.performances.filter(p=>p.sport===sport).sort((a,b)=>b.date.localeCompare(a.date));
   return heading('development',ctx,'Build your game.','Log illustrative performance benchmarks, mark personal records and track your own development goals.')+
     metrics([['Current sport',sport,'Profile setting'],['Benchmarks',records.length,'For this sport'],['Personal records',records.filter(p=>p.best).length,'Self-marked'],['Goals completed',s.goals.filter(g=>g.done).length,'Local only']])+
     grid([panel('Add a benchmark',form('performance',field('Metric','metric',input('metric','', 'required maxlength="60" placeholder="e.g. Fastball velocity"'))+field('Result and unit','value',input('value','','required maxlength="40" placeholder="e.g. 85 mph"'))+field('Date','date',input('date',today(),'type="date" required'))+'<label class="st-check"><input type="checkbox" name="best"> Personal record</label>'+submit('Log benchmark'))),
     panel('Set a development goal',form('goal',field('Goal','title',input('title','','required maxlength="120" placeholder="e.g. Improve command"'))+field('Target date (optional)','due',input('due','','type="date"'))+submit('Add goal')))])+
     panel('Your goals',s.goals.length?s.goals.map(g=>row((g.done?'✓ ':'')+g.title,dateLabel(g.due),'<div class="st-actions">'+button('goal-toggle',g.done?'Reopen':'Complete',g.id)+button('goal-remove','Remove',g.id)+'</div>')).join(''):empty('No development goals yet.'))+
     trendPanel(records)+panel('Season performance history',records.length?records.map(p=>row(p.metric+' · '+p.value,dateLabel(p.date)+(p.best?' · Personal record':''),button('performance-remove','Remove',p.id))).join(''):empty('No benchmarks for this sport yet.'))+
     disclaimer('Self-entered example values are unverified; compare only measurements with matching units.');
 }
 function tagId(h){let n=2166136261;for(const ch of (h.type+'|'+(h.url||h.title))){n=Math.imul(n^ch.charCodeAt(0),16777619);}return 'h-'+(n>>>0).toString(36);}
 function library(ctx){
   const s=S();const list=state.highlights.map((h,i)=>({h,i,key:tagId(h),tag:s.tags[tagId(h)]||{category:'Game',season:'',skill:''}})).filter(x=>!libraryCategory||x.tag.category===libraryCategory);
   return heading('library',ctx,'Show your game.','Categorize existing highlight links by season, game, training or skill. Playback and plan limits remain in the original profile.')+
     '<div class="st-quick"><button class="btn" data-action="add-highlight">Add highlight link</button>'+link('profile','Manage profile highlights')+'</div>'+
     panel('Filter highlight library','<label class="field">Category<select id="st-library-filter">'+opt('','All categories',libraryCategory)+opts(C.categories,libraryCategory)+'</select></label>')+
     (list.length?grid(list.map(({h,i,key,tag})=>panel(h.title,(h.type==='sample'?'<button class="film-still" data-action="play-highlight" data-index="'+i+'" aria-label="Review illustrated clip"><img src="./field-play.svg" alt="">'+icon('play',32)+'</button>':'<div class="film-source">'+icon('play',26)+e(highlightSource(h.url)?.kind||'Link')+'</div>')+disclaimer(h.type==='sample'?'Illustrated sample video':'External link; opening contacts the provider.')+'<button class="btn light" data-action="play-highlight" data-index="'+i+'">Preview highlight</button>'+form('tag-'+i,field('Category','category',select('category',C.categories,tag.category))+field('Season or game','season',input('season',tag.season,'maxlength="30" placeholder="Spring 2027"'))+field('Skill or position','skill',input('skill',tag.skill,'maxlength="50" placeholder="Pitching mechanics"'))+submit('Save labels'),'data-st-tag="'+key+'"'),'HIGHLIGHT'))):panel('No matching highlights',empty('Add a sample highlight or select a different category.')));
 }
 function guardian(ctx){
   const s=S(),next=state.saved.map(id=>({school:knownSchool(id),detail:s.schoolDetails[id]})).filter(x=>x.school&&x.detail?.visit);
   return heading('guardian',ctx,'Recruiting, together.','A guardian-safety walkthrough. This is not an account link or permission system.')+
     panel('Guardian preview',disclaimer('SIMULATION ONLY — no guardian account exists, no consent is collected, and no private data is shared with anyone.')+
       row('Athlete profile',state.profile.name+' · '+state.profile.sport,link('profile','Review profile'))+
       row('Saved school list',state.saved.length+' fictional programs',link('journey','Review journey'))+
       row('Planned campus visits',next.length+' local plans',link('calendar','Review calendar'))) +
     panel('Example safety checklist',C.guardians.map((g,i)=>'<label class="st-check"><input type="checkbox" data-st-guardian="'+i+'" '+(s.guardian[i]?'checked':'')+'>'+e(g)+'</label>').join('')+disclaimer('These checkboxes are a discussion aid, not legal consent or verification.'))+
     panel('What a real service must protect', '<div class="st-safety-list"><p>Verified adult coaches and role-based access.</p><p>Age-appropriate profile visibility, messaging and reporting.</p><p>Guardian review, applicable consent, and audited moderation.</p><p>Clear retention and deletion choices.</p></div>'+link('admin-demo','Explore moderation preview'));
 }
 function admin(ctx){
   const s=S();return heading('admin-demo',ctx,'Safety operations preview.','Practice reviewing fictional reports. This is not a privileged administrative account.')+
     metrics([['Open cases',Object.values(s.reports).filter(x=>x==='Open').length,'Fictional queue'],['Reviewing',Object.values(s.reports).filter(x=>x==='Reviewing').length,'Local state'],['Resolved',Object.values(s.reports).filter(x=>x==='Resolved').length,'Local state']])+
     panel('Sample moderation queue',C.reportExamples.map(r=>'<article class="st-report"><h3>'+e(r.title)+'</h3><p>'+e(r.category)+' · '+e(r.detail)+'</p><label class="field">Example status<select data-st-report="'+r.id+'">'+opts(['Open','Reviewing','Resolved'],s.reports[r.id])+'</select></label></article>').join(''))+
     panel('Fictional data catalog',metrics([['Athletes',W.recruits.length],['Colleges',schools.length],['Coach profiles',C.coaches.length],['Jobs',W.jobs.length]])+disclaimer('All records are illustrative. No account permissions, moderation actions or real athlete data exist in this demo.'));
 }
 function coachPlanning(ctx){
   const s=S(),w=localWorkspace(),team=w.team.map(knownAthlete).filter(Boolean),list=W.recruits.filter(r=>r.sport===planningSport);
   if(!list.some(r=>r.id===selectedAthlete))selectedAthlete=list[0]?.id||'';
   const assessment=s.assessments[selectedAthlete]||{skill:3,academics:3,fit:3,note:''};
   const needs=s.needs.filter(n=>n.sport===planningSport);
   const roster=team.filter(r=>r.sport===planningSport);
   const positions=[...new Set([...C.positions[C.sports.indexOf(planningSport)],...roster.map(r=>r.position),...needs.map(n=>n.position)])];
   return heading('coach-planning',ctx,'Build the next roster.','Plan recruiting needs, evaluations, prospect monitoring and visits using fictional records.')+
     '<label class="field st-sport-picker">Planning sport<select id="st-planning-sport">'+opts(C.sports,planningSport)+'</select></label>'+
     metrics([['Team list',roster.length,'For selected sport'],['Recruiting needs',needs.length,'Position targets'],['Watchlist',s.watch.length,'All sports'],['Scouting events',s.coachEvents.length,'Local calendar']])+
     Playbook.formation(planningSport,positions,roster,needs)+
     grid([panel('Positional depth chart',positions.map(pos=>{const count=roster.filter(r=>r.position.toLowerCase()===pos.toLowerCase()),target=needs.find(n=>n.position.toLowerCase()===pos.toLowerCase())?.target||0;return row(pos,count.length+' players'+(target?' / '+target+' target':'')+(count.length?' · '+count.map(r=>r.name).join(', '):''),target?'<span class="st-pill">'+Math.max(0,target-count.length)+' open</span>':'');}).join('')+link('coach-team','Edit team list')),
     panel('Recruiting needs',form('need',field('Position','position',input('position','','required maxlength="60" placeholder="e.g. Pitcher"'))+field('Target players','target',input('target','2','type="number" min="1" max="30" step="1" required'))+submit('Save target'))+(needs.length?needs.map(n=>row(n.position,n.target+' target players',button('need-remove','Remove',n.id))).join(''):empty('No position targets yet.')))])+
     grid([panel('Structured evaluation',form('assessment',field('Fictional athlete','athlete','<select name="athlete" id="st-assessment-athlete">'+list.map(r=>opt(r.id,r.name+' · '+r.position,selectedAthlete)).join('')+'</select>')+['skill','academics','fit'].map(k=>field(k==='fit'?'Program fit':k==='skill'?'Skill':'Academic readiness',k,select(k,['1','2','3','4','5'],assessment[k]))).join('')+field('Scouting note','note',textarea('note',assessment.note,500))+submit('Save evaluation'))+button('watch-toggle',s.watch.includes(selectedAthlete)?'Remove from watchlist':'Add to watchlist',selectedAthlete)+disclaimer('Illustrative ratings are private local notes, not verified assessments.')),
     panel('Prospect watchlist',s.watch.length?s.watch.map(knownAthlete).filter(Boolean).map(r=>row(r.name,r.sport+' · '+r.region,button('watch-toggle','Remove',r.id))).join(''):empty('Add fictional athletes from the evaluation panel.'))])+
     panel('Recruiting territories',Playbook.coachMap(planningSport)+[...new Set(W.recruits.map(r=>r.region))].sort().map(region=>row(region,W.recruits.filter(r=>r.region===region&&r.sport===planningSport).length+' sample prospects · '+planningSport,link('coach-search?region='+encodeURIComponent(region)+'&sport='+encodeURIComponent(planningSport),'Discover'))).join(''))+
     grid([panel('Schedule a scouting event',form('coach-event',field('Event','title',input('title','','required maxlength="120"'))+field('Date','date',input('date',today(),'type="date" required'))+field('Type','kind',select('kind',['Visit','Scouting','Follow-up','Team'],'Visit'))+submit('Add event'))),
     panel('Coach calendar',s.coachEvents.length?s.coachEvents.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(v=>row(v.title,dateLabel(v.date)+' · '+v.kind,button('coach-event-remove','Remove',v.id))).join(''):empty('No scouting events planned.'))]);
 }
 function program(ctx){
   const s=S(),c=C.coaches.find(x=>x.id===s.program)||C.coaches[0],school=knownSchool(c.school);
   return heading('coach-program',ctx,'Showcase your program.','Explore fictional coach profiles, school information and example program culture.')+
     panel('Coach directory','<label class="field">Sample coach profile<select id="st-program">'+C.coaches.map(v=>opt(v.id,v.name+' · '+v.sport,s.program)).join('')+'</select></label>','30 FICTIONAL PROFILES')+
     '<section class="st-program-hero"><div><h2>'+e(school.name)+'</h2><p>'+e(school.city+', '+school.state)+' · '+e(c.sport)+'</p><p>Fictional program · '+e(school.division)+'</p></div><span class="st-program-mark">'+e(school.initials)+'</span></section>'+
     grid([panel('Coach profile',row(c.name,c.role)+row('Program culture',c.culture)+row('Facility',c.facility)+row('Academic programs',school.major)),
     panel('Recruiting needs',s.needs.filter(n=>n.sport===c.sport).length?s.needs.filter(n=>n.sport===c.sport).map(n=>row(n.position,n.target+' local target players')).join('')+link('coach-planning','Update targets'):empty('No local recruiting targets for this sport.')+link('coach-planning','Plan needs'))])+
     panel('Program information',row('Campus',school.size)+row('Sports',school.sports.join(' · '))+'<button class="btn light" data-action="college-detail" data-id="'+e(school.id)+'">Explore college</button>'+disclaimer('Illustrative facilities, staff and culture are invented. No verified affiliation or real program listing.'));
 }
 const pages={analytics,development,library,guardian,'admin-demo':admin,'coach-planning':coachPlanning,'coach-program':program};
 globalThis.RosterStudio={page:(route,ctx)=>Object.hasOwn(pages,route)?pages[route](ctx):''};
 // Keep the original journey board and add durable local contact history and visit/offer details.
 const oldTouch=touchSchool;
 touchSchool=function(id,activity){
   oldTouch(id,activity);if(!knownSchool(id))return;
   const s=S(),last=s.timeline.find(t=>t.school===id);
   if(last?.text===activity&&Date.now()-Date.parse(last.at)<120000)return;
   s.timeline.unshift({id:uid(),school:id,text:String(activity).slice(0,160),at:new Date().toISOString()});s.timeline=s.timeline.slice(0,200);logAction('School journey updated: '+knownSchool(id).name);
 };
 const oldJourneySchool=journeySchool;
 journeySchool=function(school){
   const s=S(),d=s.schoolDetails[school.id]||{visit:'',offer:'None'};
   const history=s.timeline.filter(t=>t.school===school.id);
   return oldJourneySchool(school).replace('</article>','<div class="st-journey-extra">'+row('Campus visit',dateLabel(d.visit))+row('Offer status',d.offer==='None'?'No illustrative offer':d.offer)+button('school-detail','Visit, offer & timeline',school.id)+'<details><summary>'+history.length+' timeline '+(history.length===1?'entry':'entries')+'</summary>'+history.slice(0,8).map(t=>row(t.text,dateLabel(t.at))).join('')+'</details></div></article>');
 };
 function schoolDetail(id){
   const school=knownSchool(id);if(!school||!state.saved.includes(id)||!can('starter'))return;
   const s=S(),d=s.schoolDetails[id]||{visit:'',visitNote:'',offer:'None',offerNote:''};
   modal(e(school.name)+' · recruiting record',form('school-detail',field('Illustrative visit date','visit',input('visit',d.visit,'type="date"'))+field('Visit details','visitNote',textarea('visitNote',d.visitNote))+field('Illustrative offer status','offer',select('offer',['None','Discussion','Illustrative offer','Decision pending','Committed'],d.offer))+field('Offer notes','offerNote',textarea('offerNote',d.offerNote))+disclaimer('Local planning notes only. Nothing is scheduled or offered by a real school.')+submit('Save visit and offer details'),'data-school="'+e(id)+'"')+panel('Contact history',s.timeline.filter(t=>t.school===id).map(t=>row(t.text,dateLabel(t.at))).join('')||empty('No local activity recorded.')));
 }
 const searchPages=[['dashboard','Athlete dashboard'],['profile','Athlete profile'],['colleges','College search'],['compare','Compare colleges'],['journey','Recruiting journey'],['messages','Message drafts'],['plans','Membership plans'],['tools','Recruiting toolkit'],['matches','College fit'],['calendar','Recruiting calendar'],['stats','Sport statistics'],['analytics','Recruiting analytics'],['development','Development tracker'],['library','Highlight library'],['guardian','Guardian preview'],['activity','Activity center'],['coach','Coach dashboard'],['coach-search','Athlete discovery'],['coach-list','Prospect board'],['coach-team','Team list'],['coach-jobs','Coaching jobs'],['coach-planning','Coach planning'],['coach-program','Coach directory'],['admin-demo','Moderation preview'],['settings','Settings']];
 function searchResults(term){
   const t=term.trim().toLowerCase();const match=v=>String(v).toLowerCase().includes(t);
   const hits=[...searchPages.filter(x=>match(x[1])).slice(0,8).map(x=>({name:x[1],type:'Page',route:x[0]})),...(t?schools.filter(x=>match(x.name+' '+x.city+' '+x.sports.join(' '))).slice(0,6).map(x=>({name:x.name,type:'Fictional college',route:'colleges?q='+encodeURIComponent(x.name)})):[]),...(t?W.recruits.filter(x=>match(x.name+' '+x.sport+' '+x.position)).slice(0,6).map(x=>({name:x.name,type:'Fictional athlete · '+x.sport,route:'coach-search?q='+encodeURIComponent(x.name)})):[])];
   return hits.length?hits.map(x=>'<a class="st-search-result" href="#'+e(x.route)+'"><strong>'+e(x.name)+'</strong><span>'+e(x.type)+'</span></a>').join(''):empty('No matching pages or fictional records.');
 }
 function openSearch(){modal('Search Roster','<label class="field">Search pages, athletes and colleges<input id="st-global-search" type="search" placeholder="Search the workspace..." autocomplete="off"></label><div id="st-search-results">'+searchResults('')+'</div>');q('#st-global-search')?.focus();}
 const mobileGroups=[
   ['Athlete workspace',[['dashboard','Home','grid'],['profile','Profile','user'],['colleges','Find colleges','cap'],['compare','Compare colleges','grid'],['journey','Recruiting journey','clock'],['messages','Message drafts','message'],['tools','All recruiting tools','grid']]],
   ['Athlete tools',[['matches','College fit','cap'],['calendar','Calendar','clock'],['analytics','Analytics','grid'],['development','Development tracker','edit'],['stats','Sport statistics','edit'],['library','Highlight library','play'],['feed','Highlights feed','play'],['resume','Recruiting résumé','user'],['activity','Activity center','message']]],
   ['Coach workspace',[['coach','Coach dashboard','grid'],['coach-search','Find athletes','search'],['coach-list','Prospect board','bookmark'],['coach-compare','Compare prospects','grid'],['coach-team','Team roster','user'],['coach-planning','Planning & evaluations','clock'],['coach-program','Coach directory','cap'],['coach-jobs','Coaching jobs','cap']]],
   ['Account & safety',[['plans','Membership plans','star'],['guardian','Guardian preview','shield'],['admin-demo','Moderation preview','shield'],['settings','Settings','settings'],['home','Public website','globe']]]
 ];
 const release=()=>document.querySelector('meta[name="roster-release"]')?.content||'17';
 function menuLink(r,t,i){return '<a class="st-menu-link" href="#'+e(r)+'"'+(currentRoute()===r?' aria-current="page"':'')+'>'+icon(i,19)+'<span>'+e(t)+'</span></a>';}
 function mobileMenu(){
   const s=S(),coach=currentRoute().startsWith('coach');
   const groups=coach?[mobileGroups[2],mobileGroups[0],mobileGroups[1],mobileGroups[3]]:mobileGroups;
   modal('Explore Roster','<div class="st-mobile-menu"><div class="st-menu-intro"><div><strong>Roster Studio · v'+e(release())+'</strong><p>Every athlete and coach tool, in one place.</p></div><span class="st-pill">Full demo</span></div><div class="st-menu-actions">'+button('search','Search Roster')+button('theme',s.theme==='dark'?'Light mode':'Dark mode')+button('refresh-demo','Refresh demo')+'</div>'+groups.map(([title,items])=>'<section class="st-menu-group"><h3>'+e(title)+'</h3><div class="st-menu-grid">'+items.map(([r,t,i])=>menuLink(r,t,i)).join('')+'</div></section>').join('')+disclaimer('All records are fictional. Refreshing does not erase local demo data.')+'</div>');
 }
 function enhanceMobile(route,app){
   if(!app)return;
   const nav=q('.app-bottom-nav'),coach=route.startsWith('coach');
   if(nav&&!nav.classList.contains('st-mobile-nav')){
     nav.classList.add('st-mobile-nav');
     const items=coach?[['coach','Home','grid'],['coach-search','Find','search'],['coach-list','Saved','bookmark'],['coach-planning','Plan','clock']]:[['dashboard','Home','grid'],['colleges','Colleges','cap'],['journey','Journey','clock'],['messages','Messages','message']];
     const active=items.some(x=>x[0]===route);
     nav.innerHTML=items.map(([r,t,i])=>'<a href="#'+r+'"'+(route===r?' class="active" aria-current="page"':'')+'>'+icon(i,22)+'<span>'+t+'</span></a>').join('')+'<button type="button" data-studio="mobile-menu" aria-haspopup="dialog" aria-label="Menu for all Roster tools" class="'+(!active?'active':'')+'">'+icon('grid',22)+'<span>Menu</span></button>';
   }
   if((route==='dashboard'||route==='coach')&&!q('.st-mobile-shortcuts')){
     const main=q('#main'),items=coach?[['coach-planning','Planning','clock'],['coach-program','Programs','cap'],['coach-team','Team','user'],['coach-jobs','Jobs','cap']]:[['analytics','Analytics','grid'],['development','Development','edit'],['library','Highlights','play'],['calendar','Calendar','clock']];
     main?.insertAdjacentHTML('afterbegin','<section class="st-mobile-shortcuts" aria-label="Quick access to new tools"><div class="st-shortcut-title"><strong>Quick access</strong><span>Classroom demo</span></div><div class="st-shortcut-grid">'+items.map(([r,t,i])=>menuLink(r,t,i)).join('')+'</div><button type="button" class="btn light st-mobile-all" data-studio="mobile-menu">See all athlete & coach tools '+icon('arrow',17)+'</button></section>');
   }
   const main=q('#main');
   if(main&&!main.querySelector('.st-release-note'))main.insertAdjacentHTML('beforeend','<p class="st-release-note">Roster Studio · Mobile & desktop release v'+e(release())+' · Local demo</p>');
 }
 function enhance(){
   const route=currentRoute(),s=S(),app=q('.app-shell');
   document.documentElement.classList.toggle('st-dark',!!app&&s.theme==='dark');
   document.documentElement.classList.toggle('st-collapsed',!!app&&s.collapsed);
   enhanceMobile(route,app);
   if(!app)return;
   const top=q('.app-topbar');if(top&&!top.querySelector('.st-top-actions')){
     const div=document.createElement('div');div.className='st-top-actions';
     div.innerHTML=button('search','Search')+button('theme',s.theme==='dark'?'Light':'Dark','', 'aria-label="Toggle color theme" aria-pressed="'+(s.theme==='dark')+'"')+button('collapse',s.collapsed?'Expand':'Collapse','', 'aria-label="Toggle sidebar" aria-pressed="'+s.collapsed+'"');
     const glyphs={search:'search',theme:s.theme==='dark'?'sun':'moon',collapse:'rail'};
     paths.sun='M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1';
     paths.moon='M21 13A9 9 0 1 1 11 3Q9 15 21 13Z';
     paths.rail='M3 4h18v16H3zM9 4v16';
     for(const b of div.children){b.title=b.textContent;b.innerHTML=icon(glyphs[b.dataset.studio],19)+(b.dataset.studio==='search'?'Search':'')}
     const user=top.querySelector('.user-pill');top.insertBefore(div,user||null);
   }
   const nav=q('.sidebar .side-links');if(nav&&!nav.querySelector('.st-nav-label')){
     const groups=route.startsWith('coach')?[['RECRUITING',['coach','coach-search','coach-list','coach-compare']],['PROGRAM',['coach-team','coach-planning','coach-program','coach-jobs']]]:[['WORKSPACE',['dashboard','profile','tools']],['RECRUITING',['colleges','journey','messages']],['ACCOUNT',['plans','settings']]];
     const anchors=all('.sidebar .side-links > a');for(const [label,ids] of groups){const found=ids.map(id=>anchors.find(a=>a.getAttribute('href')==='#'+id)).filter(Boolean);if(!found.length)continue;const span=document.createElement('span');span.className='st-nav-label';span.textContent=label;nav.append(span,...found);}
   }
   if(route==='settings'&&!q('.st-release-settings')){q('#main')?.insertAdjacentHTML('beforeend','<section class="panel st-panel st-release-settings"><div class="panel-header"><h2>Roster version</h2></div><div class="panel-content"><p>Studio v'+e(release())+' · The same release on phone and desktop.</p>'+button('refresh-demo','Refresh demo')+disclaimer('Refresh without clearing saved local data.')+'</div></section>');}
   if(route==='dashboard'&&!q('.st-dashboard')){const main=q('#main'),anchor=main?.querySelector('.dashboard-focus');if(anchor)anchor.insertAdjacentHTML('beforebegin',dashboard());else main?.insertAdjacentHTML('afterbegin',dashboard());}
   if(route==='journey'&&can('starter')&&!q('.st-journey-summary')){const summary=q('.journey-summary');summary?.insertAdjacentHTML('beforebegin','<div class="st-journey-summary">'+metrics([['Saved programs',state.saved.length,'Fictional schools'],['Contacted or further',state.saved.filter(id=>state.journey[id]!=='Interested').length,'Local progress'],['Visits planned',state.saved.filter(id=>s.schoolDetails[id]?.visit).length,'Not booked'],['Offer discussions',state.saved.filter(id=>s.schoolDetails[id]?.offer&&s.schoolDetails[id].offer!=='None').length,'Illustrative only']])+'</div>');}
 }
 const oldRender=render;let lastHash='';
 render=function(preserve=false){
   const hash=location.hash,route=currentRoute();
   if(hash!==lastHash){lastHash=hash;const params=new URLSearchParams(hash.split('?')[1]||'');if(route==='colleges'&&params.has('q')){filters.q=(params.get('q')||'').slice(0,120);filters.sport='';filters.division='';filters.saved=false;}}
   oldRender(preserve);enhance();
 };
 document.addEventListener('click',ev=>{
   const result=ev.target.closest('a.st-search-result, #modal a.st-menu-link');if(result&&result.getAttribute('href')===location.hash){ev.preventDefault();closeModal();render();return;}
   const b=ev.target.closest('[data-studio]');if(!b){if(ev.target.closest('[data-action="app-menu"]')){const m=q('#modal-content .workspace-menu');if(m&&!m.querySelector('.st-more'))m.insertAdjacentHTML('beforeend','<div class="st-more">'+link('analytics','Analytics')+link('development','Development')+link('library','Highlight library')+link('guardian','Guardian preview')+link('admin-demo','Moderation preview')+button('search','Search Roster')+button('theme','Toggle appearance')+'</div>');}return;}
   const a=b.dataset.studio,id=b.dataset.id,s=S();
   if(a==='mobile-menu'){mobileMenu();return;}
   if(a==='refresh-demo'){location.reload();return;}
   if(a==='search'){openSearch();return;}
   if(a==='theme'){s.theme=s.theme==='dark'?'light':'dark';if(q('#modal')?.open)closeModal();commit('Appearance updated.');return;}
   if(a==='collapse'){s.collapsed=!s.collapsed;commit('Sidebar updated.');return;}
   if(a==='school-detail'){schoolDetail(id);return;}
   if(a==='goal-toggle'){const g=s.goals.find(x=>x.id===id);if(g)g.done=!g.done;}
   else if(a==='goal-remove')s.goals=s.goals.filter(x=>x.id!==id);
   else if(a==='performance-remove')s.performances=s.performances.filter(x=>x.id!==id);
   else if(a==='need-remove')s.needs=s.needs.filter(x=>x.id!==id);
   else if(a==='coach-event-remove')s.coachEvents=s.coachEvents.filter(x=>x.id!==id);
   else if(a==='watch-toggle'){if(!knownAthlete(id))return;s.watch=s.watch.includes(id)?s.watch.filter(x=>x!==id):[...s.watch,id];}
   else return;
   logAction(({ 'goal-toggle':'Development goal status changed.','goal-remove':'Development goal removed.','performance-remove':'Performance benchmark removed.','need-remove':'Recruiting target removed.','coach-event-remove':'Scouting calendar event removed.','watch-toggle':'Prospect watchlist updated.'})[a]||'Local demo updated.');
   commit('Local demo updated.');
 });
 document.addEventListener('keydown',ev=>{if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();openSearch();}});
 document.addEventListener('input',ev=>{if(ev.target.id==='st-global-search'){q('#st-search-results').innerHTML=searchResults(ev.target.value.slice(0,100));}});
 document.addEventListener('change',ev=>{
   const t=ev.target,s=S();
   if(t.id==='st-planning-sport'&&C.sports.includes(t.value)){planningSport=t.value;render(true);}
   else if(t.id==='st-assessment-athlete'&&knownAthlete(t.value)){selectedAthlete=t.value;render(true);}
   else if(t.id==='st-library-filter'){libraryCategory=C.categories.includes(t.value)?t.value:'';render(true);}
   else if(t.id==='st-program'&&C.coaches.some(c=>c.id===t.value)){s.program=t.value;commit('Sample program selected.');}
   else if(t.hasAttribute('data-st-guardian')){const i=Number(t.dataset.stGuardian);if(i>=0&&i<C.guardians.length){s.guardian[i]=t.checked;commit('Checklist saved locally.',false);}}
   else if(t.hasAttribute('data-st-report')&&C.reportExamples.some(r=>r.id===t.dataset.stReport)&&['Open','Reviewing','Resolved'].includes(t.value)){s.reports[t.dataset.stReport]=t.value;commit('Sample case status updated.');}
 });
 document.addEventListener('submit',ev=>{
   const f=ev.target;if(!f.id?.startsWith('st-'))return;ev.preventDefault();
   const data=new FormData(f),v=k=>String(data.get(k)||'').trim(),s=S(),id=uid();
   if(f.id==='st-goal'){if(!v('title')||s.goals.length>=40)return toast('Enter a goal or remove an older goal first.');s.goals.unshift({id,title:v('title'),due:v('due'),done:false});}
   else if(f.id==='st-performance'){if(!v('metric')||!v('value')||!C.date(v('date'))||s.performances.length>=100)return toast('Enter a metric, result and date, or remove an older record.');s.performances.unshift({id,sport:state.profile.sport,metric:v('metric'),value:v('value'),date:v('date'),best:data.has('best')});}
   else if(f.id==='st-need'){const target=Number(v('target'));if(!v('position')||!Number.isInteger(target)||target<1||target>30)return toast('Enter a position and target of 1–30.');const old=s.needs.find(x=>x.sport===planningSport&&x.position.toLowerCase()===v('position').toLowerCase());if(old)old.target=target;else if(s.needs.length<50)s.needs.push({id,sport:planningSport,position:v('position'),target});else return toast('Remove an older target first.');}
   else if(f.id==='st-assessment'){const athlete=knownAthlete(v('athlete'));if(!athlete)return;s.assessments[athlete.id]={skill:Number(v('skill')),academics:Number(v('academics')),fit:Number(v('fit')),note:v('note'),at:new Date().toISOString()};}
   else if(f.id==='st-coach-event'){if(!v('title')||!C.date(v('date'))||s.coachEvents.length>=50)return toast('Enter a valid event or remove an older event.');s.coachEvents.push({id,title:v('title'),date:v('date'),kind:v('kind')});}
   else if(f.id==='st-school-detail'){const school=f.dataset.school;if(!knownSchool(school)||!state.saved.includes(school)||!can('starter'))return;s.schoolDetails[school]={visit:v('visit'),visitNote:v('visitNote'),offer:v('offer'),offerNote:v('offerNote')};touchSchool(school,'Visit and illustrative offer details updated');closeModal();}
   else if(f.hasAttribute('data-st-tag')){const key=f.dataset.stTag;if(!state.highlights.some(h=>tagId(h)===key))return;s.tags[key]={category:v('category'),season:v('season'),skill:v('skill')};}
   else return;
   if(f.id!=='st-school-detail')logAction(({ 'st-goal':'Development goal added.','st-performance':'Performance benchmark logged.','st-need':'Position recruiting target saved.','st-assessment':'Fictional athlete evaluation saved.','st-coach-event':'Scouting calendar event added.'})[f.id]||'Highlight labels updated.');
   S();commit('Saved on this device. Nothing was sent.');
 });
})();
