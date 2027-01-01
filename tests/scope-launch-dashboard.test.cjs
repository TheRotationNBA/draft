const {test}=require('node:test'),assert=require('node:assert/strict'),UI=require('../scope-launch-dashboard.js');
const fixture={"schema":1,"generated_at":"2027-01-01T12:00:00.000Z","period":{"from":"2026-12-03","to":"2027-01-01","timezone":"America/New_York","today_partial":true},"accounts":{"verified_enrolled_total":1,"verified_enrolled_created":1,"confirmed_nonstaff_auth_total":2,"confirmed_nonstaff_auth_created":1},"site":{"recorded_days":2,"reported_browser_days":7,"reported_drafts":3,"reported_trades":3,"days":[{"day":"2026-12-03","browser_days":4,"drafts":1,"trades":2},{"day":"2027-01-01","browser_days":3,"drafts":2,"trades":1}]},"features":{"records":4,"observed_codes":2,"repeat_codes":1,"recorded_days":2,"rows":[{"feature":"Competition Center","browser_days":2,"browser_codes":1},{"feature":"Daily Challenge","browser_days":2,"browser_codes":2}]},"engagement":{"ranked_entries":1,"game_choices":1,"weekly_entries":1},"publisher":{"snapshot_count":0,"latest":null}};
test('allowlisted aggregate normalization and CSV never expose raw identity fields',()=>{
 const input=structuredClone(fixture);input.email='private@example.test';input.accounts.user_id='private-user';input.features.rows[0].actor='private-code';input.site.days[0].token='private-token';
 const v=UI.sanitizeAggregate(input);assert.deepEqual(v,fixture);const csv=UI.csv(input);assert.match(csv,/Site-wide returning visitors.*Not measured/);assert.match(csv,/Subscriber snapshot.*Not recorded/);assert.doesNotMatch(csv,/private@example|private-user|private-code|private-token/);
});
test('rejects unknown feature, invalid period and contradictory counts rather than displaying estimates',()=>{
 const x=structuredClone(fixture);x.features.rows[0].feature='=UNSAFE';assert.throws(()=>UI.sanitizeAggregate(x));const y=structuredClone(fixture);y.site.reported_browser_days=0;assert.throws(()=>UI.csv(y));const z=structuredClone(fixture);z.period.to='2027-01-02';assert.throws(()=>UI.sanitizeAggregate(z));
});
test('server edge verifies Auth, exact enabled admin, explicit RPC entitlement; strips all extras',async()=>{
 const {makeHandler}=await import('../qa/launch-dashboard-edge/handler.mjs'),id='11111111-1111-4111-8111-111111111111';let staff='admin',approved=true,validAuth=true,calls=[];
 const fetcher=async(url,opt)=>{calls.push([url,opt]);if(url.endsWith('/auth/v1/user'))return new Response(JSON.stringify(validAuth?{id,email:'staff@example.test',email_confirmed_at:'2027-01-01',is_anonymous:false}:{}),{status:validAuth?200:401});if(url.includes('/scope_staff?'))return Response.json(staff==='revoked'?[]:[{level:staff,email:'staff@example.test',enabled:true}]);if(url.includes('/rpc/')){assert.deepEqual(JSON.parse(opt.body),{actor:id});if(!approved)return Response.json({error:'private internals'},{status:403});return Response.json({...fixture,email:'private@example.test',actor:'private-identifier'})}throw Error('Unexpected request')};
 const handler=makeHandler({url:'https://fixture.supabase.co',service:'server-only-fixture-key',fetcher});
 const req=(body={action:'summary'},token='Bearer fixture-verified-access-token')=>new Request('https://fixture.edge.test',{method:'POST',headers:{Authorization:token},body:JSON.stringify(body)});
 let r=await handler(req());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),fixture);
 const sent=()=>calls.filter(([u])=>u.includes('/rpc/')).length;
 let n=sent();r=await handler(req({action:'summary',actor:'spoof'}));assert.equal(r.status,400);assert.equal(sent(),n);
 r=await handler(req({action:'summary'},''));assert.equal(r.status,401);
 validAuth=false;r=await handler(req());assert.equal(r.status,401);assert.equal(sent(),n);validAuth=true;
 staff='editor';r=await handler(req());assert.equal(r.status,403);assert.equal(sent(),n);
 staff='revoked';r=await handler(req());assert.equal(r.status,403);assert.equal(sent(),n);
 staff='admin';approved=false;r=await handler(req());assert.equal(r.status,403);assert.doesNotMatch(await r.text(),/private internals|staff@example|server-only/);
 r=await handler(new Request('https://fixture.edge.test'));assert.equal(r.status,405);
});
