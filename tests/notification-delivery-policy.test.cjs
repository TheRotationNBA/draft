const test=require('node:test'),assert=require('node:assert/strict'),P=require('../tools/notification-delivery-policy.cjs');
test('notification staging policy is fail-closed and consent-gated',()=>{
 const now=Date.parse('2027-01-04T15:00:00Z'),sub={id:'synthetic-only',status:'verified',verifiedAt:now-1000,topics:{weekly_gm:true,trade:true},follows:['NBA:SAS']};
 const e={topic:'trade',key:'fixture-confirmed-event',at:now-100,expiresAt:now+1000,verified:true,follows:['NBA:SAS']};
 const row=P.candidate(sub,e,new Set(),now);assert(row);assert.equal(P.canQueue({...sub,status:'pending'},e,now),false);assert.equal(P.canQueue({...sub,revokedAt:now},e,now),false);
 assert.equal(P.canQueue(sub,{...e,verified:false},now),false);assert.equal(P.canQueue(sub,{...e,expiresAt:now},now),false);assert.equal(P.canQueue(sub,{...e,at:now-2000},now),false);assert.equal(P.canQueue(sub,{...e,follows:['NBA:BOS']},now),false);
 assert.equal(P.candidate(sub,e,new Set([row.id]),now),null);
 assert.equal(P.canDeliver({},row,sub,now),false);assert.equal(P.canDeliver({notificationsEnabled:true,providerVerified:false,remainingDailyCap:1},row,sub,now),false);
 const cfg={notificationsEnabled:true,providerVerified:true,remainingDailyCap:1};
 assert.equal(P.canDeliver(cfg,row,sub,now),true);assert.equal(P.canDeliver({...cfg,remainingDailyCap:0},row,sub,now),false);
 assert.equal(P.canDeliver(cfg,row,{...sub,topics:{trade:false}},now),false);assert.equal(P.canDeliver(cfg,row,{...sub,status:'revoked'},now),false);assert.equal(P.canDeliver(cfg,{...row,expiresAt:now},sub,now),false);
 assert.deepEqual(P.previousEasternWeek(new Date(now)),{start:'2026-12-28',end:'2027-01-03'});
});
