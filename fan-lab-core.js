/* Free fan tools: public source data and device-local predictions only. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeFanLab=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const L=['NBA','NFL'],id=v=>/^\d{1,12}$/.test(String(v))?String(v):null;
const num=v=>v==null||v===''||/^(—|-)$/.test(String(v))||!Number.isFinite(Number(String(v).replace(/,/g,'')))?null:Number(String(v).replace(/,/g,''));
const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):null;
const text=v=>typeof v==='string'&&v.length<=180?v:'';
function snapshotPlayers(snap,league){if(!L.includes(league)||time(snap?.asOf)==null)return[];const s=snap?.leagues?.[league];if(!s?.identities||!s?.leaders)return[];return Object.entries(s.identities).filter(([k,v])=>id(k)&&text(v.name)).map(([k,v])=>({id:k,name:v.name,position:text(v.position),stats:Object.fromEntries(Object.entries(s.leaders).map(([metric,rows])=>{const x=Array.isArray(rows)?rows.find(r=>String(r.id)===k):null;return [metric,x&&num(x.value)!=null?{value:num(x.value),rank:Number.isSafeInteger(x.rank)?x.rank:null,teamId:id(x.teamId)}:null]}))})).sort((a,b)=>a.name.localeCompare(b.name))}
function careerSeries(category,key){const idx=category?.cols?.findIndex(x=>x.key===key)??-1;if(idx<0)return[];const valid=(category.rows||[]).filter(r=>Number.isInteger(r.year)&&num(r.stats?.[idx])!==null);const counts=new Map();return valid.map(r=>{const n=(counts.get(r.year)||0)+1;counts.set(r.year,n);return{year:r.year,label:String(r.season||r.year)+(r.team?' · '+r.team:'')+(n>1?' ('+n+')':''),value:num(r.stats[idx])}})}
function normalizeEvents(raw,league,requestedDay){
 if(!L.includes(league)||!Array.isArray(raw?.events)||!/^\d{4}-\d{2}-\d{2}$/.test(requestedDay))return[];
 const seen=new Set(),out=[];for(const event of raw.events){const eventId=id(event.id),start=time(event.date),c=event.competitions?.[0],s=c?.status?.type,cs=c?.competitors,status=text(s?.state);
 if(!eventId||seen.has(eventId)||start==null||!Array.isArray(cs)||cs.length!==2||!['pre','in','post'].includes(status))continue;
 const localDay=new Date(start).toLocaleDateString('sv-SE',{timeZone:'America/New_York'});
 if(localDay!==requestedDay)continue;
 const teams=cs.map(x=>({id:id(x.team?.id),name:text(x.team?.displayName)||text(x.team?.name),side:x.homeAway,score:num(x.score),winner:x.winner===true}));
 if(teams.some(t=>!t.id||!t.name)||teams[0].id===teams[1].id||new Set(teams.map(t=>t.side)).size!==2||teams.some(t=>!['home','away'].includes(t.side)))continue;
 seen.add(eventId);
 const completed=status==='post'&&s.completed===true&&String(s.name||'').toUpperCase()==='STATUS_FINAL';
 let winner=null,tie=false;
 if(completed&&teams.every(t=>t.score!=null&&t.score>=0)){
 const w=teams.filter(t=>t.winner);if(teams[0].score===teams[1].score&&w.length===0)tie=true;
 else if(w.length===1&&w[0].score>teams.find(t=>t!==w[0]).score)winner=w[0].id;
 }
 out.push({league,eventId,day:requestedDay,start,status,teams,completed,winner,tie,detail:text(s?.detail)});
 }
 return out;
}
function makePick(event,teamId,now=Date.now()){if(!event||event.status!=='pre'||event.start<=now||!event.teams.some(t=>t.id===teamId))return null;return {league:event.league,eventId:event.eventId,day:event.day,start:event.start,teamId,when:now,names:event.teams.map(t=>t.name),team:event.teams.find(t=>t.id===teamId).name}}
function settle(pick,event){if(!pick||!event||pick.league!==event.league||pick.eventId!==event.eventId||pick.day!==event.day||pick.start!==event.start||!Number.isFinite(pick.when)||pick.when>=event.start||!event.teams.some(t=>t.id===pick.teamId))return 'unverified';if(!event.completed)return 'pending';if(event.tie)return 'void';if(!event.winner)return 'unverified';return event.winner===pick.teamId?'correct':'incorrect'}
function summarize(entries){const n={correct:0,incorrect:0,pending:0,void:0,unverified:0};for(const x of entries){if(Object.hasOwn(n,x))n[x]++;}return{...n,graded:n.correct+n.incorrect,accuracy:n.correct+n.incorrect?100*n.correct/(n.correct+n.incorrect):null}}
return{snapshotPlayers,careerSeries,normalizeEvents,makePick,settle,summarize};
});