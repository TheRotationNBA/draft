const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),C=require('../playbook-core'),Expansion=require('../nba-expansion-core.js'),data=require('../playbook-data.json');
const code=fs.readFileSync(require('node:path').join(__dirname,'../playbook.js'),'utf8');
class E{constructor(tag){this.tag=tag;this.children=[];this.style={};this.classList={add(){}};this._text='';this.value='';this.disabled=false;this.attrs={};this.hidden=false}set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x?.textContent??'').join('')}append(...x){this.children.push(...x)}prepend(...x){this.children.unshift(...x)}replaceChildren(...x){this.children=[];this.append(...x);this._text=''}get options(){return this.children}setAttribute(k,v){this.attrs[k]=String(v)}querySelector(s){return this.querySelectorAll(s)[0]||null}querySelectorAll(s){const match=x=>s[0]==='#'?x.id===s.slice(1):s[0]==='.'?String(x.className||'').split(' ').includes(s.slice(1)):x.tag===s;return this.children.flatMap(x=>typeof x==='string'?[]:[...(match(x)?[x]:[]),...x.querySelectorAll(s)])}click(){if(!this.disabled)this.onclick?.()}scrollIntoView(){}focus(){}select(){}getContext(){return {createLinearGradient(){return {addColorStop(){}}},fillRect(){},strokeRect(){},fillText(){},measureText(t){return {width:t.length*14}}}}}
const urls={home:{code:'aabbccddeeff',score:500,weekly:100,entries:1,predictions:100,monthPoints:500,profile:{alias:'QA',visible:true,nba:'SAS',nfl:'NE',referrals:1},cards:[{id:1,kind:'Prediction',title:'QA champion',body:'Test fixture',choices:['SAS','BOS'],closed:false,closes:'2027-01-01T00:00:00Z',counts:{},vote:null,featured:true}],referralRanks:[],nickReceipts:[]},directory:{players:[],friends:[]},sbc_results:{mine:null,total:0,starts:{},benches:{},cuts:{}},my_inbox:[],ratings:{community:[],mine:{}},tourney:{week:'2026-12-27',registered:0,joined:false,matches:[],registration:true}};
let views=[];function fixture(view,withDiscovery=false,storage=new Map()){const root=new E('section'),nav=new E('nav'),launch=new E('div'),featured=new E('div'),discover=withDiscovery?new E('section'):null,doc={querySelector:s=>({'#workspace':root,'#sections':nav,'#launch':launch,'#featured':featured,'#discover':discover}[s]),addEventListener(){},createElement:t=>new E(t),body:new E('body')};const c={window:{ScopePlaybookCore:C,ScopeNBAExpansion:Expansion},document:doc,location:{href:'https://therotationnba.github.io/draft/playbook.html?view='+encodeURIComponent(view),search:'?view='+encodeURIComponent(view),origin:'https://therotationnba.github.io'},history:{replaceState(){}},URL,URLSearchParams,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{},AbortSignal,crypto:require('node:crypto').webcrypto,setInterval:(...args)=>{const timer=setInterval(...args);timer.unref();return timer},clearInterval,confirm:()=>true,fetch:async(u,o)=>({ok:true,json:async()=>String(u).includes('playbook-data')?JSON.parse(JSON.stringify(data)):String(u).includes('espn')?{articles:[]}:urls[JSON.parse(o.body).op]??{ok:true}})};vm.createContext(c);vm.runInContext(code,c);return {root,c,nav,launch,storage,discover}}
async function test(){let f=fixture('Franchise Takeover');await new Promise(r=>setImmediate(r));views=f.c.window.scopePlaybookViews;assert.equal(views.length,35);for(let v of views){let {root}=fixture(v);await new Promise(r=>setTimeout(r,15));assert(root.textContent.includes(v)||v==='Public Profiles'&&root.textContent.includes('Public Member Profiles')||v==='Personalized News'&&root.textContent.includes('Personalized Team News')||v==='Friends & Challenges'&&root.textContent.includes('Friends & Private Challenges')||v==='Shareable Graphics'&&root.textContent.includes('Shareable Results Graphics'),v+': '+root.textContent.slice(0,100));assert(!root.textContent.includes('Try again'),v+': '+root.textContent.slice(0,300));assert(root.children.length>=2);console.log('PASS',v)}console.log('PASS all 35 view renderers using mock service + real published snapshot.');
const reportDate=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),reportStorage=new Map([['scopePlaybookV1',JSON.stringify({activity:[{date:reportDate,title:'Private local fixture',score:'90',detail:'Do not share by default'}]})]]),report=fixture('Weekly Performance',false,reportStorage);await new Promise(r=>setTimeout(r,30));
const preview=report.root.querySelector('textarea'),include=report.root.querySelectorAll('input').find(x=>x.type==='checkbox');assert(preview.readOnly);assert(!preview.value.includes('Private local fixture'));assert(preview.value.includes('Unavailable'));assert.equal(include.checked,false);include.checked=true;include.onchange();assert(preview.value.includes('Private local fixture'));assert(report.root.textContent.includes('Automated email is not enabled'));console.log('PASS weekly report renderer defaults to private, opt-in local data and fallback');
const settle=()=>new Promise(r=>setTimeout(r,20));let {discover,root,nav,launch,storage}=fixture('Franchise Takeover',true);await settle();
const btn=(el,txt)=>el.querySelectorAll('button').find(x=>x.textContent===txt);
const field=discover.querySelector('#discoverFind'),results=discover.querySelector('#discoverResults');
assert(results.hidden);btn(discover,'All experiences').click();assert.equal(results.querySelectorAll('.discover-result').length,35);
field.value='historical redraft';field.oninput();assert.equal(results.querySelectorAll('.discover-result').length,1);
results.querySelector('.discover-star').click();assert.deepEqual(JSON.parse(storage.get('scopePlaybookDiscoverV1')).saved,['Historical Redraft']);
results.querySelector('.discover-result').click();await settle();assert(root.textContent.includes('Historical Redraft'));assert(results.hidden);
let reload=fixture('Historical Redraft',true,storage);await settle();assert.equal(reload.discover.querySelector('#discoverPin').attrs['aria-pressed'],'true');
btn(reload.discover,'Saved (1)').click();assert.equal(reload.discover.querySelectorAll('.discover-result').length,1);
reload.discover.querySelector('.discover-star').click();assert.equal(reload.discover.querySelectorAll('.discover-result').length,0);
btn(reload.discover,'Recent').click();assert.equal(reload.discover.querySelectorAll('.discover-result').length,2);
let query=reload.discover.querySelector('#discoverFind');query.value='no such experience';query.oninput();assert(reload.discover.textContent.includes('No matching experiences'));
query.onkeydown({key:'Escape'});assert(reload.discover.querySelector('#discoverResults').hidden);
btn(reload.nav,'End Credit Takes').click();await settle();assert(reload.launch.querySelector('.cinema-launch').href.includes('movies=1&quotes=Movies'));
btn(reload.nav,'Fan Arena').click();await settle();assert(!reload.launch.querySelector('.cinema-launch'));
console.log('PASS all 35 searchable routes, saved favorites and recents after reload, empty query, and cinema-only Script Flip placement.');


