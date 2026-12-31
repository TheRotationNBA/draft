const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.FAN_PGLITE||'@electric-sql/pglite');
const Core=require(process.env.FAN_GM_CORE||'../gm-lab-core.js');
const schema=fs.readFileSync(path.join(__dirname,'../tools/fan-competition-schema.sql'),'utf8');
const fixtures=`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
create table public.scope_account_access(user_id uuid primary key references auth.users(id) on delete cascade,enabled boolean not null default true);`;
(async()=>{
 const db=new PGlite();let checks=0;const pass=(condition,label)=>{assert(condition,label);checks++};
 try{
 await db.exec(fixtures);await db.exec(schema);
 const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333';
 await db.exec('BEGIN');
 for(const u of [a,b,c])await db.query('insert into auth.users values($1)',[u]);
 await db.query('insert into public.scope_account_access values($1,true),($2,true),($3,false)',[a,b,c]);
 async function run(role,user,claims,query,params=[]){
  await db.exec('savepoint attempt');
  try{await db.exec('set local role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[user||'',JSON.stringify(claims||{})]);const result=await db.query(query,params);await db.exec('reset role; release savepoint attempt');return result}
  catch(e){await db.exec('rollback to savepoint attempt;release savepoint attempt');throw e}
 }
 const rpc=(role,u,fn,op,p,claims={is_anonymous:false})=>run(role,u,claims,'select public.'+fn+'($1,$2::jsonb) as result',[op,JSON.stringify(p)]).then(r=>r.rows[0].result);
 const service=(fn,p,role='service_role')=>run(role,null,{},'select public.'+fn+'($1::jsonb) as result',[JSON.stringify(p)]).then(r=>r.rows[0].result);
 const write=(u,op,p,claims)=>rpc('authenticated',u,'scope_fan_competition_v1',op,p,claims),read=(op,p)=>rpc('anon',null,'scope_fan_read_v1',op,p,{});
 const no=async(fn,label)=>{await assert.rejects(fn,label);checks++};
 const d=(await db.query("select to_char((clock_timestamp() at time zone 'America/New_York')::date,'YYYY-MM-DD') d")).rows[0].d;
 // Cross-language exact score parity on 366 x 2 dates; test all legal plans on 8 sample dates.
 const vals=(await db.query("select to_char(d,'YYYY-MM-DD') d,s,scope_fan_private.gm_values(d::date,s) c from generate_series('2027-01-01'::date,'2028-01-01'::date,'1 day') d cross join (values ('NBA'),('NFL')) league(s)")).rows;
 for(const {d,s,c} of vals){let js=Core.challenge(d,s);assert.deepEqual(c,{budget:js.budget,win:js.win,future:js.future,groups:js.groups.map(g=>g.options.map(({id,price,now,future})=>({id,price,now,future})))});checks++}
 for(const {d,s} of vals.slice(0,16)) {const js=Core.challenge(d,s);for(const x of js.groups[0].options)for(const y of js.groups[1].options)for(const z of js.groups[2].options){let ids=[x.id,y.id,z.id],r=Core.evaluate(js,ids);if(r.legal){let out=await db.query('select scope_fan_private.gm_score($1,$2,$3::jsonb) s',[d,s,JSON.stringify(ids)]);pass(out.rows[0].s===r.score,'JS and SQL score parity')}}}
 const input={date:d,sport:'NBA',ids:['0-2','1-2','2-2']},score=Core.evaluate(Core.challenge(d,'NBA'),input.ids).score;
 await no(()=>rpc('anon',null,'scope_fan_competition_v1','submit_gm',input),'anon submit denied');
 await no(()=>write(c,'submit_gm',input),'disabled member denied');await no(()=>write(a,'submit_gm',input,{is_anonymous:true}),'anonymous sign-in denied');await no(()=>write(a,'submit_gm',input,{}),'missing claim denied');
 await no(()=>write(a,'submit_gm',{...input,score:100}),'forged score rejected');await no(()=>write(a,'submit_gm',{...input,actor:b}),'client actor rejected');await no(()=>write(a,'submit_gm',{...input,date:'2099-01-01'}),'future date rejected');await no(()=>write(a,'submit_gm',{...input,ids:['0-0','1-0','2-0']}),'overbudget rejected');
 pass((await write(a,'submit_gm',input)).score===score,'server scores choices');await no(()=>write(a,'submit_gm',input),'one entry');
 await write(b,'submit_gm',input);await write(a,'submit_gm',{...input,sport:'NFL'});
 let ranks=(await read('gm_ranks',{sport:'NBA',date:d})).items;pass(ranks.length===2&&ranks.every(x=>Object.keys(x).sort().join(',')==='code,score'&&x.code!==a&&x.code!==b),'public rank projection excludes IDs');
 let own=await write(a,'my_entries',{});pass(own.gm.length===2&&own.gm.every(x=>x.date===d),'self data restricted');
 await no(()=>run('authenticated',a,{is_anonymous:false},'select * from scope_fan_private.gm_entries'),'direct table denied');await no(()=>run('anon',null,{},'select * from scope_fan_private.predictions'),'anonymous table denied');
 const stamp=(await db.query('select clock_timestamp() as n')).rows[0].n;const now=new Date(stamp).getTime();
 function src(s,t){return 'https://site.api.espn.com/apis/site/v2/sports/'+(s==='NBA'?'basketball/nba':'football/nfl')+'/scoreboard?dates='+Core.day(t).replace(/-/g,'')+'&limit=100'}
 function event(id,t,state='pre',s='NBA'){return{sport:s,event_id:String(id),starts:new Date(t).toISOString(),home_id:'1',away_id:'2',home_name:'Fixture home',away_name:'Fixture away',state,source_url:src(s,t)}}
 const pre=event(101,now+30*60e3),p={sport:'NBA',event_id:'101',team_id:'1'};
 await no(()=>service('scope_fan_ingest_v1',pre,'authenticated'),'client ingest denied');await service('scope_fan_ingest_v1',pre);
 await no(()=>write(a,'pick',{...p,team_id:'3'}),'wrong team rejected');await no(()=>write(a,'pick',{...p,when:0}),'client timestamp rejected');await write(a,'pick',p);await no(()=>write(a,'pick',{...p,team_id:'2'}),'one prediction');
 await service('scope_fan_ingest_v1',event(101,now+45*60e3));pass((await write(a,'my_entries',{})).picks.find(x=>x.event_id==='101').result==='void','reschedule voids');
 await service('scope_fan_ingest_v1',event(102,now+30*60e3));await db.query("update scope_fan_private.games set observed=clock_timestamp()-interval '11 minutes' where event_id='102'");await no(()=>write(a,'pick',{...p,event_id:'102'}),'stale feed locked');
 const dateUTC=new Date(Core.day(now)+'T12:00:00Z');dateUTC.setUTCDate(dateUTC.getUTCDate()-((dateUTC.getUTCDay()+6)%7)-7);const oldT=dateUTC.getTime();
 await service('scope_fan_ingest_v1',event(103,oldT));await no(()=>write(a,'pick',{...p,event_id:'103'}),'past tipoff locked');
 for(let i=0;i<3;i++){
 const id=200+i,t=oldT-i*600e3,base=event(id,t,'in');await service('scope_fan_ingest_v1',base);
 // Synthetic historical pick fixture only; actual client cannot create a past pick.
 await db.query('insert into scope_fan_private.predictions(user_id,sport,event_id,team_id,created) values($1,$2,$3,$4,$5)',[a,'NBA',String(id),i===2?'2':'1',new Date(t-60000).toISOString()]);
 const final={...base,state:'final',home_score:100,away_score:95,winner:'1'};
 if(i===0)await no(()=>service('scope_fan_ingest_v1',{...final,winner:'2'}),'inconsistent final rejected');
 await service('scope_fan_ingest_v1',final);
 }
 let result=await write(a,'my_entries',{});pass(result.picks.filter(x=>x.result==='correct').length===2&&result.picks.filter(x=>x.result==='incorrect').length===1,'trusted finals grade correctly');
 let w;
 // Compute Eastern Monday robustly from game fixture.
 let dt=new Date(Core.day(oldT)+'T12:00Z');dt.setUTCDate(dt.getUTCDate()-((dt.getUTCDay()+6)%7));w=dt.toISOString().slice(0,10);
 let pr=(await read('prediction_ranks',{sport:'NBA',date:w})).items;
 // The fixtures deliberately share a past Eastern game-date week.
 pass(pr.length===1&&Number(pr[0].correct)===2&&Number(pr[0].graded)===3&&Number(pr[0].accuracy)===66.7,'weekly verified accuracy and sample');
 let polls=(await read('polls',{})).items;pass(polls.length===0,'polls empty by default');
 const poll={title:'Synthetic test fixture only?',choices:['Yes','No'],closes:new Date(now+86400e3).toISOString()};
 await no(()=>service('scope_fan_publish_poll_v1',poll,'authenticated'),'client cannot publish');let pid=(await service('scope_fan_publish_poll_v1',poll)).id;
 await no(()=>write(a,'vote',{poll_id:pid,choice:2}),'bounds enforced');await write(a,'vote',{poll_id:pid,choice:0});await no(()=>write(a,'vote',{poll_id:pid,choice:1}),'one vote per account');await write(b,'vote',{poll_id:pid,choice:1});
 polls=(await read('polls',{})).items;pass(polls.length===1&&polls[0].counts.map(Number).join(',')==='1,1'&&!('user_id'in polls[0]),'aggregate poll counts only');
 await db.exec('ROLLBACK');pass(Number((await db.query('select count(*) n from scope_fan_private.participants')).rows[0].n)===0,'synthetic rows rolled back');
 console.log('Fan competition disposable PostgreSQL WASM checks passed: '+checks+' (real SQL; synthetic auth/API fixtures; no production calls).');
 }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
