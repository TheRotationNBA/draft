/* Staged server-only capability. No tracking, secrets in response, or direct public DB grants. */
const FEATURES=new Set(['Competition Center','Daily Challenge','Leaderboard','Beat Nick','GM Legacy','Achievements','Fan Poll','Draft Stock Watch','Head to Head','My Dashboard','Championship','GM War Room','Hot Takes','Subscribe click','NBA draft completed','NFL draft completed','NBA trade applied','NFL trade applied','Quote practice']);
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
const count=x=>Number.isSafeInteger(x)&&x>=0?x:(()=>{throw Error('Invalid aggregate count')})();
const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x)||!Number.isFinite(Date.parse(x+'T00:00:00Z'))||new Date(x+'T00:00:00Z').toISOString().slice(0,10)!==x)throw Error('Invalid date');return x};
const ints=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,count(obj?.[k])]));
export function sanitizeAggregate(x){
 if(x?.schema!==1||x.period?.timezone!=='America/New_York'||x.period?.today_partial!==true||typeof x.generated_at!=='string'||!Number.isFinite(Date.parse(x.generated_at)))throw Error('Invalid aggregate response');
 const from=date(x.period.from),to=date(x.period.to);if((Date.parse(to)-Date.parse(from))/86400000!==29)throw Error('Invalid period');
 const accounts=ints(x.accounts,['verified_enrolled_total','verified_enrolled_created','confirmed_nonstaff_auth_total','confirmed_nonstaff_auth_created']);
 if(accounts.verified_enrolled_created>accounts.verified_enrolled_total||accounts.confirmed_nonstaff_auth_created>accounts.confirmed_nonstaff_auth_total||accounts.verified_enrolled_total>accounts.confirmed_nonstaff_auth_total||accounts.verified_enrolled_created>accounts.confirmed_nonstaff_auth_created)throw Error('Invalid account totals');
 const site=ints(x.site,['recorded_days','reported_browser_days','reported_drafts','reported_trades']);if(!Array.isArray(x.site.days)||x.site.days.length>30)throw Error('Invalid daily metrics');
 site.days=x.site.days.map(r=>({day:date(r.day),...ints(r,['browser_days','drafts','trades'])})).sort((a,b)=>a.day.localeCompare(b.day));
 if(site.recorded_days!==site.days.length||new Set(site.days.map(r=>r.day)).size!==site.days.length||site.days.some(r=>r.day<from||r.day>to)||[['browser_days','reported_browser_days'],['drafts','reported_drafts'],['trades','reported_trades']].some(([k,total])=>site.days.reduce((n,r)=>n+r[k],0)!==site[total]))throw Error('Invalid daily totals');
 const features=ints(x.features,['records','observed_codes','repeat_codes','recorded_days']);if(!Array.isArray(x.features.rows)||x.features.rows.length>FEATURES.size)throw Error('Invalid feature metrics');
 features.rows=x.features.rows.map(r=>{if(!FEATURES.has(r.feature))throw Error('Unknown feature');const t=ints(r,['browser_days','browser_codes']);if(t.browser_codes>t.browser_days)throw Error('Invalid feature count');return{feature:r.feature,...t}}).sort((a,b)=>b.browser_days-a.browser_days||a.feature.localeCompare(b.feature));
 if(features.repeat_codes>features.observed_codes||features.observed_codes>features.records||features.recorded_days>30||new Set(features.rows.map(r=>r.feature)).size!==features.rows.length||features.rows.reduce((n,r)=>n+r.browser_days,0)!==features.records)throw Error('Invalid feature totals');
 const engagement=ints(x.engagement,['ranked_entries','game_choices','weekly_entries']),publisher=ints(x.publisher,['snapshot_count']);
 publisher.latest=x.publisher.latest===null?null:{day:date(x.publisher.latest?.day),total:count(x.publisher.latest?.total)};
 if((publisher.snapshot_count===0)!==(publisher.latest===null)||publisher.latest&&publisher.latest.day>to)throw Error('Invalid publisher status');
 return {schema:1,generated_at:new Date(x.generated_at).toISOString(),period:{from,to,timezone:'America/New_York',today_partial:true},accounts,site,features,engagement,publisher}
}
export function makeHandler({url,service,fetcher=fetch,origin='https://therotationnba.github.io'}){
 const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,apikey,content-type','access-control-allow-methods':'POST,OPTIONS','vary':'Origin','cache-control':'no-store','content-type':'application/json','x-content-type-options':'nosniff'};
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 const deny=()=>reply({error:'Launch analytics access not approved.'},403);
 const checked=async(path,opt)=>{const r=await fetcher(url+path,{...opt,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});return r};
 return async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({error:'Use POST.'},405);
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'')||typeof service!=='string'||!service)return reply({error:'Launch analytics unavailable.'},503);
  const bearer=req.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9._-]{20,12000}$/.test(bearer))return reply({error:'Staff sign-in required.'},401);
  try{
   const raw=await req.text();if(raw.length>256)return reply({error:'Invalid request.'},400);
   let body;try{body=JSON.parse(raw)}catch{return reply({error:'Invalid request.'},400)}
   if(!body||Object.keys(body).length!==1||body.action!=='summary')return reply({error:'Invalid request.'},400);
   const auth=await checked('/auth/v1/user',{headers:{apikey:service,Authorization:bearer}});
   if(!auth.ok)return reply({error:'Staff sign-in required.'},401);
   const user=await auth.json();if(!uuid(user?.id)||user.is_anonymous===true||!user.email_confirmed_at||typeof user.email!=='string')return deny();
   const elevated={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
   const staff=await checked('/rest/v1/scope_staff?select=level,email,enabled&member=eq.'+encodeURIComponent(user.id)+'&enabled=eq.true',{headers:elevated});
   if(!staff.ok)return reply({error:'Launch analytics unavailable.'},503);
   const rows=await staff.json();if(!Array.isArray(rows)||rows.length!==1||rows[0].level!=='admin'||rows[0].enabled!==true||rows[0].email!==user.email.toLowerCase())return deny();
   // Actor is always derived from the verified Auth user; never from request body.
   const rpc=await checked('/rest/v1/rpc/scope_launch_analytics_v1',{method:'POST',headers:elevated,body:JSON.stringify({actor:user.id})});
   if(rpc.status===401||rpc.status===403)return deny();
   if(!rpc.ok)return reply({error:'Launch analytics unavailable.'},503);
   return reply(sanitizeAggregate(await rpc.json()));
  }catch{return reply({error:'Launch analytics unavailable.'},503)}
 };
}
