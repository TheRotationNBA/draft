const test=require('node:test'),assert=require('node:assert/strict'),U=require('../scope-universe-sync.js');
const asJSON=x=>JSON.parse(JSON.stringify(x));
const bag=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const sample={version:1,data:{'lineup:NBA':['tim-duncan'],'passportRewards':{collection:['tim-duncan'],claims:['NBA:2026-12-31']},'owner:NFL':{name:'Tides',city:'Test',seed:'1',history:[],draft:{year:1,ids:['QB-1']}},'reading:sports':['https://thefullscope.substack.com/p/the-art-of-the-comeback'],watch:[{id:'test',title:'Fixture',date:'2027-01-01',done:false}]}};
test('fresh random separate code, AES-GCM authenticated round trip and wrong-code denial',async()=>{
 const c=U.code(),other=U.code();assert.match(c,/^UN-[A-Za-z0-9_-]{43}$/);assert.notEqual(c,other);
 const box=await U.seal(c,sample);assert.match(box.access_key,/^[a-f0-9]{64}$/);assert.equal(box.access_key,(await U.derive(c)).access);assert.notEqual(box.access_key,(await U.derive(other)).access);
 assert.deepEqual(asJSON(await U.unseal(c,box.body)),sample);assert.notEqual(box.body,(await U.seal(c,sample)).body);assert.ok(!box.body.includes('Tides'));await assert.rejects(()=>U.unseal(other,box.body));const x=Buffer.from(box.body,'base64');x[x.length-1]^=1;await assert.rejects(()=>U.unseal(c,x.toString('base64')));await assert.rejects(()=>U.derive(c.replace('UN-','HQ-')));
});
test('allowlist and exact replacement preserve unrelated private data',()=>{
 const a=bag(),b=bag();a.setItem('scopeUniverse:watch',JSON.stringify(sample.data.watch));a.setItem('scopeUniverse:secret','sensitive');a.setItem('privateGMToken','unrelated');b.setItem('privateGMToken','other-device');b.setItem('scopeUniverse:lineup:NBA','["other"]');
 const snap=U.snapshot(a);assert.deepEqual(asJSON(snap),{version:1,data:{watch:sample.data.watch}});U.restore(b,snap);assert.equal(b.getItem('scopeUniverse:lineup:NBA'),null);assert.equal(b.getItem('privateGMToken'),'other-device');assert.equal(b.getItem('scopeUniverse:secret'),null);assert.equal(U.summary(snap).watchlist,1);
 const bad={version:1,data:{...sample.data,secret:'no'}};assert.throws(()=>U.normal(bad));assert.throws(()=>U.normal({version:1,data:{'reading:sports':['javascript:alert(1)']}}));assert.throws(()=>U.normal(JSON.parse('{"version":1,"data":{"daily:NBA":{"__proto__":{"x":1}}}}')));
});
test('restore rolls back earlier writes on a storage error',()=>{
 const a=bag();a.setItem('scopeUniverse:lineup:NBA','["old"]');const old=a.setItem;let one=true;a.setItem=(k,v)=>{if(k==='scopeUniverse:watch'&&one){one=false;throw new Error('quota')}old(k,v)};assert.throws(()=>U.restore(a,sample));assert.equal(a.getItem('scopeUniverse:lineup:NBA'),'["old"]');assert.equal(a.getItem('scopeUniverse:passportRewards'),null);
});
