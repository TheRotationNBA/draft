const test=require('node:test'),assert=require('node:assert/strict'),C=require('../scope-universe-core.js'),H=require('../sports-franchise-history.js');
test('three distinct questions with real answers for both leagues, deterministic Eastern day',()=>{
 for(const sport of ['NBA','NFL']){let q=C.daily(H,'2026-12-31',sport);assert.equal(q.length,3);assert.equal(new Set(q.map(x=>x.year)).size,3);assert.deepEqual(C.daily(H,'2026-12-31',sport),q);for(const d of q){assert.equal(new Set(d.options).size,4);assert.ok(d.options.includes(d.answer));assert.equal(d.answer,C.winner(H.finals[sport].find(r=>r[0]===d.year)))}assert.equal(C.result(q,Object.fromEntries(q.map(x=>[x.id,x.answer]))),3)}
 assert.equal(C.day(Date.parse('2027-01-01T02:00:00Z')),'2026-12-31')
});
test('daily streak includes yesterday before today is completed',()=>{assert.equal(C.streak(['2026-12-29','2026-12-30'],'2026-12-31'),2);assert.equal(C.streak(['2026-12-29','2026-12-31'],'2026-12-31'),1)});
test('allocation is bounded and each sport has a complete fictional season',()=>{for(const bad of [[0,0,0,0],[40,40,40,-20],[40.5,19.5,20,20],[100,0,0]])assert.throws(()=>C.allocations(bad));for(const l of ['NBA','NFL']){let a=C.season(l,[40,25,20,15],'test',1);assert.equal(a.wins+a.losses,l==='NBA'?82:17);assert.deepEqual(a,C.season(l,[40,25,20,15],'test',1));assert.ok(a.support>=0&&a.support<=100)}assert.throws(()=>C.season('MLS',[25,25,25,25],'test',1))});
test('film result is a labeled fictional integer-credit model',()=>{let x=C.film([35,25,25,15],'origin',1);assert.equal(x.profit,x.revenue-100);assert.ok(x.quality<=100&&x.appeal<=100);assert.throws(()=>C.film([0,0,0,0],'origin',1))});
test('fictional draft board deterministic, position coverage and budget enforced',()=>{
 for(const l of ['NBA','NFL']){
  const rules=C.draftRules[l],board=C.draftBoard(l,'fixture',1);assert.equal(board.length,rules.slots*3);assert.deepEqual(board,C.draftBoard(l,'fixture',1));assert.equal(new Set(board.map(p=>p.id)).size,board.length);
  const picks=rules.positions.map(p=>p+'-1');let d=C.draftGrade(l,'fixture',1,picks);assert.equal(d.coverage,rules.slots);assert.ok(d.cost<=rules.budget&&d.bonus>0);assert.throws(()=>C.draftGrade(l,'fixture',1,[picks[0],picks[0]]));assert.throws(()=>C.draftGrade(l,'fixture',1,rules.positions.map(p=>p+'-3')));
  const base=C.season(l,[40,25,20,15],'fixture',1),withDraft=C.season(l,[40,25,20,15],'fixture',1,0,picks);assert.ok(withDraft.wins>=base.wins);assert.equal(withDraft.draft.coverage,rules.slots);
 }
});

test('retained draft prospects develop across seasons without changing earlier results',()=>{
 for(const sport of ['NBA','NFL']){
  const seed='development-fixture',position=C.draftRules[sport].positions[0],id=position+'-1',original=C.draftBoard(sport,seed,1).find(x=>x.id===id);
  const noDraft=C.season(sport,[40,25,20,15],seed,1),one=C.season(sport,[40,25,20,15],seed,1,0,[id]),old=JSON.stringify(one);
  assert.deepEqual(C.season(sport,[40,25,20,15],seed,1,0,[],[]),noDraft);
  assert.deepEqual(C.developmentRoster(sport,seed,1,[one]),[]);
  const roster=C.developmentRoster(sport,seed,2,[one]);assert.equal(roster.length,1);
  assert.equal(roster[0].id,'1:'+id);assert.equal(roster[0].age,original.age+1);assert.equal(roster[0].seasonsRemaining,3);assert.ok(roster[0].rating>=original.rating&&roster[0].rating<=original.potential);
  const base=C.season(sport,[40,25,20,15],seed,2,one.prospects),two=C.season(sport,[40,25,20,15],seed,2,one.prospects,[],[one]);
  assert.ok(two.wins>=base.wins);assert.equal(two.development.count,1);assert.equal(JSON.stringify(one),old);
  assert.equal(C.developmentRoster(sport,seed,4,[one,two]).length,1);assert.equal(C.developmentRoster(sport,seed,5,[one,two]).length,0);
  assert.deepEqual(C.developmentRoster(sport,seed,2,[{year:1,draft:{ids:['invalid']}}]),[]);
  const another=C.season(sport,[40,25,20,15],seed,2,0,[id],[one]);
  assert.equal(new Set(C.developmentRoster(sport,seed,3,[one,another]).map(x=>x.id)).size,2);
 }
});

const R=require('../scope-cinema-releases.js');
test('studio-announced releases are source-linked, unique and date-precise',()=>{
 assert.equal(R.entries.length,22);assert.equal(new Set(R.entries.map(x=>x.id)).size,22);
 assert.equal(R.select(R.entries,'2026-12-31',{kind:'streaming'}).map(x=>x.id).join(','),'painter');
 assert.equal(R.select(R.entries,'2026-12-31',{month:'2027-02'}).length,4);
 assert.equal(R.select(R.entries,'2026-12-31',{studio:'Paramount Pictures'}).length,4);assert.equal(R.select(R.entries,'2026-12-31',{studio:'Focus Features'}).length,2);assert.equal(R.select(R.entries,'2026-12-31',{studio:'Lionsgate'}).length,2);
 const shrek=R.entries.find(x=>x.id==='shrek-5');assert.equal(R.watchDate(shrek),'');assert.equal(R.formatDate(shrek.date),'June 2027 (day not announced)');
 assert.equal(R.endOfDate(shrek.date),'2027-06-30');assert(R.select(R.entries,'2027-06-30',{query:'shrek'}).length===1);assert.equal(R.select(R.entries,'2027-07-01',{query:'shrek'}).length,0);
 assert.equal(R.select(R.entries,'2027-07-01',{query:'Shrek',period:'all'}).length,1);
 assert.equal(R.watchDate(R.entries.find(x=>x.id==='river')),'2027-01-15');
 assert.equal(R.stale('2027-01-14'),false);assert.equal(R.stale('2027-01-15'),true);
 assert.equal(R.validDate('2027-02-30'),false);assert.equal(R.validDate('2027-13'),false);
 assert.throws(()=>R.normalize([{...shrek,url:'https://movies.disney.com.evil.example/'}]));
 assert.throws(()=>R.normalize([shrek,shrek]));
});
