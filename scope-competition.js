;(()=>{
'use strict';
const C=window.ScopeCompetitionCore;if(!C)return;
const API='https://ttgtgkurnnfimdwaknsb.supabase.co/functions/v1/scope-competition';
const KEY='scopeCompetitionTokenV1',SAVE='scopeLegacyV1',RUN='scopeCompDailyV1',modes=['All','NBA','NFL','Movies','Draft','Trade','Fantasy'];
const captions={NBA:'Courtside Confessions',NFL:'Gridiron Unfiltered',Movies:'Script Flip',Draft:'Draft challenge',Trade:'Trade challenge',Fantasy:'Fantasy challenge'};
const home=document.querySelector('#home'),studio=document.querySelector('.fsStudio');
const el=(tag,text='',cl='')=>{let e=document.createElement(tag);if(text!=='')e.textContent=text;if(cl)e.className=cl;return e};
const button=(text,fn,cl='')=>{let b=el('button',text,cl);b.type='button';b.onclick=fn;return b};
const link=(text,href)=>{const a=el('a',text,'scBtn');a.href=href;return a};
const block=(title,text)=>{const x=el('article','','scPanel');if(title)x.append(el('h3',title));if(text)x.append(el('p',text));return x};
const grid=(...nodes)=>{const x=el('div','','scGrid');x.append(...nodes);return x};
const row=(...nodes)=>{const x=el('div','','scRow');x.append(...nodes);return x};
const fact=(title,value)=>{const a=el('div','','scFact');a.append(el('small',title),el('strong',String(value)));return a};
const status=(s,cl='')=>{const p=el('p',s,'scStatus '+cl);p.setAttribute('role','status');return p};
const select=(label,items,value,change)=>{const l=el('label',label),s=el('select');for(const item of items){const v=Array.isArray(item)?item[0]:item,t=Array.isArray(item)?item[1]:item;const o=el('option',t);o.value=v;s.append(o)}s.value=value;s.onchange=()=>change(s.value);l.append(s);return l};
const read=(k,def=null)=>{try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let tempToken='';
function token(){try{let t=localStorage.getItem(KEY);if(/^[0-9a-f]{64}$/.test(t))return t;t=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(KEY,t);return t}catch{if(!tempToken)tempToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');return tempToken}}
async function api(op,payload={}){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,payload,token:token()}),signal:AbortSignal.timeout(18000)});const v=await r.json();if(!r.ok)throw Error(v.error||'Competition service unavailable.');return v}
const eventsSent=new Set();
function event(feature){try{if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||localStorage.getItem('rotation-no-count'))return;const k=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})+':'+feature;if(eventsSent.has(k))return;eventsSent.add(k);api('event',{feature}).catch(()=>eventsSent.delete(k))}catch{}}
window.scopeCompetitionEvent=event;
const css=el('style');css.textContent=`
#scopeCompetition{margin:0 auto 18px;max-width:1332px;color:#f5fbff;border:1px solid #557a846b;border-radius:18px;padding:clamp(14px,2.2vw,24px);background:radial-gradient(ellipse at 0% 0%,#19585880,transparent 52%),radial-gradient(ellipse at 100% 100%,#6f224e80,transparent 50%),#111828;box-shadow:0 12px 32px #0003}
#scopeCompetition .scHeading{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
#scopeCompetition h2{font:italic 950 clamp(24px,3vw,40px)/1.05 system-ui;margin:0;color:white;text-transform:uppercase;letter-spacing:-.035em}
#scopeCompetition p{color:#c5dce3;margin:7px 0;line-height:1.4;font-size:14px}
#scopeCompetition .scLaunches{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,162px),1fr));gap:10px;margin-top:14px}
#scopeCompetition .scLaunches button{min-height:64px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;text-align:left;padding:12px;background:#12273d;border:1px solid #568994;border-radius:12px;color:#fff;font:800 14px/1.3 system-ui;cursor:pointer}
#scopeCompetition .scLaunches button:nth-child(3n+1){border-top:3px solid #72f3d9}#scopeCompetition .scLaunches button:nth-child(3n+2){border-top:3px solid #f49f5c}#scopeCompetition .scLaunches button:nth-child(3n){border-top:3px solid #ef70b1}
#scopeCompetition .scLaunches button:hover{background:#22465a}
#scDialog{width:min(1050px,95vw);max-width:95vw;max-height:92dvh;padding:clamp(12px,2.4vw,25px);box-sizing:border-box;margin:4dvh auto auto;border:1px solid #65b6b5;border-radius:20px;background:linear-gradient(155deg,#152b3c,#12192c 50%,#24182f);color:#f4f8ff;overflow:auto;text-align:left;font:15px/1.45 system-ui}
#scDialog::backdrop{background:#03070edc;backdrop-filter:blur(7px)}
#scDialog h2{margin:10px 0 8px;color:#8cfce3;font:italic 950 clamp(25px,4.5vw,42px)/1.08 system-ui;letter-spacing:-.03em;text-transform:uppercase}
#scDialog h3{font:850 19px/1.25 system-ui;margin:0 0 7px;color:#fff}
#scDialog p{color:#d1e1ef;margin:7px 0;line-height:1.45;overflow-wrap:anywhere}
#scDialog small{color:#b3c9dd}
#scDialog .scRow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
#scDialog .scGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:10px;margin:10px 0}
#scDialog .scPanel{border:1px solid #496379;background:#081a2bbb;border-radius:13px;padding:14px;min-width:0;overflow-wrap:anywhere}
#scDialog .scFact{flex:1;min-width:95px;border:1px solid #496379;background:#09192c;border-radius:11px;padding:10px;display:flex;flex-direction:column}
#scDialog .scFact strong{font:900 clamp(20px,4vw,32px)/1.3 system-ui;color:#fff}
#scDialog :is(button,.scBtn,select,input){font:700 14px/1.35 system-ui;color:#f4fcff;border:1px solid #587687;background:#19374b;border-radius:9px;min-height:42px;padding:9px 13px;box-sizing:border-box;max-width:100%;text-decoration:none;cursor:pointer;overflow-wrap:anywhere}
#scDialog .scBtn{display:inline-flex;align-items:center}
#scDialog input,#scDialog select{cursor:auto;background:#07192b;min-width:0}
#scDialog label{display:flex;flex-direction:column;gap:5px;font-weight:700;color:#cbddea;min-width:0;max-width:100%}
#scDialog button.primary{background:#7ef6da;color:#09202c;border-color:#b3fff0}
#scDialog button.on{border-color:#f5b064;background:#533b31;color:#fff7d7}
#scDialog button:disabled{opacity:.55;cursor:default}
#scDialog .scNav{display:flex;flex-wrap:wrap;gap:6px;border-bottom:1px solid #4b6476;padding-bottom:10px}
#scDialog .scNav button{min-height:34px;padding:6px 9px;font-size:12px}
#scDialog .scStatus{padding:9px 12px;border:1px solid #4d697f;border-radius:8px;background:#14283a;color:#e2f4ff}
#scDialog .scStatus.bad{border-color:#ee859b;color:#ffb5c3}
#scDialog .scQ{font:850 clamp(19px,4vw,27px)/1.4 system-ui;margin:12px 0}
#scDialog .scChoices{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}
#scDialog .scChoices button{text-align:left;min-height:48px}
#scDialog .scRank{display:grid;grid-template-columns:36px minmax(80px,1fr) 80px 65px;align-items:center;gap:6px;padding:9px 4px;border-bottom:1px solid #385166;font-variant-numeric:tabular-nums}
#scDialog .scRank.mine{background:#22595b60}
#scDialog .scPodium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}
#scDialog .scPodium .scPanel{background:linear-gradient(145deg,#234a55,#111e32);border-top:3px solid #8cfce3;padding:12px}
#scDialog .scPodium .scPanel:first-child{border-color:#ffc477}
#scDialog .scPodium strong{display:block;font:900 clamp(21px,4.5vw,37px)/1.2 system-ui;color:#fff}
#scDialog .scPodium b{display:block;overflow-wrap:anywhere;font-size:12px;color:#b8d6e4}
#scDialog .scHistoryChart{display:grid;gap:7px;margin:10px 0}
#scDialog .scHistoryRow{display:grid;grid-template-columns:85px 1fr 50px;align-items:center;gap:8px;font-variant-numeric:tabular-nums}
#scDialog .scHistoryMeter{background:#081724;height:12px;border-radius:7px;overflow:hidden}
#scDialog .scHistoryFill{height:100%;background:linear-gradient(90deg,#429f9c,#8cfce3);border-radius:7px}
@media(max-width:450px){#scDialog .scPodium{grid-template-columns:1fr}#scDialog .scPodium .scPanel{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#scDialog .scPodium strong{margin-left:auto}}
#scDialog .scMove{display:grid;grid-template-columns:minmax(110px,1.5fr) repeat(3,minmax(45px,.55fr));gap:6px;align-items:center;padding:9px 0;border-bottom:1px solid #385166}
#scDialog .scMove b{font-size:14px}#scDialog .scMove small{font-size:12px}
#scDialog .scBadge{border-top:3px solid #526579;opacity:.75}#scDialog .scBadge.earned{border-color:#f9c66f;opacity:1;background:linear-gradient(130deg,#483b2299,#102336)}
#scDialog .good{color:#89f7bb}#scDialog .down{color:#ffa4a4}
#scDialog :focus-visible,#scopeCompetition :focus-visible,.scNavEntry:focus-visible{outline:3px solid #fff1a8;outline-offset:2px}
#home .scopeTop .scNavEntry{background:none;color:#86ffeb;border:none;padding:0;font:800 13px system-ui;cursor:pointer}
.fsStudio .scNavEntry{color:var(--accent,#86ffeb);border:1px solid currentColor;border-radius:8px;padding:6px 10px;background:#102339;cursor:pointer}
@media(max-width:550px){#scDialog{padding:12px;max-width:96vw;width:96vw}#scDialog .scChoices{grid-template-columns:1fr}#scDialog .scGrid{grid-template-columns:1fr}#scDialog .scRank{grid-template-columns:23px minmax(75px,1fr) 63px 49px;font-size:12px}#scDialog .scMove{grid-template-columns:minmax(100px,1fr) 44px 44px 44px;font-size:12px}#scDialog .scNav button{font-size:11px}#scopeCompetition .scLaunches{grid-template-columns:1fr 1fr}#scopeCompetition .scLaunches button{min-height:55px;font-size:12px}}
@media(max-width:345px){#scopeCompetition .scLaunches{grid-template-columns:1fr}#scDialog .scRow>*{max-width:100%}}
`;document.head.append(css);
const dialog=el('dialog');dialog.id='scDialog';dialog.setAttribute('aria-label','Full Scope Competition Center');document.body.append(dialog);
const views=['Daily Challenge','Leaderboard','Beat Nick','GM Legacy','Achievements','Fan Poll','Draft Stock Watch','Head to Head','My Dashboard','Championship','GM War Room','Hot Takes'];
let champMonth='',serial=0,body,active='',daily=null,dailyIndex=0,submitting=false,rankMode='All',rankPeriod='Daily',stockMode='NBA',stockFilter='All',stockQuery='',stockCache={},legacySport='NBA',legacyTeam='SAS';
const labels={'Daily Challenge':'Daily Challenge','Leaderboard':'Leaderboard','Beat Nick':'Beat Nick','GM Legacy':'GM Legacy Mode','Achievements':'Achievements','Fan Poll':'Weekly Fan Poll','Draft Stock Watch':'Draft Stock Watch','Head to Head':'Head-to-Head','My Dashboard':'My Dashboard','Championship':'Full Scope Championship','GM War Room':'GM War Room','Hot Takes':'Nick’s Hot Takes'};
function open(v){if(!views.includes(v))v='Daily Challenge';event('Competition Center');event(v);active=v;const n=++serial;dialog.replaceChildren(row(button('Close ×',e=>{e.preventDefault();e.stopPropagation();++serial;active='';if(dialog.open)dialog.close()}),el('small','THE FULL SCOPE · COMPETITION CENTER')),el('h2',labels[v]));
 const nav=el('nav','','scNav');nav.setAttribute('aria-label','Competition sections');for(const x of views)nav.append(button(labels[x],()=>open(x),x===v?'on':''));dialog.append(nav);body=el('div');dialog.append(body);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;const b=body;
 Promise.resolve(renderers[v](b,n)).catch(e=>{if(n===serial)b.replaceChildren(status(e.message||'Could not load. Try again.','bad'),button('Retry',()=>open(v),'primary'))});
}
dialog.addEventListener('cancel',()=>{++serial;active=''});
const renderers={};
function loading(b){b.replaceChildren(status('Loading…'))}
const count=n=>Number(n||0).toLocaleString();
function finished(b,rs,day){b.replaceChildren(block('Daily challenge complete',day+' · Ranked entry locked. Play again tomorrow at midnight Eastern.'),row(fact('Your score',rs.score+' / 600'),fact('Nick',rs.nick==null?'Not posted':rs.nick+' / 600')));if(rs.nick!=null)b.append(status(rs.score>rs.nick?'You beat Nick!':rs.score===rs.nick?'You tied Nick.':'Nick leads this challenge.'));
 const cards=grid();for(const [m,v] of Object.entries(rs.breakdown||{}))cards.append(fact(captions[m]||m,v+' / 100'));b.append(cards);
 if(rs.detail){const section=block('Answer review');for(const a of rs.detail){const x=block(captions[a.mode],a.prompt);x.append(el('p','Correct answer: '+a.correct+' · Your choice: '+a.selected+' · '+a.score+' pts'));if(/^https:\/\//.test(a.source)){const l=link('Context / game reference ↗',a.source);l.target='_blank';l.rel='noopener noreferrer';x.append(l)}section.append(x)}b.append(section)}
 b.append(row(button('Daily standings',()=>{rankPeriod='Daily';open('Leaderboard')},'primary'),button('Monthly championship',()=>open('Championship')),button('Share score',()=>share('I scored '+rs.score+'/600 in the Full Scope Daily Challenge! https://therotationnba.github.io/draft/?competition=Daily%20Challenge'))))
 if(window.ScopeShareCard)b.append(button('Share result graphic',()=>ScopeShareCard.open('ranked-daily',{date:day,score:String(rs.score)+' / 600',rows:[...Object.entries(rs.breakdown||{}).map(([label,value])=>({label,value:String(value)+' / 100'})),...(rs.nick==null?[]:[{label:'Nick',value:String(rs.nick)+' / 600'}])]}),'primary'));
}
function share(text){if(navigator.share)navigator.share({text}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>alert('Copied challenge link.')).catch(()=>prompt('Copy this link:',text));else prompt('Copy this link:',text)}
let answerMap={};
renderers['Daily Challenge']=async(b,n)=>{loading(b);const d=await api('daily');if(n!==serial)return;if(d.result){finished(b,{...d.result,nick:d.nick},d.day);return}if(d.questions.length!==6)throw Error('Today’s question set is unavailable.');
 daily=d;const saved=read(RUN);answerMap=saved?.day===d.day&&saved?.answers?Object.fromEntries(Object.entries(saved.answers).filter(([id,v])=>d.questions.some(q=>q.id===id)&&Number.isInteger(v)&&v>=0&&v<=3)):{};
 dailyIndex=Math.max(0,d.questions.findIndex(q=>!Object.hasOwn(answerMap,q.id)));if(Object.keys(answerMap).length===6)dailyIndex=5;drawDaily(b)
};
function drawDaily(b){const q=daily.questions[dailyIndex],revealed=q.revealed||[],chosen=answerMap[q.id];b.replaceChildren(row(fact('Ranked challenge',daily.day),fact('Question',(dailyIndex+1)+' / 6'),fact('Maximum',100-25*revealed.length+' pts')));
 b.append(el('small',captions[q.mode]+' · '+(dailyIndex+1)+' of 6'),el('p',q.prompt,'scQ'),el('p','One ranked attempt per Eastern calendar day. Three optional hints cost 25 each. Answers are reviewed after submitting.'));
 const hints=row(),clues=el('div');revealed.forEach(h=>clues.append(status('Hint '+(h.index+1)+': '+h.text)));
 for(let i=0;i<3;i++){const h=button(revealed.some(x=>x.index===i)?'Hint '+(i+1)+' revealed':'Hint '+(i+1)+' · −25',async()=>{h.disabled=true;try{const out=await api('hint',{day:daily.day,id:q.id,index:i});q.revealed=[...(q.revealed||[]).filter(x=>x.index!==i),out].sort((x,y)=>x.index-y.index);if(active==='Daily Challenge'&&daily.questions[dailyIndex].id===q.id)drawDaily(b)}catch(e){h.disabled=false;clues.append(status(e.message,'bad'))}});h.disabled=revealed.some(x=>x.index===i);hints.append(h)}
 b.append(hints,clues);const choices=el('div','','scChoices');q.choices.forEach((choice,i)=>{const a=button(choice,()=>{answerMap[q.id]=i;write(RUN,{day:daily.day,answers:answerMap});drawDaily(b)},chosen===i?'on':'');a.setAttribute('aria-pressed',String(chosen===i));choices.append(a)});b.append(choices);
 const nav=row();if(dailyIndex>0)nav.append(button('← Previous',()=>{dailyIndex--;drawDaily(b)}));const go=button(dailyIndex===5?'Submit ranked entry':'Next question →',async()=>{if(dailyIndex<5){dailyIndex++;drawDaily(b);return}if(submitting)return;if(Object.keys(answerMap).length!==6){dailyIndex=daily.questions.findIndex(x=>!Object.hasOwn(answerMap,x.id));drawDaily(b);return}
 if(!confirm('Submit today’s six answers? This is your one ranked entry for today.'))return;
 submitting=true;go.disabled=true;try{const rs=await api('submit',{day:daily.day,answers:daily.questions.map(x=>({id:x.id,choice:answerMap[x.id]}))});write(RUN,null);if(active==='Daily Challenge')finished(b,rs,daily.day)}catch(e){b.append(status(e.message,'bad'));go.disabled=false}finally{submitting=false}},'primary');go.disabled=chosen===undefined;nav.append(go);b.append(nav);
}
async function rankView(b,n,champ=false){loading(b);const data=await api('ranks',{period:champ?'Monthly':rankPeriod,mode:champ?'All':rankMode,...(champ&&champMonth?{month:champMonth}:{})});if(n!==serial)return;b.replaceChildren();
 if(champ){const current=data.day.slice(0,7),months=[];for(let i=0;i<12;i++){const d=new Date(current+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-i);months.push(d.toISOString().slice(0,7))}b.append(select('Championship month',months,champMonth||current,x=>{champMonth=x;open('Championship')}));if(champMonth&&champMonth!==current&&data.leaders.length)b.append(status('Champion · GM '+data.leaders[0].code+' · '+count(data.leaders[0].points)+' points'));b.append(block('Full Scope Championship','The monthly champion is the GM with the highest total across the six daily categories. Standings reset on the first day of each month; previous games remain in all-time rankings. No paid entry or prizes.'),row(button('Enter today’s challenge',()=>open('Daily Challenge'),'primary')));}
 else b.append(row(select('Time period',['Daily','Weekly','Monthly','All-time'],rankPeriod,x=>{rankPeriod=x;open('Leaderboard')}),select('Competition category',modes,rankMode,x=>{rankMode=x;open('Leaderboard')})));
 b.append(el('p','From '+data.from+' · Anonymous GM codes · '+(champ?'All categories':rankMode==='All'?'All six ranked categories':captions[rankMode])+' · Top 50. Ties are ordered by first completed entry.'));
 const top=data.leaders.slice(0,3),mine=data.leaders.findIndex(x=>x.mine);
 if(top.length){const podium=el('div','','scPodium');top.forEach((x,i)=>{const card=el('article','','scPanel');card.append(el('small',['Leader','2nd place','3rd place'][i]),el('b','GM '+x.code+(x.mine?' · You':'')),el('strong',count(x.points)),el('small',x.entries+' entries'));podium.append(card)});b.append(podium)}
 if(mine>=0)b.append(status('Your rank: #'+(mine+1)+' · '+count(data.leaders[mine].points)+' points'));
 b.append(row(button('Refresh rankings',()=>open(champ?'Championship':'Leaderboard')),button('Weekly bracket',()=>{location.href='./playbook.html?view=Full%20Scope%20Tournament'})));
 const finder=el('input');finder.type='search';finder.maxLength=15;finder.placeholder='Public GM code';finder.setAttribute('aria-label','Find public GM code');
 const self=el('input');self.type='checkbox';const selfLabel=el('label');selfLabel.append(self,document.createTextNode(' Only my entry'));const table=el('div','','scPanel'),feedback=status('');
 function drawRank(){const rows=C.filterRanked(data.leaders,finder.value,self.checked);table.replaceChildren(rankRow(['#','GM code','Points','Entries']));rows.forEach(({entry:x,rank})=>table.append(rankRow([rank,x.code+(x.mine?' · You':''),count(x.points),x.entries],x.mine)));feedback.textContent=rows.length+' of '+data.leaders.length+' displayed entries';if(!data.leaders.length)table.append(el('p','No ranked entries yet. Be the first to complete today’s challenge.'));else if(!rows.length)table.append(el('p','No matching entry in the displayed top 50. Clear filters or change the ranking period.'))}
 finder.addEventListener('input',drawRank);self.addEventListener('change',drawRank);
 b.append(row(finder,selfLabel,button('Clear filters',()=>{finder.value='';self.checked=false;drawRank()})),feedback,table);drawRank()
}
function rankRow(items,mine=false){let r=el('div','','scRank'+(mine?' mine':''));items.forEach((x,i)=>r.append(el(i===1?'b':'span',String(x))));return r}
renderers.Leaderboard=(b,n)=>rankView(b,n);
renderers.Championship=(b,n)=>rankView(b,n,true);
renderers['Beat Nick']=async(b,n)=>{loading(b);const d=await api('daily');if(n!==serial)return;b.replaceChildren(block('Beat Nick','Compare your ranked score against Nick’s recorded entry when an administrator publishes it. No scores are invented in his name.'),row(fact('Today',d.day),fact('Nick’s score',d.nick==null?'Awaiting entry':d.nick+' / 600'),fact('Your score',d.result?d.result.score+' / 600':'Not played')));if(d.nick!=null&&d.result)b.append(status(d.result.score>d.nick?'You beat Nick!':d.result.score===d.nick?'You tied Nick.':'Nick leads.'));b.append(row(button('Play daily challenge',()=>open('Daily Challenge'),'primary'),link('Beat Nick · NBA fantasy','./?sport=basketball&fantasy=1&beat=1'),link('Beat Nick · NFL fantasy','./football.html?fantasy=1&beat=1#draft')));b.append(block('Six-category challenge','Basketball, football, movies, draft strategy, trade math and fantasy scoring. Nick’s verified entry appears once staff links his completed GM code and date.'))};
renderers['Fan Poll']=async(b,n)=>{loading(b);const p=await api('poll');if(n!==serial)return;drawPoll(b,p)};
function drawPoll(b,p){b.replaceChildren(block('Week of '+p.week,p.title),el('p','One vote per GM code per week. Results reflect community votes, not a scientific poll.'));const total=p.counts.reduce((a,v)=>a+Number(v),0);
 p.choices.forEach((x,i)=>{const a=button(x+' · '+count(p.counts[i])+' votes'+(p.mine===i?' · Your vote':''),async()=>{a.disabled=true;try{drawPoll(b,await api('vote_poll',{week:p.week,choice:i}))}catch(e){a.disabled=false;b.append(status(e.message,'bad'))}},p.mine===i?'on':'');a.disabled=p.mine!=null;b.append(row(a))});b.append(el('small',count(total)+' total votes · New poll every Monday.'))}
renderers['Hot Takes']=async(b,n)=>{loading(b);const data=await api('takes');if(n!==serial)return;drawTakes(b,data)};
function drawTakes(b,data){b.replaceChildren(block('Nick’s Hot Takes','Nick and the existing staff publish genuine predictions in the Control Center. Vote yes or no before the closing time; staff record the actual outcome afterward.'),row(link('Read Nick’s columns ↗','https://thefullscope.substack.com/archive'),link('Community discussion ↗','https://github.com/TheRotationNBA/draft/issues')));
 if(!data.length)b.append(status('No Hot Takes published yet. Nick can post the first one from Staff sign in.'));for(const t of data){const a=block(t.title,t.body);a.append(el('small',t.sport+' · Closes '+new Date(t.closes).toLocaleString()+(t.outcome?' · Result: '+t.outcome.toUpperCase():'')));
 const can=t.mine==null&&!t.outcome&&Date.parse(t.closes)>Date.now();const buttons=row();for(const [op,label] of [['yes','Agree / Yes'],['no','Disagree / No']]){const z=button(label+' · '+count(t[op]),async()=>{z.disabled=true;try{drawTakes(b,await api('vote_take',{id:t.id,choice:op}))}catch(e){z.disabled=false;a.append(status(e.message,'bad'))}},t.mine===op?'on':'');z.disabled=!can;buttons.append(z)}a.append(buttons);if(t.mine)a.append(el('p','Your pick: '+t.mine.toUpperCase()+(t.outcome&&t.outcome!=='void'?(t.mine===t.outcome?' · Correct':' · Incorrect'):'')));b.append(a)}}
renderers['Head to Head']=async(b,n)=>{loading(b);const p=await api('profile');if(n!==serial)return;b.replaceChildren(block('Challenge a friend','Share your public GM code and compare the same dates. Each person completes the ranked daily challenge; no private access code is shared.'),row(fact('Your public code',p.code),button('Invite friend',()=>share('Challenge me at The Full Scope! GM code '+p.code+' https://therotationnba.github.io/draft/?competition=Head%20to%20Head&opponent='+p.code),'primary')));
 const key='scopeCompRivalsV1:'+p.code,normalize=x=>typeof x==='string'?x.trim().toLowerCase():'',valid=x=>/^[a-f0-9]{12}$/.test(x)&&x!==p.code;
 const existing=read(key,[]);let saved=Array.isArray(existing)?[...new Set(existing.map(normalize).filter(valid))].slice(0,20):[],request=0;
 const input=el('input');input.type='text';input.maxLength=12;input.placeholder='12-character GM code';input.setAttribute('aria-label','Opponent public GM code');const q=normalize(new URLSearchParams(location.search).get('opponent'));if(valid(q))input.value=q;
 const output=el('div'),rivals=block('Your rivalry list','Save public GM codes on this browser. Compare again after each daily challenge. A saved code does not establish a confirmed opponent; only completed shared challenge dates count.');
 function drawRivals(){
   rivals.replaceChildren(el('h3','Your rivalry list'),el('p','Saved on this browser for your current GM code. Open a rival to fetch current shared-day results; these are not shared rankings.'));
   if(!saved.length){rivals.append(status('No saved rivals yet.'));return}
   for(const code of saved)rivals.append(row(fact('Opponent code',code),button('Compare '+code,()=>{input.value=code;compare()}),button('Remove',()=>{saved=saved.filter(x=>x!==code);const ok=write(key,saved);drawRivals();rivals.append(status(ok?'Rival removed.':'Browser storage unavailable; removal is for this session.'))})));
 }
 async function compare(){
   const code=normalize(input.value),id=++request;
   if(!valid(code)){output.replaceChildren(status('Enter another GM’s 12-character public code.','bad'));return}
   output.replaceChildren(status('Checking shared challenge scores…'));
   try{
     const d=await api('duel',{code});if(n!==serial||id!==request)return;
     const fields=['common','wins','losses','ties','your_points','their_points'];
     if(d.code!==code||fields.some(k=>!Number.isSafeInteger(d[k])||d[k]<0)||d.wins+d.losses+d.ties!==d.common||d.your_points>d.common*600||d.their_points>d.common*600)throw Error('Incomplete score comparison. Try again.');
     const result=block('Head-to-head · '+code,'Only server-reported ranked scores on dates both GMs completed count.');
     result.append(row(fact('Common days',d.common),fact('Wins',d.wins),fact('Losses',d.losses),fact('Ties',d.ties)),row(fact('You',d.your_points),fact('Opponent',d.their_points)));
     if(d.common){const margin=d.your_points-d.their_points;result.append(row(fact('Win rate',Math.round(100*d.wins/d.common)+'%'),fact('Point differential',(margin>0?'+':'')+margin)),status(d.wins===d.losses?'Series tied on wins.':d.wins>d.losses?'You lead the series on wins.':'Your opponent leads the series on wins.'))}
     else result.append(status('No shared days yet. This code may be new or unrecognized. Both GMs must complete the same daily challenge.'));
     const saveRival=button(saved.includes(code)?'Rival saved':'Save rival code',()=>{
       if(saved.includes(code))return;
       if(saved.length>=20){result.append(status('Your rivalry list is full. Remove one code before adding another.','bad'));return}
       saved=[...saved,code];const ok=write(key,saved);drawRivals();saveRival.textContent='Rival saved';saveRival.disabled=true;result.append(status(ok?'Rival saved on this browser.':'Browser storage unavailable; saved only for this session.'));
     });saveRival.disabled=saved.includes(code);result.append(saveRival);
     output.replaceChildren(result);
   }catch(e){if(n===serial&&id===request)output.replaceChildren(status(e.message,'bad'))}
 }
 const invite=block('Draft live with friends','Challenge one friend to a five-round private NBA or NFL draft, or join an Our GM shared season. These are separate from the ranked daily score comparison.');invite.append(row(link('Private 1-v-1 Draft Duel','./draft-duel.html'),link('NBA shared draft','./?sport=basketball&fantasy=1'),link('NFL shared draft','./football.html?fantasy=1#draft')));
 drawRivals();b.append(invite,row(input,button('Compare scores',compare,'primary')),output,rivals);
};
function getLegacy(){const s=read(SAVE);try{return C.ensure(s)}catch{return null}}
renderers.Achievements=async(b,n)=>{loading(b);const p=await api('profile');if(n!==serial)return;const unlocked=new Set(read('scopeCompBadgesV1',[]));const badges=C.badges(p,getLegacy()).map(a=>{if(a[1])unlocked.add(a[0]);return [a[0],unlocked.has(a[0]),a[2]]});write('scopeCompBadgesV1',[...unlocked]);b.replaceChildren(row(fact('Unlocked',badges.filter(a=>a[1]).length+' / '+badges.length),fact('Current streak',C.streak(p.history,p.day)+' days')));const cards=grid();badges.forEach(a=>{const c=block((a[1]?'✓ ':'')+a[0],a[2]);c.classList.add('scBadge');if(a[1])c.classList.add('earned');cards.append(c)});b.append(cards,button('Play daily challenge',()=>open('Daily Challenge'),'primary'))};
renderers['My Dashboard']=async(b,n)=>{loading(b);const p=await api('profile');if(n!==serial)return;const fav=read('scopeFavoriteTeams',{})||{},s=getLegacy();b.replaceChildren(row(fact('GM code',p.code),fact('Points',count(p.points)),fact('Daily entries',p.played),fact('Best',p.best+' / 600')),row(fact('Streak',C.streak(p.history,p.day)+' days'),fact('Hot Takes correct',p.takes.correct+' / '+p.takes.resolved),fact('NBA favorite',fav.NBA||'Not set'),fact('NFL favorite',fav.NFL||'Not set')));
 const practice=grid();for(const mode of ['NBA','NFL','Movies']){let best=0;try{best=Number(localStorage.getItem('scopeQuoteBest:'+mode)||0)}catch{}practice.append(fact(captions[mode]+' practice best',best+' pts'))}b.append(el('h3','Saved game results'),practice);
 if(s)b.append(block('Legacy franchise',s.sport+' · '+s.team+' · '+s.history.length+' completed seasons · '+s.history.filter(x=>x.title).length+' titles'));
 b.append(row(button('Achievements',()=>open('Achievements')),button('Resume Legacy',()=>open('GM Legacy')),button('My GM preferences',()=>{dialog.close();document.querySelector('#myGMnav, #myGMtools, #myGMdoor')?.click()})));
 const trend=block('Recent ranked performance','Your most recent completed daily scores · maximum 600.');const chart=el('div','','scHistoryChart');for(const r of (p.history||[]).slice(0,14).reverse()){const line=el('div','','scHistoryRow'),meter=el('div','','scHistoryMeter'),fill=el('div','','scHistoryFill');const score=Math.max(0,Math.min(600,Number(r.score)||0));fill.style.width=score/6+'%';meter.append(fill);line.append(el('span',r.day),meter,el('b',score));chart.append(line)}if(chart.children.length){trend.append(chart);b.append(trend)}
 const list=block('Last 60 ranked results');if(!p.history.length)list.append(el('p','No ranked results yet.'));for(const a of p.history)list.append(row(el('b',a.day),el('span',a.score+' / 600 pts'),...Object.entries(a.breakdown).map(([m,v])=>el('small',m+' '+v))));b.append(list)
};
function saveLegacy(s,b){const ok=write(SAVE,s);drawLegacy(b,s,ok?'':'Browser storage unavailable; results will not persist.')}
function move(s,b,op,id,other){try{saveLegacy(C.act(s,op,id,other),b)}catch(e){b.prepend(status(e.message,'bad'))}}
renderers['GM Legacy']=(b)=>{const s=getLegacy();if(s){drawLegacy(b,s);return}
 const start=block('Build a decade-long franchise','Choose any NBA or NFL team. Draft fictional prospect archetypes, sign and extend contracts, trade players, manage a 100-credit modeled cap, simulate seasons and chase championships. It is a separate game, not a live salary-cap or roster model.');
 const choose=()=>{start.querySelector('.legacySetup')?.remove();const set=row(select('Sport',['NBA','NFL'],legacySport,x=>{legacySport=x;legacyTeam=x==='NBA'?'SAS':'DAL';choose()}),select('Franchise',C.teams[legacySport],legacyTeam,x=>legacyTeam=x),button('Start 2027 Legacy',()=>saveLegacy(C.start(legacySport,legacyTeam),b),'primary'));set.classList.add('legacySetup');start.append(set)};choose();b.replaceChildren(start)};
function drawLegacy(b,s,warning=''){const x=C.metrics(s),titles=s.history.filter(z=>z.title).length;
 b.replaceChildren(row(fact('Franchise',s.team+' · '+s.sport),fact('Season',s.season>10?'Complete':s.year),fact('Titles',titles)),row(fact('Rating',x.rating),fact('Chemistry',x.chemistry+'%'),fact('Cap room',x.room+' cr'),fact('Projected wins',x.wins)),status(s.last));
 if(warning)b.append(status(warning,'bad'));
 const hist=block('Franchise history');if(!s.history.length)hist.append(el('p','No seasons simulated yet.'));for(const z of s.history)hist.append(row(el('b',z.year),el('span',z.wins+'–'+z.losses),el('span',z.title?'★ CHAMPION':z.playoff?z.rounds+' playoff round wins':'No playoffs'),el('small','Rating '+z.rating+' · Payroll '+z.payroll)));b.append(hist);
 if(s.season>10){b.append(status('Legacy completed · '+titles+' championship'+(titles===1?'':'s')+' over ten seasons.'),row(button('Achievements',()=>open('Achievements')),button('New franchise',()=>{if(confirm('Replace this completed Legacy save with a new franchise?')){write(SAVE,null);open('GM Legacy')}})));return}
 const roster=block('Roster & contracts','Cap: '+x.cap+'/100 credits · minimum '+C.minRoster(s)+' active players · fictional contracts · no dead cap. Extend expiring deals before the season ends.');
 const tradeOffers=C.offers(s).trade;let from='',to=tradeOffers[0].id;
 for(const p of s.roster){const a=el('div','','scMove');a.append(el('b',p.name+' · '+p.role),el('span','Age '+p.age),el('span','OVR '+p.rating),el('span',p.cost+' cr'));roster.append(a,row(el('small',p.years+' year'+(p.years===1?'':'s')+' left · Potential +'+p.potential),...(p.years===1?[button('Extend +3 cr',()=>move(s,b,'extend',p.id))]:[]),button('Release',()=>{if(confirm('Release '+p.name+'?'))move(s,b,'release',p.id)})))}
 if(s.roster.length<C.minRoster(s))roster.append(button('Add emergency reserve · 4 cr',()=>move(s,b,'reserve'),'primary'));
 const pool=C.offers(s),draft=block('Draft room',s.drafted?'Pick used.':s.picks?'One pick available.':'Pick was traded.'),free=block('Free agents',s.signings+' / 2 signings this offseason.'),trade=block('Trade desk','Swap one modeled player. Upgrading by more than 7 rating points also costs your draft pick.');
 for(const p of pool.draft){const a=button('Draft '+p.name+' · '+p.rating+' OVR · '+p.cost+' cr',()=>move(s,b,'draft',p.id));a.disabled=s.drafted||!s.picks;draft.append(row(a))}
 for(const p of pool.free){const a=button('Sign '+p.name+' · '+p.rating+' OVR · '+p.cost+' cr',()=>move(s,b,'sign',p.id));a.disabled=s.signings>=2||s.roster.some(x=>x.id===p.id);free.append(row(a))}
 if(s.roster.length){from=s.roster[0].id;const a=button('Execute modeled trade',()=>move(s,b,'trade',from,to),'primary');a.disabled=s.traded;trade.append(select('Send',s.roster.map(p=>[p.id,p.name+' · '+p.rating+' OVR']),from,v=>from=v),select('Receive',tradeOffers.map(p=>[p.id,p.name+' · '+p.rating+' OVR · '+p.cost+' cr']),to,v=>to=v),row(a))}
 b.append(grid(draft,free,trade),roster,block('Season simulation','Win estimates use roster rating and position coverage with randomized, repeatable results; playoff wins reflect roster strength. After each season contracts tick down and prospects develop. This is entertainment, not a prediction.'),row(button('Simulate '+s.year+' season →',()=>{try{saveLegacy(C.simulate(s),b)}catch(e){b.prepend(status(e.message,'bad'))}},'primary'),button('GM War Room',()=>open('GM War Room')),button('Start over',()=>{if(confirm('Replace this Legacy save? Existing NBA/NFL simulator saves are not affected.')){write(SAVE,null);open('GM Legacy')}})))
}
renderers['GM War Room']=(b)=>{const s=getLegacy();b.replaceChildren(block('GM War Room','Use the existing full NBA and NFL simulators for realistic roster, draft and trade analysis. Use the separate Legacy simulation for a multi-season franchise strategy. Model forecasts are not official odds.'));
 const a=block('NBA · The Rotation','Salary cap, pick ownership, player profiles, mock draft, multi-team trade analyzer and what-if tools.'),f=block('NFL · The Rotation','Seven-round draft, roster and contract explorer, positional fits, multi-team trades and cap projections.');
 a.append(row(link('Draft room','./?sport=basketball#mock'),link('Trade desk','./?sport=basketball#desk'),link('Fantasy','./?sport=basketball&fantasy=1')));f.append(row(link('Draft room','./football.html#draft'),link('Trade desk','./football.html#trade'),link('Salaries','./football.html#clubs'),link('Fantasy','./football.html?fantasy=1#draft')));b.append(grid(a,f));
 if(s){const x=C.metrics(s),c=block(s.team+' multi-season outlook','Illustrative roster value, chemistry and projected regular-season performance. No real CBA validation.');c.append(row(fact('Cap used',x.cap+' / 100'),fact('Roster rating',x.rating),fact('Projected wins',x.wins),fact('Model title index',x.title+'%')));b.append(c)}b.append(row(button(s?'Resume Legacy':'Start Legacy',()=>open('GM Legacy'),'primary'),button('Draft Stock Watch',()=>open('Draft Stock Watch'))))
};
const cleanName=x=>String(x).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
async function stock(){
 if(stockCache.base)return stockCache.base;
 const r=await fetch('./draft-stock-base.json',{cache:'no-store'});if(!r.ok)throw Error('Draft snapshots unavailable.');const base=await r.json();
 // Use the same published board inputs as the existing simulators, not a fabricated ranking.
 try{const f=await fetch('./nfl-current.json',{cache:'no-store'});if(f.ok){const v=await f.json(),ex=new Set(base.NFL.excluded);if(Array.isArray(v.board)&&v.board.length){base.NFL.date=v.date;base.NFL.current=v.board.filter(x=>!ex.has(x[0])).map((x,i)=>({name:x[0],pos:x[1],school:x[2],rank:i+1}))}}}catch{}
 try{const f=await fetch('./index.html',{cache:'no-store'});if(f.ok){const v=await f.text(),m=v.match(/^const rankRows=(.*)$/m);if(m){const cur=JSON.parse(m[1]).filter(x=>! /^(joaquimboumtjeboumtje|marcusspears(jr)?|nikolakusturica)$/.test(cleanName(x[0].split(/[—–|]/)[0]))).sort((a,b)=>a[1].reduce((s,v)=>s+v,0)/a[1].length-b[1].reduce((s,v)=>s+v,0)/b[1].length||a[0].localeCompare(b[0],'en'));base.NBA.current=cur.map((x,i)=>({name:x[0].split(' — ')[0],pos:x[0].split(' — ')[1],rank:i+1,mean:(x[1].reduce((s,v)=>s+v,0)/x[1].length).toFixed(1)}));const label=v.match(/Five-board average · 2027 projection · ([^.]+)/);if(label)base.NBA.date=label[1]}}}catch{}
 stockCache.base=base;return base;
}
renderers['Draft Stock Watch']=async(b,n)=>{loading(b);const base=await stock();if(n!==serial)return;drawStock(b,base)};
function drawStock(b,base){const d=base[stockMode],prior=new Map(d.prior.map((name,i)=>[cleanName(name),i+1]));let rows=d.current.map(x=>({...x,previous:prior.get(cleanName(x.name)),delta:prior.has(cleanName(x.name))?prior.get(cleanName(x.name))-x.rank:null}));
 b.replaceChildren(block(stockMode+' Stock Watch','Published current board: '+d.date+' · Comparison snapshot: '+d.priorDate+'. Movements are mock-board changes, not verified draft entry or player eligibility.'),row(select('Sport',['NBA','NFL'],stockMode,x=>{stockMode=x;stockFilter='All';stockQuery='';drawStock(b,base)}),select('Movement',['All','Rising','Falling','New','Unchanged'],stockFilter,x=>{stockFilter=x;drawStock(b,base)})));
 const search=el('input');search.placeholder='Search prospect';search.value=stockQuery;search.setAttribute('aria-label','Search prospect');const list=el('div','','scPanel'),summary=el('p');let render=()=>{const q=stockQuery.trim().toLowerCase(),filtered=rows.filter(x=>(!q||(x.name+' '+x.pos+' '+(x.school||'')).toLowerCase().includes(q))&&(stockFilter==='All'||stockFilter==='Rising'&&x.delta>0||stockFilter==='Falling'&&x.delta<0||stockFilter==='New'&&x.delta===null||stockFilter==='Unchanged'&&x.delta===0));if(stockFilter==='Rising')filtered.sort((a,b)=>b.delta-a.delta);if(stockFilter==='Falling')filtered.sort((a,b)=>a.delta-b.delta);summary.textContent=filtered.length+' matching prospects · Previous rank compared with current rank';list.replaceChildren(rankRow(['#','Prospect','Previous','Change']));for(const x of filtered){const a=rankRow([x.rank,x.name+' · '+x.pos,x.previous||'—',x.delta===null?'NEW':x.delta>0?'↑ '+x.delta:x.delta<0?'↓ '+(-x.delta):'—']);if(x.delta>0)a.lastChild.className='good';if(x.delta<0)a.lastChild.className='down';list.append(a)}if(!filtered.length)list.append(el('p','No prospects match.'))};
 search.oninput=()=>{stockQuery=search.value;render()};b.append(search,summary,list,row(link('Open current draft board',stockMode==='NBA'?'./?sport=basketball#mock':'./football.html#draft'),link('Previous board revision ↗','https://github.com/TheRotationNBA/draft/commit/'+d.previousCommit)));render()
}
function mount(anchor,main){if(!anchor)return;const section=el('section');if(main)section.id='scopeCompetition';else{section.id='scopeCompetitionStudio';section.style.cssText='margin:12px auto;max-width:1332px;text-align:center'}
 if(main){const head=el('div','','scHeading'),text=el('div');text.append(el('h2','The Full Scope Competition Center'),el('p','Play the daily challenge. Climb the standings. Beat Nick.'));head.append(text);section.append(head);const actions=el('div','','scLaunches');for(const v of views)actions.append(button(labels[v],()=>open(v)));section.append(actions)}
 else {const x=button('Competition Center · Daily · Rankings · Legacy',()=>open('Daily Challenge'),'scNavEntry');section.append(x)}
 anchor.after(section)
}
const homeShelf=home?.querySelector('.scopeQuotes:not(.movieQuotes)')||home?.querySelector('.nrShelf');mount(homeShelf,true);
const studioShelf=studio?.querySelector('.scopeQuotes')||studio?.querySelector('.nrShelf');mount(studioShelf,false);
const menu=home?.querySelector('.scopeTop nav')||home?.querySelector('.scopeTop [role=navigation]')||home?.querySelector('.scopeTop');if(menu){const c=button('Compete',()=>open('Daily Challenge'),'scNavEntry');menu.append(c)}
const subscribeHandler=e=>{const a=e.target.closest?.('a[href]');if(a&&/^https:\/\/thefullscope\.substack\.com\/subscribe/.test(a.href))event('Subscribe click')};document.addEventListener('click',subscribeHandler);
const mode=new URLSearchParams(location.search).get('competition');if(views.includes(mode)){document.querySelector('#scopePopup[open]')?.close();open(mode)}
})();
