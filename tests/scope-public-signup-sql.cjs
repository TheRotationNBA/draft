const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{PGlite}=require(process.env.ACCOUNT_PGLITE||'@electric-sql/pglite');
const sql=f=>fs.readFileSync(path.join(__dirname,'..','qa',f),'utf8');
(async()=>{let db=new PGlite();try{
 await db.exec(sql('scope-account-fixture.sql'));await db.exec(sql('scope-account-foundation.sql'));
 await db.exec("alter table auth.users add column email_confirmed_at timestamptz, add column created_at timestamptz, add column invited_at timestamptz, add column is_anonymous boolean not null default false, add column email text, add column encrypted_password text, add column raw_app_meta_data jsonb");
 await db.exec(sql('scope-public-signup-foundation.sql'));
 const ids=Array.from({length:9},(_,i)=>'aaaaaaa'+i+'-1111-4111-8111-111111111111');
 async function make(i,opts={}){const {created='2027-01-01 00:00:01+00',invited=null,anon=false,email='fixture@example.test',password='fixture-hash',provider='email'}=opts;await db.query("insert into auth.users(id,created_at,invited_at,is_anonymous,email,encrypted_password,raw_app_meta_data) values($1,$2,$3,$4,$5,$6,$7)",[ids[i],created,invited,anon,email,password,JSON.stringify({provider})]);}
 async function confirm(i){await db.query("update auth.users set email_confirmed_at='2027-01-01 00:01:00+00' where id=$1",[ids[i]])}
 const enrolled=async i=>(await db.query('select enabled from public.scope_account_access where user_id=$1',[ids[i]])).rows;
 await make(0);await confirm(0);assert.deepEqual(await enrolled(0),[]);
 await db.exec("update scope_public_registration.launch set enabled=true,opened_at='2027-01-01 00:00:00+00'");
 await make(1);assert.deepEqual(await enrolled(1),[]);await confirm(1);assert.deepEqual(await enrolled(1),[{enabled:true}]);
 await make(2,{created:'2026-12-31 23:59:00+00'});await confirm(2);
 await make(3,{invited:'2027-01-01 00:00:00+00'});await confirm(3);
 await make(4,{anon:true});await confirm(4);
 await make(5,{provider:'google'});await confirm(5);
 await make(6);await db.query('insert into public.scope_staff values ($1,true)',[ids[6]]);await confirm(6);
 await make(7,{password:null});await confirm(7);
 for(let i=2;i<=7;i++)assert.deepEqual(await enrolled(i),[]);
 await make(8);await db.query('insert into public.scope_account_access values ($1,false)',[ids[8]]);await confirm(8);assert.deepEqual(await enrolled(8),[{enabled:false}]);
 const grants=(await db.query("select has_schema_privilege('authenticated','scope_public_registration','USAGE') schema,has_function_privilege('authenticated','scope_public_registration.enroll_verified()','EXECUTE') exec,has_table_privilege('authenticated','scope_public_registration.launch','UPDATE') upd")).rows[0];assert.deepEqual(grants,{schema:false,exec:false,upd:false});
 await db.exec(sql('scope-public-signup-rollback.sql'));assert.deepEqual(await enrolled(1),[{enabled:true}]);assert.deepEqual(await enrolled(8),[{enabled:false}]);console.log('PASS: verified new email only, disabled gate, staff/anonymous/invite/old accounts blocked, revocation and rollback preserved');
 }finally{await db.close()}})().catch(e=>{console.error(e);process.exitCode=1});
