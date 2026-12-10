/* Shared, dependency-free logic for Roster's recruiting workspace. Fictional records only. */
(function(root){'use strict';const makeRosterCore=function makeRosterCore(){
  'use strict';
  const prospectStages=['Watching','Shortlisted','Contact planned','Visit planned','Offer considered'];
  const recruits=[
    {id:'ellis',name:'Jordan Ellis',sport:'Soccer',position:'Midfielder',year:2028,city:'Grand Rapids',region:'MI',gpa:3.7,stat:'18 games · 6 goals · 9 assists',note:'Composed on the ball; quick distribution.',jersey:'23'},
    {id:'walker',name:'Avery Walker',sport:'Baseball',position:'LHP',year:2027,city:'Troy',region:'MI',gpa:3.5,stat:'2.14 ERA · 61 strikeouts',note:'Left-handed pitcher with strong command.',jersey:'14'},
    {id:'reyes',name:'Casey Reyes',sport:'Volleyball',position:'Setter',year:2028,city:'Ann Arbor',region:'MI',gpa:3.9,stat:'8.4 assists/set · 42 aces',note:'Creative setter and communicator.',jersey:'8'},
    {id:'james',name:'Morgan James',sport:'Basketball',position:'Guard',year:2027,city:'Toledo',region:'OH',gpa:3.4,stat:'15.2 PPG · 5.1 APG',note:'Two-way guard with strong court vision.',jersey:'3'},
    {id:'brooks',name:'Riley Brooks',sport:'Football',position:'Wide receiver',year:2028,city:'Fort Wayne',region:'IN',gpa:3.6,stat:'720 receiving yards · 8 TD',note:'Strong route running and acceleration.',jersey:'11'},
    {id:'santos',name:'Jamie Santos',sport:'Track & field',position:'400m',year:2027,city:'Lansing',region:'MI',gpa:3.8,stat:'400m: 50.8s · 200m: 23.1s',note:'Consistent progress across the season.',jersey:'6'},
    {id:'park',name:'Taylor Park',sport:'Baseball',position:'Catcher',year:2028,city:'Kalamazoo',region:'MI',gpa:3.8,stat:'.342 AVG · .420 OBP',note:'Reliable receiving and plate discipline.',jersey:'9'},
    {id:'miller',name:'Sam Miller',sport:'Soccer',position:'Goalkeeper',year:2027,city:'Cleveland',region:'OH',gpa:3.6,stat:'10 clean sheets · 76 saves',note:'Commanding in the box.',jersey:'1'}
  ];
  const jobs=[
    {id:'j1',title:'Assistant baseball coach',org:'Northwood Valley College',region:'Midland, MI',type:'Part-time',sport:'Baseball',description:'Assist with player development, practice planning and recruiting.'},
    {id:'j2',title:'Women’s soccer recruiting coordinator',org:'Great Lakes University',region:'Grand Rapids, MI',type:'Full-time',sport:'Soccer',description:'Coordinate prospect evaluations and campus visit planning.'},
    {id:'j3',title:'Club volleyball coach',org:'Lakeview Juniors Club',region:'Ann Arbor, MI',type:'Seasonal',sport:'Volleyball',description:'Develop athletes and coordinate tournament schedules.'},
    {id:'j4',title:'Assistant track coach',org:'Pine Harbor University',region:'Green Bay, WI',type:'Part-time',sport:'Track & field',description:'Support training sessions and meet preparation.'}
  ];
  const posts=[
    {id:'p1',recruit:'ellis',title:'Putting the work in',body:'A look at the passing and movement we have been practicing.',kind:'Training update'},
    {id:'p2',recruit:'walker',title:'Spring season recap',body:'Working on command and building consistency for the next season.',kind:'Season update'},
    {id:'p3',recruit:'reyes',title:'Tournament weekend',body:'A big weekend of learning and growing together as a team.',kind:'Showcase update'},
    {id:'p4',recruit:'james',title:'Next up: campus visits',body:'Excited to learn more about college programs and academics.',kind:'Recruiting update'}
  ];
  const sportStats={Baseball:['ERA / batting average','Strikeouts / hits','Innings / at-bats'],Soccer:['Games played','Goals / clean sheets','Assists / saves'],Basketball:['Points per game','Assists per game','Rebounds per game'],Volleyball:['Kills / assists per set','Digs per set','Aces'],Football:['Position statistic 1','Position statistic 2','Games played'],'Track & field':['Primary event','Personal best','Second event / best']};
  const studioData=typeof module==='object'&&module.exports?require('./studio-core.js'):root.RosterStudioCore;
  if(studioData){recruits.push(...studioData.recruits);jobs.push(...studioData.jobs);Object.assign(sportStats,studioData.sportStats);}
  const validIds=new Set(recruits.map(x=>x.id)), validJobIds=new Set(jobs.map(x=>x.id)), postIds=new Set(posts.map(x=>x.id));
  const primitive=x=>typeof x==='string'||typeof x==='number'?String(x):'';
  const norm=x=>primitive(x).trim().toLowerCase();
  const unique=(xs,allowed,limit=150)=>[...new Set(Array.isArray(xs)?xs.filter(x=>typeof x==='string'&&(!allowed||allowed.has(x))):[])].slice(0,limit);
  const cleanText=(v,max)=>primitive(v).trim().slice(0,max);
  const dict=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  const validDate=d=>{if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const x=new Date(d+'T12:00:00Z');return !Number.isNaN(x.getTime())&&x.toISOString().slice(0,10)===d;};
  const distinct=(xs,blocked=new Set())=>{const seen=new Set(blocked);return xs.filter(x=>x.id&&!seen.has(x.id)&&(seen.add(x.id),true));};
  function normalize(raw){
    const w=dict(raw), saved=unique(w.saved,validIds), values=(ids,source,limit)=>Object.fromEntries(ids.filter(id=>typeof dict(source)[id]==='string').map(id=>[id,cleanText(dict(source)[id],limit)]));
    const stage=Object.fromEntries(saved.map(id=>[id,prospectStages.includes(dict(w.stage)[id])?w.stage[id]:'Shortlisted']));
    const feed=distinct((Array.isArray(w.feed)?w.feed:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string').slice(0,20).map(x=>({id:cleanText(x.id,40),title:cleanText(x.title,90),body:cleanText(x.body,500),kind:'Local update'})),postIds);
    const events=distinct((Array.isArray(w.events)?w.events:[]).filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&validDate(x.date)).slice(0,50).map(x=>({id:cleanText(x.id,40),title:cleanText(x.title,120),date:x.date,kind:['Visit','Showcase','Follow-up','Other'].includes(x.kind)?x.kind:'Other'})));
    const activity=(Array.isArray(w.activity)?w.activity:[]).filter(x=>x&&typeof x.text==='string').slice(0,30).map(x=>({text:cleanText(x.text,160),date:cleanText(x.date,35)}));
    const pref=dict(w.preferences);
    return {saved,stage,notes:values([...validIds],w.notes,600),drafts:values([...validIds],w.drafts,600),compare:unique(w.compare,validIds,3),team:unique(w.team,validIds),jobs:unique(w.jobs,validJobIds),likes:unique(w.likes,new Set([...postIds,...feed.map(x=>x.id)])),feed,events,activity,stats:values(Object.keys(sportStats),w.stats,500),preferences:{division:cleanText(pref.division,35),region:cleanText(pref.region,10)},seen:Math.max(0,Math.min(activity.length,Number.isFinite(w.seen)?Math.floor(w.seen):0))};
  }
  function filterRecruits(filters={}){
    const q=norm(filters.q);
    const result=recruits.filter(r=>(!q||norm([r.name,r.sport,r.position,r.city,r.region,r.stat].join(' ')).includes(q))&&(!filters.sport||r.sport===filters.sport)&&(!filters.year||String(r.year)===String(filters.year))&&(!filters.region||r.region===filters.region)&&(!filters.minGpa||r.gpa>=Number(filters.minGpa))&&(!filters.savedOnly||(filters.saved||[]).includes(r.id)));
    return sortRecruits(result,filters.sort);
  }
  function sortRecruits(list,sort){
    const cmp={name:(a,b)=>a.name.localeCompare(b.name),gpa:(a,b)=>b.gpa-a.gpa||a.name.localeCompare(b.name),year:(a,b)=>a.year-b.year||a.name.localeCompare(b.name)};
    return Object.hasOwn(cmp,sort)?[...list].sort(cmp[sort]):[...list];
  }
  function filterJobs(filters={}){
    const q=norm(filters.q);
    return jobs.filter(j=>(!q||norm([j.title,j.org,j.region,j.sport,j.description].join(' ')).includes(q))&&(!filters.sport||j.sport===filters.sport)&&(!filters.type||j.type===filters.type)&&(!filters.savedOnly||(filters.saved||[]).includes(j.id)));
  }
  function csvCell(v){let s=String(v??'');if(/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
  function prospectCsv(saved,stage){
    const rows=[['Athlete (fictional)','Sport','Position','Class','City','State','GPA','Stage'],...recruits.filter(r=>saved.includes(r.id)).map(r=>[r.name,r.sport,r.position,r.year,r.city,r.region,r.gpa,prospectStages.includes(stage[r.id])?stage[r.id]:'Shortlisted'])];
    return rows.map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
  }
  function schoolFit(s,p,prefs={}){
    const factors=[{label:'Offers your sport',weight:50,match:(s.sports||[]).some(x=>norm(x)===norm(p.sport)),active:!!norm(p.sport)},{label:'Offers your intended major',weight:30,match:String(s.major||'').split(',').some(x=>norm(x)===norm(p.major)),active:!!norm(p.major)},{label:'Preferred division',weight:10,match:norm(s.division)===norm(prefs.division),active:!!norm(prefs.division)},{label:'Preferred state',weight:10,match:norm(s.state)===norm(prefs.region),active:!!norm(prefs.region)}].filter(x=>x.active);
    const max=factors.reduce((n,f)=>n+f.weight,0), score=max?Math.round(100*factors.reduce((n,f)=>n+(f.match?f.weight:0),0)/max):null;
    return {score,factors};
  }
  function toggle(xs,id,max=Infinity){return xs.includes(id)?xs.filter(x=>x!==id):xs.length<max?[...xs,id]:xs.slice();}
  function progress(saved,stage){return prospectStages.map(name=>({name,count:saved.filter(id=>stage[id]===name).length}));}
  return {prospectStages,recruits,jobs,posts,sportStats,normalize,filterRecruits,filterJobs,prospectCsv,schoolFit,toggle,progress};
};const core=makeRosterCore();if(typeof module==='object'&&module.exports)module.exports=core;else root.RosterWorkspaceCore=core;})(globalThis);
