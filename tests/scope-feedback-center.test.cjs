const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../scope-feedback-center.js');
const valid={type:'Bug report',category:'NBA draft and trade',feature:'NBA Mock Draft Simulator',device:'Prefer not to say',title:'Draft button issue',details:'The next pick does not advance.',steps:'Open draft and choose a pick.',expected:'Advance to the next team.',reply:true};
test('Structured report uses actual selected fields, no publication consent or contact identity',()=>{
 const r=C.prepare(valid);assert.equal(r.payload.kind,'Bug report');assert.equal(r.payload.consent,false);assert.match(r.payload.body,/Category: NBA draft and trade/);assert.match(r.payload.body,/Private reply requested: Yes, in this browser/);assert.match(r.report,/Steps to reproduce/);assert.equal(r.bodyLength,C.count(r.payload.body));assert.deepEqual(Object.keys(r.payload),['kind','title','body','consent']);assert.equal(C.prepare({...valid,type:'Suggestion'}).payload.kind,'Feedback');
});
test('Rejects contact details, credential-shaped text, private URLs and control characters',()=>{
 for(const value of ['contact a@example.test','Call 555-123-4567','HQ-abcdefghijklmnopqrstuvwxyz1234567890ABC','Recovery code: secret','https://example.test/a?token=private','abc\u202Edef','eyJabcdefghijk.abcdefghijk.'])assert.throws(()=>C.prepare({...valid,details:value}),/appears to include/);
 assert.equal(C.sensitive('Password reset button is missing on the account page.'),false);
});
test('Invalid category, mismatched feature, empty title and excessive text fail before share or submission',()=>{
 assert.throws(()=>C.prepare({...valid,category:'Invalid'}));assert.throws(()=>C.prepare({...valid,feature:'NFL Trade Machine'}));assert.throws(()=>C.prepare({...valid,title:'x'}));assert.throws(()=>C.prepare({...valid,details:'a'.repeat(851)}));
});
test('Private history projects only feedback/bug titles, status, date and reply, with no raw identities',()=>{
 const r=C.cleanHistory([{kind:'Ask Nick',title:'Other private item',status:'New'},{kind:'Feedback',title:'Fixture',status:'Reviewed',reply:'Private reply',created:'2027-01-01T00:00:00Z',actor:'secret'},{kind:'Bug report',title:'Invalid',status:'unknown'}]);assert.equal(r.length,1);assert.deepEqual(Object.keys(r[0]),['kind','title','status','reply','created']);assert.equal(r[0].reply,'Private reply');assert.doesNotMatch(JSON.stringify(r),/Other private item|secret/);
});
