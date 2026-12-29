const test=require('node:test'),assert=require('node:assert/strict');
const Q=require('../sports-season.js'),snap=require('../sports-season-snapshot.json');
test('current source snapshot has all teams, valid category rankings, and resolved player identities',()=>{
 for(const l of Q.LEAGUES){const d=snap.leagues[l],count=l==='NBA'?30:32;assert.equal(d.teams.length,count);assert.equal(new Set(d.teams.map(t=>t.abbr)).size,count);assert.equal(new Set(d.teams.map(t=>t.id)).size,count);
  for(const t of d.teams){assert.ok(t.record);assert.ok(t.leagueRank>=1&&t.leagueRank<=count);for(const {value,rank} of Object.values(t.metrics)){assert.ok(Number.isFinite(value));assert.ok(rank===null||rank>=1&&rank<=count)}}
  for(const [k] of Q.statLabel[l]){assert.ok(d.leaders[k]?.length>0,k);for(const row of d.leaders[k]){assert.ok(d.identities[row.id]?.name);assert.ok(d.teams.some(t=>t.id===row.teamId));assert.ok(Number.isFinite(row.value))}}
  const result=Q.snapshotLeaders(snap,l,[Q.statLabel[l][0][0]],1);assert.equal(result.source,'snapshot');assert.ok(result.groups[Q.statLabel[l][0][0]][0].name);
 }
});
test('team table maps own and opponent categories; missing standings never become zero',()=>{
 const data={requestedSeason:{year:2027,type:{type:2}},categories:[{name:'offensive',names:['avgPoints']},{name:'offensive',names:[]}],teams:[{team:{id:'24',abbreviation:'SA',displayName:'San Antonio Spurs'},categories:[{name:'offensive',splitId:'0',values:[115.4]},{name:'offensive',splitId:'900',values:[104.9]}]}]};
 let rows=Q.parseTeamTable(data,'NBA',2027);assert.equal(rows[0].abbr,'SAS');assert.equal(rows[0].values['own.offensive.avgPoints'],115.4);assert.equal(rows[0].values['opp.offensive.avgPoints'],104.9);assert.deepEqual(Q.parseTeamTable(data,'NBA',2026),[]);let r=Q.rankings(rows,[],'NBA')[0];assert.equal(r.metrics.points.rank,null);assert.equal(r.leagueRank,null);assert.equal(r.record,'');
 const ranked=Q.rankings(Array.from({length:30},(_,i)=>({id:String(i+1),abbr:'T'+i,name:'Team '+i,values:{'own.offensive.avgPoints':100+i,'opp.offensive.avgPoints':100+i}})),[],'NBA');assert.equal(ranked[0].metrics.allowed.rank,1);assert.equal(ranked[0].metrics.points.rank,30);assert.equal(ranked[29].metrics.points.rank,1);
});
test('ESPN core leader references, missing fields and mismatched team/season',()=>{
 const raw={$ref:'https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2026/types/2/teams/17/leaders',categories:[{name:'passingYards',leaders:[{athlete:{$ref:'http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2026/athletes/123'},team:{$ref:'http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2026/teams/17'},value:3210},{athlete:{id:'456'},team:{id:'13'},value:99},{athlete:{id:'789'},team:{id:'17'},value:null}]}]};
 let d=Q.parseLeaders(raw,'NFL',2026,'17');assert.deepEqual(d.passingYards,[{id:'123',teamId:'17',value:3210,rank:1}]);assert.deepEqual(Q.parseLeaders(raw,'NFL',2025,'17'),{});assert.deepEqual(Q.parseLeaders(raw,'NFL',2026,'13'),{});
 const career=Q.parseCareer({categories:[{name:'averages',displayName:'Regular Season Averages',names:['avgPoints'],labels:['PTS'],statistics:[{season:{year:2027,displayName:'2026-27'},teamId:'24',stats:['17.5']}],totals:['14.3']}]});assert.equal(career[0].rows[0].stats[0],'17.5');assert.equal(career[0].career[0],'14.3')
});
