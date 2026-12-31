
(function(root){
'use strict';
const KEY='scopeMovieMatchupsV1', awards=y=>'https://www.oscars.org/oscars/ceremonies/'+y;
const sets=[
 ['1994 award-season favorites',1995,['Forrest Gump','Pulp Fiction','The Shawshank Redemption','Quiz Show','The Lion King','Speed','Ed Wood','Four Weddings and a Funeral']],
 ['2010 award-season favorites',2011,['Inception','The Social Network','The King\'s Speech','Black Swan','The Fighter','True Grit','Toy Story 3','How to Train Your Dragon']],
 ['2023 award-season favorites',2024,['Oppenheimer','Barbie','Killers of the Flower Moon','Poor Things','Anatomy of a Fall','The Zone of Interest','The Boy and the Heron','Spider-Man: Across the Spider-Verse']]
];
const people=[
 ['Actor','Forrest Gump','Tom Hanks',['John Travolta','Morgan Freeman','Paul Newman'],1995],
 ['Actor','The Shawshank Redemption','Morgan Freeman',['Tom Hanks','John Travolta','Nigel Hawthorne'],1995],
 ['Actor','Pulp Fiction','John Travolta',['Morgan Freeman','Paul Newman','Tom Hanks'],1995],
 ['Director','Pulp Fiction','Quentin Tarantino',['Robert Redford','Robert Zemeckis','Krzysztof Kieslowski'],1995],
 ['Director','Quiz Show','Robert Redford',['Quentin Tarantino','Robert Zemeckis','Krzysztof Kieslowski'],1995],
 ['Director','Forrest Gump','Robert Zemeckis',['Quentin Tarantino','Robert Redford','Krzysztof Kieslowski'],1995],
 ['Actor','Black Swan','Natalie Portman',['Michelle Williams','Annette Bening','Nicole Kidman'],2011],
 ['Actor','The Social Network','Jesse Eisenberg',['Colin Firth','Jeff Bridges','Javier Bardem'],2011],
 ['Actor','True Grit','Jeff Bridges',['Javier Bardem','Jesse Eisenberg','Colin Firth'],2011],
 ['Director','The Social Network','David Fincher',['Tom Hooper','Darren Aronofsky','David O. Russell'],2011],
 ['Director','Black Swan','Darren Aronofsky',['David Fincher','Tom Hooper','David O. Russell'],2011],
 ['Director','The King\'s Speech','Tom Hooper',['David Fincher','Darren Aronofsky','David O. Russell'],2011],
 ['Actor','Oppenheimer','Cillian Murphy',['Bradley Cooper','Colman Domingo','Paul Giamatti'],2024],
 ['Actor','Poor Things','Emma Stone',['Lily Gladstone','Sandra Hüller','Carey Mulligan'],2024],
 ['Director','Oppenheimer','Christopher Nolan',['Martin Scorsese','Justine Triet','Jonathan Glazer'],2024],
 ['Director','Anatomy of a Fall','Justine Triet',['Martin Scorsese','Jonathan Glazer','Christopher Nolan'],2024],
 ['Director','Killers of the Flower Moon','Martin Scorsese',['Christopher Nolan','Justine Triet','Jonathan Glazer'],2024],
 ['Director','The Zone of Interest','Jonathan Glazer',['Martin Scorsese','Justine Triet','Christopher Nolan'],2024]
];
const films=sets.flatMap(x=>x[2]), count=v=>Number.isSafeInteger(v)&&v>=0&&v<100000000?v:0;
function get(store,key){try{return JSON.parse(store.getItem(key)||'null')}catch{return null}}
function bracket(set,picks){
 const round=[...sets[set][2]], path=[];let i=0,teams=round;
 while(teams.length>1){
  const next=[];for(let j=0;j<teams.length;j+=2){
   const pair=teams.slice(j,j+2), choice=picks[i];
   if(!pair.includes(choice))return {pair,stage:teams.length===8?'Quarterfinal':teams.length===4?'Semifinal':'Final',path,picks:path.map(p=>p[2]),champion:null};
   next.push(choice);path.push([...pair,choice]);i++;
  }teams=next;
 }return {pair:[],stage:'Champion',champion:teams[0],path,picks:path.map(p=>p[2])}
}
function clean(v){
 const state={brackets:{},ranking:[],quiz:{rounds:0,answered:0,correct:0,best:0,streak:0}};
 for(let i=0;i<sets.length;i++){
  const b=v?.brackets?.[i];if(b&&Array.isArray(b.picks)){const replay=bracket(i,b.picks.slice(0,7));state.brackets[i]={picks:replay.picks,completed:count(b.completed),champion:replay.champion};}
 }
 if(Array.isArray(v?.ranking))state.ranking=[...new Set(v.ranking.filter(x=>films.includes(x)))];
 const q=v?.quiz||{};for(const k of Object.keys(state.quiz))state.quiz[k]=count(q[k]);
 state.quiz.correct=Math.min(state.quiz.correct,state.quiz.answered);state.quiz.best=Math.min(state.quiz.best,state.quiz.correct,5);state.quiz.streak=Math.min(state.quiz.streak,state.quiz.correct,5);
 return state
}
function quizTotals(store,league){
 const q=get(store,'scopeQuoteStatsV1:'+league)||{},m=[q.practice||{},q.daily||{}],answered=m.reduce((n,v)=>n+count(v.answered),0),correct=Math.min(answered,m.reduce((n,v)=>n+count(v.correct),0));
 return {rounds:m.reduce((n,v)=>n+count(v.rounds),0),answered,correct,streak:Math.min(correct,Math.max(...m.map(v=>count(v.bestStreak)))),best:Math.max(count(Number(raw(store,'scopeQuoteBest:'+league))),count(Number(raw(store,'scopeQuoteBest:'+league+':daily'))))};
}
function raw(s,k){try{return s.getItem(k)}catch{return null}}
function passport(store,state){
 const records=['NBA','NFL','Movies'].map(l=>[l,quizTotals(store,l)]),brackets=Object.values(state.brackets).reduce((n,b)=>n+b.completed,0),gm=get(store,'scopeGMLabDailyV1'),gms=Array.isArray(gm)?new Set(gm.filter(x=>x?.version===1&&['NBA','NFL'].includes(x.sport)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Array.isArray(x.ids)&&x.ids.length===3).map(x=>x.date+':'+x.sport)).size:0;
 const p=get(store,'scope.fanlab.predictions.v1');const predictions=Array.isArray(p?.picks)?new Set(p.picks.filter(x=>x?.eventId&&x?.teamId&&['NBA','NFL'].includes(x.league)).map(x=>x.league+':'+x.eventId)).size:0;
 const badges=[['First tip-off','Complete an NBA trivia round',records[0][1].rounds>0],['First drive','Complete an NFL trivia round',records[1][1].rounds>0],['Film buff','Complete a movie trivia round',records[2][1].rounds>0],['Full Scope explorer','Complete a trivia round in all three categories',records.every(x=>x[1].rounds>0)],['On a roll','Get five consecutive trivia answers right',records.some(x=>x[1].streak>=5)],['Bracket champion','Finish a movie bracket',brackets>0],['Curator','Rank at least five films',state.ranking.length>=5],['Casting director','Finish a five-question cast/director challenge perfectly',state.quiz.best===5],['Front office','Complete a local daily GM Lab puzzle',gms>0],['Fan forecaster','Make a local game prediction',predictions>0]];
 return {records,brackets,gms,predictions,badges,unlocked:badges.filter(b=>b[2]).length,rounds:records.reduce((n,x)=>n+x[1].rounds,0)+state.quiz.rounds}
}
function shuffle(a){const r=a.slice();for(let i=r.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
const api={KEY,sets,people,films,bracket,clean,quizTotals,passport,shuffle};
if(typeof module==='object'&&module.exports){module.exports=api}else root.ScopeMoviePassportCore=Object.freeze(api);
if(!root.document)return;
const d=root.document, app=d.getElementById('app');if(!app)return;
let store;try{store=root.localStorage}catch{store={getItem:()=>null,setItem:()=>{throw Error('Unavailable')}}}
let state=clean(get(store,KEY));
const note=d.getElementById('storage-note');
function save(){try{store.setItem(KEY,JSON.stringify(state));note.textContent='Progress saved on this device.'}catch{note.textContent='Browser storage is unavailable; this session will not persist.'}}
try{const probe=KEY+':probe';store.setItem(probe,'1');store.removeItem(probe);note.textContent='Your progress stays in this browser.'}catch{note.textContent='Browser storage is unavailable; this session will not persist.'}
function el(tag,t,cls){const e=d.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e}
function button(t,fn,cls){const b=el('button',t,cls);b.type='button';b.onclick=fn;return b}
function link(t,url){const a=el('a',t,'source');a.href=url;return a}
function source(year){const a=link('Source: Academy Awards '+year+' ↗',awards(year));a.target='_blank';a.rel='noopener noreferrer';return a}
function panel(title,description){const s=el('section',undefined,'panel');s.append(el('h2',title),el('p',description,'muted'));return s}
function select(options,selected,label,fn){const s=el('select');s.setAttribute('aria-label',label);for(const [value,name] of options){const o=el('option',name);o.value=value;s.append(o)}s.value=String(selected);s.onchange=()=>fn(s.value);return s}
let selected=0,quizRun=null,category='All';
function movie(){
 const grid=el('div',undefined,'layout'),b=panel('Film bracket','Choose your favorite in seven head-to-head matchups. This is your opinion, not an industry ranking.');
 const r=panel('My movie rankings','Add favorites from all three film collections. Move your choices up or down to create a personal ranked list.');
 const q=panel('Cast & director challenge','Five original questions about Academy-recognized performances and directors. Separate from the 750 existing trivia questions.');
 grid.append(b,r,q);app.replaceChildren(grid);
 const renderBracket=()=>{
  b.replaceChildren(el('h2','Film bracket'),el('p','Choose your favorite in seven head-to-head matchups. This is your opinion, not an industry ranking.','muted'),select(sets.map((x,i)=>[i,x[0]]),selected,'Film bracket collection',v=>{selected=Number(v);renderBracket()}),source(sets[selected][1]));
  const saved=state.brackets[selected]||{picks:[],completed:0,champion:null},result=bracket(selected,saved.picks);
  b.append(el('h3',result.stage+' · '+result.path.length+'/7 decisions'));
  if(result.champion){b.append(el('p','🏆 '+result.champion,'win'),button('Play this bracket again',()=>{state.brackets[selected]={picks:[],completed:saved.completed,champion:null};save();renderBracket()}))}
  else{
   const choices=el('div',undefined,'choices');
   for(const title of result.pair)choices.append(button(title,()=>{if(!choices.isConnected)return;const picks=[...result.picks,title],next=bracket(selected,picks);state.brackets[selected]={picks,completed:saved.completed+(next.champion?1:0),champion:next.champion};save();renderBracket();b.querySelector('button')?.focus()}));
   b.append(choices);
  }
  if(result.path.length){const list=el('ol');for(const [a,z,w] of result.path)list.append(el('li',a+' vs '+z+' → '+w));b.append(list)}
 };
 const renderRank=()=>{
  r.replaceChildren(el('h2','My movie rankings'),el('p','Rank your own favorites; not a critics’ or community chart.','muted'));
  const available=films.filter(f=>!state.ranking.includes(f));
  if(available.length){const s=select(available.map(f=>[f,f]),available[0],'Movie to rank',()=>{}),bar=el('div',undefined,'bar');bar.append(s,button('Add to ranking',()=>{if(films.includes(s.value)&&!state.ranking.includes(s.value)){state.ranking.push(s.value);save();renderRank()}}));r.append(bar)}
  if(!state.ranking.length)r.append(el('p','No ranked movies yet.','muted'));
  const l=el('ol',undefined,'rank-list');state.ranking.forEach((f,i)=>{
   const li=el('li'),controls=el('div',undefined,'bar'),move=offset=>{const j=i+offset;if(j<0||j>=state.ranking.length)return;[state.ranking[i],state.ranking[j]]=[state.ranking[j],state.ranking[i]];save();renderRank()};
   const up=button('↑ Up',()=>move(-1)),down=button('↓ Down',()=>move(1));up.disabled=i===0;down.disabled=i===state.ranking.length-1;up.setAttribute('aria-label','Move '+f+' up');down.setAttribute('aria-label','Move '+f+' down');controls.append(up,down,button('Remove',()=>{state.ranking.splice(i,1);save();renderRank()}));li.append(el('strong',f),controls);l.append(li)
  });r.append(l);
 };
 const renderQuiz=()=>{
  q.replaceChildren(el('h2','Cast & director challenge'),el('p','Five original questions. Answer once per clue; every answer has an Academy reference.','muted'));
  if(!quizRun){q.append(select([['All','Mixed'],['Actor','Actor challenge'],['Director','Director challenge']],category,'Challenge category',v=>{category=v;renderQuiz()}),button('Start challenge',()=>{quizRun={questions:shuffle(people.filter(x=>category==='All'||x[0]===category)).slice(0,5),index:0,correct:0,streak:0,best:0,finished:false};renderQuiz();q.querySelector('button')?.focus()},'primary'));return}
  const run=quizRun;
  if(run.finished){q.append(el('h3',run.correct+'/5 correct'),el('p','Best streak this round: '+run.best),button('Play again',()=>{quizRun=null;renderQuiz()}),link('See Passport achievements','./scope-passport.html'));return}
  const question=run.questions[run.index], [mode,film,answer,distractors,year]=question;
  q.append(el('p',(run.index+1)+'/5 • '+run.correct+' correct','muted'),el('p',mode==='Director'?'Who received a directing nomination for '+film+' at the '+year+' Academy Awards?':'Who was nominated for a leading performance in '+film+' at the '+year+' Academy Awards?','question'));
  const choices=el('div',undefined,'choices'),feedback=el('p');feedback.setAttribute('role','status');let answered=false,advanced=false;
  for(const name of shuffle([answer,...distractors])){
   const opt=button(name,()=>{if(answered)return;answered=true;const hit=name===answer;run.correct+=Number(hit);run.streak=hit?run.streak+1:0;run.best=Math.max(run.best,run.streak);
    for(const o of choices.children){o.disabled=true;if(o.textContent===answer)o.className='correct';else if(o===opt)o.className='wrong'}
    feedback.textContent=hit?'Correct!':'Answer: '+answer;
    q.append(source(year));const next=button(run.index===4?'Finish challenge':'Next question',()=>{if(advanced)return;advanced=true;run.index++;if(run.index===run.questions.length){run.finished=true;const stats=state.quiz;stats.rounds++;stats.answered+=5;stats.correct+=run.correct;stats.best=Math.max(stats.best,run.correct);stats.streak=Math.max(stats.streak,run.best);save()}renderQuiz();q.querySelector('button')?.focus()},'primary');q.append(next);next.focus()
   });choices.append(opt)
  }q.append(choices,feedback)
 };
 renderBracket();renderRank();renderQuiz()
}
function descriptor(p){return ['THE FULL SCOPE PASSPORT','Device-local personal records',p.unlocked+'/'+p.badges.length+' achievements unlocked',p.rounds+' completed trivia / cast rounds',...p.records.map(([l,t])=>l+': '+t.correct+'/'+t.answered+' correct · streak '+t.streak),p.brackets+' movie brackets completed',p.gms+' local GM Lab puzzles · '+p.predictions+' predictions made'].join('\n')}
function showPassport(){
 state=clean(get(store,KEY)||state);const p=passport(store,state),grid=el('div',undefined,'layout'),a=panel('Your passport stamps','Unlocked by recorded activity, never by a fabricated or global ranking.'),r=panel('Personal records','Completed trivia attempts from this browser, including practice and daily rounds. Older attempts without a saved record are not counted.'),s=panel('Your shareable card','A private, locally generated snapshot. No name, email, account ID or other personal information is included.');
 for(const [name,description,unlocked] of p.badges){const x=el('div',undefined,'badge'+(unlocked?' unlocked':''));x.append(el('strong',(unlocked?'✓ ':'○ ')+name),el('small',description));a.append(x)}
 for(const [l,t] of p.records){const row=el('div',undefined,'stat');row.append(el('h3',l+' trivia'),el('p',t.rounds+' completed rounds · '+t.correct+'/'+t.answered+' correct'),el('p','Best streak '+t.streak+' · Best points '+t.best),link('Play '+l+' trivia','./?quotes='+l));r.append(row)}
 r.append(el('p','Cast/director: '+state.quiz.rounds+' completed · '+state.quiz.correct+'/'+state.quiz.answered+' correct · Best '+state.quiz.best+'/5 · Streak '+state.quiz.streak),el('p','Movie brackets completed: '+p.brackets+' · Films ranked: '+state.ranking.length),el('p','GM Lab completions: '+p.gms+' · predictions made: '+p.predictions+' (not a winning score)'));
 const summary=descriptor(p);const card=el('div',undefined,'scorecard');summary.split('\n').forEach((line,i)=>card.append(el(i===0?'h3':'p',line)));s.append(card);
 const feedback=el('p');feedback.setAttribute('role','status');
 const download=button('Download card PNG',()=>{try{
   const canvas=d.createElement('canvas');canvas.width=1080;canvas.height=720;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
   ctx.fillStyle='#14273c';ctx.fillRect(0,0,1080,720);ctx.fillStyle='#ffb96a';ctx.fillRect(0,0,16,720);let y=64;
   for(const [i,line] of summary.split('\n').entries()){ctx.fillStyle=i===0?'#ffb96a':'#f5f7ff';ctx.font=(i===0?'bold 48':'30')+'px system-ui';ctx.fillText(line,48,y,984);y+=i===0?77:59}
   const a=d.createElement('a');a.href=canvas.toDataURL('image/png');a.download='full-scope-passport.png';a.click();feedback.textContent='Card downloaded locally.';
  }catch{feedback.textContent='Image export not available; copy the text instead.'}});
 const copy=button('Copy card text',async()=>{try{await root.navigator.clipboard.writeText(summary);feedback.textContent='Copied to clipboard.'}catch{const box=el('textarea');box.value=summary;box.setAttribute('aria-label','Shareable card text');box.readOnly=true;s.append(box);box.select();feedback.textContent='Select and copy your card text below.'}});
 const bar=el('div',undefined,'bar');bar.append(download,copy,link('Play Movie Matchups','./movie-matchups.html'));s.append(bar,feedback);grid.append(a,r,s);app.replaceChildren(grid)
}
if(d.body.dataset.page==='movie')movie();else{showPassport();root.addEventListener('storage',showPassport);root.addEventListener('pageshow',showPassport)}
})(typeof window!=='undefined'?window:globalThis);
