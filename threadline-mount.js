/* Mount once, after the athlete, recruiting and Studio views have registered. */
'use strict';
(function(){
 // A CDN can return a successful but empty stylesheet. Retry once at a fresh URL.
 if(location.protocol!=='file:'){
  for(const link of document.querySelectorAll('link[rel=stylesheet][href^="./"]')){
   if(!link.sheet?.cssRules.length)link.href+='&retry=1';
  }
 }
 if(show){
  show.diagram=Threadline.diagram;
  show.assessment=id=>state.studio?.assessments[id];
  state=show.start(state,normalizeDemoState,schools,RosterWorkspaceCore.recruits,icon);
  billing=state.billing;activeConversation=state.saved[0];persist()
 }
 const previous=render,phone=matchMedia('(max-width:700px)');
 let filtersOpen=false;
 function filters(){
  const box=$('#rw-search')?.closest('.rw-filter');
  if(!box)return;
  const d=box.querySelector('details');
  if(d&&!phone.matches){d.replaceWith(...d.querySelector('.tl-filter-grid').children);return}
  if(!phone.matches||d)return;
  const panel=document.createElement('details'),grid=document.createElement('div');
  panel.className='tl-advanced';grid.className='tl-filter-grid';
  panel.innerHTML='<summary>Filters &amp; sort</summary>';
  panel.open=filtersOpen;
  for(const child of [...box.children])if(!child.classList.contains('rw-search'))grid.append(child);
  panel.append(grid);box.append(panel);
  panel.ontoggle=()=>{filtersOpen=panel.open};
 }
 phone.addEventListener('change',filters);
 render=function(preserve=false){
  previous(preserve);
  show?.update(currentRoute());
  Threadline.afterRender();
  const shortcuts=$('.st-mobile-shortcuts'),head=$('.kit-row')||$('.rw-heading');
  if(shortcuts&&head)head.after(shortcuts);
  const tab=$('.rw-tabs a[aria-current]');
  if(tab)tab.parentNode.scrollLeft=Math.max(0,tab.offsetLeft-tab.parentNode.offsetLeft-95);
  filters();Playbook.mount(preserve);
 };
 athleteArt=()=>'<span class="kit-initials">'+esc(initials(profileForView().name))+'</span>';
 render(false);
})();
