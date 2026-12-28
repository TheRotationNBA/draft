const assert=require('node:assert/strict'),C=require('../competition-core.js');
for(const sport of ['NBA','NFL'])for(const team of C.teams[sport]){
 let s=C.start(sport,team),orig=JSON.stringify(s);
 assert.equal(s.roster.length,C.roles[sport].length);assert(C.metrics(s).room>=0);
 const offer=C.offers(s);let drafted=C.act(s,'draft',offer.draft[0].id);assert.equal(JSON.stringify(s),orig);assert.equal(drafted.picks,0);assert.throws(()=>C.act(drafted,'draft',offer.draft[1].id));
 for(let season=0;season<10;season++){
  for(const p of [...s.roster])if(p.years===1&&C.metrics(s).room>=3)try{s=C.act(s,'extend',p.id)}catch{}
  const pool=C.offers(s);try{s=C.act(s,'draft',pool.draft[0].id)}catch{}
  for(const p of pool.free.slice(0,2))if(C.metrics(s).room>=p.cost&&s.roster.length<12)try{s=C.act(s,'sign',p.id)}catch{}
  while(s.roster.length<C.minRoster(s)){if(C.metrics(s).room<4){const p=[...s.roster].sort((a,b)=>b.cost-a.cost)[0];s=C.act(s,'release',p.id)}s=C.act(s,'reserve')}
  const expected=C.simulate(s),again=C.simulate(s);assert.deepEqual(expected,again);s=expected;assert(C.metrics(s).cap<=100);assert.equal(s.history.length,season+1);assert.equal(s.history.at(-1).wins+s.history.at(-1).losses,sport==='NBA'?82:17);
 }
 assert.equal(s.season,11);assert.throws(()=>C.simulate(s));
}
const sample=C.start('NFL','DAL');const q=C.offers(sample).trade[0];let trade=C.act(sample,'trade',sample.roster[0].id,q.id);assert.equal(trade.roster.length,sample.roster.length);assert(trade.traded);assert.throws(()=>C.act(trade,'trade',trade.roster[0].id,q.id));
assert.equal(C.streak([{day:'2026-12-25'},{day:'2026-12-26'},{day:'2026-12-27'}],'2026-12-27'),3);
const p={day:'2026-12-27',history:[{day:'2026-12-27',breakdown:{NBA:100,NFL:100,Movies:100}}],played:1,perfect:1,points:600,takes:{correct:3}};
assert(C.badges(p,sample).find(x=>x[0]==='Perfect six')[1]);
console.log('PASS: 620 modeled seasons across all 62 teams; cap validation, deterministic results, trade/draft locks, persistence shape, streaks and achievements.');
