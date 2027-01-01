const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),X=require('../scope-fan-community.js');
const id='a1b2c3d4-5678-4abc-8def-0123456789ab';
test('private invite uses fragment only on canonical site; invalid inputs never become links',()=>{
 assert.equal(X.linkFor(id,'NBA'),'https://therotationnba.github.io/draft/scope-fan-competition.html?sport=NBA#challenge='+id);
 assert.equal(X.linkFor(id,'NFL'),'https://therotationnba.github.io/draft/scope-fan-competition.html?sport=NFL#challenge='+id);
 assert.equal(X.linkFor('https://evil.example','NBA'),null);assert.equal(X.linkFor(id,'fake'),null);assert(!X.uuid('a1b2c3d4-5678-1abc-8def-0123456789ab'));
 assert.equal(X.monthRange('2027-01'),'2026-02');assert(X.validMonth('2027-01'));assert(!X.validMonth('2027-13'));
});
test('exact account bridge friend payloads cannot attach IDs, contacts or credentials',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../scope-account-api.js'),'utf8'),a=src.indexOf('function fanPayload('),b=src.indexOf('async function callFanCompetition',a);assert(a>=0&&b>a);
 const fn=new Function('keys','league','uuid',src.slice(a,b)+'\nreturn fanPayload;')((p,keys)=>Object.keys(p).length===keys.length&&keys.every(k=>Object.hasOwn(p,k)),s=>['NBA','NFL'].includes(s),X.uuid);
 for(const [op,p] of [['friends_list',{}],['friend_create',{sport:'NBA'}],['friend_preview',{code:id}],['friend_accept',{code:id,revision:2}],['friend_rotate',{challenge_id:id,revision:1}],['friend_withdraw',{challenge_id:id,revision:4}]]){assert(fn(op,p));assert(!fn(op,{...p,email:'private@example.invalid'}));assert(!fn(op,{...p,token:id}));assert(!fn(op,{...p,user_id:id}))}
 assert(!fn('friend_accept',{code:id,revision:NaN}));assert(!fn('friend_rotate',{challenge_id:id,revision:0}));assert(!fn('friend_accept',{code:id,revision:99}));assert(!fn('friend_preview',{code:'private'}));
 assert(fn('submit_gm',{date:'2027-01-01',sport:'NBA',ids:['0-2','1-2','2-2']}));assert(fn('my_entries',{}));
 assert(src.includes("if(config?.fanCompetitionEnabled!==true)throw Error('Account-ranked competitions are not active yet.')"));
});
