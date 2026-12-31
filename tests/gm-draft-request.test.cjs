const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../fantasy.js'),'utf8');
const start=src.indexOf('async function call(act,payload={},id=room){'),end=src.indexOf('const idMap=',start);
const actual=src.slice(start,end);
function fixture(){
 const pool={disabled:false,isConnected:true,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
 const refresh={disabled:false,isConnected:true},logs=[],requests=[],renders=[];
 let settle,fail;
 const room='ABCDEF1234567890',data={room,title:'Test',stage:'draft'};
 const c={busy:false,sport:'NBA',secret:'synthetic',room,d:data,me:1,key:'fixture',draftFilter:{pos:'PG',q:'Player 05'},$:id=>({liveStock:pool,reloadF:refresh,fmsg:{}}[id]),warn:x=>logs.push(x),console:{error:()=>{}},localStorage:{getItem:()=>null,setItem:()=>{}},render:()=>renders.push(true),requestData:(fn,p)=>{requests.push(p);return new Promise((res,rej)=>{settle=res;fail=rej})}};
 vm.createContext(c);vm.runInContext(actual,c);
 return {c,pool,refresh,logs,requests,renders,reply:(out={me:1,data})=>settle(out),fail:()=>fail(Error('synthetic failed view'))};
}
test('pending manual refresh disables the whole draft action area and retains filter',async()=>{
 const x=fixture(),p=x.c.call('view');
 a.equal(x.c.busy,true);a.equal(x.pool.disabled,true);a.equal(x.refresh.disabled,true);a.equal(x.pool.attrs['aria-busy'],'true');
 await x.c.call('pick',{turn:4,player:'Player 05'});a.equal(x.requests.length,1);a.match(x.logs.at(-1),/already in progress/);
 x.reply();await p;a.equal(x.pool.disabled,false);a.equal(x.refresh.disabled,false);a.equal(x.c.draftFilter.q,'Player 05');a.equal(x.renders.length,1);
 const pick=x.c.call('pick',{turn:4,player:'Player 05'});a.equal(x.requests[1].payload.player,'Player 05');x.reply();await pick;a.equal(x.c.draftFilter.q,'');
});
test('failed view and rejected pick restore controls and preserve current filter',async()=>{
 const x=fixture(),p=x.c.call('view');x.fail();await p;
 a.equal(x.pool.disabled,false);a.equal(x.refresh.disabled,false);a.equal(x.c.draftFilter.q,'Player 05');a.equal(x.renders.length,0);
 const q=x.c.call('pick',{turn:4,player:'Player 05'});x.reply({error:'Invalid draft turn'});await q;
 a.equal(x.pool.disabled,false);a.equal(x.refresh.disabled,false);a.equal(x.c.draftFilter.q,'Player 05');a.equal(x.logs.at(-1),'Invalid draft turn');
});
test('native fieldset disables all existing and newly rendered player controls',()=>a.match(src,/<fieldset id="liveStock" aria-label="Available draft players">/));
