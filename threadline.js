/* No. 23. Curved knit panels, open cuffs and collar, with the lettering sampled
   in fabric coordinates. No remote resources or graphics library required. */
'use strict';
const Threadline=(()=>{
 const {sin,cos,PI,abs,max,min,sqrt,pow}=Math, clamp=x=>max(0,min(1,x));
 let destroy=()=>{}, selected='ellis',assembled=false,stopped=false;
 function stencilMask(){
  // Print two stencilled numbers with a narrow double-stitched keyline.
  const stencil=document.createElement('canvas');
  stencil.width=640;stencil.height=760;
  const pen=stencil.getContext('2d',{willReadFrequently:true});
  pen.fillStyle=pen.strokeStyle='white';
  const digits=['M0 108V48L48 0H205L251 46V179L64 312V351H251V415H0V283L187 149V63H64V108Z','M0 110V48L48 0H205L251 46V177L220 207L251 238V367L203 415H48L0 367V304H64V352H187V238H83V177H187V63H64V110Z'];
  digits.forEach((d,i)=>{
   pen.save();pen.translate(49+291*i,210);const path=new Path2D(d);
   pen.lineWidth=20;pen.stroke(path);pen.lineWidth=11;pen.strokeStyle='black';pen.stroke(path);pen.fill(path);pen.restore();
  });
  pen.font='700 100px "Roster Display", sans-serif';pen.textAlign='center';
  [...'ELLIS'].forEach((c,i)=>{pen.save();pen.translate(320+(i-2)*78,140+4*(i-2)**2);pen.rotate((i-2)*.09);pen.fillText(c,0,0);pen.restore()});
  return pen.getImageData(0,0,640,760).data;
 }
 function weave(mask){
  let seed=23;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pts=[];
  // A front and a back meet along the shoulder. The side seam opens into
  // an armhole, then the sleeve runs out to an elliptical free edge.
  function torso(u,v,face){
   const t=u*PI/2,k=abs(u),n=clamp(k/.23),s=sin(t),c=cos(t),neck=sqrt(1-n*n);
   const top=.02+max(0,k-.23)*.25+neck*(face>0?.122:.32);
   const hem=2.56+.045*sin(7*u+1)+.028*sin(12*u+3*face)-.065*k*k;
   const y=2.56*v+top*(1-v)**6+(hem-2.56)*v**4;
   const a=.84-.097*sin(PI*v*.91)+.048*cos(v*5-.8)+.03*v;
   let x=a*s+.048*sin(v*5+.6)*v;
   const b=.32-.055*sin(PI*v)+.048*sin(v*9+.6);
   const arm=clamp(v/.32);
   const shoulder=.26*neck+(1-neck)*.014;
   let z=face*(shoulder*(1-arm)**2+b*(1-(1-arm)**2)*c+.13*sin(PI*arm)*k*k);
   // Long tension lines run from the shoulder to the underarm. Gravity
   // breaks those into shorter diagonal folds at the floating hem.
   const drape=.026*sin(13*x-1.6*y+.7*sin(3*y))+.016*cos(22*x+2*y)+.009*sin(33*x-y);
   const pleat=sin(24*x+6*sin(1.3*y)-1.7*y)+.49*sin(35*x+4*y);
   z+=face*(drape*c*(.35+v)+(.014+.035*v*v)*pleat*(.24+.76*s*s)*c
     +.031*sin(26*(abs(x)+y*.45)+3*y*y)*k*sin(v*PI)
     +.020*sin(y*22+sin(x*6)+x*4)*v*v);
   return [x,y-1.24,z];
  }
  function sleeve(u,v,side){
   const t=u*PI,face=sin(t)>=0?1:-1,k=(1-cos(t))*.5;
   const [x,y,z]=torso(side,.32*k,face);
   const bend=sin(v*PI),a=cos(t);
   return [x+v*(side*(1.215+.265*a)-x)+side*.05*bend,
    y+v*(.815-.219*a-1.24-y)-bend*.094*(1-k),
    z+v*(.237*sin(t)-z)+.023*bend*sin(t*4+v*3)+.018*v*sin(t*5)];
  }
  function panel(at,n,m,side,arm){
   let prev=[];
   for(let j=0;j<=m;j++){
    const row=[],v=j/m;
    for(let i=0;i<=n;i++){
     const u=i*2/n-1,p=at(u,v,side);row.push(p);
     if(!i||!j)continue;
     const [x,y,z]=p,l=row[i-1],a=prev[i],dx=x-l[0],dy=y-l[1],dz=z-l[2],ex=x-a[0],ey=y-a[1],ez=z-a[2];
     let nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
     const len=(arm?-side:side)/(Math.hypot(nx,ny,nz)||1);
     nx*=len;ny*=len;nz*=len;
     let ink=0,trim=0;
     if(arm){
      if(v>.89&&v<.918||v>.951&&v<.962)ink=.85;
      if(v>.986||v<.02||abs(u)<.022)trim=1;
      if(abs(u)<.105&&abs(u)>.062)trim=.74;
     }else{
      const k=abs(u),collar=k<.246&&v<.033;
      if(collar||j<=2||v>.981||abs(k-.61+.25*v)<.008&&v<.29)trim=1;
      if(collar&&j>=7&&j<=8||j===m-8)ink=.86;
      if(k>.76&&v>.32)trim=(i%5===0?.85:.14);
      const tx=Math.floor(320+u*788),ty=Math.floor((v-.08)*1070);
      if(side>0&&tx>=0&&tx<640&&ty>=0&&ty<760)ink=mask[(ty*640+tx)*4]/255;
      if(side<0&&tx>178&&tx<462&&ty>236&&ty<451)ink=mask[((ty-130)*2*640+320+(320-tx)*2)*4]/255;
     }
     const noise=random(),grain=.36+.77*noise+(i%4===0?.63:0)+(j%9===0?.24:0)+((i+j)%3?.11:0);
     const add=(x,y,z,energy,dust=0)=>pts.push(x,y,z,nx,ny,nz,energy,ink,trim,random(),dust);
     add(x,y,z,grain);
     if(trim&&j%3&&i%4!==1)add(x,y-dy*.42,z+.002,grain*.62);
     if(trim||ink||noise>.95)add(x-dx*.47,y-dy*.47,z-dz*.47,grain*.62);
     if(noise>.92||trim&&random()>.78){
      const d=pow(random(),3)*.44+.012;
      add(x+d*(random()-.5),y+d*(random()-.5),z+d*(random()-.5),random()*1.22,d);
     }
    }
    prev=row;
   }
  }
  for(const side of [1,-1]){panel(torso,222,282,side,false);panel(sleeve,148,82,side,true)}
  return new Float32Array(pts);
 }
 // The runner follows the actual position of the hem, even after rotation.
 let seam;
 // Run the same rasterizer in a dedicated worker on the web and locally
 // when opened directly from disk. Recycle the pixel buffer between frames.
 function renderer(mask){
  const pts=weave(mask);
  let lit,ink;
  const shade=new Uint32Array(256*64);
  for(let i=0;i<256;i++)for(let j=0;j<64;j++){
   const e=i/40,f=j/15;
   shade[i*64+j]=0xff000000|min(255,12+335*(1-Math.exp(-1.38*e-2*f)))<<16|
    min(255,9+e*51+f*195)<<8|min(255,8+e*e*6.8+f*196);
  }
  return function({w,h,t,yaw,drift,tilt,buffer,sway}){
   const pixels=new Uint32Array(buffer?.byteLength===w*h*4?buffer:new ArrayBuffer(w*h*4));
   if(lit?.length!==w*h){lit=new Float32Array(w*h);ink=new Float32Array(w*h)}
   const theta=yaw+.105*sin(drift*.64),cy=cos(theta),sy=sin(theta);
   const pitch=tilt+.024*sin(drift*.93),cp=cos(pitch),sp=sin(pitch);
   const roll=-.062+.016*cos(drift*.71),cr=cos(roll),sr=sin(roll);
   lit.fill(0);ink.fill(0);
   const scale=min(w/3.58,h/3.1),power=(scale/232)**1.65,center=h*.49+sin(drift*1.27)*scale*.025;
   let closest=Infinity;
   for(let i=0;i<pts.length;i+=11){
    let x=pts[i],y=pts[i+1],z=pts[i+2];
    // Cloth low on the hem trails the shoulder when the shirt turns.
    const lag=sway*clamp((y+.82)*.47)**2;
    x-=z*lag;z+=x*lag;
    const nx=pts[i+3]*cy+pts[i+5]*sy,ny=pts[i+4],nz=pts[i+5]*cy-pts[i+3]*sy;
    const normal=nz*cp+ny*sp,dust=pts[i+10],seed=pts[i+9];
    if(normal<-.08&&!dust&&t===1)continue;
    let scatter=0;
    if(t<1){
     scatter=pow(1-clamp(t*1.46-.28*seed-.15*y-.12),3);
     x+=scatter*((seed-.38)*2.2+.4*sin(y*8));y+=scatter*(.4+seed*.95);z+=scatter*sin(x*5+seed*6);
    }
    if(dust){y-=dust*.33*sin(drift+seed*6);x+=dust*.23*cos(drift*2+seed*8)}
    const X=x*cy+z*sy,Z=z*cy-x*sy,Y=y*cp-Z*sp,F=scale*6.7/(6.7-Z*cp-y*sp);
    const px=w*.5+(X*cr-Y*sr)*F,py=center+(Y*cr+X*sr)*F;
    if(px<1||py<1||px>=w-2||py>=h-2)continue;
    if(y>1.21&&!dust&&pts[i+8]){
     const distance=abs(px-w*.48)-py;
     if(distance<closest){closest=distance;seam={x:px/w,y:py/h}}
    }
    const u=px|0,v=py|0,k=u+w*v,dx=px-u,dy=py-v;
    const rim=1-clamp(normal),key=max(0,-nx*.72-ny*.5+nz*.48),
     light=.08+.37*key+1.01*key*key+.68*rim*rim+.08*max(0,nx)+.09*(1-y)+.42*max(0,1-abs(X+.44-y*.16)*4)**2,
     trim=pts[i+8],num=pts[i+7],
     value=pts[i+6]*power*(1-scatter*.82)*(dust?.59:(.35+.65*clamp(2.5*normal))),
     energy=value*(light+1.42*trim)*(1-.71*num),white=dust?0:value*num*(1.8+1.5*light);
    const aa=(1-dx)*(1-dy),ab=dx*(1-dy),ba=(1-dx)*dy,bb=dx*dy;
    lit[k]+=energy*aa;lit[k+1]+=energy*ab;lit[k+w]+=energy*ba;lit[k+w+1]+=energy*bb;
    if(white){ink[k]+=white*aa;ink[k+1]+=white*ab;ink[k+w]+=white*ba;ink[k+w+1]+=white*bb}
   }
   for(let i=0;i<pixels.length;i++)pixels[i]=shade[(min(255,lit[i]*74)|0)*64+(min(63,ink[i]*34)|0)];
   return {buffer:pixels.buffer,w,h,t,hem:seam};
  };
 }
 if(typeof document==='undefined'){
  let render;
  self.onmessage=({data})=>{
   if(data.mask){render=renderer(data.mask);self.postMessage({ready:true});return}
   const result=render(data);
   self.postMessage(result,[result.buffer]);
  };
  return;
 }
 const scriptURL=document.currentScript.src;

 function transfer(){
  if(!motionOK())return;
  const canvas=$('#tl-jersey'),bounds=canvas.getBoundingClientRect(),hero=$('.tl-hero');
  const node=$('#first-touch').getBoundingClientRect(),o=hero.getBoundingClientRect();
  const x=bounds.left+bounds.width*(seam?.x??.5),y=bounds.top+bounds.height*(seam?.y??.87)-o.top;
  const a=node.left+node.width/2,b=node.top+node.height/2-o.top;
  if(b+o.top<0)return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','thread-pass');svg.setAttribute('aria-hidden','true');
  const mobile=innerWidth<=850,edge=mobile?innerWidth-8:x-160;
  svg.innerHTML=Array.from({length:14},(_,i)=>{
   const l=i-7,r=edge+l*(mobile?.8:4);
   const d=mobile?`M${x+l} ${y}C${r} ${y+16} ${r} ${y} ${r} ${y+130}V${b-170}Q${r} ${b+25} ${a} ${b}`:
    `M${x+l*4} ${y}C${x+l*12} ${y+280+l*11} ${a-205} ${b-245+l*12} ${a} ${b}`;
   return `<path pathLength="1" d="${d}" stroke="${i===7?'#e1f6ff':'#3e8dff'}" opacity="${i===7?1:.48}" stroke-width="${i===7?2.6:1}"/>`;
  }).join('');
  hero.append(svg);
  for(const [i,path] of [...svg.children].entries())path.animate([{strokeDashoffset:1},{strokeDashoffset:-.68}],{duration:820,delay:i*6,easing:'cubic-bezier(.44,.05,.42,1)',fill:'both'});
  setTimeout(()=>svg.remove(),940);
 }
 function mount(canvas){
  function fallback(){
   canvas.hidden=true;
   $('.tl-controls').hidden=true;
  }
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx){fallback();return}
  const frame=canvas.parentElement,motion=matchMedia('(prefers-reduced-motion: reduce)'),
   pause=$('[data-tl=pause]'),dialog=$('#modal'),startAngle=-.39;
  let yaw=startAngle,tilt=.085,spin=0,drift=0,age=assembled?1800:0,pointer=null,
   paused=motion.matches||stopped,visible=false,alive=true,raf=0,last=0,worker,raster,buffer,ready=false,busy=false,dirty=false;
  function display({data}){
   if(!alive)return;
   if(data.ready){ready=true;queue();return}
   busy=false;
   buffer=data.buffer;
   if(!visible||document.hidden||dialog.open)return;
   const {w,h,t,hem}=data;
   seam=hem;
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.putImageData(new ImageData(new Uint8ClampedArray(buffer),w,h),0,0);
   frame.classList.add('tl-canvas-ready');
   if(t===1)assembled=true;
   if(dirty||(!paused&&!pointer&&(t<1||abs(spin)>.00002)))queue();
  }
  function draw(now){
   raf=0;
   if(!alive||!visible||document.hidden||dialog.open||!ready)return;
   if(busy){dirty=true;return}
   dirty=false;
   const active=!paused&&!pointer,delta=last?min(120,now-last):40;
   if(active&&delta<24){queue();return}last=now;
   if(!active)age=1600;
   else{
    if(age<1220){age+=delta;drift+=delta*.001}
    yaw+=spin*delta;spin*=Math.exp(-delta/220);
   }
   const rect=canvas.getBoundingClientRect(),dpr=min(2.1,1060/rect.width,1050/rect.height);
   const w=Math.floor(rect.width*dpr),h=Math.floor(rect.height*dpr);
   if(!w||!h)return;
   const params={w,h,t:clamp(age/1220),yaw,tilt,drift,buffer,sway:paused?0:spin*75};
   busy=true;
   if(worker)worker.postMessage(params,buffer?[buffer]:[]);
   else display({data:raster(params)});
  }
  function queue(){if(alive&&visible&&!document.hidden&&!raf&&!dialog.open)raf=requestAnimationFrame(draw)}
  function sync(){
   pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume motion':'Pause motion');
   pause.innerHTML=paused?icon('play',19):'<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path stroke="currentColor" stroke-width="3.5" d="M5 2v14M13 2v14"/></svg>';
   frame.closest('.tl-hero').classList.toggle('still',paused);queue();
  }
  function reduce(){paused=motion.matches||stopped;sync()}
  function adjust(key){
   spin=drift=0;age=1600;
   if(key==='Home'){yaw=startAngle;tilt=.085}else yaw+=key==='ArrowLeft'?-.28:.28;
   queue();
  }
  canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){e.preventDefault();adjust(e.key)}};
  canvas.onpointerdown=e=>{
   if(pointer||e.button!==0)return;
   spin=0;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return;
   const d=(e.clientX-pointer.x)*5.7/canvas.clientWidth; yaw+=d;tilt=max(-.42,min(.46,tilt+(e.clientY-pointer.y)*.003));
   spin=max(-.003,min(.003,d/max(12,e.timeStamp-pointer.t)));
   pointer.x=e.clientX;pointer.y=e.clientY;pointer.t=e.timeStamp;queue();
  };
  canvas.onlostpointercapture=e=>{if(pointer?.id===e.pointerId){if(e.timeStamp-pointer.t>80||paused)spin=0;pointer=null;queue()}};
  $('.tl-controls').onclick=e=>{
   const a=e.target.closest('[data-tl]')?.dataset.tl;
   if(a==='reset')adjust('Home');
   if(a==='pause'){paused=stopped=!paused;sync()}
  };
  const io=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;if(visible)queue();else{cancelAnimationFrame(raf);raf=0}
  });io.observe(frame);
  const size=new ResizeObserver(queue);size.observe(frame);
  const cover=new MutationObserver(queue);cover.observe(dialog,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',queue);motion.addEventListener('change',reduce);sync();
  document.fonts.load('700 100px "Roster Display"').then(()=>{
   if(!alive)return;
   function local(){
    worker?.terminate();worker=null;busy=false;
    raster=renderer(stencilMask());ready=true;queue();
   }
   if(location.protocol==='file:'||!window.Worker){local();return}
   try{
    const mask=stencilMask();
    worker=new Worker(scriptURL);
    worker.onmessage=display;
    worker.onerror=local;
    worker.postMessage({mask},[mask.buffer]);
   }catch{local()}
  }).catch(fallback);
  destroy=()=>{alive=false;worker?.terminate();cancelAnimationFrame(raf);io.disconnect();size.disconnect();cover.disconnect();motion.removeEventListener('change',reduce);document.removeEventListener('visibilitychange',queue)};
 }

 const plays={
  ellis:['Switch of play','Ellis receives in midfield and plays the ball behind the fullback.','M90 250L302 160Q425 56 546 89',302,160,
   '<path d="M320 20V340M20 87H117V273H20M620 87H523V273H620M20 137H55V223H20M620 137H585V223H620M117 144Q142 180 117 216M523 144Q498 180 523 216M20 157H8V203H20M620 157H632V203H620"/><circle cx="320" cy="180" r="49"/>',
   [[90,250],[119,110],[236,71],[422,240],[546,89],[197,179],[304,251],[390,117],[484,98],[515,208],[573,178]]],
  walker:['Pitch location','Walker starts the pitch over the plate and works toward the edge of the zone.','M152 282Q364 61 504 179',152,282,
   '<path d="M20 244H620M425 99H540V239H425ZM463 99V239M502 99V239M425 146H540M425 192H540M404 257H560L577 280L484 319L387 280Z"/><ellipse cx="152" cy="282" rx="83" ry="21"/>',[]],
  james:['Backdoor cut','James changes direction on the wing and cuts behind the defender toward the basket.','M310 204L399 86Q438 49 471 103T564 180',399,86,
   '<path d="M320 20V340M620 115H461V245H620M620 47H552A147 147 0 0 0 552 313H620M578 154V206M20 115H179V245H20M20 47H88A147 147 0 0 1 88 313H20M62 154V206"/><circle cx="320" cy="180" r="40"/><circle cx="461" cy="180" r="44"/><circle cx="179" cy="180" r="44"/><circle cx="564" cy="180" r="11"/>',
   [[302,204],[434,267],[525,300],[538,77],[343,192],[431,104],[498,141],[527,253],[428,231]]]
 };
 function story(){
  const r=RosterWorkspaceCore.recruits.find(a=>a.id===selected),[name,copy,d,x,y,lines,team]=plays[selected];
  $('#tl-athlete-data').innerHTML=`<h3><span>#${r.jersey}</span> ${r.name}</h3><p>${r.position} · ${r.city}, ${r.region}</p>
    <dl>${[['Class',r.year],['GPA',r.gpa.toFixed(1)],['Season',r.stat]].map(([l,s])=>`<div><dt>${l}</dt><dd>${s}</dd></div>`).join('')}</dl>`;
  $('#tl-inspect').href='#coach-search?q='+encodeURIComponent(r.name);
  $('#tl-field').innerHTML=`<title>${name}. ${copy}</title>
   <defs><pattern id="cut" width="100" height="8" patternUnits="userSpaceOnUse"><path fill="#5f94ff" opacity=".08" d="M0 0h50v8H0Z"/></pattern></defs>
   <g fill="none" stroke="#729dfa" stroke-width="1.55"><path fill="#0d2758" d="M20 20H620V340H20Z"/><path fill="url(#cut)" d="M20 20H620V340H20Z"/>${lines}</g>
   ${team.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="9" stroke="#bfd2ff" stroke-width="2" fill="${i<team.length/2?'#417fff':'#06162d'}"/>`).join('')}
   <path d="${d}" fill="none" stroke="#a2cfff" stroke-width="2" stroke-dasharray="4 8"/>
   <path id="tl-route" d="${d}" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
   <circle cx="${x}" cy="${y}" r="21" stroke="white" stroke-width="2" fill="#165af6"/>
   <text x="${x}" y="${y+7}" font-size="21" font-weight="700" text-anchor="middle" fill="white">${r.jersey}</text>
   <circle id="first-touch" r="1" fill="none"/><circle id="ball" r="6" stroke="#368fff" stroke-width="3" fill="white"/>`;
  $('#tl-play').innerHTML=`<strong>${name}</strong><p>${copy}</p>`;
  replay(false);
 }
 function replay(animate=true,delay=0,manual=false){
  const line=$('#tl-route'),ball=$('#ball'),badge=$('#tl-athlete-data h3 span');
  if(!line)return;
  const length=line.getTotalLength();
  const end=line.getPointAtLength(length),start=line.getPointAtLength(0);
  $('#first-touch').setAttribute('transform',`translate(${start.x} ${start.y})`);
  ball.setAttribute('transform',`translate(${end.x} ${end.y})`);
  if(!animate||!manual&&!motionOK())return;
  const options={delay,fill:'backwards',duration:1060,easing:'cubic-bezier(.25,.65,.4,1)'};
  for(const el of [line,ball,badge])el.getAnimations().forEach(a=>a.cancel());
  line.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],options);
  ball.animate(Array.from({length:60},(_,i)=>{const p=line.getPointAtLength(length*i/59);return {transform:`translate(${p.x}px,${p.y}px)`}}),options);
  const file=$('#coaches');
  file.getAnimations().forEach(a=>a.cancel());
  file.animate([{borderColor:'#91c7ff',boxShadow:'inset 0 0 0 2px #91c7ff'},{borderColor:'#395078',boxShadow:'inset 0 0 0 0 transparent'}],{duration:650,delay:delay+1000});
  const wrap=$('.tl-story-grid'),rect=wrap.getBoundingClientRect();
  const a=ball.getBoundingClientRect(),b=badge.getBoundingClientRect();
  const x=a.x+a.width/2-rect.x,y=a.y+a.height/2-rect.y,X=b.left-rect.x,Y=b.top+b.height/2-rect.y;
  wrap.querySelector('.pass-finish')?.remove();
  wrap.insertAdjacentHTML('beforeend',`<svg class="pass-finish"><path d="M${x} ${y}Q${X} ${y} ${X} ${Y}" stroke="#99caff" stroke-width="2" fill="none" pathLength="1" stroke-dasharray=".44 1" stroke-dashoffset=".44"/></svg>`);
  const tail=wrap.querySelector('.pass-finish');
  tail.firstChild.animate([{strokeDashoffset:.44},{strokeDashoffset:-1}],{duration:620,delay:delay+670,easing:'ease-in-out'}).finished.then(()=>tail.remove());
  badge.animate([{color:'#fff',transform:'scale(1.1)'},{color:'#6da2ff',transform:'scale(1)'}],{duration:440,delay:900+delay});
 }
 document.addEventListener('change',e=>{if(e.target.id==='tl-athlete-select'){selected=e.target.value;if(show){show.select(selected,state);activeConversation=state.saved[0];persist()}story();replay()}});
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-tl="play"]'))replay(true,0,true);
  const link=e.target.closest('.tl-landing a[href^="#"]');
  const target=link&&document.getElementById(link.hash.slice(1));
  if(!target||e.ctrlKey||e.metaKey)return;
  e.preventDefault();history.pushState(null,'',link.hash);
  $('.tl-nav details').open=false;show?.update(currentRoute());
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:motionOK()&&e.detail?'smooth':'instant'});
 });
 function motionOK(){return !stopped&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
 return {diagram(id){
  const [label,,d,,,lines]=plays[id];
  return `<svg role="img" aria-label="${label}" viewBox="0 0 640 360"><rect width="640" height="360" fill="#102958"/><g stroke="#8fb3eb" fill="none" stroke-width="3">${lines}<path d="${d}" stroke="#fff" stroke-width="7" pathLength="1" class="draw-play"/></g></svg>`
 },afterRender(){
  destroy();destroy=()=>{};seam=null;
  const canvas=$('#tl-jersey');
  if(!canvas){$('.app-shell')?.setAttribute('data-view',currentRoute());return}
  if(!$('#tl-athlete-select')){assembled=false;mount(canvas);return}
  if(show)selected=show.selected;
  $('#tl-athlete-select').value=selected;story();
  const io=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){transfer();replay(true,510);io.disconnect()}
  },{threshold:.12});io.observe($('#tl-field'));
  mount(canvas);
  const clean=destroy;destroy=()=>{io.disconnect();clean()};
 }};
})();
function rosterLanding(){
 const arrow=icon('arrow',22);
 const nav='<a href="#how-it-works">How it works</a><a href="#coaches">For coaches</a><a href="#pricing">Plans</a>';
 return `<div class="landing tl-landing">
  <header class="tl-nav">${brand()}<nav aria-label="Website">${nav}</nav>
   <div class="tour-nav">${show?'':'<a class="present-start" href="./present.html?start#home">Present</a>'}<button data-action="about">About</button><button data-kit="tour" aria-label="Take the tour">${icon('play',17)} <span>Take the tour</span></button></div>
   <details><summary aria-label="Navigation menu"><svg width="26" height="19" aria-hidden="true"><path d="M0 5H26M0 14H26" stroke="currentColor" stroke-width="2"/></svg></summary><nav aria-label="Mobile website">${nav}</nav></details>
  </header>
  <main id="main">
   <section class="tl-hero" data-enter>
    <div class="tl-copy">
     <h1>Put your game <em>out there<span>.</span></em></h1>
     <p>Build your athlete profile, find colleges and see what coaches look for in a recruit.</p>
     <div class="st-mobile-launch tl-roles">
      <a href="#dashboard">I’m an athlete ${arrow}</a>
      <a class="rw-coach-entry" href="#coach">I’m a coach ${arrow}</a>
     </div>
     <small>Classroom demo &nbsp;·&nbsp; Fictional profiles &nbsp;·&nbsp; No account needed</small>
    </div>
    <div class="tl-frame">
     <picture><source media="(max-width: 600px)" srcset="./ellis-23-small.webp" width="520" height="478"><img src="./ellis-23.webp" width="1040" height="1050" alt="Blue No. 23 jersey" fetchpriority="high"></picture>
     <canvas id="tl-jersey" tabindex="0" aria-label="Jordan Ellis, number 23. Drag or use the left and right arrow keys to rotate. Home resets the jersey."></canvas>
    </div>
    <div class="tl-bottom">
     <a href="#how-it-works"><i>${icon('play',19)}</i> Follow the play</a>
     <div class="tl-controls">
      <span><svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M9 11l4 3-4 3M13 14C-6 14 0 5 13 5S30 13 17 14"/></svg>Drag to rotate</span>
      <button data-tl="reset" aria-label="Reset jersey" title="Reset jersey"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 2v5h5M2 7a7 7 0 1 1 .5 5"/></svg></button>
      <button data-tl="pause" title="Pause or resume motion" aria-label="Pause motion">Ⅱ</button>
     </div>
    </div>
   </section>
   <section class="tl-story" id="how-it-works" tabindex="-1">
    <div class="tl-heading"><h2>Follow the play.</h2>
     <label>Sample athlete<select id="tl-athlete-select"><option value="ellis">Jordan Ellis · Soccer</option><option value="walker">Avery Walker · Baseball</option><option value="james">Morgan James · Basketball</option></select></label>
    </div>
    <div class="tl-story-grid">
     <div class="tl-field-wrap">
      <svg id="tl-field" viewBox="0 0 640 360" role="img"></svg>
      <div class="tl-play-row"><div id="tl-play"></div><button data-tl="play">${icon('play',17)} Replay</button></div>
     </div>
     <div id="coaches" tabindex="-1"><div id="tl-athlete-data" aria-live="polite"></div>
      <a class="tl-action" id="tl-inspect" href="#coach-search">View in coach discovery ${arrow}</a>
      <p>Compare prospects and save scouting notes in the coach workspace. This sample leaves your shortlist unchanged.</p>
     </div>
    </div>
   </section>
   ${Playbook.showcase()}
   <section class="tl-prices" id="pricing" tabindex="-1"><div class="tl-heading"><h2>Athlete plans.</h2>${billingToggle()}</div>${pricing()}
   <p>Proposed prices. Annual plans are paid upfront. All payments and messages are simulated.</p></section>
  </main>
  <div class="wordmark" aria-hidden="true"><svg viewBox="0 0 1000 223"><text x="2" y="205" textLength="997" lengthAdjust="spacingAndGlyphs">ROSTER</text><path pathLength="1" d="M-20 203Q85 97 245 139T624 126Q782 20 1020 40"/></svg></div>
  <footer class="tl-footer">${brand(true)}<span>Created by Nathan Carr &amp; Luke Spicer</span><button data-action="privacy">Privacy &amp; demo terms ${arrow}</button></footer>
 </div>`;
}
