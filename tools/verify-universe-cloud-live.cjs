/* Explicit disposable encrypted locker test. Only run on the authorized Rotation project. */
if(!process.argv.includes('--confirm-disposable'))throw Error('Explicit --confirm-disposable is required for production writes.');
const U=require('../scope-universe-sync.js'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const api=`import sys, json, urllib.request, urllib.error,re
x=json.load(sys.stdin)
with urllib.request.urlopen('https://therotationnba.github.io/draft/desk-api.js',timeout=15) as f:s=f.read().decode()
m=re.search(r"const base='(https://ttgtgkurnnfimdwaknsb\\.supabase\\.co/rest/v1/rpc/)', key='(sb_publishable_[A-Za-z0-9_-]+)'",s)
assert m and x['op'] in ('rotation_sync','rotation_remove')
request=urllib.request.Request(m[1]+x['op'],data=json.dumps(x['body']).encode(),headers={'apikey':m[2],'Content-Type':'application/json','Accept':'application/json'},method='POST')
try:
 with urllib.request.urlopen(request,timeout=18) as f: print(json.dumps({'status':f.status,'body':json.load(f)}))
except urllib.error.HTTPError as e: print(json.dumps({'status':e.code,'body':None}))
`;
function rpc(op,body){return JSON.parse(execFileSync('python',['-c',api],{input:JSON.stringify({op,body}),encoding:'utf8',timeout:45000,stdio:['pipe','pipe','pipe']}))}
(async()=>{const code=U.code(),{access}=await U.derive(code),read=()=>rpc('rotation_sync',{access_key:access});let initial={version:1,data:{'lineup:NBA':['tim-duncan'],watch:[{id:'disposable',title:'Synthetic Fixture',date:'',done:false}]}},touched=false;
try{
 let r=read();assert.equal(r.status,200);assert.equal(r.body,null);
 let box=await U.seal(code,initial);touched=true;r=rpc('rotation_sync',{...box,expected:0});assert.equal(r.status,200);assert.equal(r.body.rev,1);
 let copy=read();assert.equal(copy.status,200);assert.deepEqual(JSON.parse(JSON.stringify(await U.unseal(code,copy.body.body))),initial);
 initial.data.watch[0].done=true;box=await U.seal(code,initial);r=rpc('rotation_sync',{...box,expected:1});assert.equal(r.status,200);assert.equal(r.body.rev,2);
 r=rpc('rotation_sync',{...box,expected:1});assert.ok(r.status>=400);
 copy=read();assert.equal(copy.body.rev,2);assert.equal((await U.unseal(code,copy.body.body)).data.watch[0].done,true);
 console.log('PASS production encrypted save, cross-device decryption, update and stale version rejection');
}finally{
 if(touched){const current=read();if(current.status===200&&current.body?.rev){let r=rpc('rotation_remove',{access_key:access,expected:current.body.rev});assert.equal(r.status,200);assert.equal(r.body,true)}const after=read();assert.equal(after.status,200);assert.equal(after.body,null);console.log('PASS disposable production locker removed and verified absent')}
}
})().catch(e=>{console.error('Production test failed:',e.name);process.exitCode=1})
