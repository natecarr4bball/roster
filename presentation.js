/* Optional presenter entry. Everything here is scoped to the presenting tab. */
'use strict';
globalThis.RosterPresentation=(()=>{
 const key='roster-presentation-1',params=new URLSearchParams(location.search);
 const chapters=[
  ['home','Opening'],['how-it-works','The play'],['dashboard','Athlete'],['colleges','Colleges'],
  ['coach-search','Discover'],['coach-list','Shortlist'],['coach-compare','Compare'],
  ['coach-planning','Planning'],['pricing','Plans'],['closing','Closing']
 ];
 const $=s=>document.querySelector(s);
 const day=n=>{
  const d=new Date();
  d.setDate(d.getDate()+n);
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
 };
 const stamp=n=>new Date(day(n)+'T10:00:00').toISOString();
 const ids=['ellis','walker','james'];
 const clips={
  ellis:['Switch of play','Receive and turn','Break the line','Pass into space'],
  walker:['Pitch location','Release','Cross the plate','Hit the outside edge'],
  james:['Backdoor cut','Start on the wing','Cut behind the defense','Finish at the rim']
 };
 let people,schools,focus,bar,school,navIndex=0,selected;
 const pick=id=>people.find(p=>p.id===(ids.includes(id)?id:'ellis'));
 const programs=p=>schools.filter(s=>s.sports.includes(p.sport));
 const currentSchool=(p,id)=>programs(p).find(s=>s.id===id)||programs(p)[0];
 const digits=(n,fallback)=>/^[1-5]$/.test(String(n))?Number(n):fallback;
 const assessment=(skill,academics,fit,note,n)=>({skill,academics,fit,note,at:stamp(n)});
 function store(state){
  sessionStorage.setItem(key,JSON.stringify({state,player:focus.id,school:school.id,selected}));
 }
 function selectPlayer(s,p,program){
  focus=p;school=program;selected=p.id;
  const roster=programs(p).filter(x=>x.id!==program.id);
  const [a,b]=roster;
  s.profile={name:p.name,year:String(p.year),jersey:String(p.jersey),sport:p.sport,position:p.position,
   city:p.city+', '+p.region,gpa:String(p.gpa),statLine:p.stat,school:'Westview High School',major:'Business',
   bio:({ellis:'I play through midfield and look for early passes into space.',walker:'I pitch left-handed and work both edges of the plate.',james:'I play both ends of the floor and look for cutters in transition.'})[p.id]};
  delete s.profileDraft;
  s.saved=[program.id,a.id,b.id];
  s.compare=s.saved.slice(0,2);
  s.journey={[program.id]:'Visit planned',[a.id]:'Talking',[b.id]:'Interested'};
  s.journeyTasks={[a.id]:{action:'Share the new highlight',due:day(2)},[b.id]:{action:'Review admissions dates',due:day(9)}};
  s.highlights=[{type:'sample',title:clips[p.id][0]}];
  s.messages={[program.id]:[{text:'Thank you for the campus invitation. I would love to meet the team.'}]};
  s.studio.schoolDetails={[program.id]:{visit:day(6),visitNote:'Tour the athletic facilities and meet the team.'}};
  s.studio.timeline=['Added to college list','Shared a highlight','Scheduled campus visit'].map((text,i)=>({id:'p'+i,school:program.id,at:stamp(i*3-8),text})).reverse();
  const peers=people.filter(r=>r.sport===p.sport&&r.id!==p.id);
  const peer=peers.find(r=>r.position===p.position)||peers[0];
  const others=peers.filter(r=>r!==peer);
  s.workspace.compare=[p.id,peer.id];
  s.workspace.team=others.slice(1,5).map(r=>r.id);
  s.studio.needs=[{id:'target',sport:p.sport,position:p.position,target:2}];
  s.studio.watch=[p.id,peer.id];
  s.studio.assessments[peer.id]??=assessment(4,4,3,'Review a full match before the next staff meeting.',-2);
  s.studio.assessments[p.id]??=assessment(5,4,4,p.note,-1);
  s.studio.goals=[{id:'film',title:'Review film with my coach',done:true,due:day(-2)},{id:'visit',title:'Prepare questions for my visit',due:day(5)}];
 }
 function seed(s,p,program){
  const peers=people.filter(r=>r.id!==p.id&&r.sport===p.sport).slice(0,4);
  const saved=peers.map(r=>r.id);
  s.studio={assessments:{},coachEvents:[{id:'staff',title:'Recruiting review',kind:'Team',date:day(1)}]};
  s.workspace={saved,stage:Object.fromEntries(saved.map((id,i)=>[id,['Contact planned','Visit planned','Offer considered','Shortlisted'][i]])),
   activity:peers.map((r,i)=>({text:['Planned a call with ','Scheduled a visit for ','Reviewed film for ','Shortlisted '][i]+r.name,date:stamp(-i-1)})),
   events:[{id:'showcase',title:'Regional showcase',date:day(4),kind:'Showcase'}],
   notes:{[saved[0]]:'Discuss availability after the showcase.',[saved[1]]:'Reserve a spot on Saturday’s campus tour.'}};
  peers.forEach((r,i)=>s.studio.assessments[r.id]=assessment(3+i%3,4,4-i%2,r.note,-i-1));
  selectPlayer(s,p,program)
 }
 function complete(state,{athlete,school:college,rating}){
  const p=pick(athlete.id),w=state.workspace,s=state.studio;
  if(p!==focus||college!==school)selectPlayer(state,p,college);
  selected=p.id;api.plan(p);
  w.saved=[p.id,...w.saved.filter(id=>id!==p.id)];
  w.stage[p.id]='Shortlisted';
  w.compare=[p.id,...w.compare.filter(id=>id!==p.id)].slice(0,3);
  w.activity.unshift({text:`Shortlisted ${p.name} for ${college.name}`,date:new Date().toISOString()});
  const {skill,academics,fit}=rating;
  s.assessments[p.id]=assessment(digits(skill,3),digits(academics,3),digits(fit,3),s.assessments[p.id]?.note||p.note,0);
  s.assessments[p.id].at=new Date().toISOString();
  w.activity=w.activity.slice(0,30);
 }
 function start(blank,normalize,catalog,recruits,icon){
  people=recruits;schools=catalog;
  let raw;
  try{if(!params.has('start')&&!params.has('player'))raw=JSON.parse(sessionStorage.getItem(key))}catch{}
  focus=pick(raw?.player||params.get('player'));
  selected=pick(raw?.selected||focus.id).id;
  school=currentSchool(focus,raw?.school||params.get('school'));
  const s=normalize(raw?.state||blank);
  if(!raw?.state||raw.state.version!==1){
   seed(s,focus,school);
   if(ids.includes(params.get('player'))){
    const [skill,academics,fit]=params.get('grades')||'';
    complete(s,{athlete:focus,school,rating:{skill,academics,fit}})
   }
  }
  if(location.search)history.replaceState(null,'',location.pathname+(location.hash||'#home'));
  api.plan(focus);
  bar=document.createElement('nav');
  bar.className='present-bar';bar.setAttribute('aria-label','Presentation controls');
  bar.innerHTML=`<span>Fictional demo</span>
   <select aria-label="Presentation scene">${chapters.map(([route,title],i)=>`<option value="${i}">${i+1} · ${title}</option>`).join('')}</select>
   <a id="advance">Next ${icon('arrow',16)}</a>
   <a class="start-over" href="./present.html?start#home" aria-label="Reset presentation" title="Reset presentation"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/></svg><span>Reset</span></a>
   <a href="./index.html#home" class="leave" aria-label="Exit presentation">Exit</a>`;
  document.body.insertBefore(bar,$('#root'));
  bar.querySelector('select').onchange=e=>{location.hash=routeAt(+e.target.value)};
  document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.repeat||
      $('#modal').open||e.target.closest('input,select,textarea,canvas,button,summary,[contenteditable]'))return;
   const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
   if(!dir||!chapters[navIndex+dir])return;
   e.preventDefault();location.hash=routeAt(navIndex+dir)
  });
  bar.querySelector('.leave').onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   try{sessionStorage.removeItem(key)}catch{}
   location.replace('./index.html#home')
  };
  return normalize(s);
 }
 function routeAt(i){
  const route=chapters[i][0];
  return route==='coach-search'?route+'?q='+encodeURIComponent(pick(selected).name):route;
 }
 function closing(){
  const root=$('.tl-landing'),brand=$('.tl-nav .brand'),frame=$('.tl-frame'),controls=$('.tl-controls');
  const main=$('#main');
  root.classList.add('finale');
  root.replaceChildren(main);
  main.className='tl-hero';
  main.innerHTML='<div class="last-copy"><h1>See the player.<br><em>Beyond the stats.</em></h1><p>Roster connects athletes and coaches through the plays behind the numbers.</p></div>';
  const copy=main.firstChild;
  copy.prepend(brand);
  main.append(frame,controls);
  const credits=document.createElement('p');
  credits.className='byline';
  credits.textContent='Nathan Carr & Luke Spicer';
  main.append(credits);
 }
 function update(route){
  const index=chapters.findIndex(x=>x[0]===route);
  navIndex=index>=0?index:route.startsWith('coach')?4:2;
  bar.querySelector('select').value=navIndex;
  const next=bar.querySelector('#advance');
  next.hidden=navIndex===chapters.length-1;
  if(!next.hidden){
   next.href='#'+routeAt(navIndex+1);
   next.title='Next · '+chapters[navIndex+1][1]+' (Right arrow)';
   next.setAttribute('aria-label',next.title);
  }
  document.title=`Roster · ${index>=0?chapters[index][1]:document.querySelector('h1')?.textContent||'Presentation'}`;
  if(route==='closing')closing();
  if(route==='coach-search'&&$('#rw-search')?.value===focus.name){
   const sub=$('.rw-heading p');
   if(sub)sub.textContent=school.name+' · '+focus.sport+' recruiting'
  }
  if(route==='dashboard'||route==='library'||route==='profile'){
   for(const img of document.querySelectorAll('.film-still img,.reel-poster img')){
    if(focus.id!=='ellis')img.outerHTML=api.diagram(focus.id);
   }
  }
  if(route==='coach-list'){
   const card=$('[data-prospect="'+focus.id+'"]');
   if(card){
    const c=card.closest('.rw-column');
    c.parentElement.prepend(c);
    c.querySelector('.rw-column-title').after(card);
    const a=api.assessment(focus.id);
    if(a){
     const grades=document.createElement('p');
     grades.className='present-grade';
     grades.textContent=school.name+' · Skill '+a.skill+'/5 · Academics '+a.academics+'/5 · Fit '+a.fit+'/5';
     card.querySelector('.rw-recruit-top').after(grades)
    }
   }
  }
 }
 function reel(btn,options){
  const svg=api.diagram(focus.id).replace('class="draw-play"','opacity=".45"').replace('</svg>','<circle r="9" fill="white"/></svg>');
  return `<div class="film"><div class="demo-pitch">${svg}</div>
   <div>${btn('film','Play')}<input type="range" min="0" max="12000" step="20" value="0" aria-label="Play position"><output>0:00</output><select aria-label="Playback speed">${options(['0.5×','1×','2×'],'1×')}</select></div>
   <p>Illustrated drill · <b>${api.clip[1]}</b></p></div>`
 }
 const api={start,store,complete,update,reel,
  get player(){return focus},get selected(){return selected},get school(){return school},
  select(id,state){
   const p=pick(id);
   if(focus!==p){
    selectPlayer(state,p,currentSchool(p,school.id));
    api.plan(p);
   }
   selected=p.id;update('how-it-works')
  },
  chart(index){
   return {walker:[[3.51,3.12,2.84,2.65,2.38,2.14],[7,19,27,40,53,61],[6,15,23,29,38,46]],
    james:[[11,12.5,12.9,14,14.7,15.2],[3.1,3.6,4.2,4.5,4.7,5.1],[1.1,1.4,1.5,1.7,2,2.2]]}[focus.id]?.[index];
  },
  get clip(){return clips[focus.id]}
 };
 return api;
})();
