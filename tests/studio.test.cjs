const test=require('node:test'),assert=require('node:assert/strict'),C=require('../sports-studio-core.js');
const teams=[{abbr:'A',record:'5-5',group:'East'},{abbr:'B',record:'6-4',group:'East'},{abbr:'C',record:'2-8-1',group:'West'}];
test('record projections count each upcoming game once for both teams',()=>{let g={id:'1',a:'A',b:'B',phase:'pre'};let r=C.project(teams,[g,g,{...g,id:'2',phase:'post'}],{'1':'A','2':'B'},'NBA');assert.equal(r.find(x=>x.abbr==='A').projection,'6-5');assert.equal(r.find(x=>x.abbr==='B').projection,'6-5');assert.equal(teams[0].record,'5-5');assert.equal(C.project(teams,[g],{'1':'TIE'},'NFL').find(x=>x.abbr==='B').projection,'6-4-1');assert.equal(C.project(teams,[g],{'1':'TIE'},'NBA').find(x=>x.abbr==='A').projection,'5-5')});
test('draft movement, new entries, duplicates',()=>assert.deepEqual(C.draftRows({prior:['A','B'],current:[{name:'B',rank:1},{name:'A',rank:2},{name:'C',rank:3},{name:'A',rank:4}]}).map(x=>x.change),[1,-1,null]));
test('only matching finals grade picks; no unreported scores',()=>{const p={id:'1',league:'NBA',a:'A',b:'B',choice:'A'},g={id:'1',s:'NBA',a:'A',b:'B',phase:'post',sa:99,sb:90};assert.equal(C.gradePicks([p],[g])[0].result,'Correct');assert.equal(C.gradePicks([p],[{...g,phase:'in'}])[0].result,'Pending / not verified');assert.equal(C.gradePicks([p],[{...g,sa:null}])[0].result,'Pending / not verified');assert.equal(C.gradePicks([{...p,a:'C'}],[g])[0].result,'Pending / not verified');assert.equal(C.gradePicks([p],[{...g,sb:100}])[0].result,'Incorrect')});
test('rivalry counts actual played games only',()=>{const g={a:'A',b:'B',phase:'post',sa:90,sb:100};assert.equal(C.series([g,{...g,phase:'pre'}],'A','B').winsB,1)});
test('quarter progression does not invent missing periods',()=>{const a={linescores:[{value:20},{value:25},{value:null}]},b={linescores:[{value:19},{value:22},{value:10}]};assert.deepEqual(C.quarters([a,b]).map(r=>r.cumulative),[[20,19],[45,41]])});
test('strict calendar dates and bounded record parsing',()=>{assert.equal(C.date('2026-02-30'),null);assert.equal(C.shift('2026-12-31',1),'2027-01-01');assert.deepEqual(C.record('12-3-1'),{w:12,l:3,t:1});assert.equal(C.record('unknown'),null)});

const D=require('../sports-dynasty-core.js'),snap=require('../sports-season-snapshot.json');
test('division leaders precede wild cards regardless of record; ties are flagged',()=>{
 const teams=snap.leagues.NFL.teams;
 const rows=teams.map(t=>({...t,pct:D.divFor(t.abbr)==='AFC East'?.9:.2}));
 const afc=D.seedRows(rows,'NFL','AFC');
 assert.equal(afc.length,16);assert.equal(new Set(afc.slice(0,4).map(t=>t.division)).size,4);
 assert.ok(afc.slice(0,4).every(t=>t.zone==='Division lead'));
 assert.ok(afc.slice(4,7).every(t=>t.zone==='Wild card'));
 assert.ok(afc.every(t=>t.tie));assert.equal(afc[4].pct,.9);
 const nba=D.seedRows(snap.leagues.NBA.teams,'NBA','Eastern Conference');
 assert.equal(nba.filter(t=>t.zone==='Direct playoff').length,6);
 assert.equal(nba.filter(t=>t.zone==='Play-in').length,4);
});
test('balanced synthetic schedules have correct game count and no self-matchups',()=>{
 for(const league of ['NBA','NFL']){
  const teams=D.validTeams(snap.leagues[league].teams,league);
  for(let y=0;y<6;y++){
   const matches=D.schedule(teams,league,y),total=league==='NBA'?82:17,counts=Object.fromEntries(teams.map(t=>[t.abbr,0]));
   for(const [a,b] of matches){assert.notEqual(a,b);counts[a]++;counts[b]++}
   assert.ok(Object.values(counts).every(n=>n===total));assert.equal(matches.length,teams.length*total/2);
   if(league==='NFL') for(const t of teams)assert.equal(matches.filter(([a,b])=>(a===t.abbr||b===t.abbr)&&D.divFor(a)===D.divFor(b)).length,6);
  }
 }
});
test('seeded dynasty is reproducible, conserves league wins and losses, and generates full postseasons',()=>{
 for(const league of ['NBA','NFL']){
  const teams=snap.leagues[league].teams,opts={team:teams[0].abbr,years:3,seed:9876,strategies:['contend','develop','balanced']};
  const first=D.simulate(teams,league,opts);assert.deepEqual(first,D.simulate(teams,league,opts));
  for(const h of first.history){const all=Object.values(h.standings).flat(),total=league==='NBA'?82:17;
   assert.ok(all.every(t=>t.w+t.l+t.t===total));assert.equal(all.reduce((s,t)=>s+t.w,0),all.reduce((s,t)=>s+t.l,0));
   assert.equal(all.length,teams.length);
   assert.equal(h.rounds.length,league==='NBA'?21:13);assert.equal(h.rounds.at(-1).winner,h.champion);
   assert.ok(h.finalists.includes(h.champion));
   assert.equal(h.finish==='Champion',h.champion===opts.team);
  }
  assert.notDeepEqual(first,D.simulate(teams,league,{...opts,seed:9877}));
  assert.notDeepEqual(first,D.simulate(teams,league,{...opts,strategies:['reset','reset','reset']}));
 }
});
test('missing league snapshot and invalid user settings do not simulate fictitious teams',()=>{
 assert.throws(()=>D.simulate([], 'NFL',{}),/complete league/);
 const teams=snap.leagues.NFL.teams;
 assert.throws(()=>D.simulate(teams,'NFL',{team:teams[0].abbr,years:0,seed:1,strategies:[]}),/valid team/);
 assert.throws(()=>D.simulate(teams,'NFL',{team:teams[0].abbr,years:1,seed:1,strategies:['unknown']}),/strategy/);
});
