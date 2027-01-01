;(()=>{
'use strict';
const root=document.querySelector('#fan-main'),C=window.ScopeGMLab,config=window.ScopeAccountConfig,bridge=window.ScopeAccount;
const el=(tag,s='',cls='')=>{const e=document.createElement(tag);e.textContent=s;if(cls)e.className=cls;return e},add=(e,...xs)=>{e.append(...xs);return e},p=s=>el('p',s),box=(t,...xs)=>add(el('section','','fc-card'),el('h2',t),...xs),btn=(t,f)=>{const x=el('button',t);x.type='button';x.onclick=f;return x},link=(t,h)=>{const a=el('a',t);a.href=h;return a},field=(t,x)=>{x.setAttribute('aria-label',t);return add(el('label',t),x)};
const nav=add(el('nav'),link('Home','./football.html#home'),link('Account','./scope-account.html'),link('Practice GM Lab','./gm-lab.html?view=daily'),link('Fan Lab (local)','./fan-lab.html?view=predict'),link('Original browser GM standings','./?competition=Leaderboard'));
root.append(nav,el('h1','Full Scope Fan Competition'),p('Free, no money, stakes or prizes. Ranked entries use invited accounts and server-verified results. Practice and original browser-GM competition scores stay separate.'));
if(config?.enabled!==true||config?.fanCompetitionEnabled!==true||!bridge||typeof bridge.callFanCompetition!=='function'||!C||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(config.url||'')||!/^sb_publishable_[\w-]+$/.test(config.publishableKey||'')){
 root.append(box('Account-ranked competitions not active',p('These competitions are staged but are not accepting entries. No rankings or poll votes have been fabricated. Continue using the existing ranked competition and local practice tools.')));return;
}
let sport=new URLSearchParams(location.search).get('sport')==='NFL'?'NFL':'NBA',date=C.day(),account=null,mine=null,rev=0,busy=false;
const dateControl=el('input'),sportControl=el('select'),status=el('p','','fc-status'),content=el('div'),communityHost=el('div');status.setAttribute('role','status');
dateControl.type='date';dateControl.value=date;for(const s of ['NBA','NFL']){const o=el('option',s);o.value=s;sportControl.append(o)}sportControl.value=sport;
sportControl.onchange=()=>{sport=sportControl.value;refresh()};dateControl.onchange=()=>{date=dateControl.value;refresh()};
root.append(add(el('div','','fc-controls'),field('League',sportControl),field('Leaderboard and games date',dateControl),btn('Refresh',refresh)),status,content,communityHost);
const community=window.ScopeFanCommunity?.mount(communityHost,{bridge,read,today:()=>C.day()});
const code=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)?'GM '+x.replace(/-/g,'').slice(0,12):'Unavailable';
function message(s){status.textContent=s}
async function read(op,payload){const res=await fetch(config.url+'/rest/v1/rpc/scope_fan_read_v1',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({op,p:payload}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Fan service not available');const data=await res.json();if(!Array.isArray(data?.items)||typeof data.asOf!=='string'||!Number.isFinite(Date.parse(data.asOf)))throw Error('Invalid fan response');return data}
const week=d=>{const v=new Date(C.ordinal(d)*86400000);v.setUTCDate(v.getUTCDate()-((v.getUTCDay()+6)%7));return v.toISOString().slice(0,10)};
async function action(op,payload,button){if(busy||!account)return;busy=true;button.disabled=true;message('Submitting…');try{await bridge.callFanCompetition(op,payload);await refresh();message('Entry confirmed by the service.')}catch(e){message('Entry not confirmed. It may already be locked, past cutoff, or the service may be unavailable. Refresh to verify.')}finally{busy=false;button.disabled=false}}
function table(headers,rows){const t=el('table'),thead=el('thead'),tb=el('tbody');thead.append(add(el('tr'),...headers.map(x=>el('th',x))));for(const row of rows)tb.append(add(el('tr'),...row.map(x=>el('td',String(x)))));return add(el('div','','fc-scroll'),add(t,thead,tb))}
function gm(s,d,rank){
 const section=box('Daily GM Challenge · '+s,p('Same dated fictional credit puzzle. Public pseudonymous score is computed by the server from your three choices. Only today’s Eastern puzzle accepts a ranked entry.'));
 const today=C.day(Date.parse(rank?.asOf||new Date().toISOString())),model=C.challenge(today,s),entry=mine?.gm?.find(x=>x.date===today&&x.sport===s),selects=[];
 if(account&&mine){if(mine.code)section.append(p('Your public code: '+code(mine.code)));if(entry)section.append(p('Today’s ranked score locked: '+entry.score+'/100.'));else{
 section.append(p(today+' · Budget '+model.budget+' · Win-now weight '+model.win+' · Future weight '+model.future+'.'));
 for(const g of model.groups){const sel=el('select'),empty=el('option','Choose…');empty.value='';sel.append(empty);for(const o of g.options){const opt=el('option',o.label+' | cost '+o.price+' | now '+o.now+' | future '+o.future);opt.value=o.id;sel.append(opt)}selects.push(sel);section.append(field(g.name+' decision',sel))}
 const submit=btn('Submit public ranked score',()=>{const ids=selects.map(x=>x.value);try{const r=C.evaluate(model,ids);if(!r.legal)throw Error('Over budget by '+r.over+' credits.');action('submit_gm',{sport:s,date:today,ids},submit)}catch(e){message(e.message)}});section.append(p('Submission posts only your randomly assigned GM code and score to the public ranking. One entry per invited account, per date and league.'),submit);
 }}else section.append(p('Sign in with an enabled invited account to submit.'),link('Sign in','./scope-account.html'));
 section.append(el('h3','Public ranking · '+d),rank?rank.items.length?table(['GM code','Score /100'],rank.items.map(x=>[code(x.code),x.score])):p('No verified entries yet.'):p('Public ranking not verified; service unavailable.'));
 return section;
}
function predictions(s,d,games,ranks){
 const section=box('Game picks · '+s,p('Select a winning team before its scheduled start, with a recently verified schedule. Final results only use the trusted server intake; no live or missing results are scored.'));
 if(!games)section.append(p('Game feed not verified. No predictions can be submitted.'));
 else if(!games.items.length)section.append(p('No verified scheduled games for '+d+'.'));
 else for(const g of games.items){
  const own=mine?.picks?.find(x=>x.sport===s&&x.event_id===g.event_id),card=box(g.away_name+' at '+g.home_name,p(new Date(g.starts).toLocaleString('en-US',{timeZone:'America/New_York'})+' Eastern · '+g.state),p('Source reviewed '+new Date(g.observed).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET'));
  if(/^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/(basketball\/nba|football\/nfl)\/scoreboard\?dates=\d{8}&limit=100$/.test(g.source_url||''))card.append(link('Source scoreboard',g.source_url));
  if(own)card.append(p('Your prediction is locked · '+own.result+'.'));
  else if(account&&mine&&g.available===true){for(const [id,name] of [[g.home_id,g.home_name],[g.away_id,g.away_name]]){const b=btn('Pick '+name,()=>action('pick',{sport:s,event_id:g.event_id,team_id:id},b));card.append(b)}}else card.append(p('Unavailable or account sign-in needed.'));
  if(g.state==='final')card.append(p('Reported final: '+g.away_name+' '+g.away_score+' · '+g.home_name+' '+g.home_score));
  section.append(card);
 }
 section.append(el('h3','Weekly prediction accuracy · '+week(d)),p('Monday–Sunday Eastern game dates; at least three verified, graded selections to appear. Ties and void games excluded; sample size and accuracy shown.'));
 section.append(ranks?ranks.items.length?table(['GM code','Correct','Graded','Accuracy'],ranks.items.map(x=>[code(x.code),x.correct,x.graded,x.accuracy+'%'])):p('No qualified verified entries this week.'):p('Weekly standings unavailable.'));
 return section;
}
function polls(data){
 const section=box('Published community polls',p('Only authorized staff-published polls appear; one vote per invited account. Only aggregate counts are public.'));
 if(!data)return add(section,p('Poll service unavailable.'));if(!data.items.length)return add(section,p('No published polls available.'));
 for(const x of data.items){const poll=box(x.title,p(x.open?'Voting open':'Voting closed'),p('Closes '+new Date(x.closes).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET')),own=mine?.votes?.find(v=>v.poll_id===x.id);
 if(Array.isArray(x.choices)&&Array.isArray(x.counts)&&x.choices.length===x.counts.length)for(const [i,t] of x.choices.entries()){
  poll.append(p(t+' · '+x.counts[i]+' vote(s)'+(own?.choice===i?' · Your vote':'')));if(account&&mine&&x.open&&!own){const b=btn('Vote: '+t,()=>action('vote',{poll_id:x.id,choice:i},b));poll.append(b)}
 }section.append(poll)}return section;
}
async function refresh(){
 const id=++rev,s=sport,d=date;if(!Number.isFinite(C.ordinal(d))){message('Select a valid date.');return}message('Checking account and published data…');content.replaceChildren();
 let newAccount=null,newMine=null;try{newAccount=await bridge.getSession();newMine=newAccount?await bridge.callFanCompetition('my_entries',{}):null}catch{newAccount=null;newMine=null}
 if(id!==rev)return;account=newAccount;mine=newMine;
 const communityTask=community?community.refresh(s,newAccount):Promise.resolve();
 const settled=await Promise.allSettled([read('gm_ranks',{sport:s,date:d}),read('games',{sport:s,date:d}),read('prediction_ranks',{sport:s,date:week(d)}),read('polls',{})]);
 if(id!==rev)return;
 const [r,g,l,v]=settled.map(x=>x.status==='fulfilled'?x.value:null);
 // Do not present a guessed official date or submit controls if the ranking read is unavailable.
 if(!r){account=null;mine=null}
 content.replaceChildren(gm(s,d,r),predictions(s,d,g,l),polls(v));
 message(settled.every(x=>x.status==='fulfilled')?'Published data checked.': 'Some published data are unavailable; no results have been assumed.');
 await communityTask;
}
refresh();
})();