// Historical Redraft: full class selection by sport; later-round stars, saved state and fresh four-pick draft.
const histStorage=new Map(),hf=fixture('Historical Redraft',true,histStorage);await settle();const hr=hf.root;
const hselect=i=>hr.querySelectorAll('select')[i],setHist=(i,value)=>{let x=hselect(i);x.value=value;x.onchange()};
assert.equal(hselect(1).options.length,43);setHist(0,'NFL');assert.equal(hselect(1).options.length,47);setHist(1,'2000');
assert(hr.textContent.includes('NFL 2000'));btn(hr,'Start redraft').click();
const hsearch=hr.querySelectorAll('input').find(x=>x.type==='search');hsearch.value='Tom Brady';hsearch.oninput();assert(hr.textContent.includes('Originally #199'));btn(hr,'Draft').click();
let hstate=JSON.parse(histStorage.get('scopePlaybookV1')).redraft;assert.deepEqual(hstate.selected,['Tom Brady']);assert.equal(hstate.cpu.length,1);assert.notEqual(hstate.cpu[0],'Tom Brady');
const resume=fixture('Historical Redraft',true,histStorage);await settle();assert(resume.root.textContent.includes('Tom Brady'));assert(resume.root.textContent.includes('Original #199'));
btn(hr,'New redraft').click();setHist(0,'NBA');setHist(1,'1984');btn(hr,'Start redraft').click();
let hs=hr.querySelectorAll('input').find(x=>x.type==='search');hs.value='Michael Jordan';hs.oninput();assert(hr.textContent.includes('Originally #3'));btn(hr,'Draft').click();for(let i=0;i<3;i++)btn(hr,'Draft').click();
hstate=JSON.parse(histStorage.get('scopePlaybookV1')).redraft;assert.equal(hstate.selected.length,4);assert.equal(new Set([...hstate.selected,...hstate.cpu]).size,8);assert(btn(hr,'Share results graphic'));assert(!btn(hr,'Draft'));
btn(hr,'New redraft').click();setHist(1,'2026');assert(hr.textContent.includes('Draft-day practice'));btn(hr,'Start redraft').click();assert(hr.textContent.includes('2026 draft-day practice'));assert(hr.textContent.includes('60 players'));assert(hr.textContent.includes('draft position proxy'));btn(hr,'New redraft').click();setHist(0,'NFL');setHist(1,'2026');btn(hr,'Start redraft').click();assert(hr.textContent.includes('257 players'));assert.equal(hr.querySelectorAll('button').filter(b=>b.textContent==='Draft').length,40);btn(hr,'Show more players').click();assert.equal(hr.querySelectorAll('button').filter(b=>b.textContent==='Draft').length,80);hs=hr.querySelectorAll('input').find(x=>x.type==='search');hs.value='Red Murdock';hs.oninput();assert(hr.textContent.includes('Originally #257'));btn(hr,'Draft').click();hstate=JSON.parse(histStorage.get('scopePlaybookV1')).redraft;assert.deepEqual(hstate.selected,['Red Murdock']);assert.deepEqual(hstate.cpu,['Fernando Mendoza']);
const savedLegacy=fixture('Historical Redraft',false,new Map([['scopePlaybookV1',JSON.stringify({redraft:{sport:'NFL',year:2017,selected:['Chris Godwin'],cpu:['Patrick Mahomes']}})]]));await settle();assert(savedLegacy.root.textContent.includes('Chris Godwin'));assert(savedLegacy.root.textContent.includes('Original #84'));assert(!savedLegacy.root.textContent.includes('could not be matched'));
console.log('PASS historical 43 NBA + 47 NFL classes, 5,547 source records, player search, Brady #199, Jordan #3, four picks and CPU, legacy save and Godwin #84 correction.');

