/* Interactive classroom features. All sample activity stays in this browser. */
'use strict';
const stages=['Interested','Contacted','Talking','Visit planned'];
const baselineViews={colleges,render};
let journeyLayout=matchMedia('(max-width:800px)').matches?'list':'board';
let comparePickerOpen=false;

function prepareExperience(){
  state.journey=state.journey&&typeof state.journey==='object'?state.journey:{};
  state.journeyTasks=state.journeyTasks&&typeof state.journeyTasks==='object'?state.journeyTasks:{};
  state.messageDrafts=state.messageDrafts&&typeof state.messageDrafts==='object'?state.messageDrafts:{};
  state.notes=state.notes&&typeof state.notes==='object'?state.notes:{};
  state.compare=Array.isArray(state.compare)?[...new Set(state.compare)].filter(id=>schools.some(s=>s.id===id)).slice(0,3):[];
  state.profile.jersey=String(state.profile.jersey??'23').slice(0,3);
  state.profile.statLine=String(state.profile.statLine??(state.profile.sport==='Soccer'?'18 games · 6 goals · 9 assists':'')).slice(0,100);
  if(!/^data:image\/(jpeg|png|webp);base64,/.test(state.profile.photo||''))state.profile.photo='';
  state.profileView=state.profileView==='coach'?'coach':'athlete';
  state.saved.forEach(id=>{if(!stages.includes(state.journey[id]))state.journey[id]='Interested';});
}
let athleteArt, athleteCard;
// Profile drafts remain separate from the explicitly saved athlete profile.
const profileFields=['name','sport','position','year','school','city','gpa','major','bio','jersey','statLine'];
function profileForView(){
  if(currentRoute()!=='profile'||!state.profileDraft)return state.profile;
  return {...state.profile,...Object.fromEntries(profileFields.filter(k=>typeof state.profileDraft[k]==='string').map(k=>[k,state.profileDraft[k]]))};
}
function profileSaveStatus(){return state.profileDraft?(storageAvailable?'Unsaved profile changes · draft kept in this browser.':'Unsaved profile changes · kept for this visit only.'):(storageAvailable?'Profile saved in this browser.':'Profile kept for this visit only.');}
function retainProfileDraft(){
  const form=$('#profile-form');if(!form)return;
  const data=Object.fromEntries(new FormData(form));
  if(profileFields.some(k=>String(data[k]??'')!==String(state.profile[k]??'')))state.profileDraft=data;
  else delete state.profileDraft;
  persist();
  document.querySelectorAll('[data-profile-status]').forEach(el=>el.textContent=profileSaveStatus());
  if($('#profile-save-status'))$('#profile-save-status').textContent=profileSaveStatus();
}
let athleteSummary;
function steps(){
  const list=[{title:'Build your athlete profile',detail:'Sport, position, grades and your story.',done:profilePercent()===100,route:'profile',label:'Edit profile'},
  {title:'Add your highlights',detail:'Add a video link to show your game.',done:state.highlights.some(h=>h.type==='link'||show&&h.type==='sample'),route:'profile',label:'Add a link'}];
  if(can('starter'))list.push({title:'Save three colleges',detail:`${Math.min(state.saved.length,3)} of 3 on your list.`,done:state.saved.length>=3,route:'colleges',label:'Find colleges'},
    {title:'Draft a coach message',detail:'Use an introduction template to get started.',done:Object.values(state.messages).some(v=>Array.isArray(v)&&v.length>0),route:'messages',label:'Write a draft'});
  return list.sort((a,b)=>Number(a.done)-Number(b.done));
}
function nextMove(){const list=steps();return `<section class="panel next-move"><div class="panel-header"><div><div class="app-kicker">One step at a time</div><h2>Recruiting checklist</h2></div></div><div class="panel-content">${list.map(s=>`<div class="move-step ${s.done?'complete':''}"><span class="step-check" aria-hidden="true">${icon(s.done?'check':'clock',18)}</span><div><strong>${s.title}</strong><p>${esc(s.detail)}</p></div><a href="#${s.route}" aria-label="${s.done?'Review: ':''}${s.label}">${s.done?'Review':s.label}</a></div>`).join('')}${!can('starter')?'<p class="plan-hint">College search and comparison are included in Free. Saved lists, journey tasks, and message drafts start with Starter. <a href="#plans">Compare plans</a></p>':''}</div></section>`;}
function workspaceLinks(active){if(!['colleges','compare'].includes(active))return '';return `<nav class="workspace-links" aria-label="College tools">${[['colleges','Find colleges'],['compare','Compare schools']].map(([r,n])=>`<a href="#${r}" ${r===active?'aria-current="page"':''}>${n}</a>`).join('')}</nav>`;}

