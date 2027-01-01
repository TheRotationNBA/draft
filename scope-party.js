(()=>{'use strict';
const C=window.ScopeParty,root=document.querySelector('#party-app'),tabs=document.querySelector('#party-tabs'),status=document.querySelector('#party-status'),labels={quiz:'Custom Quiz',pairs:'Matching Pairs',tiers:'Tier Board',score:'Scorekeeper',words:'Forbidden Words'},desc={quiz:'Write questions, three options and the correct answer. Play the deck with checked answers.',pairs:'Create two-word associations and challenge friends to match the shuffled hidden cards.',tiers:'Rank any set of your own entries in a personal S-to-D tier board.',score:'Record your friendly group’s manually reported round scores. Totals are calculated locally.',words:'Write a target word and three words the clue-giver cannot say. Pass the device to the clue-giver.'};
const E=(t,txt='',cl='')=>{const n=document.createElement(t);n.textContent=txt;if(cl)n.className=cl;return n},put=(p,...c)=>{p.append(...c);return p},button=(txt,fn,cl='')=>{const b=E('button',txt,cl);b.type='button';b.onclick=fn;return b};
let state=C.defaults(),active='quiz',session=null,matchTimer=null;
try{state=C.clean(JSON.parse(localStorage.getItem(C.KEY)||'null'))}catch{}
const q=new URLSearchParams(location.search);if(C.tools.includes(q.get('tool')))active=q.get('tool');
const game=()=>state[active],play=()=>root.querySelector('.gamebody');
function save(){state=C.clean(state);try{localStorage.setItem(C.KEY,JSON.stringify(state));status.textContent='Saved locally on this device.'}catch{status.textContent='Storage unavailable. Current session only.'}}
function resetSession(){if(matchTimer){clearTimeout(matchTimer);matchTimer=null}session=null}
function change(fn,redraw=false){fn(game());save();resetSession();if(redraw)draw();else renderPlay()}
function field(label,value,max,fn,type='text'){const i=E('input');i.type=type;i.maxLength=max;i.value=value;i.setAttribute('aria-label',label);i.oninput=()=>fn(i.value,i);return put(E('label',label),i)}
function choose(label,value,options,fn){const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=E('option',t);o.value=v;s.append(o)}s.value=value;s.onchange=()=>fn(s.value);return put(E('label',label),s)}
function rm(collection,i){change(g=>g[collection].splice(i,1),true)}
function add(collection,newItem,max){if(game()[collection].length>=max)return status.textContent='Maximum '+max+' entries reached.';change(g=>g[collection].push(newItem),true)}
function download(name,txt,mime){const u=URL.createObjectURL(new Blob([txt],{type:mime})),a=E('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function editor(c){const g=game();c.append(field('Game title',g.title,50,v=>change(x=>x.title=v)));
 const cards=E('div','','cardlist');c.append(cards);
 if(active==='quiz'){
  g.cards.forEach((v,i)=>{const p=put(E('div','','gamecard'),E('h3','Question '+(i+1)),field('Question '+(i+1)+' prompt',v.prompt,150,s=>change(x=>x.cards[i].prompt=s)));
   v.options.forEach((a,j)=>p.append(field('Question '+(i+1)+' option '+(j+1),a,70,s=>change(x=>x.cards[i].options[j]=s))));
   p.append(choose('Question '+(i+1)+' correct option',v.answer,[[0,'Option 1'],[1,'Option 2'],[2,'Option 3']],s=>change(x=>x.cards[i].answer=Number(s))),button('Remove question '+(i+1),()=>rm('cards',i)));cards.append(p)});
  c.append(button('Add question',()=>add('cards',{prompt:'',options:['','',''],answer:0},30)));
 }else if(active==='pairs'){
  g.cards.forEach((v,i)=>cards.append(put(E('div','','gamecard'),E('h3','Pair '+(i+1)),field('Pair '+(i+1)+' first card',v[0],40,s=>change(x=>x.cards[i][0]=s)),field('Pair '+(i+1)+' matching card',v[1],40,s=>change(x=>x.cards[i][1]=s)),button('Remove pair '+(i+1),()=>rm('cards',i)))));
  c.append(button('Add matching pair',()=>add('cards',['',''],12)));
 }else if(active==='tiers'){
  g.entries.forEach((v,i)=>cards.append(put(E('div','','gamecard'),field('Entry '+(i+1),v.text,50,s=>change(x=>x.entries[i].text=s)),choose('Tier for entry '+(i+1),v.tier,C.tierNames.map(t=>[t,t]),s=>change(x=>x.entries[i].tier=s)),button('Remove entry '+(i+1),()=>rm('entries',i)))));
  c.append(button('Add tier entry',()=>add('entries',{text:'',tier:'Unranked'},30)));
 }else if(active==='score'){
  c.append(choose('Team count',g.teams.length,Array.from({length:7},(_,i)=>[i+2,(i+2)+' teams']),s=>{const n=Number(s);if(n<g.teams.length&&!confirm('Remove the last teams and their scores?'))return draw();change(x=>{while(x.teams.length<n){x.teams.push('Team '+(x.teams.length+1));x.rounds.forEach(r=>r.push(0))}x.teams=x.teams.slice(0,n);x.rounds=x.rounds.map(r=>r.slice(0,n))},true)}));
  g.teams.forEach((v,i)=>cards.append(field('Team '+(i+1)+' name',v,32,s=>change(x=>x.teams[i]=s))));
  g.rounds.forEach((r,i)=>{const panel=put(E('div','','gamecard'),E('h3','Round '+(i+1)));r.forEach((v,j)=>panel.append(field('Round '+(i+1)+' team '+(j+1)+' score',v,4,(s,input)=>{const n=Math.max(-999,Math.min(999,Math.trunc(Number(s)||0)));change(x=>x.rounds[i][j]=n);if(s&&Number(s)!==n)input.value=n},'number')));if(g.rounds.length>1)panel.append(button('Remove round '+(i+1),()=>rm('rounds',i)));cards.append(panel)});
  c.append(button('Add round',()=>add('rounds',g.teams.map(()=>0),20)));
 }else{
  g.cards.forEach((v,i)=>{const p=put(E('div','','gamecard'),E('h3','Card '+(i+1)),field('Card '+(i+1)+' target word',v.word,65,s=>change(x=>x.cards[i].word=s)));v.forbidden.forEach((w,j)=>p.append(field('Card '+(i+1)+' forbidden word '+(j+1),w,40,s=>change(x=>x.cards[i].forbidden[j]=s))));p.append(button('Remove card '+(i+1),()=>rm('cards',i)));cards.append(p)});
  c.append(button('Add guessing card',()=>add('cards',{word:'',forbidden:['','','']},30)));
 }
 const file=E('input');file.type='file';file.accept='.json,application/json';file.className='inputfile';file.setAttribute('aria-label','Import '+labels[active]+' JSON');const target=active;
 file.onchange=async()=>{const f=file.files?.[0];if(!f)return;try{if(f.size>90000)throw Error('File exceeds 90 KB.');const imported=C.importGame(target,await f.text());if(active!==target)return;if(confirm('Replace only this '+labels[target]+' with the imported file?')){state[target]=imported;save();resetSession();draw()}}catch(e){status.textContent=e.message}finally{file.value=''}};
 c.append(put(E('div','','actions'),button('Export game JSON',()=>download('full-scope-'+active+'.json',C.exportGame(active,game()),'application/json'),'primary'),button('Reset this game',()=>{if(confirm('Reset only this game?')){state[active]=C.defaults()[active];save();resetSession();draw()}})),put(E('label','Import matching saved game JSON'),file),E('p','Import/export is explicit. File content stays on this device. Game templates contain only the entries shown; score sheets also include manually entered rounds.','quiet'));
}
function renderPlay(){const p=play();if(!p)return;p.replaceChildren();const g=game();p.append(E('h2',g.title||labels[active]),E('p',desc[active],'quiet'));
 if(active==='tiers'){for(const t of C.tierNames)p.append(put(E('div','','tier-row'),E('strong',t),E('span',g.entries.filter(v=>v.tier===t).map(v=>v.text).filter(Boolean).join(' · ')||'—')));p.append(button('Download tier board text',()=>download('full-scope-tiers.txt',C.tierText(g),'text/plain'),'primary'));return}
 if(active==='score'){const totals=C.scoreTotals(g),board=E('div','','tally');for(let i=0;i<g.teams.length;i++)board.append(put(E('div',g.teams[i]||('Team '+(i+1))),E('b',String(totals[i]))));p.append(board,E('p',g.rounds.length+' manually recorded rounds. No verified or public scores.','quiet'),button('Download score sheet text',()=>download('full-scope-scores.txt',C.scoreText(g),'text/plain'),'primary'));return}
 if(!session){const ok=C.ready(active,g);p.append(E('p',ok?'Your deck is ready. Start a round when everyone is ready.':active==='pairs'?'Enter at least two pairs; every card text must be nonempty and different.':'Fill every field and use distinct answer choices or forbidden words.','quiet'));const b=button('Start '+labels[active],()=>{if(!C.ready(active,game()))return;session={index:0,correct:0,passed:0,answered:null,revealed:false,finished:false};if(active==='pairs')Object.assign(session,{board:C.pairBoard(game()),open:[],matched:[],turns:0});renderPlay()},'primary');b.disabled=!ok;p.append(b);return}
 if(active==='quiz'){
  if(session.finished){p.append(E('h3','Result: '+session.correct+' / '+g.cards.length+' correct'),button('Play again',()=>{resetSession();renderPlay()}));return}
  const card=g.cards[session.index];p.append(E('strong','Question '+(session.index+1)+' of '+g.cards.length),E('h3',card.prompt));const choices=E('div','','playopts');card.options.forEach((v,i)=>{const b=button(v,()=>{if(session.answered!==null)return;session.answered=i;if(i===card.answer)session.correct++;renderPlay()});b.disabled=session.answered!==null;choices.append(b)});p.append(choices);
  if(session.answered!==null)p.append(E('p',session.answered===card.answer?'Correct!':'Correct answer: '+card.options[card.answer],'choice-correct'),button(session.index===g.cards.length-1?'Finish quiz':'Next question',()=>{session.index++;session.answered=null;session.finished=session.index>=g.cards.length;renderPlay()},'primary'));
 }else if(active==='pairs'){
  p.append(E('p',session.matched.length/2+' / '+g.cards.length+' pairs found · '+session.turns+' turns'));const board=E('div','','board');
  session.board.forEach((v,i)=>{const matched=session.matched.includes(i),flipped=session.open.includes(i);const b=button(matched||flipped?v.text:'?',()=>{if(!session||session.open.length>=2||session.matched.includes(i)||session.open.includes(i))return;session.open.push(i);if(session.open.length===2){session.turns++;const [a,b]=session.open;if(session.board[a].id===session.board[b].id){session.matched.push(a,b);session.open=[]}else matchTimer=setTimeout(()=>{if(session){session.open=[];matchTimer=null;renderPlay()}},850)}renderPlay()},matched?'matched':flipped?'flipped':'');b.disabled=matched||flipped||session.open.length===2;b.setAttribute('aria-label',matched||flipped?v.text:'Hidden card '+(i+1));board.append(b)});p.append(board);if(session.matched.length===session.board.length)p.append(E('h3','All pairs found!'),button('Play again',()=>{resetSession();renderPlay()}));
 }else{
  if(session.finished){p.append(E('h3',session.correct+' guessed · '+session.passed+' passed'),button('Play again',()=>{resetSession();renderPlay()}));return}
  p.append(E('p','Card '+(session.index+1)+' / '+g.cards.length+' · '+session.correct+' guessed'));
  if(!session.revealed){p.append(E('p','Hand the device to the clue-giver. Keep the card hidden from guessers.'),button('Reveal clue card',()=>{session.revealed=true;renderPlay()},'primary'));return}
  const card=g.cards[session.index];p.append(put(E('div','','wordcard'),E('p','Get them to guess'),E('h3',card.word),E('p','Do not say: '+card.forbidden.join(' · '))));
  for(const [name,correct] of [['Guessed',true],['Pass',false]])p.append(button(name,()=>{if(correct)session.correct++;else session.passed++;session.index++;session.revealed=false;session.finished=session.index>=g.cards.length;renderPlay()},correct?'primary':''));
 }
}
function draw(){for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.tool===active));const c=E('div','','controls'),left=put(E('section','','panel'),E('h2',labels[active]+' editor'),E('p',desc[active],'quiet'),c),right=put(E('section','','panel'),E('div','','gamebody'));left.id='party-editor';right.id='party-play';const quick=E('div','','actions quick');quick.append(button('Jump to game',()=>right.scrollIntoView({block:'start'}),'primary'),button('Jump to editor',()=>left.scrollIntoView({block:'start'})));root.replaceChildren(quick,put(E('div','','editor'),left,right));editor(c);renderPlay()}
for(const k of C.tools){const b=button(labels[k],()=>{active=k;resetSession();const u=new URL(location.href);u.search='?tool='+k;history.replaceState(null,'',u);draw()});b.dataset.tool=k;tabs.append(b)}
draw();
})();
