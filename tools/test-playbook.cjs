const assert=require('node:assert/strict'),C=require('../playbook-core'),D=require('../playbook-data.json');
let franchises=0,seasons=0,validTrades=0,validDrafts=0;
for(let sport of ['NBA','NFL'])for(let team of Object.keys(D[sport].teams)){franchises++;let s=C.start(D,sport,team),init=C.stats(s);assert.equal(s.roster.length,D[sport].teams[team].roster.length);assert(init.payroll<=init.budget);assert(s.rights.length);let other=Object.keys(D[sport].teams).find(k=>k!==team);let offers=C.offers(D,s,other);let outgoing=s.roster.find(p=>C.charge(p,0)!=null),incoming=offers.find(p=>C.charge(p,0)<=C.charge(outgoing,0)&&C.value(s.sport,p,0)-C.value(s.sport,outgoing,0)<=13);if(outgoing&&incoming){C.trade(s,outgoing.id,incoming);validTrades++;assert(!s.roster.find(p=>p.id===outgoing.id));assert(s.roster.find(p=>p.id===incoming.id))}
 let p=s.rights.find(x=>!x.locked&&x.year===2027),q=D[sport].board[0];if(p&&q&&C.stats(s).room>4e6){C.draft(D,s,p.id,q.name);validDrafts++;assert(s.drafted.includes(q.name));assert.throws(()=>C.draft(D,s,p.id,q.name))}
 while(!s.finished){let a=C.clone(s);C.advance(s);C.advance(a);assert.deepEqual(a.history,s.history);let last=s.history.at(-1);assert(last.wins>=0&&last.losses>=0&&last.wins+last.losses===(sport==='NBA'?82:17));assert(last.rounds>=0&&last.rounds<=4);seasons++}assert.equal(s.history.length,5);assert.throws(()=>C.advance(s));
}
for(let sp of ['NBA','NFL']){let a=[];for(let [p,n] of Object.entries(C.roles[sp]))a.push(...C.legends[sp].filter(x=>x[1]===p).sort((a,b)=>a[2]-b[2]).slice(0,n));assert(C.lineup(sp,a,15).complete);assert.throws(()=>C.lineup(sp,[a[0],a[0]],15));assert(C.lineup(sp,a,15).cost<=15)}
let bracket=C.bracket(['A','B','C','D','E','F','G','H'],'test');while(!bracket.done)C.bracketPick(bracket,0);assert.equal(bracket.champion,'A');assert.equal(bracket.history.length,7);
assert.equal(D.movies.length,203);assert.equal(C.historical.length,90);assert.equal(C.historical.reduce((n,a)=>n+a.players.length,0),5547);
for(const [sport,first,count] of [['NBA',1984,43],['NFL',1980,47]]){
 const classes=C.historical.filter(x=>x.sport===sport).sort((a,b)=>a.year-b.year);assert.equal(classes.length,count);assert.deepEqual(classes.map(c=>c.year),Array.from({length:count},(_,i)=>first+i));
 for(const a of classes){assert(a.year===2026?(a.scoreMode==='draft_order'&&a.players.length===(sport==='NBA'?60:257)):(a.players.length>=54&&a.players.length<=62));assert.equal(a.players.length,new Set(a.players.map(x=>x[0])).size);assert.equal(a.players.length,new Set(a.players.map(x=>x[1])).size);assert(a.source.startsWith('https://')&&a.dataSource.startsWith('https://'));assert.equal(a.players[0][0],1);for(const p of a.players){assert(Number.isInteger(p[0])&&p[0]>0&&p[1]&&p[4]&&Number.isInteger(p[3])&&p[3]>=50&&p[3]<=100)}}
}
const histPlayer=(sport,year,name)=>C.historical.find(x=>x.sport===sport&&x.year===year).players.find(x=>x[1]===name);
assert.equal(histPlayer('NBA',1984,'Michael Jordan')[0],3);assert.equal(histPlayer('NBA',1996,'Kobe Bryant')[0],13);assert.equal(histPlayer('NBA',2025,'Cooper Flagg')[0],1);assert.equal(histPlayer('NFL',1989,'Troy Aikman')[0],1);assert.equal(histPlayer('NFL',2000,'Tom Brady')[0],199);assert.equal(histPlayer('NFL',2017,'Chris Godwin')[0],84);assert.equal(histPlayer('NFL',2025,'Cam Ward')[0],1);assert.equal(histPlayer('NBA',2026,'AJ Dybantsa')[0],1);assert.equal(histPlayer('NBA',2026,'Cameron Boozer')[0],3);assert.equal(histPlayer('NFL',2026,'Fernando Mendoza')[0],1);assert.equal(histPlayer('NFL',2026,'Red Murdock')[0],257);

