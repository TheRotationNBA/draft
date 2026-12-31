const assert=require('node:assert/strict'),{normalize,url}=require('../tools/fan-competition-ingest.cjs');
const d='2027-01-01',t='2027-01-01T18:00:00Z';
function game(id,state='pre',name='STATUS_SCHEDULED',completed=false,hscore='100',ascore='95',hw=true,aw=false){return{id:String(id),date:t,competitions:[{status:{type:{state,name,completed}},competitors:[{homeAway:'home',team:{id:'1',displayName:'Fixture home'},score:hscore,winner:hw},{homeAway:'away',team:{id:'2',displayName:'Fixture away'},score:ascore,winner:aw}]}]}}
const rows=normalize({events:[game(1),game(2,'post','STATUS_FINAL',true),game(3,'post','STATUS_FINAL',true,'90','100',true,false),game(4,'pre','STATUS_POSTPONED'),game(5),game(5),game(6,'post','STATUS_FINAL',true,'100','100',false,false),game(7,'post','STATUS_FINAL',true,'','10')]},'NBA',d);
assert.deepEqual(rows.map(x=>x.event_id),['1','2']);assert.equal(rows[0].state,'pre');assert(!('winner'in rows[0]));assert.equal(rows[1].winner,'1');assert.equal(rows[1].source_url,url('NBA',d));
const tie=normalize({events:[game(8,'post','STATUS_FINAL',true,'20','20',false,false)]},'NFL',d);assert.equal(tie.length,1);assert.equal(tie[0].winner,null);
assert.equal(normalize({events:[game(9)]},'NBA','2027-01-02').length,0);assert.throws(()=>normalize({events:null},'NBA',d));assert.throws(()=>normalize({events:[]},'MLB',d));console.log('Trusted intake adapter tests passed: final consistency, tie, duplicate, postponed, invalid scores and wrong date rejected.');

