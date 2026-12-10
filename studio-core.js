/* Roster Studio: deterministic fictional data and bounded local-only demo models. */
(function(root){
 'use strict';
 const sports=['Soccer','Basketball','Baseball','Volleyball','Football','Track & field','Softball','Swimming','Tennis','Wrestling','Lacrosse','Golf','Cross country','Gymnastics','Ice hockey'];
 const positions=[['Midfielder','Forward','Defender'],['Guard','Forward','Center'],['Pitcher','Infielder','Outfielder'],['Setter','Libero','Outside hitter'],['Receiver','Linebacker','Quarterback'],['Sprinter','Jumper','Thrower'],['Pitcher','Infielder','Catcher'],['Freestyle','Backstroke','Butterfly'],['Singles','Doubles'],['Lightweight','Middleweight','Heavyweight'],['Attack','Midfield','Defense'],['Individual'],['Distance runner'],['All-around','Floor','Vault'],['Forward','Defense','Goalie']];
 const sportStats={'Softball':['Batting average / ERA','Hits / strikeouts','Games played'],'Swimming':['Primary event','Best time','Second event / best'],'Tennis':['Singles record','Doubles record','Matches played'],'Wrestling':['Weight class','Wins','Pins'],'Lacrosse':['Goals / saves','Assists','Ground balls'],'Golf':['Scoring average','Best round','Events played'],'Cross country':['5K time','Best finish','Races completed'],'Gymnastics':['Primary event','Best score','All-around score'],'Ice hockey':['Goals / saves','Assists','Games played']};
 const cities=[['Grand Rapids','MI'],['Lansing','MI'],['Ann Arbor','MI'],['Troy','MI'],['Kalamazoo','MI'],['Toledo','OH'],['Columbus','OH'],['Fort Wayne','IN'],['Indianapolis','IN'],['Green Bay','WI'],['Madison','WI'],['Pittsburgh','PA']];
 const first=['Alex','Blair','Cameron','Drew','Emerson','Finley','Gray','Harper','Jules','Kai','Lane','Micah','Noel','Oakley','Parker','Quinn','Reese','Sage','Tatum','Winter'];
 const last=['Ashford','Birch','Caldwell','Dale','Easton','Frost','Grove','Haven','Ivory','Jensen','Keene','Linden','Marlowe','Nash','Orchard','Perry','Quill','Ridge','Stone','Vale'];
 const pad=n=>String(n).padStart(3,'0');
 const recruits=Array.from({length:142},(_,i)=>{
   const k=i%sports.length,sport=sports[k],p=positions[k],city=cities[(i*7+Math.floor(i/15))%cities.length];
   return {id:'studio-athlete-'+pad(i+1),name:first[i%first.length]+' '+last[Math.floor(i/first.length)],sport,position:p[Math.floor(i/15)%p.length],year:2027+i%4,city:city[0],region:city[1],gpa:Number((3.0+(i*7%11)/10).toFixed(1)),stat:['Sample season summary','Sample training benchmark','Sample competition record'][i%3],note:'Fictional scouting example; no verified performance data.',jersey:String(i%98+1)};
 });
 const stems=['Alder','Birchwater','Cobalt','Driftwood','Elmcrest','Foxglove','Granite','Harborview','Ironwood','Juniper','Kingfisher','Lakecrest','Meadow','Northstar','Oakbend','Pinecrest','Quartz','Ravenshore','Silverbrook','Timber','Unionfield'];
 const divisions=['Division I','Division II','Division III','NAIA','NJCAA'];
 const majors=['Business, Education','Health sciences, Biology','Computer science, Business','Engineering, Mathematics','Education, General studies'];
 const schools=Array.from({length:42},(_,i)=>{
   const city=cities[i%cities.length],name=stems[i%stems.length]+(i<21?' Valley College':' Ridge University');
   return {id:'studio-school-'+pad(i+1),name,initials:name.split(' ').slice(0,2).map(x=>x[0]).join(''),city:city[0],state:city[1],division:divisions[i%5],sports:[...new Set([sports[i%15],sports[(i+4)%15],sports[(i+8)%15],sports[(i+12)%15]])],size:(1800+i*310).toLocaleString('en-US')+' students',major:majors[i%5],color:'#e6efff',ink:'#164b9b',coach:'Coach '+last[i%last.length],fit:'Illustrative campus and academic options.',note:'Fictional college for this Roster demo. No affiliation, verified admissions or recruiting offer.'};
 });
 const coaches=Array.from({length:30},(_,i)=>({id:'studio-coach-'+pad(i+1),school:schools[i].id,name:'Coach '+first[(i*3)%20]+' '+last[(i+7)%20],sport:schools[i].sports[0],role:['Head coach','Recruiting coordinator','Development coach'][i%3],culture:['Student-first development','Team accountability','Academic and athletic balance'][i%3],facility:['Illustrative performance center','Illustrative practice complex','Illustrative training facility'][i%3]}));
 const jobs=Array.from({length:21},(_,i)=>{const s=schools[i],sport=s.sports[0];return {id:'studio-job-'+pad(i+1),title:['Head coach','Recruiting coordinator','Development coach'][i%3]+' · '+sport,org:s.name,region:s.city+', '+s.state,type:['Full-time','Part-time','Seasonal'][i%3],sport,description:'Fictional program opportunity for planning and demonstration. No hiring or applications.'};});
 const activity=Array.from({length:210},(_,i)=>({id:'studio-activity-'+pad(i+1),athlete:i%142,kind:['Sample profile view','Sample highlight view','Sample interest','Sample visit'][i%4],week:1+Math.floor(i/30),day:1+i%7}));
 const reportExamples=[{id:'report-1',title:'Sample inappropriate message',category:'Communication',detail:'A fictional message has been flagged for a moderator review.'},{id:'report-2',title:'Sample coach verification',category:'Identity',detail:'An illustrative coach account requires verification before contact.'},{id:'report-3',title:'Sample privacy review',category:'Privacy',detail:'A fictional profile field needs a visibility check.'}];
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const str=(x,n=120)=>typeof x==='string'?x.trim().slice(0,n):'';
 const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return '';const d=new Date(x+'T12:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===x?x:'';};
 const stamp=x=>typeof x==='string'&&x.length<=35&&!isNaN(Date.parse(x))?x:'';
 const bounded=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)?Math.max(min,Math.min(max,x)):min;
 const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)?x:'';
 const records=(x,limit,fn)=>{const seen=new Set();return (Array.isArray(x)?x:[]).slice(0,limit).flatMap(v=>{const item=fn(obj(v));if(!item||!id(item.id)||seen.has(item.id))return [];seen.add(item.id);return [item];});};
 const map=(x,limit,fn)=>Object.fromEntries(Object.entries(obj(x)).slice(0,limit).flatMap(([k,v])=>id(k)&&!['constructor','prototype','__proto__'].includes(k)?[[k,fn(v)]]:[]));
 const categories=['Game','Training','Showcase','Skills','Season recap'];
 const guardians=['Review public profile fields','Review planned school visits','Discuss contact with a verified coach','Review highlight sharing permissions'];
 function normalize(raw){
   const x=obj(raw);
   return {theme:['light','dark'].includes(x.theme)?x.theme:'light',collapsed:x.collapsed===true,
     goals:records(x.goals,40,v=>str(v.title)?{id:v.id,title:str(v.title),due:date(v.due),done:v.done===true}:null),
     performances:records(x.performances,100,v=>str(v.metric,60)&&str(v.value,40)&&date(v.date)?{id:v.id,sport:sports.includes(v.sport)?v.sport:'Soccer',metric:str(v.metric,60),value:str(v.value,40),date:date(v.date),best:v.best===true}:null),
     tags:map(x.tags,50,v=>({category:categories.includes(obj(v).category)?v.category:'Game',season:str(obj(v).season,30),skill:str(obj(v).skill,50)})),
     timeline:records(x.timeline,200,v=>id(v.school)&&str(v.text,160)&&stamp(v.at)?{id:v.id,school:v.school,text:str(v.text,160),at:stamp(v.at)}:null),
     schoolDetails:map(x.schoolDetails,50,v=>({visit:date(obj(v).visit),visitNote:str(obj(v).visitNote,240),offer:['None','Discussion','Illustrative offer','Decision pending','Committed'].includes(obj(v).offer)?v.offer:'None',offerNote:str(obj(v).offerNote,240)})),
     needs:records(x.needs,50,v=>sports.includes(v.sport)&&str(v.position,60)?{id:v.id,sport:v.sport,position:str(v.position,60),target:Math.round(bounded(v.target,1,30))}:null),
     assessments:map(x.assessments,150,v=>({skill:Math.round(bounded(obj(v).skill,1,5)),academics:Math.round(bounded(obj(v).academics,1,5)),fit:Math.round(bounded(obj(v).fit,1,5)),note:str(obj(v).note,500),at:stamp(obj(v).at)})),
     watch:[...new Set((Array.isArray(x.watch)?x.watch:[]).filter(id))].slice(0,150),
     coachEvents:records(x.coachEvents,50,v=>str(v.title)&&date(v.date)?{id:v.id,title:str(v.title),date:date(v.date),kind:['Visit','Scouting','Follow-up','Team'].includes(v.kind)?v.kind:'Visit'}:null),
     program:coaches.some(c=>c.id===x.program)?x.program:coaches[0].id,
     guardian:guardians.map((_,i)=>Array.isArray(x.guardian)&&x.guardian[i]===true),
     reports:Object.fromEntries(reportExamples.map(r=>[r.id,['Open','Reviewing','Resolved'].includes(obj(x.reports)[r.id])?x.reports[r.id]:'Open']))};
 }
 function readiness(profile,highlights,saved){
   const p=obj(profile);const items=[
    {name:'Complete your profile',done:['name','sport','position','year','school','city','gpa','major','bio'].every(k=>!!str(p[k])),route:'profile'},
    {name:'Add a highlight link',done:(Array.isArray(highlights)?highlights:[]).some(h=>h?.type==='link'),route:'profile'},
    {name:'Add sport statistics',done:!!str(p.statLine),route:'stats'},
    {name:'Build a three-school list',done:(Array.isArray(saved)?saved:[]).length>=3,route:'colleges'},
    {name:'Add an athletic photo (optional)',done:!!str(p.photo,1000000),route:'profile'}
   ];const required=items.slice(0,4);return {items,score:Math.round(100*required.filter(x=>x.done).length/required.length)};
 }
 function groupActivity(rows=activity){return Array.from({length:7},(_,i)=>({week:i+1,views:rows.filter(r=>r.week===i+1&&r.kind==='Sample profile view').length,highlights:rows.filter(r=>r.week===i+1&&r.kind==='Sample highlight view').length,interest:rows.filter(r=>r.week===i+1&&r.kind==='Sample interest').length}));}
 const core={sports,positions,sportStats,recruits,schools,coaches,jobs,activity,reportExamples,categories,guardians,normalize,readiness,groupActivity,date};
 if(typeof module==='object'&&module.exports)module.exports=core;else root.RosterStudioCore=core;
})(globalThis);
