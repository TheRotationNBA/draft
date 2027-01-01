(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeRecLeague=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopeRecLeagueV1',tools=['fixtures','rotation','attendance','practice'],statuses=['Unanswered','Available','Maybe','Unavailable','Attended','Absent'];
const names=['Comets','Meteors','Orbits','Nova','Owls','Foxes','Waves','Flames','Pines','Clouds'];
const defaults=()=>({fixtures:{name:'Friendly Rec League',teams:names.slice(0,5),results:{}},rotation:{name:'Equal-Time Plan',players:['Player A','Player B','Player C','Player D','Player E','Player F'],minutes:[20,20,20,20,20,20],gameMinutes:30,slots:4},attendance:{name:'Friend Group Availability',players:['Player A','Player B','Player C'],dates:['2027-01-09','2027-01-16'],statuses:{}},practice:{name:'Practice Session',start:'18:00',segments:[{name:'Opening activity',minutes:10,equipment:'Cones'},{name:'Group activity',minutes:20,equipment:'Balls'},{name:'Wrap-up',minutes:5,equipment:''}]}});
const str=(v,n,f='')=>typeof v==='string'?[...v.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ')].slice(0,n).join(''):f,obj=v=>v&&typeof v==='object'&&!Array.isArray(v),int=(v,min,max,f=min)=>Number.isInteger(v)?Math.max(min,Math.min(max,v)):f;
const date=v=>/^(20\d{2})-\d{2}-\d{2}$/.test(v||'')&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v?v:'';
const clock=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:'18:00';
const labels=(x,min,max,f)=>Array.isArray(x)&&x.length>=min?x.slice(0,max).map((v,i)=>str(v,28,f[i]||'Member '+(i+1))):f.slice();
function fixtures(count){
 const n=int(count,3,10,5),ids=Array.from({length:n},(_,i)=>i);if(n%2)ids.push(null);
 const out=[],m=ids.length;let ring=ids.slice();
 for(let r=0;r<m-1;r++){
  const matches=[];let bye=null;
  for(let i=0;i<m/2;i++){let a=ring[i],b=ring[m-1-i];if(a===null||b===null){bye=a===null?b:a;continue}if((r+i)%2)[a,b]=[b,a];matches.push({id:r+'-'+i,home:a,away:b})}
  out.push({round:r+1,matches,bye});ring=[ring[0],ring[m-1],...ring.slice(1,m-1)]
 }
 return out
}
function clean(raw){
 const d=defaults(),s=obj(raw)?raw:{};
 for(const k of tools)if(obj(s[k]))d[k].name=str(s[k].name,50,d[k].name);
 if(obj(s.fixtures)){const x=s.fixtures;d.fixtures.teams=labels(x.teams,3,10,d.fixtures.teams);const valid=new Set(fixtures(d.fixtures.teams.length).flatMap(r=>r.matches.map(m=>m.id)));for(const [id,v] of Object.entries(obj(x.results)?x.results:{})){if(valid.has(id)&&Array.isArray(v)&&v.length===2&&v.every(a=>a===null||Number.isInteger(a)&&a>=0&&a<=999))d.fixtures.results[id]=v.slice()}}
 if(obj(s.rotation)){const x=s.rotation;d.rotation.players=labels(x.players,3,12,d.rotation.players);d.rotation.gameMinutes=int(x.gameMinutes,5,120,30);d.rotation.slots=int(x.slots,2,Math.min(8,d.rotation.players.length),Math.min(4,d.rotation.players.length));d.rotation.minutes=d.rotation.players.map((_,i)=>int(x.minutes?.[i],0,d.rotation.gameMinutes,0))}
 if(obj(s.attendance)){const x=s.attendance;d.attendance.players=labels(x.players,2,20,d.attendance.players);if(Array.isArray(x.dates)&&x.dates.length)d.attendance.dates=x.dates.slice(0,8).map(date);for(const [key,v] of Object.entries(obj(x.statuses)?x.statuses:{})){const m=/^(\d{1,2})-(\d)$/.exec(key);if(m&&+m[1]<d.attendance.players.length&&+m[2]<d.attendance.dates.length&&statuses.includes(v))d.attendance.statuses[key]=v}}
 if(obj(s.practice)){const x=s.practice;d.practice.start=clock(x.start);if(Array.isArray(x.segments)&&x.segments.length)d.practice.segments=x.segments.slice(0,12).filter(obj).map(v=>({name:str(v.name,48),minutes:int(v.minutes,1,120,5),equipment:str(v.equipment,80)}));if(!d.practice.segments.length)d.practice.segments=defaults().practice.segments}
 return d
}
function standings(g){
 const teams=g.teams,table=teams.map((name,id)=>({id,name,played:0,wins:0,draws:0,losses:0,for:0,against:0,diff:0,points:0}));
 for(const round of fixtures(teams.length))for(const m of round.matches){const v=g.results[m.id];if(!Array.isArray(v)||v.length!==2||v.some(x=>!Number.isInteger(x)||x<0||x>999))continue;const [a,b]=v,h=table[m.home],t=table[m.away];h.played++;t.played++;h.for+=a;h.against+=b;t.for+=b;t.against+=a;if(a>b){h.wins++;t.losses++;h.points+=3}else if(b>a){t.wins++;h.losses++;t.points+=3}else{h.draws++;t.draws++;h.points++;t.points++}}
 for(const v of table)v.diff=v.for-v.against;
 return table.sort((a,b)=>b.points-a.points||b.diff-a.diff||b.for-a.for||a.name.localeCompare(b.name)||a.id-b.id)
}
function rotation(g){const total=g.gameMinutes*g.slots,planned=g.minutes.reduce((a,b)=>a+b,0),target=total/g.players.length;return {total,planned,target,gap:total-planned,rows:g.players.map((name,i)=>({name,minutes:g.minutes[i],delta:g.minutes[i]-target})),balanced:planned===total&&Math.max(...g.minutes)-Math.min(...g.minutes)<=1}}
function equalPlan(g){const total=g.gameMinutes*g.slots,n=g.players.length,base=Math.floor(total/n),extra=total%n;return g.players.map((_,i)=>base+(i<extra?1:0))}
function attendance(g){return g.dates.map((d,j)=>{const counts=Object.fromEntries(statuses.map(s=>[s,0]));for(let i=0;i<g.players.length;i++)counts[g.statuses[i+'-'+j]||'Unanswered']++;return {date:d,counts}})}
function timeline(g){const [h,m]=g.start.split(':').map(Number);let time=h*60+m,total=0;const fmt=n=>{const d=Math.floor(n/1440),v=n%1440;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')+(d?' (+'+d+' day)':'')};const rows=g.segments.map(s=>{const start=fmt(time);time+=s.minutes;total+=s.minutes;return {...s,start,end:fmt(time)}});return {rows,total,end:fmt(time),equipment:[...new Set(g.segments.flatMap(s=>s.equipment.split(',').map(x=>x.trim()).filter(Boolean)))]}}
function exportText(k,g){
 const line=x=>String(x??'');let parts=[g.name];
 if(k==='fixtures'){parts.push('ROUND-ROBIN FIXTURES');for(const r of fixtures(g.teams.length)){parts.push('Round '+r.round);if(r.bye!==null)parts.push('Bye: '+g.teams[r.bye]);for(const m of r.matches){const v=g.results[m.id];parts.push(g.teams[m.home]+' vs '+g.teams[m.away]+(v?.every(Number.isInteger)?' — '+v.join('–'):' — not recorded'))}}parts.push('STANDINGS — points / GD / scored / alias');for(const t of standings(g))parts.push(t.name+' · '+t.played+' played · '+t.points+' pts · GD '+t.diff+' · '+t.for+' scored')}
 if(k==='rotation'){const r=rotation(g);parts.push('Manual minute plan · '+r.planned+'/'+r.total+' minutes · equal target '+r.target.toFixed(1));for(const p of r.rows)parts.push(p.name+' · '+p.minutes+' min')}
 if(k==='attendance'){for(let j=0;j<g.dates.length;j++){parts.push(g.dates[j]||'Date not set');for(let i=0;i<g.players.length;i++)parts.push(g.players[i]+' · '+(g.statuses[i+'-'+j]||'Unanswered'))}}
 if(k==='practice'){const x=timeline(g);parts.push('Total '+x.total+' minutes');for(const s of x.rows)parts.push(s.start+'–'+s.end+' · '+s.name+' · '+s.minutes+' min · '+s.equipment);parts.push('Equipment: '+x.equipment.join(', '))}
 return parts.map(line).join('\n')
}
return {KEY,tools,statuses,defaults,clean,fixtures,standings,rotation,equalPlan,attendance,timeline,exportText,date}
});
