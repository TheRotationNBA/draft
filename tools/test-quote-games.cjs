const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=require('node:path').join(__dirname,'..','clubhouse.js');
const whole=fs.readFileSync(file,'utf8');
const at=whole.lastIndexOf('const banks=');
const code=whole.slice(whole.lastIndexOf(';(()=>{',at));
const banks=JSON.parse(code.match(/const banks=(.*);\nconst titles=/)[1]);
const key=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.style={setProperty:(k,v)=>this.style[k]=v};this.disabled=false;this.open=false;this.parentNode=null;this._text='';}
 set textContent(x){this._text=x;this.children=[]}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
 setAttribute(k,v){this.attributes[k]=v;}
 append(...nodes){nodes.forEach(n=>{n.parentNode=this;this.children.push(n)})}
 after(node){const at=this.parentNode.children.indexOf(this);node.parentNode=this.parentNode;this.parentNode.children.splice(at+1,0,node)}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 showModal(){this.open=true} close(){this.open=false} focus(){} scrollIntoView(){}
 click(){if(!this.disabled)this.onclick?.()}
}
function fixture(storage=new Map()){
 const body=new E('body'),head=new E('head'),home=new E('main'),nr=new E('div'),movie=new E('section'),studio=new E('section'),studioNr=new E('div');body.append(home,studio);home.append(nr,movie);studio.append(studioNr);
 const document={head,body,createElement:t=>new E(t),querySelector:s=>({'#home .nrShelf':nr,'.fsStudio .nrShelf':studioNr,'#home #movieStrip':movie}[s]||null),getElementById:()=>null};
 const context={document,location:{search:'',href:'https://example.com/football.html'},URL,URLSearchParams,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{}};
 vm.runInNewContext(code,context);
 return {body,home,movie,studio,storage,dialog:body.children.find(x=>x.id==='scopeQuoteGame')};
}
function all(e,p){return [...(p(e)?[e]:[]),...e.children.flatMap(x=>all(x,p))]}
function find(e,p){const x=all(e,p)[0];assert(x,'Expected element');return x}
function btn(e,text){return find(e,x=>x.tag==='button'&&x.textContent===text)}
const total=new Set();
for(const [c,t] of Object.entries({NBA:'COURTSIDE CONFESSIONS',NFL:'GRIDIRON UNFILTERED',Movies:'SCRIPT FLIP'})){
 const {body,movie,storage,dialog}=fixture();const bank=banks[c],seen=new Set();
 assert.equal(bank.length,250);
 assert(bank.every(q=>q[5]&&new URL(q[5]).protocol==='https:'));
 const actual=bank.filter(q=>q[6]?.kind!=='context'),original=bank.filter(q=>q[6]?.kind==='context');
 assert.equal(actual.length,({NBA:21,NFL:25,Movies:47})[c]);
 assert.equal(original.length,({NBA:229,NFL:225,Movies:203})[c]);
 for(const q of bank){assert.equal(new Set(q.slice(2,5).map(key)).size,3);assert(q.slice(0,6).every(v=>typeof v==='string'&&v.trim()));assert(!total.has(key(q[0])),'Cross-bank duplicate');total.add(key(q[0]));}
 if(c!=='Movies')assert.equal(bank.filter(q=>q[6]?.scope==='College').length,({NBA:87,NFL:86})[c]);
 const launcher=find(body,e=>e.tag==='button'&&e.attributes['aria-label']===t+' · '+bank.length+' '+(bank.some(q=>q[6]?.kind==='context')?'questions':c==='Movies'?'movie lines':'quotes')+' ↗');
 assert.equal(launcher.children.filter(e=>e.tag==='img').length,1);if(c==='Movies')assert.equal(launcher.parentNode.parentNode,movie);
 launcher.click();assert(dialog.open);
 let rounds=0,totalCorrect=0,totalHints=0;
 while(seen.size<bank.length){
  const count=Number(find(dialog,e=>e.tag==='p'&&e.textContent.startsWith('Round · ')).textContent.match(/\/ (\d+)/)[1]);let points=0;
  for(let i=0;i<count;i++){
   const displayed=find(dialog,e=>e.tag==='blockquote').textContent,q=bank.find(r=>r[0]===displayed||'“'+r[0]+'”'===displayed),quote=q?.[0];
   assert.equal(find(dialog,e=>e.className==='quoteKind').textContent.includes('ORIGINAL'),q?.[6]?.kind==='context');
   if(q?.[6]?.kind==='context')assert(!displayed.startsWith('“'));
   assert(q);assert(!seen.has(key(quote)),c+' repeated '+quote);seen.add(key(quote));
   const choices=find(dialog,e=>e.className==='choices').children;
   assert.equal(choices.length,4);assert.equal(new Set(choices.map(b=>b.textContent)).size,4);
   const hintButtons=find(dialog,e=>e.className==='quoteHints').children;assert.equal(hintButtons.length,3);
   const howMany=(i+rounds)%4;
   // Reveal in reverse order to verify the independent hint buttons.
   for(let h=2;h>=3-howMany;h--){hintButtons[h].click();hintButtons[h].click();assert(hintButtons[h].disabled);assert(find(dialog,x=>x.className==='quoteClue').textContent.includes(q[h+2]))}
   const right=find(dialog,e=>e.tag==='button'&&e.textContent===q[1]);const hit=i!==0||rounds%2!==0;
   (hit?right:choices.find(b=>b.textContent!==q[1])).click();if(hit){points+=100-howMany*25;totalCorrect++}totalHints+=howMany;
   assert(choices.every(b=>b.disabled));assert(hintButtons.every(b=>b.disabled));
   right.click(); // cannot score twice
   if(q[5])assert.equal(find(dialog,e=>e.tag==='a'&&e.className==='quoteSource').href,new URL(q[5]).href);
   else assert(find(dialog,e=>e.tag==='small'&&e.className==='quoteSource'));
   const advance=btn(dialog,i+1===count?'Results':'Next →');advance.click();advance.click();
  }
  assert.equal(find(dialog,e=>e.tag==='h3').textContent,points+' / '+count*100+' points');rounds++;
  if(seen.size<bank.length)btn(dialog,'Play again').click();
 }
 assert.equal(seen.size,bank.length);assert.equal(JSON.parse(storage.get('scopeQuoteSeenV2:'+c)).length,bank.length);
 const statsKey='scopeQuoteStatsV1:'+c,stats=JSON.parse(storage.get(statsKey));
 assert.equal(stats.practice.rounds,rounds);assert.equal(stats.practice.answered,250);assert.equal(stats.practice.correct,totalCorrect);assert.equal(stats.practice.hints,totalHints);assert.equal(stats.daily.rounds,0);assert.equal(stats.recent.length,10);assert(stats.recent.every(x=>x.mode==='practice'));
 assert(find(dialog,e=>e.className==='quoteStats').textContent.includes(String(Math.round(totalCorrect/250*100))+'% accuracy'));
 btn(dialog,'Daily challenge').click();assert(find(dialog,e=>e.tag==='p'&&e.textContent.startsWith('Daily challenge · 1 / 1')));
 const displayedDaily=find(dialog,e=>e.tag==='blockquote').textContent,dailyQuestion=bank.find(q=>q[0]===displayedDaily||'“'+q[0]+'”'===displayedDaily);
 find(dialog,e=>e.tag==='button'&&e.textContent===dailyQuestion[1]).click();btn(dialog,'Results').click();
 const dailyStats=JSON.parse(storage.get(statsKey));assert.equal(dailyStats.daily.rounds,1);assert.equal(dailyStats.daily.correct,1);assert.deepEqual(dailyStats.practice,stats.practice);assert.equal(dailyStats.recent[0].mode,'daily');
 btn(dialog,'Close ×').click();assert(!dialog.open);
 const restarted=fixture(storage);find(restarted.body,e=>e.tag==='button'&&e.attributes['aria-label']===launcher.attributes['aria-label']).click();btn(restarted.dialog,'My stats').click();
 assert(find(restarted.dialog,e=>e.className==='quoteStats').textContent.includes('Daily challenge: 1 completed · 1/1 correct'));btn(restarted.dialog,'Close ×').click();
 assert.deepEqual(JSON.parse(storage.get(statsKey)),dailyStats);
 launcher.click();
 for(const level of ['Actual quotes','Original clues','Classic','More quotes',...(c==='Movies'?[]:['College','Pro']),'All']){
  const sel=find(dialog,e=>e.tag==='select');sel.value=level;sel.onchange();
  const displayed=find(dialog,e=>e.tag==='blockquote').textContent, q=bank.find(r=>r[0]===displayed||'“'+r[0]+'”'===displayed);
  assert(q);
  if(['Actual quotes','Classic','More quotes'].includes(level))assert(!q[6]||q[6].kind!=='context');
  if(level==='Original clues')assert.equal(q[6]?.kind,'context');
  if(level==='College'){assert.equal(q[6]?.scope,'College');assert(find(dialog,e=>e.className==='quoteScope').textContent.includes('COLLEGE'))}
  if(level==='Pro')assert.notEqual(q[6]?.scope,'College');
 }
 btn(dialog,'Close ×').click();
 console.log(c+': '+bank.length+' unique, '+rounds+' rounds, 3 independent hints, 4 unique choices, correct weighted scores, wrong answer 0, no double scoring, attribution and daily tested.');
}

assert.equal(total.size,750);console.log('TOTAL: 750 unique questions and all applicable collection filters passed.');
