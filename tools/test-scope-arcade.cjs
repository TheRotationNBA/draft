'use strict';
const assert=require('node:assert/strict'),C=require('../scope-arcade-core.js'),H=require('../playbook-core.js'),D=require('../playbook-data.json'),S=require('../sports-season-snapshot.json');
const data={playbook:D,historical:H.historical,season:S};
assert.equal(C.day(Date.parse('2027-03-14T04:59:00Z')),'2027-03-13');assert.equal(C.day(Date.parse('2027-03-14T05:00:00Z')),'2027-03-14');
assert.equal(C.day(Date.parse('2027-07-04T03:59:00Z')),'2027-07-03');assert.equal(C.day(Date.parse('2027-07-04T04:00:00Z')),'2027-07-04');
let count=0;
for(let d=0;d<365;d++){
 const date=new Date(Date.UTC(2027,0,d+1)).toISOString().slice(0,10);
 for(const game of C.GAMES)for(const sport of game.id==='film-lockbox'?['Movies']:C.SPORTS){
  const g=C.generate(game.id,sport,date,'daily',0,data);assert.ok(g,game.id+' '+date);
  assert.deepEqual(g,C.generate(game.id,sport,date,'daily',9,data));assert.ok(C.generate(game.id,sport,date,'practice',1,data));count++;
  if(g.kind==='roster-relay'){assert.equal(g.questions.length,6);for(const p of g.questions){assert.ok(p.teamOptions.includes(p.nameTeam)&&p.positionOptions.includes(p.position));assert.ok(D[sport].teams[p.team].roster.some(x=>x.name===p.name&&x.pos===p.position))}}
  if(g.kind==='memory'){assert.equal(g.cards.length,8);assert.equal(new Set(g.cards.map(x=>x.id)).size,8);assert.equal(new Set(g.players.map(x=>x.team)).size,4);for(const p of g.players)assert.ok(D[sport].teams[p.team].roster.some(x=>x.name===p.name))}
  if(g.kind==='draft-order'){assert.equal(g.rows.length,5);assert.equal(new Set(g.rows.map(x=>x.pick)).size,5);const real=H.historical.find(x=>x.year===g.year&&x.sport===sport);for(const p of g.rows)assert.ok(real.players.some(x=>x[0]===p.pick&&x[1]===p.name));assert.notDeepEqual(g.rows.map(p=>p.pick),g.rows.map(p=>p.pick).sort((a,b)=>a-b))}
  if(g.kind==='stat-sprint'){assert.equal(g.questions.length,5);assert.equal(g.asOf,S.asOf);for(const q of g.questions)assert.notEqual(q.rows[0].value,q.rows[1].value)}
  if(g.kind==='film-lockbox'){assert.equal(g.rows.length,4);assert.equal(C.solutions(g.rows,g.rules),1);assert.ok(g.rules.some(r=>g.rows.filter(f=>C.matches(f,r)).length>1));for(const [i,t] of g.answer.entries()){const f=g.rows.find(x=>x.title===t);assert.ok(C.matches(f,g.rules[i]));assert.ok(D.movies.some(x=>x[1]===f.title&&Number(x[2])===f.year&&x[4]===f.actor));assert.ok(!Object.hasOwn(f,'quote'))}}
 }
}
assert.equal(C.generate('memory','NBA','2027-01-01','daily',0,{}),null);assert.equal(C.generate('roster-relay','NBA','2027-02-30','daily',0,data),null);assert.equal(C.generate('film-lockbox','Movies','2027-01-01','daily',0,{}),null);
const map=new Map(),store={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},date='2027-01-01',at=Date.parse(date+'T20:00:00Z'),entry={game:'roster-relay',sport:'NBA',mode:'daily',date,at,score:20};
assert.equal(C.record(store,entry).first,true);assert.equal(C.record(store,{...entry,score:100}).first,false);assert.equal(C.read(store)[0].score,20);assert.equal(C.record(store,{...entry,mode:'practice',score:100}).first,true);assert.equal(C.progress(C.read(store),entry.game,entry.sport,date).bestPractice,100);assert.equal(C.progress(C.read(store),entry.game,entry.sport,date).today,20);assert.equal(C.progress(C.read(store),entry.game,entry.sport,date).streak,1);
assert.equal(C.record(store,{...entry,date:'2027-01-02',mode:'daily'}).expired,true);
assert.equal(C.read({getItem:()=>'{invalid'}).length,0);
console.log('Arcade: '+count+' valid daily combinations, daily determinism, source fidelity, unique film assignments, local scores and streaks passed.');
