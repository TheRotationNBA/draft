'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const G=require('../gm-lab-core.js'),D=require('../daily-challenges.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const now=Date.parse('2027-01-05T20:00:00Z'),day=D.day(now),yesterday='2027-01-04',sunday='2027-01-03';
assert.equal(D.day(Date.parse('2027-03-14T04:59:00Z')),'2027-03-13');
assert.equal(D.day(Date.parse('2027-03-14T05:00:00Z')),'2027-03-14');
assert.equal(D.day(Date.parse('2027-07-04T03:59:00Z')),'2027-07-03');
assert.equal(D.day(Date.parse('2027-07-04T04:00:00Z')),'2027-07-04');
assert.equal(D.week(day).start,yesterday);
const map=new Map(),store={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,String(v))},at=d=>Date.parse(d+'T17:00:00Z');
const rec=(date,league,score)=>({date,league,score,at:at(date)}),gm=(date,sport,stamp=date)=>{const c=G.challenge(date,sport),ids=c.groups.map(g=>g.options[2].id);return {version:G.version,date,sport,ids,score:G.evaluate(c,ids).score,at:at(stamp)}};
store.setItem(D.KEYS.trivia,JSON.stringify([rec(sunday,'Movies',100),rec(yesterday,'NBA',0),rec(yesterday,'NBA',100),rec(day,'NFL',75),rec(day,'Movies',100),rec('2027-01-06','NBA',100),rec(day,'NBA',500)]));
store.setItem(D.KEYS.gm,JSON.stringify([gm(yesterday,'NBA'),gm(day,'NFL'),gm(sunday,'NFL',day)]));
store.setItem(D.KEYS.prediction,JSON.stringify({picks:[{league:'NBA',eventId:'1',teamId:'2',day,start:now+3600000,when:now-3600000},{league:'NBA',eventId:'1',teamId:'2',day,start:now+3600000,when:now-3600000},{league:'NFL',eventId:'3',teamId:'4',day,start:now-3600000,when:now},{league:'NFL',eventId:'5',teamId:'4',day,start:now+3600000,when:at(yesterday)}]}));
const records=D.records(store,G,now),m=D.metrics(records,day);assert.equal(records.length,7);assert.equal(records.find(x=>x.kind==='trivia'&&x.date===yesterday).score,0);
assert.equal(m.current,3);assert.equal(m.longest,3);assert.equal(m.todayKinds.length,3);assert.equal(m.currentWeekRecord.days,2);assert.equal(m.currentWeekRecord.categories,5);assert.equal(m.weeks[0].start,yesterday);
assert.equal(D.metrics(records,'2027-01-06').current,3);assert.equal(D.metrics(records,'2027-01-07').current,0);assert.equal(D.records({getItem:()=>'{bad'},G,now).length,0);
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.style={setProperty:(k,v)=>this.style[k]=v};this.disabled=false;this.open=false;this.parentNode=null;this._text='';this.classList={add:()=>{}}}
 set textContent(x){this._text=x;this.children=[]} get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
 setAttribute(k,v){this.attributes[k]=v} append(...nodes){nodes.forEach(n=>{n.parentNode=this;this.children.push(n)})}
 after(node){const i=this.parentNode.children.indexOf(this);this.parentNode.children.splice(i+1,0,node);node.parentNode=this.parentNode}
 replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes)}
 showModal(){this.open=true} close(){this.open=false} focus(){} scrollIntoView(){} click(){if(!this.disabled)this.onclick?.()}
}
const all=(e,p)=>[...(p(e)?[e]:[]),...e.children.flatMap(x=>all(x,p))],btn=(e,t)=>{const b=all(e,x=>x.tag==='button'&&x.textContent===t)[0];assert.ok(b,t);return b};
class FixedDate extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
const quoteMap=new Map(),quoteStore={getItem:k=>quoteMap.get(k)||null,setItem:(k,v)=>quoteMap.set(k,String(v))};
const whole=read('clubhouse.js'),atBank=whole.lastIndexOf('const banks='),code=whole.slice(whole.lastIndexOf(';(()=>{',atBank)),banks=JSON.parse(code.match(/const banks=(.*);\nconst titles=/)[1]);
assert.deepEqual(Object.values(banks).map(x=>x.length),[250,250,250]);
const body=new E('body'),head=new E('head'),home=new E('main'),nr=new E('div'),movie=new E('section'),studio=new E('section'),studioNr=new E('div');body.append(home,studio);home.append(nr,movie);studio.append(studioNr);
const document={head,body,createElement:t=>new E(t),querySelector:s=>({'#home .nrShelf':nr,'.fsStudio .nrShelf':studioNr,'#home #movieStrip':movie}[s]||null),getElementById:()=>null};
vm.runInNewContext(code,{document,location:{search:'?quotes=NBA&daily=1',href:'https://example.com/football.html?quotes=NBA&daily=1'},URL,URLSearchParams,localStorage:quoteStore,navigator:{},Date:FixedDate});
const dialog=body.children.find(x=>x.id==='scopeQuoteGame'),question=banks.NBA[D.ordinal(day)%250];assert.ok(dialog.open);assert.ok(dialog.textContent.includes('Daily challenge · 1 / 1 · 0 points · '+day+' Eastern'));btn(dialog,question[1]).click();btn(dialog,'Results').click();
let logged=JSON.parse(quoteStore.getItem(D.KEYS.trivia));assert.equal(logged.length,1);assert.equal(logged[0].date,day);assert.equal(logged[0].score,100);
btn(dialog,'Daily challenge').click();btn(dialog,question[1]).click();btn(dialog,'Results').click();assert.equal(JSON.parse(quoteStore.getItem(D.KEYS.trivia)).length,1);
const gmSrc=read('gm-lab.js'),begin=gmSrc.indexOf('function creditDailyGM('),end=gmSrc.indexOf('function save(rec)',begin),ctx={Date:FixedDate,localStorage:quoteStore,C:G};
vm.runInNewContext(gmSrc.slice(begin,end)+'\nthis.credit=creditDailyGM;',ctx);
ctx.credit(gm(day,'NFL'));ctx.credit(gm(day,'NFL'));ctx.credit(gm(yesterday,'NBA'));const gmLog=JSON.parse(quoteStore.getItem(D.KEYS.gm));assert.equal(gmLog.length,1);assert.equal(gmLog[0].date,day);
const app=new E('div'),status=new E('p'),doc={getElementById:id=>id==='dc-app'?app:status,createElement:t=>new E(t),addEventListener:()=>{}};
vm.runInNewContext(read('daily-challenges.js'),{window:{document:doc,localStorage:store,ScopeGMLab:G,setInterval:()=>{},addEventListener:()=>{}},Date:FixedDate});
assert.ok(app.textContent.includes('Current streak (days)'));for(const href of ['./football.html?quotes=NBA&daily=1#home','./gm-lab.html?view=daily&sport=NFL&date='+day,'./fan-lab.html?view=predict&league=NBA','./football.html?competition=Leaderboard#home'])assert.ok(all(app,x=>x.href===href).length,href);
assert.ok(app.textContent.includes('Local trivia, GM and predictions above are private'));
assert.ok(read('daily-challenges.html').includes('id="dc-app"'));console.log('Daily challenge Eastern-date, deduplication, archive exclusion, real entry and weekly records tests passed.');