function viewSwitch(){return `<div class="view-switch" role="group" aria-label="Profile perspective"><button data-action="profile-view" data-view="athlete" aria-pressed="${state.profileView==='athlete'}">${icon('user',16)} Athlete view</button><button data-action="profile-view" data-view="coach" aria-pressed="${state.profileView==='coach'}">${icon('cap',16)} Coach view</button></div>`;}


dashboard=function(){return `<div class="dashboard-focus">${nextMove()}<section class="panel"><div class="panel-header"><h2>Upcoming follow-ups</h2></div><div class="panel-content">${upcomingTasks()}</div></section></div><div class="content-grid"><section class="panel"><div class="panel-header"><h2>Your college shortlist</h2><a class="text-btn small" href="#compare">Compare schools</a></div><div class="panel-content">${!can('starter')?'<p>Explore colleges and compare your favorites for free.</p><p class="plan-hint">Saving a shortlist requires Starter.</p><a class="btn light" href="#colleges">Find colleges</a>':state.saved.length?state.saved.slice(0,3).map(id=>schoolLine(schools.find(s=>s.id===id))).join(''):'<p class="muted">Find a college and save it to start your shortlist.</p><a class="btn light" href="#colleges">Find colleges</a>'}</div></section><section class="panel"><div class="panel-header"><h2>More recruiting tools</h2><span class="tag accent">${state.plan} demo</span></div><div class="panel-content"><p class="muted">${state.reminder?`Next up: <strong>${esc(state.reminder.title)}</strong> · ${formatDate(state.reminder.date)}`:can('pro')?'Explore sample insights or add a general reminder.':'Pro includes sample profile insights and general dashboard reminders.'}</p><div class="actions direction-actions">${can('pro')?'<button class="btn light" data-action="insights">Profile insights</button><button class="btn light" data-action="reminder">Set reminder</button>':'<a class="btn light" href="#plans">Explore Pro features</a>'}${state.plan==='Elite'?'<button class="btn" data-action="elite-review">Request a review</button>':''}</div></div></section></div>`;};

