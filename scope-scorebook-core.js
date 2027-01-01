(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeScorebook=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopeScorebookStudioV1',tools=['basketball','football','scouting','recap','calls'];
const bball=['2 made','2 missed','3 made','3 missed','FT made','FT missed','Rebound','Assist','Steal','Block','Turnover','Foul'];
const football=['Complete pass','Incomplete pass','Interception thrown','Rush','Sack','Tackle','Touchdown','Field goal','Extra point','Two-point conversion','Safety'];
const callStates=['Recorded','Under review','Confirmed','Corrected','Overturned'];
const names=['Comets','Meteors'],aliases=[['A1','A2','A3','A4','A5'],['B1','B2','B3','B4','B5']];
const fresh=()=>({title:'Fictional Game',teams:names.slice(),players:aliases.map(x=>x.slice()),events:[]});
const defaults=()=>({basketball:fresh(),football:fresh(),scouting:{title:'Fictional Prospect Observation',criteria:[{name:'Decision-making',weight:3,rating:3,note:''},{name:'Execution',weight:3,rating:3,note:''},{name:'Team communication',weight:2,rating:3,note:''}]},recap:{sport:'basketball',headline:'Postgame notes',context:'',observations:'',next:''},calls:{title:'Fictional Call Notebook',sport:'basketball',entries:[]}});
const S=(v,n,d='')=>typeof v==='string'?[...v.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ')].slice(0,n).join(''):d,one=(v,l,d)=>l.includes(v)?v:d,int=(v,a,b,d=a)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):d,object=v=>v&&typeof v==='object'&&!Array.isArray(v),array=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
function clean(raw){
 const d=defaults(),s=object(raw)?raw:{};
 for(const k of ['basketball','football']){const x=s[k];if(!object(x))continue;const g=d[k];g.title=S(x.title,50,g.title);g.teams=g.teams.map((v,i)=>S(x.teams?.[i],28,v));g.players=g.players.map((row,i)=>row.map((v,j)=>S(x.players?.[i]?.[j],24,v)));g.events=array(x.events,150).filter(v=>object(v)&&(k==='basketball'?bball:football).includes(v.type)).map(v=>({team:int(v.team,0,1),player:int(v.player,0,4),type:v.type,yards:k==='football'&&['Complete pass','Rush'].includes(v.type)?int(v.yards,-99,99,0):0,receiver:k==='football'&&v.type==='Complete pass'&&Number.isInteger(v.receiver)&&v.receiver>=0&&v.receiver<5&&v.receiver!==v.player?v.receiver:null,period:int(v.period,1,8,1)}))}
 if(object(s.scouting)){const x=s.scouting;d.scouting.title=S(x.title,50,d.scouting.title);if(Array.isArray(x.criteria)&&x.criteria.length)d.scouting.criteria=array(x.criteria,8).filter(object).map(c=>({name:S(c.name,45),weight:int(c.weight,1,5,1),rating:int(c.rating,1,5,3),note:S(c.note,180)}));if(!d.scouting.criteria.length)d.scouting.criteria=defaults().scouting.criteria}
 if(object(s.recap)){const x=s.recap;d.recap={sport:one(x.sport,['basketball','football'],'basketball'),headline:S(x.headline,70,'Postgame notes'),context:S(x.context,240),observations:S(x.observations,400),next:S(x.next,240)}}
 if(object(s.calls)){const x=s.calls;d.calls.title=S(x.title,50,d.calls.title);d.calls.sport=one(x.sport,['basketball','football'],'basketball');d.calls.entries=array(x.entries,100).filter(object).map(v=>({period:int(v.period,1,8,1),clock:/^\d{1,2}:[0-5]\d$/.test(v.clock||'')?v.clock:'',call:S(v.call,90),status:one(v.status,callStates,'Recorded'),review:S(v.review,180)}))}
 return d
}
const basketRow=()=>({pts:0,fgm:0,fga:0,threem:0,threea:0,ftm:0,fta:0,reb:0,ast:0,stl:0,blk:0,to:0,foul:0});
const footRow=()=>({pts:0,comp:0,att:0,passyd:0,ints:0,rushes:0,rushyd:0,rec:0,recyd:0,sacks:0,tackles:0,td:0,fg:0,xp:0,two:0,safety:0});
function stats(g,sport){const make=sport==='basketball'?basketRow:footRow,teams=[make(),make()],players=[Array.from({length:5},make),Array.from({length:5},make)];
 for(const e of g.events){const t=teams[e.team],p=players[e.team][e.player];const add=(key,n=1,who=p)=>{t[key]+=n;who[key]+=n};if(sport==='basketball'){
 if(e.type==='2 made'||e.type==='2 missed'){add('fga');if(e.type==='2 made'){add('fgm');add('pts',2)}}
 else if(e.type==='3 made'||e.type==='3 missed'){add('fga');add('threea');if(e.type==='3 made'){add('fgm');add('threem');add('pts',3)}}
 else if(e.type==='FT made'||e.type==='FT missed'){add('fta');if(e.type==='FT made'){add('ftm');add('pts')}}
 else add(({Rebound:'reb',Assist:'ast',Steal:'stl',Block:'blk',Turnover:'to',Foul:'foul'})[e.type]);
 }else{
 if(e.type==='Complete pass'){add('comp');add('att');add('passyd',e.yards);if(e.receiver!==null){add('rec',1,players[e.team][e.receiver]);add('recyd',e.yards,players[e.team][e.receiver])}}
 else if(e.type==='Incomplete pass')add('att');
 else if(e.type==='Interception thrown'){add('att');add('ints')}
 else if(e.type==='Rush'){add('rushes');add('rushyd',e.yards)}
 else if(e.type==='Sack')add('sacks');else if(e.type==='Tackle')add('tackles');
 else{const val=({Touchdown:['td',6],'Field goal':['fg',3],'Extra point':['xp',1],'Two-point conversion':['two',2],Safety:['safety',2]})[e.type];if(val){add(val[0]);add('pts',val[1])}}
 }}
 return {teams,players}
}
function rubric(g){const total=g.criteria.reduce((s,c)=>s+c.weight,0),weighted=g.criteria.reduce((s,c)=>s+c.weight*c.rating,0);return {total,weighted,average:total?weighted/total:0,percent:total?100*weighted/(5*total):0,notes:g.criteria.filter(c=>c.note.trim()).length}}
function recap(g,logs){const log=logs[g.sport],s=stats(log,g.sport),a=s.teams[0],b=s.teams[1],summary=log.events.length?log.teams[0]+' '+a.pts+' – '+b.pts+' '+log.teams[1]+' (manual scorebook, '+log.events.length+' recorded events).':'No events recorded in the selected manual scorebook.';
 const fact=log.events.length?(g.sport==='basketball'?log.teams[0]+' field goals '+a.fgm+'/'+a.fga+', '+a.reb+' rebounds; '+log.teams[1]+' field goals '+b.fgm+'/'+b.fga+', '+b.reb+' rebounds.':log.teams[0]+' passing '+a.comp+'/'+a.att+', '+a.passyd+' recorded pass yards, '+a.rushyd+' rush yards; '+log.teams[1]+' passing '+b.comp+'/'+b.att+', '+b.passyd+' recorded pass yards, '+b.rushyd+' rush yards.'):'No stat comparisons available.';
 return [g.headline||'Postgame notes','Manual scorebook snapshot — not official results.',summary,fact,g.context&&'Context (writer notes): '+g.context,g.observations&&'Observations (writer notes): '+g.observations,g.next&&'Next look (writer notes): '+g.next].filter(Boolean).join('\n\n')
}
function callCounts(g){const counts=Object.fromEntries(callStates.map(x=>[x,0]));for(const e of g.entries)counts[e.status]++;return counts}
function exportText(k,s){const g=s[k];if(k==='recap')return recap(g,s);const parts=[g.title];
 if(k==='scouting'){const r=rubric(g);parts.push('Hypothetical weighted rubric: '+r.average.toFixed(2)+'/5; evidence notes: '+r.notes+'/'+g.criteria.length);for(const c of g.criteria)parts.push(c.name+' · weight '+c.weight+' · rating '+c.rating+' · '+c.note)}
 else if(k==='calls'){parts.push('Manual call notebook — not official decisions');for(const [i,e] of g.entries.entries())parts.push((i+1)+'. Period '+e.period+' '+(e.clock||'clock not entered')+' · '+e.call+' · '+e.status+' · '+e.review)}
 else{const r=stats(g,k);parts.push('Manual record: '+g.teams[0]+' '+r.teams[0].pts+' – '+r.teams[1].pts+' '+g.teams[1]);for(let i=0;i<2;i++){parts.push(g.teams[i]+' team: '+JSON.stringify(r.teams[i]));for(let j=0;j<5;j++)parts.push(g.players[i][j]+': '+JSON.stringify(r.players[i][j]))}parts.push('Event log');for(const e of g.events)parts.push('Period '+e.period+' · '+g.teams[e.team]+' · '+g.players[e.team][e.player]+' · '+e.type+(k==='football'&&['Rush','Complete pass'].includes(e.type)?' · '+e.yards+' yards':'')+(e.receiver!==null?' · receiver '+g.players[e.team][e.receiver]:''))}
 return parts.join('\n')
}
return {KEY,tools,bball,football,callStates,defaults,clean,stats,rubric,recap,callCounts,exportText}
});
