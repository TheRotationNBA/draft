'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const season=require('../sports-season.js');
const {urls,requiredCategories,buildSnapshot,refresh,verifiedTeams,verifiedLeaders,FeedIncomplete,FeedUnavailable}=require('../tools/refresh-season-snapshot.cjs');
const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'..','sports-season-snapshot.json'),'utf8'));
const checked=new Date(Date.parse(prior.asOf)+60000);
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 const feeds=new Map();
 for(const l of ['NBA','NFL']){
  const old=prior.leagues[l],y=season.year(l,checked),u=urls(l,y);
  // Synthetic source payloads built from the public team directory. No live request.
  const namesByCat=new Map();
  for(const [k,name,metric] of season.teamGroups[l]){
   const [side,category,field]=metric.split('.');
   if(!namesByCat.has(category))namesByCat.set(category,new Set());
   namesByCat.get(category).add(field);
  }
  const cats=[...namesByCat].map(([name,names])=>({name,names:[...names]}));
  const rows=old.teams.map((t,i)=>({team:{id:t.id,abbreviation:t.abbr,displayName:t.name},categories:cats.flatMap(c=>['own','opp'].map(side=>({name:c.name,splitId:side==='opp'?900:0,values:c.names.map((_,j)=>1+i+j)})))}));
  feeds.set(u.teams,{requestedSeason:{year:y,type:{type:2}},categories:cats,teams:rows});
  feeds.set(u.standings,{season:{year:y},children:[{name:'Fixture',standings:{entries:old.teams.map((t,i)=>({team:{id:t.id,abbreviation:t.abbr,displayName:t.name},stats:[{name:'wins',value:5},{name:'losses',value:5},{name:'ties',value:0},{name:'winPercent',value:0.5},{name:'playoffSeed',value:i+1}]}))}}]});
  feeds.set(u.leaders,{$ref:u.leaders,categories:requiredCategories(l).map(k=>({name:k,leaders:old.leaders[k].map((r,i)=>({athlete:{id:r.id},team:{id:r.teamId},value:100-i}))}))});
 }
 return {feeds,read:async url=>{assert.ok(feeds.has(url),'unexpected source URL '+url);return clone(feeds.get(url))}};
}
test('both leagues require complete matching teams, metrics, categories, and known player identities',async()=>{
 const f=fixture(),s=await buildSnapshot(prior,checked,f.read);
 assert.equal(s.asOf,checked.toISOString());
 assert.equal(s.leagues.NBA.teams.length,30);assert.equal(s.leagues.NFL.teams.length,32);
 for(const l of ['NBA','NFL']){
  assert.deepEqual(Object.keys(s.leagues[l].leaders),requiredCategories(l));
  for(const rows of Object.values(s.leagues[l].leaders))for(const r of rows)assert.ok(s.leagues[l].identities[r.id].name);
 }
});
test('incomplete source tables and leader categories never produce a partial refresh',async()=>{
 for(const change of ['team','leaders']){
  const f=fixture(),u=urls('NFL',season.year('NFL',checked));
  if(change==='team')f.feeds.get(u.teams).teams.pop();
  else f.feeds.get(u.leaders).categories[0].leaders.length=8;
  await assert.rejects(buildSnapshot(prior,checked,f.read),FeedIncomplete);
 }
});
test('wrong season, unknown team, incorrect ordering and wrong winning percentage are rejected',async()=>{
 for(const change of ['season','team','leader','record']){
  const f=fixture(),u=urls('NBA',season.year('NBA',checked));
  if(change==='season')f.feeds.get(u.teams).requestedSeason.year--;
  if(change==='team')f.feeds.get(u.teams).teams[0].team.id='999999';
  if(change==='leader')f.feeds.get(u.leaders).categories[0].leaders[2].value=999;
  if(change==='record')f.feeds.get(u.standings).children[0].standings.entries[0].stats[3].value=0.99;
  await assert.rejects(buildSnapshot(prior,checked,f.read),/unexpected|mismatch|unsorted|disagrees/);
 }
});
test('unrecognized new player is checked by ID; no inferred player name',async()=>{
 const f=fixture(),y=season.year('NBA',checked),u=urls('NBA',y);
 f.feeds.get(u.leaders).categories[0].leaders[0].athlete.id='999999999';
 f.feeds.set(u.identity('999999999'),{id:'999999999',displayName:'Fixture Player',position:{abbreviation:'G'}});
 const s=await buildSnapshot(prior,checked,f.read);assert.equal(s.leagues.NBA.identities['999999999'].name,'Fixture Player');
 f.feeds.set(u.identity('999999999'),{id:'999999998',displayName:'Wrong Fixture'});
 await assert.rejects(buildSnapshot(prior,checked,f.read),/player identity mismatch/);
});
test('scheduled unavailable feed is explicitly held; old file unchanged; other errors fail',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'scope-snapshot-'));
 try{
  const file=path.join(dir,'snapshot.json'),raw=JSON.stringify(prior);
  fs.writeFileSync(file,raw);
  const result=await refresh({file,apply:true,hold:true,checkedAt:checked,fetcher:async()=>{throw new FeedUnavailable('fixture outage')}});
  assert.equal(result.status,'held');assert.equal(fs.readFileSync(file,'utf8'),raw);
  await assert.rejects(refresh({file,apply:true,hold:true,checkedAt:checked,fetcher:async()=>{throw Error('invalid source')} }),/invalid source/);
  assert.equal(fs.readFileSync(file,'utf8'),raw);
  const f=fixture();await refresh({file,apply:true,checkedAt:checked,fetcher:f.read});
  assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).asOf,checked.toISOString());
  assert.deepEqual(fs.readdirSync(dir),['snapshot.json']);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('cannot advance from a future or equal snapshot clock',async()=>{
 const f=fixture();await assert.rejects(buildSnapshot(prior,new Date(prior.asOf),f.read),/clock would not advance/);
});

test('expected rollover to a new season retains the dated baseline until feeds catch up',()=>{
 const f=fixture(),old=prior.leagues.NBA,u=urls('NBA',old.year);
 const team=f.feeds.get(u.teams),stand=f.feeds.get(u.standings),leaders=f.feeds.get(u.leaders);
 assert.throws(()=>verifiedTeams('NBA',old.year+1,team,stand,old),FeedIncomplete);
 assert.throws(()=>verifiedLeaders('NBA',old.year+1,leaders,old.teams,old.year),FeedIncomplete);
});
