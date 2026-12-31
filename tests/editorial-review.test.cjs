const {test}=require('node:test');
test('editorial evidence validation, comparability, release review and safe CSV',()=>{

const a=require('node:assert/strict'),H=require('../control.js').editorial;
const x={title:'A',link:'https://example.com/a',source:'Substack dashboard',metric:'Article views',start:'2026-12-01',end:'2026-12-31',count:'2'};
a.equal(H.normalize(x).count,2);a.equal(H.normalize({...x,count:'0'}).count,0);
for(const p of [{count:''},{count:'1e6'},{count:-3},{start:'2026-02-31'},{start:'2027-01-01'},{link:'http://example.com/a'},{link:'javascript:alert(1)'},{link:'https://user:secret@example.com'}])a.throws(()=>H.normalize({...x,...p}));
const rows=H.upsert(H.upsert(H.upsert([],x),{...x,count:10}),{...x,title:'B',link:'https://example.com/b',count:20});
a.equal(rows.length,2);a.deepEqual(H.groups(rows)[0].map(r=>r.count),[20,10]);
const split=H.upsert(rows,{...x,metric:'Audio plays',count:5});
a.equal(H.groups(split).length,2);
a.match(H.csv(H.upsert([],{...x,title:'=SUM(1,1)'})),/"'=SUM\(1,1\)"/);
a.equal(H.articleError({kind:'Article',body:'Original',link:'https://example.com/audio'}),'');
a.ok(H.articleError({kind:'Article',body:'',link:''}));
a.ok(H.articleError({kind:'Article',body:'Original',link:'https://user:secret@example.com'}));
a.equal(H.requirements({kind:'Article'}).length,3);
a.equal(H.requirements({kind:'Magazine'}).length,1);
a.equal(typeof require('../control.js').site,'function');
console.log('Editorial helper + existing analytics exports passed all assertions');
});