console.log('PASS:',franchises,'real-roster franchises,',seasons,'modeled seasons,',validTrades,'valid trades,',validDrafts,'rookie drafts; cap checks, repeat prevention, deterministic outcomes, lineups, bracket, historical source links, 203 reused scene clues.');

// Decision preview and five-season comparison never mutate persisted saves.
let checkedPreviews=0;
for(const sport of ['NBA','NFL'])for(const team of Object.keys(D[sport].teams)){
 const s=C.start(D,sport,team),initial=JSON.stringify(s),depth=C.depth(s),outlook=C.outlook(D,s);
 assert.equal(outlook.length,5);assert(outlook.every(r=>!r.played&&JSON.stringify(r.current)===JSON.stringify(r.baseline)));
 assert.equal(JSON.stringify(s),initial);
 assert(depth.every(r=>r.filled<=r.target&&r.gap+r.filled===r.target&&r.starters.length===r.filled));
 const partner=Object.keys(D[sport].teams).find(k=>k!==team),offers=C.offers(D,s,partner);
 const out=s.roster.find(p=>C.charge(p,0)!=null);
 assert(!C.previewTrade(s,'missing',offers[0]).ok);
 for(const offer of offers.slice(0,12)){
  const preview=C.previewTrade(s,out.id,offer),copy=C.clone(s);
  assert.equal(JSON.stringify(s),initial);
  if(preview.ok){
   C.trade(copy,out.id,offer);
   assert.deepEqual(preview.after,C.stats(copy));assert.deepEqual(preview.afterDepth,C.depth(copy));
   const projected=C.outlook(D,copy);assert.equal(projected.length,5);
   assert.deepEqual(projected,C.outlook(D,copy));
  }else assert.throws(()=>C.trade(copy,out.id,offer),Error);
  checkedPreviews++;
 }
 C.advance(s);const advanced=JSON.stringify(s),after=C.outlook(D,s);
 assert(after[0].played&&!after[1].played);assert.deepEqual(after[0].current,s.history[0]);
 assert.equal(JSON.stringify(s),advanced);
 while(!s.finished)C.advance(s);
 assert(C.outlook(D,s).every(r=>r.played));assert(!C.previewTrade(s,out.id,offers[0]).ok);
}
console.log('PASS: '+checkedPreviews+' trade previews across 62 franchises, deterministic 5-season comparison, completed-season retention, position coverage, no mutation on preview.');

assert.equal(D.NBA.teams.DEN.roster.some(p=>p.name==='DeMar DeRozan'),false);
assert.equal(D.NBA.teams.DEN.other,4449421);
assert.equal(D.NBA.teams.DEN.teamHit,210176798);
console.log('PASS Denver reported release and retained charges in new GM careers.');
let futureDrafts=0, extensions=0;
for(const sport of ['NBA','NFL'])for(const team of Object.keys(D[sport].teams)){
 const s=C.start(D,sport,team);
 let candidates=C.extensionOptions(s);
 for(const p of candidates){
  const before=JSON.stringify(s),plan=C.previewExtension(s,p.id,2,10);
  assert.equal(JSON.stringify(s),before);
  const c=C.clone(s);if(plan.ok){C.extend(c,p.id,2,10);extensions++;assert(plan.schedule.every(q=>C.charge(c.roster.find(x=>x.id===p.id),q.index)===q.hit));}else assert.throws(()=>C.extend(c,p.id,2,10));
  if(extensions>100)break;
 }
 C.advance(s);
 const board=C.draftClass(D,s);assert(board.length>=60&&board.every(p=>p.fictional&&p.name.startsWith('2028 ')));assert.deepEqual(board,C.draftClass(D,s));
 const rights=s.rights.find(p=>!p.locked&&!p.used&&p.year===2028);
 if(rights&&C.stats(s).room>=4e6){C.draft(D,s,rights.id,board[0].name);const p=s.roster.find(p=>p.name===board[0].name);assert(p.fictional&&p.hits[0]===null&&p.hits[1]>0);assert(C.value(s.sport,p,2)>=C.value(s.sport,p,1));assert.throws(()=>C.draft(D,s,rights.id,board[0].name));futureDrafts++}
}
assert(futureDrafts>0&&extensions>0);
console.log('PASS: '+futureDrafts+' future-class drafts, '+extensions+' contract extensions, deterministic archetypes, year-indexed charges, preview immutability and budget constraints.');
