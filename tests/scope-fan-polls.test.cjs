const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),C=require('../scope-fan-polls-core.js');
test('90 original distinct prompts rotate by exact Eastern date and stable IDs',()=>{
 const all=new Set();for(const cat of C.categories){const ids=new Set(),questions=new Set();for(let i=0;i<30;i++){const d=C.shift('2027-01-01',i),q=C.poll(d,cat);ids.add(q.id);questions.add(q.question);all.add(q.question);assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert(q.context.length>15)}assert.equal(ids.size,30);assert.equal(questions.size,30)}
 assert.equal(all.size,90);assert.equal(C.day(Date.parse('2027-01-01T04:59Z')),'2026-12-31');assert.equal(C.day(Date.parse('2027-07-01T04:01Z')),'2027-07-01');assert(!C.inWindow('2027-01-02','2027-01-01'));assert(!C.inWindow('2027-02-30','2027-03-01'));assert(C.inWindow('2026-12-18','2027-01-01'));assert(!C.inWindow('2026-12-17','2027-01-01'));
});
test('device-only opinion lock, archive, corrupt-state rejection, three-category recap',()=>{
 const d='2027-01-01';let state={version:1,records:[]};for(const cat of C.categories){const r=C.vote(state,d,cat,1,d);assert(r.ok);state=r.state;assert.equal(C.selected(state,d,cat,d).choice,1);const duplicate=C.vote(state,d,cat,2,d);assert(!duplicate.ok);assert.equal(duplicate.record.choice,1)}
 assert.deepEqual(C.recap(state,d),{opinions:3,days:1,completeDays:1,streak:1,today:3});assert(!C.vote(state,'2026-12-31','NBA',1,d).ok);assert(!C.vote(state,d,'NBA',7,d).ok);
 const raw={version:1,records:[...state.records,{...state.records[0],choice:3},{date:d,category:'NFL',poll_id:'forged',choice:2},{...state.records[1],date:'2099-01-01'}]};assert.equal(C.clean(raw,d).records.length,3);assert.equal(C.clean({version:9,records:state.records},d).records.length,0);
});
test('share link contains only public poll route and date/category, no personal identifier',()=>{
 const q=C.poll('2027-01-01','MOVIES'),s=C.share(q,2);assert(s.includes(q.question)&&s.includes(q.choices[2]));assert(s.endsWith('https://therotationnba.github.io/draft/scope-fan-polls.html?category=movies&date=2027-01-01'));assert.equal(C.share(q,9),'');
});
test('aggregate must exactly match the daily catalog and actual counts; no invented feedback',()=>{
 const q=C.poll('2027-01-01','NBA'),r={date:q.date,category:q.category,poll_id:q.id,question:q.question,choices:q.choices,context:q.context,total:3,counts:[2,1,0,0],percentages:[66.7,33.3,0,0],asOf:'2027-01-01T18:00Z'};
 assert.deepEqual(C.aggregate(r,q).counts,[2,1,0,0]);assert.equal(C.aggregate({...r,total:5},q),null);assert.equal(C.aggregate({...r,percentages:[99,1,0,0]},q),null);assert.equal(C.aggregate({...r,question:'Forged'},q),null);assert.equal(C.aggregate({...r,poll_id:'wrong'},q),null);assert.equal(C.aggregate({...r,counts:[0,-1,3,1]},q),null);assert.equal(C.aggregate({...r,counts:[0,0,0,0],percentages:[0,0,0,0],total:0},q).total,0);
});
test('account bridge exact payload only, gate false still denies attempts',()=>{
 const s=fs.readFileSync(path.join(__dirname,'../scope-account-api.js'),'utf8'),a=s.indexOf('function dailyPollPayload'),b=s.indexOf('async function callFanPolls',a);assert(a>=0&&b>a);const fn=new Function('keys',s.slice(a,b)+'\nreturn dailyPollPayload;')((p,ls)=>Object.keys(p).length===ls.length&&ls.every(k=>Object.hasOwn(p,k)));
 assert(fn('mine',{date:'2027-01-01',category:'NBA'}));assert(fn('vote',{date:'2027-01-01',category:'MOVIES',poll_id:'movies-30-v1',choice:3}));assert(!fn('vote',{date:'2027-01-01',category:'NBA',poll_id:'nfl-01-v1',choice:1}));assert(!fn('vote',{date:'2027-01-01',category:'NBA',poll_id:'nba-01-v1',choice:1,user_id:'private'}));assert(!fn('mine',{date:'2027-01-01',category:'NBA',email:'x@example.invalid'}));assert(s.includes("if(config?.fanCompetitionEnabled!==true)throw Error('Account-ranked competitions are not active yet.')"));
});
