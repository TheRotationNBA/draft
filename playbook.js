;(()=>{
'use strict';
const C=window.ScopePlaybookCore,root=document.querySelector('#workspace'),nav=document.querySelector('#sections'),launch=document.querySelector('#launch'),feature=document.querySelector('#featured'),API='https://ttgtgkurnnfimdwaknsb.supabase.co/functions/v1/scope-playbook',KEY='scopeCompetitionTokenV1',SAVE='scopePlaybookV1';
const groups={
 'Front Office':['Franchise Takeover','Historical Redraft','Trade Deadline Frenzy','Expansion Draft','Coaching Simulator','Greatest Team Ever','GM Report Card'],
 'Fan Arena':['Full Scope Tournament','Predict the Season','Start, Bench, Cut','Blind Player Rankings','$15 Dream Team','Survivor Challenge','Sports Connections'],
 'The Rotation':['Ask Nick','Agree or Disagree','Receipt Check','Reader Mailbag','The Rotation Awards','Interactive Magazine','Player of the Week'],
 'End Credit Takes':['Guess the Movie','Movie Bracket Battles','Build Your Dream Cast','Movie Rankings','Oscar Predictor','Cinema Connections'],
 'My Full Scope':['Personalized News','Public Profiles','Friends & Challenges','Weekly Performance','Shareable Graphics','Referral Competition','Featured Challenge','Feedback & Bug Reports']
};
const views=Object.values(groups).flat(),R={};let section='Front Office',current='Franchise Takeover',data,remote,serial=0,tempToken='',timer;
const E=(tag,text='',cls='')=>{const x=document.createElement(tag);if(text!==''&&text!=null)x.textContent=String(text);if(cls)x.className=cls;return x};
const put=(parent,...kids)=>{parent.append(...kids.filter(x=>x!==null&&x!==undefined));return parent};
const B=(txt,fn,cls='',disabled=false)=>{const x=E('button',txt,cls);x.type='button';x.disabled=!!disabled;x.onclick=fn;return x};
const A=(txt,url,cls='btn')=>{let x=E('a',txt,cls);try{let u=new URL(url,location.href);if(!['https:','http:'].includes(u.protocol))throw Error();x.href=u.href;if(u.origin!==location.origin){x.target='_blank';x.rel='noopener noreferrer'}}catch{x.href='#';}return x};
const row=(...kids)=>put(E('div','','row'),...kids),grid=(...kids)=>put(E('div','','grid'),...kids),stack=(...kids)=>put(E('div','','stack'),...kids);
const card=(title,desc='')=>put(E('article','','card'),E('h3',title),desc?E('p',desc,'muted'):null);
const fact=(k,v)=>put(E('div','','fact'),E('small',k),E('strong',v));
const msg=(s,bad=false)=>{const x=E('p',s,'status'+(bad?' bad':''));x.setAttribute('role','status');return x};
const input=(label,value='',type='text',max=120)=>{const l=E('label',label),x=E('input');x.type=type;x.value=value;x.maxLength=max;l.append(x);return [l,x]};
const area=(label,value='',max=1800)=>{const l=E('label',label),x=E('textarea');x.value=value;x.maxLength=max;l.append(x);return [l,x]};
const choice=(label,options,value,fn)=>{const l=E('label',label),x=E('select');options.forEach(it=>{const a=Array.isArray(it)?it:[it,it];let o=E('option',a[1]);o.value=a[0];x.append(o)});x.value=value==null?x.options[0]?.value:value;x.onchange=()=>fn?.(x.value);l.append(x);return [l,x]};
const check=(label,v=false)=>{const l=E('label',label,'check'),x=E('input');x.type='checkbox';x.checked=v;l.prepend(x);return [l,x]};
const listRow=(title,desc,action)=>{const x=E('div','','listrow'),t=put(E('div'),E('b',title),E('small',desc));x.append(t);if(action)x.append(action);return x};
const dollars=x=>x==null?'Unknown':'$'+(x/1e6).toFixed(2)+'M';
const money=x=>x==null?'—':(x<0?'−':'')+dollars(Math.abs(x));
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'});
function read(){try{return JSON.parse(localStorage.getItem(SAVE))||{}}catch{return {}}}
let S=read();
function save(){try{localStorage.setItem(SAVE,JSON.stringify(S));return true}catch{return false}}
function token(){try{let t=localStorage.getItem(KEY);if(/^[0-9a-f]{64}$/.test(t||''))return t;t=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(KEY,t);return t}catch{if(!tempToken)tempToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');return tempToken}}
async function api(op,payload={}){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,payload,token:token()}),signal:AbortSignal.timeout(20000)});const v=await r.json();if(!r.ok)throw Error(v.error||'Online service unavailable.');return v}
async function getRemote(){remote=await api('home');return remote}
async function getData(){if(!data){let r=await fetch('./playbook-data.json',{cache:'no-cache'});if(!r.ok)throw Error('Roster and movie snapshot unavailable.');data=await r.json()}return data}
function heading(title,body){root.replaceChildren(E('h2',title),E('p',body,'muted'))}
function handle(fn,where=root){return async()=>{try{await fn()}catch(e){where.append(msg(e.message||'Something went wrong.',true))}}}
function href(view,extras={}){let p=new URLSearchParams({view,...extras});return './playbook.html?'+p}
function result(title,detail,score){S.last={title,detail,score:String(score??''),date:day()};S.activity??=[];if(!S.activity.some(x=>x.title===title&&x.detail===detail&&x.score===S.last.score&&x.date===S.last.date))S.activity.unshift(S.last);S.activity=S.activity.slice(0,100);save()}
async function share(view=current,extras={}){let url=new URL(href(view,extras),location.href).href;if(navigator.share)try{await navigator.share({title:'The Full Scope · '+view,url});return}catch(e){if(e.name==='AbortError')return};await copy(url)}
async function copy(text){try{await navigator.clipboard.writeText(text);root.append(msg('Copied.'))}catch{let [l,x]=area('Copy this text',text,2000);root.append(l);x.select()}}
const discover=document.querySelector('#discover'),DISCOVER='scopePlaybookDiscoverV1';
let savedViews=[],recentViews=[],discoverMode='all',searchValue='',discoveryOpen=false;
try {const d=JSON.parse(localStorage.getItem(DISCOVER)||'{}');const safe=a=>Array.isArray(a)?[...new Set(a.filter(x=>views.includes(x)))]:[];savedViews=safe(d.saved);recentViews=safe(d.recent).slice(0,8)}catch{}
function storeDiscovery(){try{localStorage.setItem(DISCOVER,JSON.stringify({saved:savedViews,recent:recentViews}));return true}catch{return false}}
function toggleSaved(view){if(!views.includes(view))return;const has=savedViews.includes(view);savedViews=has?savedViews.filter(x=>x!==view):[view,...savedViews];const kept=storeDiscovery();renderDiscovery();discover.querySelector('#discoverStatus').textContent=kept?(has?'Removed from saved experiences.':'Saved on this device.'):'Changed for this session; device storage is unavailable.'}
function rememberView(view){recentViews=[view,...recentViews.filter(x=>x!==view)].slice(0,8);storeDiscovery()}
const categoryOf=view=>Object.keys(groups).find(k=>groups[k].includes(view));
function control(txt,fn,active){let b=B(txt,fn,active?'on':'');b.setAttribute('aria-pressed',String(active));return b}
function renderDiscovery(){
 if(!discover)return;
 const field=discover.querySelector('#discoverFind');
 if(!field)return;
 const buttons=discover.querySelector('#discoverModes'),results=discover.querySelector('#discoverResults'),pin=discover.querySelector('#discoverPin');
 buttons.replaceChildren(...[['all','All experiences'],['saved','Saved ('+savedViews.length+')'],['recent','Recent']].map(([k,n])=>control(n,()=>{discoverMode=k;discoveryOpen=true;renderDiscovery()},discoveryOpen&&discoverMode===k)));
 pin.textContent=savedViews.includes(current)?'★ Saved: '+current:'☆ Save: '+current;pin.setAttribute('aria-pressed',String(savedViews.includes(current)));
 const term=searchValue.trim().toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);
 let pool=discoverMode==='saved'?savedViews:discoverMode==='recent'?recentViews:views;
 if(term.length){pool=pool.filter(v=>term.every(t=>(v+' '+categoryOf(v)).toLowerCase().replace(/[^a-z0-9 ]/g,' ').includes(t)));}
 results.hidden=!discoveryOpen&&!term.length;
 if(results.hidden){results.replaceChildren();return}
 const info=E('p',pool.length+' '+(pool.length===1?'experience':'experiences'),'discover-count');info.setAttribute('role','status');
 const grid=E('div','','discover-grid');
 for(const view of pool){
  const launchButton=B(view,()=>{searchValue='';field.value='';discoveryOpen=false;open(view)},'discover-result');launchButton.setAttribute('aria-label','Open '+view);
  const item=put(E('div','','discover-item'),put(E('div','','discover-text'),E('small',categoryOf(view)),launchButton));
  const bookmark=B(savedViews.includes(view)?'★':'☆',()=>{toggleSaved(view);const target=[...discover.querySelectorAll('.discover-star')].find(b=>b.getAttribute?.('aria-label')===(savedViews.includes(view)?'Remove saved ':'Save ')+view);target?.focus()},'discover-star');bookmark.setAttribute('aria-label',(savedViews.includes(view)?'Remove saved ':'Save ')+view);bookmark.setAttribute('aria-pressed',String(savedViews.includes(view)));item.append(bookmark);grid.append(item);
 }
 results.replaceChildren(info,pool.length?grid:E('p',discoverMode==='saved'&&!term.length?'Save an experience to find it here.':discoverMode==='recent'&&!term.length?'Open an experience to see it here.':'No matching experiences. Try another search.'),B('Close results',()=>{searchValue='';field.value='';discoveryOpen=false;renderDiscovery()},'discover-close'));
}
function initDiscovery(){
 if(!discover)return;
 const field=E('input');field.id='discoverFind';field.type='search';field.placeholder='Search draft, movies, rankings…';field.setAttribute('aria-label','Search Playbook experiences');field.setAttribute('aria-controls','discoverResults');
 field.oninput=()=>{searchValue=field.value;discoverMode='all';discoveryOpen=true;renderDiscovery()};
 field.onkeydown=e=>{if(e.key==='Escape'){searchValue='';field.value='';discoveryOpen=false;renderDiscovery()}if(e.key==='Enter'){const matches=discover.querySelectorAll('.discover-result');if(matches.length===1){e.preventDefault();matches[0].click()}}};
 const modes=E('div','','discover-modes');modes.id='discoverModes';
 const pin=B('',()=>toggleSaved(current),'discover-pin');pin.id='discoverPin';
 const status=E('p','','discover-status');status.id='discoverStatus';status.setAttribute('aria-live','polite');
 const results=E('div');results.id='discoverResults';results.hidden=true;
 discover.append(put(E('div','','discover-top'),put(E('div'),E('h2','Find your next challenge'),E('p','Search all '+views.length+' Playbook experiences or save your favorites.','muted')),pin),put(E('div','','discover-controls'),field,modes),status,results);
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!document.activeElement?.isContentEditable){e.preventDefault();field.focus()}});
}
function menus(){
 nav.replaceChildren(...Object.keys(groups).map(k=>control(k,()=>{section=k;current=groups[k][0];open(current)},section===k)));
 launch.replaceChildren(...groups[section].map(k=>control(k,()=>open(k),current===k)));
 if(section==='End Credit Takes'&&discover){const game=A('','./football.html?movies=1&quotes=Movies#home','cinema-launch');const image=E('img');image.src='./assets/script-flip.webp';image.alt='Script Flip movie trivia';game.append(image,E('span','Play Script Flip'));launch.append(game)}
 renderDiscovery()
}
async function open(view,scroll=true){if(!views.includes(view))view=views[0];current=view;section=categoryOf(view);if(discover)rememberView(view);menus();clearInterval(timer);const v=++serial;const url=new URL(location.href);url.searchParams.set('view',view);history.replaceState(null,'',url);root.replaceChildren(E('h2',view),E('p','Loading…'));if(scroll)root.scrollIntoView({block:'start',behavior:'instant'});try{await R[view](v)}catch(e){if(v===serial)root.replaceChildren(E('h2',view),msg(e.message||'Feature unavailable.',true),B('Try again',()=>open(view)))}}
const teamOpts=(sport,none=false)=>[...(none?[['','Choose a team']]:[]),...Object.entries(data[sport].teams).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([k,v])=>[k,v.name])];
let sport='NBA',team='SAS',filter='';
function sportTeam(draw,showTeam=true){let [l]=choice('Sport',['NBA','NFL'],sport,v=>{sport=v;team=sport==='NBA'?'SAS':'NE';filter='';draw()});let [t]=choice('Franchise',teamOpts(sport),team,v=>{team=v;filter='';draw()});return showTeam?row(l,t):row(l)}
function summary(s){let m=C.stats(s);return row(fact('Season',String(2026+s.year)+'–'+String(27+s.year)),fact('Known cap charges',dollars(m.payroll)),fact('Modeled room',money(m.room)),fact('Roster value proxy',m.quality),fact('Grade',m.grade),fact('Future rights',m.picks))}
function localSave(k,v){S[k]=v;save()}
function gameShare(title,detail,score){result(title,detail,score);return row(B('Share results graphic',()=>open('Shareable Graphics'),'primary'),B('Copy challenge link',handle(()=>share(current))))}
let takeoverTradeTeam='',takeoverOut='',takeoverIn='';
function tradePanel(s,draw,deadline=false){
 let p=card('Trade desk',deadline?'Three trades maximum before time expires.':'Up to three one-for-one trades this season. No real CBA approval implied.');
 let options=teamOpts(s.sport).filter(x=>x[0]!==s.team);if(!options.some(x=>x[0]===takeoverTradeTeam))takeoverTradeTeam=options[0][0];
 let outgoing=s.roster.filter(x=>C.charge(x,s.year)!==null),incoming=C.offers(data,s,takeoverTradeTeam).sort((a,b)=>C.value(s.sport,b,s.year)-C.value(s.sport,a,s.year));if(!outgoing.some(x=>x.id===takeoverOut))takeoverOut=outgoing[0]?.id||'';if(!incoming.some(x=>x.id===takeoverIn))takeoverIn=incoming[0]?.id||'';
 const pl=x=>x.name+' · '+x.pos+' · '+dollars(C.charge(x,s.year));
 const [l]=choice('Trade partner',options,takeoverTradeTeam,v=>{takeoverTradeTeam=v;takeoverIn='';draw()});
 const [o]=choice('Send',outgoing.map(x=>[x.id,pl(x)]),takeoverOut,v=>{takeoverOut=v;preview()});
 const [i]=choice('Receive',incoming.map(x=>[x.id,pl(x)]),takeoverIn,v=>{takeoverIn=v;preview()});
 const panel=E('div','','gm-preview');panel.setAttribute('aria-live','polite');
 const commit=B('Execute modeled trade',handle(()=>{if(deadline&&Date.now()>=S.frenzy.until)throw Error('Deadline expired.');let x=incoming.find(x=>x.id===takeoverIn);if(!x)throw Error('Choose a player.');C.trade(s,takeoverOut,x);save();draw()},p),'primary');
 function preview(){
  const r=C.previewTrade(s,takeoverOut,incoming.find(x=>x.id===takeoverIn));
  commit.disabled=!r.ok||s.finished||!outgoing.length||!incoming.length;
  panel.replaceChildren(E('h4','Before you commit'),msg(r.ok?'Eligible in this sandbox · nothing saved yet':r.reason,!r.ok));
  if(!r.ok)return;
  const a=r.before,b=r.after,delta=(x,y,fmt=String)=>(y-x>0?'+':y-x<0?'−':'')+fmt(Math.abs(y-x));
  function tile(label,x,y,fmt,unit){
   const box=put(E('div','','gm-kpi'),E('small',label),E('strong',fmt(x)+' → '+fmt(y)),E('span',delta(x,y,unit), 'gm-delta'));return box;
  }
  panel.append(put(E('div','','gm-metrics'),tile('Known charges',a.payroll,b.payroll,money,dollars),tile('Modeled room',a.room,b.room,money,dollars),tile('Quality proxy',a.quality,b.quality,x=>x,x=>C.round(x))));
  const changes=r.afterDepth.filter(x=>x.known!==r.beforeDepth.find(y=>y.position===x.position).known);
  panel.append(E('p',changes.length?changes.map(x=>{const prev=r.beforeDepth.find(y=>y.position===x.position);return x.position+': '+prev.known+' → '+x.known+' known-charge players'+(x.gap?' ('+x.gap+' modeled starter slots open)':'')}).join(' · '):'Positional depth unchanged.','muted'));
 }
 p.append(row(l,o,i),panel,commit);preview();return p
}
function gmOutlook(s){
 const p=card('Franchise outlook','Compare your career with the original roster if neither scenario makes further moves. Model results, not actual win predictions or CBA cap figures.');
 const details=E('details','','gm-outlook');details.append(E('summary','Explore five-season comparison and depth'));
 const records=C.outlook(data,s),model=C.depth(s),labels=s.sport==='NBA'?{G:'Guards',F:'Forwards',C:'Centers'}:{QB:'Quarterback',RB:'Running back',WR:'Wide receiver',TE:'Tight end',OL:'Offensive line',DL:'Defensive line',LB:'Linebacker',DB:'Defensive backs',ST:'Special teams'};
 const plot=E('div','','gm-season-list'),games=s.sport==='NBA'?82:17;
 for(const r of records){
  const line=(label,v,cls)=>{const meter=E('div','','gm-bar');const fill=E('span','','gm-bar-fill '+cls);fill.style.width=(100*v.wins/games)+'%';meter.append(fill);return put(E('div','','gm-scenario'),E('span',label),put(E('div','','gm-barbox'),meter,E('small',v.wins+'–'+v.losses+' · '+money(v.room)+' room · '+v.grade)),E('strong',String(v.wins)))};
  plot.append(put(E('div','','gm-season'),put(E('div','','gm-season-label'),E('strong',r.season+'–'+String(r.season+1).slice(-2)),E('small',r.played?'Simulated':'What-if')),
  line('Your plan',r.current,'current'),line('Original',r.baseline,'baseline')));
 }
 const depth=E('div','','gm-depth');for(const v of model){const fill=E('span','','gm-bar-fill current');fill.style.width=(100*v.filled/v.target)+'%';const meter=put(E('div','','gm-bar'),fill);depth.append(put(E('div','','gm-depth-item'),E('strong',labels[v.position]||v.position),E('small',v.filled+'/'+v.target+' starter slots · '+v.known+' known charges'),meter,E('small',v.starters.length?v.starters.map(x=>x.name).join(' · '):'No known-charge players')))}
 details.append(E('h4','Modeled season outcomes'),plot,E('h4','Current position coverage'),depth,E('p','Future charges use the fixed published roster snapshot and modeled 5% annual budget increase. Expiring known charges roll off; unsigned players, future signings and real contract exceptions are not assumed.','muted'));
 p.append(details);return p
}
function drawTakeover(){heading('Franchise Takeover','Five-season roster and contract sandbox using the existing 2026–27 NBA/NFL snapshot. Only known charges are included; options, dead money, guarantees, future cap and legal trade exceptions require separate verification in the real trade machine. Ratings are a contract-value proxy, not scouting grades.');
 let s=S.takeover;if(!s){root.append(sportTeam(drawTakeover),B('Take control of '+data[sport].teams[team].name,()=>{S.takeover=C.start(data,sport,team);save();drawTakeover()},'primary'));return}
 const m=C.stats(s),title=data[s.sport].teams[s.team].name;root.append(E('h3',title),summary(s),E('p',m.unknown+' player records have no known charge for this season. The budget begins at the current listed ceiling/available room and increases 5% annually as an assumption. No official forecasts.','muted'));
 const history=card('Franchise history',s.history.length?'Modeled season results':'No seasons simulated.');s.history.forEach(r=>history.append(listRow(r.season+' · '+r.wins+'–'+r.losses,r.title?'Champion':r.rounds+' playoff rounds · grade '+r.grade+' · '+dollars(r.payroll))));
 const rights=card('Draft-rights ledger','Snapshot terms, not guaranteed future ownership. Conditional/owed or disputed picks are locked. 2027 uses the published mock board; later classes are explicitly fictional until verified data is available.');let rightList=E('div','','scroll-list');for(const q of s.rights.filter(x=>x.year>=2027+s.year))rightList.append(listRow(q.year+' · R'+q.round,q.term+(q.locked?' · REVIEW / LOCKED':q.used?' · USED':' · available')));rights.append(rightList);let available=s.rights.filter(x=>!x.used&&!x.locked&&x.year===2027+s.year);if(available.length){const [a,x]=choice((2027+s.year)+' right',available.map(q=>[q.id,q.year+' R'+q.round+' · '+q.term]));const pool=C.draftClass(data,s).filter(q=>!s.drafted.includes(q.name));const [b,y]=choice(s.year===0?'Prospect':'Fictional prospect (simulation)',pool.map(q=>[q.name,'#'+q.rank+' '+q.name+' · '+q.pos]));rights.append(row(a,b),B('Draft prospect',handle(()=>{C.draft(data,s,x.value,y.value);save();drawTakeover()},rights),'primary'))}
 let roster=card('Roster & contracts','Known annual charges · scroll to explore');let [l,x]=input('Find player','','search');let rows=E('div','','scroll-list');function fill(){let q=x.value.toLowerCase();rows.replaceChildren(...s.roster.filter(p=>p.name.toLowerCase().includes(q)||p.pos.toLowerCase().includes(q)).sort((a,b)=>(C.charge(b,s.year)||0)-(C.charge(a,s.year)||0)).map(p=>listRow(p.name+' · '+p.pos,(p.fictional?'Fictional prospect · ':p.projected?'Modeled addition · ':p.projectedExtension?'Modeled extension · ':'')+p.hits.slice(s.year).map(dollars).join(' / '))));}x.oninput=fill;fill();roster.append(l,rows);
 root.append(gmOutlook(s),grid(history,rights),roster);if(!s.finished){root.append(tradePanel(s,drawTakeover));let lookup=card('Hypothetical offseason signing','Sign a known-charge player from another team’s snapshot in this what-if model. This is not proof of free-agent status.');let market=Object.values(data[s.sport].teams).flatMap(t=>t.roster).filter(p=>!s.roster.some(x=>x.name===p.name)&&C.charge(p,s.year)!==null).sort((a,b)=>(C.charge(a,s.year)||0)-(C.charge(b,s.year)||0)).slice(0,100);let [l2,x2]=choice('Market candidates',market.map((p,i)=>[String(i),p.name+' · '+p.pos+' · '+dollars(C.charge(p,s.year))]));lookup.append(l2,B('Sign in sandbox',handle(()=>{let p=market[+x2.value];C.sign(s,{...p,id:'sig-'+C.hash(p.name),team:s.team});save();drawTakeover()},lookup),'primary'));root.append(lookup);const ext=card('Contract extension planner','Explore a hypothetical extension when the snapshot contains no later known salary charges. Existing known charges are never overwritten; actual contract options and free-agent rights are not verified.');const eligible=C.extensionOptions(s);if(eligible.length){const [l3,x3]=choice('Player',eligible.map(p=>[p.id,p.name+' · '+dollars(C.charge(p,s.year))]));const [l4,x4]=choice('Additional seasons',['1','2','3'],'2');const [l5,x5]=choice('Salary increase',['0','5','10','15','20','25','30'],'10');const preview=E('div');const apply=B('Extend model contract',handle(()=>{C.extend(s,x3.value,+x4.value,+x5.value);save();drawTakeover()},ext),'primary');function recalc(){try{const p=C.previewExtension(s,x3.value,+x4.value,+x5.value);preview.replaceChildren(...p.schedule.map(q=>listRow(q.season+'–'+String(q.season+1).slice(-2),dollars(q.hit)+' · room '+money(q.room))),msg(p.ok?'Within all modeled future budgets.':'One or more future budgets exceeded.',!p.ok));apply.disabled=!p.ok}catch(e){preview.replaceChildren(msg(e.message,true));apply.disabled=true}}for(const a of [x3,x4,x5])a.onchange=recalc;ext.append(row(l3,l4,l5),preview,apply);recalc()}else ext.append(E('p','No eligible expiring/unknown-future-charge contracts in this season.','muted'));root.append(ext,B('Simulate season and advance',handle(()=>{C.advance(s);save();const r=s.history.at(-1);result('Franchise Takeover',title+' '+r.season+' · '+r.wins+'–'+r.losses,r.grade);drawTakeover()}),'primary'));}else root.append(msg('Five-season career completed.'),gameShare('Franchise Takeover',title+' · '+s.history.filter(x=>x.title).length+' modeled titles',m.grade));
 root.append(row(A('Open official-data trade room',s.sport==='NBA'?'./?sport=basketball#trade':'./football.html#trade'),A('Roster source',data[s.sport].teams[s.team].link),A('Contract source',data[s.sport].teams[s.team].capSource),B('New franchise',()=>{if(confirm('Replace your saved Playbook franchise?')){delete S.takeover;save();drawTakeover()}})))
}
R['Franchise Takeover']=async v=>{await getData();if(v===serial)drawTakeover()};
function drawFrenzy(){heading('Trade Deadline Frenzy','A 90-second, three-trade sprint using the roster snapshot. Improve the contract-value proxy while respecting the modeled budget. Your local score can be shared; the ranked tournament uses independently verified daily scores.');
 let f=S.frenzy;if(!f){root.append(sportTeam(drawFrenzy),B('Start 90-second deadline',()=>{let s=C.start(data,sport,team);S.frenzy={s,until:Date.now()+90000,baseline:C.stats(s).quality};save();drawFrenzy()},'primary'));return}
 let s=f.s,m=C.stats(s),closed=Date.now()>=f.until||s.moves.filter(x=>x.kind==='trade').length>=3,clock=E('strong',closed?'Deadline closed':Math.ceil((f.until-Date.now())/1000)+'s');
 root.append(row(fact('Franchise',data[s.sport].teams[s.team].name),put(E('div','','fact'),E('small','Time left'),clock),fact('Value change',C.round(m.quality-f.baseline)),fact('Charges',dollars(m.payroll))));
 if(!closed){root.append(tradePanel(s,drawFrenzy,true));clearInterval(timer);timer=setInterval(()=>{if(current!=='Trade Deadline Frenzy')return clearInterval(timer);let t=Math.ceil((f.until-Date.now())/1000);if(t<=0){clearInterval(timer);drawFrenzy()}else clock.textContent=t+'s'},250);root.append(B('End deadline',()=>{f.until=Date.now();save();drawFrenzy()}))}else{root.append(msg('Deadline ended · '+s.moves.filter(x=>x.kind==='trade').length+' trades.'),gameShare('Trade Deadline Frenzy',data[s.sport].teams[s.team].name+' · change '+C.round(m.quality-f.baseline),C.round(m.quality-f.baseline)),A('Compete in ranked tournament',href('Full Scope Tournament')))}
 for(let t of s.moves)if(t.kind==='trade')root.append(listRow(t.in,t.out+' sent · value '+t.delta));root.append(B('New deadline',()=>{delete S.frenzy;save();drawFrenzy()}))
}
R['Trade Deadline Frenzy']=async v=>{await getData();if(v===serial)drawFrenzy()};
let histYear=1996,histQuery='',histSort='Original draft order',histLimit=40;
const historyYears=league=>C.historical.filter(x=>x.sport===league).sort((a,b)=>b.year-a.year);
const historyFold=x=>String(x).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
function drawRedraft(){
 const nbaCount=historyYears('NBA').length,nflCount=historyYears('NFL').length,allCount=C.historical.reduce((n,c)=>n+c.players.length,0);
 heading('Historical Redraft','Pick with hindsight from '+nbaCount+' NBA and '+nflCount+' NFL draft classes. '+allCount.toLocaleString()+' verified-source selections feature real original draft numbers and selecting teams. Scores are game-only measures within each class, based on career totals to date through the historical snapshots. The 2026 draft-day practice class uses original selection order because careers and their first seasons are incomplete. No score is an official rating or forecast.');
 let game=S.redraft;
 const reset=()=>{if(game&&['NBA','NFL'].includes(game.sport)){sport=game.sport;histYear=game.year}delete S.redraft;histQuery='';histSort='Original draft order';histLimit=40;save();drawRedraft()};
 if(!game){const years=historyYears(sport);if(!years.some(x=>x.year===histYear))histYear=years[0].year;const selected=years.find(x=>x.year===histYear);
  root.append(row(fact('NBA classes',nbaCount+' · 1984–2026'),fact('NFL classes',nflCount+' · 1980–2026'),fact('Playable selections',allCount.toLocaleString())),row(choice('Sport',['NBA','NFL'],sport,v=>{sport=v;team=sport==='NBA'?'SAS':'NE';filter='';drawRedraft()})[0],choice('Draft class',years.map(y=>[String(y.year),y.year+' · '+y.players.length+' players']),String(histYear),v=>{histYear=+v;drawRedraft()})[0]),card(sport+' '+histYear,selected.players.length+' players · '+selected.poolMode+(selected.scoreMode==='draft_order'?' · Draft-day practice: no career grades yet.':'')),B('Start redraft',()=>{S.redraft={sport,year:histYear,selected:[],cpu:[]};histQuery='';histSort='Original draft order';histLimit=40;save();drawRedraft()},'primary'),row(A('Original draft history',selected.source),A('Draft data source',selected.dataSource),A('Scoring & source notes','https://github.com/TheRotationNBA/draft/blob/main/docs/historical-redraft-data.md')));
  return;
 }
 const cls=C.historical.find(x=>x.sport===game.sport&&x.year===game.year);
 if(!cls||!Array.isArray(game.selected)||!Array.isArray(game.cpu)){root.append(msg('Saved draft could not be read. Start a new draft when ready.',true),B('New redraft',reset));return}
 const nameMap=new Map(cls.players.map(x=>[x[1],x])),taken=[...game.selected,...game.cpu],available=cls.players.filter(x=>!taken.includes(x[1])),picks=game.selected.map(n=>nameMap.get(n));
 if(taken.some(n=>!nameMap.has(n))){root.append(msg('Some selections in this saved draft could not be matched to the verified class. Your saved draft is unchanged; start a new one when ready.',true),B('New redraft',reset));return}
 const draftDay=cls.scoreMode==='draft_order',modelLabel=draftDay?'Draft position proxy':'Career proxy',score=picks.length?C.round(picks.reduce((a,b)=>a+b[3],0)/picks.length):'—',finished=picks.length>=4||!available.length;
 put(root,row(fact('Class',game.sport+' '+game.year),fact('Your picks',picks.length+'/4'),fact('Average '+modelLabel.toLowerCase(),score)),E('p',cls.players.length+' players · '+cls.poolMode+'. Team abbreviations reflect draft data, not current clubs. NBA position is displayed only where already recorded; otherwise the original drafting team is shown.','muted'),draftDay?msg('2026 draft-day practice: original pick order supplies the game score, not rookie performance or career outcomes. CPU follows that original order. Careers and their first seasons are incomplete.'):null,row(A('Original draft history',cls.source),A('Draft data source',cls.dataSource),A('Scoring & source notes','https://github.com/TheRotationNBA/draft/blob/main/docs/historical-redraft-data.md')));
 const review=card('Draft board');game.selected.forEach((n,i)=>{let p=nameMap.get(n);review.append(listRow('#'+(i*2+1)+' · '+n,'Original #'+p[0]+' · '+p[4]+' · '+modelLabel.toLowerCase()+' '+p[3]));if(game.cpu[i]){const cpu=nameMap.get(game.cpu[i]);review.append(listRow('#'+(i*2+2)+' · '+game.cpu[i],'CPU · Original #'+cpu[0]+' · '+cpu[4]))}});
 if(finished){root.append(review);if(picks.length)root.append(gameShare('Historical Redraft',game.sport+' '+game.year+(draftDay?' draft-day practice':'')+' · '+picks.map(x=>x[1]).join(', '),score));root.append(B('New redraft',reset));return}
 const pool=card('Available players','One CPU selection follows each of yours. Up to four user picks, with no duplicate selections.');
 const [searchLabel,search]=input('Find a historical player',histQuery,'search',100),[sortLabel,sort]=choice('Sort available players',['Original draft order','Model score (high to low)','Name A–Z'],histSort,v=>{histSort=v;histLimit=40;renderPool()}),results=E('div','','stack');
 pool.append(row(searchLabel,sortLabel),results);
 function draftPlayer(p){
  if(game.selected.length>=4||game.selected.includes(p[1])||game.cpu.includes(p[1]))return;
  game.selected.push(p[1]);const remaining=cls.players.filter(x=>!game.selected.includes(x[1])&&!game.cpu.includes(x[1])).sort((a,b)=>b[3]-a[3]||a[0]-b[0]);if(remaining.length)game.cpu.push(remaining[0][1]);histQuery='';save();drawRedraft();
 }
 function renderPool(){
  const q=historyFold(histQuery.trim());let list=available.filter(p=>!q||historyFold([p[1],p[2],p[4],String(p[0]),'#'+p[0]].join(' ')).includes(q));
  if(histSort==='Model score (high to low)')list.sort((a,b)=>b[3]-a[3]||a[0]-b[0]);else if(histSort==='Name A–Z')list.sort((a,b)=>a[1].localeCompare(b[1]));else list.sort((a,b)=>a[0]-b[0]);
  const status=E('p',list.length+' matching players · '+available.length+' available'+(list.length>histLimit?' · showing first '+histLimit:''),'muted');status.setAttribute('role','status');
  results.replaceChildren(status,...list.slice(0,histLimit).map(p=>listRow(p[1]+(p[2]?' · '+p[2]:''),'Originally #'+p[0]+' · '+p[4]+(histSort==='Model score (high to low)'?' · model '+p[3]:''),B('Draft',()=>draftPlayer(p)))));
  if(list.length>histLimit)results.append(B('Show more players',()=>{histLimit+=40;renderPool()}));if(!list.length)results.append(msg('No matching players. Change your search.'));
 }
 search.oninput=()=>{histQuery=search.value;histLimit=40;renderPool()};renderPool();root.append(review,pool,B('New redraft',reset));
}
R['Historical Redraft']=()=>drawRedraft();
let expandTeam='';
function drawExpansion(){heading('Expansion Draft','Create a fictional professional franchise. The top 8 NBA or top 10 NFL contract-value players per existing team are protected in this house-rules game. Draft one unprotected player per team under a modeled budget — not an actual expansion rulebook.');
 let g=S.expansion;if(!g){let [l,x]=input('New franchise name','Coastal Wave');root.append(sportTeam(drawExpansion,false),l,B('Create franchise',()=>{if(x.value.trim().length<2){root.append(msg('Enter a team name.',true));return}S.expansion={sport,name:x.value.trim().slice(0,40),picks:[]};save();drawExpansion()},'primary'));return}
 const d=data[g.sport],limit=g.sport==='NBA'?8:16,budget=g.sport==='NBA'?70000000:80000000,used=g.picks.reduce((a,b)=>a+(b.hits[0]||0),0),teams=teamOpts(g.sport);if(!teams.some(x=>x[0]===expandTeam))expandTeam=teams[0][0];const pool=d.teams[expandTeam].roster.filter(p=>p.hits[0]!=null).sort((a,b)=>C.value(g.sport,b,0)-C.value(g.sport,a,0)).slice(g.sport==='NBA'?8:10);
 root.append(row(fact('New team',g.name),fact('Players',g.picks.length+'/'+limit),fact('Budget remaining',money(budget-used))),choice('Select existing franchise',teams,expandTeam,v=>{expandTeam=v;drawExpansion()})[0]);
 const chosen=card('Expansion roster');g.picks.forEach(p=>chosen.append(listRow(p.name+' · '+p.pos,p.origin+' · '+dollars(p.hits[0]),B('Undo',()=>{g.picks=g.picks.filter(x=>x.name!==p.name);save();drawExpansion()}))));let p=card('Unprotected snapshot players');for(let x of pool)p.append(listRow(x.name+' · '+x.pos,dollars(x.hits[0]),B('Claim',()=>{g.picks.push({...x,origin:expandTeam});save();drawExpansion()},'',g.picks.some(q=>q.origin===expandTeam)||g.picks.length>=limit||used+x.hits[0]>budget)));root.append(grid(chosen,p));if(g.picks.length===limit){let q=C.round(g.picks.reduce((a,b)=>a+C.value(g.sport,b,0),0)/limit);root.append(gameShare('Expansion Draft',g.name+' · '+g.sport+' · '+g.picks.length+' players',q))}root.append(B('New franchise',()=>{if(confirm('Replace expansion draft?')){delete S.expansion;save();drawExpansion()}}))
}
R['Expansion Draft']=async v=>{await getData();if(v===serial)drawExpansion()};
let coachSelected=[],coachScheme='Balanced',coachAgainst='Balanced';
function drawCoach(){heading('Coaching Simulator','Choose the real players you would start from a roster snapshot. Set a scheme and opponent tendency, then evaluate position coverage. NBA has a 240-minute rotation allocation; NFL selects offensive and defensive personnel. This is a scheme-fit model, not simulated real game odds.');
 const d=data[sport].teams[team],schemes=sport==='NBA'?['Balanced','Pace & space','Interior defense']:['Balanced','Pass first','Run heavy','Pressure defense'];if(!schemes.includes(coachScheme))coachScheme='Balanced';if(!schemes.includes(coachAgainst))coachAgainst='Balanced';
 root.append(sportTeam(()=>{coachSelected=[];drawCoach()}),row(choice('Your scheme',schemes,coachScheme,v=>{coachScheme=v;drawCoach()})[0],choice('Opponent focus',schemes,coachAgainst,v=>{coachAgainst=v;drawCoach()})[0]));
 const max=sport==='NBA'?8:22,sel=d.roster.filter(p=>coachSelected.includes(p.id)),pool=card('Player selection',sel.length+'/'+max+' selected. Choose starters plus rotation or personnel.');for(let p of d.roster.sort((a,b)=>(b.hits[0]||0)-(a.hits[0]||0))){pool.append(listRow(p.name+' · '+p.pos,dollars(p.hits[0]),B(coachSelected.includes(p.id)?'Remove':'Select',()=>{if(coachSelected.includes(p.id))coachSelected=coachSelected.filter(x=>x!==p.id);else coachSelected.push(p.id);drawCoach()},coachSelected.includes(p.id)?'on':'',sel.length>=max&&!coachSelected.includes(p.id))))}pool.classList.add('scroll-list');
 let m=C.coach(sport,sel,coachScheme,coachAgainst),report=card('Coaching report');report.append(row(fact('Fit',m.fit+'%'),fact('Position groups',m.coverage)),E('p',m.assessment));if(sport==='NBA'){let mins=sel.map((p,i)=>i<5?32:0),left=240-mins.reduce((a,b)=>a+b,0);for(let i=0;i<sel.length&&left>0;i=(i+1)%sel.length){let more=Math.min(48-mins[i],left);mins[i]+=more;left-=more;if(!more&&mins.every(v=>v===48))break}sel.forEach((p,i)=>report.append(listRow(p.name,(i<5?'Starter':'Bench')+' · '+mins[i]+' min')));report.append(E('p','Assigned '+mins.reduce((a,b)=>a+b,0)+' / 240 minutes.'))}else{let offense=sel.filter(p=>['QB','RB','WR','TE','OL'].includes(C.group('NFL',p.pos))),defense=sel.filter(p=>['DL','LB','DB'].includes(C.group('NFL',p.pos)));report.append(E('p','Offense '+offense.length+'/11 · Defense '+defense.length+'/11'),...sel.map(p=>listRow(p.name,p.pos)))}root.append(grid(pool,report));if(sel.length==max)root.append(gameShare('Coaching Simulator',d.name+' · '+coachScheme,m.fit+'%'))
}
R['Coaching Simulator']=async v=>{await getData();if(v===serial)drawCoach()};
let lineSport='NBA',linePicks=[],lineGame='',linePool=null;
function drawLineup(mode){if(lineGame!==mode){lineGame=mode;linePicks=[];linePool=null}const greatest=mode==='Greatest Team Ever';let limit=mode==='$15 Dream Team'?15:lineSport==='NBA'?25:35;
 heading(mode,mode==='$15 Dream Team'?'Build a balanced lineup for $15 in fictional game credits. Every player has an entertainment price, not actual salary.':'Build an all-time lineup from legends and compare a subjective value score with a generated rival lineup under the same budget. No actual historical game is replayed.');
 let [l]=choice('Sport',['NBA','NFL'],lineSport,v=>{lineSport=v;linePicks=[];linePool=null;drawLineup(mode)});let m=C.lineup(lineSport,linePicks,limit);root.append(l,row(fact('Credits left','R['Greatest Team Ever']=()=>drawLineup('Greatest Team Ever');R['$15 Dream Team']=()=>drawLineup('$15 Dream Team');
R['GM Report Card']=()=>{heading('GM Report Card','Your saved Playbook franchise, deadline and activity. Grades are from our stated entertainment models, not official team evaluations.');if(S.takeover){let s=S.takeover;root.append(summary(s),...s.history.map(r=>listRow(String(r.season),r.wins+'–'+r.losses+' · '+r.grade+' · '+(r.title?'Title':r.rounds+' playoff rounds'))),A('Resume Franchise Takeover',href('Franchise Takeover')))}else root.append(card('No franchise yet','Start a career and the report card will appear.'),A('Start Franchise Takeover',href('Franchise Takeover')));if(S.frenzy)root.append(card('Trade Deadline',C.stats(S.frenzy.s).quality+' contract-value proxy'));root.append(A('NBA trade and draft grades','./?sport=basketball#trade'),A('NFL trade and draft grades','./football.html#trade'),A('See ranked competition dashboard','./football.html?competition=My%20Dashboard#home'))};
// FAN ARENA — ranked server tournaments, opinion votes and original puzzles.
let tournamentWeek='current';
R['Full Scope Tournament']=async v=>{heading('Full Scope Tournament','The weekly eight-seat bracket uses real ranked Daily Challenge results. Register Monday–Thursday (Eastern), play Friday through Sunday for quarterfinals, semifinals and final. Higher score advances; ties favor the earlier completed entry. Missing scores lose to completed scores; no real-money prizes.');let t=await api('tourney',{week:tournamentWeek});if(v!==serial)return;root.append(row(fact('Week begins',t.week),fact('Entrants',t.registered+'/8'),fact('Winner',t.winner||'Pending')),row(choice('Bracket week',[['current','Current week'],['previous','Previous week']],tournamentWeek,x=>{tournamentWeek=x;open(current,false)})[0],A('Play today’s ranked challenge','./football.html?competition=Daily%20Challenge#home')));
 if(t.registration&&tournamentWeek==='current')root.append(B(t.joined?'Registered':'Join this week’s bracket',handle(async()=>{await api('tourney_join');open(current,false)}),'primary',t.joined));else if(t.joined)root.append(msg('You registered for this bracket.'));if(!t.matches.length)root.append(card('Bracket not seeded yet','At least two registrations and the Friday start are required. If registration has closed with fewer than two, this week will not produce a champion.'),A('Create a public GM profile',href('Public Profiles')));
 else{let g=E('div','','pbTournamentGrid');for(const round of [...new Set(t.matches.map(r=>r.round))].sort((a,b)=>Number(a)-Number(b))){let column=E('section','','pbTournamentRound');column.append(E('h3',({1:'Quarterfinals',2:'Semifinals',3:'Final'})[round]||'Round '+round));for(const r of t.matches.filter(m=>m.round===round)){let p=card(r.date);for(const [name,score] of [[r.a,r.a_score],[r.b,r.b_score]]){const line=listRow(name||'Awaiting opponent',score==null?'Awaiting entry':score+' points');if(r.winner&&name===r.winner)line.classList.add('pbWinner');p.append(line)}p.append(E('p',r.winner?'Advances: '+r.winner:'Awaiting final score','muted'));column.append(p)}g.append(column)}root.append(g)}
};
const sbcTopics={'nba-legends':['Michael Jordan','LeBron James','Kobe Bryant'],'nba-guards':['Stephen Curry','Magic Johnson','Oscar Robertson'],'nba-centers':['Kareem Abdul-Jabbar','Hakeem Olajuwon','Shaquille O’Neal'],'nfl-qbs':['Tom Brady','Joe Montana','Peyton Manning'],'nfl-rbs':['Barry Sanders','Walter Payton','Jim Brown'],'nfl-wrs':['Jerry Rice','Randy Moss','Larry Fitzgerald']};let sbcTopic='nba-legends';
R['Start, Bench, Cut']=async v=>{heading('Start, Bench, Cut','Pick one of each. Vote once per matchup with your browser GM code, then compare your choices with actual community votes.');let z=await api('sbc_results',{topic:sbcTopic});if(v!==serial)return;let p=sbcTopics[sbcTopic];root.append(choice('Matchup',Object.entries(sbcTopics).map(([k,v])=>[k,v.join(' / ')]),sbcTopic,val=>{sbcTopic=val;open(current,false)})[0]);
 if(!z.mine){let picks=p.map((x,i)=>[String(i),x]);const [a,x]=choice('Start',picks,'0'),[b,y]=choice('Bench',picks,'1'),[c,w]=choice('Cut',picks,'2');root.append(row(a,b,c),B('Cast permanent vote',handle(async()=>{if(new Set([x.value,y.value,w.value]).size!==3)throw Error('Choose each player once.');await api('sbc',{topic:sbcTopic,start:+x.value,bench:+y.value,cut:+w.value});open(current,false)}),'primary'))}
 const panel=card('Community choices',z.total+' votes');for(let i=0;i<3;i++){panel.append(E('h3',p[i]),E('p','Start '+(z.starts[i]||0)+' · Bench '+(z.benches[i]||0)+' · Cut '+(z.cuts[i]||0)));let meter=E('div','','meter'),bar=E('i');bar.style.width=(z.total?100*(z.starts[i]||0)/z.total:0)+'%';meter.append(bar);panel.append(meter)}if(z.mine)panel.append(msg('Your choice: Start '+p[z.mine[0]]+' · Bench '+p[z.mine[1]]+' · Cut '+p[z.mine[2]]));root.append(panel)
};
let blindSport='NBA',blind=null;
function drawBlind(){heading('Blind Player Rankings','Five players arrive one at a time. Assign each to an unused rank without knowing who is next. The final list is entirely yours; the optional comparison uses subjective game values.');
 if(!blind){root.append(choice('Sport',['NBA','NFL'],blindSport,x=>blindSport=x)[0],B('Deal five secret players',()=>{blind={sport:blindSport,players:C.shuffle(C.legends[blindSport],Date.now()).slice(0,5),slots:Array(5).fill(null),i:0};drawBlind()},'primary'));return}
 const b=blind,p=b.players[b.i];if(p)root.append(card('Rank this player now',p[0]+' · '+p[1]),row(...b.slots.map((x,i)=>B('#'+(i+1),()=>{b.slots[i]=p;b.i++;drawBlind()},'',!!x))));let board=card('Your rankings');b.slots.forEach((x,i)=>board.append(listRow('#'+(i+1),x?x[0]:'Unassigned')));root.append(board);if(!p){let expected=b.players.slice().sort((a,b)=>b[3]-a[3]);let score=Math.max(0,100-10*b.slots.reduce((a,x,i)=>a+Math.abs(expected.indexOf(x)-i),0));root.append(gameShare('Blind Player Rankings',b.sport+' · '+b.slots.map(x=>x[0]).join(' / '),score+'/100'),B('New round',()=>{blind=null;drawBlind()}))}
}
R['Blind Player Rankings']=drawBlind;
const connections={
 'Sports Connections':[
 [['NBA: Spurs champions',['Tim Duncan','Manu Ginóbili','Tony Parker','David Robinson']],['NFL: quarterbacks',['John Elway','Joe Montana','Dan Marino','Brett Favre']],['NBA: 1996 draft classmates',['Allen Iverson','Kobe Bryant','Ray Allen','Steve Nash']],['NFL: wide receivers',['Jerry Rice','Randy Moss','Calvin Johnson','Larry Fitzgerald']]],
 [['NBA: centers',['Hakeem Olajuwon','Shaquille O’Neal','Patrick Ewing','Kareem Abdul-Jabbar']],['NFL: running backs',['Barry Sanders','Walter Payton','Emmitt Smith','Jim Brown']],['NBA: 2003 draft classes',['LeBron James','Dwyane Wade','Chris Bosh','Carmelo Anthony']],['NFL: 2020 draft QBs',['Joe Burrow','Justin Herbert','Jalen Hurts','Jordan Love']]],
 [['NBA: Chicago Bulls 1990s title core',['Michael Jordan','Scottie Pippen','Dennis Rodman','Toni Kukoč']],['NFL: tight ends',['Rob Gronkowski','Tony Gonzalez','Shannon Sharpe','Antonio Gates']],['NBA: 2011 draft class',['Kyrie Irving','Klay Thompson','Kawhi Leonard','Jimmy Butler']],['NFL: defense greats',['Reggie White','Lawrence Taylor','Ray Lewis','Deion Sanders']]]
 ],
 'Cinema Connections':[
 [['Directed by Steven Spielberg',['Jaws','Jurassic Park','E.T. the Extra-Terrestrial','Close Encounters of the Third Kind']],['Directed by Christopher Nolan',['Inception','Interstellar','Dunkirk','The Prestige']],['Starring Tom Hanks',['Forrest Gump','Cast Away','Philadelphia','The Green Mile']],['Animated Pixar features',['Toy Story','Finding Nemo','Ratatouille','WALL-E']]],
 [['Directed by Alfred Hitchcock',['Psycho','Vertigo','Rear Window','North by Northwest']],['Directed by Martin Scorsese',['Goodfellas','Casino','The Departed','Raging Bull']],['Starring Harrison Ford',['Witness','Air Force One','The Fugitive','Blade Runner']],['Animated Disney features',['Aladdin','The Little Mermaid','Beauty and the Beast','The Lion King']]],
 [['Directed by James Cameron',['Titanic','Avatar','The Terminator','Aliens']],['Starring Denzel Washington',['Training Day','Remember the Titans','Inside Man','Man on Fire']],['Directed by Peter Jackson',['The Fellowship of the Ring','The Two Towers','The Return of the King','King Kong (2005)']],['Animated Pixar features',['Up','Inside Out','Coco','Cars']]]
 ]};
let conState={};
function drawConnections(mode){let bank=connections[mode];if(!conState[mode])conState[mode]={index:0,selected:[],solved:[],tries:4};const s=conState[mode],puzzle=bank[s.index%bank.length],remaining=puzzle.flatMap(([k,items],i)=>s.solved.includes(i)?[]:items);heading(mode,'Find four groups of four from sixteen names. Four incorrect guesses allowed. These are original factual-association puzzles, separate from the 250-question banks.');
 root.append(row(fact('Puzzle',s.index+1),fact('Groups',s.solved.length+'/4'),fact('Mistakes left',s.tries)));for(let i of s.solved)root.append(card(puzzle[i][0],puzzle[i][1].join(' · ')));
 if(s.tries>0&&remaining.length){let g=E('div','','choice-grid');for(const word of C.shuffle(remaining,mode+s.index))g.append(B(word,()=>{if(s.selected.includes(word))s.selected=s.selected.filter(x=>x!==word);else if(s.selected.length<4)s.selected.push(word);drawConnections(mode)},s.selected.includes(word)?'on':''));root.append(g,row(B('Submit group',()=>{let i=puzzle.findIndex(([,items])=>items.every(x=>s.selected.includes(x)));if(i>=0&&!s.solved.includes(i)){s.solved.push(i)}else s.tries--;s.selected=[];drawConnections(mode)},'primary',s.selected.length!==4),B('Clear',()=>{s.selected=[];drawConnections(mode)})))}
 else {if(s.tries===0&&remaining.length){root.append(msg('Out of guesses. See the remaining groups.'),...puzzle.filter((_,i)=>!s.solved.includes(i)).map(x=>card(x[0],x[1].join(' · '))))}root.append(gameShare(mode,s.solved.length+' groups solved',s.solved.length*25),B('Next puzzle',()=>{conState[mode]={index:s.index+1,selected:[],solved:[],tries:4};drawConnections(mode)}))}
}
R['Sports Connections']=()=>drawConnections('Sports Connections');R['Cinema Connections']=()=>drawConnections('Cinema Connections');
// Staff-published interactive cards share one secure ballot system.
const labels={'Predict the Season':['Prediction'],'Survivor Challenge':['Survivor'],'Agree or Disagree':['Agree/Disagree','Trivia Vote'],'Receipt Check':['Prediction'],'The Rotation Awards':['Awards'],'Interactive Magazine':['Article','Mailbag','Featured Challenge','Agree/Disagree','Trivia Vote'],'Player of the Week':['Player of Week'],'Movie Bracket Battles':['Movie Bracket'],'Oscar Predictor':['Prediction'],'Featured Challenge':['Featured Challenge','Article','Prediction']};
function cardsView(c,mode){let p=card(c.title,c.body||'');p.append(E('small',c.kind+' · '+(c.resolved?'Resolved':c.closed?'Closed':'Closes '+new Date(c.closes).toLocaleString())+(c.season?' · '+c.season:'')));
 if(c.link)p.append(row(A('Open linked article or challenge',c.link)));
 const total=Object.values(c.counts||{}).reduce((n,v)=>n+Number(v),0);let choices=c.choices||[];if(choices.length){for(let [i,x] of choices.entries()){let count=Number(c.counts?.[i]||0),line=listRow(x,(c.resolved?.includes(i)?'✓ Outcome · ':'')+count+' vote'+(count===1?'':'s'),(!c.closed&&!c.resolved&&c.vote==null&&mode!=='Receipt Check')?B('Choose',handle(async()=>{await api('vote',{id:c.id,choice:i});await open(current,false)},p)):null);p.append(line)}p.append(E('small',total+' votes'+(c.vote==null?'':' · Your pick: '+choices[c.vote])));if(c.resolved&&c.kind==='Prediction'&&c.vote!=null)p.append(msg(c.resolved.includes(c.vote)?'Correct! +100 prediction points':'Incorrect prediction · 0 points'));if(c.source)p.append(A('Verified outcome source',c.source))}
 return p
}
async function editorial(mode,v){const desc={
 'Predict the Season':'Vote on real season predictions, standings and award questions as staff publishes them. Correct resolved predictions add 100 points. The two initial championship ballots are live; further categories require official participants and staff resolution.',
 'Survivor Challenge':'Pick one team per published weekly round. You cannot reuse a team in the same season; once a verified round eliminates your pick your run ends. Staff creates each round before play and records the verified winning teams. No betting or prizes.',
 'Agree or Disagree':'Vote in staff-published interactive article questions. Nick’s genuine Hot Takes are also available in the existing Competition Center.',
 'Receipt Check':'Review real resolved predictions and source links. This screen never invents a forecast or says Nick predicted something he did not.',
 'The Rotation Awards':'Community awards ballots. Results are fan choices, not official league awards.',
 'Interactive Magazine':'Open official Rotation editions plus staff-published interactive articles, polls and challenge links. Copy a deep link from any Playbook feature to insert into a Substack article.',
 'Player of the Week':'Nick and staff publish a shortlist. Readers can vote and compare their favorite with Nick’s actual published selection.',
 'Movie Bracket Battles':'Vote in actual community film matchups or run your own local single-elimination tournament from the scene collection. Staff can close each public round and publish the next pairing.',
 'Oscar Predictor':'Staff can publish prediction ballots once official nominees and categories are known. Resolved picks earn 100 prediction points. Make a private preliminary list now; it is separate from official ballots.',
 'Featured Challenge':'A rotating daily featured activity and staff-featured article or challenge links. Your practice scores are separate from the ranked competition.'
 };heading(mode,desc[mode]);let h=await getRemote();if(v!==serial)return;let c=h.cards.filter(x=>labels[mode].includes(x.kind));if(mode==='Receipt Check')c=c.filter(x=>x.resolved);if(mode==='Oscar Predictor')c=c.filter(x=>/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Predict the Season')c=c.filter(x=>!/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Featured Challenge')c=c.filter(x=>x.featured);if(['Predict the Season','Oscar Predictor','Receipt Check'].includes(mode))root.append(row(fact('Verified prediction points',h.predictions)));
 if(mode==='Interactive Magazine')root.append(row(A('The Rotation editions','./football.html#magazines'),A('The Full Scope archive','https://thefullscope.substack.com/archive'),B('Copy playbook link',handle(()=>share(current)))));
 if(mode==='Agree or Disagree'||mode==='Receipt Check')root.append(A('Nick’s genuine Hot Takes and outcomes','./football.html?competition=Nick%E2%80%99s%20Hot%20Takes#home'));if(mode==='Receipt Check'&&h.nickReceipts?.length){let receipts=card('Nick’s resolved Hot Takes');h.nickReceipts.forEach(t=>receipts.append(listRow(t.title,t.sport+' · Outcome: '+t.outcome+' · '+t.body)));root.append(receipts)}
 if(mode==='Movie Bracket Battles')root.append(B('Start your personal movie bracket',()=>drawMovieBracket(),'primary'));
 if(mode==='Oscar Predictor'){let [l,x]=area('Private preliminary Oscar picks',S.oscars||'',1500);root.append(l,B('Save private draft',()=>{localSave('oscars',x.value);root.append(msg('Preliminary picks saved on this device.'))}))}
 if(mode==='Survivor Challenge')root.append(A('View live schedule and scores','./football.html#home'));
 if(mode==='Featured Challenge'){let v=dailyFeature();root.append(A('Today: '+v,href(v),'btn primary'))}
 if(!c.length)root.append(card('Awaiting editorial content',mode==='Receipt Check'?'Completed, verified predictions will appear here.':'This feature is ready for an administrator to publish the first round or article. Nothing has been fabricated.'));else root.append(grid(...c.map(x=>cardsView(x,mode))));
}
for(const mode of Object.keys(labels))R[mode]=v=>editorial(mode,v);
async function inboxView(mode,v){heading(mode,mode==='Feedback & Bug Reports'?'Send a private issue to the site administrators. Include a page name, steps and device/browser (not passwords, recovery keys or personal contact details).':'Submit a question or mailbag idea for Nick. Staff reviews it privately. You can opt in to being considered for editorial publication; private details should never be entered.');let [l,x]=input('Title',''),[b,y]=area('Details',''),[c,z]=check('Allow staff to feature this submission publicly after review',false);let [f,k]=choice('Type',['Feedback','Bug report'],'Feedback');if(mode==='Feedback & Bug Reports')root.append(f);
 put(root,l,b,mode==='Feedback & Bug Reports'?null:c,B('Submit privately',handle(async()=>{if(x.value.trim().length<3||y.value.trim().length<3)throw Error('Enter a title and details.');await api('submit_inbox',{kind:mode==='Feedback & Bug Reports'?k.value:mode,title:x.value.trim(),body:y.value.trim(),consent:mode==='Feedback & Bug Reports'?false:z.checked});root.append(msg('Sent to the administrator desk.'));x.value='';y.value='';z.checked=false}),'primary'));
 try{let entries=await api('my_inbox');if(v!==serial)return;let p=card('Your submission status','Visible only in this browser.');entries.forEach(x=>p.append(listRow(x.kind+' · '+x.title,x.status+(x.reply?' · '+x.reply:''))));if(!entries.length)p.append(E('p','No submissions yet.'));root.append(p)}catch(e){if(v===serial)root.append(msg('Submission history unavailable.',true))}
}
R['Ask Nick']=v=>inboxView('Ask Nick',v);R['Reader Mailbag']=v=>inboxView('Reader Mailbag',v);R['Feedback & Bug Reports']=v=>inboxView('Feedback & Bug Reports',v);
// END CREDIT TAKES — uses the existing original movie scene questions, never expands the trivia bank.
let scenes=null,sceneGenre='All';
function drawGuess(){heading('Guess the Movie','Identify the film from an original scene description. Reuses the 203 context clues already approved for Script Flip; no new copyrighted dialogue or quote records. Five questions per practice round.');const list=data.movies,genres=['All',...new Set(list.map(x=>x[3]))];if(!scenes){root.append(choice('Genre',genres,sceneGenre,v=>sceneGenre=v)[0],B('Start five film clues',()=>{let pool=list.filter(x=>sceneGenre==='All'||x[3]===sceneGenre);let qs=C.shuffle(pool,Date.now()).slice(0,5);scenes={questions:qs,i:0,score:0,answered:false};drawGuess()},'primary'));return}
 const g=scenes,q=g.questions[g.i];if(!q){root.append(row(fact('Final score',g.score),fact('Questions',g.questions.length)),gameShare('Guess the Movie','Original scene clues · '+g.questions.length+' questions',g.score+'/'+g.questions.length*100),B('Play again',()=>{scenes=null;drawGuess()}));return}
 const opts=C.shuffle([q[1],...C.shuffle([...new Map(list.filter(x=>x[1]!==q[1]).map(x=>[x[1],x])).values()],q[0]+g.i).slice(0,3).map(x=>x[1])],q[1]).filter((x,i,a)=>a.indexOf(x)===i);root.append(row(fact('Question',g.i+1+'/'+g.questions.length),fact('Score',g.score)),card('Name the film',q[0]));let board=stack(...opts.map(x=>B(x,()=>{if(g.answered)return;g.answered=x;if(x===q[1])g.score+=100;drawGuess()},g.answered&&x===q[1]?'on':'',!!g.answered)));root.append(board);if(g.answered){root.append(msg((g.answered===q[1]?'Correct!':'Answer: '+q[1])+' · '+q[2]),A('Film reference',q[5]),B('Next question',()=>{g.i++;g.answered=false;drawGuess()},'primary'))}
}
R['Guess the Movie']=async v=>{await getData();if(v===serial)drawGuess()};
let movieBracket=null,movieGenre='All';
async function drawMovieBracket(){await getData();if(current!=='Movie Bracket Battles')return;heading('Your Movie Bracket','Select your favorite film in each matchup. Eight-film, three-round local bracket. Community voting is separate.');let films=[...new Map(data.movies.map(x=>[x[1],x])).values()];let genres=['All',...new Set(films.map(x=>x[3]).filter(x=>films.filter(q=>q[3]===x).length>=8))];if(!movieBracket){root.append(choice('Genre',genres,movieGenre,x=>movieGenre=x)[0],B('Start bracket',()=>{const choices=C.shuffle(films.filter(x=>movieGenre==='All'||x[3]===movieGenre),Date.now()).slice(0,8).map(x=>x[1]);movieBracket=C.bracket(choices,'movie');drawMovieBracket()},'primary'));return}
 const b=movieBracket;if(!b.done){root.append(row(fact('Round',b.round),fact('Matchups left',b.remaining.length/2)),grid(...b.remaining.slice(0,2).map((x,i)=>put(card(x),B('Advance',()=>{C.bracketPick(b,i);drawMovieBracket()},'primary')))))}else root.append(card('Your champion',b.champion),gameShare('Movie Bracket Battles','My movie champion: '+b.champion,'Champion'),B('New bracket',()=>{movieBracket=null;drawMovieBracket()}));let hist=card('Tournament results');b.history.forEach(x=>hist.append(listRow('Round '+x.round,x.a+' vs '+x.b+' · '+x.win+' advanced')));root.append(hist,A('Community movie votes',href('Movie Bracket Battles')))
}
// Fantasy casting ideas from many film genres and eras. All ratings and credits are fixed, fictional game values.
const castGenreNames={
 "Action": [
  "Denzel Washington",
  "Keanu Reeves",
  "Michelle Yeoh",
  "Harrison Ford",
  "Samuel L. Jackson",
  "Charlize Theron",
  "Tom Cruise",
  "Jackie Chan",
  "Donnie Yen",
  "Jason Statham",
  "Idris Elba",
  "Emily Blunt",
  "Angela Bassett",
  "Linda Hamilton",
  "Sigourney Weaver",
  "Uma Thurman",
  "Arnold Schwarzenegger",
  "Sylvester Stallone",
  "Bruce Willis",
  "Sanaa Lathan",
  "Sofia Boutella",
  "Daniel Craig",
  "Maggie Q",
  "Iko Uwais",
  "Jet Li",
  "Gina Torres",
  "Michael B. Jordan",
  "Ana de Armas",
  "Rebecca Ferguson",
  "Liam Neeson",
  "Cynthia Erivo",
  "Dave Bautista",
  "Viggo Mortensen",
  "Kate Beckinsale",
  "John David Washington"
 ],
 "Adventure": [
  "Harrison Ford",
  "Michelle Yeoh",
  "Brendan Fraser",
  "Dwayne Johnson",
  "Margot Robbie",
  "Hugh Jackman",
  "Keira Knightley",
  "Orlando Bloom",
  "Zoe Saldaña",
  "Chris Pratt",
  "Karen Gillan",
  "Karen Allen",
  "Rachel Weisz",
  "Antonio Banderas",
  "Penélope Cruz",
  "Pierce Brosnan",
  "Lupita Nyong’o",
  "John Boyega",
  "Simu Liu",
  "Tom Holland",
  "Zendaya",
  "Jacob Elordi",
  "Mads Mikkelsen",
  "Jack Black",
  "Michelle Rodriguez",
  "Léa Seydoux",
  "Taron Egerton",
  "Christoph Waltz",
  "Alicia Vikander",
  "Andy Serkis"
 ],
 "Animation / Voice": [
  "Jack Black",
  "Awkwafina",
  "Stephanie Hsu",
  "John Cho",
  "Tom Hanks",
  "Tim Allen",
  "Eddie Murphy",
  "Cameron Diaz",
  "Mike Myers",
  "Antonio Banderas",
  "Kristen Bell",
  "Idina Menzel",
  "Dwayne Johnson",
  "Auliʻi Cravalho",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "John Leguizamo",
  "Gael García Bernal",
  "Anthony Gonzalez",
  "Ming-Na Wen",
  "Eartha Kitt",
  "Patrick Warburton",
  "Bill Hader",
  "Amy Poehler",
  "Phyllis Smith",
  "Maya Rudolph",
  "Ken Jeong",
  "Ben Schwartz",
  "Jenny Slate",
  "Mckenna Grace",
  "Will Arnett",
  "Hailee Steinfeld",
  "Shameik Moore",
  "Brian Tyree Henry",
  "James Hong",
  "Sandra Oh",
  "Kelly Marie Tran"
 ],
 "Biography": [
  "Viola Davis",
  "Daniel Day-Lewis",
  "Meryl Streep",
  "Jamie Foxx",
  "Rami Malek",
  "Austin Butler",
  "Taron Egerton",
  "Cillian Murphy",
  "Gary Oldman",
  "Natalie Portman",
  "Reese Witherspoon",
  "Joaquin Phoenix",
  "Andra Day",
  "Renée Zellweger",
  "Jennifer Hudson",
  "Jennifer Lawrence",
  "Halle Berry",
  "Will Smith",
  "Chadwick Boseman",
  "Colman Domingo",
  "Cynthia Erivo",
  "Kingsley Ben-Adir",
  "Demi Moore",
  "Kristen Stewart",
  "Nicole Kidman",
  "Christian Bale",
  "Michelle Williams",
  "Andrew Garfield",
  "Timothée Chalamet",
  "Carey Mulligan",
  "Jodie Foster"
 ],
 "Comedy": [
  "Jack Black",
  "Awkwafina",
  "Steve Carell",
  "Tina Fey",
  "Amy Poehler",
  "Will Ferrell",
  "Kristen Wiig",
  "Melissa McCarthy",
  "Maya Rudolph",
  "Eddie Murphy",
  "Jim Carrey",
  "Ben Stiller",
  "Adam Sandler",
  "Kevin Hart",
  "Seth Rogen",
  "Aubrey Plaza",
  "Emma Stone",
  "Ryan Reynolds",
  "Sandra Bullock",
  "Hugh Grant",
  "Paul Rudd",
  "Regina Hall",
  "Issa Rae",
  "Kenan Thompson",
  "Bobby Lee",
  "Ali Wong",
  "Constance Wu",
  "Bowen Yang",
  "Kumail Nanjiani",
  "Keke Palmer",
  "Zoe Chao",
  "Mindy Kaling",
  "Eugene Levy",
  "Catherine O’Hara",
  "Jemaine Clement",
  "Jason Segel",
  "Rachel McAdams",
  "Anna Faris",
  "Jennifer Coolidge"
 ],
 "Crime": [
  "Denzel Washington",
  "Robert De Niro",
  "Al Pacino",
  "Joe Pesci",
  "Harvey Keitel",
  "Viola Davis",
  "Michelle Pfeiffer",
  "Willem Dafoe",
  "Benicio del Toro",
  "Javier Bardem",
  "Tessa Thompson",
  "Idris Elba",
  "John Turturro",
  "Laura Dern",
  "Michael Shannon",
  "Oscar Isaac",
  "Mahershala Ali",
  "Bryan Cranston",
  "Forest Whitaker",
  "Lakeith Stanfield",
  "Zazie Beetz",
  "Jodie Comer",
  "Carrie Coon",
  "Rebecca Hall",
  "Rosamund Pike",
  "Chiwetel Ejiofor",
  "Guy Pearce",
  "Colin Farrell",
  "Jeff Bridges",
  "Julianne Moore",
  "Steve Buscemi",
  "Paul Giamatti",
  "Jon Bernthal"
 ],
 "Documentary / Docudrama": [
  "Morgan Freeman",
  "David Attenborough",
  "Sigourney Weaver",
  "Angela Bassett",
  "Liev Schreiber",
  "David Oyelowo",
  "Chiwetel Ejiofor",
  "Lupita Nyong’o",
  "Mahershala Ali",
  "Tom Hanks",
  "Cate Blanchett",
  "Meryl Streep",
  "Liam Neeson",
  "Benedict Cumberbatch",
  "Tilda Swinton",
  "Jeremy Irons",
  "Helen Mirren",
  "James Earl Jones",
  "Samuel L. Jackson",
  "Alec Baldwin",
  "Whoopi Goldberg",
  "Queen Latifah",
  "Oprah Winfrey",
  "Jeff Goldblum",
  "Forest Whitaker",
  "Edward Norton",
  "Kevin Costner",
  "Robert Redford",
  "Jane Fonda",
  "Julie Andrews",
  "Octavia Spencer",
  "Colman Domingo"
 ],
 "Drama": [
  "Meryl Streep",
  "Viola Davis",
  "Daniel Kaluuya",
  "Florence Pugh",
  "Regina King",
  "Tom Hanks",
  "Cate Blanchett",
  "Lupita Nyong’o",
  "Olivia Colman",
  "Anthony Hopkins",
  "Frances McDormand",
  "Saoirse Ronan",
  "Adam Driver",
  "Paul Mescal",
  "Jessie Buckley",
  "Greta Lee",
  "Teo Yoo",
  "Sterling K. Brown",
  "Taraji P. Henson",
  "Gabrielle Union",
  "Danai Gurira",
  "Uzo Aduba",
  "Brian Tyree Henry",
  "Danielle Deadwyler",
  "Aunjanue Ellis-Taylor",
  "Marianne Jean-Baptiste",
  "Kerry Washington",
  "Sally Hawkins",
  "Lesley Manville",
  "Mark Ruffalo",
  "Rachel Sennott",
  "Da’Vine Joy Randolph",
  "Sandra Hüller",
  "Isabelle Huppert",
  "Marion Cotillard",
  "Song Kang-ho",
  "Jeon Do-yeon",
  "Bae Doona",
  "Tony Leung Chiu-wai",
  "Gong Li",
  "Maggie Cheung",
  "Irrfan Khan",
  "Tabu",
  "Riz Ahmed"
 ],
 "Family": [
  "Dwayne Johnson",
  "Jack Black",
  "Tom Hanks",
  "Julie Andrews",
  "Emily Blunt",
  "Lin-Manuel Miranda",
  "Anne Hathaway",
  "Emma Thompson",
  "Mckenna Grace",
  "Iain Armitage",
  "Millie Bobby Brown",
  "Judy Greer",
  "Hugh Bonneville",
  "Ben Whishaw",
  "Sally Hawkins",
  "Jason Momoa",
  "Dylan O’Brien",
  "Rita Moreno",
  "Dolly Parton",
  "Steve Martin",
  "Martin Short",
  "Selena Gomez",
  "Dove Cameron",
  "Lucas Hedges",
  "Auliʻi Cravalho",
  "America Ferrera",
  "Kurt Russell",
  "Goldie Hawn",
  "John Krasinski",
  "Olivia Rodrigo",
  "Grace VanderWaal",
  "Yara Shahidi"
 ],
 "Fantasy": [
  "Cate Blanchett",
  "Ian McKellen",
  "Viggo Mortensen",
  "Elijah Wood",
  "Sean Astin",
  "Andy Serkis",
  "Orlando Bloom",
  "Liv Tyler",
  "Gal Gadot",
  "Chris Hemsworth",
  "Tilda Swinton",
  "Benedict Cumberbatch",
  "Benedict Wong",
  "Chiwetel Ejiofor",
  "Elizabeth Olsen",
  "Anya Taylor-Joy",
  "Daniel Radcliffe",
  "Emma Watson",
  "Rupert Grint",
  "Helena Bonham Carter",
  "Mads Mikkelsen",
  "Eddie Redmayne",
  "Jude Law",
  "Sophie Turner",
  "Kit Harington",
  "Lily James",
  "Elle Fanning",
  "Dev Patel",
  "Alicia Vikander",
  "Barry Keoghan",
  "Peter Dinklage",
  "Gwendoline Christie",
  "Nathalie Emmanuel"
 ],
 "Historical / Period": [
  "Denzel Washington",
  "Daniel Day-Lewis",
  "Gary Oldman",
  "Kate Winslet",
  "Keira Knightley",
  "Saoirse Ronan",
  "Timothée Chalamet",
  "Ralph Fiennes",
  "Sophie Okonedo",
  "Chiwetel Ejiofor",
  "Cynthia Erivo",
  "Lashana Lynch",
  "Lupita Nyong’o",
  "Angela Bassett",
  "Elizabeth Debicki",
  "Vanessa Kirby",
  "Josh O’Connor",
  "Claire Foy",
  "Matt Smith",
  "Jared Harris",
  "Brendan Gleeson",
  "Ciarán Hinds",
  "Paul Bettany",
  "Jeremy Irons",
  "Judi Dench",
  "Maggie Smith",
  "Helen Mirren",
  "Emily Watson",
  "Hayley Atwell",
  "Romola Garai",
  "James McAvoy",
  "Felicity Jones",
  "Jurnee Smollett"
 ],
 "Holiday": [
  "Will Ferrell",
  "Zooey Deschanel",
  "James Caan",
  "Tim Allen",
  "Cameron Diaz",
  "Kate Winslet",
  "Jude Law",
  "Jack Black",
  "Hugh Grant",
  "Emma Thompson",
  "Laura Linney",
  "Keira Knightley",
  "Colin Firth",
  "Liam Neeson",
  "Bill Nighy",
  "Chiwetel Ejiofor",
  "Thomas Brodie-Sangster",
  "Alan Rickman",
  "Macaulay Culkin",
  "Catherine O’Hara",
  "Joe Pesci",
  "Daniel Stern",
  "Kurt Russell",
  "Goldie Hawn",
  "Vanessa Hudgens",
  "Lindsay Lohan",
  "Lacey Chabert",
  "Candace Cameron Bure",
  "Tamera Mowry-Housley",
  "Brittany Snow",
  "Anna Kendrick",
  "Kristen Stewart",
  "Mackenzie Davis",
  "Dolly Parton",
  "Queen Latifah"
 ],
 "Horror": [
  "Jamie Lee Curtis",
  "Lupita Nyong’o",
  "Daniel Kaluuya",
  "Mia Goth",
  "Toni Collette",
  "Jenna Ortega",
  "Maika Monroe",
  "Anya Taylor-Joy",
  "Florence Pugh",
  "Vera Farmiga",
  "Patrick Wilson",
  "Taissa Farmiga",
  "Samara Weaving",
  "Sophie Thatcher",
  "Ella Purnell",
  "Isabelle Fuhrman",
  "Melissa Barrera",
  "Neve Campbell",
  "Courteney Cox",
  "David Arquette",
  "Bill Skarsgård",
  "Alexander Skarsgård",
  "Nicholas Hoult",
  "Ralph Ineson",
  "Willem Dafoe",
  "Kiersey Clemons",
  "Keke Palmer",
  "Steven Yeun",
  "Elisabeth Moss",
  "Rebecca Hall",
  "Jessica Chastain",
  "Natasha Lyonne",
  "Kodi Smit-McPhee",
  "Celia Weston"
 ],
 "Martial arts": [
  "Jackie Chan",
  "Jet Li",
  "Donnie Yen",
  "Michelle Yeoh",
  "Tony Jaa",
  "Iko Uwais",
  "Scott Adkins",
  "Michael Jai White",
  "Cynthia Rothrock",
  "Maggie Q",
  "Zhang Ziyi",
  "Chow Yun-fat",
  "Bruce Lee",
  "Sammo Hung",
  "Yuen Biao",
  "Bolo Yeung",
  "Gordon Liu",
  "Hiroyuki Sanada",
  "Sonny Chiba",
  "Tadanobu Asano",
  "Rina Sawayama",
  "Keanu Reeves",
  "Joe Taslim",
  "Yayan Ruhian",
  "Tiger Chen",
  "Lewis Tan",
  "Jessica Henwick",
  "Simu Liu",
  "Benedict Wong",
  "Kelly Hu",
  "Chin Han"
 ],
 "Musical": [
  "Hugh Jackman",
  "Anne Hathaway",
  "Cynthia Erivo",
  "Ariana Grande",
  "Jennifer Hudson",
  "Rita Moreno",
  "Rachel Zegler",
  "Anthony Ramos",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "Leslie Odom Jr.",
  "Daveed Diggs",
  "Renée Elise Goldsberry",
  "Sutton Foster",
  "Audra McDonald",
  "Idina Menzel",
  "Kristen Bell",
  "Emma Stone",
  "Ryan Gosling",
  "Nicole Kidman",
  "Ewan McGregor",
  "Meryl Streep",
  "Amanda Seyfried",
  "Queen Latifah",
  "Catherine Zeta-Jones",
  "Reneé Rapp",
  "Auliʻi Cravalho",
  "Janelle Monáe",
  "Donald Glover",
  "Beyoncé",
  "Lady Gaga",
  "Taron Egerton",
  "Jonathan Bailey",
  "Andrew Rannells"
 ],
 "Mystery": [
  "Daniel Craig",
  "Ana de Armas",
  "Janelle Monáe",
  "Kathryn Hahn",
  "Edward Norton",
  "Leslie Odom Jr.",
  "Kate Hudson",
  "Jessica Henwick",
  "Dave Bautista",
  "Toni Collette",
  "Jamie Lee Curtis",
  "Chris Evans",
  "Lakeith Stanfield",
  "Katherine Langford",
  "Joseph Gordon-Levitt",
  "Benoît Magimel",
  "Kenneth Branagh",
  "Michelle Pfeiffer",
  "Daisy Ridley",
  "Olivia Colman",
  "Kelly Reilly",
  "Tom Bateman",
  "Gal Gadot",
  "Emma Mackey",
  "Tina Fey",
  "Kyle MacLachlan",
  "Lily Collins",
  "Rachel Weisz",
  "Tilda Swinton",
  "Hong Chau"
 ],
 "Romance": [
  "Julia Roberts",
  "Hugh Grant",
  "Meg Ryan",
  "Tom Hanks",
  "Sandra Bullock",
  "Ryan Gosling",
  "Rachel McAdams",
  "Anne Hathaway",
  "Matthew McConaughey",
  "Jennifer Lopez",
  "George Clooney",
  "Drew Barrymore",
  "Adam Sandler",
  "Cameron Diaz",
  "Kate Hudson",
  "Matthew Macfadyen",
  "Colin Firth",
  "Keira Knightley",
  "Dev Patel",
  "Freida Pinto",
  "Constance Wu",
  "Henry Golding",
  "Gemma Chan",
  "Michelle Yeoh",
  "Park Seo-joon",
  "Son Ye-jin",
  "Gong Yoo",
  "Lily James",
  "Sam Claflin",
  "Saoirse Ronan",
  "Sabrina Carpenter",
  "Sydney Sweeney",
  "Glen Powell",
  "Zoey Deutch",
  "Nicholas Galitzine",
  "Camila Mendes",
  "Lana Condor",
  "Noah Centineo"
 ],
 "Science fiction": [
  "Sigourney Weaver",
  "Keanu Reeves",
  "Laurence Fishburne",
  "Carrie-Anne Moss",
  "Harrison Ford",
  "Mark Hamill",
  "Carrie Fisher",
  "Daisy Ridley",
  "John Boyega",
  "Oscar Isaac",
  "Adam Driver",
  "Lupita Nyong’o",
  "Natalie Portman",
  "Ewan McGregor",
  "Hayden Christensen",
  "Pedro Pascal",
  "Gina Carano",
  "Diego Luna",
  "Felicity Jones",
  "Zoe Saldaña",
  "Chris Pine",
  "Zachary Quinto",
  "Karl Urban",
  "Simon Pegg",
  "Rebecca Ferguson",
  "Timothée Chalamet",
  "Zendaya",
  "Jason Momoa",
  "Josh Brolin",
  "Stellan Skarsgård",
  "Javier Bardem",
  "Emily Blunt",
  "John Krasinski",
  "Amy Adams",
  "Jeremy Renner",
  "Tessa Thompson",
  "Ryan Gosling",
  "Mackenzie Davis"
 ],
 "Sports": [
  "Michael B. Jordan",
  "Sylvester Stallone",
  "Tessa Thompson",
  "Denzel Washington",
  "Will Smith",
  "Halle Berry",
  "Jamie Foxx",
  "Sandra Bullock",
  "Brad Pitt",
  "Jonah Hill",
  "Philip Seymour Hoffman",
  "Kevin Costner",
  "Dennis Quaid",
  "Kurt Russell",
  "Woody Harrelson",
  "Wesley Snipes",
  "Omar Epps",
  "Sanaa Lathan",
  "Gabrielle Union",
  "Jonathan Majors",
  "Wood Harris",
  "Taraji P. Henson",
  "Alfre Woodard",
  "Chris Rock",
  "Mike Epps",
  "Rudy Pankow",
  "Adam Sandler",
  "Queen Latifah",
  "Ben Affleck",
  "Matt Damon",
  "Christian Bale",
  "Jodie Comer",
  "Zendaya",
  "Josh O’Connor",
  "Mike Faist",
  "Chadwick Boseman",
  "Jesse Plemons"
 ],
 "Superhero": [
  "Robert Downey Jr.",
  "Chris Evans",
  "Chris Hemsworth",
  "Scarlett Johansson",
  "Mark Ruffalo",
  "Jeremy Renner",
  "Tom Holland",
  "Zendaya",
  "Andrew Garfield",
  "Tobey Maguire",
  "Emma Stone",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Paul Bettany",
  "Anthony Mackie",
  "Sebastian Stan",
  "Chadwick Boseman",
  "Letitia Wright",
  "Danai Gurira",
  "Lupita Nyong’o",
  "Brie Larson",
  "Iman Vellani",
  "Teyonah Parris",
  "Simu Liu",
  "Awkwafina",
  "Don Cheadle",
  "Samuel L. Jackson",
  "Hugh Jackman",
  "Ryan Reynolds",
  "Patrick Stewart",
  "Ian McKellen",
  "James McAvoy",
  "Michael Fassbender",
  "Jennifer Lawrence",
  "Gal Gadot",
  "Jason Momoa",
  "Henry Cavill",
  "Christian Bale",
  "Ben Affleck",
  "Robert Pattinson",
  "Zoë Kravitz",
  "Michael Keaton"
 ],
 "Thriller": [
  "Rosamund Pike",
  "Ben Affleck",
  "Jake Gyllenhaal",
  "Rebecca Ferguson",
  "Hugh Jackman",
  "Emily Blunt",
  "Jodie Foster",
  "Anthony Hopkins",
  "Julianne Moore",
  "Nicolas Cage",
  "John Travolta",
  "Uma Thurman",
  "Al Pacino",
  "Colin Farrell",
  "Nicole Kidman",
  "Jessica Chastain",
  "Halle Berry",
  "Diane Kruger",
  "Denzel Washington",
  "Ethan Hawke",
  "Rami Malek",
  "Mahershala Ali",
  "Sophie Turner",
  "Jeremy Strong",
  "Jeremy Allen White",
  "Sarah Paulson",
  "Paul Dano",
  "Jesse Plemons",
  "Javier Bardem",
  "Sterling K. Brown",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Elizabeth Debicki",
  "Aaron Taylor-Johnson",
  "Riley Keough",
  "Margaret Qualley"
 ],
 "War": [
  "Tom Hanks",
  "Matt Damon",
  "Tom Hardy",
  "Cillian Murphy",
  "Kenneth Branagh",
  "Mark Rylance",
  "Fionn Whitehead",
  "Jack Lowden",
  "George MacKay",
  "Dean-Charles Chapman",
  "Andrew Scott",
  "Benedict Cumberbatch",
  "Brad Pitt",
  "Michael Fassbender",
  "Diane Kruger",
  "Mélanie Laurent",
  "Christoph Waltz",
  "Daniel Brühl",
  "August Diehl",
  "Alicia Vikander",
  "Kit Harington",
  "Vera Farmiga",
  "Saoirse Ronan",
  "Carey Mulligan",
  "Vicky Krieps",
  "Noomi Rapace",
  "David Oyelowo",
  "Idris Elba",
  "Derek Luke",
  "Cuba Gooding Jr.",
  "Terrence Howard"
 ],
 "Western": [
  "Clint Eastwood",
  "John Wayne",
  "Kurt Russell",
  "Kevin Costner",
  "Sam Elliott",
  "Jeff Bridges",
  "Josh Brolin",
  "Hailee Steinfeld",
  "Robert Duvall",
  "Tommy Lee Jones",
  "Gene Hackman",
  "Sharon Stone",
  "Russell Crowe",
  "Christian Bale",
  "Wes Studi",
  "Graham Greene",
  "Lily Gladstone",
  "Leonardo DiCaprio",
  "Robert De Niro",
  "Jesse Plemons",
  "Kirsten Dunst",
  "Regina King",
  "Jonathan Majors",
  "Idris Elba",
  "Zazie Beetz",
  "Lakeith Stanfield",
  "Delroy Lindo",
  "Michael K. Williams",
  "Danny Glover",
  "Tim McGraw",
  "Faith Hill",
  "Ali Larter",
  "Cole Hauser",
  "Kelly Reilly",
  "Harrison Ford",
  "Helen Mirren"
 ]
};
const originalCastValues=new Map([["Denzel Washington",5,98],["Meryl Streep",5,99],["Tom Hanks",5,97],["Viola Davis",5,98],["Harrison Ford",4,94],["Michelle Yeoh",4,96],["Samuel L. Jackson",4,95],["Cate Blanchett",4,95],["Keanu Reeves",3,91],["Lupita Nyong’o",3,92],["John Boyega",2,85],["Florence Pugh",3,92],["Oscar Isaac",3,91],["Regina King",3,93],["Daniel Kaluuya",3,91],["Ana de Armas",2,86],["Pedro Pascal",3,90],["Awkwafina",2,84],["Dev Patel",2,88],["Brendan Fraser",2,88],["Jamie Lee Curtis",2,89],["Jack Black",1,84],["Stephanie Hsu",1,83],["Simu Liu",1,83],["John Cho",1,84]].map(a=>[a[0],a]));
const castPerformers=[...new Set([...Object.values(castGenreNames).flat(),...originalCastValues.keys()])].map(name=>{
 const h=C.hash(name);return originalCastValues.get(name)||[name,1+(h>>>0)%5,82+((h>>>3)%18)]});
const castByName=new Map(castPerformers.map(a=>[a[0],a])),CAST_BOARD_KEY='scopeDreamCastBoardsV2',CAST_SIZE=30;
let casting={},genre='Adventure',castBoard=[],castSearch='',lastCastBoards={};
try{const raw=JSON.parse(localStorage.getItem(CAST_BOARD_KEY)||'{}');for(const k of Object.keys(castGenreNames))if(Array.isArray(raw?.[k]))lastCastBoards[k]=raw[k].filter(n=>castByName.has(n)).slice(0,CAST_SIZE)}catch{}
function castShuffle(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function castDraw(g,previous=[],random=Math.random){
 const preferred=new Set(castGenreNames[g]||[]),old=new Set(previous),picked=[],used=new Set();
 // Sample inexpensive choices first so four roles always fit the 15-credit budget.
 const order=a=>[...castShuffle(a.filter(p=>!old.has(p[0])),random),...castShuffle(a.filter(p=>old.has(p[0])),random)];
 const take=(pool,n)=>{let c=0;for(const p of order(pool)){if(used.has(p[0]))continue;picked.push(p);used.add(p[0]);if(++c>=n)break}};
 const matching=castPerformers.filter(p=>preferred.has(p[0])),cross=castPerformers.filter(p=>!preferred.has(p[0]));
 take(matching.filter(p=>p[1]<=3),4);take(matching,20-picked.length);take(cross,CAST_SIZE-picked.length);
 if(picked.length<CAST_SIZE)take(castPerformers,CAST_SIZE-picked.length);
 return castShuffle(picked,random);
}
function refreshCastBoard(){castBoard=castDraw(genre,lastCastBoards[genre]||[]);lastCastBoards[genre]=castBoard.map(a=>a[0]);try{localStorage.setItem(CAST_BOARD_KEY,JSON.stringify(lastCastBoards))}catch{}castSearch=''}
const castFold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’']/g,'');
function renderDreamCast(){
 heading('Build Your Dream Cast','Create a fictional movie ensemble with 15 game credits across four role archetypes. Each visit brings a fresh audition shortlist; search every performer across all eras. Credits, scores and genre suggestions are fictional game mechanics, not actual pay, availability or endorsements.');
 const roles=['Lead','Co-lead','Rival','Supporting role'],chosen=Object.values(casting),cost=chosen.reduce((a,b)=>a+b[1],0);
 root.append(row(choice('Your movie genre',Object.keys(castGenreNames),genre,x=>{genre=x;refreshCastBoard();renderDreamCast()})[0],B('Shuffle casting choices',()=>{refreshCastBoard();renderDreamCast()},'primary')),row(fact('Credits left','$'+(15-cost)),fact('Roles filled',chosen.length+'/4'),fact('Casting pool',castPerformers.length+' performers')));
 const [searchLabel,search]=input('Search all actors and actresses',castSearch,'search',100),status=E('p','','muted');status.setAttribute('role','status');root.append(searchLabel,status);
 const board=E('div','','grid'),controls=[];
 const redrawOptions=()=>{
  const term=castFold(castSearch.trim()),pool=term?castPerformers.filter(a=>castFold(a[0]).includes(term)):castBoard;
  status.textContent=term?pool.length+' matching performers. Current selections stay in your cast.':castBoard.length+' fresh audition choices · genre picks and crossover performers. Search all '+castPerformers.length+' performers or shuffle again.';
  for(const [role,x] of controls){
   const selected=casting[role],available=pool.filter(a=>!chosen.some(y=>y[0]===a[0])||selected?.[0]===a[0]);if(selected&&!available.some(a=>a[0]===selected[0]))available.unshift(selected);
   const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
   x.replaceChildren(option('','Choose performer'),...available.map(a=>option(a[0],a[0]+' · $'+a[1])));x.value=selected?.[0]||'';
  }
 };
 roles.forEach(role=>{const p=card(role);let [l,x]=choice('Cast '+role,[['','Choose performer']],casting[role]?.[0]||'',v=>{
  if(v===''){delete casting[role];renderDreamCast();return}const a=castByName.get(v);if(!a||Object.entries(casting).some(([k,b])=>k!==role&&b[0]===v)){root.append(msg('Choose a different performer for each role.',true));x.value=casting[role]?.[0]||'';return}
  const after=cost-(casting[role]?.[1]||0)+a[1];if(after>15){root.append(msg('Cast budget exceeded.',true));x.value=casting[role]?.[0]||'';return}casting[role]=a;renderDreamCast();
 });controls.push([role,x]);p.append(l);board.append(p)});
 root.append(board);search.oninput=()=>{castSearch=search.value;redrawOptions()};redrawOptions();
 if(chosen.length===4)root.append(gameShare('Build Your Dream Cast',genre+' film · '+chosen.map(x=>x[0]).join(', '),C.round(chosen.reduce((a,b)=>a+b[2],0)/4)));
 root.append(B('Clear cast',()=>{casting={};renderDreamCast()}));
}
R['Build Your Dream Cast']=()=>{refreshCastBoard();renderDreamCast()};
window.addEventListener?.('pageshow',e=>{if(e.persisted&&current==='Build Your Dream Cast'){refreshCastBoard();renderDreamCast()}});
let filmQuery='',movieFilter='All films';
R['Movie Rankings']=async v=>{heading('Movie Rankings','Rate real films from the existing scene collection anonymously, maintain a private watchlist on this device, and see actual community averages. No ratings are fabricated.');await getData();let rs=await api('ratings');if(v!==serial)return;let films=[...new Map(data.movies.map(x=>[x[1],x])).values()].sort((a,b)=>a[1].localeCompare(b[1])),rated=new Map(rs.community.map(q=>[q.film,q]));S.watch??=[];const [l,x]=input('Find a film',filmQuery,'search');const [t]=choice('Filter',['All films','My watchlist','My ratings','Community ranked'],movieFilter,y=>{movieFilter=y;draw()});let list=E('div','','stack');function draw(){let q=x.value.toLowerCase();let entries=films.filter(p=>p[1].toLowerCase().includes(q)&&(movieFilter==='All films'||movieFilter==='My watchlist'&&S.watch.includes(p[1])||movieFilter==='My ratings'&&rs.mine[p[1]]||movieFilter==='Community ranked'&&rated.has(p[1])));if(movieFilter==='Community ranked')entries.sort((a,b)=>rated.get(b[1]).stars-rated.get(a[1]).stars||rated.get(b[1]).count-rated.get(a[1]).count);list.replaceChildren(E('p',entries.length+' films · first 40 displayed','muted'));entries.slice(0,40).forEach(p=>{let c=card(p[1]+' ('+p[2]+')',p[3]+' · '+(rated.has(p[1])?'Community '+rated.get(p[1]).stars+'/5 ('+rated.get(p[1]).count+' ratings)':'No community ratings yet'));let [l2,z]=choice('Your rating',[['','Unrated'],...Array.from({length:5},(_,i)=>[String(i+1),i+1+' stars'])],rs.mine[p[1]]||'');c.append(row(l2,B('Save rating',handle(async()=>{if(!z.value)throw Error('Choose 1–5 stars.');await api('rate',{film:p[1],stars:+z.value});rs=await api('ratings');rated=new Map(rs.community.map(q=>[q.film,q]));draw()},c)),B(S.watch.includes(p[1])?'Remove from watchlist':'Add to watchlist',()=>{S.watch=S.watch.includes(p[1])?S.watch.filter(x=>x!==p[1]):[...S.watch,p[1]];save();draw()})),A('Film reference',p[5]));list.append(c)});if(!entries.length)list.append(msg('No films match.'))}x.oninput=()=>{filmQuery=x.value;draw()};root.append(row(l,t),list);draw()};
// MEMBER TOOLS — explicit privacy settings, real ranked stats and selected news.
let profileCache;
R['Public Profiles']=async v=>{heading('Public Member Profiles','Create a nickname only. Public visibility is off until you opt in; the directory uses actual ranked challenge points and the same public GM code as Competition Center. Never enter a real name, contact information or private recovery key. A profile belongs to this browser’s code.');await getData();const h=await getRemote(),dir=await api('directory');if(v!==serial)return;const p=h.profile||{alias:'',nba:'',nfl:'',visible:false};profileCache=p;const [a,x]=input('Nickname',p.alias,'text',32),[b,y]=choice('Favorite basketball team',teamOpts('NBA',true),p.nba),[c,z]=choice('Favorite football team',teamOpts('NFL',true),p.nfl),[l,vis]=check('Opt in to public directory and friend requests',p.visible);const invite=new URLSearchParams(location.search).get('ref')||'';let [f,ref]=input('Referral public GM code (optional, only first profile)',invite,'text',12);root.append(row(fact('Your public GM code',h.code),fact('Ranked points',h.score),fact('Ranked entries',h.entries),fact('Monthly points',h.monthPoints||0)),row(a,b,c),l,!h.profile?f:E('p','Referral is fixed when a profile is created.','muted'),B('Save profile',handle(async()=>{await api('save_profile',{alias:x.value,visible:vis.checked,nba:y.value,nfl:z.value,referral:ref.value.trim().toLowerCase()});await open(current,false)}),'primary'),A('Personalized news',href('Personalized News')));
 let panel=card('Public ranked directory','Up to 100 opted-in members. Private profiles never appear.');dir.players.forEach((q,i)=>panel.append(put(E('div','','rankrow'),E('b',i+1),put(E('div'),E('b',q.alias),E('small','GM '+q.code+(q.nba?' · '+q.nba:'')+(q.nfl?' · '+q.nfl:''))),E('b',q.points+' pts'))));if(!dir.players.length)panel.append(E('p','No public profiles yet.'));root.append(panel)
};
R['Friends & Challenges']=async v=>{heading('Friends & Private Challenges','Opt into a public nickname and exchange only public GM codes. Friend requests require acceptance. Compare the same ranked dates with the existing head-to-head challenge; no private messages or recovery keys are exposed.');const h=await getRemote(),d=await api('directory');if(v!==serial)return;root.append(row(fact('Your public code',h.code),A('Set public profile',href('Public Profiles'))));let [l,x]=input('Friend’s public GM code','','text',12);root.append(row(l,B('Send request',handle(async()=>{await api('friend_request',{code:x.value.trim().toLowerCase()});await open(current,false)}),'primary')));let p=card('Friends and requests');for(let f of d.friends){let panel=card(f.alias,'GM '+f.code+' · '+(f.accepted?'Friends':f.incoming?'Incoming request':'Request sent'));let links=row();if(f.accepted)links.append(A('Compare ranked scores','./football.html?competition=Head%20to%20Head&opponent='+encodeURIComponent(f.code)+'#home'),B('Copy challenge link',handle(()=>copy(new URL('./football.html?competition=Head%20to%20Head&opponent='+h.code+'#home',location.href).href))));else if(f.incoming)links.append(B('Accept',handle(async()=>{await api('friend_accept',{code:f.code});await open(current,false)}),'primary'));links.append(B(f.accepted?'Remove friend':'Decline / cancel',handle(async()=>{await api('friend_remove',{code:f.code});await open(current,false)})));panel.append(links);p.append(panel)}if(!d.friends.length)p.append(E('p','No friend requests yet.'));root.append(p)
};
R['Referral Competition']=async v=>{heading('Referral Competition','Opt in to your public profile, share your referral link and invite new Playbook members. One referring code is recorded only when a new browser profile is first created. Counts reflect profiles, not verified people or paid Substack subscribers; no prizes.');const h=await getRemote();if(v!==serial)return;let invite=new URL(href('Public Profiles',{ref:h.code}),location.href).href;root.append(row(fact('Your referrals',h.profile?.referrals||0),fact('Your public code',h.code)),h.profile?.visible?row(B('Copy referral link',handle(()=>copy(invite)),'primary'),B('Share invitation',handle(()=>share('Public Profiles',{ref:h.code})))):A('Opt into public profile first',href('Public Profiles')));
 let p=card('Referral standings');h.referralRanks.forEach((q,i)=>p.append(put(E('div','','rankrow'),E('b',i+1),E('span',q.alias),E('b',q.referrals))));if(!h.referralRanks.length)p.append(E('p','No referrals yet.'));root.append(p,A('Subscribe to The Full Scope separately','https://thefullscope.substack.com/subscribe'))
};
R['Personalized News']=async v=>{heading('Personalized Team News','Choose favorite teams. The news filter fetches currently available ESPN headlines, selects team-tagged or matching headlines and links to official team pages. An unavailable feed never becomes fabricated news.');await getData();let h;try{h=await getRemote()}catch{h={profile:null}}if(v!==serial)return;let fav=S.favorites||{nba:h.profile?.nba||'',nfl:h.profile?.nfl||''};let [a,x]=choice('Favorite NBA team',teamOpts('NBA',true),fav.nba),[b,y]=choice('Favorite NFL team',teamOpts('NFL',true),fav.nfl);root.append(row(a,b),B('Save preferences and refresh',()=>{localSave('favorites',{nba:x.value,nfl:y.value});open(current,false)},'primary'),A('Edit member profile',href('Public Profiles')));
 let feeds=E('div','','grid');root.append(feeds);for(let sp of ['NBA','NFL']){let k=fav[sp.toLowerCase()],t=data[sp].teams[k],p=card(t?.name||sp,(t?'Team feed · ':'League feed · ')+'ESPN headlines');feeds.append(p);if(t)p.append(A('Official team page',t.link));let loading=E('p','Fetching headlines…');p.append(loading);try{const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+(sp==='NBA'?'basketball/nba':'football/nfl')+'/news?limit=35',{signal:AbortSignal.timeout(10000),credentials:'omit'});if(!res.ok)throw Error();let j=await res.json(),a=j.articles||[];let words=t?t.name.toLowerCase().split(' '):[],nick=words.at(-1);let matches=t?a.filter(q=>JSON.stringify(q.categories||[]).toLowerCase().includes(t.name.toLowerCase())||String(q.headline||'').toLowerCase().includes(nick)):a;loading.remove();if(!matches.length){p.append(E('p','No matching team headlines in this feed today.'));if(t)p.append(A('Browse all '+sp+' news','https://www.espn.com/'+sp.toLowerCase()+'/'))}for(let q of matches.slice(0,10)){let url=q.links?.web?.href;if(q.headline&&url)p.append(A(q.headline,url,'btn'))}}catch{loading.textContent='Live feed is temporarily unavailable. Use the official team or league links.';p.append(A('League news','https://www.espn.com/'+sp.toLowerCase()+'/'))}}
};
function reportDay(now=new Date()){return now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}
function reportShift(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function reportRange(now=new Date()){const today=reportDay(now),weekday=new Date(today+'T12:00:00Z').getUTCDay(),start=reportShift(today,-((weekday+6)%7));return {start,end:today}}
function reportEntries(s,range){return (Array.isArray(s?.activity)?s.activity:[]).filter(x=>typeof x?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.date>=range.start&&x.date<=range.end).slice(0,10)}
function reportNumber(n){return typeof n==='number'&&Number.isFinite(n)?String(n):'Unavailable'}
function reportText(h,s,includeLocal=false,now=new Date()){const range=reportRange(now),entries=reportEntries(s,range);return ['THE FULL SCOPE · WEEKLY GM REPORT CARD','Week to date (Eastern): '+range.start+' through '+range.end,'Ranked challenge points this calendar week: '+reportNumber(h?.weekly),'All-time ranked points: '+reportNumber(h?.score),'Ranked entries: '+reportNumber(h?.entries),'Verified prediction points: '+reportNumber(h?.predictions),...(includeLocal?['Local Playbook highlights (self-reported):',...entries.map(x=>String(x.date)+' · '+String(x.title||'Activity').replace(/[\r\n]/g,' ').slice(0,100)+' · '+String(x.score??'').replace(/[\r\n]/g,' ').slice(0,30)),...(!entries.length?['No local activity recorded this week.']:[])]:[]),'https://therotationnba.github.io/draft/'].join('\n')}
function weeklyGMReminder(time,now=new Date()){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(+now))throw Error('Choose a valid reminder time.');const date=new Date(now),weekday=date.getDay(),[hour,minute]=time.split(':').map(Number);date.setDate(date.getDate()+((7-weekday)%7));date.setHours(hour,minute,0,0);if(date<=now)date.setDate(date.getDate()+7);const start=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('')+'T'+time.replace(':','')+'00',stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Full Scope//Weekly GM Report Card//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:weekly-gm-report-card@therotationnba.github.io','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY=SU','SUMMARY:Review your Full Scope weekly GM report','DESCRIPTION:Open Weekly Performance and review your ranked points.','URL:https://therotationnba.github.io/draft/playbook.html?view=Weekly%20Performance','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Review your weekly GM report','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
R['Weekly Performance']=async v=>{heading('Weekly Performance · GM Report Card','Review your actual ranked week and choose what to share. Automated email is not enabled: there is no connected transactional mailing provider or verified subscriber-consent service. No email address is collected.');let h=null;if(/^[0-9a-f]{64}$/.test(tokenIfSaved())){try{h=await getRemote()}catch{}}if(v!==serial)return;const range=reportRange(),entries=reportEntries(S,range);root.append(E('p','Week to date (Eastern): '+range.start+' through '+range.end,'muted'),row(fact('Week points',reportNumber(h?.weekly)),fact('All-time points',reportNumber(h?.score)),fact('Prediction points',reportNumber(h?.predictions))),...(!h?[msg('Ranked points unavailable. Join a ranked competition or retry online. Local report tools still work.')]:[]),...entries.map(x=>listRow(x.title,x.date+' · '+x.score+' · '+x.detail)));let [inc,include]=check('Include local Playbook activity in shared report',false),[l,x]=area('Private report preview','',6000);x.readOnly=true;const update=()=>{x.value=reportText(h,S,include.checked)};include.onchange=update;update();root.append(inc,l,row(B('Copy weekly report',handle(()=>copy(x.value)),'primary'),B('Prepare email in your mail app',()=>{location.href='mailto:?subject='+encodeURIComponent('My Full Scope weekly GM report card')+'&body='+encodeURIComponent(x.value)}),B('Download report',()=>download(new Blob([x.value],{type:'text/plain'}),'full-scope-weekly-report.txt'))));let [reminderLabel,time]=input('Weekly reminder time (your local time)','20:00','time');let status=msg('Optional calendar reminder. Import the file to activate; cancel or edit it in your calendar. No background email or push is sent by The Full Scope.');root.append(card('Weekly reminder','A Sunday evening calendar reminder can prompt you to review or share your report before the next ranked week.'),reminderLabel,B('Download weekly calendar reminder',handle(()=>{download(new Blob([weeklyGMReminder(time.value)],{type:'text/calendar;charset=utf-8'}),'full-scope-weekly-report.ics');status.textContent='Reminder file downloaded. Import it into your calendar.'})),status,A('Manage followed-team and player alerts','./sports-center.html?view=my'))};
function tokenIfSaved(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
function download(blob,name){const a=E('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function drawGraphic(canvas,title,detail,score){const ctx=canvas.getContext('2d');canvas.width=1200;canvas.height=630;const gradient=ctx.createLinearGradient(0,0,1200,630);gradient.addColorStop(0,'#0b3743');gradient.addColorStop(.55,'#112139');gradient.addColorStop(1,'#63234c');ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,630);ctx.strokeStyle='#80f6d9';ctx.lineWidth=6;ctx.strokeRect(28,28,1144,574);ctx.fillStyle='#83f8dd';ctx.font='800 32px system-ui';ctx.fillText('THE FULL SCOPE  •  PLAYBOOK',65,95);ctx.fillStyle='#ffb27e';ctx.font='900 105px system-ui';ctx.fillText(String(score||'GM').slice(0,16),65,240);ctx.fillStyle='#fff';ctx.font='800 48px system-ui';ctx.fillText(title.slice(0,40),65,315);ctx.font='27px system-ui';let lines=[],line='';for(let w of String(detail).split(/\s+/)){if(ctx.measureText((line+' '+w).trim()).width>1040){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line);lines.slice(0,5).forEach((s,i)=>ctx.fillText(s,65,370+i*40));ctx.fillStyle='#a9d9e0';ctx.font='22px system-ui';ctx.fillText('therotationnba.github.io/draft  •  '+day()+'  •  Local results are self-reported',65,570)}
R['Shareable Graphics']=async v=>{heading('Shareable Results Graphics','Generate a branded PNG from your actual last local Playbook result or verified ranked points. Practice/entertainment results are marked self-reported. The site does not upload your graphic automatically.');let h;try{h=await getRemote()}catch{h=null}if(v!==serial)return;let entries=[...(S.activity||[]).slice(0,10),...(h?[{title:'Ranked Challenge',detail:h.entries+' completed entries · all-time server total',score:h.score+' pts'},{title:'Full Scope Championship',detail:'Server-verified monthly total · current competition month',score:(h.monthPoints||0)+' pts'}]:[])];if(!entries.length){root.append(card('No result to share yet','Complete a Playbook challenge or play the ranked Daily Challenge.'),A('Daily challenge','./football.html?competition=Daily%20Challenge#home'));return}let c=E('canvas');c.setAttribute('aria-label','Share graphic preview');let [l,x]=choice('Result',entries.map((q,i)=>[String(i),q.title]),'0',i=>{let q=entries[+i];drawGraphic(c,q.title,q.detail,q.score)});let q=entries[0];drawGraphic(c,q.title,q.detail,q.score);root.append(l,c,row(B('Save PNG',()=>c.toBlob(blob=>blob&&download(blob,'full-scope-result.png'),'image/png'),'primary'),B('Copy site link',handle(()=>copy(new URL('./football.html#home',location.href).href)))))
};
const featureList=['Historical Redraft','Start, Bench, Cut','Guess the Movie','Sports Connections','$15 Dream Team','Trade Deadline Frenzy','Blind Player Rankings'];
function dailyFeature(){return featureList[Math.floor(Date.parse(day())/86400000)%featureList.length]}
feature.append(A('Featured today: '+dailyFeature(),href(dailyFeature())),A('Ranked daily challenge','./football.html?competition=Daily%20Challenge#home'));
initDiscovery();
let initial=new URLSearchParams(location.search).get('view')||'Franchise Takeover';if(!views.includes(initial))initial=views[0];open(initial,false);
window.scopePlaybookViews=views;
})();
+(limit-m.cost)),fact('Roster value',m.power||'—'),fact('Positions',Object.entries(C.roles[lineSport]).map(([k,n])=>k+' '+(m.counts[k]||0)+'/'+n).join(' · '))));
 if(greatest){
  const today=day();
  if(!linePool||linePool.date!==today||linePool.sport!==lineSport)linePool={sport:lineSport,date:today,attempt:0,rows:C.legendPool(lineSport,today,0,linePicks)};
  const poolInfo=card('Legend pool', 'Today’s selection rotates each day at midnight Eastern. Randomize for a different group; any players already selected stay on your team. The original ratings, credits and full-catalog rival comparison are unchanged.');
  const status=msg((linePool.attempt?'Randomized group '+linePool.attempt:'Daily group')+' · '+linePool.date+' (Eastern) · '+linePool.rows.length+' legends'+(linePicks.length?' · '+linePicks.length+' team selection'+(linePicks.length===1?'':'s')+' kept':''));
  const changePool=reset=>{
   const date=day(),attempt=reset?0:(linePool.date===date?linePool.attempt+1:1);
   linePool={sport:lineSport,date,attempt,rows:C.legendPool(lineSport,date,attempt,linePicks,reset?[]:linePool.rows)};
   drawLineup(mode);root.querySelector('#greatest-randomize')?.focus()
  };
  const random=B('Randomize group',()=>changePool(false),'primary');random.id='greatest-randomize';
  const daily=B('Today’s daily group',()=>changePool(true));daily.id='greatest-daily';daily.disabled=!linePool.attempt;
  poolInfo.append(status,row(random,daily));root.append(poolInfo);
 }
 let selected=card('Your team');for(let p of linePicks)selected.append(listRow(p[0]+' · '+p[1],'R['Greatest Team Ever']=()=>drawLineup('Greatest Team Ever');R['$15 Dream Team']=()=>drawLineup('$15 Dream Team');
R['GM Report Card']=()=>{heading('GM Report Card','Your saved Playbook franchise, deadline and activity. Grades are from our stated entertainment models, not official team evaluations.');if(S.takeover){let s=S.takeover;root.append(summary(s),...s.history.map(r=>listRow(String(r.season),r.wins+'–'+r.losses+' · '+r.grade+' · '+(r.title?'Title':r.rounds+' playoff rounds'))),A('Resume Franchise Takeover',href('Franchise Takeover')))}else root.append(card('No franchise yet','Start a career and the report card will appear.'),A('Start Franchise Takeover',href('Franchise Takeover')));if(S.frenzy)root.append(card('Trade Deadline',C.stats(S.frenzy.s).quality+' contract-value proxy'));root.append(A('NBA trade and draft grades','./?sport=basketball#trade'),A('NFL trade and draft grades','./football.html#trade'),A('See ranked competition dashboard','./football.html?competition=My%20Dashboard#home'))};
// FAN ARENA — ranked server tournaments, opinion votes and original puzzles.
let tournamentWeek='current';
R['Full Scope Tournament']=async v=>{heading('Full Scope Tournament','The weekly eight-seat bracket uses real ranked Daily Challenge results. Register Monday–Thursday (Eastern), play Friday through Sunday for quarterfinals, semifinals and final. Higher score advances; ties favor the earlier completed entry. Missing scores lose to completed scores; no real-money prizes.');let t=await api('tourney',{week:tournamentWeek});if(v!==serial)return;root.append(row(fact('Week begins',t.week),fact('Entrants',t.registered+'/8'),fact('Winner',t.winner||'Pending')),row(choice('Bracket week',[['current','Current week'],['previous','Previous week']],tournamentWeek,x=>{tournamentWeek=x;open(current,false)})[0],A('Play today’s ranked challenge','./football.html?competition=Daily%20Challenge#home')));
 if(t.registration&&tournamentWeek==='current')root.append(B(t.joined?'Registered':'Join this week’s bracket',handle(async()=>{await api('tourney_join');open(current,false)}),'primary',t.joined));else if(t.joined)root.append(msg('You registered for this bracket.'));if(!t.matches.length)root.append(card('Bracket not seeded yet','At least two registrations and the Friday start are required. If registration has closed with fewer than two, this week will not produce a champion.'),A('Create a public GM profile',href('Public Profiles')));
 else{let g=E('div','','pbTournamentGrid');for(const round of [...new Set(t.matches.map(r=>r.round))].sort((a,b)=>Number(a)-Number(b))){let column=E('section','','pbTournamentRound');column.append(E('h3',({1:'Quarterfinals',2:'Semifinals',3:'Final'})[round]||'Round '+round));for(const r of t.matches.filter(m=>m.round===round)){let p=card(r.date);for(const [name,score] of [[r.a,r.a_score],[r.b,r.b_score]]){const line=listRow(name||'Awaiting opponent',score==null?'Awaiting entry':score+' points');if(r.winner&&name===r.winner)line.classList.add('pbWinner');p.append(line)}p.append(E('p',r.winner?'Advances: '+r.winner:'Awaiting final score','muted'));column.append(p)}g.append(column)}root.append(g)}
};
const sbcTopics={'nba-legends':['Michael Jordan','LeBron James','Kobe Bryant'],'nba-guards':['Stephen Curry','Magic Johnson','Oscar Robertson'],'nba-centers':['Kareem Abdul-Jabbar','Hakeem Olajuwon','Shaquille O’Neal'],'nfl-qbs':['Tom Brady','Joe Montana','Peyton Manning'],'nfl-rbs':['Barry Sanders','Walter Payton','Jim Brown'],'nfl-wrs':['Jerry Rice','Randy Moss','Larry Fitzgerald']};let sbcTopic='nba-legends';
R['Start, Bench, Cut']=async v=>{heading('Start, Bench, Cut','Pick one of each. Vote once per matchup with your browser GM code, then compare your choices with actual community votes.');let z=await api('sbc_results',{topic:sbcTopic});if(v!==serial)return;let p=sbcTopics[sbcTopic];root.append(choice('Matchup',Object.entries(sbcTopics).map(([k,v])=>[k,v.join(' / ')]),sbcTopic,val=>{sbcTopic=val;open(current,false)})[0]);
 if(!z.mine){let picks=p.map((x,i)=>[String(i),x]);const [a,x]=choice('Start',picks,'0'),[b,y]=choice('Bench',picks,'1'),[c,w]=choice('Cut',picks,'2');root.append(row(a,b,c),B('Cast permanent vote',handle(async()=>{if(new Set([x.value,y.value,w.value]).size!==3)throw Error('Choose each player once.');await api('sbc',{topic:sbcTopic,start:+x.value,bench:+y.value,cut:+w.value});open(current,false)}),'primary'))}
 const panel=card('Community choices',z.total+' votes');for(let i=0;i<3;i++){panel.append(E('h3',p[i]),E('p','Start '+(z.starts[i]||0)+' · Bench '+(z.benches[i]||0)+' · Cut '+(z.cuts[i]||0)));let meter=E('div','','meter'),bar=E('i');bar.style.width=(z.total?100*(z.starts[i]||0)/z.total:0)+'%';meter.append(bar);panel.append(meter)}if(z.mine)panel.append(msg('Your choice: Start '+p[z.mine[0]]+' · Bench '+p[z.mine[1]]+' · Cut '+p[z.mine[2]]));root.append(panel)
};
let blindSport='NBA',blind=null;
function drawBlind(){heading('Blind Player Rankings','Five players arrive one at a time. Assign each to an unused rank without knowing who is next. The final list is entirely yours; the optional comparison uses subjective game values.');
 if(!blind){root.append(choice('Sport',['NBA','NFL'],blindSport,x=>blindSport=x)[0],B('Deal five secret players',()=>{blind={sport:blindSport,players:C.shuffle(C.legends[blindSport],Date.now()).slice(0,5),slots:Array(5).fill(null),i:0};drawBlind()},'primary'));return}
 const b=blind,p=b.players[b.i];if(p)root.append(card('Rank this player now',p[0]+' · '+p[1]),row(...b.slots.map((x,i)=>B('#'+(i+1),()=>{b.slots[i]=p;b.i++;drawBlind()},'',!!x))));let board=card('Your rankings');b.slots.forEach((x,i)=>board.append(listRow('#'+(i+1),x?x[0]:'Unassigned')));root.append(board);if(!p){let expected=b.players.slice().sort((a,b)=>b[3]-a[3]);let score=Math.max(0,100-10*b.slots.reduce((a,x,i)=>a+Math.abs(expected.indexOf(x)-i),0));root.append(gameShare('Blind Player Rankings',b.sport+' · '+b.slots.map(x=>x[0]).join(' / '),score+'/100'),B('New round',()=>{blind=null;drawBlind()}))}
}
R['Blind Player Rankings']=drawBlind;
const connections={
 'Sports Connections':[
 [['NBA: Spurs champions',['Tim Duncan','Manu Ginóbili','Tony Parker','David Robinson']],['NFL: quarterbacks',['John Elway','Joe Montana','Dan Marino','Brett Favre']],['NBA: 1996 draft classmates',['Allen Iverson','Kobe Bryant','Ray Allen','Steve Nash']],['NFL: wide receivers',['Jerry Rice','Randy Moss','Calvin Johnson','Larry Fitzgerald']]],
 [['NBA: centers',['Hakeem Olajuwon','Shaquille O’Neal','Patrick Ewing','Kareem Abdul-Jabbar']],['NFL: running backs',['Barry Sanders','Walter Payton','Emmitt Smith','Jim Brown']],['NBA: 2003 draft classes',['LeBron James','Dwyane Wade','Chris Bosh','Carmelo Anthony']],['NFL: 2020 draft QBs',['Joe Burrow','Justin Herbert','Jalen Hurts','Jordan Love']]],
 [['NBA: Chicago Bulls 1990s title core',['Michael Jordan','Scottie Pippen','Dennis Rodman','Toni Kukoč']],['NFL: tight ends',['Rob Gronkowski','Tony Gonzalez','Shannon Sharpe','Antonio Gates']],['NBA: 2011 draft class',['Kyrie Irving','Klay Thompson','Kawhi Leonard','Jimmy Butler']],['NFL: defense greats',['Reggie White','Lawrence Taylor','Ray Lewis','Deion Sanders']]]
 ],
 'Cinema Connections':[
 [['Directed by Steven Spielberg',['Jaws','Jurassic Park','E.T. the Extra-Terrestrial','Close Encounters of the Third Kind']],['Directed by Christopher Nolan',['Inception','Interstellar','Dunkirk','The Prestige']],['Starring Tom Hanks',['Forrest Gump','Cast Away','Philadelphia','The Green Mile']],['Animated Pixar features',['Toy Story','Finding Nemo','Ratatouille','WALL-E']]],
 [['Directed by Alfred Hitchcock',['Psycho','Vertigo','Rear Window','North by Northwest']],['Directed by Martin Scorsese',['Goodfellas','Casino','The Departed','Raging Bull']],['Starring Harrison Ford',['Witness','Air Force One','The Fugitive','Blade Runner']],['Animated Disney features',['Aladdin','The Little Mermaid','Beauty and the Beast','The Lion King']]],
 [['Directed by James Cameron',['Titanic','Avatar','The Terminator','Aliens']],['Starring Denzel Washington',['Training Day','Remember the Titans','Inside Man','Man on Fire']],['Directed by Peter Jackson',['The Fellowship of the Ring','The Two Towers','The Return of the King','King Kong (2005)']],['Animated Pixar features',['Up','Inside Out','Coco','Cars']]]
 ]};
let conState={};
function drawConnections(mode){let bank=connections[mode];if(!conState[mode])conState[mode]={index:0,selected:[],solved:[],tries:4};const s=conState[mode],puzzle=bank[s.index%bank.length],remaining=puzzle.flatMap(([k,items],i)=>s.solved.includes(i)?[]:items);heading(mode,'Find four groups of four from sixteen names. Four incorrect guesses allowed. These are original factual-association puzzles, separate from the 250-question banks.');
 root.append(row(fact('Puzzle',s.index+1),fact('Groups',s.solved.length+'/4'),fact('Mistakes left',s.tries)));for(let i of s.solved)root.append(card(puzzle[i][0],puzzle[i][1].join(' · ')));
 if(s.tries>0&&remaining.length){let g=E('div','','choice-grid');for(const word of C.shuffle(remaining,mode+s.index))g.append(B(word,()=>{if(s.selected.includes(word))s.selected=s.selected.filter(x=>x!==word);else if(s.selected.length<4)s.selected.push(word);drawConnections(mode)},s.selected.includes(word)?'on':''));root.append(g,row(B('Submit group',()=>{let i=puzzle.findIndex(([,items])=>items.every(x=>s.selected.includes(x)));if(i>=0&&!s.solved.includes(i)){s.solved.push(i)}else s.tries--;s.selected=[];drawConnections(mode)},'primary',s.selected.length!==4),B('Clear',()=>{s.selected=[];drawConnections(mode)})))}
 else {if(s.tries===0&&remaining.length){root.append(msg('Out of guesses. See the remaining groups.'),...puzzle.filter((_,i)=>!s.solved.includes(i)).map(x=>card(x[0],x[1].join(' · '))))}root.append(gameShare(mode,s.solved.length+' groups solved',s.solved.length*25),B('Next puzzle',()=>{conState[mode]={index:s.index+1,selected:[],solved:[],tries:4};drawConnections(mode)}))}
}
R['Sports Connections']=()=>drawConnections('Sports Connections');R['Cinema Connections']=()=>drawConnections('Cinema Connections');
// Staff-published interactive cards share one secure ballot system.
const labels={'Predict the Season':['Prediction'],'Survivor Challenge':['Survivor'],'Agree or Disagree':['Agree/Disagree','Trivia Vote'],'Receipt Check':['Prediction'],'The Rotation Awards':['Awards'],'Interactive Magazine':['Article','Mailbag','Featured Challenge','Agree/Disagree','Trivia Vote'],'Player of the Week':['Player of Week'],'Movie Bracket Battles':['Movie Bracket'],'Oscar Predictor':['Prediction'],'Featured Challenge':['Featured Challenge','Article','Prediction']};
function cardsView(c,mode){let p=card(c.title,c.body||'');p.append(E('small',c.kind+' · '+(c.resolved?'Resolved':c.closed?'Closed':'Closes '+new Date(c.closes).toLocaleString())+(c.season?' · '+c.season:'')));
 if(c.link)p.append(row(A('Open linked article or challenge',c.link)));
 const total=Object.values(c.counts||{}).reduce((n,v)=>n+Number(v),0);let choices=c.choices||[];if(choices.length){for(let [i,x] of choices.entries()){let count=Number(c.counts?.[i]||0),line=listRow(x,(c.resolved?.includes(i)?'✓ Outcome · ':'')+count+' vote'+(count===1?'':'s'),(!c.closed&&!c.resolved&&c.vote==null&&mode!=='Receipt Check')?B('Choose',handle(async()=>{await api('vote',{id:c.id,choice:i});await open(current,false)},p)):null);p.append(line)}p.append(E('small',total+' votes'+(c.vote==null?'':' · Your pick: '+choices[c.vote])));if(c.resolved&&c.kind==='Prediction'&&c.vote!=null)p.append(msg(c.resolved.includes(c.vote)?'Correct! +100 prediction points':'Incorrect prediction · 0 points'));if(c.source)p.append(A('Verified outcome source',c.source))}
 return p
}
async function editorial(mode,v){const desc={
 'Predict the Season':'Vote on real season predictions, standings and award questions as staff publishes them. Correct resolved predictions add 100 points. The two initial championship ballots are live; further categories require official participants and staff resolution.',
 'Survivor Challenge':'Pick one team per published weekly round. You cannot reuse a team in the same season; once a verified round eliminates your pick your run ends. Staff creates each round before play and records the verified winning teams. No betting or prizes.',
 'Agree or Disagree':'Vote in staff-published interactive article questions. Nick’s genuine Hot Takes are also available in the existing Competition Center.',
 'Receipt Check':'Review real resolved predictions and source links. This screen never invents a forecast or says Nick predicted something he did not.',
 'The Rotation Awards':'Community awards ballots. Results are fan choices, not official league awards.',
 'Interactive Magazine':'Open official Rotation editions plus staff-published interactive articles, polls and challenge links. Copy a deep link from any Playbook feature to insert into a Substack article.',
 'Player of the Week':'Nick and staff publish a shortlist. Readers can vote and compare their favorite with Nick’s actual published selection.',
 'Movie Bracket Battles':'Vote in actual community film matchups or run your own local single-elimination tournament from the scene collection. Staff can close each public round and publish the next pairing.',
 'Oscar Predictor':'Staff can publish prediction ballots once official nominees and categories are known. Resolved picks earn 100 prediction points. Make a private preliminary list now; it is separate from official ballots.',
 'Featured Challenge':'A rotating daily featured activity and staff-featured article or challenge links. Your practice scores are separate from the ranked competition.'
 };heading(mode,desc[mode]);let h=await getRemote();if(v!==serial)return;let c=h.cards.filter(x=>labels[mode].includes(x.kind));if(mode==='Receipt Check')c=c.filter(x=>x.resolved);if(mode==='Oscar Predictor')c=c.filter(x=>/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Predict the Season')c=c.filter(x=>!/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Featured Challenge')c=c.filter(x=>x.featured);if(['Predict the Season','Oscar Predictor','Receipt Check'].includes(mode))root.append(row(fact('Verified prediction points',h.predictions)));
 if(mode==='Interactive Magazine')root.append(row(A('The Rotation editions','./football.html#magazines'),A('The Full Scope archive','https://thefullscope.substack.com/archive'),B('Copy playbook link',handle(()=>share(current)))));
 if(mode==='Agree or Disagree'||mode==='Receipt Check')root.append(A('Nick’s genuine Hot Takes and outcomes','./football.html?competition=Nick%E2%80%99s%20Hot%20Takes#home'));if(mode==='Receipt Check'&&h.nickReceipts?.length){let receipts=card('Nick’s resolved Hot Takes');h.nickReceipts.forEach(t=>receipts.append(listRow(t.title,t.sport+' · Outcome: '+t.outcome+' · '+t.body)));root.append(receipts)}
 if(mode==='Movie Bracket Battles')root.append(B('Start your personal movie bracket',()=>drawMovieBracket(),'primary'));
 if(mode==='Oscar Predictor'){let [l,x]=area('Private preliminary Oscar picks',S.oscars||'',1500);root.append(l,B('Save private draft',()=>{localSave('oscars',x.value);root.append(msg('Preliminary picks saved on this device.'))}))}
 if(mode==='Survivor Challenge')root.append(A('View live schedule and scores','./football.html#home'));
 if(mode==='Featured Challenge'){let v=dailyFeature();root.append(A('Today: '+v,href(v),'btn primary'))}
 if(!c.length)root.append(card('Awaiting editorial content',mode==='Receipt Check'?'Completed, verified predictions will appear here.':'This feature is ready for an administrator to publish the first round or article. Nothing has been fabricated.'));else root.append(grid(...c.map(x=>cardsView(x,mode))));
}
for(const mode of Object.keys(labels))R[mode]=v=>editorial(mode,v);
async function inboxView(mode,v){heading(mode,mode==='Feedback & Bug Reports'?'Send a private issue to the site administrators. Include a page name, steps and device/browser (not passwords, recovery keys or personal contact details).':'Submit a question or mailbag idea for Nick. Staff reviews it privately. You can opt in to being considered for editorial publication; private details should never be entered.');let [l,x]=input('Title',''),[b,y]=area('Details',''),[c,z]=check('Allow staff to feature this submission publicly after review',false);let [f,k]=choice('Type',['Feedback','Bug report'],'Feedback');if(mode==='Feedback & Bug Reports')root.append(f);
 put(root,l,b,mode==='Feedback & Bug Reports'?null:c,B('Submit privately',handle(async()=>{if(x.value.trim().length<3||y.value.trim().length<3)throw Error('Enter a title and details.');await api('submit_inbox',{kind:mode==='Feedback & Bug Reports'?k.value:mode,title:x.value.trim(),body:y.value.trim(),consent:mode==='Feedback & Bug Reports'?false:z.checked});root.append(msg('Sent to the administrator desk.'));x.value='';y.value='';z.checked=false}),'primary'));
 try{let entries=await api('my_inbox');if(v!==serial)return;let p=card('Your submission status','Visible only in this browser.');entries.forEach(x=>p.append(listRow(x.kind+' · '+x.title,x.status+(x.reply?' · '+x.reply:''))));if(!entries.length)p.append(E('p','No submissions yet.'));root.append(p)}catch(e){if(v===serial)root.append(msg('Submission history unavailable.',true))}
}
R['Ask Nick']=v=>inboxView('Ask Nick',v);R['Reader Mailbag']=v=>inboxView('Reader Mailbag',v);R['Feedback & Bug Reports']=v=>inboxView('Feedback & Bug Reports',v);
// END CREDIT TAKES — uses the existing original movie scene questions, never expands the trivia bank.
let scenes=null,sceneGenre='All';
function drawGuess(){heading('Guess the Movie','Identify the film from an original scene description. Reuses the 203 context clues already approved for Script Flip; no new copyrighted dialogue or quote records. Five questions per practice round.');const list=data.movies,genres=['All',...new Set(list.map(x=>x[3]))];if(!scenes){root.append(choice('Genre',genres,sceneGenre,v=>sceneGenre=v)[0],B('Start five film clues',()=>{let pool=list.filter(x=>sceneGenre==='All'||x[3]===sceneGenre);let qs=C.shuffle(pool,Date.now()).slice(0,5);scenes={questions:qs,i:0,score:0,answered:false};drawGuess()},'primary'));return}
 const g=scenes,q=g.questions[g.i];if(!q){root.append(row(fact('Final score',g.score),fact('Questions',g.questions.length)),gameShare('Guess the Movie','Original scene clues · '+g.questions.length+' questions',g.score+'/'+g.questions.length*100),B('Play again',()=>{scenes=null;drawGuess()}));return}
 const opts=C.shuffle([q[1],...C.shuffle([...new Map(list.filter(x=>x[1]!==q[1]).map(x=>[x[1],x])).values()],q[0]+g.i).slice(0,3).map(x=>x[1])],q[1]).filter((x,i,a)=>a.indexOf(x)===i);root.append(row(fact('Question',g.i+1+'/'+g.questions.length),fact('Score',g.score)),card('Name the film',q[0]));let board=stack(...opts.map(x=>B(x,()=>{if(g.answered)return;g.answered=x;if(x===q[1])g.score+=100;drawGuess()},g.answered&&x===q[1]?'on':'',!!g.answered)));root.append(board);if(g.answered){root.append(msg((g.answered===q[1]?'Correct!':'Answer: '+q[1])+' · '+q[2]),A('Film reference',q[5]),B('Next question',()=>{g.i++;g.answered=false;drawGuess()},'primary'))}
}
R['Guess the Movie']=async v=>{await getData();if(v===serial)drawGuess()};
let movieBracket=null,movieGenre='All';
async function drawMovieBracket(){await getData();if(current!=='Movie Bracket Battles')return;heading('Your Movie Bracket','Select your favorite film in each matchup. Eight-film, three-round local bracket. Community voting is separate.');let films=[...new Map(data.movies.map(x=>[x[1],x])).values()];let genres=['All',...new Set(films.map(x=>x[3]).filter(x=>films.filter(q=>q[3]===x).length>=8))];if(!movieBracket){root.append(choice('Genre',genres,movieGenre,x=>movieGenre=x)[0],B('Start bracket',()=>{const choices=C.shuffle(films.filter(x=>movieGenre==='All'||x[3]===movieGenre),Date.now()).slice(0,8).map(x=>x[1]);movieBracket=C.bracket(choices,'movie');drawMovieBracket()},'primary'));return}
 const b=movieBracket;if(!b.done){root.append(row(fact('Round',b.round),fact('Matchups left',b.remaining.length/2)),grid(...b.remaining.slice(0,2).map((x,i)=>put(card(x),B('Advance',()=>{C.bracketPick(b,i);drawMovieBracket()},'primary')))))}else root.append(card('Your champion',b.champion),gameShare('Movie Bracket Battles','My movie champion: '+b.champion,'Champion'),B('New bracket',()=>{movieBracket=null;drawMovieBracket()}));let hist=card('Tournament results');b.history.forEach(x=>hist.append(listRow('Round '+x.round,x.a+' vs '+x.b+' · '+x.win+' advanced')));root.append(hist,A('Community movie votes',href('Movie Bracket Battles')))
}
// Fantasy casting ideas from many film genres and eras. All ratings and credits are fixed, fictional game values.
const castGenreNames={
 "Action": [
  "Denzel Washington",
  "Keanu Reeves",
  "Michelle Yeoh",
  "Harrison Ford",
  "Samuel L. Jackson",
  "Charlize Theron",
  "Tom Cruise",
  "Jackie Chan",
  "Donnie Yen",
  "Jason Statham",
  "Idris Elba",
  "Emily Blunt",
  "Angela Bassett",
  "Linda Hamilton",
  "Sigourney Weaver",
  "Uma Thurman",
  "Arnold Schwarzenegger",
  "Sylvester Stallone",
  "Bruce Willis",
  "Sanaa Lathan",
  "Sofia Boutella",
  "Daniel Craig",
  "Maggie Q",
  "Iko Uwais",
  "Jet Li",
  "Gina Torres",
  "Michael B. Jordan",
  "Ana de Armas",
  "Rebecca Ferguson",
  "Liam Neeson",
  "Cynthia Erivo",
  "Dave Bautista",
  "Viggo Mortensen",
  "Kate Beckinsale",
  "John David Washington"
 ],
 "Adventure": [
  "Harrison Ford",
  "Michelle Yeoh",
  "Brendan Fraser",
  "Dwayne Johnson",
  "Margot Robbie",
  "Hugh Jackman",
  "Keira Knightley",
  "Orlando Bloom",
  "Zoe Saldaña",
  "Chris Pratt",
  "Karen Gillan",
  "Karen Allen",
  "Rachel Weisz",
  "Antonio Banderas",
  "Penélope Cruz",
  "Pierce Brosnan",
  "Lupita Nyong’o",
  "John Boyega",
  "Simu Liu",
  "Tom Holland",
  "Zendaya",
  "Jacob Elordi",
  "Mads Mikkelsen",
  "Jack Black",
  "Michelle Rodriguez",
  "Léa Seydoux",
  "Taron Egerton",
  "Christoph Waltz",
  "Alicia Vikander",
  "Andy Serkis"
 ],
 "Animation / Voice": [
  "Jack Black",
  "Awkwafina",
  "Stephanie Hsu",
  "John Cho",
  "Tom Hanks",
  "Tim Allen",
  "Eddie Murphy",
  "Cameron Diaz",
  "Mike Myers",
  "Antonio Banderas",
  "Kristen Bell",
  "Idina Menzel",
  "Dwayne Johnson",
  "Auliʻi Cravalho",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "John Leguizamo",
  "Gael García Bernal",
  "Anthony Gonzalez",
  "Ming-Na Wen",
  "Eartha Kitt",
  "Patrick Warburton",
  "Bill Hader",
  "Amy Poehler",
  "Phyllis Smith",
  "Maya Rudolph",
  "Ken Jeong",
  "Ben Schwartz",
  "Jenny Slate",
  "Mckenna Grace",
  "Will Arnett",
  "Hailee Steinfeld",
  "Shameik Moore",
  "Brian Tyree Henry",
  "James Hong",
  "Sandra Oh",
  "Kelly Marie Tran"
 ],
 "Biography": [
  "Viola Davis",
  "Daniel Day-Lewis",
  "Meryl Streep",
  "Jamie Foxx",
  "Rami Malek",
  "Austin Butler",
  "Taron Egerton",
  "Cillian Murphy",
  "Gary Oldman",
  "Natalie Portman",
  "Reese Witherspoon",
  "Joaquin Phoenix",
  "Andra Day",
  "Renée Zellweger",
  "Jennifer Hudson",
  "Jennifer Lawrence",
  "Halle Berry",
  "Will Smith",
  "Chadwick Boseman",
  "Colman Domingo",
  "Cynthia Erivo",
  "Kingsley Ben-Adir",
  "Demi Moore",
  "Kristen Stewart",
  "Nicole Kidman",
  "Christian Bale",
  "Michelle Williams",
  "Andrew Garfield",
  "Timothée Chalamet",
  "Carey Mulligan",
  "Jodie Foster"
 ],
 "Comedy": [
  "Jack Black",
  "Awkwafina",
  "Steve Carell",
  "Tina Fey",
  "Amy Poehler",
  "Will Ferrell",
  "Kristen Wiig",
  "Melissa McCarthy",
  "Maya Rudolph",
  "Eddie Murphy",
  "Jim Carrey",
  "Ben Stiller",
  "Adam Sandler",
  "Kevin Hart",
  "Seth Rogen",
  "Aubrey Plaza",
  "Emma Stone",
  "Ryan Reynolds",
  "Sandra Bullock",
  "Hugh Grant",
  "Paul Rudd",
  "Regina Hall",
  "Issa Rae",
  "Kenan Thompson",
  "Bobby Lee",
  "Ali Wong",
  "Constance Wu",
  "Bowen Yang",
  "Kumail Nanjiani",
  "Keke Palmer",
  "Zoe Chao",
  "Mindy Kaling",
  "Eugene Levy",
  "Catherine O’Hara",
  "Jemaine Clement",
  "Jason Segel",
  "Rachel McAdams",
  "Anna Faris",
  "Jennifer Coolidge"
 ],
 "Crime": [
  "Denzel Washington",
  "Robert De Niro",
  "Al Pacino",
  "Joe Pesci",
  "Harvey Keitel",
  "Viola Davis",
  "Michelle Pfeiffer",
  "Willem Dafoe",
  "Benicio del Toro",
  "Javier Bardem",
  "Tessa Thompson",
  "Idris Elba",
  "John Turturro",
  "Laura Dern",
  "Michael Shannon",
  "Oscar Isaac",
  "Mahershala Ali",
  "Bryan Cranston",
  "Forest Whitaker",
  "Lakeith Stanfield",
  "Zazie Beetz",
  "Jodie Comer",
  "Carrie Coon",
  "Rebecca Hall",
  "Rosamund Pike",
  "Chiwetel Ejiofor",
  "Guy Pearce",
  "Colin Farrell",
  "Jeff Bridges",
  "Julianne Moore",
  "Steve Buscemi",
  "Paul Giamatti",
  "Jon Bernthal"
 ],
 "Documentary / Docudrama": [
  "Morgan Freeman",
  "David Attenborough",
  "Sigourney Weaver",
  "Angela Bassett",
  "Liev Schreiber",
  "David Oyelowo",
  "Chiwetel Ejiofor",
  "Lupita Nyong’o",
  "Mahershala Ali",
  "Tom Hanks",
  "Cate Blanchett",
  "Meryl Streep",
  "Liam Neeson",
  "Benedict Cumberbatch",
  "Tilda Swinton",
  "Jeremy Irons",
  "Helen Mirren",
  "James Earl Jones",
  "Samuel L. Jackson",
  "Alec Baldwin",
  "Whoopi Goldberg",
  "Queen Latifah",
  "Oprah Winfrey",
  "Jeff Goldblum",
  "Forest Whitaker",
  "Edward Norton",
  "Kevin Costner",
  "Robert Redford",
  "Jane Fonda",
  "Julie Andrews",
  "Octavia Spencer",
  "Colman Domingo"
 ],
 "Drama": [
  "Meryl Streep",
  "Viola Davis",
  "Daniel Kaluuya",
  "Florence Pugh",
  "Regina King",
  "Tom Hanks",
  "Cate Blanchett",
  "Lupita Nyong’o",
  "Olivia Colman",
  "Anthony Hopkins",
  "Frances McDormand",
  "Saoirse Ronan",
  "Adam Driver",
  "Paul Mescal",
  "Jessie Buckley",
  "Greta Lee",
  "Teo Yoo",
  "Sterling K. Brown",
  "Taraji P. Henson",
  "Gabrielle Union",
  "Danai Gurira",
  "Uzo Aduba",
  "Brian Tyree Henry",
  "Danielle Deadwyler",
  "Aunjanue Ellis-Taylor",
  "Marianne Jean-Baptiste",
  "Kerry Washington",
  "Sally Hawkins",
  "Lesley Manville",
  "Mark Ruffalo",
  "Rachel Sennott",
  "Da’Vine Joy Randolph",
  "Sandra Hüller",
  "Isabelle Huppert",
  "Marion Cotillard",
  "Song Kang-ho",
  "Jeon Do-yeon",
  "Bae Doona",
  "Tony Leung Chiu-wai",
  "Gong Li",
  "Maggie Cheung",
  "Irrfan Khan",
  "Tabu",
  "Riz Ahmed"
 ],
 "Family": [
  "Dwayne Johnson",
  "Jack Black",
  "Tom Hanks",
  "Julie Andrews",
  "Emily Blunt",
  "Lin-Manuel Miranda",
  "Anne Hathaway",
  "Emma Thompson",
  "Mckenna Grace",
  "Iain Armitage",
  "Millie Bobby Brown",
  "Judy Greer",
  "Hugh Bonneville",
  "Ben Whishaw",
  "Sally Hawkins",
  "Jason Momoa",
  "Dylan O’Brien",
  "Rita Moreno",
  "Dolly Parton",
  "Steve Martin",
  "Martin Short",
  "Selena Gomez",
  "Dove Cameron",
  "Lucas Hedges",
  "Auliʻi Cravalho",
  "America Ferrera",
  "Kurt Russell",
  "Goldie Hawn",
  "John Krasinski",
  "Olivia Rodrigo",
  "Grace VanderWaal",
  "Yara Shahidi"
 ],
 "Fantasy": [
  "Cate Blanchett",
  "Ian McKellen",
  "Viggo Mortensen",
  "Elijah Wood",
  "Sean Astin",
  "Andy Serkis",
  "Orlando Bloom",
  "Liv Tyler",
  "Gal Gadot",
  "Chris Hemsworth",
  "Tilda Swinton",
  "Benedict Cumberbatch",
  "Benedict Wong",
  "Chiwetel Ejiofor",
  "Elizabeth Olsen",
  "Anya Taylor-Joy",
  "Daniel Radcliffe",
  "Emma Watson",
  "Rupert Grint",
  "Helena Bonham Carter",
  "Mads Mikkelsen",
  "Eddie Redmayne",
  "Jude Law",
  "Sophie Turner",
  "Kit Harington",
  "Lily James",
  "Elle Fanning",
  "Dev Patel",
  "Alicia Vikander",
  "Barry Keoghan",
  "Peter Dinklage",
  "Gwendoline Christie",
  "Nathalie Emmanuel"
 ],
 "Historical / Period": [
  "Denzel Washington",
  "Daniel Day-Lewis",
  "Gary Oldman",
  "Kate Winslet",
  "Keira Knightley",
  "Saoirse Ronan",
  "Timothée Chalamet",
  "Ralph Fiennes",
  "Sophie Okonedo",
  "Chiwetel Ejiofor",
  "Cynthia Erivo",
  "Lashana Lynch",
  "Lupita Nyong’o",
  "Angela Bassett",
  "Elizabeth Debicki",
  "Vanessa Kirby",
  "Josh O’Connor",
  "Claire Foy",
  "Matt Smith",
  "Jared Harris",
  "Brendan Gleeson",
  "Ciarán Hinds",
  "Paul Bettany",
  "Jeremy Irons",
  "Judi Dench",
  "Maggie Smith",
  "Helen Mirren",
  "Emily Watson",
  "Hayley Atwell",
  "Romola Garai",
  "James McAvoy",
  "Felicity Jones",
  "Jurnee Smollett"
 ],
 "Holiday": [
  "Will Ferrell",
  "Zooey Deschanel",
  "James Caan",
  "Tim Allen",
  "Cameron Diaz",
  "Kate Winslet",
  "Jude Law",
  "Jack Black",
  "Hugh Grant",
  "Emma Thompson",
  "Laura Linney",
  "Keira Knightley",
  "Colin Firth",
  "Liam Neeson",
  "Bill Nighy",
  "Chiwetel Ejiofor",
  "Thomas Brodie-Sangster",
  "Alan Rickman",
  "Macaulay Culkin",
  "Catherine O’Hara",
  "Joe Pesci",
  "Daniel Stern",
  "Kurt Russell",
  "Goldie Hawn",
  "Vanessa Hudgens",
  "Lindsay Lohan",
  "Lacey Chabert",
  "Candace Cameron Bure",
  "Tamera Mowry-Housley",
  "Brittany Snow",
  "Anna Kendrick",
  "Kristen Stewart",
  "Mackenzie Davis",
  "Dolly Parton",
  "Queen Latifah"
 ],
 "Horror": [
  "Jamie Lee Curtis",
  "Lupita Nyong’o",
  "Daniel Kaluuya",
  "Mia Goth",
  "Toni Collette",
  "Jenna Ortega",
  "Maika Monroe",
  "Anya Taylor-Joy",
  "Florence Pugh",
  "Vera Farmiga",
  "Patrick Wilson",
  "Taissa Farmiga",
  "Samara Weaving",
  "Sophie Thatcher",
  "Ella Purnell",
  "Isabelle Fuhrman",
  "Melissa Barrera",
  "Neve Campbell",
  "Courteney Cox",
  "David Arquette",
  "Bill Skarsgård",
  "Alexander Skarsgård",
  "Nicholas Hoult",
  "Ralph Ineson",
  "Willem Dafoe",
  "Kiersey Clemons",
  "Keke Palmer",
  "Steven Yeun",
  "Elisabeth Moss",
  "Rebecca Hall",
  "Jessica Chastain",
  "Natasha Lyonne",
  "Kodi Smit-McPhee",
  "Celia Weston"
 ],
 "Martial arts": [
  "Jackie Chan",
  "Jet Li",
  "Donnie Yen",
  "Michelle Yeoh",
  "Tony Jaa",
  "Iko Uwais",
  "Scott Adkins",
  "Michael Jai White",
  "Cynthia Rothrock",
  "Maggie Q",
  "Zhang Ziyi",
  "Chow Yun-fat",
  "Bruce Lee",
  "Sammo Hung",
  "Yuen Biao",
  "Bolo Yeung",
  "Gordon Liu",
  "Hiroyuki Sanada",
  "Sonny Chiba",
  "Tadanobu Asano",
  "Rina Sawayama",
  "Keanu Reeves",
  "Joe Taslim",
  "Yayan Ruhian",
  "Tiger Chen",
  "Lewis Tan",
  "Jessica Henwick",
  "Simu Liu",
  "Benedict Wong",
  "Kelly Hu",
  "Chin Han"
 ],
 "Musical": [
  "Hugh Jackman",
  "Anne Hathaway",
  "Cynthia Erivo",
  "Ariana Grande",
  "Jennifer Hudson",
  "Rita Moreno",
  "Rachel Zegler",
  "Anthony Ramos",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "Leslie Odom Jr.",
  "Daveed Diggs",
  "Renée Elise Goldsberry",
  "Sutton Foster",
  "Audra McDonald",
  "Idina Menzel",
  "Kristen Bell",
  "Emma Stone",
  "Ryan Gosling",
  "Nicole Kidman",
  "Ewan McGregor",
  "Meryl Streep",
  "Amanda Seyfried",
  "Queen Latifah",
  "Catherine Zeta-Jones",
  "Reneé Rapp",
  "Auliʻi Cravalho",
  "Janelle Monáe",
  "Donald Glover",
  "Beyoncé",
  "Lady Gaga",
  "Taron Egerton",
  "Jonathan Bailey",
  "Andrew Rannells"
 ],
 "Mystery": [
  "Daniel Craig",
  "Ana de Armas",
  "Janelle Monáe",
  "Kathryn Hahn",
  "Edward Norton",
  "Leslie Odom Jr.",
  "Kate Hudson",
  "Jessica Henwick",
  "Dave Bautista",
  "Toni Collette",
  "Jamie Lee Curtis",
  "Chris Evans",
  "Lakeith Stanfield",
  "Katherine Langford",
  "Joseph Gordon-Levitt",
  "Benoît Magimel",
  "Kenneth Branagh",
  "Michelle Pfeiffer",
  "Daisy Ridley",
  "Olivia Colman",
  "Kelly Reilly",
  "Tom Bateman",
  "Gal Gadot",
  "Emma Mackey",
  "Tina Fey",
  "Kyle MacLachlan",
  "Lily Collins",
  "Rachel Weisz",
  "Tilda Swinton",
  "Hong Chau"
 ],
 "Romance": [
  "Julia Roberts",
  "Hugh Grant",
  "Meg Ryan",
  "Tom Hanks",
  "Sandra Bullock",
  "Ryan Gosling",
  "Rachel McAdams",
  "Anne Hathaway",
  "Matthew McConaughey",
  "Jennifer Lopez",
  "George Clooney",
  "Drew Barrymore",
  "Adam Sandler",
  "Cameron Diaz",
  "Kate Hudson",
  "Matthew Macfadyen",
  "Colin Firth",
  "Keira Knightley",
  "Dev Patel",
  "Freida Pinto",
  "Constance Wu",
  "Henry Golding",
  "Gemma Chan",
  "Michelle Yeoh",
  "Park Seo-joon",
  "Son Ye-jin",
  "Gong Yoo",
  "Lily James",
  "Sam Claflin",
  "Saoirse Ronan",
  "Sabrina Carpenter",
  "Sydney Sweeney",
  "Glen Powell",
  "Zoey Deutch",
  "Nicholas Galitzine",
  "Camila Mendes",
  "Lana Condor",
  "Noah Centineo"
 ],
 "Science fiction": [
  "Sigourney Weaver",
  "Keanu Reeves",
  "Laurence Fishburne",
  "Carrie-Anne Moss",
  "Harrison Ford",
  "Mark Hamill",
  "Carrie Fisher",
  "Daisy Ridley",
  "John Boyega",
  "Oscar Isaac",
  "Adam Driver",
  "Lupita Nyong’o",
  "Natalie Portman",
  "Ewan McGregor",
  "Hayden Christensen",
  "Pedro Pascal",
  "Gina Carano",
  "Diego Luna",
  "Felicity Jones",
  "Zoe Saldaña",
  "Chris Pine",
  "Zachary Quinto",
  "Karl Urban",
  "Simon Pegg",
  "Rebecca Ferguson",
  "Timothée Chalamet",
  "Zendaya",
  "Jason Momoa",
  "Josh Brolin",
  "Stellan Skarsgård",
  "Javier Bardem",
  "Emily Blunt",
  "John Krasinski",
  "Amy Adams",
  "Jeremy Renner",
  "Tessa Thompson",
  "Ryan Gosling",
  "Mackenzie Davis"
 ],
 "Sports": [
  "Michael B. Jordan",
  "Sylvester Stallone",
  "Tessa Thompson",
  "Denzel Washington",
  "Will Smith",
  "Halle Berry",
  "Jamie Foxx",
  "Sandra Bullock",
  "Brad Pitt",
  "Jonah Hill",
  "Philip Seymour Hoffman",
  "Kevin Costner",
  "Dennis Quaid",
  "Kurt Russell",
  "Woody Harrelson",
  "Wesley Snipes",
  "Omar Epps",
  "Sanaa Lathan",
  "Gabrielle Union",
  "Jonathan Majors",
  "Wood Harris",
  "Taraji P. Henson",
  "Alfre Woodard",
  "Chris Rock",
  "Mike Epps",
  "Rudy Pankow",
  "Adam Sandler",
  "Queen Latifah",
  "Ben Affleck",
  "Matt Damon",
  "Christian Bale",
  "Jodie Comer",
  "Zendaya",
  "Josh O’Connor",
  "Mike Faist",
  "Chadwick Boseman",
  "Jesse Plemons"
 ],
 "Superhero": [
  "Robert Downey Jr.",
  "Chris Evans",
  "Chris Hemsworth",
  "Scarlett Johansson",
  "Mark Ruffalo",
  "Jeremy Renner",
  "Tom Holland",
  "Zendaya",
  "Andrew Garfield",
  "Tobey Maguire",
  "Emma Stone",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Paul Bettany",
  "Anthony Mackie",
  "Sebastian Stan",
  "Chadwick Boseman",
  "Letitia Wright",
  "Danai Gurira",
  "Lupita Nyong’o",
  "Brie Larson",
  "Iman Vellani",
  "Teyonah Parris",
  "Simu Liu",
  "Awkwafina",
  "Don Cheadle",
  "Samuel L. Jackson",
  "Hugh Jackman",
  "Ryan Reynolds",
  "Patrick Stewart",
  "Ian McKellen",
  "James McAvoy",
  "Michael Fassbender",
  "Jennifer Lawrence",
  "Gal Gadot",
  "Jason Momoa",
  "Henry Cavill",
  "Christian Bale",
  "Ben Affleck",
  "Robert Pattinson",
  "Zoë Kravitz",
  "Michael Keaton"
 ],
 "Thriller": [
  "Rosamund Pike",
  "Ben Affleck",
  "Jake Gyllenhaal",
  "Rebecca Ferguson",
  "Hugh Jackman",
  "Emily Blunt",
  "Jodie Foster",
  "Anthony Hopkins",
  "Julianne Moore",
  "Nicolas Cage",
  "John Travolta",
  "Uma Thurman",
  "Al Pacino",
  "Colin Farrell",
  "Nicole Kidman",
  "Jessica Chastain",
  "Halle Berry",
  "Diane Kruger",
  "Denzel Washington",
  "Ethan Hawke",
  "Rami Malek",
  "Mahershala Ali",
  "Sophie Turner",
  "Jeremy Strong",
  "Jeremy Allen White",
  "Sarah Paulson",
  "Paul Dano",
  "Jesse Plemons",
  "Javier Bardem",
  "Sterling K. Brown",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Elizabeth Debicki",
  "Aaron Taylor-Johnson",
  "Riley Keough",
  "Margaret Qualley"
 ],
 "War": [
  "Tom Hanks",
  "Matt Damon",
  "Tom Hardy",
  "Cillian Murphy",
  "Kenneth Branagh",
  "Mark Rylance",
  "Fionn Whitehead",
  "Jack Lowden",
  "George MacKay",
  "Dean-Charles Chapman",
  "Andrew Scott",
  "Benedict Cumberbatch",
  "Brad Pitt",
  "Michael Fassbender",
  "Diane Kruger",
  "Mélanie Laurent",
  "Christoph Waltz",
  "Daniel Brühl",
  "August Diehl",
  "Alicia Vikander",
  "Kit Harington",
  "Vera Farmiga",
  "Saoirse Ronan",
  "Carey Mulligan",
  "Vicky Krieps",
  "Noomi Rapace",
  "David Oyelowo",
  "Idris Elba",
  "Derek Luke",
  "Cuba Gooding Jr.",
  "Terrence Howard"
 ],
 "Western": [
  "Clint Eastwood",
  "John Wayne",
  "Kurt Russell",
  "Kevin Costner",
  "Sam Elliott",
  "Jeff Bridges",
  "Josh Brolin",
  "Hailee Steinfeld",
  "Robert Duvall",
  "Tommy Lee Jones",
  "Gene Hackman",
  "Sharon Stone",
  "Russell Crowe",
  "Christian Bale",
  "Wes Studi",
  "Graham Greene",
  "Lily Gladstone",
  "Leonardo DiCaprio",
  "Robert De Niro",
  "Jesse Plemons",
  "Kirsten Dunst",
  "Regina King",
  "Jonathan Majors",
  "Idris Elba",
  "Zazie Beetz",
  "Lakeith Stanfield",
  "Delroy Lindo",
  "Michael K. Williams",
  "Danny Glover",
  "Tim McGraw",
  "Faith Hill",
  "Ali Larter",
  "Cole Hauser",
  "Kelly Reilly",
  "Harrison Ford",
  "Helen Mirren"
 ]
};
const originalCastValues=new Map([["Denzel Washington",5,98],["Meryl Streep",5,99],["Tom Hanks",5,97],["Viola Davis",5,98],["Harrison Ford",4,94],["Michelle Yeoh",4,96],["Samuel L. Jackson",4,95],["Cate Blanchett",4,95],["Keanu Reeves",3,91],["Lupita Nyong’o",3,92],["John Boyega",2,85],["Florence Pugh",3,92],["Oscar Isaac",3,91],["Regina King",3,93],["Daniel Kaluuya",3,91],["Ana de Armas",2,86],["Pedro Pascal",3,90],["Awkwafina",2,84],["Dev Patel",2,88],["Brendan Fraser",2,88],["Jamie Lee Curtis",2,89],["Jack Black",1,84],["Stephanie Hsu",1,83],["Simu Liu",1,83],["John Cho",1,84]].map(a=>[a[0],a]));
const castPerformers=[...new Set([...Object.values(castGenreNames).flat(),...originalCastValues.keys()])].map(name=>{
 const h=C.hash(name);return originalCastValues.get(name)||[name,1+(h>>>0)%5,82+((h>>>3)%18)]});
const castByName=new Map(castPerformers.map(a=>[a[0],a])),CAST_BOARD_KEY='scopeDreamCastBoardsV2',CAST_SIZE=30;
let casting={},genre='Adventure',castBoard=[],castSearch='',lastCastBoards={};
try{const raw=JSON.parse(localStorage.getItem(CAST_BOARD_KEY)||'{}');for(const k of Object.keys(castGenreNames))if(Array.isArray(raw?.[k]))lastCastBoards[k]=raw[k].filter(n=>castByName.has(n)).slice(0,CAST_SIZE)}catch{}
function castShuffle(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function castDraw(g,previous=[],random=Math.random){
 const preferred=new Set(castGenreNames[g]||[]),old=new Set(previous),picked=[],used=new Set();
 // Sample inexpensive choices first so four roles always fit the 15-credit budget.
 const order=a=>[...castShuffle(a.filter(p=>!old.has(p[0])),random),...castShuffle(a.filter(p=>old.has(p[0])),random)];
 const take=(pool,n)=>{let c=0;for(const p of order(pool)){if(used.has(p[0]))continue;picked.push(p);used.add(p[0]);if(++c>=n)break}};
 const matching=castPerformers.filter(p=>preferred.has(p[0])),cross=castPerformers.filter(p=>!preferred.has(p[0]));
 take(matching.filter(p=>p[1]<=3),4);take(matching,20-picked.length);take(cross,CAST_SIZE-picked.length);
 if(picked.length<CAST_SIZE)take(castPerformers,CAST_SIZE-picked.length);
 return castShuffle(picked,random);
}
function refreshCastBoard(){castBoard=castDraw(genre,lastCastBoards[genre]||[]);lastCastBoards[genre]=castBoard.map(a=>a[0]);try{localStorage.setItem(CAST_BOARD_KEY,JSON.stringify(lastCastBoards))}catch{}castSearch=''}
const castFold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’']/g,'');
function renderDreamCast(){
 heading('Build Your Dream Cast','Create a fictional movie ensemble with 15 game credits across four role archetypes. Each visit brings a fresh audition shortlist; search every performer across all eras. Credits, scores and genre suggestions are fictional game mechanics, not actual pay, availability or endorsements.');
 const roles=['Lead','Co-lead','Rival','Supporting role'],chosen=Object.values(casting),cost=chosen.reduce((a,b)=>a+b[1],0);
 root.append(row(choice('Your movie genre',Object.keys(castGenreNames),genre,x=>{genre=x;refreshCastBoard();renderDreamCast()})[0],B('Shuffle casting choices',()=>{refreshCastBoard();renderDreamCast()},'primary')),row(fact('Credits left','$'+(15-cost)),fact('Roles filled',chosen.length+'/4'),fact('Casting pool',castPerformers.length+' performers')));
 const [searchLabel,search]=input('Search all actors and actresses',castSearch,'search',100),status=E('p','','muted');status.setAttribute('role','status');root.append(searchLabel,status);
 const board=E('div','','grid'),controls=[];
 const redrawOptions=()=>{
  const term=castFold(castSearch.trim()),pool=term?castPerformers.filter(a=>castFold(a[0]).includes(term)):castBoard;
  status.textContent=term?pool.length+' matching performers. Current selections stay in your cast.':castBoard.length+' fresh audition choices · genre picks and crossover performers. Search all '+castPerformers.length+' performers or shuffle again.';
  for(const [role,x] of controls){
   const selected=casting[role],available=pool.filter(a=>!chosen.some(y=>y[0]===a[0])||selected?.[0]===a[0]);if(selected&&!available.some(a=>a[0]===selected[0]))available.unshift(selected);
   const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
   x.replaceChildren(option('','Choose performer'),...available.map(a=>option(a[0],a[0]+' · $'+a[1])));x.value=selected?.[0]||'';
  }
 };
 roles.forEach(role=>{const p=card(role);let [l,x]=choice('Cast '+role,[['','Choose performer']],casting[role]?.[0]||'',v=>{
  if(v===''){delete casting[role];renderDreamCast();return}const a=castByName.get(v);if(!a||Object.entries(casting).some(([k,b])=>k!==role&&b[0]===v)){root.append(msg('Choose a different performer for each role.',true));x.value=casting[role]?.[0]||'';return}
  const after=cost-(casting[role]?.[1]||0)+a[1];if(after>15){root.append(msg('Cast budget exceeded.',true));x.value=casting[role]?.[0]||'';return}casting[role]=a;renderDreamCast();
 });controls.push([role,x]);p.append(l);board.append(p)});
 root.append(board);search.oninput=()=>{castSearch=search.value;redrawOptions()};redrawOptions();
 if(chosen.length===4)root.append(gameShare('Build Your Dream Cast',genre+' film · '+chosen.map(x=>x[0]).join(', '),C.round(chosen.reduce((a,b)=>a+b[2],0)/4)));
 root.append(B('Clear cast',()=>{casting={};renderDreamCast()}));
}
R['Build Your Dream Cast']=()=>{refreshCastBoard();renderDreamCast()};
window.addEventListener?.('pageshow',e=>{if(e.persisted&&current==='Build Your Dream Cast'){refreshCastBoard();renderDreamCast()}});
let filmQuery='',movieFilter='All films';
R['Movie Rankings']=async v=>{heading('Movie Rankings','Rate real films from the existing scene collection anonymously, maintain a private watchlist on this device, and see actual community averages. No ratings are fabricated.');await getData();let rs=await api('ratings');if(v!==serial)return;let films=[...new Map(data.movies.map(x=>[x[1],x])).values()].sort((a,b)=>a[1].localeCompare(b[1])),rated=new Map(rs.community.map(q=>[q.film,q]));S.watch??=[];const [l,x]=input('Find a film',filmQuery,'search');const [t]=choice('Filter',['All films','My watchlist','My ratings','Community ranked'],movieFilter,y=>{movieFilter=y;draw()});let list=E('div','','stack');function draw(){let q=x.value.toLowerCase();let entries=films.filter(p=>p[1].toLowerCase().includes(q)&&(movieFilter==='All films'||movieFilter==='My watchlist'&&S.watch.includes(p[1])||movieFilter==='My ratings'&&rs.mine[p[1]]||movieFilter==='Community ranked'&&rated.has(p[1])));if(movieFilter==='Community ranked')entries.sort((a,b)=>rated.get(b[1]).stars-rated.get(a[1]).stars||rated.get(b[1]).count-rated.get(a[1]).count);list.replaceChildren(E('p',entries.length+' films · first 40 displayed','muted'));entries.slice(0,40).forEach(p=>{let c=card(p[1]+' ('+p[2]+')',p[3]+' · '+(rated.has(p[1])?'Community '+rated.get(p[1]).stars+'/5 ('+rated.get(p[1]).count+' ratings)':'No community ratings yet'));let [l2,z]=choice('Your rating',[['','Unrated'],...Array.from({length:5},(_,i)=>[String(i+1),i+1+' stars'])],rs.mine[p[1]]||'');c.append(row(l2,B('Save rating',handle(async()=>{if(!z.value)throw Error('Choose 1–5 stars.');await api('rate',{film:p[1],stars:+z.value});rs=await api('ratings');rated=new Map(rs.community.map(q=>[q.film,q]));draw()},c)),B(S.watch.includes(p[1])?'Remove from watchlist':'Add to watchlist',()=>{S.watch=S.watch.includes(p[1])?S.watch.filter(x=>x!==p[1]):[...S.watch,p[1]];save();draw()})),A('Film reference',p[5]));list.append(c)});if(!entries.length)list.append(msg('No films match.'))}x.oninput=()=>{filmQuery=x.value;draw()};root.append(row(l,t),list);draw()};
// MEMBER TOOLS — explicit privacy settings, real ranked stats and selected news.
let profileCache;
R['Public Profiles']=async v=>{heading('Public Member Profiles','Create a nickname only. Public visibility is off until you opt in; the directory uses actual ranked challenge points and the same public GM code as Competition Center. Never enter a real name, contact information or private recovery key. A profile belongs to this browser’s code.');await getData();const h=await getRemote(),dir=await api('directory');if(v!==serial)return;const p=h.profile||{alias:'',nba:'',nfl:'',visible:false};profileCache=p;const [a,x]=input('Nickname',p.alias,'text',32),[b,y]=choice('Favorite basketball team',teamOpts('NBA',true),p.nba),[c,z]=choice('Favorite football team',teamOpts('NFL',true),p.nfl),[l,vis]=check('Opt in to public directory and friend requests',p.visible);const invite=new URLSearchParams(location.search).get('ref')||'';let [f,ref]=input('Referral public GM code (optional, only first profile)',invite,'text',12);root.append(row(fact('Your public GM code',h.code),fact('Ranked points',h.score),fact('Ranked entries',h.entries),fact('Monthly points',h.monthPoints||0)),row(a,b,c),l,!h.profile?f:E('p','Referral is fixed when a profile is created.','muted'),B('Save profile',handle(async()=>{await api('save_profile',{alias:x.value,visible:vis.checked,nba:y.value,nfl:z.value,referral:ref.value.trim().toLowerCase()});await open(current,false)}),'primary'),A('Personalized news',href('Personalized News')));
 let panel=card('Public ranked directory','Up to 100 opted-in members. Private profiles never appear.');dir.players.forEach((q,i)=>panel.append(put(E('div','','rankrow'),E('b',i+1),put(E('div'),E('b',q.alias),E('small','GM '+q.code+(q.nba?' · '+q.nba:'')+(q.nfl?' · '+q.nfl:''))),E('b',q.points+' pts'))));if(!dir.players.length)panel.append(E('p','No public profiles yet.'));root.append(panel)
};
R['Friends & Challenges']=async v=>{heading('Friends & Private Challenges','Opt into a public nickname and exchange only public GM codes. Friend requests require acceptance. Compare the same ranked dates with the existing head-to-head challenge; no private messages or recovery keys are exposed.');const h=await getRemote(),d=await api('directory');if(v!==serial)return;root.append(row(fact('Your public code',h.code),A('Set public profile',href('Public Profiles'))));let [l,x]=input('Friend’s public GM code','','text',12);root.append(row(l,B('Send request',handle(async()=>{await api('friend_request',{code:x.value.trim().toLowerCase()});await open(current,false)}),'primary')));let p=card('Friends and requests');for(let f of d.friends){let panel=card(f.alias,'GM '+f.code+' · '+(f.accepted?'Friends':f.incoming?'Incoming request':'Request sent'));let links=row();if(f.accepted)links.append(A('Compare ranked scores','./football.html?competition=Head%20to%20Head&opponent='+encodeURIComponent(f.code)+'#home'),B('Copy challenge link',handle(()=>copy(new URL('./football.html?competition=Head%20to%20Head&opponent='+h.code+'#home',location.href).href))));else if(f.incoming)links.append(B('Accept',handle(async()=>{await api('friend_accept',{code:f.code});await open(current,false)}),'primary'));links.append(B(f.accepted?'Remove friend':'Decline / cancel',handle(async()=>{await api('friend_remove',{code:f.code});await open(current,false)})));panel.append(links);p.append(panel)}if(!d.friends.length)p.append(E('p','No friend requests yet.'));root.append(p)
};
R['Referral Competition']=async v=>{heading('Referral Competition','Opt in to your public profile, share your referral link and invite new Playbook members. One referring code is recorded only when a new browser profile is first created. Counts reflect profiles, not verified people or paid Substack subscribers; no prizes.');const h=await getRemote();if(v!==serial)return;let invite=new URL(href('Public Profiles',{ref:h.code}),location.href).href;root.append(row(fact('Your referrals',h.profile?.referrals||0),fact('Your public code',h.code)),h.profile?.visible?row(B('Copy referral link',handle(()=>copy(invite)),'primary'),B('Share invitation',handle(()=>share('Public Profiles',{ref:h.code})))):A('Opt into public profile first',href('Public Profiles')));
 let p=card('Referral standings');h.referralRanks.forEach((q,i)=>p.append(put(E('div','','rankrow'),E('b',i+1),E('span',q.alias),E('b',q.referrals))));if(!h.referralRanks.length)p.append(E('p','No referrals yet.'));root.append(p,A('Subscribe to The Full Scope separately','https://thefullscope.substack.com/subscribe'))
};
R['Personalized News']=async v=>{heading('Personalized Team News','Choose favorite teams. The news filter fetches currently available ESPN headlines, selects team-tagged or matching headlines and links to official team pages. An unavailable feed never becomes fabricated news.');await getData();let h;try{h=await getRemote()}catch{h={profile:null}}if(v!==serial)return;let fav=S.favorites||{nba:h.profile?.nba||'',nfl:h.profile?.nfl||''};let [a,x]=choice('Favorite NBA team',teamOpts('NBA',true),fav.nba),[b,y]=choice('Favorite NFL team',teamOpts('NFL',true),fav.nfl);root.append(row(a,b),B('Save preferences and refresh',()=>{localSave('favorites',{nba:x.value,nfl:y.value});open(current,false)},'primary'),A('Edit member profile',href('Public Profiles')));
 let feeds=E('div','','grid');root.append(feeds);for(let sp of ['NBA','NFL']){let k=fav[sp.toLowerCase()],t=data[sp].teams[k],p=card(t?.name||sp,(t?'Team feed · ':'League feed · ')+'ESPN headlines');feeds.append(p);if(t)p.append(A('Official team page',t.link));let loading=E('p','Fetching headlines…');p.append(loading);try{const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+(sp==='NBA'?'basketball/nba':'football/nfl')+'/news?limit=35',{signal:AbortSignal.timeout(10000),credentials:'omit'});if(!res.ok)throw Error();let j=await res.json(),a=j.articles||[];let words=t?t.name.toLowerCase().split(' '):[],nick=words.at(-1);let matches=t?a.filter(q=>JSON.stringify(q.categories||[]).toLowerCase().includes(t.name.toLowerCase())||String(q.headline||'').toLowerCase().includes(nick)):a;loading.remove();if(!matches.length){p.append(E('p','No matching team headlines in this feed today.'));if(t)p.append(A('Browse all '+sp+' news','https://www.espn.com/'+sp.toLowerCase()+'/'))}for(let q of matches.slice(0,10)){let url=q.links?.web?.href;if(q.headline&&url)p.append(A(q.headline,url,'btn'))}}catch{loading.textContent='Live feed is temporarily unavailable. Use the official team or league links.';p.append(A('League news','https://www.espn.com/'+sp.toLowerCase()+'/'))}}
};
function reportDay(now=new Date()){return now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}
function reportShift(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function reportRange(now=new Date()){const today=reportDay(now),weekday=new Date(today+'T12:00:00Z').getUTCDay(),start=reportShift(today,-((weekday+6)%7));return {start,end:today}}
function reportEntries(s,range){return (Array.isArray(s?.activity)?s.activity:[]).filter(x=>typeof x?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.date>=range.start&&x.date<=range.end).slice(0,10)}
function reportNumber(n){return typeof n==='number'&&Number.isFinite(n)?String(n):'Unavailable'}
function reportText(h,s,includeLocal=false,now=new Date()){const range=reportRange(now),entries=reportEntries(s,range);return ['THE FULL SCOPE · WEEKLY GM REPORT CARD','Week to date (Eastern): '+range.start+' through '+range.end,'Ranked challenge points this calendar week: '+reportNumber(h?.weekly),'All-time ranked points: '+reportNumber(h?.score),'Ranked entries: '+reportNumber(h?.entries),'Verified prediction points: '+reportNumber(h?.predictions),...(includeLocal?['Local Playbook highlights (self-reported):',...entries.map(x=>String(x.date)+' · '+String(x.title||'Activity').replace(/[\r\n]/g,' ').slice(0,100)+' · '+String(x.score??'').replace(/[\r\n]/g,' ').slice(0,30)),...(!entries.length?['No local activity recorded this week.']:[])]:[]),'https://therotationnba.github.io/draft/'].join('\n')}
function weeklyGMReminder(time,now=new Date()){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(+now))throw Error('Choose a valid reminder time.');const date=new Date(now),weekday=date.getDay(),[hour,minute]=time.split(':').map(Number);date.setDate(date.getDate()+((7-weekday)%7));date.setHours(hour,minute,0,0);if(date<=now)date.setDate(date.getDate()+7);const start=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('')+'T'+time.replace(':','')+'00',stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Full Scope//Weekly GM Report Card//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:weekly-gm-report-card@therotationnba.github.io','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY=SU','SUMMARY:Review your Full Scope weekly GM report','DESCRIPTION:Open Weekly Performance and review your ranked points.','URL:https://therotationnba.github.io/draft/playbook.html?view=Weekly%20Performance','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Review your weekly GM report','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
R['Weekly Performance']=async v=>{heading('Weekly Performance · GM Report Card','Review your actual ranked week and choose what to share. Automated email is not enabled: there is no connected transactional mailing provider or verified subscriber-consent service. No email address is collected.');let h=null;if(/^[0-9a-f]{64}$/.test(tokenIfSaved())){try{h=await getRemote()}catch{}}if(v!==serial)return;const range=reportRange(),entries=reportEntries(S,range);root.append(E('p','Week to date (Eastern): '+range.start+' through '+range.end,'muted'),row(fact('Week points',reportNumber(h?.weekly)),fact('All-time points',reportNumber(h?.score)),fact('Prediction points',reportNumber(h?.predictions))),...(!h?[msg('Ranked points unavailable. Join a ranked competition or retry online. Local report tools still work.')]:[]),...entries.map(x=>listRow(x.title,x.date+' · '+x.score+' · '+x.detail)));let [inc,include]=check('Include local Playbook activity in shared report',false),[l,x]=area('Private report preview','',6000);x.readOnly=true;const update=()=>{x.value=reportText(h,S,include.checked)};include.onchange=update;update();root.append(inc,l,row(B('Copy weekly report',handle(()=>copy(x.value)),'primary'),B('Prepare email in your mail app',()=>{location.href='mailto:?subject='+encodeURIComponent('My Full Scope weekly GM report card')+'&body='+encodeURIComponent(x.value)}),B('Download report',()=>download(new Blob([x.value],{type:'text/plain'}),'full-scope-weekly-report.txt'))));let [reminderLabel,time]=input('Weekly reminder time (your local time)','20:00','time');let status=msg('Optional calendar reminder. Import the file to activate; cancel or edit it in your calendar. No background email or push is sent by The Full Scope.');root.append(card('Weekly reminder','A Sunday evening calendar reminder can prompt you to review or share your report before the next ranked week.'),reminderLabel,B('Download weekly calendar reminder',handle(()=>{download(new Blob([weeklyGMReminder(time.value)],{type:'text/calendar;charset=utf-8'}),'full-scope-weekly-report.ics');status.textContent='Reminder file downloaded. Import it into your calendar.'})),status,A('Manage followed-team and player alerts','./sports-center.html?view=my'))};
function tokenIfSaved(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
function download(blob,name){const a=E('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function drawGraphic(canvas,title,detail,score){const ctx=canvas.getContext('2d');canvas.width=1200;canvas.height=630;const gradient=ctx.createLinearGradient(0,0,1200,630);gradient.addColorStop(0,'#0b3743');gradient.addColorStop(.55,'#112139');gradient.addColorStop(1,'#63234c');ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,630);ctx.strokeStyle='#80f6d9';ctx.lineWidth=6;ctx.strokeRect(28,28,1144,574);ctx.fillStyle='#83f8dd';ctx.font='800 32px system-ui';ctx.fillText('THE FULL SCOPE  •  PLAYBOOK',65,95);ctx.fillStyle='#ffb27e';ctx.font='900 105px system-ui';ctx.fillText(String(score||'GM').slice(0,16),65,240);ctx.fillStyle='#fff';ctx.font='800 48px system-ui';ctx.fillText(title.slice(0,40),65,315);ctx.font='27px system-ui';let lines=[],line='';for(let w of String(detail).split(/\s+/)){if(ctx.measureText((line+' '+w).trim()).width>1040){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line);lines.slice(0,5).forEach((s,i)=>ctx.fillText(s,65,370+i*40));ctx.fillStyle='#a9d9e0';ctx.font='22px system-ui';ctx.fillText('therotationnba.github.io/draft  •  '+day()+'  •  Local results are self-reported',65,570)}
R['Shareable Graphics']=async v=>{heading('Shareable Results Graphics','Generate a branded PNG from your actual last local Playbook result or verified ranked points. Practice/entertainment results are marked self-reported. The site does not upload your graphic automatically.');let h;try{h=await getRemote()}catch{h=null}if(v!==serial)return;let entries=[...(S.activity||[]).slice(0,10),...(h?[{title:'Ranked Challenge',detail:h.entries+' completed entries · all-time server total',score:h.score+' pts'},{title:'Full Scope Championship',detail:'Server-verified monthly total · current competition month',score:(h.monthPoints||0)+' pts'}]:[])];if(!entries.length){root.append(card('No result to share yet','Complete a Playbook challenge or play the ranked Daily Challenge.'),A('Daily challenge','./football.html?competition=Daily%20Challenge#home'));return}let c=E('canvas');c.setAttribute('aria-label','Share graphic preview');let [l,x]=choice('Result',entries.map((q,i)=>[String(i),q.title]),'0',i=>{let q=entries[+i];drawGraphic(c,q.title,q.detail,q.score)});let q=entries[0];drawGraphic(c,q.title,q.detail,q.score);root.append(l,c,row(B('Save PNG',()=>c.toBlob(blob=>blob&&download(blob,'full-scope-result.png'),'image/png'),'primary'),B('Copy site link',handle(()=>copy(new URL('./football.html#home',location.href).href)))))
};
const featureList=['Historical Redraft','Start, Bench, Cut','Guess the Movie','Sports Connections','$15 Dream Team','Trade Deadline Frenzy','Blind Player Rankings'];
function dailyFeature(){return featureList[Math.floor(Date.parse(day())/86400000)%featureList.length]}
feature.append(A('Featured today: '+dailyFeature(),href(dailyFeature())),A('Ranked daily challenge','./football.html?competition=Daily%20Challenge#home'));
initDiscovery();
let initial=new URLSearchParams(location.search).get('view')||'Franchise Takeover';if(!views.includes(initial))initial=views[0];open(initial,false);
window.scopePlaybookViews=views;
})();
+p[2]+' · rating '+p[3],B('Remove',()=>{linePicks=linePicks.filter(x=>x!==p);drawLineup(mode)})));
 let cards=card('Available legends');cards.classList.add('scroll-list');for(const p of (greatest?linePool.rows:C.legends[lineSport])){let can=!linePicks.some(x=>x[0]===p[0])&&m.cost+p[2]<=limit&&(m.counts[p[1]]||0)<C.roles[lineSport][p[1]];cards.append(listRow(p[0]+' · '+p[1],'R['Greatest Team Ever']=()=>drawLineup('Greatest Team Ever');R['$15 Dream Team']=()=>drawLineup('$15 Dream Team');
R['GM Report Card']=()=>{heading('GM Report Card','Your saved Playbook franchise, deadline and activity. Grades are from our stated entertainment models, not official team evaluations.');if(S.takeover){let s=S.takeover;root.append(summary(s),...s.history.map(r=>listRow(String(r.season),r.wins+'–'+r.losses+' · '+r.grade+' · '+(r.title?'Title':r.rounds+' playoff rounds'))),A('Resume Franchise Takeover',href('Franchise Takeover')))}else root.append(card('No franchise yet','Start a career and the report card will appear.'),A('Start Franchise Takeover',href('Franchise Takeover')));if(S.frenzy)root.append(card('Trade Deadline',C.stats(S.frenzy.s).quality+' contract-value proxy'));root.append(A('NBA trade and draft grades','./?sport=basketball#trade'),A('NFL trade and draft grades','./football.html#trade'),A('See ranked competition dashboard','./football.html?competition=My%20Dashboard#home'))};
// FAN ARENA — ranked server tournaments, opinion votes and original puzzles.
let tournamentWeek='current';
R['Full Scope Tournament']=async v=>{heading('Full Scope Tournament','The weekly eight-seat bracket uses real ranked Daily Challenge results. Register Monday–Thursday (Eastern), play Friday through Sunday for quarterfinals, semifinals and final. Higher score advances; ties favor the earlier completed entry. Missing scores lose to completed scores; no real-money prizes.');let t=await api('tourney',{week:tournamentWeek});if(v!==serial)return;root.append(row(fact('Week begins',t.week),fact('Entrants',t.registered+'/8'),fact('Winner',t.winner||'Pending')),row(choice('Bracket week',[['current','Current week'],['previous','Previous week']],tournamentWeek,x=>{tournamentWeek=x;open(current,false)})[0],A('Play today’s ranked challenge','./football.html?competition=Daily%20Challenge#home')));
 if(t.registration&&tournamentWeek==='current')root.append(B(t.joined?'Registered':'Join this week’s bracket',handle(async()=>{await api('tourney_join');open(current,false)}),'primary',t.joined));else if(t.joined)root.append(msg('You registered for this bracket.'));if(!t.matches.length)root.append(card('Bracket not seeded yet','At least two registrations and the Friday start are required. If registration has closed with fewer than two, this week will not produce a champion.'),A('Create a public GM profile',href('Public Profiles')));
 else{let g=E('div','','pbTournamentGrid');for(const round of [...new Set(t.matches.map(r=>r.round))].sort((a,b)=>Number(a)-Number(b))){let column=E('section','','pbTournamentRound');column.append(E('h3',({1:'Quarterfinals',2:'Semifinals',3:'Final'})[round]||'Round '+round));for(const r of t.matches.filter(m=>m.round===round)){let p=card(r.date);for(const [name,score] of [[r.a,r.a_score],[r.b,r.b_score]]){const line=listRow(name||'Awaiting opponent',score==null?'Awaiting entry':score+' points');if(r.winner&&name===r.winner)line.classList.add('pbWinner');p.append(line)}p.append(E('p',r.winner?'Advances: '+r.winner:'Awaiting final score','muted'));column.append(p)}g.append(column)}root.append(g)}
};
const sbcTopics={'nba-legends':['Michael Jordan','LeBron James','Kobe Bryant'],'nba-guards':['Stephen Curry','Magic Johnson','Oscar Robertson'],'nba-centers':['Kareem Abdul-Jabbar','Hakeem Olajuwon','Shaquille O’Neal'],'nfl-qbs':['Tom Brady','Joe Montana','Peyton Manning'],'nfl-rbs':['Barry Sanders','Walter Payton','Jim Brown'],'nfl-wrs':['Jerry Rice','Randy Moss','Larry Fitzgerald']};let sbcTopic='nba-legends';
R['Start, Bench, Cut']=async v=>{heading('Start, Bench, Cut','Pick one of each. Vote once per matchup with your browser GM code, then compare your choices with actual community votes.');let z=await api('sbc_results',{topic:sbcTopic});if(v!==serial)return;let p=sbcTopics[sbcTopic];root.append(choice('Matchup',Object.entries(sbcTopics).map(([k,v])=>[k,v.join(' / ')]),sbcTopic,val=>{sbcTopic=val;open(current,false)})[0]);
 if(!z.mine){let picks=p.map((x,i)=>[String(i),x]);const [a,x]=choice('Start',picks,'0'),[b,y]=choice('Bench',picks,'1'),[c,w]=choice('Cut',picks,'2');root.append(row(a,b,c),B('Cast permanent vote',handle(async()=>{if(new Set([x.value,y.value,w.value]).size!==3)throw Error('Choose each player once.');await api('sbc',{topic:sbcTopic,start:+x.value,bench:+y.value,cut:+w.value});open(current,false)}),'primary'))}
 const panel=card('Community choices',z.total+' votes');for(let i=0;i<3;i++){panel.append(E('h3',p[i]),E('p','Start '+(z.starts[i]||0)+' · Bench '+(z.benches[i]||0)+' · Cut '+(z.cuts[i]||0)));let meter=E('div','','meter'),bar=E('i');bar.style.width=(z.total?100*(z.starts[i]||0)/z.total:0)+'%';meter.append(bar);panel.append(meter)}if(z.mine)panel.append(msg('Your choice: Start '+p[z.mine[0]]+' · Bench '+p[z.mine[1]]+' · Cut '+p[z.mine[2]]));root.append(panel)
};
let blindSport='NBA',blind=null;
function drawBlind(){heading('Blind Player Rankings','Five players arrive one at a time. Assign each to an unused rank without knowing who is next. The final list is entirely yours; the optional comparison uses subjective game values.');
 if(!blind){root.append(choice('Sport',['NBA','NFL'],blindSport,x=>blindSport=x)[0],B('Deal five secret players',()=>{blind={sport:blindSport,players:C.shuffle(C.legends[blindSport],Date.now()).slice(0,5),slots:Array(5).fill(null),i:0};drawBlind()},'primary'));return}
 const b=blind,p=b.players[b.i];if(p)root.append(card('Rank this player now',p[0]+' · '+p[1]),row(...b.slots.map((x,i)=>B('#'+(i+1),()=>{b.slots[i]=p;b.i++;drawBlind()},'',!!x))));let board=card('Your rankings');b.slots.forEach((x,i)=>board.append(listRow('#'+(i+1),x?x[0]:'Unassigned')));root.append(board);if(!p){let expected=b.players.slice().sort((a,b)=>b[3]-a[3]);let score=Math.max(0,100-10*b.slots.reduce((a,x,i)=>a+Math.abs(expected.indexOf(x)-i),0));root.append(gameShare('Blind Player Rankings',b.sport+' · '+b.slots.map(x=>x[0]).join(' / '),score+'/100'),B('New round',()=>{blind=null;drawBlind()}))}
}
R['Blind Player Rankings']=drawBlind;
const connections={
 'Sports Connections':[
 [['NBA: Spurs champions',['Tim Duncan','Manu Ginóbili','Tony Parker','David Robinson']],['NFL: quarterbacks',['John Elway','Joe Montana','Dan Marino','Brett Favre']],['NBA: 1996 draft classmates',['Allen Iverson','Kobe Bryant','Ray Allen','Steve Nash']],['NFL: wide receivers',['Jerry Rice','Randy Moss','Calvin Johnson','Larry Fitzgerald']]],
 [['NBA: centers',['Hakeem Olajuwon','Shaquille O’Neal','Patrick Ewing','Kareem Abdul-Jabbar']],['NFL: running backs',['Barry Sanders','Walter Payton','Emmitt Smith','Jim Brown']],['NBA: 2003 draft classes',['LeBron James','Dwyane Wade','Chris Bosh','Carmelo Anthony']],['NFL: 2020 draft QBs',['Joe Burrow','Justin Herbert','Jalen Hurts','Jordan Love']]],
 [['NBA: Chicago Bulls 1990s title core',['Michael Jordan','Scottie Pippen','Dennis Rodman','Toni Kukoč']],['NFL: tight ends',['Rob Gronkowski','Tony Gonzalez','Shannon Sharpe','Antonio Gates']],['NBA: 2011 draft class',['Kyrie Irving','Klay Thompson','Kawhi Leonard','Jimmy Butler']],['NFL: defense greats',['Reggie White','Lawrence Taylor','Ray Lewis','Deion Sanders']]]
 ],
 'Cinema Connections':[
 [['Directed by Steven Spielberg',['Jaws','Jurassic Park','E.T. the Extra-Terrestrial','Close Encounters of the Third Kind']],['Directed by Christopher Nolan',['Inception','Interstellar','Dunkirk','The Prestige']],['Starring Tom Hanks',['Forrest Gump','Cast Away','Philadelphia','The Green Mile']],['Animated Pixar features',['Toy Story','Finding Nemo','Ratatouille','WALL-E']]],
 [['Directed by Alfred Hitchcock',['Psycho','Vertigo','Rear Window','North by Northwest']],['Directed by Martin Scorsese',['Goodfellas','Casino','The Departed','Raging Bull']],['Starring Harrison Ford',['Witness','Air Force One','The Fugitive','Blade Runner']],['Animated Disney features',['Aladdin','The Little Mermaid','Beauty and the Beast','The Lion King']]],
 [['Directed by James Cameron',['Titanic','Avatar','The Terminator','Aliens']],['Starring Denzel Washington',['Training Day','Remember the Titans','Inside Man','Man on Fire']],['Directed by Peter Jackson',['The Fellowship of the Ring','The Two Towers','The Return of the King','King Kong (2005)']],['Animated Pixar features',['Up','Inside Out','Coco','Cars']]]
 ]};
let conState={};
function drawConnections(mode){let bank=connections[mode];if(!conState[mode])conState[mode]={index:0,selected:[],solved:[],tries:4};const s=conState[mode],puzzle=bank[s.index%bank.length],remaining=puzzle.flatMap(([k,items],i)=>s.solved.includes(i)?[]:items);heading(mode,'Find four groups of four from sixteen names. Four incorrect guesses allowed. These are original factual-association puzzles, separate from the 250-question banks.');
 root.append(row(fact('Puzzle',s.index+1),fact('Groups',s.solved.length+'/4'),fact('Mistakes left',s.tries)));for(let i of s.solved)root.append(card(puzzle[i][0],puzzle[i][1].join(' · ')));
 if(s.tries>0&&remaining.length){let g=E('div','','choice-grid');for(const word of C.shuffle(remaining,mode+s.index))g.append(B(word,()=>{if(s.selected.includes(word))s.selected=s.selected.filter(x=>x!==word);else if(s.selected.length<4)s.selected.push(word);drawConnections(mode)},s.selected.includes(word)?'on':''));root.append(g,row(B('Submit group',()=>{let i=puzzle.findIndex(([,items])=>items.every(x=>s.selected.includes(x)));if(i>=0&&!s.solved.includes(i)){s.solved.push(i)}else s.tries--;s.selected=[];drawConnections(mode)},'primary',s.selected.length!==4),B('Clear',()=>{s.selected=[];drawConnections(mode)})))}
 else {if(s.tries===0&&remaining.length){root.append(msg('Out of guesses. See the remaining groups.'),...puzzle.filter((_,i)=>!s.solved.includes(i)).map(x=>card(x[0],x[1].join(' · '))))}root.append(gameShare(mode,s.solved.length+' groups solved',s.solved.length*25),B('Next puzzle',()=>{conState[mode]={index:s.index+1,selected:[],solved:[],tries:4};drawConnections(mode)}))}
}
R['Sports Connections']=()=>drawConnections('Sports Connections');R['Cinema Connections']=()=>drawConnections('Cinema Connections');
// Staff-published interactive cards share one secure ballot system.
const labels={'Predict the Season':['Prediction'],'Survivor Challenge':['Survivor'],'Agree or Disagree':['Agree/Disagree','Trivia Vote'],'Receipt Check':['Prediction'],'The Rotation Awards':['Awards'],'Interactive Magazine':['Article','Mailbag','Featured Challenge','Agree/Disagree','Trivia Vote'],'Player of the Week':['Player of Week'],'Movie Bracket Battles':['Movie Bracket'],'Oscar Predictor':['Prediction'],'Featured Challenge':['Featured Challenge','Article','Prediction']};
function cardsView(c,mode){let p=card(c.title,c.body||'');p.append(E('small',c.kind+' · '+(c.resolved?'Resolved':c.closed?'Closed':'Closes '+new Date(c.closes).toLocaleString())+(c.season?' · '+c.season:'')));
 if(c.link)p.append(row(A('Open linked article or challenge',c.link)));
 const total=Object.values(c.counts||{}).reduce((n,v)=>n+Number(v),0);let choices=c.choices||[];if(choices.length){for(let [i,x] of choices.entries()){let count=Number(c.counts?.[i]||0),line=listRow(x,(c.resolved?.includes(i)?'✓ Outcome · ':'')+count+' vote'+(count===1?'':'s'),(!c.closed&&!c.resolved&&c.vote==null&&mode!=='Receipt Check')?B('Choose',handle(async()=>{await api('vote',{id:c.id,choice:i});await open(current,false)},p)):null);p.append(line)}p.append(E('small',total+' votes'+(c.vote==null?'':' · Your pick: '+choices[c.vote])));if(c.resolved&&c.kind==='Prediction'&&c.vote!=null)p.append(msg(c.resolved.includes(c.vote)?'Correct! +100 prediction points':'Incorrect prediction · 0 points'));if(c.source)p.append(A('Verified outcome source',c.source))}
 return p
}
async function editorial(mode,v){const desc={
 'Predict the Season':'Vote on real season predictions, standings and award questions as staff publishes them. Correct resolved predictions add 100 points. The two initial championship ballots are live; further categories require official participants and staff resolution.',
 'Survivor Challenge':'Pick one team per published weekly round. You cannot reuse a team in the same season; once a verified round eliminates your pick your run ends. Staff creates each round before play and records the verified winning teams. No betting or prizes.',
 'Agree or Disagree':'Vote in staff-published interactive article questions. Nick’s genuine Hot Takes are also available in the existing Competition Center.',
 'Receipt Check':'Review real resolved predictions and source links. This screen never invents a forecast or says Nick predicted something he did not.',
 'The Rotation Awards':'Community awards ballots. Results are fan choices, not official league awards.',
 'Interactive Magazine':'Open official Rotation editions plus staff-published interactive articles, polls and challenge links. Copy a deep link from any Playbook feature to insert into a Substack article.',
 'Player of the Week':'Nick and staff publish a shortlist. Readers can vote and compare their favorite with Nick’s actual published selection.',
 'Movie Bracket Battles':'Vote in actual community film matchups or run your own local single-elimination tournament from the scene collection. Staff can close each public round and publish the next pairing.',
 'Oscar Predictor':'Staff can publish prediction ballots once official nominees and categories are known. Resolved picks earn 100 prediction points. Make a private preliminary list now; it is separate from official ballots.',
 'Featured Challenge':'A rotating daily featured activity and staff-featured article or challenge links. Your practice scores are separate from the ranked competition.'
 };heading(mode,desc[mode]);let h=await getRemote();if(v!==serial)return;let c=h.cards.filter(x=>labels[mode].includes(x.kind));if(mode==='Receipt Check')c=c.filter(x=>x.resolved);if(mode==='Oscar Predictor')c=c.filter(x=>/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Predict the Season')c=c.filter(x=>!/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Featured Challenge')c=c.filter(x=>x.featured);if(['Predict the Season','Oscar Predictor','Receipt Check'].includes(mode))root.append(row(fact('Verified prediction points',h.predictions)));
 if(mode==='Interactive Magazine')root.append(row(A('The Rotation editions','./football.html#magazines'),A('The Full Scope archive','https://thefullscope.substack.com/archive'),B('Copy playbook link',handle(()=>share(current)))));
 if(mode==='Agree or Disagree'||mode==='Receipt Check')root.append(A('Nick’s genuine Hot Takes and outcomes','./football.html?competition=Nick%E2%80%99s%20Hot%20Takes#home'));if(mode==='Receipt Check'&&h.nickReceipts?.length){let receipts=card('Nick’s resolved Hot Takes');h.nickReceipts.forEach(t=>receipts.append(listRow(t.title,t.sport+' · Outcome: '+t.outcome+' · '+t.body)));root.append(receipts)}
 if(mode==='Movie Bracket Battles')root.append(B('Start your personal movie bracket',()=>drawMovieBracket(),'primary'));
 if(mode==='Oscar Predictor'){let [l,x]=area('Private preliminary Oscar picks',S.oscars||'',1500);root.append(l,B('Save private draft',()=>{localSave('oscars',x.value);root.append(msg('Preliminary picks saved on this device.'))}))}
 if(mode==='Survivor Challenge')root.append(A('View live schedule and scores','./football.html#home'));
 if(mode==='Featured Challenge'){let v=dailyFeature();root.append(A('Today: '+v,href(v),'btn primary'))}
 if(!c.length)root.append(card('Awaiting editorial content',mode==='Receipt Check'?'Completed, verified predictions will appear here.':'This feature is ready for an administrator to publish the first round or article. Nothing has been fabricated.'));else root.append(grid(...c.map(x=>cardsView(x,mode))));
}
for(const mode of Object.keys(labels))R[mode]=v=>editorial(mode,v);
async function inboxView(mode,v){heading(mode,mode==='Feedback & Bug Reports'?'Send a private issue to the site administrators. Include a page name, steps and device/browser (not passwords, recovery keys or personal contact details).':'Submit a question or mailbag idea for Nick. Staff reviews it privately. You can opt in to being considered for editorial publication; private details should never be entered.');let [l,x]=input('Title',''),[b,y]=area('Details',''),[c,z]=check('Allow staff to feature this submission publicly after review',false);let [f,k]=choice('Type',['Feedback','Bug report'],'Feedback');if(mode==='Feedback & Bug Reports')root.append(f);
 put(root,l,b,mode==='Feedback & Bug Reports'?null:c,B('Submit privately',handle(async()=>{if(x.value.trim().length<3||y.value.trim().length<3)throw Error('Enter a title and details.');await api('submit_inbox',{kind:mode==='Feedback & Bug Reports'?k.value:mode,title:x.value.trim(),body:y.value.trim(),consent:mode==='Feedback & Bug Reports'?false:z.checked});root.append(msg('Sent to the administrator desk.'));x.value='';y.value='';z.checked=false}),'primary'));
 try{let entries=await api('my_inbox');if(v!==serial)return;let p=card('Your submission status','Visible only in this browser.');entries.forEach(x=>p.append(listRow(x.kind+' · '+x.title,x.status+(x.reply?' · '+x.reply:''))));if(!entries.length)p.append(E('p','No submissions yet.'));root.append(p)}catch(e){if(v===serial)root.append(msg('Submission history unavailable.',true))}
}
R['Ask Nick']=v=>inboxView('Ask Nick',v);R['Reader Mailbag']=v=>inboxView('Reader Mailbag',v);R['Feedback & Bug Reports']=v=>inboxView('Feedback & Bug Reports',v);
// END CREDIT TAKES — uses the existing original movie scene questions, never expands the trivia bank.
let scenes=null,sceneGenre='All';
function drawGuess(){heading('Guess the Movie','Identify the film from an original scene description. Reuses the 203 context clues already approved for Script Flip; no new copyrighted dialogue or quote records. Five questions per practice round.');const list=data.movies,genres=['All',...new Set(list.map(x=>x[3]))];if(!scenes){root.append(choice('Genre',genres,sceneGenre,v=>sceneGenre=v)[0],B('Start five film clues',()=>{let pool=list.filter(x=>sceneGenre==='All'||x[3]===sceneGenre);let qs=C.shuffle(pool,Date.now()).slice(0,5);scenes={questions:qs,i:0,score:0,answered:false};drawGuess()},'primary'));return}
 const g=scenes,q=g.questions[g.i];if(!q){root.append(row(fact('Final score',g.score),fact('Questions',g.questions.length)),gameShare('Guess the Movie','Original scene clues · '+g.questions.length+' questions',g.score+'/'+g.questions.length*100),B('Play again',()=>{scenes=null;drawGuess()}));return}
 const opts=C.shuffle([q[1],...C.shuffle([...new Map(list.filter(x=>x[1]!==q[1]).map(x=>[x[1],x])).values()],q[0]+g.i).slice(0,3).map(x=>x[1])],q[1]).filter((x,i,a)=>a.indexOf(x)===i);root.append(row(fact('Question',g.i+1+'/'+g.questions.length),fact('Score',g.score)),card('Name the film',q[0]));let board=stack(...opts.map(x=>B(x,()=>{if(g.answered)return;g.answered=x;if(x===q[1])g.score+=100;drawGuess()},g.answered&&x===q[1]?'on':'',!!g.answered)));root.append(board);if(g.answered){root.append(msg((g.answered===q[1]?'Correct!':'Answer: '+q[1])+' · '+q[2]),A('Film reference',q[5]),B('Next question',()=>{g.i++;g.answered=false;drawGuess()},'primary'))}
}
R['Guess the Movie']=async v=>{await getData();if(v===serial)drawGuess()};
let movieBracket=null,movieGenre='All';
async function drawMovieBracket(){await getData();if(current!=='Movie Bracket Battles')return;heading('Your Movie Bracket','Select your favorite film in each matchup. Eight-film, three-round local bracket. Community voting is separate.');let films=[...new Map(data.movies.map(x=>[x[1],x])).values()];let genres=['All',...new Set(films.map(x=>x[3]).filter(x=>films.filter(q=>q[3]===x).length>=8))];if(!movieBracket){root.append(choice('Genre',genres,movieGenre,x=>movieGenre=x)[0],B('Start bracket',()=>{const choices=C.shuffle(films.filter(x=>movieGenre==='All'||x[3]===movieGenre),Date.now()).slice(0,8).map(x=>x[1]);movieBracket=C.bracket(choices,'movie');drawMovieBracket()},'primary'));return}
 const b=movieBracket;if(!b.done){root.append(row(fact('Round',b.round),fact('Matchups left',b.remaining.length/2)),grid(...b.remaining.slice(0,2).map((x,i)=>put(card(x),B('Advance',()=>{C.bracketPick(b,i);drawMovieBracket()},'primary')))))}else root.append(card('Your champion',b.champion),gameShare('Movie Bracket Battles','My movie champion: '+b.champion,'Champion'),B('New bracket',()=>{movieBracket=null;drawMovieBracket()}));let hist=card('Tournament results');b.history.forEach(x=>hist.append(listRow('Round '+x.round,x.a+' vs '+x.b+' · '+x.win+' advanced')));root.append(hist,A('Community movie votes',href('Movie Bracket Battles')))
}
// Fantasy casting ideas from many film genres and eras. All ratings and credits are fixed, fictional game values.
const castGenreNames={
 "Action": [
  "Denzel Washington",
  "Keanu Reeves",
  "Michelle Yeoh",
  "Harrison Ford",
  "Samuel L. Jackson",
  "Charlize Theron",
  "Tom Cruise",
  "Jackie Chan",
  "Donnie Yen",
  "Jason Statham",
  "Idris Elba",
  "Emily Blunt",
  "Angela Bassett",
  "Linda Hamilton",
  "Sigourney Weaver",
  "Uma Thurman",
  "Arnold Schwarzenegger",
  "Sylvester Stallone",
  "Bruce Willis",
  "Sanaa Lathan",
  "Sofia Boutella",
  "Daniel Craig",
  "Maggie Q",
  "Iko Uwais",
  "Jet Li",
  "Gina Torres",
  "Michael B. Jordan",
  "Ana de Armas",
  "Rebecca Ferguson",
  "Liam Neeson",
  "Cynthia Erivo",
  "Dave Bautista",
  "Viggo Mortensen",
  "Kate Beckinsale",
  "John David Washington"
 ],
 "Adventure": [
  "Harrison Ford",
  "Michelle Yeoh",
  "Brendan Fraser",
  "Dwayne Johnson",
  "Margot Robbie",
  "Hugh Jackman",
  "Keira Knightley",
  "Orlando Bloom",
  "Zoe Saldaña",
  "Chris Pratt",
  "Karen Gillan",
  "Karen Allen",
  "Rachel Weisz",
  "Antonio Banderas",
  "Penélope Cruz",
  "Pierce Brosnan",
  "Lupita Nyong’o",
  "John Boyega",
  "Simu Liu",
  "Tom Holland",
  "Zendaya",
  "Jacob Elordi",
  "Mads Mikkelsen",
  "Jack Black",
  "Michelle Rodriguez",
  "Léa Seydoux",
  "Taron Egerton",
  "Christoph Waltz",
  "Alicia Vikander",
  "Andy Serkis"
 ],
 "Animation / Voice": [
  "Jack Black",
  "Awkwafina",
  "Stephanie Hsu",
  "John Cho",
  "Tom Hanks",
  "Tim Allen",
  "Eddie Murphy",
  "Cameron Diaz",
  "Mike Myers",
  "Antonio Banderas",
  "Kristen Bell",
  "Idina Menzel",
  "Dwayne Johnson",
  "Auliʻi Cravalho",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "John Leguizamo",
  "Gael García Bernal",
  "Anthony Gonzalez",
  "Ming-Na Wen",
  "Eartha Kitt",
  "Patrick Warburton",
  "Bill Hader",
  "Amy Poehler",
  "Phyllis Smith",
  "Maya Rudolph",
  "Ken Jeong",
  "Ben Schwartz",
  "Jenny Slate",
  "Mckenna Grace",
  "Will Arnett",
  "Hailee Steinfeld",
  "Shameik Moore",
  "Brian Tyree Henry",
  "James Hong",
  "Sandra Oh",
  "Kelly Marie Tran"
 ],
 "Biography": [
  "Viola Davis",
  "Daniel Day-Lewis",
  "Meryl Streep",
  "Jamie Foxx",
  "Rami Malek",
  "Austin Butler",
  "Taron Egerton",
  "Cillian Murphy",
  "Gary Oldman",
  "Natalie Portman",
  "Reese Witherspoon",
  "Joaquin Phoenix",
  "Andra Day",
  "Renée Zellweger",
  "Jennifer Hudson",
  "Jennifer Lawrence",
  "Halle Berry",
  "Will Smith",
  "Chadwick Boseman",
  "Colman Domingo",
  "Cynthia Erivo",
  "Kingsley Ben-Adir",
  "Demi Moore",
  "Kristen Stewart",
  "Nicole Kidman",
  "Christian Bale",
  "Michelle Williams",
  "Andrew Garfield",
  "Timothée Chalamet",
  "Carey Mulligan",
  "Jodie Foster"
 ],
 "Comedy": [
  "Jack Black",
  "Awkwafina",
  "Steve Carell",
  "Tina Fey",
  "Amy Poehler",
  "Will Ferrell",
  "Kristen Wiig",
  "Melissa McCarthy",
  "Maya Rudolph",
  "Eddie Murphy",
  "Jim Carrey",
  "Ben Stiller",
  "Adam Sandler",
  "Kevin Hart",
  "Seth Rogen",
  "Aubrey Plaza",
  "Emma Stone",
  "Ryan Reynolds",
  "Sandra Bullock",
  "Hugh Grant",
  "Paul Rudd",
  "Regina Hall",
  "Issa Rae",
  "Kenan Thompson",
  "Bobby Lee",
  "Ali Wong",
  "Constance Wu",
  "Bowen Yang",
  "Kumail Nanjiani",
  "Keke Palmer",
  "Zoe Chao",
  "Mindy Kaling",
  "Eugene Levy",
  "Catherine O’Hara",
  "Jemaine Clement",
  "Jason Segel",
  "Rachel McAdams",
  "Anna Faris",
  "Jennifer Coolidge"
 ],
 "Crime": [
  "Denzel Washington",
  "Robert De Niro",
  "Al Pacino",
  "Joe Pesci",
  "Harvey Keitel",
  "Viola Davis",
  "Michelle Pfeiffer",
  "Willem Dafoe",
  "Benicio del Toro",
  "Javier Bardem",
  "Tessa Thompson",
  "Idris Elba",
  "John Turturro",
  "Laura Dern",
  "Michael Shannon",
  "Oscar Isaac",
  "Mahershala Ali",
  "Bryan Cranston",
  "Forest Whitaker",
  "Lakeith Stanfield",
  "Zazie Beetz",
  "Jodie Comer",
  "Carrie Coon",
  "Rebecca Hall",
  "Rosamund Pike",
  "Chiwetel Ejiofor",
  "Guy Pearce",
  "Colin Farrell",
  "Jeff Bridges",
  "Julianne Moore",
  "Steve Buscemi",
  "Paul Giamatti",
  "Jon Bernthal"
 ],
 "Documentary / Docudrama": [
  "Morgan Freeman",
  "David Attenborough",
  "Sigourney Weaver",
  "Angela Bassett",
  "Liev Schreiber",
  "David Oyelowo",
  "Chiwetel Ejiofor",
  "Lupita Nyong’o",
  "Mahershala Ali",
  "Tom Hanks",
  "Cate Blanchett",
  "Meryl Streep",
  "Liam Neeson",
  "Benedict Cumberbatch",
  "Tilda Swinton",
  "Jeremy Irons",
  "Helen Mirren",
  "James Earl Jones",
  "Samuel L. Jackson",
  "Alec Baldwin",
  "Whoopi Goldberg",
  "Queen Latifah",
  "Oprah Winfrey",
  "Jeff Goldblum",
  "Forest Whitaker",
  "Edward Norton",
  "Kevin Costner",
  "Robert Redford",
  "Jane Fonda",
  "Julie Andrews",
  "Octavia Spencer",
  "Colman Domingo"
 ],
 "Drama": [
  "Meryl Streep",
  "Viola Davis",
  "Daniel Kaluuya",
  "Florence Pugh",
  "Regina King",
  "Tom Hanks",
  "Cate Blanchett",
  "Lupita Nyong’o",
  "Olivia Colman",
  "Anthony Hopkins",
  "Frances McDormand",
  "Saoirse Ronan",
  "Adam Driver",
  "Paul Mescal",
  "Jessie Buckley",
  "Greta Lee",
  "Teo Yoo",
  "Sterling K. Brown",
  "Taraji P. Henson",
  "Gabrielle Union",
  "Danai Gurira",
  "Uzo Aduba",
  "Brian Tyree Henry",
  "Danielle Deadwyler",
  "Aunjanue Ellis-Taylor",
  "Marianne Jean-Baptiste",
  "Kerry Washington",
  "Sally Hawkins",
  "Lesley Manville",
  "Mark Ruffalo",
  "Rachel Sennott",
  "Da’Vine Joy Randolph",
  "Sandra Hüller",
  "Isabelle Huppert",
  "Marion Cotillard",
  "Song Kang-ho",
  "Jeon Do-yeon",
  "Bae Doona",
  "Tony Leung Chiu-wai",
  "Gong Li",
  "Maggie Cheung",
  "Irrfan Khan",
  "Tabu",
  "Riz Ahmed"
 ],
 "Family": [
  "Dwayne Johnson",
  "Jack Black",
  "Tom Hanks",
  "Julie Andrews",
  "Emily Blunt",
  "Lin-Manuel Miranda",
  "Anne Hathaway",
  "Emma Thompson",
  "Mckenna Grace",
  "Iain Armitage",
  "Millie Bobby Brown",
  "Judy Greer",
  "Hugh Bonneville",
  "Ben Whishaw",
  "Sally Hawkins",
  "Jason Momoa",
  "Dylan O’Brien",
  "Rita Moreno",
  "Dolly Parton",
  "Steve Martin",
  "Martin Short",
  "Selena Gomez",
  "Dove Cameron",
  "Lucas Hedges",
  "Auliʻi Cravalho",
  "America Ferrera",
  "Kurt Russell",
  "Goldie Hawn",
  "John Krasinski",
  "Olivia Rodrigo",
  "Grace VanderWaal",
  "Yara Shahidi"
 ],
 "Fantasy": [
  "Cate Blanchett",
  "Ian McKellen",
  "Viggo Mortensen",
  "Elijah Wood",
  "Sean Astin",
  "Andy Serkis",
  "Orlando Bloom",
  "Liv Tyler",
  "Gal Gadot",
  "Chris Hemsworth",
  "Tilda Swinton",
  "Benedict Cumberbatch",
  "Benedict Wong",
  "Chiwetel Ejiofor",
  "Elizabeth Olsen",
  "Anya Taylor-Joy",
  "Daniel Radcliffe",
  "Emma Watson",
  "Rupert Grint",
  "Helena Bonham Carter",
  "Mads Mikkelsen",
  "Eddie Redmayne",
  "Jude Law",
  "Sophie Turner",
  "Kit Harington",
  "Lily James",
  "Elle Fanning",
  "Dev Patel",
  "Alicia Vikander",
  "Barry Keoghan",
  "Peter Dinklage",
  "Gwendoline Christie",
  "Nathalie Emmanuel"
 ],
 "Historical / Period": [
  "Denzel Washington",
  "Daniel Day-Lewis",
  "Gary Oldman",
  "Kate Winslet",
  "Keira Knightley",
  "Saoirse Ronan",
  "Timothée Chalamet",
  "Ralph Fiennes",
  "Sophie Okonedo",
  "Chiwetel Ejiofor",
  "Cynthia Erivo",
  "Lashana Lynch",
  "Lupita Nyong’o",
  "Angela Bassett",
  "Elizabeth Debicki",
  "Vanessa Kirby",
  "Josh O’Connor",
  "Claire Foy",
  "Matt Smith",
  "Jared Harris",
  "Brendan Gleeson",
  "Ciarán Hinds",
  "Paul Bettany",
  "Jeremy Irons",
  "Judi Dench",
  "Maggie Smith",
  "Helen Mirren",
  "Emily Watson",
  "Hayley Atwell",
  "Romola Garai",
  "James McAvoy",
  "Felicity Jones",
  "Jurnee Smollett"
 ],
 "Holiday": [
  "Will Ferrell",
  "Zooey Deschanel",
  "James Caan",
  "Tim Allen",
  "Cameron Diaz",
  "Kate Winslet",
  "Jude Law",
  "Jack Black",
  "Hugh Grant",
  "Emma Thompson",
  "Laura Linney",
  "Keira Knightley",
  "Colin Firth",
  "Liam Neeson",
  "Bill Nighy",
  "Chiwetel Ejiofor",
  "Thomas Brodie-Sangster",
  "Alan Rickman",
  "Macaulay Culkin",
  "Catherine O’Hara",
  "Joe Pesci",
  "Daniel Stern",
  "Kurt Russell",
  "Goldie Hawn",
  "Vanessa Hudgens",
  "Lindsay Lohan",
  "Lacey Chabert",
  "Candace Cameron Bure",
  "Tamera Mowry-Housley",
  "Brittany Snow",
  "Anna Kendrick",
  "Kristen Stewart",
  "Mackenzie Davis",
  "Dolly Parton",
  "Queen Latifah"
 ],
 "Horror": [
  "Jamie Lee Curtis",
  "Lupita Nyong’o",
  "Daniel Kaluuya",
  "Mia Goth",
  "Toni Collette",
  "Jenna Ortega",
  "Maika Monroe",
  "Anya Taylor-Joy",
  "Florence Pugh",
  "Vera Farmiga",
  "Patrick Wilson",
  "Taissa Farmiga",
  "Samara Weaving",
  "Sophie Thatcher",
  "Ella Purnell",
  "Isabelle Fuhrman",
  "Melissa Barrera",
  "Neve Campbell",
  "Courteney Cox",
  "David Arquette",
  "Bill Skarsgård",
  "Alexander Skarsgård",
  "Nicholas Hoult",
  "Ralph Ineson",
  "Willem Dafoe",
  "Kiersey Clemons",
  "Keke Palmer",
  "Steven Yeun",
  "Elisabeth Moss",
  "Rebecca Hall",
  "Jessica Chastain",
  "Natasha Lyonne",
  "Kodi Smit-McPhee",
  "Celia Weston"
 ],
 "Martial arts": [
  "Jackie Chan",
  "Jet Li",
  "Donnie Yen",
  "Michelle Yeoh",
  "Tony Jaa",
  "Iko Uwais",
  "Scott Adkins",
  "Michael Jai White",
  "Cynthia Rothrock",
  "Maggie Q",
  "Zhang Ziyi",
  "Chow Yun-fat",
  "Bruce Lee",
  "Sammo Hung",
  "Yuen Biao",
  "Bolo Yeung",
  "Gordon Liu",
  "Hiroyuki Sanada",
  "Sonny Chiba",
  "Tadanobu Asano",
  "Rina Sawayama",
  "Keanu Reeves",
  "Joe Taslim",
  "Yayan Ruhian",
  "Tiger Chen",
  "Lewis Tan",
  "Jessica Henwick",
  "Simu Liu",
  "Benedict Wong",
  "Kelly Hu",
  "Chin Han"
 ],
 "Musical": [
  "Hugh Jackman",
  "Anne Hathaway",
  "Cynthia Erivo",
  "Ariana Grande",
  "Jennifer Hudson",
  "Rita Moreno",
  "Rachel Zegler",
  "Anthony Ramos",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "Leslie Odom Jr.",
  "Daveed Diggs",
  "Renée Elise Goldsberry",
  "Sutton Foster",
  "Audra McDonald",
  "Idina Menzel",
  "Kristen Bell",
  "Emma Stone",
  "Ryan Gosling",
  "Nicole Kidman",
  "Ewan McGregor",
  "Meryl Streep",
  "Amanda Seyfried",
  "Queen Latifah",
  "Catherine Zeta-Jones",
  "Reneé Rapp",
  "Auliʻi Cravalho",
  "Janelle Monáe",
  "Donald Glover",
  "Beyoncé",
  "Lady Gaga",
  "Taron Egerton",
  "Jonathan Bailey",
  "Andrew Rannells"
 ],
 "Mystery": [
  "Daniel Craig",
  "Ana de Armas",
  "Janelle Monáe",
  "Kathryn Hahn",
  "Edward Norton",
  "Leslie Odom Jr.",
  "Kate Hudson",
  "Jessica Henwick",
  "Dave Bautista",
  "Toni Collette",
  "Jamie Lee Curtis",
  "Chris Evans",
  "Lakeith Stanfield",
  "Katherine Langford",
  "Joseph Gordon-Levitt",
  "Benoît Magimel",
  "Kenneth Branagh",
  "Michelle Pfeiffer",
  "Daisy Ridley",
  "Olivia Colman",
  "Kelly Reilly",
  "Tom Bateman",
  "Gal Gadot",
  "Emma Mackey",
  "Tina Fey",
  "Kyle MacLachlan",
  "Lily Collins",
  "Rachel Weisz",
  "Tilda Swinton",
  "Hong Chau"
 ],
 "Romance": [
  "Julia Roberts",
  "Hugh Grant",
  "Meg Ryan",
  "Tom Hanks",
  "Sandra Bullock",
  "Ryan Gosling",
  "Rachel McAdams",
  "Anne Hathaway",
  "Matthew McConaughey",
  "Jennifer Lopez",
  "George Clooney",
  "Drew Barrymore",
  "Adam Sandler",
  "Cameron Diaz",
  "Kate Hudson",
  "Matthew Macfadyen",
  "Colin Firth",
  "Keira Knightley",
  "Dev Patel",
  "Freida Pinto",
  "Constance Wu",
  "Henry Golding",
  "Gemma Chan",
  "Michelle Yeoh",
  "Park Seo-joon",
  "Son Ye-jin",
  "Gong Yoo",
  "Lily James",
  "Sam Claflin",
  "Saoirse Ronan",
  "Sabrina Carpenter",
  "Sydney Sweeney",
  "Glen Powell",
  "Zoey Deutch",
  "Nicholas Galitzine",
  "Camila Mendes",
  "Lana Condor",
  "Noah Centineo"
 ],
 "Science fiction": [
  "Sigourney Weaver",
  "Keanu Reeves",
  "Laurence Fishburne",
  "Carrie-Anne Moss",
  "Harrison Ford",
  "Mark Hamill",
  "Carrie Fisher",
  "Daisy Ridley",
  "John Boyega",
  "Oscar Isaac",
  "Adam Driver",
  "Lupita Nyong’o",
  "Natalie Portman",
  "Ewan McGregor",
  "Hayden Christensen",
  "Pedro Pascal",
  "Gina Carano",
  "Diego Luna",
  "Felicity Jones",
  "Zoe Saldaña",
  "Chris Pine",
  "Zachary Quinto",
  "Karl Urban",
  "Simon Pegg",
  "Rebecca Ferguson",
  "Timothée Chalamet",
  "Zendaya",
  "Jason Momoa",
  "Josh Brolin",
  "Stellan Skarsgård",
  "Javier Bardem",
  "Emily Blunt",
  "John Krasinski",
  "Amy Adams",
  "Jeremy Renner",
  "Tessa Thompson",
  "Ryan Gosling",
  "Mackenzie Davis"
 ],
 "Sports": [
  "Michael B. Jordan",
  "Sylvester Stallone",
  "Tessa Thompson",
  "Denzel Washington",
  "Will Smith",
  "Halle Berry",
  "Jamie Foxx",
  "Sandra Bullock",
  "Brad Pitt",
  "Jonah Hill",
  "Philip Seymour Hoffman",
  "Kevin Costner",
  "Dennis Quaid",
  "Kurt Russell",
  "Woody Harrelson",
  "Wesley Snipes",
  "Omar Epps",
  "Sanaa Lathan",
  "Gabrielle Union",
  "Jonathan Majors",
  "Wood Harris",
  "Taraji P. Henson",
  "Alfre Woodard",
  "Chris Rock",
  "Mike Epps",
  "Rudy Pankow",
  "Adam Sandler",
  "Queen Latifah",
  "Ben Affleck",
  "Matt Damon",
  "Christian Bale",
  "Jodie Comer",
  "Zendaya",
  "Josh O’Connor",
  "Mike Faist",
  "Chadwick Boseman",
  "Jesse Plemons"
 ],
 "Superhero": [
  "Robert Downey Jr.",
  "Chris Evans",
  "Chris Hemsworth",
  "Scarlett Johansson",
  "Mark Ruffalo",
  "Jeremy Renner",
  "Tom Holland",
  "Zendaya",
  "Andrew Garfield",
  "Tobey Maguire",
  "Emma Stone",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Paul Bettany",
  "Anthony Mackie",
  "Sebastian Stan",
  "Chadwick Boseman",
  "Letitia Wright",
  "Danai Gurira",
  "Lupita Nyong’o",
  "Brie Larson",
  "Iman Vellani",
  "Teyonah Parris",
  "Simu Liu",
  "Awkwafina",
  "Don Cheadle",
  "Samuel L. Jackson",
  "Hugh Jackman",
  "Ryan Reynolds",
  "Patrick Stewart",
  "Ian McKellen",
  "James McAvoy",
  "Michael Fassbender",
  "Jennifer Lawrence",
  "Gal Gadot",
  "Jason Momoa",
  "Henry Cavill",
  "Christian Bale",
  "Ben Affleck",
  "Robert Pattinson",
  "Zoë Kravitz",
  "Michael Keaton"
 ],
 "Thriller": [
  "Rosamund Pike",
  "Ben Affleck",
  "Jake Gyllenhaal",
  "Rebecca Ferguson",
  "Hugh Jackman",
  "Emily Blunt",
  "Jodie Foster",
  "Anthony Hopkins",
  "Julianne Moore",
  "Nicolas Cage",
  "John Travolta",
  "Uma Thurman",
  "Al Pacino",
  "Colin Farrell",
  "Nicole Kidman",
  "Jessica Chastain",
  "Halle Berry",
  "Diane Kruger",
  "Denzel Washington",
  "Ethan Hawke",
  "Rami Malek",
  "Mahershala Ali",
  "Sophie Turner",
  "Jeremy Strong",
  "Jeremy Allen White",
  "Sarah Paulson",
  "Paul Dano",
  "Jesse Plemons",
  "Javier Bardem",
  "Sterling K. Brown",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Elizabeth Debicki",
  "Aaron Taylor-Johnson",
  "Riley Keough",
  "Margaret Qualley"
 ],
 "War": [
  "Tom Hanks",
  "Matt Damon",
  "Tom Hardy",
  "Cillian Murphy",
  "Kenneth Branagh",
  "Mark Rylance",
  "Fionn Whitehead",
  "Jack Lowden",
  "George MacKay",
  "Dean-Charles Chapman",
  "Andrew Scott",
  "Benedict Cumberbatch",
  "Brad Pitt",
  "Michael Fassbender",
  "Diane Kruger",
  "Mélanie Laurent",
  "Christoph Waltz",
  "Daniel Brühl",
  "August Diehl",
  "Alicia Vikander",
  "Kit Harington",
  "Vera Farmiga",
  "Saoirse Ronan",
  "Carey Mulligan",
  "Vicky Krieps",
  "Noomi Rapace",
  "David Oyelowo",
  "Idris Elba",
  "Derek Luke",
  "Cuba Gooding Jr.",
  "Terrence Howard"
 ],
 "Western": [
  "Clint Eastwood",
  "John Wayne",
  "Kurt Russell",
  "Kevin Costner",
  "Sam Elliott",
  "Jeff Bridges",
  "Josh Brolin",
  "Hailee Steinfeld",
  "Robert Duvall",
  "Tommy Lee Jones",
  "Gene Hackman",
  "Sharon Stone",
  "Russell Crowe",
  "Christian Bale",
  "Wes Studi",
  "Graham Greene",
  "Lily Gladstone",
  "Leonardo DiCaprio",
  "Robert De Niro",
  "Jesse Plemons",
  "Kirsten Dunst",
  "Regina King",
  "Jonathan Majors",
  "Idris Elba",
  "Zazie Beetz",
  "Lakeith Stanfield",
  "Delroy Lindo",
  "Michael K. Williams",
  "Danny Glover",
  "Tim McGraw",
  "Faith Hill",
  "Ali Larter",
  "Cole Hauser",
  "Kelly Reilly",
  "Harrison Ford",
  "Helen Mirren"
 ]
};
const originalCastValues=new Map([["Denzel Washington",5,98],["Meryl Streep",5,99],["Tom Hanks",5,97],["Viola Davis",5,98],["Harrison Ford",4,94],["Michelle Yeoh",4,96],["Samuel L. Jackson",4,95],["Cate Blanchett",4,95],["Keanu Reeves",3,91],["Lupita Nyong’o",3,92],["John Boyega",2,85],["Florence Pugh",3,92],["Oscar Isaac",3,91],["Regina King",3,93],["Daniel Kaluuya",3,91],["Ana de Armas",2,86],["Pedro Pascal",3,90],["Awkwafina",2,84],["Dev Patel",2,88],["Brendan Fraser",2,88],["Jamie Lee Curtis",2,89],["Jack Black",1,84],["Stephanie Hsu",1,83],["Simu Liu",1,83],["John Cho",1,84]].map(a=>[a[0],a]));
const castPerformers=[...new Set([...Object.values(castGenreNames).flat(),...originalCastValues.keys()])].map(name=>{
 const h=C.hash(name);return originalCastValues.get(name)||[name,1+(h>>>0)%5,82+((h>>>3)%18)]});
const castByName=new Map(castPerformers.map(a=>[a[0],a])),CAST_BOARD_KEY='scopeDreamCastBoardsV2',CAST_SIZE=30;
let casting={},genre='Adventure',castBoard=[],castSearch='',lastCastBoards={};
try{const raw=JSON.parse(localStorage.getItem(CAST_BOARD_KEY)||'{}');for(const k of Object.keys(castGenreNames))if(Array.isArray(raw?.[k]))lastCastBoards[k]=raw[k].filter(n=>castByName.has(n)).slice(0,CAST_SIZE)}catch{}
function castShuffle(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function castDraw(g,previous=[],random=Math.random){
 const preferred=new Set(castGenreNames[g]||[]),old=new Set(previous),picked=[],used=new Set();
 // Sample inexpensive choices first so four roles always fit the 15-credit budget.
 const order=a=>[...castShuffle(a.filter(p=>!old.has(p[0])),random),...castShuffle(a.filter(p=>old.has(p[0])),random)];
 const take=(pool,n)=>{let c=0;for(const p of order(pool)){if(used.has(p[0]))continue;picked.push(p);used.add(p[0]);if(++c>=n)break}};
 const matching=castPerformers.filter(p=>preferred.has(p[0])),cross=castPerformers.filter(p=>!preferred.has(p[0]));
 take(matching.filter(p=>p[1]<=3),4);take(matching,20-picked.length);take(cross,CAST_SIZE-picked.length);
 if(picked.length<CAST_SIZE)take(castPerformers,CAST_SIZE-picked.length);
 return castShuffle(picked,random);
}
function refreshCastBoard(){castBoard=castDraw(genre,lastCastBoards[genre]||[]);lastCastBoards[genre]=castBoard.map(a=>a[0]);try{localStorage.setItem(CAST_BOARD_KEY,JSON.stringify(lastCastBoards))}catch{}castSearch=''}
const castFold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’']/g,'');
function renderDreamCast(){
 heading('Build Your Dream Cast','Create a fictional movie ensemble with 15 game credits across four role archetypes. Each visit brings a fresh audition shortlist; search every performer across all eras. Credits, scores and genre suggestions are fictional game mechanics, not actual pay, availability or endorsements.');
 const roles=['Lead','Co-lead','Rival','Supporting role'],chosen=Object.values(casting),cost=chosen.reduce((a,b)=>a+b[1],0);
 root.append(row(choice('Your movie genre',Object.keys(castGenreNames),genre,x=>{genre=x;refreshCastBoard();renderDreamCast()})[0],B('Shuffle casting choices',()=>{refreshCastBoard();renderDreamCast()},'primary')),row(fact('Credits left','$'+(15-cost)),fact('Roles filled',chosen.length+'/4'),fact('Casting pool',castPerformers.length+' performers')));
 const [searchLabel,search]=input('Search all actors and actresses',castSearch,'search',100),status=E('p','','muted');status.setAttribute('role','status');root.append(searchLabel,status);
 const board=E('div','','grid'),controls=[];
 const redrawOptions=()=>{
  const term=castFold(castSearch.trim()),pool=term?castPerformers.filter(a=>castFold(a[0]).includes(term)):castBoard;
  status.textContent=term?pool.length+' matching performers. Current selections stay in your cast.':castBoard.length+' fresh audition choices · genre picks and crossover performers. Search all '+castPerformers.length+' performers or shuffle again.';
  for(const [role,x] of controls){
   const selected=casting[role],available=pool.filter(a=>!chosen.some(y=>y[0]===a[0])||selected?.[0]===a[0]);if(selected&&!available.some(a=>a[0]===selected[0]))available.unshift(selected);
   const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
   x.replaceChildren(option('','Choose performer'),...available.map(a=>option(a[0],a[0]+' · $'+a[1])));x.value=selected?.[0]||'';
  }
 };
 roles.forEach(role=>{const p=card(role);let [l,x]=choice('Cast '+role,[['','Choose performer']],casting[role]?.[0]||'',v=>{
  if(v===''){delete casting[role];renderDreamCast();return}const a=castByName.get(v);if(!a||Object.entries(casting).some(([k,b])=>k!==role&&b[0]===v)){root.append(msg('Choose a different performer for each role.',true));x.value=casting[role]?.[0]||'';return}
  const after=cost-(casting[role]?.[1]||0)+a[1];if(after>15){root.append(msg('Cast budget exceeded.',true));x.value=casting[role]?.[0]||'';return}casting[role]=a;renderDreamCast();
 });controls.push([role,x]);p.append(l);board.append(p)});
 root.append(board);search.oninput=()=>{castSearch=search.value;redrawOptions()};redrawOptions();
 if(chosen.length===4)root.append(gameShare('Build Your Dream Cast',genre+' film · '+chosen.map(x=>x[0]).join(', '),C.round(chosen.reduce((a,b)=>a+b[2],0)/4)));
 root.append(B('Clear cast',()=>{casting={};renderDreamCast()}));
}
R['Build Your Dream Cast']=()=>{refreshCastBoard();renderDreamCast()};
window.addEventListener?.('pageshow',e=>{if(e.persisted&&current==='Build Your Dream Cast'){refreshCastBoard();renderDreamCast()}});
let filmQuery='',movieFilter='All films';
R['Movie Rankings']=async v=>{heading('Movie Rankings','Rate real films from the existing scene collection anonymously, maintain a private watchlist on this device, and see actual community averages. No ratings are fabricated.');await getData();let rs=await api('ratings');if(v!==serial)return;let films=[...new Map(data.movies.map(x=>[x[1],x])).values()].sort((a,b)=>a[1].localeCompare(b[1])),rated=new Map(rs.community.map(q=>[q.film,q]));S.watch??=[];const [l,x]=input('Find a film',filmQuery,'search');const [t]=choice('Filter',['All films','My watchlist','My ratings','Community ranked'],movieFilter,y=>{movieFilter=y;draw()});let list=E('div','','stack');function draw(){let q=x.value.toLowerCase();let entries=films.filter(p=>p[1].toLowerCase().includes(q)&&(movieFilter==='All films'||movieFilter==='My watchlist'&&S.watch.includes(p[1])||movieFilter==='My ratings'&&rs.mine[p[1]]||movieFilter==='Community ranked'&&rated.has(p[1])));if(movieFilter==='Community ranked')entries.sort((a,b)=>rated.get(b[1]).stars-rated.get(a[1]).stars||rated.get(b[1]).count-rated.get(a[1]).count);list.replaceChildren(E('p',entries.length+' films · first 40 displayed','muted'));entries.slice(0,40).forEach(p=>{let c=card(p[1]+' ('+p[2]+')',p[3]+' · '+(rated.has(p[1])?'Community '+rated.get(p[1]).stars+'/5 ('+rated.get(p[1]).count+' ratings)':'No community ratings yet'));let [l2,z]=choice('Your rating',[['','Unrated'],...Array.from({length:5},(_,i)=>[String(i+1),i+1+' stars'])],rs.mine[p[1]]||'');c.append(row(l2,B('Save rating',handle(async()=>{if(!z.value)throw Error('Choose 1–5 stars.');await api('rate',{film:p[1],stars:+z.value});rs=await api('ratings');rated=new Map(rs.community.map(q=>[q.film,q]));draw()},c)),B(S.watch.includes(p[1])?'Remove from watchlist':'Add to watchlist',()=>{S.watch=S.watch.includes(p[1])?S.watch.filter(x=>x!==p[1]):[...S.watch,p[1]];save();draw()})),A('Film reference',p[5]));list.append(c)});if(!entries.length)list.append(msg('No films match.'))}x.oninput=()=>{filmQuery=x.value;draw()};root.append(row(l,t),list);draw()};
// MEMBER TOOLS — explicit privacy settings, real ranked stats and selected news.
let profileCache;
R['Public Profiles']=async v=>{heading('Public Member Profiles','Create a nickname only. Public visibility is off until you opt in; the directory uses actual ranked challenge points and the same public GM code as Competition Center. Never enter a real name, contact information or private recovery key. A profile belongs to this browser’s code.');await getData();const h=await getRemote(),dir=await api('directory');if(v!==serial)return;const p=h.profile||{alias:'',nba:'',nfl:'',visible:false};profileCache=p;const [a,x]=input('Nickname',p.alias,'text',32),[b,y]=choice('Favorite basketball team',teamOpts('NBA',true),p.nba),[c,z]=choice('Favorite football team',teamOpts('NFL',true),p.nfl),[l,vis]=check('Opt in to public directory and friend requests',p.visible);const invite=new URLSearchParams(location.search).get('ref')||'';let [f,ref]=input('Referral public GM code (optional, only first profile)',invite,'text',12);root.append(row(fact('Your public GM code',h.code),fact('Ranked points',h.score),fact('Ranked entries',h.entries),fact('Monthly points',h.monthPoints||0)),row(a,b,c),l,!h.profile?f:E('p','Referral is fixed when a profile is created.','muted'),B('Save profile',handle(async()=>{await api('save_profile',{alias:x.value,visible:vis.checked,nba:y.value,nfl:z.value,referral:ref.value.trim().toLowerCase()});await open(current,false)}),'primary'),A('Personalized news',href('Personalized News')));
 let panel=card('Public ranked directory','Up to 100 opted-in members. Private profiles never appear.');dir.players.forEach((q,i)=>panel.append(put(E('div','','rankrow'),E('b',i+1),put(E('div'),E('b',q.alias),E('small','GM '+q.code+(q.nba?' · '+q.nba:'')+(q.nfl?' · '+q.nfl:''))),E('b',q.points+' pts'))));if(!dir.players.length)panel.append(E('p','No public profiles yet.'));root.append(panel)
};
R['Friends & Challenges']=async v=>{heading('Friends & Private Challenges','Opt into a public nickname and exchange only public GM codes. Friend requests require acceptance. Compare the same ranked dates with the existing head-to-head challenge; no private messages or recovery keys are exposed.');const h=await getRemote(),d=await api('directory');if(v!==serial)return;root.append(row(fact('Your public code',h.code),A('Set public profile',href('Public Profiles'))));let [l,x]=input('Friend’s public GM code','','text',12);root.append(row(l,B('Send request',handle(async()=>{await api('friend_request',{code:x.value.trim().toLowerCase()});await open(current,false)}),'primary')));let p=card('Friends and requests');for(let f of d.friends){let panel=card(f.alias,'GM '+f.code+' · '+(f.accepted?'Friends':f.incoming?'Incoming request':'Request sent'));let links=row();if(f.accepted)links.append(A('Compare ranked scores','./football.html?competition=Head%20to%20Head&opponent='+encodeURIComponent(f.code)+'#home'),B('Copy challenge link',handle(()=>copy(new URL('./football.html?competition=Head%20to%20Head&opponent='+h.code+'#home',location.href).href))));else if(f.incoming)links.append(B('Accept',handle(async()=>{await api('friend_accept',{code:f.code});await open(current,false)}),'primary'));links.append(B(f.accepted?'Remove friend':'Decline / cancel',handle(async()=>{await api('friend_remove',{code:f.code});await open(current,false)})));panel.append(links);p.append(panel)}if(!d.friends.length)p.append(E('p','No friend requests yet.'));root.append(p)
};
R['Referral Competition']=async v=>{heading('Referral Competition','Opt in to your public profile, share your referral link and invite new Playbook members. One referring code is recorded only when a new browser profile is first created. Counts reflect profiles, not verified people or paid Substack subscribers; no prizes.');const h=await getRemote();if(v!==serial)return;let invite=new URL(href('Public Profiles',{ref:h.code}),location.href).href;root.append(row(fact('Your referrals',h.profile?.referrals||0),fact('Your public code',h.code)),h.profile?.visible?row(B('Copy referral link',handle(()=>copy(invite)),'primary'),B('Share invitation',handle(()=>share('Public Profiles',{ref:h.code})))):A('Opt into public profile first',href('Public Profiles')));
 let p=card('Referral standings');h.referralRanks.forEach((q,i)=>p.append(put(E('div','','rankrow'),E('b',i+1),E('span',q.alias),E('b',q.referrals))));if(!h.referralRanks.length)p.append(E('p','No referrals yet.'));root.append(p,A('Subscribe to The Full Scope separately','https://thefullscope.substack.com/subscribe'))
};
R['Personalized News']=async v=>{heading('Personalized Team News','Choose favorite teams. The news filter fetches currently available ESPN headlines, selects team-tagged or matching headlines and links to official team pages. An unavailable feed never becomes fabricated news.');await getData();let h;try{h=await getRemote()}catch{h={profile:null}}if(v!==serial)return;let fav=S.favorites||{nba:h.profile?.nba||'',nfl:h.profile?.nfl||''};let [a,x]=choice('Favorite NBA team',teamOpts('NBA',true),fav.nba),[b,y]=choice('Favorite NFL team',teamOpts('NFL',true),fav.nfl);root.append(row(a,b),B('Save preferences and refresh',()=>{localSave('favorites',{nba:x.value,nfl:y.value});open(current,false)},'primary'),A('Edit member profile',href('Public Profiles')));
 let feeds=E('div','','grid');root.append(feeds);for(let sp of ['NBA','NFL']){let k=fav[sp.toLowerCase()],t=data[sp].teams[k],p=card(t?.name||sp,(t?'Team feed · ':'League feed · ')+'ESPN headlines');feeds.append(p);if(t)p.append(A('Official team page',t.link));let loading=E('p','Fetching headlines…');p.append(loading);try{const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+(sp==='NBA'?'basketball/nba':'football/nfl')+'/news?limit=35',{signal:AbortSignal.timeout(10000),credentials:'omit'});if(!res.ok)throw Error();let j=await res.json(),a=j.articles||[];let words=t?t.name.toLowerCase().split(' '):[],nick=words.at(-1);let matches=t?a.filter(q=>JSON.stringify(q.categories||[]).toLowerCase().includes(t.name.toLowerCase())||String(q.headline||'').toLowerCase().includes(nick)):a;loading.remove();if(!matches.length){p.append(E('p','No matching team headlines in this feed today.'));if(t)p.append(A('Browse all '+sp+' news','https://www.espn.com/'+sp.toLowerCase()+'/'))}for(let q of matches.slice(0,10)){let url=q.links?.web?.href;if(q.headline&&url)p.append(A(q.headline,url,'btn'))}}catch{loading.textContent='Live feed is temporarily unavailable. Use the official team or league links.';p.append(A('League news','https://www.espn.com/'+sp.toLowerCase()+'/'))}}
};
function reportDay(now=new Date()){return now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}
function reportShift(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function reportRange(now=new Date()){const today=reportDay(now),weekday=new Date(today+'T12:00:00Z').getUTCDay(),start=reportShift(today,-((weekday+6)%7));return {start,end:today}}
function reportEntries(s,range){return (Array.isArray(s?.activity)?s.activity:[]).filter(x=>typeof x?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.date>=range.start&&x.date<=range.end).slice(0,10)}
function reportNumber(n){return typeof n==='number'&&Number.isFinite(n)?String(n):'Unavailable'}
function reportText(h,s,includeLocal=false,now=new Date()){const range=reportRange(now),entries=reportEntries(s,range);return ['THE FULL SCOPE · WEEKLY GM REPORT CARD','Week to date (Eastern): '+range.start+' through '+range.end,'Ranked challenge points this calendar week: '+reportNumber(h?.weekly),'All-time ranked points: '+reportNumber(h?.score),'Ranked entries: '+reportNumber(h?.entries),'Verified prediction points: '+reportNumber(h?.predictions),...(includeLocal?['Local Playbook highlights (self-reported):',...entries.map(x=>String(x.date)+' · '+String(x.title||'Activity').replace(/[\r\n]/g,' ').slice(0,100)+' · '+String(x.score??'').replace(/[\r\n]/g,' ').slice(0,30)),...(!entries.length?['No local activity recorded this week.']:[])]:[]),'https://therotationnba.github.io/draft/'].join('\n')}
function weeklyGMReminder(time,now=new Date()){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(+now))throw Error('Choose a valid reminder time.');const date=new Date(now),weekday=date.getDay(),[hour,minute]=time.split(':').map(Number);date.setDate(date.getDate()+((7-weekday)%7));date.setHours(hour,minute,0,0);if(date<=now)date.setDate(date.getDate()+7);const start=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('')+'T'+time.replace(':','')+'00',stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Full Scope//Weekly GM Report Card//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:weekly-gm-report-card@therotationnba.github.io','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY=SU','SUMMARY:Review your Full Scope weekly GM report','DESCRIPTION:Open Weekly Performance and review your ranked points.','URL:https://therotationnba.github.io/draft/playbook.html?view=Weekly%20Performance','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Review your weekly GM report','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
R['Weekly Performance']=async v=>{heading('Weekly Performance · GM Report Card','Review your actual ranked week and choose what to share. Automated email is not enabled: there is no connected transactional mailing provider or verified subscriber-consent service. No email address is collected.');let h=null;if(/^[0-9a-f]{64}$/.test(tokenIfSaved())){try{h=await getRemote()}catch{}}if(v!==serial)return;const range=reportRange(),entries=reportEntries(S,range);root.append(E('p','Week to date (Eastern): '+range.start+' through '+range.end,'muted'),row(fact('Week points',reportNumber(h?.weekly)),fact('All-time points',reportNumber(h?.score)),fact('Prediction points',reportNumber(h?.predictions))),...(!h?[msg('Ranked points unavailable. Join a ranked competition or retry online. Local report tools still work.')]:[]),...entries.map(x=>listRow(x.title,x.date+' · '+x.score+' · '+x.detail)));let [inc,include]=check('Include local Playbook activity in shared report',false),[l,x]=area('Private report preview','',6000);x.readOnly=true;const update=()=>{x.value=reportText(h,S,include.checked)};include.onchange=update;update();root.append(inc,l,row(B('Copy weekly report',handle(()=>copy(x.value)),'primary'),B('Prepare email in your mail app',()=>{location.href='mailto:?subject='+encodeURIComponent('My Full Scope weekly GM report card')+'&body='+encodeURIComponent(x.value)}),B('Download report',()=>download(new Blob([x.value],{type:'text/plain'}),'full-scope-weekly-report.txt'))));let [reminderLabel,time]=input('Weekly reminder time (your local time)','20:00','time');let status=msg('Optional calendar reminder. Import the file to activate; cancel or edit it in your calendar. No background email or push is sent by The Full Scope.');root.append(card('Weekly reminder','A Sunday evening calendar reminder can prompt you to review or share your report before the next ranked week.'),reminderLabel,B('Download weekly calendar reminder',handle(()=>{download(new Blob([weeklyGMReminder(time.value)],{type:'text/calendar;charset=utf-8'}),'full-scope-weekly-report.ics');status.textContent='Reminder file downloaded. Import it into your calendar.'})),status,A('Manage followed-team and player alerts','./sports-center.html?view=my'))};
function tokenIfSaved(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
function download(blob,name){const a=E('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function drawGraphic(canvas,title,detail,score){const ctx=canvas.getContext('2d');canvas.width=1200;canvas.height=630;const gradient=ctx.createLinearGradient(0,0,1200,630);gradient.addColorStop(0,'#0b3743');gradient.addColorStop(.55,'#112139');gradient.addColorStop(1,'#63234c');ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,630);ctx.strokeStyle='#80f6d9';ctx.lineWidth=6;ctx.strokeRect(28,28,1144,574);ctx.fillStyle='#83f8dd';ctx.font='800 32px system-ui';ctx.fillText('THE FULL SCOPE  •  PLAYBOOK',65,95);ctx.fillStyle='#ffb27e';ctx.font='900 105px system-ui';ctx.fillText(String(score||'GM').slice(0,16),65,240);ctx.fillStyle='#fff';ctx.font='800 48px system-ui';ctx.fillText(title.slice(0,40),65,315);ctx.font='27px system-ui';let lines=[],line='';for(let w of String(detail).split(/\s+/)){if(ctx.measureText((line+' '+w).trim()).width>1040){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line);lines.slice(0,5).forEach((s,i)=>ctx.fillText(s,65,370+i*40));ctx.fillStyle='#a9d9e0';ctx.font='22px system-ui';ctx.fillText('therotationnba.github.io/draft  •  '+day()+'  •  Local results are self-reported',65,570)}
R['Shareable Graphics']=async v=>{heading('Shareable Results Graphics','Generate a branded PNG from your actual last local Playbook result or verified ranked points. Practice/entertainment results are marked self-reported. The site does not upload your graphic automatically.');let h;try{h=await getRemote()}catch{h=null}if(v!==serial)return;let entries=[...(S.activity||[]).slice(0,10),...(h?[{title:'Ranked Challenge',detail:h.entries+' completed entries · all-time server total',score:h.score+' pts'},{title:'Full Scope Championship',detail:'Server-verified monthly total · current competition month',score:(h.monthPoints||0)+' pts'}]:[])];if(!entries.length){root.append(card('No result to share yet','Complete a Playbook challenge or play the ranked Daily Challenge.'),A('Daily challenge','./football.html?competition=Daily%20Challenge#home'));return}let c=E('canvas');c.setAttribute('aria-label','Share graphic preview');let [l,x]=choice('Result',entries.map((q,i)=>[String(i),q.title]),'0',i=>{let q=entries[+i];drawGraphic(c,q.title,q.detail,q.score)});let q=entries[0];drawGraphic(c,q.title,q.detail,q.score);root.append(l,c,row(B('Save PNG',()=>c.toBlob(blob=>blob&&download(blob,'full-scope-result.png'),'image/png'),'primary'),B('Copy site link',handle(()=>copy(new URL('./football.html#home',location.href).href)))))
};
const featureList=['Historical Redraft','Start, Bench, Cut','Guess the Movie','Sports Connections','$15 Dream Team','Trade Deadline Frenzy','Blind Player Rankings'];
function dailyFeature(){return featureList[Math.floor(Date.parse(day())/86400000)%featureList.length]}
feature.append(A('Featured today: '+dailyFeature(),href(dailyFeature())),A('Ranked daily challenge','./football.html?competition=Daily%20Challenge#home'));
initDiscovery();
let initial=new URLSearchParams(location.search).get('view')||'Franchise Takeover';if(!views.includes(initial))initial=views[0];open(initial,false);
window.scopePlaybookViews=views;
})();
+p[2]+' · subjective rating '+p[3],B('Add',()=>{linePicks.push(p);drawLineup(mode)},'',!can)))}
 root.append(grid(selected,cards));if(m.complete){let opp=[];for(const [pos,n] of Object.entries(C.roles[lineSport]))for(let i=0;i<n;i++){let options=C.legends[lineSport].filter(p=>p[1]===pos&&!opp.includes(p)).sort((a,b)=>a[2]-b[2]||b[3]-a[3]);opp.push(options[0])}for(const p of C.legends[lineSport].slice().sort((a,b)=>b[3]-a[3])){let i=opp.findIndex(o=>o[1]===p[1]&&o[3]<p[3]);if(i>=0&&!opp.includes(p)&&C.lineup(lineSport,opp,limit).cost-opp[i][2]+p[2]<=limit)opp[i]=p}const r=C.lineup(lineSport,opp,limit);root.append(card('Rival lineup',opp.map(x=>x[0]).join(' · ')),msg('Your model score '+m.power+' · Rival '+r.power+' · '+(m.power===r.power?'Tie':m.power>r.power?'You win the comparison':'Rival wins the comparison')),gameShare(mode,lineSport+' · '+linePicks.map(x=>x[0]).join(', '),m.power))}
 if(greatest){clearInterval(timer);timer=setInterval(()=>{if(current!=='Greatest Team Ever')return clearInterval(timer);if(linePool?.date!==day())drawLineup(mode)},30000)}
}
R['Greatest Team Ever']=()=>drawLineup('Greatest Team Ever');R['$15 Dream Team']=()=>drawLineup('$15 Dream Team');
R['GM Report Card']=()=>{heading('GM Report Card','Your saved Playbook franchise, deadline and activity. Grades are from our stated entertainment models, not official team evaluations.');if(S.takeover){let s=S.takeover;root.append(summary(s),...s.history.map(r=>listRow(String(r.season),r.wins+'–'+r.losses+' · '+r.grade+' · '+(r.title?'Title':r.rounds+' playoff rounds'))),A('Resume Franchise Takeover',href('Franchise Takeover')))}else root.append(card('No franchise yet','Start a career and the report card will appear.'),A('Start Franchise Takeover',href('Franchise Takeover')));if(S.frenzy)root.append(card('Trade Deadline',C.stats(S.frenzy.s).quality+' contract-value proxy'));root.append(A('NBA trade and draft grades','./?sport=basketball#trade'),A('NFL trade and draft grades','./football.html#trade'),A('See ranked competition dashboard','./football.html?competition=My%20Dashboard#home'))};
// FAN ARENA — ranked server tournaments, opinion votes and original puzzles.
let tournamentWeek='current';
R['Full Scope Tournament']=async v=>{heading('Full Scope Tournament','The weekly eight-seat bracket uses real ranked Daily Challenge results. Register Monday–Thursday (Eastern), play Friday through Sunday for quarterfinals, semifinals and final. Higher score advances; ties favor the earlier completed entry. Missing scores lose to completed scores; no real-money prizes.');let t=await api('tourney',{week:tournamentWeek});if(v!==serial)return;root.append(row(fact('Week begins',t.week),fact('Entrants',t.registered+'/8'),fact('Winner',t.winner||'Pending')),row(choice('Bracket week',[['current','Current week'],['previous','Previous week']],tournamentWeek,x=>{tournamentWeek=x;open(current,false)})[0],A('Play today’s ranked challenge','./football.html?competition=Daily%20Challenge#home')));
 if(t.registration&&tournamentWeek==='current')root.append(B(t.joined?'Registered':'Join this week’s bracket',handle(async()=>{await api('tourney_join');open(current,false)}),'primary',t.joined));else if(t.joined)root.append(msg('You registered for this bracket.'));if(!t.matches.length)root.append(card('Bracket not seeded yet','At least two registrations and the Friday start are required. If registration has closed with fewer than two, this week will not produce a champion.'),A('Create a public GM profile',href('Public Profiles')));
 else{let g=E('div','','pbTournamentGrid');for(const round of [...new Set(t.matches.map(r=>r.round))].sort((a,b)=>Number(a)-Number(b))){let column=E('section','','pbTournamentRound');column.append(E('h3',({1:'Quarterfinals',2:'Semifinals',3:'Final'})[round]||'Round '+round));for(const r of t.matches.filter(m=>m.round===round)){let p=card(r.date);for(const [name,score] of [[r.a,r.a_score],[r.b,r.b_score]]){const line=listRow(name||'Awaiting opponent',score==null?'Awaiting entry':score+' points');if(r.winner&&name===r.winner)line.classList.add('pbWinner');p.append(line)}p.append(E('p',r.winner?'Advances: '+r.winner:'Awaiting final score','muted'));column.append(p)}g.append(column)}root.append(g)}
};
const sbcTopics={'nba-legends':['Michael Jordan','LeBron James','Kobe Bryant'],'nba-guards':['Stephen Curry','Magic Johnson','Oscar Robertson'],'nba-centers':['Kareem Abdul-Jabbar','Hakeem Olajuwon','Shaquille O’Neal'],'nfl-qbs':['Tom Brady','Joe Montana','Peyton Manning'],'nfl-rbs':['Barry Sanders','Walter Payton','Jim Brown'],'nfl-wrs':['Jerry Rice','Randy Moss','Larry Fitzgerald']};let sbcTopic='nba-legends';
R['Start, Bench, Cut']=async v=>{heading('Start, Bench, Cut','Pick one of each. Vote once per matchup with your browser GM code, then compare your choices with actual community votes.');let z=await api('sbc_results',{topic:sbcTopic});if(v!==serial)return;let p=sbcTopics[sbcTopic];root.append(choice('Matchup',Object.entries(sbcTopics).map(([k,v])=>[k,v.join(' / ')]),sbcTopic,val=>{sbcTopic=val;open(current,false)})[0]);
 if(!z.mine){let picks=p.map((x,i)=>[String(i),x]);const [a,x]=choice('Start',picks,'0'),[b,y]=choice('Bench',picks,'1'),[c,w]=choice('Cut',picks,'2');root.append(row(a,b,c),B('Cast permanent vote',handle(async()=>{if(new Set([x.value,y.value,w.value]).size!==3)throw Error('Choose each player once.');await api('sbc',{topic:sbcTopic,start:+x.value,bench:+y.value,cut:+w.value});open(current,false)}),'primary'))}
 const panel=card('Community choices',z.total+' votes');for(let i=0;i<3;i++){panel.append(E('h3',p[i]),E('p','Start '+(z.starts[i]||0)+' · Bench '+(z.benches[i]||0)+' · Cut '+(z.cuts[i]||0)));let meter=E('div','','meter'),bar=E('i');bar.style.width=(z.total?100*(z.starts[i]||0)/z.total:0)+'%';meter.append(bar);panel.append(meter)}if(z.mine)panel.append(msg('Your choice: Start '+p[z.mine[0]]+' · Bench '+p[z.mine[1]]+' · Cut '+p[z.mine[2]]));root.append(panel)
};
let blindSport='NBA',blind=null;
function drawBlind(){heading('Blind Player Rankings','Five players arrive one at a time. Assign each to an unused rank without knowing who is next. The final list is entirely yours; the optional comparison uses subjective game values.');
 if(!blind){root.append(choice('Sport',['NBA','NFL'],blindSport,x=>blindSport=x)[0],B('Deal five secret players',()=>{blind={sport:blindSport,players:C.shuffle(C.legends[blindSport],Date.now()).slice(0,5),slots:Array(5).fill(null),i:0};drawBlind()},'primary'));return}
 const b=blind,p=b.players[b.i];if(p)root.append(card('Rank this player now',p[0]+' · '+p[1]),row(...b.slots.map((x,i)=>B('#'+(i+1),()=>{b.slots[i]=p;b.i++;drawBlind()},'',!!x))));let board=card('Your rankings');b.slots.forEach((x,i)=>board.append(listRow('#'+(i+1),x?x[0]:'Unassigned')));root.append(board);if(!p){let expected=b.players.slice().sort((a,b)=>b[3]-a[3]);let score=Math.max(0,100-10*b.slots.reduce((a,x,i)=>a+Math.abs(expected.indexOf(x)-i),0));root.append(gameShare('Blind Player Rankings',b.sport+' · '+b.slots.map(x=>x[0]).join(' / '),score+'/100'),B('New round',()=>{blind=null;drawBlind()}))}
}
R['Blind Player Rankings']=drawBlind;
const connections={
 'Sports Connections':[
 [['NBA: Spurs champions',['Tim Duncan','Manu Ginóbili','Tony Parker','David Robinson']],['NFL: quarterbacks',['John Elway','Joe Montana','Dan Marino','Brett Favre']],['NBA: 1996 draft classmates',['Allen Iverson','Kobe Bryant','Ray Allen','Steve Nash']],['NFL: wide receivers',['Jerry Rice','Randy Moss','Calvin Johnson','Larry Fitzgerald']]],
 [['NBA: centers',['Hakeem Olajuwon','Shaquille O’Neal','Patrick Ewing','Kareem Abdul-Jabbar']],['NFL: running backs',['Barry Sanders','Walter Payton','Emmitt Smith','Jim Brown']],['NBA: 2003 draft classes',['LeBron James','Dwyane Wade','Chris Bosh','Carmelo Anthony']],['NFL: 2020 draft QBs',['Joe Burrow','Justin Herbert','Jalen Hurts','Jordan Love']]],
 [['NBA: Chicago Bulls 1990s title core',['Michael Jordan','Scottie Pippen','Dennis Rodman','Toni Kukoč']],['NFL: tight ends',['Rob Gronkowski','Tony Gonzalez','Shannon Sharpe','Antonio Gates']],['NBA: 2011 draft class',['Kyrie Irving','Klay Thompson','Kawhi Leonard','Jimmy Butler']],['NFL: defense greats',['Reggie White','Lawrence Taylor','Ray Lewis','Deion Sanders']]]
 ],
 'Cinema Connections':[
 [['Directed by Steven Spielberg',['Jaws','Jurassic Park','E.T. the Extra-Terrestrial','Close Encounters of the Third Kind']],['Directed by Christopher Nolan',['Inception','Interstellar','Dunkirk','The Prestige']],['Starring Tom Hanks',['Forrest Gump','Cast Away','Philadelphia','The Green Mile']],['Animated Pixar features',['Toy Story','Finding Nemo','Ratatouille','WALL-E']]],
 [['Directed by Alfred Hitchcock',['Psycho','Vertigo','Rear Window','North by Northwest']],['Directed by Martin Scorsese',['Goodfellas','Casino','The Departed','Raging Bull']],['Starring Harrison Ford',['Witness','Air Force One','The Fugitive','Blade Runner']],['Animated Disney features',['Aladdin','The Little Mermaid','Beauty and the Beast','The Lion King']]],
 [['Directed by James Cameron',['Titanic','Avatar','The Terminator','Aliens']],['Starring Denzel Washington',['Training Day','Remember the Titans','Inside Man','Man on Fire']],['Directed by Peter Jackson',['The Fellowship of the Ring','The Two Towers','The Return of the King','King Kong (2005)']],['Animated Pixar features',['Up','Inside Out','Coco','Cars']]]
 ]};
let conState={};
function drawConnections(mode){let bank=connections[mode];if(!conState[mode])conState[mode]={index:0,selected:[],solved:[],tries:4};const s=conState[mode],puzzle=bank[s.index%bank.length],remaining=puzzle.flatMap(([k,items],i)=>s.solved.includes(i)?[]:items);heading(mode,'Find four groups of four from sixteen names. Four incorrect guesses allowed. These are original factual-association puzzles, separate from the 250-question banks.');
 root.append(row(fact('Puzzle',s.index+1),fact('Groups',s.solved.length+'/4'),fact('Mistakes left',s.tries)));for(let i of s.solved)root.append(card(puzzle[i][0],puzzle[i][1].join(' · ')));
 if(s.tries>0&&remaining.length){let g=E('div','','choice-grid');for(const word of C.shuffle(remaining,mode+s.index))g.append(B(word,()=>{if(s.selected.includes(word))s.selected=s.selected.filter(x=>x!==word);else if(s.selected.length<4)s.selected.push(word);drawConnections(mode)},s.selected.includes(word)?'on':''));root.append(g,row(B('Submit group',()=>{let i=puzzle.findIndex(([,items])=>items.every(x=>s.selected.includes(x)));if(i>=0&&!s.solved.includes(i)){s.solved.push(i)}else s.tries--;s.selected=[];drawConnections(mode)},'primary',s.selected.length!==4),B('Clear',()=>{s.selected=[];drawConnections(mode)})))}
 else {if(s.tries===0&&remaining.length){root.append(msg('Out of guesses. See the remaining groups.'),...puzzle.filter((_,i)=>!s.solved.includes(i)).map(x=>card(x[0],x[1].join(' · '))))}root.append(gameShare(mode,s.solved.length+' groups solved',s.solved.length*25),B('Next puzzle',()=>{conState[mode]={index:s.index+1,selected:[],solved:[],tries:4};drawConnections(mode)}))}
}
R['Sports Connections']=()=>drawConnections('Sports Connections');R['Cinema Connections']=()=>drawConnections('Cinema Connections');
// Staff-published interactive cards share one secure ballot system.
const labels={'Predict the Season':['Prediction'],'Survivor Challenge':['Survivor'],'Agree or Disagree':['Agree/Disagree','Trivia Vote'],'Receipt Check':['Prediction'],'The Rotation Awards':['Awards'],'Interactive Magazine':['Article','Mailbag','Featured Challenge','Agree/Disagree','Trivia Vote'],'Player of the Week':['Player of Week'],'Movie Bracket Battles':['Movie Bracket'],'Oscar Predictor':['Prediction'],'Featured Challenge':['Featured Challenge','Article','Prediction']};
function cardsView(c,mode){let p=card(c.title,c.body||'');p.append(E('small',c.kind+' · '+(c.resolved?'Resolved':c.closed?'Closed':'Closes '+new Date(c.closes).toLocaleString())+(c.season?' · '+c.season:'')));
 if(c.link)p.append(row(A('Open linked article or challenge',c.link)));
 const total=Object.values(c.counts||{}).reduce((n,v)=>n+Number(v),0);let choices=c.choices||[];if(choices.length){for(let [i,x] of choices.entries()){let count=Number(c.counts?.[i]||0),line=listRow(x,(c.resolved?.includes(i)?'✓ Outcome · ':'')+count+' vote'+(count===1?'':'s'),(!c.closed&&!c.resolved&&c.vote==null&&mode!=='Receipt Check')?B('Choose',handle(async()=>{await api('vote',{id:c.id,choice:i});await open(current,false)},p)):null);p.append(line)}p.append(E('small',total+' votes'+(c.vote==null?'':' · Your pick: '+choices[c.vote])));if(c.resolved&&c.kind==='Prediction'&&c.vote!=null)p.append(msg(c.resolved.includes(c.vote)?'Correct! +100 prediction points':'Incorrect prediction · 0 points'));if(c.source)p.append(A('Verified outcome source',c.source))}
 return p
}
async function editorial(mode,v){const desc={
 'Predict the Season':'Vote on real season predictions, standings and award questions as staff publishes them. Correct resolved predictions add 100 points. The two initial championship ballots are live; further categories require official participants and staff resolution.',
 'Survivor Challenge':'Pick one team per published weekly round. You cannot reuse a team in the same season; once a verified round eliminates your pick your run ends. Staff creates each round before play and records the verified winning teams. No betting or prizes.',
 'Agree or Disagree':'Vote in staff-published interactive article questions. Nick’s genuine Hot Takes are also available in the existing Competition Center.',
 'Receipt Check':'Review real resolved predictions and source links. This screen never invents a forecast or says Nick predicted something he did not.',
 'The Rotation Awards':'Community awards ballots. Results are fan choices, not official league awards.',
 'Interactive Magazine':'Open official Rotation editions plus staff-published interactive articles, polls and challenge links. Copy a deep link from any Playbook feature to insert into a Substack article.',
 'Player of the Week':'Nick and staff publish a shortlist. Readers can vote and compare their favorite with Nick’s actual published selection.',
 'Movie Bracket Battles':'Vote in actual community film matchups or run your own local single-elimination tournament from the scene collection. Staff can close each public round and publish the next pairing.',
 'Oscar Predictor':'Staff can publish prediction ballots once official nominees and categories are known. Resolved picks earn 100 prediction points. Make a private preliminary list now; it is separate from official ballots.',
 'Featured Challenge':'A rotating daily featured activity and staff-featured article or challenge links. Your practice scores are separate from the ranked competition.'
 };heading(mode,desc[mode]);let h=await getRemote();if(v!==serial)return;let c=h.cards.filter(x=>labels[mode].includes(x.kind));if(mode==='Receipt Check')c=c.filter(x=>x.resolved);if(mode==='Oscar Predictor')c=c.filter(x=>/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Predict the Season')c=c.filter(x=>!/oscar|academy award/i.test(x.title+' '+x.season));if(mode==='Featured Challenge')c=c.filter(x=>x.featured);if(['Predict the Season','Oscar Predictor','Receipt Check'].includes(mode))root.append(row(fact('Verified prediction points',h.predictions)));
 if(mode==='Interactive Magazine')root.append(row(A('The Rotation editions','./football.html#magazines'),A('The Full Scope archive','https://thefullscope.substack.com/archive'),B('Copy playbook link',handle(()=>share(current)))));
 if(mode==='Agree or Disagree'||mode==='Receipt Check')root.append(A('Nick’s genuine Hot Takes and outcomes','./football.html?competition=Nick%E2%80%99s%20Hot%20Takes#home'));if(mode==='Receipt Check'&&h.nickReceipts?.length){let receipts=card('Nick’s resolved Hot Takes');h.nickReceipts.forEach(t=>receipts.append(listRow(t.title,t.sport+' · Outcome: '+t.outcome+' · '+t.body)));root.append(receipts)}
 if(mode==='Movie Bracket Battles')root.append(B('Start your personal movie bracket',()=>drawMovieBracket(),'primary'));
 if(mode==='Oscar Predictor'){let [l,x]=area('Private preliminary Oscar picks',S.oscars||'',1500);root.append(l,B('Save private draft',()=>{localSave('oscars',x.value);root.append(msg('Preliminary picks saved on this device.'))}))}
 if(mode==='Survivor Challenge')root.append(A('View live schedule and scores','./football.html#home'));
 if(mode==='Featured Challenge'){let v=dailyFeature();root.append(A('Today: '+v,href(v),'btn primary'))}
 if(!c.length)root.append(card('Awaiting editorial content',mode==='Receipt Check'?'Completed, verified predictions will appear here.':'This feature is ready for an administrator to publish the first round or article. Nothing has been fabricated.'));else root.append(grid(...c.map(x=>cardsView(x,mode))));
}
for(const mode of Object.keys(labels))R[mode]=v=>editorial(mode,v);
async function inboxView(mode,v){heading(mode,mode==='Feedback & Bug Reports'?'Send a private issue to the site administrators. Include a page name, steps and device/browser (not passwords, recovery keys or personal contact details).':'Submit a question or mailbag idea for Nick. Staff reviews it privately. You can opt in to being considered for editorial publication; private details should never be entered.');let [l,x]=input('Title',''),[b,y]=area('Details',''),[c,z]=check('Allow staff to feature this submission publicly after review',false);let [f,k]=choice('Type',['Feedback','Bug report'],'Feedback');if(mode==='Feedback & Bug Reports')root.append(f);
 put(root,l,b,mode==='Feedback & Bug Reports'?null:c,B('Submit privately',handle(async()=>{if(x.value.trim().length<3||y.value.trim().length<3)throw Error('Enter a title and details.');await api('submit_inbox',{kind:mode==='Feedback & Bug Reports'?k.value:mode,title:x.value.trim(),body:y.value.trim(),consent:mode==='Feedback & Bug Reports'?false:z.checked});root.append(msg('Sent to the administrator desk.'));x.value='';y.value='';z.checked=false}),'primary'));
 try{let entries=await api('my_inbox');if(v!==serial)return;let p=card('Your submission status','Visible only in this browser.');entries.forEach(x=>p.append(listRow(x.kind+' · '+x.title,x.status+(x.reply?' · '+x.reply:''))));if(!entries.length)p.append(E('p','No submissions yet.'));root.append(p)}catch(e){if(v===serial)root.append(msg('Submission history unavailable.',true))}
}
R['Ask Nick']=v=>inboxView('Ask Nick',v);R['Reader Mailbag']=v=>inboxView('Reader Mailbag',v);R['Feedback & Bug Reports']=v=>inboxView('Feedback & Bug Reports',v);
// END CREDIT TAKES — uses the existing original movie scene questions, never expands the trivia bank.
let scenes=null,sceneGenre='All';
function drawGuess(){heading('Guess the Movie','Identify the film from an original scene description. Reuses the 203 context clues already approved for Script Flip; no new copyrighted dialogue or quote records. Five questions per practice round.');const list=data.movies,genres=['All',...new Set(list.map(x=>x[3]))];if(!scenes){root.append(choice('Genre',genres,sceneGenre,v=>sceneGenre=v)[0],B('Start five film clues',()=>{let pool=list.filter(x=>sceneGenre==='All'||x[3]===sceneGenre);let qs=C.shuffle(pool,Date.now()).slice(0,5);scenes={questions:qs,i:0,score:0,answered:false};drawGuess()},'primary'));return}
 const g=scenes,q=g.questions[g.i];if(!q){root.append(row(fact('Final score',g.score),fact('Questions',g.questions.length)),gameShare('Guess the Movie','Original scene clues · '+g.questions.length+' questions',g.score+'/'+g.questions.length*100),B('Play again',()=>{scenes=null;drawGuess()}));return}
 const opts=C.shuffle([q[1],...C.shuffle([...new Map(list.filter(x=>x[1]!==q[1]).map(x=>[x[1],x])).values()],q[0]+g.i).slice(0,3).map(x=>x[1])],q[1]).filter((x,i,a)=>a.indexOf(x)===i);root.append(row(fact('Question',g.i+1+'/'+g.questions.length),fact('Score',g.score)),card('Name the film',q[0]));let board=stack(...opts.map(x=>B(x,()=>{if(g.answered)return;g.answered=x;if(x===q[1])g.score+=100;drawGuess()},g.answered&&x===q[1]?'on':'',!!g.answered)));root.append(board);if(g.answered){root.append(msg((g.answered===q[1]?'Correct!':'Answer: '+q[1])+' · '+q[2]),A('Film reference',q[5]),B('Next question',()=>{g.i++;g.answered=false;drawGuess()},'primary'))}
}
R['Guess the Movie']=async v=>{await getData();if(v===serial)drawGuess()};
let movieBracket=null,movieGenre='All';
async function drawMovieBracket(){await getData();if(current!=='Movie Bracket Battles')return;heading('Your Movie Bracket','Select your favorite film in each matchup. Eight-film, three-round local bracket. Community voting is separate.');let films=[...new Map(data.movies.map(x=>[x[1],x])).values()];let genres=['All',...new Set(films.map(x=>x[3]).filter(x=>films.filter(q=>q[3]===x).length>=8))];if(!movieBracket){root.append(choice('Genre',genres,movieGenre,x=>movieGenre=x)[0],B('Start bracket',()=>{const choices=C.shuffle(films.filter(x=>movieGenre==='All'||x[3]===movieGenre),Date.now()).slice(0,8).map(x=>x[1]);movieBracket=C.bracket(choices,'movie');drawMovieBracket()},'primary'));return}
 const b=movieBracket;if(!b.done){root.append(row(fact('Round',b.round),fact('Matchups left',b.remaining.length/2)),grid(...b.remaining.slice(0,2).map((x,i)=>put(card(x),B('Advance',()=>{C.bracketPick(b,i);drawMovieBracket()},'primary')))))}else root.append(card('Your champion',b.champion),gameShare('Movie Bracket Battles','My movie champion: '+b.champion,'Champion'),B('New bracket',()=>{movieBracket=null;drawMovieBracket()}));let hist=card('Tournament results');b.history.forEach(x=>hist.append(listRow('Round '+x.round,x.a+' vs '+x.b+' · '+x.win+' advanced')));root.append(hist,A('Community movie votes',href('Movie Bracket Battles')))
}
// Fantasy casting ideas from many film genres and eras. All ratings and credits are fixed, fictional game values.
const castGenreNames={
 "Action": [
  "Denzel Washington",
  "Keanu Reeves",
  "Michelle Yeoh",
  "Harrison Ford",
  "Samuel L. Jackson",
  "Charlize Theron",
  "Tom Cruise",
  "Jackie Chan",
  "Donnie Yen",
  "Jason Statham",
  "Idris Elba",
  "Emily Blunt",
  "Angela Bassett",
  "Linda Hamilton",
  "Sigourney Weaver",
  "Uma Thurman",
  "Arnold Schwarzenegger",
  "Sylvester Stallone",
  "Bruce Willis",
  "Sanaa Lathan",
  "Sofia Boutella",
  "Daniel Craig",
  "Maggie Q",
  "Iko Uwais",
  "Jet Li",
  "Gina Torres",
  "Michael B. Jordan",
  "Ana de Armas",
  "Rebecca Ferguson",
  "Liam Neeson",
  "Cynthia Erivo",
  "Dave Bautista",
  "Viggo Mortensen",
  "Kate Beckinsale",
  "John David Washington"
 ],
 "Adventure": [
  "Harrison Ford",
  "Michelle Yeoh",
  "Brendan Fraser",
  "Dwayne Johnson",
  "Margot Robbie",
  "Hugh Jackman",
  "Keira Knightley",
  "Orlando Bloom",
  "Zoe Saldaña",
  "Chris Pratt",
  "Karen Gillan",
  "Karen Allen",
  "Rachel Weisz",
  "Antonio Banderas",
  "Penélope Cruz",
  "Pierce Brosnan",
  "Lupita Nyong’o",
  "John Boyega",
  "Simu Liu",
  "Tom Holland",
  "Zendaya",
  "Jacob Elordi",
  "Mads Mikkelsen",
  "Jack Black",
  "Michelle Rodriguez",
  "Léa Seydoux",
  "Taron Egerton",
  "Christoph Waltz",
  "Alicia Vikander",
  "Andy Serkis"
 ],
 "Animation / Voice": [
  "Jack Black",
  "Awkwafina",
  "Stephanie Hsu",
  "John Cho",
  "Tom Hanks",
  "Tim Allen",
  "Eddie Murphy",
  "Cameron Diaz",
  "Mike Myers",
  "Antonio Banderas",
  "Kristen Bell",
  "Idina Menzel",
  "Dwayne Johnson",
  "Auliʻi Cravalho",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "John Leguizamo",
  "Gael García Bernal",
  "Anthony Gonzalez",
  "Ming-Na Wen",
  "Eartha Kitt",
  "Patrick Warburton",
  "Bill Hader",
  "Amy Poehler",
  "Phyllis Smith",
  "Maya Rudolph",
  "Ken Jeong",
  "Ben Schwartz",
  "Jenny Slate",
  "Mckenna Grace",
  "Will Arnett",
  "Hailee Steinfeld",
  "Shameik Moore",
  "Brian Tyree Henry",
  "James Hong",
  "Sandra Oh",
  "Kelly Marie Tran"
 ],
 "Biography": [
  "Viola Davis",
  "Daniel Day-Lewis",
  "Meryl Streep",
  "Jamie Foxx",
  "Rami Malek",
  "Austin Butler",
  "Taron Egerton",
  "Cillian Murphy",
  "Gary Oldman",
  "Natalie Portman",
  "Reese Witherspoon",
  "Joaquin Phoenix",
  "Andra Day",
  "Renée Zellweger",
  "Jennifer Hudson",
  "Jennifer Lawrence",
  "Halle Berry",
  "Will Smith",
  "Chadwick Boseman",
  "Colman Domingo",
  "Cynthia Erivo",
  "Kingsley Ben-Adir",
  "Demi Moore",
  "Kristen Stewart",
  "Nicole Kidman",
  "Christian Bale",
  "Michelle Williams",
  "Andrew Garfield",
  "Timothée Chalamet",
  "Carey Mulligan",
  "Jodie Foster"
 ],
 "Comedy": [
  "Jack Black",
  "Awkwafina",
  "Steve Carell",
  "Tina Fey",
  "Amy Poehler",
  "Will Ferrell",
  "Kristen Wiig",
  "Melissa McCarthy",
  "Maya Rudolph",
  "Eddie Murphy",
  "Jim Carrey",
  "Ben Stiller",
  "Adam Sandler",
  "Kevin Hart",
  "Seth Rogen",
  "Aubrey Plaza",
  "Emma Stone",
  "Ryan Reynolds",
  "Sandra Bullock",
  "Hugh Grant",
  "Paul Rudd",
  "Regina Hall",
  "Issa Rae",
  "Kenan Thompson",
  "Bobby Lee",
  "Ali Wong",
  "Constance Wu",
  "Bowen Yang",
  "Kumail Nanjiani",
  "Keke Palmer",
  "Zoe Chao",
  "Mindy Kaling",
  "Eugene Levy",
  "Catherine O’Hara",
  "Jemaine Clement",
  "Jason Segel",
  "Rachel McAdams",
  "Anna Faris",
  "Jennifer Coolidge"
 ],
 "Crime": [
  "Denzel Washington",
  "Robert De Niro",
  "Al Pacino",
  "Joe Pesci",
  "Harvey Keitel",
  "Viola Davis",
  "Michelle Pfeiffer",
  "Willem Dafoe",
  "Benicio del Toro",
  "Javier Bardem",
  "Tessa Thompson",
  "Idris Elba",
  "John Turturro",
  "Laura Dern",
  "Michael Shannon",
  "Oscar Isaac",
  "Mahershala Ali",
  "Bryan Cranston",
  "Forest Whitaker",
  "Lakeith Stanfield",
  "Zazie Beetz",
  "Jodie Comer",
  "Carrie Coon",
  "Rebecca Hall",
  "Rosamund Pike",
  "Chiwetel Ejiofor",
  "Guy Pearce",
  "Colin Farrell",
  "Jeff Bridges",
  "Julianne Moore",
  "Steve Buscemi",
  "Paul Giamatti",
  "Jon Bernthal"
 ],
 "Documentary / Docudrama": [
  "Morgan Freeman",
  "David Attenborough",
  "Sigourney Weaver",
  "Angela Bassett",
  "Liev Schreiber",
  "David Oyelowo",
  "Chiwetel Ejiofor",
  "Lupita Nyong’o",
  "Mahershala Ali",
  "Tom Hanks",
  "Cate Blanchett",
  "Meryl Streep",
  "Liam Neeson",
  "Benedict Cumberbatch",
  "Tilda Swinton",
  "Jeremy Irons",
  "Helen Mirren",
  "James Earl Jones",
  "Samuel L. Jackson",
  "Alec Baldwin",
  "Whoopi Goldberg",
  "Queen Latifah",
  "Oprah Winfrey",
  "Jeff Goldblum",
  "Forest Whitaker",
  "Edward Norton",
  "Kevin Costner",
  "Robert Redford",
  "Jane Fonda",
  "Julie Andrews",
  "Octavia Spencer",
  "Colman Domingo"
 ],
 "Drama": [
  "Meryl Streep",
  "Viola Davis",
  "Daniel Kaluuya",
  "Florence Pugh",
  "Regina King",
  "Tom Hanks",
  "Cate Blanchett",
  "Lupita Nyong’o",
  "Olivia Colman",
  "Anthony Hopkins",
  "Frances McDormand",
  "Saoirse Ronan",
  "Adam Driver",
  "Paul Mescal",
  "Jessie Buckley",
  "Greta Lee",
  "Teo Yoo",
  "Sterling K. Brown",
  "Taraji P. Henson",
  "Gabrielle Union",
  "Danai Gurira",
  "Uzo Aduba",
  "Brian Tyree Henry",
  "Danielle Deadwyler",
  "Aunjanue Ellis-Taylor",
  "Marianne Jean-Baptiste",
  "Kerry Washington",
  "Sally Hawkins",
  "Lesley Manville",
  "Mark Ruffalo",
  "Rachel Sennott",
  "Da’Vine Joy Randolph",
  "Sandra Hüller",
  "Isabelle Huppert",
  "Marion Cotillard",
  "Song Kang-ho",
  "Jeon Do-yeon",
  "Bae Doona",
  "Tony Leung Chiu-wai",
  "Gong Li",
  "Maggie Cheung",
  "Irrfan Khan",
  "Tabu",
  "Riz Ahmed"
 ],
 "Family": [
  "Dwayne Johnson",
  "Jack Black",
  "Tom Hanks",
  "Julie Andrews",
  "Emily Blunt",
  "Lin-Manuel Miranda",
  "Anne Hathaway",
  "Emma Thompson",
  "Mckenna Grace",
  "Iain Armitage",
  "Millie Bobby Brown",
  "Judy Greer",
  "Hugh Bonneville",
  "Ben Whishaw",
  "Sally Hawkins",
  "Jason Momoa",
  "Dylan O’Brien",
  "Rita Moreno",
  "Dolly Parton",
  "Steve Martin",
  "Martin Short",
  "Selena Gomez",
  "Dove Cameron",
  "Lucas Hedges",
  "Auliʻi Cravalho",
  "America Ferrera",
  "Kurt Russell",
  "Goldie Hawn",
  "John Krasinski",
  "Olivia Rodrigo",
  "Grace VanderWaal",
  "Yara Shahidi"
 ],
 "Fantasy": [
  "Cate Blanchett",
  "Ian McKellen",
  "Viggo Mortensen",
  "Elijah Wood",
  "Sean Astin",
  "Andy Serkis",
  "Orlando Bloom",
  "Liv Tyler",
  "Gal Gadot",
  "Chris Hemsworth",
  "Tilda Swinton",
  "Benedict Cumberbatch",
  "Benedict Wong",
  "Chiwetel Ejiofor",
  "Elizabeth Olsen",
  "Anya Taylor-Joy",
  "Daniel Radcliffe",
  "Emma Watson",
  "Rupert Grint",
  "Helena Bonham Carter",
  "Mads Mikkelsen",
  "Eddie Redmayne",
  "Jude Law",
  "Sophie Turner",
  "Kit Harington",
  "Lily James",
  "Elle Fanning",
  "Dev Patel",
  "Alicia Vikander",
  "Barry Keoghan",
  "Peter Dinklage",
  "Gwendoline Christie",
  "Nathalie Emmanuel"
 ],
 "Historical / Period": [
  "Denzel Washington",
  "Daniel Day-Lewis",
  "Gary Oldman",
  "Kate Winslet",
  "Keira Knightley",
  "Saoirse Ronan",
  "Timothée Chalamet",
  "Ralph Fiennes",
  "Sophie Okonedo",
  "Chiwetel Ejiofor",
  "Cynthia Erivo",
  "Lashana Lynch",
  "Lupita Nyong’o",
  "Angela Bassett",
  "Elizabeth Debicki",
  "Vanessa Kirby",
  "Josh O’Connor",
  "Claire Foy",
  "Matt Smith",
  "Jared Harris",
  "Brendan Gleeson",
  "Ciarán Hinds",
  "Paul Bettany",
  "Jeremy Irons",
  "Judi Dench",
  "Maggie Smith",
  "Helen Mirren",
  "Emily Watson",
  "Hayley Atwell",
  "Romola Garai",
  "James McAvoy",
  "Felicity Jones",
  "Jurnee Smollett"
 ],
 "Holiday": [
  "Will Ferrell",
  "Zooey Deschanel",
  "James Caan",
  "Tim Allen",
  "Cameron Diaz",
  "Kate Winslet",
  "Jude Law",
  "Jack Black",
  "Hugh Grant",
  "Emma Thompson",
  "Laura Linney",
  "Keira Knightley",
  "Colin Firth",
  "Liam Neeson",
  "Bill Nighy",
  "Chiwetel Ejiofor",
  "Thomas Brodie-Sangster",
  "Alan Rickman",
  "Macaulay Culkin",
  "Catherine O’Hara",
  "Joe Pesci",
  "Daniel Stern",
  "Kurt Russell",
  "Goldie Hawn",
  "Vanessa Hudgens",
  "Lindsay Lohan",
  "Lacey Chabert",
  "Candace Cameron Bure",
  "Tamera Mowry-Housley",
  "Brittany Snow",
  "Anna Kendrick",
  "Kristen Stewart",
  "Mackenzie Davis",
  "Dolly Parton",
  "Queen Latifah"
 ],
 "Horror": [
  "Jamie Lee Curtis",
  "Lupita Nyong’o",
  "Daniel Kaluuya",
  "Mia Goth",
  "Toni Collette",
  "Jenna Ortega",
  "Maika Monroe",
  "Anya Taylor-Joy",
  "Florence Pugh",
  "Vera Farmiga",
  "Patrick Wilson",
  "Taissa Farmiga",
  "Samara Weaving",
  "Sophie Thatcher",
  "Ella Purnell",
  "Isabelle Fuhrman",
  "Melissa Barrera",
  "Neve Campbell",
  "Courteney Cox",
  "David Arquette",
  "Bill Skarsgård",
  "Alexander Skarsgård",
  "Nicholas Hoult",
  "Ralph Ineson",
  "Willem Dafoe",
  "Kiersey Clemons",
  "Keke Palmer",
  "Steven Yeun",
  "Elisabeth Moss",
  "Rebecca Hall",
  "Jessica Chastain",
  "Natasha Lyonne",
  "Kodi Smit-McPhee",
  "Celia Weston"
 ],
 "Martial arts": [
  "Jackie Chan",
  "Jet Li",
  "Donnie Yen",
  "Michelle Yeoh",
  "Tony Jaa",
  "Iko Uwais",
  "Scott Adkins",
  "Michael Jai White",
  "Cynthia Rothrock",
  "Maggie Q",
  "Zhang Ziyi",
  "Chow Yun-fat",
  "Bruce Lee",
  "Sammo Hung",
  "Yuen Biao",
  "Bolo Yeung",
  "Gordon Liu",
  "Hiroyuki Sanada",
  "Sonny Chiba",
  "Tadanobu Asano",
  "Rina Sawayama",
  "Keanu Reeves",
  "Joe Taslim",
  "Yayan Ruhian",
  "Tiger Chen",
  "Lewis Tan",
  "Jessica Henwick",
  "Simu Liu",
  "Benedict Wong",
  "Kelly Hu",
  "Chin Han"
 ],
 "Musical": [
  "Hugh Jackman",
  "Anne Hathaway",
  "Cynthia Erivo",
  "Ariana Grande",
  "Jennifer Hudson",
  "Rita Moreno",
  "Rachel Zegler",
  "Anthony Ramos",
  "Lin-Manuel Miranda",
  "Stephanie Beatriz",
  "Leslie Odom Jr.",
  "Daveed Diggs",
  "Renée Elise Goldsberry",
  "Sutton Foster",
  "Audra McDonald",
  "Idina Menzel",
  "Kristen Bell",
  "Emma Stone",
  "Ryan Gosling",
  "Nicole Kidman",
  "Ewan McGregor",
  "Meryl Streep",
  "Amanda Seyfried",
  "Queen Latifah",
  "Catherine Zeta-Jones",
  "Reneé Rapp",
  "Auliʻi Cravalho",
  "Janelle Monáe",
  "Donald Glover",
  "Beyoncé",
  "Lady Gaga",
  "Taron Egerton",
  "Jonathan Bailey",
  "Andrew Rannells"
 ],
 "Mystery": [
  "Daniel Craig",
  "Ana de Armas",
  "Janelle Monáe",
  "Kathryn Hahn",
  "Edward Norton",
  "Leslie Odom Jr.",
  "Kate Hudson",
  "Jessica Henwick",
  "Dave Bautista",
  "Toni Collette",
  "Jamie Lee Curtis",
  "Chris Evans",
  "Lakeith Stanfield",
  "Katherine Langford",
  "Joseph Gordon-Levitt",
  "Benoît Magimel",
  "Kenneth Branagh",
  "Michelle Pfeiffer",
  "Daisy Ridley",
  "Olivia Colman",
  "Kelly Reilly",
  "Tom Bateman",
  "Gal Gadot",
  "Emma Mackey",
  "Tina Fey",
  "Kyle MacLachlan",
  "Lily Collins",
  "Rachel Weisz",
  "Tilda Swinton",
  "Hong Chau"
 ],
 "Romance": [
  "Julia Roberts",
  "Hugh Grant",
  "Meg Ryan",
  "Tom Hanks",
  "Sandra Bullock",
  "Ryan Gosling",
  "Rachel McAdams",
  "Anne Hathaway",
  "Matthew McConaughey",
  "Jennifer Lopez",
  "George Clooney",
  "Drew Barrymore",
  "Adam Sandler",
  "Cameron Diaz",
  "Kate Hudson",
  "Matthew Macfadyen",
  "Colin Firth",
  "Keira Knightley",
  "Dev Patel",
  "Freida Pinto",
  "Constance Wu",
  "Henry Golding",
  "Gemma Chan",
  "Michelle Yeoh",
  "Park Seo-joon",
  "Son Ye-jin",
  "Gong Yoo",
  "Lily James",
  "Sam Claflin",
  "Saoirse Ronan",
  "Sabrina Carpenter",
  "Sydney Sweeney",
  "Glen Powell",
  "Zoey Deutch",
  "Nicholas Galitzine",
  "Camila Mendes",
  "Lana Condor",
  "Noah Centineo"
 ],
 "Science fiction": [
  "Sigourney Weaver",
  "Keanu Reeves",
  "Laurence Fishburne",
  "Carrie-Anne Moss",
  "Harrison Ford",
  "Mark Hamill",
  "Carrie Fisher",
  "Daisy Ridley",
  "John Boyega",
  "Oscar Isaac",
  "Adam Driver",
  "Lupita Nyong’o",
  "Natalie Portman",
  "Ewan McGregor",
  "Hayden Christensen",
  "Pedro Pascal",
  "Gina Carano",
  "Diego Luna",
  "Felicity Jones",
  "Zoe Saldaña",
  "Chris Pine",
  "Zachary Quinto",
  "Karl Urban",
  "Simon Pegg",
  "Rebecca Ferguson",
  "Timothée Chalamet",
  "Zendaya",
  "Jason Momoa",
  "Josh Brolin",
  "Stellan Skarsgård",
  "Javier Bardem",
  "Emily Blunt",
  "John Krasinski",
  "Amy Adams",
  "Jeremy Renner",
  "Tessa Thompson",
  "Ryan Gosling",
  "Mackenzie Davis"
 ],
 "Sports": [
  "Michael B. Jordan",
  "Sylvester Stallone",
  "Tessa Thompson",
  "Denzel Washington",
  "Will Smith",
  "Halle Berry",
  "Jamie Foxx",
  "Sandra Bullock",
  "Brad Pitt",
  "Jonah Hill",
  "Philip Seymour Hoffman",
  "Kevin Costner",
  "Dennis Quaid",
  "Kurt Russell",
  "Woody Harrelson",
  "Wesley Snipes",
  "Omar Epps",
  "Sanaa Lathan",
  "Gabrielle Union",
  "Jonathan Majors",
  "Wood Harris",
  "Taraji P. Henson",
  "Alfre Woodard",
  "Chris Rock",
  "Mike Epps",
  "Rudy Pankow",
  "Adam Sandler",
  "Queen Latifah",
  "Ben Affleck",
  "Matt Damon",
  "Christian Bale",
  "Jodie Comer",
  "Zendaya",
  "Josh O’Connor",
  "Mike Faist",
  "Chadwick Boseman",
  "Jesse Plemons"
 ],
 "Superhero": [
  "Robert Downey Jr.",
  "Chris Evans",
  "Chris Hemsworth",
  "Scarlett Johansson",
  "Mark Ruffalo",
  "Jeremy Renner",
  "Tom Holland",
  "Zendaya",
  "Andrew Garfield",
  "Tobey Maguire",
  "Emma Stone",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Paul Bettany",
  "Anthony Mackie",
  "Sebastian Stan",
  "Chadwick Boseman",
  "Letitia Wright",
  "Danai Gurira",
  "Lupita Nyong’o",
  "Brie Larson",
  "Iman Vellani",
  "Teyonah Parris",
  "Simu Liu",
  "Awkwafina",
  "Don Cheadle",
  "Samuel L. Jackson",
  "Hugh Jackman",
  "Ryan Reynolds",
  "Patrick Stewart",
  "Ian McKellen",
  "James McAvoy",
  "Michael Fassbender",
  "Jennifer Lawrence",
  "Gal Gadot",
  "Jason Momoa",
  "Henry Cavill",
  "Christian Bale",
  "Ben Affleck",
  "Robert Pattinson",
  "Zoë Kravitz",
  "Michael Keaton"
 ],
 "Thriller": [
  "Rosamund Pike",
  "Ben Affleck",
  "Jake Gyllenhaal",
  "Rebecca Ferguson",
  "Hugh Jackman",
  "Emily Blunt",
  "Jodie Foster",
  "Anthony Hopkins",
  "Julianne Moore",
  "Nicolas Cage",
  "John Travolta",
  "Uma Thurman",
  "Al Pacino",
  "Colin Farrell",
  "Nicole Kidman",
  "Jessica Chastain",
  "Halle Berry",
  "Diane Kruger",
  "Denzel Washington",
  "Ethan Hawke",
  "Rami Malek",
  "Mahershala Ali",
  "Sophie Turner",
  "Jeremy Strong",
  "Jeremy Allen White",
  "Sarah Paulson",
  "Paul Dano",
  "Jesse Plemons",
  "Javier Bardem",
  "Sterling K. Brown",
  "Kirsten Dunst",
  "Elizabeth Olsen",
  "Elizabeth Debicki",
  "Aaron Taylor-Johnson",
  "Riley Keough",
  "Margaret Qualley"
 ],
 "War": [
  "Tom Hanks",
  "Matt Damon",
  "Tom Hardy",
  "Cillian Murphy",
  "Kenneth Branagh",
  "Mark Rylance",
  "Fionn Whitehead",
  "Jack Lowden",
  "George MacKay",
  "Dean-Charles Chapman",
  "Andrew Scott",
  "Benedict Cumberbatch",
  "Brad Pitt",
  "Michael Fassbender",
  "Diane Kruger",
  "Mélanie Laurent",
  "Christoph Waltz",
  "Daniel Brühl",
  "August Diehl",
  "Alicia Vikander",
  "Kit Harington",
  "Vera Farmiga",
  "Saoirse Ronan",
  "Carey Mulligan",
  "Vicky Krieps",
  "Noomi Rapace",
  "David Oyelowo",
  "Idris Elba",
  "Derek Luke",
  "Cuba Gooding Jr.",
  "Terrence Howard"
 ],
 "Western": [
  "Clint Eastwood",
  "John Wayne",
  "Kurt Russell",
  "Kevin Costner",
  "Sam Elliott",
  "Jeff Bridges",
  "Josh Brolin",
  "Hailee Steinfeld",
  "Robert Duvall",
  "Tommy Lee Jones",
  "Gene Hackman",
  "Sharon Stone",
  "Russell Crowe",
  "Christian Bale",
  "Wes Studi",
  "Graham Greene",
  "Lily Gladstone",
  "Leonardo DiCaprio",
  "Robert De Niro",
  "Jesse Plemons",
  "Kirsten Dunst",
  "Regina King",
  "Jonathan Majors",
  "Idris Elba",
  "Zazie Beetz",
  "Lakeith Stanfield",
  "Delroy Lindo",
  "Michael K. Williams",
  "Danny Glover",
  "Tim McGraw",
  "Faith Hill",
  "Ali Larter",
  "Cole Hauser",
  "Kelly Reilly",
  "Harrison Ford",
  "Helen Mirren"
 ]
};
const originalCastValues=new Map([["Denzel Washington",5,98],["Meryl Streep",5,99],["Tom Hanks",5,97],["Viola Davis",5,98],["Harrison Ford",4,94],["Michelle Yeoh",4,96],["Samuel L. Jackson",4,95],["Cate Blanchett",4,95],["Keanu Reeves",3,91],["Lupita Nyong’o",3,92],["John Boyega",2,85],["Florence Pugh",3,92],["Oscar Isaac",3,91],["Regina King",3,93],["Daniel Kaluuya",3,91],["Ana de Armas",2,86],["Pedro Pascal",3,90],["Awkwafina",2,84],["Dev Patel",2,88],["Brendan Fraser",2,88],["Jamie Lee Curtis",2,89],["Jack Black",1,84],["Stephanie Hsu",1,83],["Simu Liu",1,83],["John Cho",1,84]].map(a=>[a[0],a]));
const castPerformers=[...new Set([...Object.values(castGenreNames).flat(),...originalCastValues.keys()])].map(name=>{
 const h=C.hash(name);return originalCastValues.get(name)||[name,1+(h>>>0)%5,82+((h>>>3)%18)]});
const castByName=new Map(castPerformers.map(a=>[a[0],a])),CAST_BOARD_KEY='scopeDreamCastBoardsV2',CAST_SIZE=30;
let casting={},genre='Adventure',castBoard=[],castSearch='',lastCastBoards={};
try{const raw=JSON.parse(localStorage.getItem(CAST_BOARD_KEY)||'{}');for(const k of Object.keys(castGenreNames))if(Array.isArray(raw?.[k]))lastCastBoards[k]=raw[k].filter(n=>castByName.has(n)).slice(0,CAST_SIZE)}catch{}
function castShuffle(list,random=Math.random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function castDraw(g,previous=[],random=Math.random){
 const preferred=new Set(castGenreNames[g]||[]),old=new Set(previous),picked=[],used=new Set();
 // Sample inexpensive choices first so four roles always fit the 15-credit budget.
 const order=a=>[...castShuffle(a.filter(p=>!old.has(p[0])),random),...castShuffle(a.filter(p=>old.has(p[0])),random)];
 const take=(pool,n)=>{let c=0;for(const p of order(pool)){if(used.has(p[0]))continue;picked.push(p);used.add(p[0]);if(++c>=n)break}};
 const matching=castPerformers.filter(p=>preferred.has(p[0])),cross=castPerformers.filter(p=>!preferred.has(p[0]));
 take(matching.filter(p=>p[1]<=3),4);take(matching,20-picked.length);take(cross,CAST_SIZE-picked.length);
 if(picked.length<CAST_SIZE)take(castPerformers,CAST_SIZE-picked.length);
 return castShuffle(picked,random);
}
function refreshCastBoard(){castBoard=castDraw(genre,lastCastBoards[genre]||[]);lastCastBoards[genre]=castBoard.map(a=>a[0]);try{localStorage.setItem(CAST_BOARD_KEY,JSON.stringify(lastCastBoards))}catch{}castSearch=''}
const castFold=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[’']/g,'');
function renderDreamCast(){
 heading('Build Your Dream Cast','Create a fictional movie ensemble with 15 game credits across four role archetypes. Each visit brings a fresh audition shortlist; search every performer across all eras. Credits, scores and genre suggestions are fictional game mechanics, not actual pay, availability or endorsements.');
 const roles=['Lead','Co-lead','Rival','Supporting role'],chosen=Object.values(casting),cost=chosen.reduce((a,b)=>a+b[1],0);
 root.append(row(choice('Your movie genre',Object.keys(castGenreNames),genre,x=>{genre=x;refreshCastBoard();renderDreamCast()})[0],B('Shuffle casting choices',()=>{refreshCastBoard();renderDreamCast()},'primary')),row(fact('Credits left','$'+(15-cost)),fact('Roles filled',chosen.length+'/4'),fact('Casting pool',castPerformers.length+' performers')));
 const [searchLabel,search]=input('Search all actors and actresses',castSearch,'search',100),status=E('p','','muted');status.setAttribute('role','status');root.append(searchLabel,status);
 const board=E('div','','grid'),controls=[];
 const redrawOptions=()=>{
  const term=castFold(castSearch.trim()),pool=term?castPerformers.filter(a=>castFold(a[0]).includes(term)):castBoard;
  status.textContent=term?pool.length+' matching performers. Current selections stay in your cast.':castBoard.length+' fresh audition choices · genre picks and crossover performers. Search all '+castPerformers.length+' performers or shuffle again.';
  for(const [role,x] of controls){
   const selected=casting[role],available=pool.filter(a=>!chosen.some(y=>y[0]===a[0])||selected?.[0]===a[0]);if(selected&&!available.some(a=>a[0]===selected[0]))available.unshift(selected);
   const option=(value,label)=>{const o=E('option',label);o.value=value;return o};
   x.replaceChildren(option('','Choose performer'),...available.map(a=>option(a[0],a[0]+' · $'+a[1])));x.value=selected?.[0]||'';
  }
 };
 roles.forEach(role=>{const p=card(role);let [l,x]=choice('Cast '+role,[['','Choose performer']],casting[role]?.[0]||'',v=>{
  if(v===''){delete casting[role];renderDreamCast();return}const a=castByName.get(v);if(!a||Object.entries(casting).some(([k,b])=>k!==role&&b[0]===v)){root.append(msg('Choose a different performer for each role.',true));x.value=casting[role]?.[0]||'';return}
  const after=cost-(casting[role]?.[1]||0)+a[1];if(after>15){root.append(msg('Cast budget exceeded.',true));x.value=casting[role]?.[0]||'';return}casting[role]=a;renderDreamCast();
 });controls.push([role,x]);p.append(l);board.append(p)});
 root.append(board);search.oninput=()=>{castSearch=search.value;redrawOptions()};redrawOptions();
 if(chosen.length===4)root.append(gameShare('Build Your Dream Cast',genre+' film · '+chosen.map(x=>x[0]).join(', '),C.round(chosen.reduce((a,b)=>a+b[2],0)/4)));
 root.append(B('Clear cast',()=>{casting={};renderDreamCast()}));
}
R['Build Your Dream Cast']=()=>{refreshCastBoard();renderDreamCast()};
window.addEventListener?.('pageshow',e=>{if(e.persisted&&current==='Build Your Dream Cast'){refreshCastBoard();renderDreamCast()}});
let filmQuery='',movieFilter='All films';
R['Movie Rankings']=async v=>{heading('Movie Rankings','Rate real films from the existing scene collection anonymously, maintain a private watchlist on this device, and see actual community averages. No ratings are fabricated.');await getData();let rs=await api('ratings');if(v!==serial)return;let films=[...new Map(data.movies.map(x=>[x[1],x])).values()].sort((a,b)=>a[1].localeCompare(b[1])),rated=new Map(rs.community.map(q=>[q.film,q]));S.watch??=[];const [l,x]=input('Find a film',filmQuery,'search');const [t]=choice('Filter',['All films','My watchlist','My ratings','Community ranked'],movieFilter,y=>{movieFilter=y;draw()});let list=E('div','','stack');function draw(){let q=x.value.toLowerCase();let entries=films.filter(p=>p[1].toLowerCase().includes(q)&&(movieFilter==='All films'||movieFilter==='My watchlist'&&S.watch.includes(p[1])||movieFilter==='My ratings'&&rs.mine[p[1]]||movieFilter==='Community ranked'&&rated.has(p[1])));if(movieFilter==='Community ranked')entries.sort((a,b)=>rated.get(b[1]).stars-rated.get(a[1]).stars||rated.get(b[1]).count-rated.get(a[1]).count);list.replaceChildren(E('p',entries.length+' films · first 40 displayed','muted'));entries.slice(0,40).forEach(p=>{let c=card(p[1]+' ('+p[2]+')',p[3]+' · '+(rated.has(p[1])?'Community '+rated.get(p[1]).stars+'/5 ('+rated.get(p[1]).count+' ratings)':'No community ratings yet'));let [l2,z]=choice('Your rating',[['','Unrated'],...Array.from({length:5},(_,i)=>[String(i+1),i+1+' stars'])],rs.mine[p[1]]||'');c.append(row(l2,B('Save rating',handle(async()=>{if(!z.value)throw Error('Choose 1–5 stars.');await api('rate',{film:p[1],stars:+z.value});rs=await api('ratings');rated=new Map(rs.community.map(q=>[q.film,q]));draw()},c)),B(S.watch.includes(p[1])?'Remove from watchlist':'Add to watchlist',()=>{S.watch=S.watch.includes(p[1])?S.watch.filter(x=>x!==p[1]):[...S.watch,p[1]];save();draw()})),A('Film reference',p[5]));list.append(c)});if(!entries.length)list.append(msg('No films match.'))}x.oninput=()=>{filmQuery=x.value;draw()};root.append(row(l,t),list);draw()};
// MEMBER TOOLS — explicit privacy settings, real ranked stats and selected news.
let profileCache;
R['Public Profiles']=async v=>{heading('Public Member Profiles','Create a nickname only. Public visibility is off until you opt in; the directory uses actual ranked challenge points and the same public GM code as Competition Center. Never enter a real name, contact information or private recovery key. A profile belongs to this browser’s code.');await getData();const h=await getRemote(),dir=await api('directory');if(v!==serial)return;const p=h.profile||{alias:'',nba:'',nfl:'',visible:false};profileCache=p;const [a,x]=input('Nickname',p.alias,'text',32),[b,y]=choice('Favorite basketball team',teamOpts('NBA',true),p.nba),[c,z]=choice('Favorite football team',teamOpts('NFL',true),p.nfl),[l,vis]=check('Opt in to public directory and friend requests',p.visible);const invite=new URLSearchParams(location.search).get('ref')||'';let [f,ref]=input('Referral public GM code (optional, only first profile)',invite,'text',12);root.append(row(fact('Your public GM code',h.code),fact('Ranked points',h.score),fact('Ranked entries',h.entries),fact('Monthly points',h.monthPoints||0)),row(a,b,c),l,!h.profile?f:E('p','Referral is fixed when a profile is created.','muted'),B('Save profile',handle(async()=>{await api('save_profile',{alias:x.value,visible:vis.checked,nba:y.value,nfl:z.value,referral:ref.value.trim().toLowerCase()});await open(current,false)}),'primary'),A('Personalized news',href('Personalized News')));
 let panel=card('Public ranked directory','Up to 100 opted-in members. Private profiles never appear.');dir.players.forEach((q,i)=>panel.append(put(E('div','','rankrow'),E('b',i+1),put(E('div'),E('b',q.alias),E('small','GM '+q.code+(q.nba?' · '+q.nba:'')+(q.nfl?' · '+q.nfl:''))),E('b',q.points+' pts'))));if(!dir.players.length)panel.append(E('p','No public profiles yet.'));root.append(panel)
};
R['Friends & Challenges']=async v=>{heading('Friends & Private Challenges','Opt into a public nickname and exchange only public GM codes. Friend requests require acceptance. Compare the same ranked dates with the existing head-to-head challenge; no private messages or recovery keys are exposed.');const h=await getRemote(),d=await api('directory');if(v!==serial)return;root.append(row(fact('Your public code',h.code),A('Set public profile',href('Public Profiles'))));let [l,x]=input('Friend’s public GM code','','text',12);root.append(row(l,B('Send request',handle(async()=>{await api('friend_request',{code:x.value.trim().toLowerCase()});await open(current,false)}),'primary')));let p=card('Friends and requests');for(let f of d.friends){let panel=card(f.alias,'GM '+f.code+' · '+(f.accepted?'Friends':f.incoming?'Incoming request':'Request sent'));let links=row();if(f.accepted)links.append(A('Compare ranked scores','./football.html?competition=Head%20to%20Head&opponent='+encodeURIComponent(f.code)+'#home'),B('Copy challenge link',handle(()=>copy(new URL('./football.html?competition=Head%20to%20Head&opponent='+h.code+'#home',location.href).href))));else if(f.incoming)links.append(B('Accept',handle(async()=>{await api('friend_accept',{code:f.code});await open(current,false)}),'primary'));links.append(B(f.accepted?'Remove friend':'Decline / cancel',handle(async()=>{await api('friend_remove',{code:f.code});await open(current,false)})));panel.append(links);p.append(panel)}if(!d.friends.length)p.append(E('p','No friend requests yet.'));root.append(p)
};
R['Referral Competition']=async v=>{heading('Referral Competition','Opt in to your public profile, share your referral link and invite new Playbook members. One referring code is recorded only when a new browser profile is first created. Counts reflect profiles, not verified people or paid Substack subscribers; no prizes.');const h=await getRemote();if(v!==serial)return;let invite=new URL(href('Public Profiles',{ref:h.code}),location.href).href;root.append(row(fact('Your referrals',h.profile?.referrals||0),fact('Your public code',h.code)),h.profile?.visible?row(B('Copy referral link',handle(()=>copy(invite)),'primary'),B('Share invitation',handle(()=>share('Public Profiles',{ref:h.code})))):A('Opt into public profile first',href('Public Profiles')));
 let p=card('Referral standings');h.referralRanks.forEach((q,i)=>p.append(put(E('div','','rankrow'),E('b',i+1),E('span',q.alias),E('b',q.referrals))));if(!h.referralRanks.length)p.append(E('p','No referrals yet.'));root.append(p,A('Subscribe to The Full Scope separately','https://thefullscope.substack.com/subscribe'))
};
R['Personalized News']=async v=>{heading('Personalized Team News','Choose favorite teams. The news filter fetches currently available ESPN headlines, selects team-tagged or matching headlines and links to official team pages. An unavailable feed never becomes fabricated news.');await getData();let h;try{h=await getRemote()}catch{h={profile:null}}if(v!==serial)return;let fav=S.favorites||{nba:h.profile?.nba||'',nfl:h.profile?.nfl||''};let [a,x]=choice('Favorite NBA team',teamOpts('NBA',true),fav.nba),[b,y]=choice('Favorite NFL team',teamOpts('NFL',true),fav.nfl);root.append(row(a,b),B('Save preferences and refresh',()=>{localSave('favorites',{nba:x.value,nfl:y.value});open(current,false)},'primary'),A('Edit member profile',href('Public Profiles')));
 let feeds=E('div','','grid');root.append(feeds);for(let sp of ['NBA','NFL']){let k=fav[sp.toLowerCase()],t=data[sp].teams[k],p=card(t?.name||sp,(t?'Team feed · ':'League feed · ')+'ESPN headlines');feeds.append(p);if(t)p.append(A('Official team page',t.link));let loading=E('p','Fetching headlines…');p.append(loading);try{const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+(sp==='NBA'?'basketball/nba':'football/nfl')+'/news?limit=35',{signal:AbortSignal.timeout(10000),credentials:'omit'});if(!res.ok)throw Error();let j=await res.json(),a=j.articles||[];let words=t?t.name.toLowerCase().split(' '):[],nick=words.at(-1);let matches=t?a.filter(q=>JSON.stringify(q.categories||[]).toLowerCase().includes(t.name.toLowerCase())||String(q.headline||'').toLowerCase().includes(nick)):a;loading.remove();if(!matches.length){p.append(E('p','No matching team headlines in this feed today.'));if(t)p.append(A('Browse all '+sp+' news','https://www.espn.com/'+sp.toLowerCase()+'/'))}for(let q of matches.slice(0,10)){let url=q.links?.web?.href;if(q.headline&&url)p.append(A(q.headline,url,'btn'))}}catch{loading.textContent='Live feed is temporarily unavailable. Use the official team or league links.';p.append(A('League news','https://www.espn.com/'+sp.toLowerCase()+'/'))}}
};
function reportDay(now=new Date()){return now.toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}
function reportShift(date,days){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function reportRange(now=new Date()){const today=reportDay(now),weekday=new Date(today+'T12:00:00Z').getUTCDay(),start=reportShift(today,-((weekday+6)%7));return {start,end:today}}
function reportEntries(s,range){return (Array.isArray(s?.activity)?s.activity:[]).filter(x=>typeof x?.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.date>=range.start&&x.date<=range.end).slice(0,10)}
function reportNumber(n){return typeof n==='number'&&Number.isFinite(n)?String(n):'Unavailable'}
function reportText(h,s,includeLocal=false,now=new Date()){const range=reportRange(now),entries=reportEntries(s,range);return ['THE FULL SCOPE · WEEKLY GM REPORT CARD','Week to date (Eastern): '+range.start+' through '+range.end,'Ranked challenge points this calendar week: '+reportNumber(h?.weekly),'All-time ranked points: '+reportNumber(h?.score),'Ranked entries: '+reportNumber(h?.entries),'Verified prediction points: '+reportNumber(h?.predictions),...(includeLocal?['Local Playbook highlights (self-reported):',...entries.map(x=>String(x.date)+' · '+String(x.title||'Activity').replace(/[\r\n]/g,' ').slice(0,100)+' · '+String(x.score??'').replace(/[\r\n]/g,' ').slice(0,30)),...(!entries.length?['No local activity recorded this week.']:[])]:[]),'https://therotationnba.github.io/draft/'].join('\n')}
function weeklyGMReminder(time,now=new Date()){if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!Number.isFinite(+now))throw Error('Choose a valid reminder time.');const date=new Date(now),weekday=date.getDay(),[hour,minute]=time.split(':').map(Number);date.setDate(date.getDate()+((7-weekday)%7));date.setHours(hour,minute,0,0);if(date<=now)date.setDate(date.getDate()+7);const start=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('')+'T'+time.replace(':','')+'00',stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Full Scope//Weekly GM Report Card//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:weekly-gm-report-card@therotationnba.github.io','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY=SU','SUMMARY:Review your Full Scope weekly GM report','DESCRIPTION:Open Weekly Performance and review your ranked points.','URL:https://therotationnba.github.io/draft/playbook.html?view=Weekly%20Performance','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Review your weekly GM report','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
R['Weekly Performance']=async v=>{heading('Weekly Performance · GM Report Card','Review your actual ranked week and choose what to share. Automated email is not enabled: there is no connected transactional mailing provider or verified subscriber-consent service. No email address is collected.');let h=null;if(/^[0-9a-f]{64}$/.test(tokenIfSaved())){try{h=await getRemote()}catch{}}if(v!==serial)return;const range=reportRange(),entries=reportEntries(S,range);root.append(E('p','Week to date (Eastern): '+range.start+' through '+range.end,'muted'),row(fact('Week points',reportNumber(h?.weekly)),fact('All-time points',reportNumber(h?.score)),fact('Prediction points',reportNumber(h?.predictions))),...(!h?[msg('Ranked points unavailable. Join a ranked competition or retry online. Local report tools still work.')]:[]),...entries.map(x=>listRow(x.title,x.date+' · '+x.score+' · '+x.detail)));let [inc,include]=check('Include local Playbook activity in shared report',false),[l,x]=area('Private report preview','',6000);x.readOnly=true;const update=()=>{x.value=reportText(h,S,include.checked)};include.onchange=update;update();root.append(inc,l,row(B('Copy weekly report',handle(()=>copy(x.value)),'primary'),B('Prepare email in your mail app',()=>{location.href='mailto:?subject='+encodeURIComponent('My Full Scope weekly GM report card')+'&body='+encodeURIComponent(x.value)}),B('Download report',()=>download(new Blob([x.value],{type:'text/plain'}),'full-scope-weekly-report.txt'))));let [reminderLabel,time]=input('Weekly reminder time (your local time)','20:00','time');let status=msg('Optional calendar reminder. Import the file to activate; cancel or edit it in your calendar. No background email or push is sent by The Full Scope.');root.append(card('Weekly reminder','A Sunday evening calendar reminder can prompt you to review or share your report before the next ranked week.'),reminderLabel,B('Download weekly calendar reminder',handle(()=>{download(new Blob([weeklyGMReminder(time.value)],{type:'text/calendar;charset=utf-8'}),'full-scope-weekly-report.ics');status.textContent='Reminder file downloaded. Import it into your calendar.'})),status,A('Manage followed-team and player alerts','./sports-center.html?view=my'))};
function tokenIfSaved(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
function download(blob,name){const a=E('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function drawGraphic(canvas,title,detail,score){const ctx=canvas.getContext('2d');canvas.width=1200;canvas.height=630;const gradient=ctx.createLinearGradient(0,0,1200,630);gradient.addColorStop(0,'#0b3743');gradient.addColorStop(.55,'#112139');gradient.addColorStop(1,'#63234c');ctx.fillStyle=gradient;ctx.fillRect(0,0,1200,630);ctx.strokeStyle='#80f6d9';ctx.lineWidth=6;ctx.strokeRect(28,28,1144,574);ctx.fillStyle='#83f8dd';ctx.font='800 32px system-ui';ctx.fillText('THE FULL SCOPE  •  PLAYBOOK',65,95);ctx.fillStyle='#ffb27e';ctx.font='900 105px system-ui';ctx.fillText(String(score||'GM').slice(0,16),65,240);ctx.fillStyle='#fff';ctx.font='800 48px system-ui';ctx.fillText(title.slice(0,40),65,315);ctx.font='27px system-ui';let lines=[],line='';for(let w of String(detail).split(/\s+/)){if(ctx.measureText((line+' '+w).trim()).width>1040){lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line);lines.slice(0,5).forEach((s,i)=>ctx.fillText(s,65,370+i*40));ctx.fillStyle='#a9d9e0';ctx.font='22px system-ui';ctx.fillText('therotationnba.github.io/draft  •  '+day()+'  •  Local results are self-reported',65,570)}
R['Shareable Graphics']=async v=>{heading('Shareable Results Graphics','Generate a branded PNG from your actual last local Playbook result or verified ranked points. Practice/entertainment results are marked self-reported. The site does not upload your graphic automatically.');let h;try{h=await getRemote()}catch{h=null}if(v!==serial)return;let entries=[...(S.activity||[]).slice(0,10),...(h?[{title:'Ranked Challenge',detail:h.entries+' completed entries · all-time server total',score:h.score+' pts'},{title:'Full Scope Championship',detail:'Server-verified monthly total · current competition month',score:(h.monthPoints||0)+' pts'}]:[])];if(!entries.length){root.append(card('No result to share yet','Complete a Playbook challenge or play the ranked Daily Challenge.'),A('Daily challenge','./football.html?competition=Daily%20Challenge#home'));return}let c=E('canvas');c.setAttribute('aria-label','Share graphic preview');let [l,x]=choice('Result',entries.map((q,i)=>[String(i),q.title]),'0',i=>{let q=entries[+i];drawGraphic(c,q.title,q.detail,q.score)});let q=entries[0];drawGraphic(c,q.title,q.detail,q.score);root.append(l,c,row(B('Save PNG',()=>c.toBlob(blob=>blob&&download(blob,'full-scope-result.png'),'image/png'),'primary'),B('Copy site link',handle(()=>copy(new URL('./football.html#home',location.href).href)))))
};
const featureList=['Historical Redraft','Start, Bench, Cut','Guess the Movie','Sports Connections','$15 Dream Team','Trade Deadline Frenzy','Blind Player Rankings'];
function dailyFeature(){return featureList[Math.floor(Date.parse(day())/86400000)%featureList.length]}
feature.append(A('Featured today: '+dailyFeature(),href(dailyFeature())),A('Ranked daily challenge','./football.html?competition=Daily%20Challenge#home'));
initDiscovery();
let initial=new URLSearchParams(location.search).get('view')||'Franchise Takeover';if(!views.includes(initial))initial=views[0];open(initial,false);
window.scopePlaybookViews=views;
})();