// Dream Cast: a new audition board on every entry/reload, genre and shuffle, with stable selections and budget.
const castStorage=new Map(),castFixture=fixture('Build Your Dream Cast',true,castStorage);
await settle();const croot=castFixture.root;
const castSelects=()=>croot.querySelectorAll('select'),genreSelect=()=>castSelects()[0],roleSelect=i=>castSelects()[i+1],names=sel=>sel.options.slice(1).map(x=>x.value),boardNames=()=>names(roleSelect(0)),choose=(i,name)=>{const sel=roleSelect(i);sel.value=name;sel.onchange()};
assert.equal(genreSelect().options.length,23);assert(croot.textContent.includes('534 performers'));
let board=boardNames();assert.equal(board.length,30);assert.equal(new Set(board).size,30);
assert(roleSelect(0).options.filter(x=>/ · \$[123]$/.test(x.textContent)).length>=4);
btn(croot,'Shuffle casting choices').click();let shuffled=boardNames();assert.equal(shuffled.length,30);assert(shuffled.filter(x=>!board.includes(x)).length>=10);
const again=fixture('Build Your Dream Cast',true,castStorage);await settle();
let reloaded=names(again.root.querySelectorAll('select')[1]);assert.equal(reloaded.length,30);assert(reloaded.filter(x=>!shuffled.includes(x)).length>=10);
let genres=genreSelect().options.map(x=>x.value);
for(const g of genres){let el=genreSelect();el.value=g;el.onchange();let ns=boardNames();assert.equal(ns.length,30,g);assert.equal(new Set(ns).size,30,g);assert(roleSelect(0).options.filter(x=>/ · \$[123]$/.test(x.textContent)).length>=4,g+' affordability')}
let cheap=roleSelect(0).options.filter(x=>/ · \$[123]$/.test(x.textContent)).slice(0,4).map(x=>x.value);
choose(0,cheap[0]);assert.equal(roleSelect(0).value,cheap[0]);assert(!names(roleSelect(1)).includes(cheap[0]));
btn(croot,'Shuffle casting choices').click();assert.equal(roleSelect(0).value,cheap[0]);
let el=genreSelect();el.value='Mystery';el.onchange();assert.equal(roleSelect(0).value,cheap[0]);
let search=croot.querySelectorAll('input').find(x=>x.type==='search');search.value='Meryl Streep';search.oninput();assert(names(roleSelect(1)).includes('Meryl Streep'));assert.equal(roleSelect(0).value,cheap[0]);
search.value='not an actual name';search.oninput();assert(croot.textContent.includes('0 matching performers'));assert.equal(roleSelect(0).value,cheap[0]);
btn(croot,'Clear cast').click();assert.equal(roleSelect(0).value,'');
search=croot.querySelectorAll('input').find(x=>x.type==='search');search.value='';search.oninput();
let low=roleSelect(0).options.filter(x=>/ · \$[123]$/.test(x.textContent)).slice(0,4).map(x=>x.value);
for(let i=0;i<4;i++)choose(i,low[i]);assert(croot.textContent.includes('Roles filled4/4'));assert(btn(croot,'Share results graphic'));assert.equal(new Set([0,1,2,3].map(i=>roleSelect(i).value)).size,4);
btn(croot,'Clear cast').click();
for(let i=0;i<3;i++){search=croot.querySelectorAll('input').find(x=>x.type==='search');search.value=['Denzel Washington','Meryl Streep','Tom Hanks'][i];search.oninput();choose(i,['Denzel Washington','Meryl Streep','Tom Hanks'][i])}
assert(croot.textContent.includes('Credits left$0'));search=croot.querySelectorAll('input').find(x=>x.type==='search');search.value='Viola Davis';search.oninput();choose(3,'Viola Davis');assert(croot.textContent.includes('Cast budget exceeded.'));assert.equal(roleSelect(3).value,'');
btn(castFixture.nav,'Front Office').click();await settle();btn(castFixture.nav,'End Credit Takes').click();await settle();btn(castFixture.launch,'Build Your Dream Cast').click();await settle();assert(croot.textContent.includes('534 performers'));assert.equal(roleSelect(0).value,'Denzel Washington');
console.log('PASS Dream Cast 534 performers, 23 genres, rotating boards, reload/search, stable choices, duplicate prevention, budget and game completion.');

