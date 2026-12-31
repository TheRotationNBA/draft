/* Verified, atomic ESPN regular-season fallback snapshot (no keys or private data). */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {randomUUID}=require('node:crypto');
const season=require('../sports-season.js');
const run=promisify(execFile);
const leagues=['NBA','NFL'],sizes={NBA:30,NFL:32};
const sport={NBA:'basketball/nba',NFL:'football/nfl'};
const corePath={NBA:'basketball/leagues/nba',NFL:'football/leagues/nfl'};
const snapshotFile='sports-season-snapshot.json';
const source='ESPN regular-season team, standings and leader feeds';
class FeedUnavailable extends Error{}
class FeedIncomplete extends Error{}
const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
const enough=(ok,msg)=>{if(!ok)throw new FeedIncomplete(msg)};
const timestamp=v=>Date.parse(v);
const cleanName=v=>typeof v==='string'&&v===v.trim()&&v.length>0&&v.length<160;
const requiredCategories=l=>[...new Set([...season.statLabel[l].map(r=>r[0]),...season.playerGroups[l].flatMap(r=>r[1])])];
const teamKey=t=>t.abbr+':'+String(t.id);
function sameSet(a,b){const x=new Set(a),y=new Set(b);return x.size===a.length&&y.size===b.length&&x.size===y.size&&[...x].every(v=>y.has(v))}
function urls(l,y){return {
 teams:'https://site.web.api.espn.com/apis/common/v3/sports/'+sport[l]+'/statistics/byteam?season='+y+'&seasontype=2',
 standings:'https://site.api.espn.com/apis/v2/sports/'+sport[l]+'/standings?season='+y+'&seasontype=2',
 leaders:'https://sports.core.api.espn.com/v2/sports/'+corePath[l]+'/seasons/'+y+'/types/2/leaders',
 identity:id=>'https://sports.core.api.espn.com/v2/sports/'+corePath[l]+'/seasons/'+y+'/athletes/'+id
}}
async function fetchJson(url){
 let stdout;
 try{
  ({stdout}=await run('curl',['--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--retry','1','--retry-delay','1','--max-time','25','--max-filesize','5000000',url],{timeout:65000,maxBuffer:6*1024*1024}));
 }catch(e){throw new FeedUnavailable('Public ESPN request unavailable: '+new URL(url).pathname+' ('+String(e.code||'network')+')')}
 try{return JSON.parse(stdout)}catch{throw new Error('Invalid JSON from '+new URL(url).pathname)}
}
function verifiedTeams(l,y,raw,stand,prior){
 const requested=raw?.requestedSeason||raw?.currentSeason;
 if(y>prior.year&&(Number(requested?.year)===prior.year||Number(stand?.season?.year)===prior.year))
  throw new FeedIncomplete(l+' new-season regular data is not available yet');
 check(Number(requested?.year)===y&&Number(requested?.type?.type??requested?.type?.id)===2,l+' unexpected team-table season/type');
 check(Number(stand?.season?.year)===y,l+' unexpected standings season');
 const table=season.parseTeamTable(raw,l,y),st=season.parseStandings(stand,l,y);
 enough(table.length===sizes[l]&&st.length===sizes[l],l+' incomplete team statistics or standings ('+table.length+'/'+st.length+')');
 check(raw.teams?.length===sizes[l],l+' duplicate or extra source team rows');
 check(sameSet(table.map(teamKey),st.map(teamKey))&&sameSet(table.map(teamKey),prior.teams.map(teamKey)),l+' team membership/identity mismatch');
 const rows=season.rankings(table,st,l);
 for(const t of rows){
  check(cleanName(t.name)&&season.validId(t.id)&&season.validTeam(t.abbr),l+' invalid team identity');
  enough(/^\d+-\d+(?:-\d+)?$/.test(t.record)&&Number.isFinite(t.pct)&&Number.isInteger(t.leagueRank),l+' missing standings for '+t.abbr);
  const record=t.record.split('-').map(Number),games=record.reduce((a,b)=>a+b,0);
  check(games<=(l==='NBA'?82:17)&&t.pct>=0&&t.pct<=1&&t.leagueRank>=1&&t.leagueRank<=sizes[l],l+' invalid regular-season standing '+t.abbr);
  check(Math.abs(t.pct-(record[0]+(record[2]||0)/2)/games)<0.005,l+' winning percentage disagrees with record '+t.abbr);
  for(const [k] of season.teamGroups[l]){
   const m=t.metrics[k];enough(m&&Number.isFinite(m.value)&&Number.isInteger(m.rank),l+' incomplete metric '+k+' for '+t.abbr);
   check(m.rank>=1&&m.rank<=sizes[l],l+' out-of-range team rank');
  }
 }
 return rows;
}
function verifiedLeaders(l,y,raw,teams,priorYear=y){
 const ref=new URL(raw?.$ref||'https://invalid.example/');
 if(y>priorYear&&ref.hostname==='sports.core.api.espn.com'&&ref.pathname==='/v2/sports/'+corePath[l]+'/seasons/'+priorYear+'/types/2/leaders')
  throw new FeedIncomplete(l+' new-season leader data is not available yet');
 check(ref.hostname==='sports.core.api.espn.com'&&ref.pathname==='/v2/sports/'+corePath[l]+'/seasons/'+y+'/types/2/leaders',l+' unexpected league leader season/type');
 const parsed=season.parseLeaders(raw,l,y),validTeams=new Set(teams.map(x=>String(x.id)));
 const result={};
 for(const k of requiredCategories(l)){
  const rows=parsed[k]||[];
  enough(rows.length>=20,l+' incomplete leaders for '+k+' ('+rows.length+')');
  check(rows.length<=25&&rows.every((r,i)=>r.rank===i+1&&season.validId(r.id)&&validTeams.has(r.teamId)&&Number.isFinite(r.value)&&r.value>=0),l+' invalid or unmatched leader '+k);
  check(new Set(rows.map(r=>r.id)).size===rows.length,l+' duplicate leader '+k);
  check(rows.every((r,i)=>i===0||r.value<=rows[i-1].value+1e-7),l+' unsorted leader values for '+k);
  result[k]=rows;
 }
 return result;
}
function validIdentity(p){return p&&cleanName(p.name)&&typeof p.position==='string'&&p.position.length<=16}
async function identities(l,y,leaders,prior,fetcher){
 const ids=[...new Set(Object.values(leaders).flatMap(rows=>rows.map(r=>r.id)))].sort();
 const out={},need=[];
 for(const id of ids){
  const p=prior.identities?.[id];
  if(validIdentity(p))out[id]={name:p.name,position:prior.year===y?p.position:''};
  else need.push(id);
 }
 // Never launch hundreds of player lookups on a feed change or season transition.
 enough(need.length<=80,l+' has '+need.length+' newly unresolved player identities; keep existing snapshot for review');
 for(let i=0;i<need.length;i+=4){
  const got=await Promise.all(need.slice(i,i+4).map(async id=>{
   const p=await fetcher(urls(l,y).identity(id));
   const name=p?.displayName||p?.fullName;
   check(String(p?.id)===id&&cleanName(name),l+' player identity mismatch '+id);
   const position=p?.position?.abbreviation||'';
   check(typeof position==='string'&&position.length<=16,l+' invalid player position '+id);
   return [id,{name,position}];
  }));
  for(const [id,p] of got)out[id]=p;
 }
 return Object.fromEntries(Object.entries(out).sort(([a],[b])=>a.localeCompare(b,'en')));
}
async function buildSnapshot(prior,checkedAt=new Date(),fetcher=fetchJson){
 check(prior?.source===source&&Number.isFinite(timestamp(prior.asOf)),'Existing snapshot missing or unrecognized; manual review required');
 check(Number.isFinite(checkedAt.getTime())&&checkedAt.getTime()>timestamp(prior.asOf),'Snapshot clock would not advance');
 const out={asOf:checkedAt.toISOString(),source,leagues:{}};
 // Keep both leagues on the same verified check timestamp. No partial replacement.
 for(const l of leagues){
  const old=prior.leagues?.[l],y=season.year(l,checkedAt);
  check(old&&old.teams?.length===sizes[l]&&Number.isInteger(old.year)&&y>=old.year,l+' existing team baseline missing or season moved backwards');
  const u=urls(l,y);
  const [raw,stand,leaderRaw]=await Promise.all([fetcher(u.teams),fetcher(u.standings),fetcher(u.leaders)]);
  const teams=verifiedTeams(l,y,raw,stand,old),leaders=verifiedLeaders(l,y,leaderRaw,teams,old.year);
  const people=await identities(l,y,leaders,old,fetcher);
  out.leagues[l]={year:y,teams,leaders,identities:people};
 }
 return out;
}
function report(status,snapshot,message){
 const output=process.env.GITHUB_OUTPUT,summary=process.env.GITHUB_STEP_SUMMARY;
 if(output)fs.appendFileSync(output,'status='+status+'\n');
 const line=status==='verified'?'Verified '+snapshot.asOf+': NBA '+snapshot.leagues.NBA.teams.length+' and NFL '+snapshot.leagues.NFL.teams.length+' teams; '+Object.keys(snapshot.leagues.NBA.leaders).length+' NBA and '+Object.keys(snapshot.leagues.NFL.leaders).length+' NFL leader categories.':'Retained last verified snapshot ('+snapshot.asOf+'). '+message;
 console.log(line);
 if(summary)fs.appendFileSync(summary,'## Season statistics fallback — '+status.toUpperCase()+'\n'+line+'\n');
}
async function refresh({file=snapshotFile,apply=false,hold=false,checkedAt=new Date(),fetcher=fetchJson}={}){
 const before=fs.readFileSync(file,'utf8'),prior=JSON.parse(before);
 let snapshot;
 try{snapshot=await buildSnapshot(prior,checkedAt,fetcher)}
 catch(e){
  if(hold&&(e instanceof FeedUnavailable||e instanceof FeedIncomplete)){
   console.log('::warning::Public statistics feed unavailable or incomplete; no data was published.');
   report('held',prior,e.message);return {status:'held',snapshot:prior};
  }
  throw e;
 }
 if(apply){
  check(fs.readFileSync(file,'utf8')===before,'Snapshot changed during verification; not overwritten');
  const temporary=path.join(path.dirname(file),'.season-'+randomUUID()+'.tmp');
  try{fs.writeFileSync(temporary,JSON.stringify(snapshot)+'\n',{flag:'wx'});fs.renameSync(temporary,file)}
  finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary)}
 }
 report('verified',snapshot);return {status:'verified',snapshot};
}
if(require.main===module){
 const args=process.argv.slice(2);
 if(args.some(x=>!['--apply','--hold-unavailable'].includes(x))){console.error('Usage: node tools/refresh-season-snapshot.cjs [--apply] [--hold-unavailable]');process.exitCode=2}
 else refresh({apply:args.includes('--apply'),hold:args.includes('--hold-unavailable')}).catch(e=>{console.error('Season snapshot rejected: '+e.message);process.exitCode=1});
}
module.exports={urls,requiredCategories,verifiedTeams,verifiedLeaders,buildSnapshot,refresh,FeedUnavailable,FeedIncomplete};
