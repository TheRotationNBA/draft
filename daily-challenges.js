
;(function(root){
'use strict';
const TYPES=['trivia','gm','prediction'],LEAGUES=['NBA','NFL'],TRIVIA=['NBA','NFL','Movies'],KEYS={trivia:'scopeDailyTriviaV1',gm:'scopeDailyGMV1',prediction:'scope.fanlab.predictions.v1'};
function day(ms=Date.now()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ms),get=x=>p.find(y=>y.type===x).value;return get('year')+'-'+get('month')+'-'+get('day')}
function ordinal(date){if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NaN;const t=Date.parse(date+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===date?t/86400000:NaN}
function dateAt(n){return new Date(n*86400000).toISOString().slice(0,10)}
function week(date){const n=ordinal(date);if(!Number.isFinite(n))return null;const start=n-(new Date(n*86400000).getUTCDay()+6)%7;return{start:dateAt(start),end:dateAt(start+6)}}
function get(store,key){try{return JSON.parse(store?.getItem(key)||'null')}catch{return null}}
function validAt(at,date,now){return Number.isFinite(at)&&at>0&&at<=now&&at<=8640000000000000&&day(at)===date}
function records(store,gmCore,now=Date.now()){
 const today=day(now),todayN=ordinal(today),events=[],seen=new Set(),allowed=d=>{const q=todayN-ordinal(d);return Number.isFinite(q)&&q>=0&&q<365};
 const add=(kind,date,league,at,score)=>{const k=kind+'|'+date+'|'+league;if(seen.has(k))return;seen.add(k);events.push({kind,date,league,at,score})};
 const trivia=get(store,KEYS.trivia);if(Array.isArray(trivia))for(const r of trivia.slice().sort((a,b)=>(a?.at||0)-(b?.at||0)))if(r&&TRIVIA.includes(r.league)&&allowed(r.date)&&validAt(r.at,r.date,now)&&[0,25,50,75,100].includes(r.score))add('trivia',r.date,r.league,r.at,r.score);
 const gm=get(store,KEYS.gm);if(Array.isArray(gm)&&gmCore?.stored)for(const r of gm.slice().sort((a,b)=>(a?.at||0)-(b?.at||0))){
  if(!r||!LEAGUES.includes(r.sport)||!allowed(r.date)||!validAt(r.at,r.date,now))continue;const result=gmCore.stored(r,r.date,r.sport)?.result;if(result&&Number.isInteger(result.score)&&result.score>=0&&result.score<=100)add('gm',r.date,r.sport,r.at,result.score)
 }
 const p=get(store,KEYS.prediction);if(Array.isArray(p?.picks))for(const r of p.picks.slice().sort((a,b)=>(a?.when||0)-(b?.when||0))){
  if(!r||!LEAGUES.includes(r.league)||!allowed(r.day)||!validAt(r.when,r.day,now)||!Number.isFinite(r.start)||r.start<=r.when||r.start>8640000000000000||day(r.start)!==r.day||!/^\d+$/.test(String(r.eventId))||!/^\d+$/.test(String(r.teamId)))continue;
  add('prediction',r.day,r.league,r.when,null)
 }
 return events.sort((a,b)=>a.date.localeCompare(b.date)||a.kind.localeCompare(b.kind)||a.league.localeCompare(b.league))
}
function metrics(events,today){
 const byDate=new Map(),byWeek=new Map(),todayN=ordinal(today);
 for(const e of events){const n=ordinal(e.date);if(!Number.isFinite(n)||n>todayN||!TYPES.includes(e.kind))continue;if(!byDate.has(e.date))byDate.set(e.date,new Set());byDate.get(e.date).add(e.kind)}
 const active=[...byDate.keys()].sort(),present=new Set(active),currentStart=present.has(today)?todayN:todayN-1;let current=0;for(let n=currentStart;present.has(dateAt(n));n--)current++;
 let longest=0,run=0,previous=null;for(const date of active){const n=ordinal(date);run=previous!==null&&n===previous+1?run+1:1;longest=Math.max(longest,run);previous=n;const w=week(date);if(!byWeek.has(w.start))byWeek.set(w.start,{...w,days:0,categories:0,trivia:0,gm:0,prediction:0});const row=byWeek.get(w.start),set=byDate.get(date);row.days++;row.categories+=set.size;for(const k of set)row[k]++}
 const weeks=[...byWeek.values()].sort((a,b)=>b.days-a.days||b.categories-a.categories||b.start.localeCompare(a.start)),todayKinds=byDate.get(today)||new Set(),currentWeek=week(today);
 return {current,longest,activeDays:active.length,todayKinds:[...todayKinds],weeks,currentWeek,currentWeekRecord:byWeek.get(currentWeek?.start)||{...currentWeek,days:0,categories:0,trivia:0,gm:0,prediction:0}}
}
const api={day,ordinal,week,records,metrics,KEYS};
if(typeof module==='object'&&module.exports)module.exports=api;
if(!root.document)return;
const d=root.document,app=d.getElementById('dc-app'),status=d.getElementById('dc-status');if(!app)return;
const e=(tag,t='',cls='')=>{const x=d.createElement(tag);x.textContent=t;if(cls)x.className=cls;return x},add=(x,...kids)=>{x.append(...kids);return x},link=(t,href)=>{const a=e('a',t);a.href=href;return a},panel=(title,desc)=>add(e('section','','dc-panel'),e('h2',title),e('p',desc,'dc-muted')),links=(items)=>add(e('div','','dc-links'),...items.map(x=>link(...x)));
function stat(label,value){return add(e('div','','dc-stat'),e('strong',String(value)),e('span',label))}
function statePanel(title,desc,kind,todayEvents,items){const p=panel(title,desc),done=todayEvents.filter(x=>x.kind===kind);
 p.append(e('p',done.length?'✓ Completed today · '+done.map(x=>x.league).join(' / '):'Not completed today',done.length?'dc-ok':'dc-muted'),links(items));if(kind==='trivia'||kind==='gm')for(const r of done)p.append(e('p',r.league+' first completed score: '+r.score+'/100','dc-muted'));return p
}
let shown;
function render(){
 const now=Date.now(),today=day(now);shown=today;let store;
 try{store=root.localStorage;store.getItem(KEYS.trivia);status.textContent='Today: '+today+' Eastern · Your local records are not worldwide rankings.'}catch{status.textContent='Browser storage unavailable. Your activity cannot be read on this device.'}
 const entries=records(store,root.ScopeGMLab,now),m=metrics(entries,today),todayEvents=entries.filter(x=>x.date===today);
 const tiles=add(e('div','','dc-statbar'),stat('Current streak (days)',m.current),stat('Best recorded streak',m.longest),stat('Today’s activities',m.todayKinds.length+'/3'),stat('This week’s active days',m.currentWeekRecord.days+'/7'));
 const tasks=add(e('div','','dc-grid'),
   statePanel('Daily trivia','One question per category from the existing 750-question bank. The first same-day completion counts for each category. Hints still affect points.','trivia',todayEvents,TRIVIA.map(x=>['Play '+x+' trivia','./football.html?quotes='+x+'&daily=1#home'])),
   statePanel('Daily GM challenge','Same dated fictional credit puzzle for every device in each sport. Complete today’s puzzle today; archive games do not count toward a streak.','gm',todayEvents,LEAGUES.map(x=>['Play '+x+' GM Lab','./gm-lab.html?view=daily&sport='+x+'&date='+today])),
   statePanel('Daily game predictions','Choose a team in an upcoming game on today’s ESPN schedule. The first valid same-day pick counts, independent of whether it wins. No scheduled game? Play the other challenges.','prediction',todayEvents,LEAGUES.map(x=>['Pick '+x+' games','./fan-lab.html?view=predict&league='+x]))
 );
 const history=panel('Personal weekly standings','Rank your own saved weeks by distinct active days, then number of challenge categories completed (one credit per category per day, max 21). This prevents repeated plays from inflating a week. An active day needs any one of the three categories; today’s streak may still be extended.');
 history.classList.add('dc-wide');
 history.append(e('p','Current week: '+m.currentWeek.start+' – '+m.currentWeek.end+' Eastern · '+m.currentWeekRecord.days+'/7 active days · '+m.currentWeekRecord.categories+'/21 category completions.'));
 if(m.weeks.length){const table=e('table'),thead=e('thead'),tr=e('tr');for(const col of ['Personal rank','Week starting','Active days','Categories','Trivia days','GM days','Prediction days']){const th=e('th',col);th.scope='col';tr.append(th)}thead.append(tr);table.append(thead);const tbody=e('tbody');
  m.weeks.forEach((w,i)=>{const row=e('tr','',w.start===m.currentWeek.start?'current':'');for(const value of [i+1,w.start,w.days,w.categories,w.trivia,w.gm,w.prediction])row.append(e('td',String(value)));tbody.append(row)});table.append(tbody);history.append(add(e('div','','dc-table'),table))
 }else history.append(e('p','No qualifying local activity yet. Complete today’s trivia, GM puzzle or prediction to start your streak.','dc-muted'));
 history.append(e('p','History is limited to available saved records (up to 365 days of activity; older prediction history may be capped). Older trivia/GM attempts before this tracker was introduced are not retroactively awarded.','dc-muted'));
 const ranked=panel('Verified community weekly rankings','The existing server-ranked six-question Daily Challenge has its own real weekly leaderboard. Choose Weekly in that leaderboard. Local trivia, GM and predictions above are private and do not enter the public standings.');
 ranked.append(links([['Play server-ranked daily challenge','./football.html?competition=Daily%20Challenge#home'],['Weekly community leaderboard','./football.html?competition=Leaderboard#home'],['Prediction accuracy history','./fan-lab.html?view=predict']]));
 app.replaceChildren(tiles,tasks,history,ranked)
}
render();root.addEventListener('storage',render);root.addEventListener('pageshow',render);d.addEventListener('visibilitychange',()=>{if(!d.hidden)render()});root.setInterval(()=>{if(shown!==day())render()},30000);
})(typeof window!=='undefined'?window:globalThis);
