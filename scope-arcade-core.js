
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeArcade=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const GAMES=[
 {id:'roster-relay',name:'Roster Relay',tag:'Know your teams',description:'Six player cards. Select their snapshot franchise AND listed position on each card.'},
 {id:'memory',name:'Court & Field Memory',tag:'Train your memory',description:'Reveal eight cards; connect each player to their snapshot club. Four pairs. No timer.'},
 {id:'draft-order',name:'Draft Time Machine',tag:'Rebuild history',description:'Put five real draft selections in their original pick order.'},
 {id:'stat-sprint',name:'Stat Sprint',tag:'Read the numbers',description:'Five higher-stat matchups from a dated ESPN regular-season snapshot.'},
 {id:'film-lockbox',name:'Film Lockbox',tag:'Think like a detective',description:'Assign four titles to four overlapping film-credit clues. Solve the whole lockbox.'}
],SPORTS=['NBA','NFL'],KEY='scope.arcade.v1';
function day(ms=Date.now()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ms),get=t=>p.find(x=>x.type===t).value;return get('year')+'-'+get('month')+'-'+get('day')}
function ord(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return NaN;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/86400000:NaN}
function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}}
function shuffled(arr,r){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const clean=s=>typeof s==='string'&&s.trim().length>0&&s.length<180?s.trim():'',https=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
function roster(data,sport){
 if(!SPORTS.includes(sport))return [];
 const list=[],teamNames=new Set();for(const [team,t] of Object.entries(data?.[sport]?.teams||{})){const name=clean(t?.name);if(!name||teamNames.has(name)||!Array.isArray(t.roster))continue;teamNames.add(name);
 for(const p of t.roster){const player=clean(p?.name),position=clean(p?.pos);if(!player||!position)continue;list.push({name:player,team,nameTeam:name,position,source:https(t.link)})}}
 const counts=new Map();for(const p of list)counts.set(p.name.toLowerCase(),(counts.get(p.name.toLowerCase())||0)+1);
 return list.filter(p=>counts.get(p.name.toLowerCase())===1)
}
function relay(data,sport,r){
 const pool=roster(data,sport),teams=[...new Set(pool.map(p=>p.nameTeam))],positions=[...new Set(pool.map(p=>p.position))];if(pool.length<6||teams.length<3||positions.length<3)return null;
 const questions=shuffled(pool,r).slice(0,6).map(p=>({...p,teamOptions:shuffled([p.nameTeam,...shuffled(teams.filter(t=>t!==p.nameTeam),r).slice(0,2)],r),positionOptions:shuffled([p.position,...shuffled(positions.filter(t=>t!==p.position),r).slice(0,2)],r)}));
 return {kind:'roster-relay',questions,sourceText:clean(data.snapshot)||'Published Playbook roster snapshot; not a live roster feed.'}
}
function memory(data,sport,r){
 const pool=shuffled(roster(data,sport),r),teams=new Set(),players=[];for(const p of pool){if(teams.has(p.team))continue;teams.add(p.team);players.push(p);if(players.length===4)break}if(players.length!==4)return null;
 const cards=shuffled(players.flatMap((p,i)=>[{id:i+'p',pair:i,kind:'Player',label:p.name},{id:i+'t',pair:i,kind:'Club',label:p.nameTeam}]),r);
 return {kind:'memory',cards,players,sourceText:clean(data.snapshot)||'Published Playbook roster snapshot; not a live roster feed.'}
}
function draft(hist,sport,r){
 const options=(Array.isArray(hist)?hist:[]).filter(y=>y?.sport===sport&&Number.isInteger(y.year)&&Array.isArray(y.players)&&y.players.filter(p=>Number.isInteger(p[0])&&p[0]>=1&&p[0]<=25&&clean(p[1])).length>=5&&https(y.source));if(!options.length)return null;
 const year=options[Math.floor(r()*options.length)],unique=new Map();for(const p of year.players){if(Number.isInteger(p[0])&&p[0]>=1&&p[0]<=25&&clean(p[1])&&!unique.has(p[0]))unique.set(p[0],{pick:p[0],name:p[1]})}
 if(unique.size<5)return null;let rows=shuffled([...unique.values()],r).slice(0,5),ordered=rows.slice().sort((a,b)=>a.pick-b.pick);if(rows.every((p,i)=>p.pick===ordered[i].pick))rows=rows.slice(1).concat(rows[0]);
 return {kind:'draft-order',year:year.year,rows,source:https(year.source),dataSource:https(year.dataSource),sourceText:'Published historical draft picks; actual selection order, not a simulated redraft.'}
}
const METRIC={pointsPerGame:'Points per game',reboundsPerGame:'Rebounds per game',assistsPerGame:'Assists per game',stealsPerGame:'Steals per game',blocksPerGame:'Blocks per game',threePointFieldGoalsMadePerGame:'Three-pointers per game',points:'Total points',passingYards:'Passing yards',rushingYards:'Rushing yards',receivingYards:'Receiving yards',passingTouchdowns:'Passing touchdowns',rushingTouchdowns:'Rushing touchdowns',receivingTouchdowns:'Receiving touchdowns',sacks:'Sacks',tackles:'Tackles',interceptions:'Interceptions',receptions:'Receptions'};
function statSprint(snap,sport,r){
 const s=snap?.leagues?.[sport];if(!s||!Number.isFinite(Date.parse(snap?.asOf)))return null;const choices=[];
 for(const [k,v] of Object.entries(s.leaders||{})){if(!METRIC[k]||!Array.isArray(v))continue;const first=new Map();for(const p of v){const name=clean(s.identities?.[p?.id]?.name);if(name&&Number.isFinite(p?.value)&&p.value>=0&&!first.has(name))first.set(name,{name,value:Math.round(p.value*10)/10})}
 const rows=[...first.values()];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)if(rows[i].value!==rows[j].value)choices.push({metric:METRIC[k],rows:[rows[i],rows[j]]});
 }
 if(choices.length<5)return null;
 const cards=[],used=new Set();for(const q of shuffled(choices,r)){const k=q.metric+'|'+q.rows.map(x=>x.name).sort().join('|');if(used.has(k))continue;used.add(k);cards.push({...q,rows:shuffled(q.rows,r)});if(cards.length===5)break}
 return {kind:'stat-sprint',questions:cards,asOf:snap.asOf,source:'https://www.espn.com/'+sport.toLowerCase()+'/stats',sourceText:'ESPN regular-season leader snapshot · '+snap.asOf.slice(0,10)+' UTC. Not a live stat feed. Values rounded to one decimal.'}
}
function films(data){const list=[],seen=new Set();for(const f of Array.isArray(data?.movies)?data.movies:[]){const title=clean(f?.[1]),year=Number(f?.[2]),genre=clean(f?.[3]),actor=clean(f?.[4]),source=https(f?.[5]);if(!title||!Number.isInteger(year)||year<1900||year>2100||!genre||!actor||!source||seen.has(title))continue;seen.add(title);list.push({title,year,genre,actor,source})}return list}
function gatesFor(f){return[{type:'decade',value:Math.floor(f.year/10)*10,label:'Released in the '+Math.floor(f.year/10)*10+'s'},{type:'year',value:f.year,label:'Released in '+f.year},{type:'genre',value:f.genre,label:'Genre label: '+f.genre},{type:'actor',value:f.actor,label:'Listed cast member: '+f.actor}]}
function matches(f,g){return g.type==='decade'?Math.floor(f.year/10)*10===g.value:g.type==='year'?f.year===g.value:g.type==='genre'?f.genre===g.value:g.type==='actor'?f.actor===g.value:false}
function solutions(rows,rules){let count=0;const walk=(at,used)=>{if(at===rules.length){count++;return}for(let i=0;i<rows.length;i++)if(!used.has(i)&&matches(rows[i],rules[at])){used.add(i);walk(at+1,used);used.delete(i)}};walk(0,new Set());return count}
function filmPuzzle(data,r){
 const pool=films(data);if(pool.length<4)return null;
 for(let tries=0;tries<240;tries++){
  const target=shuffled(pool,r).slice(0,4),rules=target.map(f=>{const gates=gatesFor(f),ambiguous=gates.filter(g=>target.filter(x=>matches(x,g)).length>1);return (ambiguous.length&&r()<.5?shuffled(ambiguous,r):shuffled(gates,r))[0]});
  if(rules.filter(g=>target.filter(f=>matches(f,g)).length>1).length<1||solutions(target,rules)!==1)continue;
  return {kind:'film-lockbox',rows:shuffled(target,r),rules,answer:target.map(f=>f.title),sourceText:'Title, credited cast member, genre label and release year from the existing Playbook’s cited film references. No dialogue is reproduced.'}
 }
 return null
}
function generate(game,sport,date,mode,attempt,inputs){
 if(!GAMES.some(g=>g.id===game)||(!SPORTS.includes(sport)&&game!=='film-lockbox')||!Number.isFinite(ord(date))||!['daily','practice'].includes(mode))return null;
 const r=rng('scope-arcade-v1:'+game+':'+sport+':'+date+':'+(mode==='daily'?'daily':'practice-'+attempt));
 if(game==='roster-relay')return relay(inputs?.playbook,sport,r);
 if(game==='memory')return memory(inputs?.playbook,sport,r);
 if(game==='draft-order')return draft(inputs?.historical,sport,r);
 if(game==='stat-sprint')return statSprint(inputs?.season,sport,r);
 if(game==='film-lockbox')return filmPuzzle(inputs?.playbook,r);
 return null
}
function read(store){try{const rows=JSON.parse(store?.getItem(KEY)||'[]');return Array.isArray(rows)?rows.filter(x=>x&&GAMES.some(g=>g.id===x.game)&&['NBA','NFL','Movies'].includes(x.sport)&&Number.isFinite(ord(x.date))&&['daily','practice'].includes(x.mode)&&Number.isInteger(x.score)&&x.score>=0&&x.score<=100&&Number.isFinite(x.at)).slice(0,1000):[]}catch{return []}}
function record(store,entry){
 const rows=read(store);if(entry.mode==='daily'&&rows.some(x=>x.mode==='daily'&&x.game===entry.game&&x.sport===entry.sport&&x.date===entry.date))return {saved:true,first:false};
 if(entry.mode==='daily'&&day(entry.at)!==entry.date)return {saved:false,first:false,expired:true};
 try{store.setItem(KEY,JSON.stringify([entry,...rows].slice(0,1000)));return {saved:true,first:true}}catch{return {saved:false,first:true}}
}
function progress(rows,game,sport,today){const a=rows.filter(x=>x.game===game&&x.sport===sport),daily=a.filter(x=>x.mode==='daily').sort((x,y)=>y.date.localeCompare(x.date)),practice=a.filter(x=>x.mode==='practice'),dates=new Set(daily.map(x=>x.date));let n=ord(today),streak=0;if(!dates.has(today))n--;while(Number.isFinite(n)&&dates.has(new Date(n*86400000).toISOString().slice(0,10))){streak++;n--}return {today:daily.find(x=>x.date===today)?.score??null,streak,bestDaily:daily.length?Math.max(...daily.map(x=>x.score)):null,bestPractice:practice.length?Math.max(...practice.map(x=>x.score)):null,practiceCount:practice.length}}
return{GAMES,SPORTS,KEY,day,ord,rng,shuffled,roster,generate,films,matches,solutions,read,record,progress};
});