previewProfile=function(){state.profileView='coach';persist();go('profile');};
colleges=function(){return workspaceLinks('colleges')+(!can('starter')?'<div class="info-banner">Search and compare colleges for free. Saving schools and drafting messages require Starter. <a href="#plans">Compare plans</a></div>':'')+baselineViews.colleges()+compareTray();};
function compareTray(){if(!state.compare.length)return '';return `<div class="compare-tray" aria-label="Comparison selection"><div><strong>${state.compare.length} / 3 schools selected</strong><p>${state.compare.length===1?'Choose one more school to compare.':state.compare.map(id=>schools.find(s=>s.id===id).initials).join(' · ')}</p></div>${state.compare.length>=2?'<a href="#compare" class="btn light">Compare schools</a>':'<button class="btn light" disabled>Choose 2 schools</button>'}</div>`;}
function comparePage(){const selected=state.compare.map(id=>schools.find(s=>s.id===id));return pageHead('Colleges / comparison','Your schools. Side by side.','Compare up to three schools. Your notes stay private.')+workspaceLinks('compare')+`<details class="compare-picker" ${selected.length<2||comparePickerOpen?'open':''}><summary>${selected.length?`${selected.length} schools selected · Change schools`:'Choose schools to compare'}</summary><div class="comparison-choices" role="group" aria-label="Choose schools to compare">${schools.map(s=>`<button data-action="compare-pick" data-id="${s.id}" aria-pressed="${state.compare.includes(s.id)}" class="school-chip ${state.compare.includes(s.id)?'selected':''}">${icon(state.compare.includes(s.id)?'check':'plus',16)} ${s.name}</button>`).join('')}</div></details>${selected.length<2?`<section class="panel compare-empty"><span class="experience-icon">${icon('cap',30)}</span><h2>Start with two schools.</h2><p>Select ${selected.length?'one more school':'two or three schools'} above to see the differences.</p>${!selected.length?'<button class="btn" data-action="compare-saved">'+(state.saved.length>=2?'Compare my saved schools':'Try a sample comparison')+'</button>':''}</section>`:`<p class="comparison-cue">Swipe sideways or use the arrow keys in the table to see every school. School names and row labels stay visible.</p><div class="compare-scroll" tabindex="0" role="region" aria-label="College comparison table; scroll horizontally and vertically"><table class="school-comparison"><caption>Fictional schools · Notes are private to this browser.</caption><thead><tr><th scope="col">What matters</th>${selected.map(s=>`<th scope="col"><h2>${s.name}</h2><button class="text-btn" data-action="compare-pick" data-id="${s.id}" aria-label="Remove ${s.name} from comparison">Remove</button></th>`).join('')}</tr></thead><tbody>${[['Location',s=>`${s.city}, ${s.state}`],['Division',s=>s.division],['Majors',s=>s.major],['Campus size',s=>s.size],['Sports',s=>s.sports.join(', ')],['Your sport',s=>s.sports.includes(state.profile.sport)?`${state.profile.sport} listed`:`${state.profile.sport} not listed`]].map(([label,get])=>`<tr><th scope="row">${label}</th>${selected.map(s=>`<td>${esc(get(s))}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">My private notes</th>${selected.map(s=>`<td><label class="sr-only" for="note-${s.id}">Notes for ${s.name}</label><textarea id="note-${s.id}" data-school-note="${s.id}" maxlength="400" placeholder="What stands out to you?">${esc(state.notes[s.id]||'')}</textarea><small class="note-status" aria-live="polite">${storageAvailable?'Saved in this browser':'Kept for this visit only'}</small></td>`).join('')}</tr><tr><th scope="row">Next step</th>${selected.map(s=>`<td><button class="btn light" data-action="college-detail" data-id="${s.id}">Explore school</button></td>`).join('')}</tr></tbody></table></div>`}`;}

function formatDate(value){if(!value)return 'No date set';const date=new Date(value.length===10?value+'T12:00:00':value);return Number.isNaN(date.getTime())?'No date set':date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});}
function touchSchool(id,activity){state.journeyTasks??={};state.journeyTasks[id]={...state.journeyTasks[id],lastActivity:new Date().toISOString(),activity};}
function upcomingTasks(){
  if(!can('starter'))return '<p>School follow-ups and journey tracking start with Starter.</p><a class="btn light" href="#plans">Compare plans</a>';
  const tasks=state.saved.filter(id=>state.journeyTasks[id]?.action).sort((a,b)=>(state.journeyTasks[a].due||'9999').localeCompare(state.journeyTasks[b].due||'9999'));
  return (tasks.length?tasks.slice(0,3).map(id=>{const s=schools.find(s=>s.id===id),t=state.journeyTasks[id];return `<div class="follow-up"><strong>${esc(t.action)}</strong><p>${s.name} · ${formatDate(t.due)}</p><button class="text-btn" data-action="journey-task" data-id="${id}">Edit follow-up</button></div>`;}).join(''):'<p>Give each school a next action and a date so you know what comes next.</p>')+'<a class="btn light" href="#journey">Open journey</a>';
}
function journeySchool(s){const t=state.journeyTasks[s.id]||{},today=new Date();today.setHours(0,0,0,0);const overdue=t.due&&new Date(t.due+'T12:00:00')<today;return `<article class="journey-school" draggable="${journeyLayout==='board'}" data-drag-school="${s.id}"><div class="journey-school-title">${crest(s)}<div><h3>${s.name}</h3><p>${s.city}, ${s.state} · ${s.division}</p></div></div><label class="field">Stage<select data-stage-school="${s.id}" aria-label="Stage for ${s.name}">${stages.map(x=>`<option ${x===state.journey[s.id]?'selected':''}>${x}</option>`).join('')}</select></label><div class="school-task"><strong>${esc(t.action)||'No next action yet'}</strong><p class="${overdue?'overdue':''}">${overdue?'Overdue · ':''}${formatDate(t.due)}</p><small>Last activity: ${t.lastActivity?`${esc(t.activity||'Updated')} · ${formatDate(t.lastActivity)}`:'None recorded yet'}</small></div><div class="journey-actions"><button class="text-btn" data-action="journey-task" data-id="${s.id}">${t.action?'Edit follow-up':'Add follow-up'}</button><button class="text-btn" data-action="journey-note" data-id="${s.id}">${state.notes[s.id]?'Edit note':'Add note'}</button><button class="text-btn" data-action="contact-coach" data-id="${s.id}">Draft message</button></div>${state.notes[s.id]?`<p class="journey-note">${esc(state.notes[s.id])}</p>`:''}</article>`;}
function journeyPage(){return pageHead('Your recruiting journey','Recruiting journey.','Track your progress, follow-ups, and private notes.',`<a href="#colleges" class="btn light">${icon('plus',17)} Add schools</a>`)+(!can('starter')?`<section class="gate"><div><h2>Journey tracking starts with Starter.</h2><p>Saved schools, follow-up dates, and message drafts are included. College search and comparison are free.</p></div><a href="#plans" class="btn">Compare plans</a></section>`:`${Playbook.timeline()}<div class="journey-summary"><span>${state.saved.length} schools in your journey</span><div class="view-switch" role="group" aria-label="Journey layout">${['list','board'].map(v=>`<button data-action="journey-layout" data-layout="${v}" aria-pressed="${journeyLayout===v}">${v==='list'?'List view':'Board view'}</button>`).join('')}</div></div>${!state.saved.length?'<section class="panel compare-empty"><h2>Start with a school.</h2><p>Save a college, then add your first follow-up.</p><a class="btn" href="#colleges">Find colleges</a></section>':`<div class="journey-board ${journeyLayout==='list'?'journey-list':''}">${stages.map(stage=>{const list=state.saved.filter(id=>state.journey[id]===stage);return `<section class="journey-column ${!list.length?'empty-stage':''}" data-drop-stage="${stage}" aria-label="${stage}"><div class="journey-column-head"><h2>${stage}</h2><span>${list.length}</span></div><div class="journey-cards">${list.map(id=>journeySchool(schools.find(s=>s.id===id))).join('')||'<div class="stage-empty">No schools here yet.</div>'}</div></section>`;}).join('')}</div>`}<p class="small muted journey-footnote">Change a stage using its menu${journeyLayout==='board'?' or drag a card':''}. These are personal notes: moving a school or saving a draft does not contact a coach or book a visit.</p>`);}

render=function(preserveScroll=false){prepareExperience();const route=currentRoute();if(['compare','journey'].includes(route)){const y=scrollY;$('#root').innerHTML=shell(route,route==='compare'?comparePage():journeyPage());document.title=`${route==='compare'?'Compare schools':'My journey'} · Roster`;scrollTo(0,preserveScroll?y:0);}else baselineViews.render(preserveScroll);};

navItems.splice(2,0,['journey','clock','Journey']);

function refreshSelection(button){const id=button.dataset.id;if(!schools.some(s=>s.id===id))return;const before=state.compare.length;comparePickerOpen=$('.compare-picker')?.open||false;if(state.compare.includes(id))state.compare=state.compare.filter(x=>x!==id);else{if(state.compare.length>=3){toast('Compare up to three schools. Remove one to choose another.');return;}state.compare.push(id);}if(before<2&&state.compare.length>=2)comparePickerOpen=false;persist();render(true);const replacement=[...document.querySelectorAll('[data-action="compare-pick"]')].find(b=>b.dataset.id===id);if($('.compare-picker')&&!$('.compare-picker').open)$('.compare-picker summary')?.focus({preventScroll:true});else replacement?.focus({preventScroll:true});toast(`${state.compare.length} schools selected for comparison.`);}

function moveSchool(id,stage){if(!can('starter')||!state.saved.includes(id)||!stages.includes(stage))return;state.journey[id]=stage;touchSchool(id,'Stage changed to '+stage);persist();render(true);document.querySelector(`[data-stage-school="${id}"]`)?.focus({preventScroll:true});toast(`${schools.find(s=>s.id===id).name} moved to ${stage}.`);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
  if(a==='compare-pick')refreshSelection(b);
  if(a==='compare-saved'){state.compare=state.saved.slice(0,3);if(state.compare.length<2)state.compare=schools.slice(0,3).map(s=>s.id);persist();render(true);}
  if(a==='profile-view'){state.profileView=b.dataset.view==='coach'?'coach':'athlete';persist();render(true);document.querySelector(`[data-view="${state.profileView}"]`)?.focus({preventScroll:true});}
  if(a==='coach-tour'){state.profileView='coach';persist();}
  if(a==='coach-interest')modal('A coach could start here',`<p>In the real service, a verified coach could express interest or start a conversation with the athlete.</p><div class="info-banner">This is only a preview. No interest notification or message has been sent.</div><button class="btn" data-action="close-modal">Back to the profile</button>`);
  if(a==='card-add-highlight'){state.profileView='athlete';persist();go('profile');toast('Use Add link in Highlight links to add a video.');}
  if(a==='remove-photo'){state.profile.photo='';persist();render(true);toast('Player artwork restored.');}
  if(a==='journey-note'){const s=schools.find(s=>s.id===id);if(!s)return;modal('Your notes on '+s.name,`<form id="journey-note-form" data-school="${id}"><label class="field">Private note<textarea name="note" maxlength="400" placeholder="What would you like to ask about?">${esc(state.notes[id]||'')}</textarea></label><p class="small muted">Saved in this browser only. Not visible in the coach preview.</p><button class="btn" type="submit">Save note</button></form>`);}
});
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset.schoolNote)return;state.notes[t.dataset.schoolNote]=t.value.slice(0,400);touchSchool(t.dataset.schoolNote,'Note updated');persist();t.nextElementSibling.textContent=storageAvailable?'Note saved':'Not saved; browser storage unavailable';});
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset.stageSchool)moveSchool(t.dataset.stageSchool,t.value);if(t.id!=='athlete-photo'||!t.files?.[0])return;
  const file=t.files[0];if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){toast('Choose a JPG, PNG or WebP image under 8 MB.');t.value='';return;}
  const owner=state;const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');const ratio=Math.min(1,640/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);if(state!==owner)return;state.profile.photo=canvas.toDataURL('image/jpeg',.82);persist();render(true);toast(storageAvailable?'Demo photo saved in this browser.':'Photo is available for this visit only.');}catch{toast('That image could not be opened. Try another photo.');}finally{URL.revokeObjectURL(url);}
});
document.addEventListener('submit',e=>{if(e.target.id!=='journey-note-form')return;e.preventDefault();const id=e.target.dataset.school;state.notes[id]=String(new FormData(e.target).get('note')||'').trim().slice(0,400);touchSchool(id,'Note updated');persist();closeModal();render(true);toast('Private note saved.');});
let draggedSchool=null;
document.addEventListener('dragstart',e=>{const card=e.target.closest('[data-drag-school]');if(!card)return;draggedSchool=card.dataset.dragSchool;e.dataTransfer.setData('text/plain',draggedSchool);e.dataTransfer.effectAllowed='move';card.classList.add('dragging');});
document.addEventListener('dragover',e=>{const col=e.target.closest('[data-drop-stage]');if(!col||!draggedSchool)return;e.preventDefault();e.dataTransfer.dropEffect='move';col.classList.add('drag-over');});
document.addEventListener('dragleave',e=>{const col=e.target.closest('[data-drop-stage]');if(col&&!col.contains(e.relatedTarget))col.classList.remove('drag-over');});
document.addEventListener('drop',e=>{const col=e.target.closest('[data-drop-stage]');if(!col||!draggedSchool)return;e.preventDefault();moveSchool(draggedSchool,col.dataset.dropStage);draggedSchool=null;});
document.addEventListener('dragend',()=>{draggedSchool=null;document.querySelectorAll('.drag-over,.dragging').forEach(el=>el.classList.remove('drag-over','dragging'));});

