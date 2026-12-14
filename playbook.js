/* Shared interactive views. Tour and public previews use fictional records only. */
const Playbook=(()=>{
 const W=RosterWorkspaceCore,C=RosterStudioCore,people=W.recruits,byId=id=>people.find(r=>r.id===id);
 const btn=(act,label,id='',cls='btn light')=>`<button type="button" class="${cls}" data-kit="${act}" data-key="${esc(id)}">${label}</button>`;
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const field=(name,content)=>`<label class="field">${name}${content}</label>`;
 const options=(list,value)=>list.map(x=>`<option${String(value)===String(x)?' selected':''}>${esc(x)}</option>`).join('');
 const toggle=(act,items,index,aria)=>`<div class="duo" role="group" aria-label="${aria}">${items.map((x,i)=>`<button type="button" data-kit="${act}" data-key="${i}" aria-pressed="${i===index}">${esc(x)}</button>`).join('')}</div>`;
 const panel=(title,html,action='')=>`<section class="panel kit-panel"><div><h2>${title}</h2>${action}</div>${html}</section>`;

 // One region per state. Counts reflect the current search before the region filter.
 const region={WI:[23,32,'Wisconsin'],MI:[45,41,'Michigan'],IN:[40,73,'Indiana'],OH:[55,68,'Ohio'],PA:[75,57,'Pennsylvania']};
 let collegeRegion='',mapOpen=!!show;
 function map(items,active='',kind='school'){
  const counts=Object.keys(region).map(k=>[k,items.filter(r=>(r.region||r.state)===k).length]);
  return `<div class="territory" role="group" aria-label="Filter by state">
   <img src="./territories.svg" width="960" height="540" alt="Map of five Great Lakes states">
   ${counts.map(([k,n])=>{
    const [x,y,name]=region[k];
    return `<button type="button" data-kit="region-${kind}" data-key="${k}" aria-label="${k} ${n} · ${name}, ${kind==='coach'?'prospects':'schools'}" aria-pressed="${k===active}" style="left:${x}%;top:${y}%">${k} <b>${n}</b></button>`
   }).join('')}</div>`;
 }
 function collegeResults(list){
  const results=list.filter(x=>!collegeRegion||x.state===collegeRegion);
  return {results,html:`<div class="map-line">${toggle('map',['List','Map'],+mapOpen,'College view')}${collegeRegion?btn('region-school',region[collegeRegion][2]+' ×',collegeRegion):''}</div>${mapOpen?map(list,collegeRegion):''}`};
 }
 function coachMap(sport){
  const list=people.filter(r=>r.sport===sport);
  return map(list,'','coach').replace('class="territory"','class="territory" data-sport="'+esc(sport)+'"');
 }
 function timeline(){
  const s=C.normalize(state.studio);
  const events=state.saved.flatMap(id=>{
   const school=schools.find(x=>x.id===id),d=s.schoolDetails[id],task=state.journeyTasks[id];
   const entries=s.timeline.filter(t=>t.school===id).map(t=>[t.at.slice(0,10),t.text]);
   if(d?.visit)entries.push([d.visit,'Campus visit']);
   if(task?.due)entries.push([task.due,task.action||'Follow up']);
   if(!entries.length)entries.push(['',state.journey[id]||'Interested']);
   return entries.map(([date,title])=>({school,date,title}))
  }).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  if(!events.length)return '';
  const today=new Date();today.setHours(0,0,0,0);
  const index=events.findIndex(o=>o.date&&new Date(o.date+'T12:00:00')>=today);
  return panel('Your timeline',`<ol class="time-line">${events.map(({school,date,title},i)=>`<li class="${index===i?'next-event':''}"><time>${index===i?'Next · ':''}${date?esc(formatDate(date)):'Saved'}</time><strong>${esc(school.name)}</strong><p>${esc(title)}</p>${btn('schedule','Visit & details',school.id)}</li>`).join('')}</ol>`,btn('next-event',index<0?'Latest':'Next date'))
 }

 // Only compare one metric, sport and position over time. No inferred results.
 function metrics(p){
  const labels=W.sportStats[p.sport]||['Games','Scoring','Assists'];
  const options={
   Soccer:/keeper|goalie/i.test(p.position)?['Games played','Clean sheets','Saves']:['Games played','Goals','Assists'],
   Baseball:/pitch|[lr]hp/i.test(p.position)?['ERA','Strikeouts','Innings']:['Batting average','Hits','At-bats'],
   Softball:/pitch/i.test(p.position)?['ERA','Strikeouts','Innings']:['Batting average','Hits','At-bats'],
   Basketball:/center|forward/i.test(p.position)?['Points per game','Rebounds per game','Blocks per game']:['Points per game','Assists per game','Steals per game']
  };
  return Object.hasOwn(options,p.sport)?options[p.sport]:labels;
 }
 function record(stats){
  const {sport,position}=state.profile;
  const labels=metrics(state.profile),date=new Date().toISOString().slice(0,10);
  const history=state.season||=[];
  stats.forEach((v,i)=>{
   if(/^[+-]?(?:\d*\.?\d+)$/.test(v)&&isFinite(+v))
    history.push({sport,position,metric:labels[i],date,value:+v});
  });
  state.season=history.slice(-120);
 }
 function chart(rows){
  const values=rows.map(r=>r.value),high=Math.max(...values),low=Math.min(...values);
  const pts=values.map((n,i)=>[Math.round(14+i*412/Math.max(1,values.length-1)),high===low?56:Math.round(98-82*(n-low)/(high-low))]);
  const line=pts.join(' ');
  return `<svg class="season-plot" viewBox="0 0 440 112" role="img" aria-label="${esc(rows.map(r=>r.date+' '+r.value).join(', '))}"><path stroke="currentColor" opacity=".23" stroke-dasharray="3 5" d="M0 16H440M0 57H440M0 98H440"/><polygon fill="currentColor" opacity=".1" points="${line} 426,110 14,110"/><polyline fill="none" stroke="currentColor" stroke-width="3" points="${line}" pathLength="1"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" fill="currentColor"><title>${esc(rows[i].date)} · ${values[i]}</title></circle>`).join('')}</svg>`;
 }
 let statIndex=0;
 function season(){
  const p=state.profile,labels=metrics(p);
  if(!labels[statIndex])statIndex=0;
  const key=labels[statIndex];
  let rows=(state.season||[]).filter(r=>r.sport===p.sport&&r.position===p.position&&r.metric===key).slice(-10);
  const series=show&&show.player.name===p.name&&show.player.stat===p.statLine&&show.player.sport===p.sport&&show.player.position===p.position&&show.chart(statIndex);
  const sample=!rows.length&&(series||isSampleAthlete(p)&&p.position==='Midfielder'&&p.statLine==='18 games · 6 goals · 9 assists');
  if(sample)rows=(series||[[1,4,7,10,14,18],[0,2,2,3,5,6],[1,1,3,6,7,9]][statIndex]).map((value,i)=>({date:'Week '+(i+1),value}));
  return `<div class="season"><div><h3>${esc(p.position||p.sport)} · Season</h3><label><select aria-label="Season metric" id="kit-stat">${options(labels,key)}</select></label></div>
  ${rows.length?`<strong>${rows.at(-1).value}</strong> ${esc(key)}${chart(rows)}<div class="small"><span>${sample?'Illustrative · ':''}${rows[0].date}</span><span>${rows.at(-1).date}</span></div>`:'<p>Save a numeric stat to start this chart. Each save adds a point for your position.</p>'}</div>`;
 }

 // The live profile, the public demo and the walkthrough share this card.
 function card(p,style=0,preview=false){
  const thumbnail=preview&&isSampleAthlete(p);
  const photo=thumbnail?'./ellis-23-small.webp':athletePhoto(p);
  return `<div class="card-stage" data-ink="${style}">
   <button class="turn-card" type="button" data-kit="flip" title="Flip player card" aria-pressed="false">
   <span class="visually-hidden">Flip player card</span><span class="faces">
    <span class="face front"><span>ROSTER <b>${esc(p.year)}</b></span>
     ${photo?`<img src="${esc(photo)}" ${thumbnail?'width="520" height="478" loading="lazy"':p.photo?'':'width="1040" height="1050"'} class="${p.photo?'uploaded':''}" alt="">`:`<i>${esc(initials(p.name))}</i>`}
     <strong>${esc(p.name)}</strong><span>${esc(p.position||p.sport)} <b>#${esc(p.jersey)}</b></span>
    </span><span class="face reverse" aria-hidden="true"><span>ROSTER <b>PLAYER FILE</b></span><i>#${esc(p.jersey)}</i>
    <strong>${esc(p.name)}</strong><span>${esc(p.sport)} · ${esc(p.year)} · GPA ${esc(p.gpa)||'—'}</span><span>${esc(p.statLine||'Add a season summary')}</span>
    </span></span></button></div>`;
 }
 function cardEditor(){
  modal('Player card',`<div class="card-editor">${card(profileForView(),state.cardStyle)}
    <div><p>Drag to turn the card or tap to flip it.</p>
    ${toggle('ink',['Black','Navy','Cream'],state.cardStyle||0,'Card finish')}
    <p class="small">Your finish is saved on this device. The PNG uses the same colors and excludes messages, notes and contact fields.</p>
    <button class="btn block" data-action="export-card">Download player card</button></div></div>`);
 }
 let drag;
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.turn-card');if(!el||e.button!==0)return;
  drag={el,x:e.clientX,y:e.clientY,id:e.pointerId};el.setPointerCapture(e.pointerId)
 });
 document.addEventListener('pointermove',e=>{
  const el=e.target.closest('.turn-card');
  if(drag&&drag.id===e.pointerId){
   const x=e.clientX-drag.x;
   drag.delta=x;
   if(motion())drag.el.style.setProperty('--yaw',Math.max(-160,Math.min(160,x*.9))+'deg');
  }else if(el&&e.pointerType==='mouse'&&motion()){
   const r=el.getBoundingClientRect();el.style.setProperty('--yaw',((e.clientX-r.left)/r.width-.5)*24+'deg')
  }
 });
 document.addEventListener('pointerout',e=>{
  const el=e.target.closest('.turn-card');
  if(!drag&&el&&!el.contains(e.relatedTarget))el.style.removeProperty('--yaw')
 });
 document.addEventListener('lostpointercapture',e=>{
  if(drag?.id!==e.pointerId)return;
  drag.el.style.removeProperty('--yaw');drag=null;
 });


 // Scrubbable illustrated highlight. External footage always uses its original player.
 function reel(){
  if(show)return show.reel(btn,options);
  return `<div class="film"><div class="demo-pitch"><img src="./field-play.svg" alt="Illustrated midfield passing sequence"><svg viewBox="0 0 720 420" aria-hidden="true"><path fill="none" stroke="none" d="M105 306 241 248Q325 160 408 136L584 93"/><circle cx="105" cy="306" r="10" fill="#fff"/></svg></div>
  <div>${btn('film','Play')}<input type="range" min="0" max="12000" step="20" value="0" aria-label="Play position"><output>0:00</output><select aria-label="Playback speed">${options(['0.5×','1×','2×'],'1×')}</select></div>
  <p>Illustrated drill · <b>Receive and turn</b></p></div>`;
 }
 let stopFilm;
 function controlFilm(el){
  stopFilm?.();
  const film=el.closest('.film'),bar=film.querySelector('input'),play=film.querySelector('button');
  let raf,last=0,clock=+bar.value;
  function draw(t){
   if(!film.isConnected||!$('#modal').open||document.hidden){delete play.dataset.playing;return stopFilm()}
   if(t&&last){clock=Math.min(12000,clock+(t-last)*parseFloat(film.querySelector('select').value));bar.value=clock}
   last=t;
   const ms=+bar.value,path=film.querySelector('.demo-pitch svg path[opacity],.demo-pitch svg>path'),q=path.getPointAtLength(ms/12000*path.getTotalLength());
   film.querySelector('.demo-pitch svg>circle').setAttribute('cx',q.x);film.querySelector('.demo-pitch svg>circle').setAttribute('cy',q.y);
   film.querySelector('output').textContent='0:'+String(Math.floor(ms/1000)).padStart(2,'0');
   film.querySelector('b').textContent=show?show.clip[1+Math.min(2,Math.floor(ms/4000))]:ms<4000?'Receive and turn':ms<8400?'Break the line':'Pass into space';
   if(ms===12000&&t){delete play.dataset.playing;return stopFilm()}
   if(t)raf=requestAnimationFrame(draw)
  }
  stopFilm=()=>{cancelAnimationFrame(raf);play.textContent='Play'};
  draw(0);
  if(el===play&&play.dataset.playing!=='yes'){
   if(+bar.value===12000)clock=bar.value=0;
   play.textContent='Pause';play.dataset.playing='yes';
   raf=requestAnimationFrame(draw);
  }else delete play.dataset.playing;
 }
 function comparison(key,list){
  const values=list.map(Number),high=Math.max(...values,0);
  const bars=values.every(Number.isFinite)&&high>0;
  return list.map((x,i)=>`<td>${esc(x)}${bars?`<div class="scale"><b style="width:${Math.max(0,values[i]/high*100)}%"></b></div>`:''}</td>`).join('');
 }
 function ratings(a){
  return ['skill','academics','fit'].map((k,i)=>`<label>${['Skill','Academics','Program fit'][i]}<select name="${k}">${options([1,2,3,4,5],a?.[k]||3)}</select></label>`).join('');
 }
 function report(r){
  const a=C.normalize(state.studio).assessments[r.id];
  return `<form class="scout" id="kit-report" data-id="${r.id}"><h3>Scouting report</h3><p>${a?'Your saved ratings · out of 5':'Start an evaluation · out of 5'}</p><div>${ratings(a)}</div>${field('Strengths & development areas',`<textarea maxlength="500" name="note" placeholder="What stood out?">${esc(a?.note)}</textarea>`)}
   <button class="btn">Save evaluation</button><p role="status">Private to this demo on this device.</p></form>`;
 }
 function formation(sport,positions,roster,needs){
  const list=people.filter(p=>p.sport===sport),base=C.positions[C.sports.indexOf(sport)];
  const pts= sport==='Soccer'?[[50,48],[80,50],[24,50]]:sport==='Baseball'||sport==='Softball'?[[50,56],[31,44],[75,24]]:[[22,65],[50,44],[78,65]];
  const layout=sport==='Soccer'?'M50 0V100M0 25H16V75H0M100 25H84V75H100M50 35a10 15 0 1 0 .1 0':
   ['Softball','Baseball'].includes(sport)?'M50 94L7 30Q50 -24 93 30ZM50 94L17 44L50 4L83 44Z':
   'M0 50H100M50 32a12 18 0 1 0 .1 0M0 8H100M0 92H100';
  return `<details class="formation panel" open><summary>Formation & depth · ${esc(sport)}</summary>
    <div><div class="field-board"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${layout}" stroke="#ffffff66" stroke-width=".5" fill="none"/></svg>
    ${base.map((pos,i)=>`<button type="button" data-kit="unit" data-key="${i}" aria-pressed="${i===0}" style="left:${pts[i][0]}%;top:${pts[i][1]}%">${esc(pos)}</button>`).join('')}</div>
    <div>${base.map((pos,i)=>{
     const matches=r=>r.position===pos||(pos==='Pitcher'&&/[LR]HP/.test(r.position));
     const filled=roster.filter(matches),target=needs.find(n=>n.position.toLowerCase()===pos.toLowerCase())?.target;
     const picks=list.filter(r=>matches(r)&&!roster.includes(r));
     return `<section data-unit="${i}" ${i?'hidden':''}><h3>${esc(pos)}</h3><p>${filled.length} on team${target?' · Target '+target:''}</p>
      ${[...filled,...picks.slice(0,3)].map(r=>`<div class="depth-row"><button data-rw="profile" data-id="${r.id}">#${r.jersey} · ${esc(r.name)}</button><button class="btn light" data-rw="team" data-id="${r.id}">${filled.includes(r)?'Remove':'Add'}</button></div>`).join('')||'<a href="#coach-search">Find athletes</a>'}</section>`;
    }).join('')}</div></div></details>`
 }
 // The public tryout never borrows state from the visitor's profile.
 function player(r){return {...r,statLine:r.stat}}
 function demo(index){
  const r=byId('ellis');
  if(index===0)return `<div class="card-editor">${card(player(r),0,true)}<div><h3>Jordan Ellis</h3><p>Midfielder · Class of 2028</p><p>Turn the card to review Jordan’s season.</p>${toggle('sample-ink',['Black','Navy','Cream'],0,'Sample card finish')}<a href="#profile">Edit your profile ${icon('arrow',18)}</a></div></div>`;
  if(index===1)return `${map(schools,'','sample')}<div id="sample-schools" aria-live="polite">Choose a state to see fictional colleges.</div><a href="#colleges">Explore colleges ${icon('arrow',18)}</a>`;
  const group=people.filter(r=>r.sport==='Soccer'&&/goals/.test(r.stat));
  return `<label>Compare Jordan with<select id="sample-versus">${group.slice(1).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label><div id="sample-diff">${compareSample(group[1])}</div><a href="#coach-search">Find prospects ${icon('arrow',18)}</a>`;
 }
 function compareSample(r){
  const pair=[byId('ellis'),r];
  return `<table><thead><tr><th>Soccer</th>${pair.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${['Goals','GPA'].map((l,i)=>`<tr><th>${l}</th>${comparison(l,pair.map(p=>i?p.gpa:p.stat.match(/(\d+) goals/)[1]))}</tr>`).join('')}</tbody></table>`;
 }
 function showcase(){
  return `<section class="tryout tl-tools"><div><h2>Try the<br><em>workspace.</em></h2>
    ${toggle('tab',['Player card','College map','Compare'],0,'Workspace preview')}
    <button class="tl-action" data-kit="tour">${icon('play',18)} Take the 60-second tour</button>
    <div class="try-links"><button data-action="create-profile">Create a profile</button><a href="#journey">Recruiting timeline ↗</a></div></div>
   <div class="try-screen">${demo(0)}</div></section>`
 }
 let tour;
 function walk(){
  const {step:i,athlete:p,school:s}=tour;
  const link=show?'':'./present.html?player='+p.id+'&amp;school='+encodeURIComponent(s.id)+'&amp;grades='+[tour.rating.skill,tour.rating.academics,tour.rating.fit].join('');
  const steps=['Create a profile','Add a highlight','Discover a college','Switch to coach view','Evaluate the athlete','Add to shortlist','Shortlisted'];
  const content=[
   field('Choose a fictional player',`<select id="tour-person">${['ellis','walker','james'].map(byId).map(r=>`<option value="${r.id}" ${p.id===r.id?'selected':''}>${esc(r.name)}</option>`).join('')}</select>`),
   `<p>${esc(p.name)} · ${esc(p.sport)}</p><div class="tour-play">${Threadline.diagram(p.id)}</div><p>${esc(tour.title)} · Illustrated sample</p>`,
   field('Programs offering '+p.sport,`<select id="tour-school">${schools.filter(x=>x.sports.includes(p.sport)).map(x=>`<option value="${x.id}" ${x===s?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`)+`<p>${esc(s.city)}, ${esc(s.state)} · ${esc(s.division)}</p>`,
   `<p>${esc(s.name)}</p><p>Review ${esc(p.name)}’s profile and featured play as a coach.</p>`,
   `<p><strong class="walk-name">${esc(p.name)}</strong>${esc(p.stat)} · GPA ${p.gpa}</p><div class="scout"><div>${ratings(tour.rating)}</div></div>`,
   `<p>${esc(s.name)} · ${esc(p.name)}</p><p>Skill ${tour.rating.skill}/5 · Academics ${tour.rating.academics}/5 · Fit ${tour.rating.fit}/5</p>`,
   `<p>${esc(p.name)} is on the tour shortlist for ${esc(s.name)}.</p><div class="rw-actions"><a class="btn" href="${link}#coach-list">View shortlist</a><a class="btn light" href="${link}#dashboard">Athlete home</a><a class="btn light" href="${link}#coach-search?q=${encodeURIComponent(p.name)}">Discover</a></div>`
  ][i];
  modal('Roster tour',`<section class="walk"><div>${card(player(p))}${i>1?`<span>${icon('play',15)} ${esc(tour.title)}</span>`:''}</div>
   <div><p>${Math.min(i+1,6)} / 6 · ${i<4?'Athlete':'Coach'} view</p><progress value="${Math.min(i+1,6)}" max="6"></progress><h3 tabindex="-1">${steps[i]}</h3>${content}
    <div class="rw-actions">${i&&i<6?btn('back','Back'):''}${btn('next',i===2?'Save school':i===4?'Save evaluation':i===6?'Close tour':steps[i],'',i===6?'btn light':'btn')}</div><small>${show?'Your selections stay in this presentation.':i===6?'Open your result in a separate demo. Your saved work stays unchanged.':'Fictional tour. Your saved demo stays unchanged.'}</small></div></section>`);
  $('.walk h3').focus();
 }
 function choose(id,refresh=true){
  const athlete=byId(id);
  tour={step:tour?.step||0,athlete,school:schools.find(s=>s.sports.includes(athlete.sport)),rating:{},title:({ellis:'Switch of play',walker:'Pitch location',james:'Backdoor cut'})[id]};
  if(refresh)walk()
 }


 let unit=0;
 function focusUnit(index){
  const el=$('.formation');
  if(!el)return;
  unit=index;
  el.querySelectorAll('[data-unit]').forEach(section=>section.hidden=+section.dataset.unit!==unit);
  el.querySelectorAll('[data-kit=unit]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.key===unit))
 }
 function select(b){
  b.parentNode.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el===b));
 }
 document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='tour-person'){choose(value);$('#tour-person').focus()}
  if(id==='tour-school'){tour.school=schools.find(s=>s.id===value);walk();$('#tour-school').focus()}
  if(id==='sample-versus')$('#sample-diff').innerHTML=compareSample(byId(value));
  if(id==='kit-stat'){
   statIndex=e.target.selectedIndex;
   $('.season').outerHTML=season();$('#kit-stat').focus({preventScroll:true});
  }
 });
 document.addEventListener('input',e=>{if(e.target.matches('.film input'))controlFilm(e.target)});
 document.addEventListener('submit',e=>{
  if(e.target.id!=='kit-report')return;
  e.preventDefault();
  const form=e.target,d=Object.fromEntries(new FormData(form)),id=form.dataset.id;
  const s=C.normalize(state.studio);
  s.assessments[id]={skill:Number(d.skill),academics:Number(d.academics),fit:Number(d.fit),note:d.note,at:new Date().toISOString()};
  state.studio=C.normalize(s);persist();
  form.querySelector('[role=status]').textContent=storageAvailable?'Saved on this device.':'Saved for this session.';
 });
 let prospect;
 document.addEventListener('dragstart',e=>{prospect=e.target.closest('[data-prospect]')?.dataset.prospect});
 document.addEventListener('dragover',e=>{if(prospect&&e.target.closest('[data-stage]'))e.preventDefault()});
 document.addEventListener('dragend',()=>prospect=null);
 document.addEventListener('drop',e=>{
  const stage=e.target.closest('[data-stage]')?.dataset.stage;
  if(!stage||!prospect)return;
  e.preventDefault();
  const input=document.querySelector('[data-rw-stage="'+CSS.escape(prospect)+'"]');
  if(input){input.value=stage;input.dispatchEvent(new Event('change',{bubbles:true}))}
  prospect=null
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-kit]');

  if(!b)return;
  const {kit:a,key:k}=b.dataset;
  if(a==='film')controlFilm(b);
  if(a==='flip'){
   const back=b.getAttribute('aria-pressed')!=='true';
   b.setAttribute('aria-pressed',back);
   b.querySelector('.front').setAttribute('aria-hidden',back);
   b.querySelector('.reverse').setAttribute('aria-hidden',!back);
  }
  if(a==='edit')cardEditor();
  if(a==='ink'||a==='sample-ink'){
   select(b);b.closest('.card-editor').querySelector('.card-stage').dataset.ink=k;
   if(a==='ink'){state.cardStyle=+k;persist()}
  }
  if(a==='tour'){tour=null;choose(show?.selected||'ellis')}
  if(a==='next'||a==='back'){
   if(tour.step===6){closeModal();return}
   if(tour.step===4)tour.rating=Object.fromEntries([...$('.walk').querySelectorAll('select')].map(s=>[s.name,s.value]));
   tour.step+=a==='next'?1:-1;
   if(show&&tour.step===6){
    show.complete(state,tour);
    activeConversation=tour.school.id;
    persist()
   }
   walk();
  }
  if(a==='unit')focusUnit(+k);
  if(a==='tab'){select(b);$('.try-screen').innerHTML=demo(+k)}
  if(a==='map'||a==='region-school'){
   if(a==='map')mapOpen=!!+k;
   else collegeRegion=collegeRegion===k?'':k;
   $('#school-results').innerHTML=schoolResults();
   const target=$('[data-kit="'+a+'"][data-key="'+k+'"][aria-pressed]')||$('.map-line button');
   target?.focus({preventScroll:true});
  }
  if(a==='region-sample'){
   select(b);
   const sample=schools.filter(s=>s.state===k);
   $('#sample-schools').textContent=sample.slice(0,3).map(s=>s.name).join(' · ')+(sample.length>3?' + '+(sample.length-3)+' more':'');
   const link=$('#sample-schools').nextElementSibling;
   link.dataset.kit='view-state';link.dataset.key=k;
   link.firstChild.data='Explore '+region[k][2]+' colleges ';
  }
  if(a==='view-state'){
   collegeRegion=k;mapOpen=true;
  }
  if(a==='region-coach')go('coach-search?region='+k+'&sport='+encodeURIComponent(b.closest('.territory').dataset.sport));
  if(a==='schedule')document.querySelector('[data-studio="school-detail"][data-id="'+CSS.escape(k)+'"]')?.click();
  if(a==='next-event'){
   const node=$('.time-line .next-event')||$('.time-line li:last-child');
   node?.scrollIntoView({block:'nearest',inline:'center',behavior:motion()?'smooth':'instant'});
   node?.querySelector('button')?.focus({preventScroll:true});
  }
 });
 let last='';
 function mount(preserve){
  focusUnit(unit);
  const route=currentRoute();
  if(route!==last&&!preserve&&motion()&&last&&$('.app-main')){
   $('.app-main').animate([{opacity:.55,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:190,easing:'cubic-bezier(.22,1,.36,1)'});
   for(const el of document.querySelectorAll('.st-metric strong,.rw-metric strong,.kit-progress strong')){
    const original=el.textContent;
    if(!/^\d+%?$/.test(original))continue;
    const num=parseInt(original,10),start=performance.now();
    function tick(t){
     if(!el.isConnected)return;
     const u=Math.min(1,(t-start)/380);
     el.textContent=Math.round(num*(1-(1-u)**3))+(original.endsWith('%')?'%':'');
     if(u<1)requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   }
  }
  last=route;
  for(const el of document.querySelectorAll('.tl-roles a,.tl-nav [data-kit=tour],.tl-tools .tl-action')){
   el.onpointermove=e=>{
    if(e.pointerType!=='mouse'||!motion())return;
    const box=el.getBoundingClientRect();
    el.style.translate=(e.clientX-box.left-box.width/2)*.055+'px '+(e.clientY-box.top-box.height/2)*.1+'px';
   };
   el.onpointerleave=()=>el.style.translate='';
  }
  if($('.time-line .next-event')){
   const line=$('.time-line');line.scrollLeft=$('.next-event').offsetLeft-25
  }
 }
 $('#modal').addEventListener('close',()=>{stopFilm?.();stopFilm=null;tour=null});
 return {clearMap(){collegeRegion=''},season,metrics,record,collegeResults,coachMap,timeline,formation,report,comparison,reel,showcase,mount};
})();
