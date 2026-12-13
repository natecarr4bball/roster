/* Roster's visual identity, highlight player and private, local player-card export. */
'use strict';
const showcaseViews={profile,dashboard,render};
paths.share=paths.download;
paths.arrow='M5 12h14m-6-6 6 6-6 6';
paths.info='M12 11v6M12 7v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0';
function isSampleAthlete(p){return !p.photo&&p.name==='Jordan Ellis'&&p.sport==='Soccer'&&String(p.jersey)==='23';}
function athletePhoto(p){return p.photo||(isSampleAthlete(p)?'./jersey-mark.svg':'');}
function highlightKey(h){return h?`${h.type}|${h.url||h.title}`:'';}
function featuredHighlightIndex(){const i=state.highlights.findIndex(h=>highlightKey(h)===state.featuredHighlight);return i<0?0:i;}
function highlightSource(value){
  let u;try{u=new URL(value);}catch{return null;}
  if(u.protocol!=='https:'||u.username||u.password)return null;
  const host=u.hostname.toLowerCase(),parts=u.pathname.split('/').filter(Boolean);
  let id='';
  if(host==='youtu.be')id=parts[0]||'';
  if(['youtube.com','www.youtube.com','m.youtube.com'].includes(host))id=u.searchParams.get('v')||(['shorts','embed'].includes(parts[0])?parts[1]:'')||'';
  if(/^[A-Za-z0-9_-]{11}$/.test(id))return {kind:'youtube',url:u.href,embed:`https://www.youtube-nocookie.com/embed/${id}`,poster:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`};
  if(['vimeo.com','www.vimeo.com'].includes(host)&&/^\d+$/.test(parts[0]||'')&&parts.length===1)return {kind:'vimeo',url:u.href,embed:`https://player.vimeo.com/video/${parts[0]}`};
  if(/\.(mp4|webm)$/i.test(u.pathname))return {kind:'video',url:u.href};
  return {kind:'link',url:u.href};
}
function highlightTile(h,i,editable){
  const source=highlightSource(h.url),featured=i===featuredHighlightIndex(),poster=h.type==='sample'?'./field-play.svg':null;
  return `<article class="reel-card ${featured?'featured':''}"><button class="reel-poster" data-action="play-highlight" data-index="${i}" aria-label="${h.type==='sample'?'Preview sample':'Watch'}: ${esc(h.title)}">${poster?`<img src="${esc(poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<span class="reel-grid" aria-hidden="true"></span>'}<span class="reel-label">${featured?'Featured / ':''}${h.type==='sample'?'Sample animation':source?.kind==='link'?'External video':'Highlight'}</span><span class="reel-play">${icon('play',24)}</span><span class="reel-title">${esc(h.title)}</span></button>${editable?`<div class="reel-controls"><button class="text-btn small" data-action="feature-highlight" data-index="${i}" aria-pressed="${featured}" aria-label="Feature ${esc(h.title)}">${featured?'★ Featured':'☆ Make featured'}</button><button class="text-btn small" data-action="remove-highlight" data-index="${i}" aria-label="Remove ${esc(h.title)}">Remove</button></div>`:''}</article>`;
}
function highlightGallery(editable=true){const featured=featuredHighlightIndex();return `<div class="reel-gallery">${state.highlights.map((h,i)=>({h,i})).sort((a,b)=>Number(b.i===featured)-Number(a.i===featured)).map(({h,i})=>highlightTile(h,i,editable)).join('')||'<div class="reel-empty"><h3>Your game belongs here.</h3><p>Add a video link to build your highlight reel.</p></div>'}</div>`;}
function openHighlight(index){
  const h=state.highlights[index];if(!h)return;const source=highlightSource(h.url);
  let player='';
  if(h.type==='sample')player=`<div class="sample-reel"><img src="./field-play.svg" alt="Original illustrative passing diagram"><span>Tactical diagram · drill animation below</span></div><div class="demo-pitch"><span class="ball"></span>${[[15,70],[39,28],[65,74],[88,44]].map(([x,y])=>`<span class="player-dot" style="left:${x}%;top:${y}%"></span>`).join('')}</div><p class="modal-note">This is an illustrated sample, not athlete footage. Add a YouTube, Vimeo or direct video link to show your own game.</p>`;
  else if(source)player=`${source.embed?`<iframe class="reel-player" src="${esc(source.embed)}" title="${esc(h.title)}" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:source.kind==='video'?`<video class="reel-player" controls playsinline preload="metadata" src="${esc(source.url)}"></video>`:'<div class="external-player">'+icon('play',40)+'<p>This provider opens in its own player.</p></div>'}<p class="modal-note">External playback contacts the video provider. ${source.kind==='link'?'Watch on the original video website.':'If playback is unavailable, open the original video.'}</p><a class="btn light" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">Open original video ${icon('arrow',16)}</a>`;
  else{toast('This video link is unavailable. Add a new HTTPS link.');return;}
  modal(esc(h.title),`<div class="highlight-viewer">${player}</div>`);
}
athleteCard=function(compact=false){
  const p=profileForView(),photo=athletePhoto(p),index=featuredHighlightIndex();
  return `<article class="athlete-ticket player-card ${compact?'compact':''}" data-tilt aria-label="${esc(p.name)} athlete card"><div class="ticket-top"><span>ROSTER <b>/</b> NEXT UP</span><span>CLASS OF ${esc(p.year)}</span></div><div class="ticket-portrait${isSampleAthlete(p)?' tl-sample-jersey':''}">${photo?`<img src="${esc(photo)}" alt="${isSampleAthlete(p)?'Fictional jersey illustration':esc(p.name)+' profile photo'}">`:athleteArt()}<span class="jersey-stamp" aria-label="Jersey number ${esc(p.jersey)}">${esc(p.jersey)}</span><span class="ticket-sample">${isSampleAthlete(p)?'Fictional jersey illustration':p.photo?'Athlete photo':'Add your photo'}</span></div><div class="ticket-details"><p class="player-position">${esc(p.sport)} / ${esc(p.position)||'Your position'}</p><h2>${esc(p.name)||'Your name'}</h2><div class="ticket-stats"><div><strong>${esc(p.gpa)||'—'}</strong><span>GPA</span></div><div><strong>${esc(p.year)}</strong><span>Class</span></div><div><strong>#${esc(p.jersey)||'—'}</strong><span>Jersey</span></div></div><p class="stat-line">${esc(p.statLine)||'Your season. Your numbers.'}</p><button class="btn block ticket-play" data-action="${state.highlights.length?'play-highlight':'card-add-highlight'}" data-index="${index}">${icon('play',17)} ${state.highlights.length?'Watch featured highlight':'Add a highlight'}</button></div></article>`;
};
athleteSummary=function(){
  const p=state.profile,photo=athletePhoto(p);
  return `<section class="athlete-summary stadium-header" aria-label="Athlete summary"><div class="stadium-copy"><span class="stadium-eyebrow">ROSTER / NEXT UP</span><h2>${esc(p.name)||'Your next chapter'}</h2><p>${esc(p.sport)} · ${esc(p.position)||'Athlete'} · Class of ${esc(p.year)}</p><div class="stadium-actions"><a class="btn" href="#profile">Edit player card</a><button class="btn stadium-secondary" data-action="export-card">${icon('share',16)} Get player card</button></div></div><div class="stadium-portrait${isSampleAthlete(p)?' tl-sample-jersey':''}">${photo?`<img src="${esc(photo)}" alt="${isSampleAthlete(p)?'Fictional jersey illustration':esc(p.name)}">`:athleteArt()}<span aria-hidden="true">${esc(p.jersey)}</span>${isSampleAthlete(p)?'<small>Sample athlete</small>':''}</div></section>`;
};
dashboard=function(){
  let html=showcaseViews.dashboard();
  const i=featuredHighlightIndex(),h=state.highlights[i];
  if(h)html+=`<section class="dashboard-reel"><div><div class="app-kicker">Let your game speak</div><h2>Your spotlight.</h2><p>Your featured highlight is the first clip on your player card.</p><a class="text-btn" href="#profile">Manage highlights ${icon('arrow',16)}</a></div>${highlightTile(h,i,false)}</section>`;
  return html;
};
profile=function(){
  let html=showcaseViews.profile();
  html=html.replace(/<div class="editor-summary">[\s\S]*?<\/div>/,athleteCard()+`<button class="btn light block export-card-button" data-action="export-card">${icon('share',17)} Download player card</button>`);
  html=html.replace(/<div class="highlight-list">[\s\S]*?<\/div><p class="small muted" style="margin-top:15px">/,highlightGallery()+'<p class="small muted" style="margin-top:15px">');
  html=html.replace(/<div class="coach-highlights">[\s\S]*?<\/div>/,highlightGallery(false));
  if(state.profileView==='coach')html=html.replace('</article></div>','</article><button class="btn light block export-card-button" data-action="export-card">Download player card</button></div>');
  return html.replace('Choose a demo photo','Choose your player photo').replace('Use the illustration instead','Remove uploaded photo');
};
function schoolMatches(s,p=state.profile){
  const normalize=value=>String(value||'').trim().toLowerCase();
  return {sport:s.sports.some(x=>normalize(x)===normalize(p.sport)),major:!!normalize(p.major)&&s.major.split(',').some(x=>normalize(x)===normalize(p.major))};
}
collegeCard=function(s){
  const matches=schoolMatches(s);
  return `<article class="college-card visual-college"><div class="campus-cover tl-program-cover" style="--program-ink:${s.ink};--program-bg:${s.color}"><span class="tl-program-mark" aria-hidden="true">${esc(s.initials)}</span><span class="division-flag">${esc(s.division)}</span><small>Fictional program / ${esc(s.state)}</small>${saveButton(s)}</div><div class="college-body"><div class="college-identity">${crest(s)}<span>FICTIONAL SCHOOL</span></div><h3>${s.name}</h3><p class="location">${s.city}, ${s.state}</p><div class="match-signals" aria-label="Matches to your saved profile"><span class="${matches.sport?'match-positive':''}">${icon(matches.sport?'check':'info',14)} ${matches.sport?'Your sport listed':'Your sport not listed'}</span>${matches.major?`<span class="match-positive">${icon('check',14)} Your major listed</span>`:''}</div><div class="sports">${s.sports.join(' · ')}</div><div class="college-facts"><span>${s.size}</span><span>${s.state}</span></div><button class="btn light block" data-action="college-detail" data-id="${s.id}">Explore school ${icon('arrow',15)}</button><button class="compare-pick ${state.compare.includes(s.id)?'selected':''}" data-action="compare-pick" data-id="${s.id}" aria-pressed="${state.compare.includes(s.id)}">${icon(state.compare.includes(s.id)?'check':'plus',16)} ${state.compare.includes(s.id)?'Selected for comparison':'Compare school'}</button></div></article>`;
};
// Use explicit fields: private notes, messages and recruiting activity never enter exports.
function playerCardData(){const p=profileForView();return Object.fromEntries(['name','sport','position','year','gpa','jersey','statLine','photo'].map(k=>[k,String(p[k]||'')]));}
async function createPlayerCard(p){
  if(document.fonts)await document.fonts.load('700 96px "Roster Display"');
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext('2d');if(!c)throw new Error('Canvas unavailable');
  c.fillStyle='#080f1e';c.fillRect(0,0,1080,1350);
  const photo=athletePhoto(p);
  if(photo){const img=new Image();img.src=photo;await img.decode();const scale=p.photo?Math.max(1080/img.width,900/img.height):Math.min(820/img.width,740/img.height);c.drawImage(img,(1080-img.width*scale)/2,p.photo?100:145,img.width*scale,img.height*scale);}
  else{c.strokeStyle='#244d89';c.lineWidth=3;c.strokeRect(90,160,900,700);c.beginPath();c.arc(540,510,220,0,Math.PI*2);c.stroke();c.fillStyle='#87b5ff';c.font='700 250px "Roster Display", sans-serif';c.textAlign='center';c.fillText(initials(p.name),540,590);c.textAlign='left';}
  const fade=c.createLinearGradient(0,500,0,1000);fade.addColorStop(0,'#080f1e00');fade.addColorStop(1,'#080f1e');c.fillStyle=fade;c.fillRect(0,500,1080,850);
  c.fillStyle='#266bff';c.fillRect(0,0,1080,12);c.fillStyle='#080f1e';c.fillRect(0,12,1080,94);
  c.fillStyle='#fff';c.font='700 30px Arial';c.fillText('ROSTER / NEXT UP',60,71);c.textAlign='right';c.fillStyle='#a9c9ff';c.fillText('CLASS OF '+p.year,1020,71);
  c.font='700 240px "Roster Display", sans-serif';c.fillStyle='#ffffffbd';c.fillText(p.jersey||'—',1020,350);c.textAlign='left';
  function fit(text,y,size,color,max=960){c.fillStyle=color;c.font=`700 ${size}px "Roster Display", sans-serif`;while(c.measureText(text).width>max&&size>20){size--;c.font=`700 ${size}px "Roster Display", sans-serif`;}c.fillText(text,60,y);}
  fit((p.sport+' / '+(p.position||'ATHLETE')).toUpperCase(),855,34,'#9ec1ff');
  fit(p.name.toUpperCase(),973,110,'#fff');
  c.fillStyle='#263955';c.fillRect(60,1010,960,2);
  [['GPA',p.gpa||'—'],['CLASS',p.year],['JERSEY','#'+(p.jersey||'—')]].forEach(([label,value],i)=>{c.fillStyle='#fff';c.font='700 66px "Roster Display", sans-serif';c.fillText(value,60+i*330,1092);c.font='700 21px Arial';c.fillStyle='#a6b8d0';c.fillText(label,60+i*330,1128);});
  fit(p.statLine||'YOUR GAME. YOUR NEXT CHAPTER.',1200,34,'#d5e3fa');
  c.fillStyle='#286bfa';c.fillRect(60,1251,58,6);c.font='700 21px Arial';c.fillStyle='#a6b8d0';c.fillText(isSampleAthlete(p)?'SAMPLE ATHLETE · ORIGINAL JERSEY STUDY':'MADE WITH ROSTER',140,1261);
  return canvas;
}
let exportObjectURL='',exportGeneration=0;
function releaseCardExport(){exportGeneration++;if(exportObjectURL){URL.revokeObjectURL(exportObjectURL);exportObjectURL='';}}
async function previewPlayerCard(){
  releaseCardExport();const generation=exportGeneration,p=playerCardData();
  modal('Your player card',`<p>${state.profileDraft&&currentRoute()==='profile'?'This card includes the unsaved edits shown in your profile.':'Made from your saved athlete profile.'}</p><div id="card-export-preview" class="card-export-preview" role="status">Building your card…</div>`);
  try{const canvas=await createPlayerCard(p),blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(generation!==exportGeneration||!$('#modal').open)return;if(!blob)throw new Error('Image unavailable');exportObjectURL=URL.createObjectURL(blob);const name=(p.name||'athlete').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,60)||'athlete';$('#card-export-preview').innerHTML=`<img src="${exportObjectURL}" alt="Player card for ${esc(p.name)}"><a class="btn block" href="${exportObjectURL}" download="${name}-roster-card.png">Download PNG · 1080 × 1350</a><p class="small muted">Ready for your next post. Only the profile details shown in this image are included.</p>`;}
  catch{if(generation===exportGeneration&&$('#card-export-preview'))$('#card-export-preview').innerHTML='<p>Your card could not be created. Check that your photo loads, then try again.</p><button class="btn" data-action="export-card">Try again</button>';}
}
// A transition into completion gets one small celebration, never on initial load.
function setupComplete(){return steps().every(s=>s.done);}
let wasSetupComplete=null,completionUntil=0;
render=function(preserveScroll=false){showcaseViews.render(preserveScroll);const complete=setupComplete();if(complete&&wasSetupComplete===false){completionUntil=Date.now()+4000;toast('Setup complete. Your next chapter starts here.');$('.next-move')?.classList.add('celebrate');}wasSetupComplete=complete;};
const plainToast=toast;
toast=function(message){$('#toast').classList.remove('milestone');const celebrating=Date.now()<completionUntil;plainToast(message+(celebrating&&!message.startsWith('Setup complete.')?' Setup complete!':''));if(celebrating)$('#toast').classList.add('milestone');};
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;if(b.dataset.action==='feature-highlight'){const i=Number(b.dataset.index),h=state.highlights[i];if(!h)return;state.featuredHighlight=highlightKey(h);persist();render(true);document.querySelector(`[data-action="feature-highlight"][data-index="${i}"]`)?.focus({preventScroll:true});toast('Featured highlight updated.');}if(b.dataset.action==='export-card')previewPlayerCard();});
// Editorial sports identity: a campaign homepage with an organized recruiting workspace.
landing=rosterLanding;
// Remove embedded players on close so audio cannot continue behind the dialog.
$('#modal').addEventListener('close',()=>{releaseCardExport();$('#modal-content').innerHTML='';});
render(true);