function messageTemplates(){return `<div class="message-templates"><label class="field">Start with a template<select id="message-template" ${can('starter')?'':'disabled'}><option value="">Choose a template</option><option value="introduction">Introduction</option><option value="followup">Follow-up</option><option value="visit">Visit question</option></select></label><button type="button" class="btn light" data-action="use-message-template" ${can('starter')?'':'disabled'}>Use template</button></div>`;}
function applyMessageTemplate(kind){
  const s=schools.find(s=>s.id===activeConversation),p=state.profile;if(!s||!can('starter'))return;
  const intro=`Hi ${s.coach},\n\nMy name is ${p.name}, and I’m a ${p.sport} athlete${p.position?' playing '+p.position:''} in the class of ${p.year}${p.school?' at '+p.school:''}.`;
  const drafts={introduction:`${intro}\n\nI’m interested in learning more about ${s.name}${p.major?' and studying '+p.major:''}. What are you looking for in prospective athletes for your program?\n\nThank you,\n${p.name}`,followup:`Hi ${s.coach},\n\nI wanted to follow up on my interest in the ${p.sport} program at ${s.name}. [Add when you last reached out and a recent update.]\n\nIs there any additional information I can share?\n\nThank you,\n${p.name}`,visit:`${intro}\n\nI’m interested in visiting ${s.name}. Are there upcoming campus visits or opportunities to learn more about the ${p.sport} program?\n\nThank you,\n${p.name}`};
  if(!drafts[kind])return;
  state.messageDrafts??={};state.messageDrafts[s.id]=drafts[kind];persist();closeModal();render(true);$('#message-text')?.focus();toast('Template added. Edit the details before saving your draft.');
}
document.addEventListener('input',e=>{
  if(e.target.closest('#profile-form'))retainProfileDraft();
  if(e.target.id==='message-text'){state.messageDrafts??={};state.messageDrafts[activeConversation]=e.target.value;persist();$('#message-draft-status').textContent=storageAvailable?'Unfinished text kept in this browser. Nothing sent.':'Text kept for this visit only. Browser storage unavailable.';}
});
document.addEventListener('change',e=>{if(e.target.closest('#profile-form'))retainProfileDraft();});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
  if(a==='app-menu')modal('Your Roster workspace',`<nav class="workspace-menu" aria-label="More app pages">${navItems.filter(([r])=>['profile','plans','settings'].includes(r)).map(([r,i,n])=>`<a class="btn light" href="#${r}">${icon(i,20)}${n}</a>`).join('')}<a class="btn light" href="#home">Back to website</a></nav>`);
  if(a==='journey-layout'){journeyLayout=b.dataset.layout==='board'?'board':'list';render(true);document.querySelector(`[data-layout="${journeyLayout}"]`)?.focus();}
  if(a==='journey-task'){
    if(!can('starter')||!state.saved.includes(id))return;const t=state.journeyTasks[id]||{},s=schools.find(s=>s.id===id);
    modal('Follow-up for '+esc(s.name),`<form id="journey-task-form" data-school="${id}" class="form-grid"><label class="field full">Next action<input name="action" maxlength="120" required value="${esc(t.action||'')}" placeholder="e.g. Ask about the business program"></label><label class="field full">Due date (optional)<input name="due" type="date" value="${esc(t.due||'')}"></label><p class="small muted field full">This task stays in your journey. No notification is sent.</p><button class="btn" type="submit">Save follow-up</button>${t.action?`<button class="btn light" type="button" data-action="complete-followup" data-id="${id}">Mark complete</button>`:''}</form>`);
  }
  if(a==='complete-followup'&&can('starter')&&state.saved.includes(id)){state.journeyTasks[id]={...state.journeyTasks[id],action:'',due:''};touchSchool(id,'Follow-up completed');persist();closeModal();render(true);toast('Follow-up completed.');}
  if(a==='use-message-template'){
    const kind=$('#message-template')?.value;if(!kind){toast('Choose a template first.');$('#message-template')?.focus();return;}
    if($('#message-text').value.trim())modal('Replace your unfinished text?',`<p>Your current text will be replaced by the selected template.</p><div class="actions"><button class="btn" data-action="confirm-message-template" data-template="${esc(kind)}">Replace text</button><button class="btn light" data-action="close-modal">Keep my text</button></div>`);
    else applyMessageTemplate(kind);
  }
  if(a==='confirm-message-template')applyMessageTemplate(b.dataset.template);
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='journey-task-form')return;e.preventDefault();const id=e.target.dataset.school;if(!can('starter')||!state.saved.includes(id))return;
  const d=new FormData(e.target),action=String(d.get('action')||'').trim();if(!action){toast('Add a next action.');return;}
  state.journeyTasks[id]={...state.journeyTasks[id],action:action.slice(0,120),due:String(d.get('due')||'')};touchSchool(id,'Follow-up updated');persist();closeModal();render(true);toast('Follow-up saved.');
});
