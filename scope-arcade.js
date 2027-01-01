
;(()=>{
'use strict';
const C=window.ScopeArcade,app=document.getElementById('sa-app');if(!C||!app)return;
const q=new URLSearchParams(location.search),known=C.GAMES.map(g=>g.id);
let game=known.includes(q.get('game'))?q.get('game'):'roster-relay',sport=C.SPORTS.includes(q.get('sport'))?q.get('sport'):'NBA',mode=q.get('mode')==='practice'?'practice':'daily',attempt=0,stamp='',revision=0,active=null,stg,storageOK=true;
try{stg=localStorage;stg.getItem(C.KEY)}catch{storageOK=false}
let localMemory=[];const existing=()=>storageOK?C.read(stg):localMemory.length?localMemory:C.read(stg);
const e=(tag,t='',cls='')=>{const x=document.createElement(tag);x.textContent=t;if(cls)x.className=cls;return x},add=(x,...nodes)=>{x.append(...nodes);return x},btn=(t,fn,cls='')=>{const b=e('button',t,cls);b.type='button';b.onclick=fn;return b},a=(t,href)=>{const x=e('a',t,'sa-btn');x.href=href;if(href.startsWith('https://')){x.target='_blank';x.rel='noopener noreferrer'}return x},bar=(...n)=>add(e('div','','sa-bar'),...n),p=(t,cls='')=>e('p',t,cls);
const source=(text,href)=>href?add(e('p','','sa-source'),a(text+' ↗',href)):p(text,'sa-source');
const labelLeague=()=>game==='film-lockbox'?'Movies':sport;
let dataPromise={},content,stats;
function get(name,url){if(!dataPromise[name])dataPromise[name]=fetch(url,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Snapshot unavailable');return r.json()}).catch(err=>{delete dataPromise[name];throw err});return dataPromise[name]}
function urlState(){const u=new URL(location.href);u.searchParams.set('game',game);u.searchParams.set('sport',sport);u.searchParams.set('mode',mode);history.replaceState(null,'',u)}
function drawShell(){
 const cards=e('div','','sa-cards');
 for(const g of C.GAMES){const b=btn(g.name,()=>{if(game!==g.id){game=g.id;attempt=0;start()}});
 b.setAttribute('aria-pressed',String(game===g.id));b.append(e('small',g.tag));cards.append(b)}
 const title=C.GAMES.find(x=>x.id===game);
 const pane=e('section','','sa-panel');pane.setAttribute('aria-label',title.name);pane.append(e('h2',title.name),p(title.description));
 const controls=e('div','','sa-controls'),sports=bar(...C.SPORTS.map(s=>{const b=btn(s,()=>{if(s!==sport){sport=s;attempt=0;start()}});b.setAttribute('aria-pressed',String(s===sport));return b}));sports.setAttribute('aria-label','League');if(game!=='film-lockbox')controls.append(sports);
 const modes=bar(...['daily','practice'].map(m=>{const b=btn(m==='daily'?'Daily challenge':'Practice',()=>{if(mode!==m){mode=m;attempt=0;start()}});b.setAttribute('aria-pressed',String(mode===m));return b}));modes.setAttribute('aria-label','Play mode');controls.append(modes);pane.append(controls);
 stats=e('div','','sa-statline');pane.append(stats);content=e('div','','sa-content');pane.append(content);app.replaceChildren(cards,pane);drawStats()
}
function drawStats(){const t=C.progress(existing(),game,labelLeague(),stamp),format=x=>x===null?'—':x+'/100';
 stats.replaceChildren(p((mode==='daily'?'Daily • Midnight Eastern':'Practice • Replay anytime')+' · '+stamp,'sa-badge'),p('Daily score: '+format(t.today)+' · Daily streak: '+t.streak+' day'+(t.streak!==1?'s':'')+' · Best daily: '+format(t.bestDaily)+' · Practice best: '+format(t.bestPractice)+' · '+t.practiceCount+' practice completions','sa-muted'),p('First completed daily attempt is saved; repeat plays cannot raise it. Practice is separate; the last 1,000 completed rounds are retained. Snapshot updates can change eligible facts. '+(storageOK?'Records stay on this browser.':'Storage unavailable; records last only this session.'),'sa-muted'))
}
function unavailable(msg){content.replaceChildren(p(msg,'sa-muted'),btn('Try again',start,'sa-primary'))}
async function start(){
 const version=++revision;stamp=C.day();active=null;urlState();drawShell();content.replaceChildren(p('Preparing the puzzle…','sa-muted'));
 try{
  let inputs={};
  if(['roster-relay','memory','film-lockbox'].includes(game))inputs.playbook=await get('playbook','./playbook-data.json');
  if(game==='draft-order')inputs.historical=window.ScopePlaybookCore?.historical;
  if(game==='stat-sprint')inputs.season=await get('season','./sports-season-snapshot.json');
  if(version!==revision)return;
  const puzzle=C.generate(game,labelLeague(),stamp,mode,attempt,inputs);if(!puzzle){unavailable('This source does not currently have enough eligible facts to make a reliable puzzle. Try another game.');return}
  active={puzzle,game,sport:labelLeague(),date:stamp,mode,token:version,finished:false};content.replaceChildren(p(puzzle.sourceText,'sa-source'));
  if(game==='roster-relay')drawRelay(puzzle);else if(game==='memory')drawMemory(puzzle);else if(game==='draft-order')drawDraft(puzzle);else if(game==='stat-sprint')drawSprint(puzzle);else drawFilm(puzzle)
 }catch{if(version===revision)unavailable('The required public snapshot could not be loaded. No guessed facts have been substituted.')}
}
function finish(score,detail,refs=[]){
 const run=active;if(!run||run.finished)return;run.finished=true;score=Math.min(100,Math.max(0,Math.round(score)));
 const entry={game:run.game,sport:run.sport,date:run.date,mode:run.mode,score,at:Date.now()};
 let result;if(!storageOK){const first=!(run.mode==='daily'&&localMemory.some(x=>x.game===entry.game&&x.sport===entry.sport&&x.date===entry.date&&x.mode==='daily'));if(first&&!(entry.mode==='daily'&&C.day(entry.at)!==entry.date))localMemory=[entry,...localMemory].slice(0,1000);result={saved:false,first,expired:entry.mode==='daily'&&C.day(entry.at)!==entry.date}}
 else{result=C.record(stg,entry);if(!result.saved&&!result.expired){storageOK=false;localMemory=[entry,...C.read(stg),...localMemory].slice(0,1000)}}
 const summary=add(e('section','','sa-result'),e('h3','Run complete'),e('strong',score+'/100'),p(detail),p(result.expired?'This daily puzzle expired before completion. The result is not credited to a daily streak.':!result.first?'Your first daily result is already locked. This replay did not change it.':result.saved?'Saved on this device.':'Saved only for this session.','sa-muted'));
 const names=C.GAMES.find(x=>x.id===run.game).name;const shareText='The Full Scope Arcade · '+names+' · '+run.sport+' · '+run.mode+' · '+score+'/100 (self-reported local result) · '+run.date+' ET · https://therotationnba.github.io/draft/scope-arcade.html?game='+run.game+'&sport='+run.sport;
 const feedback=p('','sa-feedback');feedback.setAttribute('role','status');const copy=btn('Copy result',async()=>{try{await navigator.clipboard.writeText(shareText);feedback.textContent='Copied.'}catch{const t=e('textarea');t.value=shareText;t.readOnly=true;t.setAttribute('aria-label','Local result text');summary.append(t);t.select();feedback.textContent='Select and copy the result.'}});
 summary.append(bar(copy,btn(run.mode==='daily'?'Replay daily':'New practice puzzle',()=>{attempt++;start()},'sa-primary'),btn('Practice different puzzle',()=>{mode='practice';attempt++;start()})),feedback);
 if(refs.length){const list=e('div','','sa-sources');for(const [name,href] of refs)list.append(source(name,href));summary.append(list)}
 content.append(summary);drawStats();summary.setAttribute('tabindex','-1');summary.focus()
}
function drawRelay(puzzle){
 const holder=e('div'),items=puzzle.questions;content.append(holder);let i=0,hits=0,locked=false;
 const draw=()=>{const row=items[i];locked=false;let chosenTeam='',chosenPos='';holder.replaceChildren(e('h3','Card '+(i+1)+' / '+items.length+' · '+row.name),p('Choose the player’s published snapshot franchise and exact listed position.'));
 const teams=e('div','','sa-answer'),positions=e('div','','sa-answer'),feedback=p('','sa-feedback');feedback.setAttribute('role','status');
 const submit=btn('Lock two choices',()=>{if(locked||!chosenTeam||!chosenPos)return;locked=true;
 const earned=Number(chosenTeam===row.nameTeam)+Number(chosenPos===row.position);hits+=earned;feedback.textContent=earned+'/2 correct · '+row.nameTeam+' · '+row.position;submit.disabled=true;for(const b of [...teams.children,...positions.children])b.disabled=true;
 const next=btn(i+1===items.length?'Results':'Next player',()=>{next.disabled=true;if(++i===items.length)finish(hits/(items.length*2)*100,hits+' / '+items.length*2+' team and position choices correct.',items.filter(x=>x.source).map(x=>[x.nameTeam,x.source]));else draw()},'sa-primary');holder.append(next);next.focus()},'sa-primary');submit.disabled=true;
 const choose=(box,text,cb)=>{const b=btn(text,()=>{if(locked)return;cb(text);for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));submit.disabled=!chosenTeam||!chosenPos});b.setAttribute('aria-pressed','false');box.append(b)};
 row.teamOptions.forEach(x=>choose(teams,x,v=>chosenTeam=v));row.positionOptions.forEach(x=>choose(positions,x,v=>chosenPos=v));
 holder.append(e('h3','Franchise'),teams,e('h3','Listed position'),positions,submit,feedback)
 };draw()
}
function drawMemory(puzzle){
 const holder=e('div');content.append(holder);let open=[],matched=new Set(),turns=0,done=false;const byId=new Map(puzzle.cards.map(x=>[x.id,x]));
 function draw(){
  holder.replaceChildren(e('h3','Matched '+matched.size/2+' / 4 · Turns '+turns),p('Reveal two cards. Match a player to their snapshot club.'));
  const grid=e('div','','sa-memory');grid.setAttribute('aria-label','Memory cards');
  let nextFocus=null;
  puzzle.cards.forEach((card,i)=>{const face=matched.has(card.id)||open.includes(card.id),b=btn(face?card.kind+': '+card.label:'Card '+(i+1),()=>{
   if(done||matched.has(card.id)||open.includes(card.id)||open.length===2)return;
   open.push(card.id);if(open.length===2){turns++;const first=byId.get(open[0]),second=byId.get(open[1]);if(first.pair===second.pair){matched.add(first.id);matched.add(second.id);open=[];if(matched.size===puzzle.cards.length){done=true;draw();finish(400/turns,'All four pairs matched in '+turns+' turns.',puzzle.players.filter(x=>x.source).map(x=>[x.nameTeam,x.source]));return}}}draw()
  },face?(matched.has(card.id)?'sa-match':'sa-revealed'):'');
  b.disabled=done||matched.has(card.id)||open.includes(card.id)||open.length===2;
  b.setAttribute('aria-label',matched.has(card.id)?'Matched '+card.kind+': '+card.label:face?card.kind+': '+card.label:'Reveal card '+(i+1));if(!b.disabled&&!nextFocus)nextFocus=b;grid.append(b)});
  holder.append(grid);if(open.length===2){const mismatch=p('Not a match. Remember these cards, then hide them.','sa-feedback');mismatch.setAttribute('role','status');const hide=btn('Hide cards and continue',()=>{open=[];draw()},'sa-primary');holder.append(mismatch,hide);hide.focus()}else nextFocus?.focus()
 }draw()
}
function drawDraft(puzzle){
 const holder=e('div'),rows=puzzle.rows.slice();content.append(holder);let locked=false;
 function draw(focus=-1){holder.replaceChildren(e('h3',puzzle.year+' '+labelLeague()+' draft'),p('Move players up or down. Earliest actual pick belongs at the top.'));const list=e('ol','','sa-order');rows.forEach((r,i)=>{
  const up=btn('↑ Up',()=>move(i,-1)),down=btn('↓ Down',()=>move(i,1));up.setAttribute('aria-label','Move '+r.name+' up');down.setAttribute('aria-label','Move '+r.name+' down');up.disabled=locked||i===0;down.disabled=locked||i===rows.length-1;
  const label=e('span',(i+1)+'. '+r.name);list.append(add(e('li'),label,up,down));if(i===focus)queueMicrotask(()=>{(up.disabled?down:up).focus()})
 });holder.append(list);
 const submit=btn('Check draft order',()=>{if(locked)return;locked=true;const answer=rows.slice().sort((a,b)=>a.pick-b.pick),right=rows.filter((x,i)=>x.pick===answer[i].pick).length;draw();holder.append(e('h3','Actual pick order'),...answer.map(x=>p('#'+x.pick+' · '+x.name)));finish(right*20,right+' / 5 placed in the exact correct position.',[['Official historical draft reference',puzzle.source],...(puzzle.dataSource?[['Published historical data source',puzzle.dataSource]]:[])])},'sa-primary');submit.disabled=locked;holder.append(submit)
 }function move(i,d){if(locked||i+d<0||i+d>=rows.length)return;[rows[i],rows[i+d]]=[rows[i+d],rows[i]];draw(i+d)}draw()
}
function drawSprint(puzzle){
 const holder=e('div');content.append(holder);let i=0,hits=0;
 function draw(){let locked=false;const q=puzzle.questions[i],answer=q.rows.reduce((a,b)=>a.value>b.value?a:b);holder.replaceChildren(e('h3','Matchup '+(i+1)+' / '+puzzle.questions.length),p('Which player has the higher '+q.metric.toLowerCase()+' in this snapshot?'));const choices=e('div','','sa-answer'),feedback=p('','sa-feedback');feedback.setAttribute('role','status');
 for(const row of q.rows)choices.append(btn(row.name,()=>{if(locked)return;locked=true;hits+=Number(row.name===answer.name);for(const b of choices.children)b.disabled=true;feedback.textContent=(row.name===answer.name?'Correct! ':'Not this time. ')+q.rows.map(x=>x.name+': '+x.value).join(' · ');const next=btn(i+1===puzzle.questions.length?'Results':'Next matchup',()=>{next.disabled=true;if(++i===puzzle.questions.length)finish(hits/puzzle.questions.length*100,hits+' / '+puzzle.questions.length+' higher-stat comparisons correct.',[['ESPN stats source',puzzle.source]]);else draw()},'sa-primary');holder.append(next);next.focus()}));holder.append(choices,feedback)
 }draw()
}
function drawFilm(puzzle){
 const holder=e('div');content.append(holder);holder.append(e('h3','Four rules. Four films.'),p('Assign each title exactly once. Some clues match more than one film; only one full assignment satisfies all the rules. Use the labeled credits and release metadata.'));
 const selects=[];puzzle.rules.forEach((rule,i)=>{const label=e('label','Rule '+(i+1)+' · '+rule.label),select=e('select');select.setAttribute('aria-label','Film for rule '+(i+1));select.append(new Option('Choose a film',''));for(const row of puzzle.rows)select.append(new Option(row.title,row.title));label.className='sa-filmrow';label.append(select);holder.append(label);selects.push(select)});
 const feedback=p('','sa-feedback');feedback.setAttribute('role','status');let locked=false;
 const check=btn('Unlock the film choices',()=>{if(locked)return;const names=selects.map(x=>x.value);if(names.some(x=>!x)||new Set(names).size!==puzzle.rows.length){feedback.textContent='Assign each film exactly once before checking.';return}locked=true;check.disabled=true;selects.forEach(x=>x.disabled=true);const hits=names.filter((x,i)=>x===puzzle.answer[i]).length;feedback.textContent=hits===4?'Lockbox solved!':hits+' of 4 correctly placed. See the unique solution below.';
 holder.append(e('h3','Correct assignments'),...puzzle.answer.map((t,i)=>{const f=puzzle.rows.find(x=>x.title===t);return p('Rule '+(i+1)+' · '+t+' ('+f.year+') · '+f.actor+' · '+f.genre)}));finish(hits*25,hits+' / 4 matching film assignments.',puzzle.rows.map(f=>[f.title,f.source]))},'sa-primary');holder.append(check,feedback)
}
start();
})();
