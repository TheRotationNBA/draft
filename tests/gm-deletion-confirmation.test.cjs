const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {leagueDeletionReady}=require('../fantasy.js');
const room='ABCDEF1234567890',other='1234567890ABCDEF',title='Test';
test('deletion requires exact current commissioner, room and title',()=>{
 const t={me:1,room,title};
 a.equal(leagueDeletionReady(t,t,title),true);
 for(const [current,original,typed] of [[{...t,me:2},t,title],[{...t,me:0},t,title],[{...t,me:'1'},t,title],[t,t,'test'],[t,t,'Test '],[{...t,room:other},t,title],[{...t,title:'Changed'},t,title],[{...t,room:'invalid'},{...t,room:'invalid'},title]])a.equal(leagueDeletionReady(current,original,typed),false);
});
const src=fs.readFileSync(require.resolve('../fantasy.js'),'utf8');
const start=src.indexOf('async function refreshOpenLeague(){'),end=src.indexOf('setInterval(refreshOpenLeague,12000)',start);
const actualRefresh=src.slice(start,end);
const make=(out,stage='draft')=>{
 const el={deletePanelGM:{open:true},deleteTitleGM:{value:title},fmsg:{textContent:''},reloadF:{textContent:'Refresh'}};
 const base={room,title,stage,picks:[],activity:[]};
 const calls=[];
 const c={refreshingLeague:false,box:{open:true,scrollTop:0},d:base,document:{hidden:false},busy:false,me:1,room,secret:'synthetic',sport:'NBA',dirty:true,
 requestData:async()=>out,forgetLeague:id=>calls.push('forget:'+id),lobby:()=>calls.push('lobby'),warn:text=>calls.push(text),render:()=>calls.push('render'),$:id=>el[id]};
 vm.createContext(c);vm.runInContext(actualRefresh,c);
 return {c,calls,el,base};
};
test('active draft and seasonal refresh preserves exact title confirmation',async()=>{
 for(const stage of ['draft','season']){
 const x=make({me:1,data:{room,title,stage,picks:['Synthetic player'],activity:[]}},stage);
 await x.c.refreshOpenLeague();
 a.deepEqual(x.calls,[]);a.equal(x.el.deleteTitleGM.value,title);a.equal(x.c.d,x.base);
 a.match(x.el.fmsg.textContent,/confirmation has been preserved/);
 a.equal(x.el.reloadF.textContent,'Refresh · update available');
 }
});
test('confirmed deletion, loss of manager authority, stale room and changed title override the preserved panel',async()=>{
 for(const [out,expected] of [
 [{missing:true},['forget:'+room,'lobby','This league was deleted and is no longer available.']],
 [{me:0,data:{room,title}},['lobby','Manager access changed.']],
 [{me:2,data:{room,title}},['render','League identity or commissioner access changed. Review the refreshed league.']],
 [{me:1,data:{room:other,title}},['render','The refreshed room did not match this league. Reopen it before retrying.']],
 [{me:1,data:{room,title:'Changed'}},['render','League identity or commissioner access changed. Review the refreshed league.']]]){
 const x=make(out);await x.c.refreshOpenLeague();a.deepEqual(x.calls,expected);a.equal(x.c.room,room);
 }
});
