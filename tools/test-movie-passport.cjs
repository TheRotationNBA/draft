'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../movie-passport.js'),'utf8'),core=require('../movie-passport.js');
function makeStore(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
for(let i=0;i<core.sets.length;i++){
 let picks=[];for(let n=0;n<7;n++){const b=core.bracket(i,picks);assert.equal(b.path.length,n);assert.equal(b.pair.length,2);picks.push(b.pair[n%2])}
 assert.ok(core.bracket(i,picks).champion);assert.equal(core.bracket(i,['bogus']).path.length,0)
}
assert.equal(new Set(core.films).size,24);assert.equal(core.people.length,18);assert.ok(core.people.every(p=>new Set([p[2],...p[3]]).size===4));
assert.equal(core.clean({ranking:['Inception','Inception','bogus']}).ranking.length,1);
class E {
 constructor(tag){this.tagName=tag;this.textContent='';this.children=[];this.parent=null;this.attrs={};this.disabled=false}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 setAttribute(k,v){this.attrs[k]=v} focus(){} select(){} click(){if(!this.disabled)this.onclick?.()}
 get isConnected(){return this.tagName==='root'||!!this.parent?.isConnected}
 all(predicate){return [this,...this.children.flatMap(c=>c.all(predicate))].filter(predicate)}
 querySelector(tag){return this.all(e=>e.tagName===tag)[0]||null}
}
const store=makeStore();
function entry(page){
 const root=new E('root'),app=new E('div'),note=new E('p'),body=new E('body');body.dataset={page};root.append(app,note);
 const document={body,createElement:tag=>new E(tag),getElementById:id=>id==='app'?app:note};
 const window={document,localStorage:store,addEventListener:()=>{}};vm.runInNewContext(src,{window,console});return {app,note}
}
for(const [page,file] of [['movie','movie-matchups.html'],['passport','scope-passport.html']]){
 const html=fs.readFileSync(path.join(__dirname,'../'+file),'utf8');assert.ok(html.includes('data-page="'+page+'"'));assert.ok(html.includes('./movie-passport.js?v=1'));assert.ok(html.includes('id="app"'))
}
const {app}=entry('movie'),[bracket,rank,quiz]=app.children[0].children;
const btn=(panel,t)=>{const b=panel.all(e=>e.tagName==='button'&&e.textContent===t)[0];assert.ok(b,'missing button '+t);return b};
for(let n=0;n<7;n++){const choices=bracket.all(e=>e.className==='choices')[0],b=choices.children[0];b.click();b.click()}
assert.equal(JSON.parse(store.getItem(core.KEY)).brackets[0].completed,1);
for(let n=0;n<5;n++)btn(rank,'Add to ranking').click();
assert.equal(JSON.parse(store.getItem(core.KEY)).ranking.length,5);
const before=JSON.parse(store.getItem(core.KEY)).ranking;rank.all(e=>e.tagName==='button'&&e.textContent==='↑ Up')[1].click();
assert.equal(JSON.parse(store.getItem(core.KEY)).ranking[0],before[1]);
btn(quiz,'Start challenge').click();for(let n=0;n<5;n++){
 const question=quiz.all(e=>e.className==='question')[0].textContent,record=core.people.find(p=>question.includes(' for '+p[1]+' at ')||question.includes(' in '+p[1]+' at '));assert.ok(record);
 const correct=core.people.find(p=>p[1]===record[1]&&p[0]===(question.includes('directing')?'Director':'Actor'))[2];btn(quiz,correct).click();
 const next=btn(quiz,n===4?'Finish challenge':'Next question');next.click();next.click()
}
const saved=JSON.parse(store.getItem(core.KEY));assert.equal(saved.quiz.rounds,1);assert.equal(saved.quiz.correct,5);assert.equal(saved.quiz.streak,5);
const fresh=entry('movie');assert.ok(fresh.app.all(e=>e.textContent.startsWith('🏆 ')).length);
store.setItem('scopeQuoteStatsV1:NBA',JSON.stringify({practice:{rounds:1,answered:5,correct:5,bestStreak:5}}));
store.setItem('scopeGMLabDailyV1',JSON.stringify([{version:1,sport:'NBA',date:'2027-01-01',ids:['0-0','1-1','2-2'],score:40}]));
store.setItem('scope.fanlab.predictions.v1',JSON.stringify({picks:[{eventId:'1',teamId:'2',league:'NFL'}]}));
const passport=entry('passport');assert.equal(passport.app.all(e=>e.className==='badge unlocked').length,7);
assert.ok(passport.app.all(e=>e.textContent==='Download card PNG').length);
assert.ok(passport.app.all(e=>e.textContent==='Play NBA trivia').length);console.log('Movie Matchups and Passport entry-flow tests passed');
