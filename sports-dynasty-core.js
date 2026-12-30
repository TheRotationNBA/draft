/* Team-level hypothetical dynasty simulation. No real future games or transactions are fabricated as fact. */
;(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./sports-studio-core.js'):root.ScopeStudio);if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeDynasty=api})(typeof window!=='undefined'?window:globalThis,function(C){
'use strict';
const NFL_DIV={
'AFC East':['BUF','MIA','NE','NYJ'],'AFC North':['BAL','CIN','CLE','PIT'],'AFC South':['HOU','IND','JAX','TEN'],'AFC West':['DEN','KC','LAC','LV'],
'NFC East':['DAL','NYG','PHI','WSH'],'NFC North':['CHI','DET','GB','MIN'],'NFC South':['ATL','CAR','NO','TB'],'NFC West':['ARI','LAR','SEA','SF']};
const divFor=abbr=>Object.keys(NFL_DIV).find(d=>NFL_DIV[d].includes(abbr==='WAS'?'WSH':abbr==='JAC'?'JAX':abbr))||'';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}};
const strategies={balanced:{label:'Balanced growth',now:.02,later:.06},contend:{label:'Win now',now:.30,later:-.23},develop:{label:'Develop young talent',now:-.12,later:.26},reset:{label:'Rebuild',now:-.30,later:.39}};
const groupOf=(r,l)=>l==='NFL'?(divFor(r.abbr).slice(0,3)||r.group||''):(/east/i.test(r.group)?'Eastern Conference':/west/i.test(r.group)?'Western Conference':'');
function seedRows(rows,l,group){
 const all=rows.filter(r=>groupOf(r,l)===group),sorted=[...all].sort((a,b)=>b.pct-a.pct||a.abbr.localeCompare(b.abbr));
 let seeded=sorted,leaders=[];
 if(l==='NFL'){
 const ds=Object.keys(NFL_DIV).filter(k=>k.startsWith(group+' '));if(ds.length!==4||ds.some(d=>!sorted.some(r=>divFor(r.abbr)===d)))return [];
 leaders=ds.map(d=>sorted.find(r=>divFor(r.abbr)===d)).sort((a,b)=>b.pct-a.pct||a.abbr.localeCompare(b.abbr));
 const leaderSet=new Set(leaders.map(r=>r.abbr));seeded=[...leaders,...sorted.filter(r=>!leaderSet.has(r.abbr))];
 }
 return seeded.map((r,i)=>{const leader=l==='NFL'&&leaders.includes(r);const tied=all.some(x=>x!==r&&Math.abs(x.pct-r.pct)<1e-10);return {...r,seed:i+1,division:divFor(r.abbr),tie:tied,zone:l==='NBA'?(i<6?'Direct playoff':i<10?'Play-in':'Outside'):(leader?'Division lead':i<7?'Wild card':'Outside')}});
}
function validTeams(teams,l){
 const n=l==='NBA'?30:l==='NFL'?32:0;
 if(!n||!Array.isArray(teams)||teams.length!==n||new Set(teams.map(t=>t.abbr)).size!==n)throw Error('A complete league snapshot is required.');
 const groups=l==='NBA'?['Eastern Conference','Western Conference']:['AFC','NFC'];
 if(groups.some(g=>teams.filter(t=>groupOf(t,l)===g).length!==n/2))throw Error('Conference membership is incomplete.');
 if(l==='NFL'&&Object.keys(NFL_DIV).some(d=>teams.filter(t=>divFor(t.abbr)===d).length!==4))throw Error('Division membership is incomplete.');
 return teams.map(t=>{let rec=C.record(t.record);if(!rec||!(rec.w+rec.l+rec.t)||!t.name)throw Error('Published records are incomplete.');
 const rate=clamp(C.pct(rec),.07,.93),points=C.num(t.metrics?.points?.value),allowed=C.num(t.metrics?.allowed?.value),margin=points===null||allowed===null?null:(points-allowed);
 // Regress early records to the mean and incorporate the measured scoring margin when present.
 let recordStrength=Math.log(rate/(1-rate))*.70,scoreStrength=margin===null?recordStrength:clamp(margin/(l==='NBA'?10:14),-1.6,1.6);
 return {abbr:t.abbr,name:t.name,group:groupOf(t,l),strength:clamp(.65*recordStrength+.35*scoreStrength,-1.8,1.8)};}).sort((a,b)=>a.abbr.localeCompare(b.abbr));
}
function roundRobin(a){const ring=[...a],rounds=[];for(let i=0;i<ring.length-1;i++){let round=[];for(let k=0;k<ring.length/2;k++)round.push([ring[k],ring[ring.length-1-k]]);rounds.push(round);ring.splice(1,0,ring.pop())}return rounds;}
function schedule(teams,l,year=0){
 let out=[],cross=(a,b)=>{for(let x of a)for(let y of b)out.push([x,y])};
 if(l==='NBA'){
 const rounds=roundRobin(teams.map(t=>t.abbr));for(let r=0;r<82;r++)out.push(...rounds[(r+year*7)%rounds.length]);return out;
 }
 const parts=['AFC','NFC'].map(c=>Object.keys(NFL_DIV).filter(d=>d.startsWith(c+' ')).map(d=>teams.filter(t=>divFor(t.abbr)===d).sort((a,b)=>b.strength-a.strength||a.abbr.localeCompare(b.abbr)).map(t=>t.abbr)));
 const matchings=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]],full=year%3;
 for(let conf of parts){
 for(let d of conf)for(let round of roundRobin(d))for(let p of round)out.push(p,p);
 for(let k=0;k<3;k++)for(let [i,j] of matchings[k]){if(k===full)cross(conf[i],conf[j]);else for(let r=0;r<4;r++)out.push([conf[i][r],conf[j][r]])}
 }
 for(let i=0;i<4;i++){cross(parts[0][i],parts[1][(i+year)%4]);for(let rank=0;rank<4;rank++)out.push([parts[0][i][rank],parts[1][(i+year+1)%4][rank]])}
 return out;
}
function simulate(teams,l,opts={}){
 const base=validTeams(teams,l),target=String(opts.team||''),years=Number(opts.years),seed=Number(opts.seed);
 if(!base.some(t=>t.abbr===target)||!Number.isInteger(years)||years<1||years>6||!Number.isInteger(seed)||seed<1||seed>2147483647)throw Error('Select a valid team, seed and one to six seasons.');
 const approach=Array.isArray(opts.strategies)?opts.strategies.slice(0,years):[];
 if(approach.length!==years||approach.some(s=>!Object.prototype.hasOwnProperty.call(strategies,s)))throw Error('Choose a strategy for every season.');
 const random=rnd(seed),roll=()=>random()+random()+random()-1.5,rows=base.map(t=>({...t})),picked=rows.find(t=>t.abbr===target),history=[];
 for(let y=0;y<years;y++){
 const strategy=strategies[approach[y]];picked.strength=clamp(picked.strength+strategy.now,-2.1,2.1);
 const stats=new Map(rows.map(t=>[t.abbr,{...t,w:0,l:0,t:0,pct:0}])),play=(a,b)=>random()<1/(1+Math.exp(stats.get(b).strength-stats.get(a).strength))?a:b;
 const matches=schedule(rows,l,y);
 for(let [a,b] of matches){const x=stats.get(a),z=stats.get(b);if(l==='NFL'&&random()<.003){x.t++;z.t++;continue}const w=play(a,b),loser=w===a?b:a;stats.get(w).w++;stats.get(loser).l++}
 for(let r of stats.values()){r.pct=C.pct(r);r.record=r.w+'-'+r.l+(r.t?'-'+r.t:'');}
 const results=[...stats.values()],rounds=[],groups=l==='NBA'?['Eastern Conference','Western Conference']:['AFC','NFC'],seeds={},stages=Object.fromEntries(rows.map(t=>[t.abbr,'Missed postseason']));
 function matchup(a,b,round,group,best=1){let wins=0,losses=0,need=(best+1)/2;while(wins<need&&losses<need){if(play(a,b)===a)wins++;else losses++}let winner=wins>losses?a:b,loser=winner===a?b:a;rounds.push({round,group,a,b,score:wins+'–'+losses,winner});stages[loser]=round;return winner;}
 const finalists=[];
 for(const group of groups){
 // Seed rows apply the league's structural qualification rules; tied records use alphabetical order, not official tiebreakers.
 const ordered=seedRows(results,l,group);seeds[group]=ordered;
 if(l==='NBA'){
  const s=ordered.map(r=>r.abbr),seven=matchup(s[6],s[7],'Play-in: 7 vs 8',group),lower=matchup(s[8],s[9],'Play-in: 9 vs 10',group),loser=seven===s[6]?s[7]:s[6],eight=matchup(loser,lower,'Play-in: final spot',group);
  const first=[matchup(s[0],eight,'First round',group,7),matchup(s[3],s[4],'First round',group,7),matchup(s[2],s[5],'First round',group,7),matchup(s[1],seven,'First round',group,7)];
  const next=[matchup(first[0],first[1],'Conference semifinals',group,7),matchup(first[2],first[3],'Conference semifinals',group,7)];finalists.push(matchup(next[0],next[1],'Conference final',group,7));
 }else{
  const s=ordered.slice(0,7).map(r=>r.abbr),wild=[matchup(s[1],s[6],'Wild card',group),matchup(s[2],s[5],'Wild card',group),matchup(s[3],s[4],'Wild card',group)];
  wild.sort((a,b)=>s.indexOf(a)-s.indexOf(b));const next=[matchup(s[0],wild[2],'Divisional round',group),matchup(wild[0],wild[1],'Divisional round',group)];finalists.push(matchup(next[0],next[1],'Conference final',group));
 }
 }
 const champion=matchup(finalists[0],finalists[1],'Championship','League',l==='NBA'?7:1);stages[champion]='Champion';
 const current=stats.get(target),position=Object.values(seeds).flat().find(r=>r.abbr===target);
 history.push({year:y+1,strategy:approach[y],record:current.record,wins:current.w,losses:current.l,ties:current.t,seed:position?.seed,zone:position?.zone,finish:stages[target],champion,finalists,standings:seeds,rounds,games:matches.length});
 for(let t of rows)t.strength=clamp(t.strength*.80+roll()*.33+(t.abbr===target?strategy.later:0),-2.1,2.1);
 }
 return {version:1,league:l,team:target,seed,years,strategy:approach,history};
}
return {NFL_DIV,divFor,groupOf,seedRows,strategies,validTeams,schedule,simulate};
});
