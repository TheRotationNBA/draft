const test=require('node:test'),assert=require('node:assert/strict'),C=require('../sports-experience-core.js');
const store=x=>({getItem:k=>x[k]??null});
test('alerts classify news and retain explicit false preferences',()=>{assert.equal(C.alertType('Spurs injury report'),'injury');assert.equal(C.alertType('Patriots signed a player'),'trade');assert.equal(C.alertType('Team wins tonight'),'news');assert.equal(C.alertPrefs(store({scopeSportsAlertsV1:'{"trade":false,"seen":["x"]}'})).trade,false);assert.equal(C.id('trade','NBA','Spurs signed Player','2026-12-29T17:00:00Z'),C.id('trade','NBA','Spurs Signed Player','2026-12-29T18:00:00Z'));});
test('comparison preserves zero, missing values and lower-is-better semantics',()=>{const r=C.compareTeams({metrics:{a:{value:0,rank:1},b:{value:5}}},{metrics:{a:{value:3,rank:2}}},[['a','Turnovers','',true],['b','Points','',false]]);assert.equal(r[0].a,0);assert.equal(r[0].better,'a');assert.equal(r[1].b,null);assert.equal(r[1].better,null)});
test('career compare requires matching seasons and keys, not fabricated values',()=>{let make=(year,key,val)=>({categories:[{name:'avg',label:'Averages',cols:[{key,label:'PTS',name:'Points'}],rows:[{year,season:String(year),stats:[val]}]}]});assert.deepEqual(C.compareCareer(make(2027,'pts','12.4'),make(2026,'pts','13'),2027),[]);assert.deepEqual(C.compareCareer(make(2027,'pts','12.4'),make(2027,'reb','13'),2027),[]);assert.equal(C.compareCareer(make(2027,'pts','12.4'),make(2027,'pts','13'),2027)[0].rows[0].b,'13')});
test('depth grouping sorts reported production and leaves unknowns unknown',()=>{let r=C.depthGroups([{id:'1',pos:'G',name:'Alpha'},{id:'2',pos:'G',name:'Beta'},{id:'3',pos:'C',name:'Center'}],'NBA',[{id:'2',values:{pointsPerGame:10}}]);assert.equal(r[0].players[0].name,'Beta');assert.equal(r[0].players[1].sortMetric,null);assert.equal(r[1].group,'Centers');assert.equal(C.depthGroups([{name:'Safety',pos:'SS'}],'NFL')[0].group,'DB')});
test('local results only show earned achievements',()=>{let a=C.achievements(store({scopePlaybookV1:JSON.stringify({takeover:{history:[{season:2026,wins:55,losses:27,title:true}]},activity:[{title:'Draft',score:9}]}),'scopeQuoteBest:NBA':'17'}));assert.equal(a.career.titles,1);assert.equal(a.activity.length,1);assert.equal(a.best[0].score,17);assert.equal(C.achievements(store({})).career,null)})

test('browser alerts never prompt or deliver when opt-in or permission is absent',async()=>{
 let worker=0,opened=0;const N=class {static permission='default';constructor(){throw Error('should not deliver')}};
 const row={league:'NBA',title:'Reported injury update',id:'injury:test'};
 assert.equal(await C.sendAlert(row,{Notification:N,enabled:()=>true,worker:async()=>{worker++},open:()=>opened++}),false);
 N.permission='granted';assert.equal(await C.sendAlert(row,{Notification:N,enabled:()=>false,worker:async()=>{worker++},open:()=>opened++}),false);
 assert.equal(worker,0);assert.equal(opened,0);
});
test('opted-in alert uses active worker and safe dashboard data',async()=>{
 let sent=[];const N=class {static permission='granted';constructor(){throw Error('mobile constructor unavailable')}};
 const reg={active:true,showNotification:async(...x)=>sent.push(x)};
 assert.equal(await C.sendAlert({league:'NFL',title:'Reported trade',id:'tx1'},{Notification:N,enabled:()=>true,serviceWorker:{getRegistration:async()=>reg},open:()=>{}}),true);
 assert.equal(sent.length,1);assert.equal(sent[0][0],'The Full Scope · NFL');assert.deepEqual(sent[0][1].data,{kind:'scope-sports-alert',league:'NFL'});
});
test('permission revocation or opt-out while worker starts prevents delivery',async()=>{
 let enabled=true,delivered=0;const N=class {static permission='granted';constructor(){delivered++}};
 assert.equal(await C.sendAlert({league:'NBA',title:'Update',id:'t'},{Notification:N,enabled:()=>enabled,worker:async()=>{enabled=false;return {active:true,showNotification:async()=>delivered++}},open:()=>{}}),false);
 assert.equal(delivered,0);
});
test('worker registration is bounded and desktop fallback opens dashboard, not source URL',async()=>{
 const inactive={active:null},reg=await C.alertWorker({getRegistration:async()=>null,register:async()=>inactive,ready:new Promise(()=>{})},5);assert.equal(reg,null);
 let note,opened;const N=class {static permission='granted';constructor(){note=this} close(){}};
 assert.equal(await C.sendAlert({league:'NBA',title:'Update',id:'x',link:'https://example.com/'},{Notification:N,enabled:()=>true,worker:async()=>null,open:x=>opened=x}),true);
 note.onclick();assert.equal(opened,'./sports-center.html?view=my&league=NBA');
});
test('service worker notification clicks focus the matching dashboard or safely open it',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),handlers={},focus=[],opened=[];
 const scope='https://therotationnba.github.io/draft/',target=scope+'sports-center.html?view=my&league=NFL';
 let windows=[{url:target,focus:async()=>focus.push(1)}];
 const self={registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn,clients:{matchAll:async()=>windows,openWindow:async url=>opened.push(url)}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../rotation-worker.js'),'utf8'),{self,URL,URLSearchParams});
 let pending;const click=(data)=>handlers.notificationclick({notification:{data,close(){}},waitUntil:p=>pending=p});
 click({kind:'scope-sports-alert',league:'NFL',url:'https://example.com'});await pending;assert.equal(focus.length,1);assert.equal(opened.length,0);
 windows=[];click({kind:'scope-sports-alert',league:'NFL'});await pending;assert.deepEqual(opened,[target]);
 pending=null;click({kind:'scope-sports-alert',league:'https://example.com'});assert.equal(pending,null);
});
