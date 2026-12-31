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