for(const sport of ['NBA','NFL']){
 const team=sport==='NBA'?'SAS':'NE',s=C.start(data,sport,team),storage=new Map([['scopePlaybookV1',JSON.stringify({takeover:s})]]);
 const f=fixture('Franchise Takeover',true,storage);await settle();
 assert(f.root.textContent.includes('Franchise outlook'));
 assert(f.root.textContent.includes('Explore five-season comparison and depth'));
 assert.equal(f.root.querySelectorAll('.gm-season').length,5);
 assert.equal(f.root.querySelectorAll('.gm-depth-item').length,sport==='NBA'?3:9);
 assert(f.root.textContent.includes('Before you commit'));
 const select=f.root.querySelectorAll('select');
 const trade=f.root.querySelector('.gm-preview'),parent=f.root.querySelectorAll('.card').find(x=>x.textContent.startsWith('Trade desk'));
 const fields=parent.querySelectorAll('select'),send=fields[1],receive=fields[2],initial=storage.get('scopePlaybookV1'),button=btn(parent,'Execute modeled trade');
 // Select an eligible trade and verify the preview matches the actual action.
 const partner=fields[0].value,offers=C.offers(data,s,partner);let pair;
 for(const out of s.roster.filter(p=>C.charge(p,0)!=null)){
  const incoming=offers.find(p=>C.previewTrade(s,out.id,p).ok);
  if(incoming){pair=[out.id,incoming.id];break}
 }
 assert(pair,'expected a valid trade for '+sport);
 send.value=pair[0];send.onchange();receive.value=pair[1];receive.onchange();
 assert(trade.textContent.includes('nothing saved yet'));assert(!button.disabled);
 assert.equal(storage.get('scopePlaybookV1'),initial);
 assert(trade.textContent.includes('Known charges'));
 button.click();await settle();const live=JSON.parse(storage.get('scopePlaybookV1')).takeover;
 assert(live.roster.some(p=>p.id===pair[1]));assert(!live.roster.some(p=>p.id===pair[0]));
 assert.equal(live.moves.filter(m=>m.kind==='trade').length,1);
 console.log('PASS '+sport+' trade selection preview, explicit execution, outlook and position coverage.');
}
}
test().catch(e=>{console.error(e);process.exit(1)});
