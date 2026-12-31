/* Trusted schedule/final adapter. No client-facing token, no automatic deployment.
   Fetch and write only after provider data rights and service account are approved. */
'use strict';
const Core=require('../gm-lab-core.js');
const leagues=['NBA','NFL'];
const url=(sport,date)=>'https://site.api.espn.com/apis/site/v2/sports/'+(sport==='NBA'?'basketball/nba':'football/nfl')+'/scoreboard?dates='+date.replace(/-/g,'')+'&limit=100';
const id=(v,max=12)=>typeof v==='string'||typeof v==='number'?new RegExp('^[0-9]{1,'+max+'}$').test(String(v))?String(v):null:null;
const score=v=>typeof v==='string'||typeof v==='number'?/^[0-9]{1,3}$/.test(String(v))?Number(v):null:null;
function normalize(raw,sport,date){
 if(!leagues.includes(sport)||!Number.isFinite(Core.ordinal(date))||!Array.isArray(raw?.events)||raw.events.length>100)throw Error('Invalid scoreboard response');
 const seen=new Set(),dup=new Set();for(const e of raw.events){const i=id(e?.id,16);if(i&&seen.has(i))dup.add(i);seen.add(i)}
 const rows=[];for(const event of raw.events){
  const event_id=id(event?.id,16),start=typeof event?.date==='string'?Date.parse(event.date):NaN;
  if(!event_id||dup.has(event_id)||!Number.isFinite(start)||Core.day(start)!==date||!Array.isArray(event.competitions)||event.competitions.length!==1)continue;
  const c=event.competitions[0],st=c?.status?.type,teams=c?.competitors;if(!Array.isArray(teams)||teams.length!==2)continue;
  const home=teams.find(x=>x?.homeAway==='home'),away=teams.find(x=>x?.homeAway==='away');if(!home||!away)continue;
  const h=id(home.team?.id),a=id(away.team?.id),hn=home.team?.displayName,an=away.team?.displayName;
  if(!h||!a||h===a||typeof hn!=='string'||!hn.trim()||hn.length>80||typeof an!=='string'||!an.trim()||an.length>80)continue;
  let state,winner=null,hs=null,avs=null;
  if(st?.state==='pre'&&st.name==='STATUS_SCHEDULED'&&st.completed===false)state='pre';
  else if(st?.state==='in'&&st.completed===false)state='in';
  else if(st?.state==='post'&&st.name==='STATUS_FINAL'&&st.completed===true){
   hs=score(home.score);avs=score(away.score);if(hs===null||avs===null)continue;
   if(hs===avs){if(sport!=='NFL'||home.winner===true||away.winner===true)continue}
   else if(hs>avs&&home.winner===true&&away.winner===false)winner=h;
   else if(avs>hs&&away.winner===true&&home.winner===false)winner=a;
   else continue;
   state='final';
  }else continue;
  const row={sport,event_id,starts:new Date(start).toISOString(),home_id:h,away_id:a,home_name:hn,away_name:an,state,source_url:url(sport,date)};
  if(state==='final')Object.assign(row,{home_score:hs,away_score:avs,winner});rows.push(row);
 }return rows;
}
async function requestJSON(link,opts){const res=await fetch(link,{...opts,redirect:'error',signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Authorized endpoint failed with HTTP '+res.status);const body=await res.text();if(body.length>3e6)throw Error('Response too large');return JSON.parse(body)}
async function cli(){
 if(process.env.SCOPE_FAN_FEED_APPROVED!=='1')throw Error('Feed use is disabled until provider authorization is confirmed.');
 const args=process.argv.slice(2),apply=args.includes('--apply'),dates=args.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)),sports=args.filter(x=>leagues.includes(x));
 if(args.some(x=>x!=='--apply'&&!dates.includes(x)&&!sports.includes(x))||dates.length>7)throw Error('Usage: NBA NFL YYYY-MM-DD [dates, up to 7] [--apply]');
 const today=Core.day(),dayList=dates.length?[...new Set(dates)]:[today],sportList=sports.length?[...new Set(sports)]:leagues;
 if(dayList.some(d=>!Number.isFinite(Core.ordinal(d))||Core.ordinal(d)<Core.ordinal(today)-64||Core.ordinal(d)>Core.ordinal(today)+13))throw Error('Date outside intake window');
 let base,key,headers;
 if(apply){base=process.env.SCOPE_FAN_SUPABASE_URL;key=process.env.SCOPE_FAN_SERVICE_KEY;if(process.env.SCOPE_FAN_ALLOW_INGEST!=='1'||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base||'')||(!/^sb_secret_[\w-]{10,}$/.test(key||'')&&!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key||'')))throw Error('Trusted ingest is not explicitly configured');headers={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key}
 let accepted=0,stored=0;
 for(const sport of sportList)for(const date of dayList){const raw=await requestJSON(url(sport,date),{method:'GET',headers:{Accept:'application/json'}}),events=normalize(raw,sport,date);accepted+=events.length;
 for(const p of events)if(apply){await requestJSON(base+'/rest/v1/rpc/scope_fan_ingest_v1',{method:'POST',headers,body:JSON.stringify({p})});stored++}
 console.log(sport,date,events.length+' validated feed events'+(apply?' submitted to trusted RPC':' (dry run, nothing written)'))}
 console.log(accepted+' validated; '+stored+' stored.');
}
module.exports={normalize,url};
if(require.main===module)cli().catch(e=>{console.error('Fan intake stopped: '+e.message);process.exitCode=1});

