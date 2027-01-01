/* One sports desk across the homepage, destinations, simulators, Playbook and standings. */
;(()=>{
'use strict'
const legacy=window.rotationDeskFeed, read=window.rotationDeskRead
const el=(tag,text='',className='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n}
const button=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
const link=(text,href,external=false)=>{const a=el('a',text);a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a}
const tz='America/New_York', leagues=['NBA','NFL'], reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Touch browsers can retain :hover and focus after a tap. Only pause for real
// mouse hover or keyboard-visible focus; touch/manual gestures use a timed hold.
const fineHover=matchMedia('(hover: hover) and (pointer: fine)');
let scrollInput='';
document.addEventListener('pointerdown',e=>{scrollInput=e.pointerType==='touch'?'touch':'pointer'},{capture:true,passive:true});
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')scrollInput='pointer'},{capture:true,passive:true});
document.addEventListener('keydown',()=>{scrollInput='keyboard'},{capture:true});
function scrollInteraction(area,except=[]){
 const active=document.activeElement;
 return (fineHover.matches&&scrollInput!=='touch'&&area.matches(':hover'))||
  (scrollInput!=='touch'&&active&&area.contains(active)&&active.matches(':focus-visible')&&!except.includes(active));
}
const onScreen=area=>{const rect=area.getBoundingClientRect();return !!(rect.width&&rect.height&&rect.bottom>0&&rect.top<innerHeight)};
const validGame=g=>g&&leagues.includes(g.s)&&/^\d+$/.test(String(g.id))&&/^[A-Z0-9]{2,5}$/.test(g.a)&&/^[A-Z0-9]{2,5}$/.test(g.b)&&['pre','in','post'].includes(g.phase)
const date=(v,options)=>Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('en-US',{timeZone:tz,...options}):'Time unavailable'
const recent=g=>Date.now()-Date.parse(g.checked)<300000
const hot=g=>g.phase==='in'&&recent(g)
const gameStatus=g=>g.phase==='pre'?(/postpon|cancel|suspend|delay/i.test(g.detail||'')?String(g.detail):date(g.tip,{hour:'numeric',minute:'2-digit'})+' ET'):g.phase==='in'&&!hot(g)?'Delayed · last reported':String(g.detail|| (g.phase==='post'?'Final':'In progress'))
const safeNews=x=>x&&['nba','nfl'].includes(x.league)&&typeof x.title==='string'&&x.title.trim()&&!/\b(?:bet(?:s|ting|tors?|table)?|sportsbooks?|parlays?|moneylines?|wagers?|wagering|bookmakers?|over\/under|point spreads?|sportsline|casino|gambling|prop picks|player props|betting odds|baseball|hockey|soccer|tennis|volleyball|bowling|curling|cricket|rugby|lacrosse|golf|MLB|NHL|MLS|PGA|LPGA|NASCAR|Formula 1|FIFA|UFC|MMA|Premier League|Champions League|World Cup)\b/i.test(String(x.title||''))&&typeof x.link==='string'&&/^https:\/\/news\.google\.com\/rss\/articles\//.test(x.link)&&Date.now()-Date.parse(x.posted)<172800000&&Date.parse(x.posted)<=Date.now()+600000
const desks=[]
let games,news,newsFailed=false,scoreFailed=false,scoreLoading=false,newsLoading=false
// ESPN scoreboards are requested one calendar day at a time (Eastern time).
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:tz})
const dayOf=v=>Number.isFinite(Date.parse(v))?new Date(v).toLocaleDateString('sv-SE',{timeZone:tz}):''
const shiftDay=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
const dayLabel=d=>(d===today()?'Today · ':d===shiftDay(today(),-1)?'Yesterday · ':d===shiftDay(today(),1)?'Tomorrow · ':'')+date(d+'T12:00:00Z',{weekday:'short',month:'short',day:'numeric'})
const dayCache=new Map(),inflight=new Map()
const scopedLeagues=scope=>scope?[scope]:leagues
const dayKey=(league,day)=>league+'|'+day
const statusFor=(scope,day)=>{const records=scopedLeagues(scope).map(l=>dayCache.get(dayKey(l,day)));return records.some(r=>!r)?'pending':records.some(r=>!r.ok)?'unavailable':'ready'}
function onDay(scope,day){
 const map=new Map()
 for(const g of games||[])if((!scope||g.s===scope)&&dayOf(g.tip)===day)map.set(g.s+':'+g.id,g)
 for(const l of scopedLeagues(scope))for(const g of dayCache.get(dayKey(l,day))?.games||[]){
  const key=g.s+':'+g.id,old=map.get(key)
  const rank={pre:0,in:1,post:2}
  if(!old||rank[g.phase]>rank[old.phase]||rank[g.phase]===rank[old.phase]&&Date.parse(g.checked)>=Date.parse(old.checked))map.set(key,g)
 }
 return Array.from(map.values()).sort((a,b)=>Number(hot(b))-Number(hot(a))||Date.parse(a.tip)-Date.parse(b.tip)||String(a.id).localeCompare(String(b.id)))
}
function parseScoreboard(data,league,day){
 if(!Array.isArray(data?.events))throw Error('Invalid score feed')
 const stamp=new Date().toISOString(),rows=[]
 for(const event of data.events){
  const comp=event.competitions?.[0],a=comp?.competitors?.find(x=>x.homeAway==='away'),b=comp?.competitors?.find(x=>x.homeAway==='home'),state=(comp?.status||event.status)?.type
  const tip=comp?.date||event.date
  const row={id:String(event.id??''),s:league,a:String(a?.team?.abbreviation||'').toUpperCase(),b:String(b?.team?.abbreviation||'').toUpperCase(),sa:a?.score,sb:b?.score,phase:state?.completed?'post':state?.state,detail:state?.shortDetail||state?.description||'',tip,checked:stamp}
  if(validGame(row)&&dayOf(tip)===day)rows.push(row)
 }
 return rows
}
async function loadDay(league,day){
 const key=dayKey(league,day),old=dayCache.get(key),ttl=old?.ok?(day===today()?60000:day<today()?1800000:300000):60000
 if(old&&Date.now()-old.at<ttl)return
 if(inflight.has(key))return inflight.get(key)
 const task=(async()=>{
  try{
   const url='https://site.api.espn.com/apis/site/v2/sports/'+(league==='NBA'?'basketball/nba':'football/nfl')+'/scoreboard?dates='+day.replaceAll('-','')+'&limit=100'
   const r=await fetch(url,{signal:AbortSignal.timeout(12000),cache:'no-store',credentials:'omit'})
   if(!r.ok)throw Error('Scoreboard unavailable')
   const result=parseScoreboard(await r.json(),league,day)
   dayCache.set(key,{ok:true,games:result,at:Date.now()})
  }catch{dayCache.set(key,{ok:false,games:old?.games||[],at:Date.now()})}
  finally{inflight.delete(key);desks.forEach(d=>d.drawGames())}
 })()
 inflight.set(key,task)
 return task
}
function loadDays(scope,dates){return Promise.all(dates.flatMap(day=>scopedLeagues(scope).map(l=>loadDay(l,day))))}
// Read-only public current-day scoreboard shared with navigation.
window.rotationDeskPublicGames=async function(){const day=today();await loadDays(null,[day]);return {games:onDay(null,day),complete:statusFor(null,day)==='ready'}};
// Share the same dated scoreboard cache with franchise pages. Never invent games.
window.rotationDeskTeamGames=async function(league,abbr,range=7){
 if(!leagues.includes(league)||!(/^[A-Z0-9]{2,4}$/.test(abbr)))return {games:[],reportedDays:0,days:0}
 const n=Math.min(7,Math.max(0,Number.isInteger(range)?range:7)),center=today(),dates=[center]
 for(let i=1;i<=n;i++)dates.push(shiftDay(center,-i),shiftDay(center,i))
 const normal=a=>window.ScopeSports?.key(league,a)||a
 let timeout;await Promise.race([Promise.all([refreshScores(),loadDays(league,dates)]),new Promise(resolve=>timeout=setTimeout(resolve,8000))]);clearTimeout(timeout)
 const found=new Map()
 for(const d of dates)for(const g of onDay(league,d)){let a=normal(g.a),b=normal(g.b);if(a===abbr||b===abbr)found.set(String(g.id),{...g,a,b})}
 return {games:[...found.values()].sort((a,b)=>Date.parse(a.tip)-Date.parse(b.tip)),reportedDays:dates.filter(d=>dayCache.get(dayKey(league,d))?.ok).length,days:dates.length,from:shiftDay(center,-n),to:shiftDay(center,n)}
}
function token(){
 try{let t=localStorage.getItem('scopeManager');if(!/^[a-f0-9]{64}$/.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem('scopeManager',t)}return t}catch{return null}
}
function setGames(rows){if(!Array.isArray(rows))return;games=rows.filter(validGame);scoreFailed=false;desks.forEach(d=>d.drawGames())}
async function refreshScores(){
 if(legacy){let rows=legacy.games();if(Array.isArray(rows))setGames(rows);return}
 if(scoreLoading)return
 scoreLoading=true
 try{const t=token();if(!t||!read)throw Error();const result=await read('scope_arena',{token:t,kind_id:'',ref_id:'',vote:''});if(!Array.isArray(result?.games))throw Error();setGames(result.games)}
 catch{scoreFailed=true;desks.forEach(d=>d.drawGames())}
 finally{scoreLoading=false}
}
async function refreshNews(){
 if(newsLoading)return
 newsLoading=true
 try{const rows=legacy?await legacy.news():await read('scope_news',{});if(!Array.isArray(rows))throw Error();news=rows.filter(safeNews).sort((a,b)=>Date.parse(b.posted)-Date.parse(a.posted));newsFailed=false}
 catch{newsFailed=true}
 finally{newsLoading=false;desks.forEach(d=>d.drawNews())}
}
function newsRows(scope){const seen=new Set();return (news||[]).filter(x=>{
 if(scope&&x.league!==scope.toLowerCase())return false
 const key=x.title.toLowerCase().trim();if(seen.has(key))return false;seen.add(key);return true
})}
function gameCard(g){
 const card=el('article','','rd-game');card.dataset.league=g.s;card.dataset.phase=g.phase
 const status=el('div','','rd-game-status');status.append(el('span',g.s,'rd-league'),el('span',gameStatus(g),hot(g)?'rd-live':''))
 card.append(status)
 for(const [team,score] of [[g.a,g.sa],[g.b,g.sb]]){
  const row=el('div','','rd-team'),img=el('img');img.alt='';img.loading='lazy';img.width=30;img.height=30;img.src='https://a.espncdn.com/i/teamlogos/'+g.s.toLowerCase()+'/500/scoreboard/'+team.toLowerCase()+'.png';img.onerror=()=>img.style.visibility='hidden'
  row.append(img,el('strong',team),el('b',g.phase==='pre'?'—':(score==null||score===''?'—':String(score)),'rd-score'))
  card.append(row)
 }
 if(g.phase==='pre'){
  if(legacy&&legacy.games()?.some(x=>String(x.id)===String(g.id)&&x.s===g.s)){const b=button('Game & picks',()=>legacy.openGames(g.s,String(g.id)),'rd-box');b.setAttribute('aria-label','Game and picks '+g.a+' at '+g.b);card.append(b)}
  else{const a=link('Game details ↗','https://www.espn.com/'+g.s.toLowerCase()+'/game/_/gameId/'+g.id,true);a.className='rd-box';card.append(a)}
 }else{
  const b=button('Box score ↗',()=>window.rotationShowBox?.({...g,id:String(g.id)}),'rd-box');b.setAttribute('aria-label','Box score '+g.a+' at '+g.b);card.append(b)
 }
 return card
}
let modal
function dialog(title){
 if(modal?.open)modal.close()
 modal=el('dialog','','rd-dialog');modal.setAttribute('aria-label',title)
 const head=el('div','','rd-dialog-head');head.append(el('h2',title),button('Close ×',()=>modal.close()))
 const body=el('div','','rd-dialog-body');modal.append(head,body);document.body.append(modal)
 const thisModal=modal;thisModal.addEventListener('close',()=>thisModal.remove(),{once:true});thisModal.showModal();return body
}
function allNews(scope){
 const body=dialog('News & headlines'),controls=el('div','','rd-filter'),league=el('select'),source=el('select'),items=el('section','','rd-news-list')
 league.setAttribute('aria-label','News league');source.setAttribute('aria-label','News source');for(const [value,label] of [['','All leagues'],['NBA','NBA'],['NFL','NFL']])league.add(new Option(label,value));league.value=scope
 controls.append(league,source);body.append(controls,items)
 function show(){
  items.replaceChildren()
  const rows=newsRows(league.value).filter(x=>!source.value||String(x.publisher||'')===source.value)
  for(const x of rows){const a=link(x.title,x.link,true),article=el('article'),meta=el('small',x.league.toUpperCase()+' · '+String(x.publisher||'News')+' · '+date(x.posted,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET');article.append(meta,a);items.append(article)}
  if(!rows.length){items.append(el('p','Recent headlines unavailable for this selection.'),link('NBA news ↗','https://www.espn.com/nba/',true),link('NFL news ↗','https://www.espn.com/nfl/',true))}
 }
 function sources(){source.replaceChildren(new Option('All publishers',''));for(const name of [...new Set(newsRows(league.value).map(x=>String(x.publisher||'')).filter(Boolean))].sort())source.add(new Option(name,name));show()}
 league.onchange=sources;source.onchange=show;sources()
 if(!news?.length)refreshNews().then(()=>{if(body.isConnected)sources()})
}
function allGames(scope,day){
 const body=dialog('All games · '+dayLabel(day)),grid=el('div','','rd-games-grid')
 if(legacy){const picks=button('Current games & picks ↗',()=>{modal?.close();legacy.openGames(scope)});body.append(picks)}
 body.append(grid)
 function draw(){if(!body.isConnected)return;grid.replaceChildren();const rows=onDay(scope,day);if(rows.length)rows.forEach(g=>grid.append(gameCard(g)));else grid.append(el('p',statusFor(scope,day)==='ready'?'No games reported for this date.':statusFor(scope,day)==='unavailable'?'Historical feed unavailable.':'Checking game scores…'))}
 draw();loadDays(scope,[day]).then(draw)
}
function desk(parent,scope,placement){
 const root=el('section','','rotationDesk');root.dataset.scopeShow='';root.setAttribute('aria-label','Scores, box scores and sports news')
 const head=el('div','','rd-head'),title=el('h2','Scoreboard','rd-title'),tabs=el('div','','rd-tabs'),actions=el('div','','rd-actions')
 const rail=el('div','','rd-rail');rail.setAttribute('aria-label','Game scores: previous days to the left, future games to the right');rail.tabIndex=0
 let center=today(),viewDate=center,lastWidth=0,scrollTimer,restoring=false
 let scorePaused=reduced.matches,scoreHoldUntil=0,autoAnchor=center
 const holdScores=()=>{scoreHoldUntil=Date.now()+12000}
 const dateBar=el('div','','rd-calendar'),calendar=el('input'),calendarLabel=el('label','Game date'),todayBtn=button('Today',()=>jump(today()))
 calendar.type='date';calendar.min='1900-01-01';calendar.max='2100-12-31';calendar.value=center;calendar.setAttribute('aria-label','Game date');calendarLabel.append(calendar)
 const prevDay=button('‹ Day',()=>jump(shiftDay(viewDate,-1))),nextDay=button('Day ›',()=>jump(shiftDay(viewDate,1)))
 prevDay.setAttribute('aria-label','Previous game day');nextDay.setAttribute('aria-label','Next game day')
 calendar.onchange=()=>{if(/^\d{4}-\d{2}-\d{2}$/.test(calendar.value)&&Number.isFinite(Date.parse(calendar.value)))jump(calendar.value)}
 dateBar.append(calendarLabel,prevDay,todayBtn,nextDay)
 const meta=el('div','','rd-meta'),time=el('small','Loading latest games…'),stats=link('Standings & stats ↗','./stats.html'+(scope?'?league='+scope:''))
 stats.className='rd-stat-link';meta.append(time,stats)
 const back=button('‹',()=>pan(-1),'rd-arrow'),next=button('›',()=>pan(1),'rd-arrow')
 back.setAttribute('aria-label','Scroll to previous games');next.setAttribute('aria-label','Scroll to future games')
 const scorePause=button('',()=>{scorePaused=!scorePaused;syncScorePause();if(!scorePaused)scoreHoldUntil=Date.now()+1000},'rd-arrow rd-score-pause')
 function syncScorePause(){scorePause.textContent=scorePaused?'▶':'Ⅱ';scorePause.title=scorePaused?'Play scoreboard':'Pause scoreboard';scorePause.setAttribute('aria-label',scorePause.title);scorePause.setAttribute('aria-pressed',String(scorePaused))}
 syncScorePause();reduced.addEventListener?.('change',e=>{if(e.matches){scorePaused=true;syncScorePause()}})
 actions.append(button('All games',()=>allGames(scope,viewDate),'rd-all'),back,scorePause,next)
 head.append(title,tabs,actions)
 const wire=el('div','','rd-wire'),wireTag=el('span','NEWS','rd-wire-tag'),story=link('Loading headlines…','https://www.espn.com/',true),wireControls=el('div','','rd-wire-controls')
 story.className='rd-story';const storyText=el('span','Checking headlines…','rd-story-text');story.replaceChildren(storyText)
 let index=0,paused=reduced.matches,storyKey='',lastNewsCount=0,newsHoldUntil=0
 const prevNews=button('‹',()=>{index--;drawNews()},'rd-arrow'),nextNews=button('›',()=>{index++;drawNews()},'rd-arrow'),pause=button(paused?'Play':'Pause',()=>{paused=!paused;syncNewsPause();if(!paused)newsHoldUntil=Date.now()+1000;tickerMotion()})
 function syncNewsPause(){pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',pause.textContent+' headlines');pause.setAttribute('aria-pressed',String(paused))}
 prevNews.setAttribute('aria-label','Previous headline');nextNews.setAttribute('aria-label','Next headline');syncNewsPause()
 reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;syncNewsPause();tickerMotion()}})
 for(const event of ['wheel','touchstart','touchend','pointerdown','pointerup','keydown'])wire.addEventListener(event,()=>{newsHoldUntil=Date.now()+10000},{passive:true})
 wireControls.append(prevNews,pause,nextNews,button('All news',()=>allNews(scope),'rd-all'));wire.append(wireTag,story,wireControls)
 root.append(head,dateBar,rail,meta,wire)
 placement(root)
 const groupOf=d=>Array.from(rail.children).find(g=>g.dataset.date===d)
 const groupAt=()=>Array.from(rail.children).find(g=>g.offsetLeft+g.offsetWidth>rail.scrollLeft+5)||rail.lastElementChild
 function syncDate(){
  if(!rail.clientWidth||restoring)return
  const group=groupAt();if(!group?.dataset.date)return
  const value=group.dataset.date
  if(value!==viewDate){viewDate=value;if(Date.now()<scoreHoldUntil)autoAnchor=value;calendar.value=value;clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>loadDays(scope,[viewDate]),180)}
  todayBtn.setAttribute('aria-pressed',String(viewDate===today()))
 }
 function align(day,offset=0){const group=groupOf(day);if(group&&rail.clientWidth){restoring=true;rail.scrollLeft=group.offsetLeft+offset;requestAnimationFrame(()=>{restoring=false;syncDate()})}}
 function jump(day){
  holdScores();center=viewDate=autoAnchor=day;calendar.value=day;todayBtn.setAttribute('aria-pressed',String(day===today()));drawGames(true)
  loadDays(scope,[day,shiftDay(day,-1),shiftDay(day,1)])
 }
 function pan(dir){
  holdScores()
  if(dir<0&&rail.scrollLeft<3){jump(shiftDay(center,-3));return}
  if(dir>0&&rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3){jump(shiftDay(center,5));return}
  rail.scrollBy({left:dir*Math.max(180,rail.clientWidth*.74),behavior:reduced.matches?'instant':'smooth'})
 }
 for(const event of ['wheel','touchstart','touchend','pointerdown','pointerup','keydown'])root.addEventListener(event,holdScores,{passive:true})
 rail.addEventListener('scroll',syncDate,{passive:true})
 // Advance one game at a time in the selected day and the next loaded day.
 // Manual date jumps, arrows, keyboard/touch scrolling and box scores still work.
 function cycleScores(){
  if(scorePaused||document.hidden||restoring||Date.now()<scoreHoldUntil||!root.isConnected||scrollInteraction(root,[scorePause])||document.querySelector('dialog[open]'))return
  const rect=rail.getBoundingClientRect();if(!rect.width||!rect.height||rect.bottom<0||rect.top>innerHeight)return
  const first=groupOf(autoAnchor),following=groupOf(shiftDay(autoAnchor,1));if(!first)return
  const cards=[...first.querySelectorAll('.rd-game'),...(following?.querySelectorAll('.rd-game')||[])];if(!cards.length)return
  const start=first.offsetLeft, end=Math.max(start,Math.min(rail.scrollWidth-rail.clientWidth,rail.scrollLeft+cards.at(-1).getBoundingClientRect().right-rect.right))
  if(end-start<8||rail.scrollLeft<start-3||rail.scrollLeft>end+4)return
  const nextCard=cards.find(c=>c.getBoundingClientRect().left>rect.left+8)
  const target=rail.scrollLeft>=end-3?start:Math.min(end,nextCard?rail.scrollLeft+nextCard.getBoundingClientRect().left-rect.left:end)
  rail.scrollTo({left:target,behavior:reduced.matches?'instant':'smooth'})
 }
 if('ResizeObserver' in window)new ResizeObserver(()=>{if(rail.clientWidth&&rail.clientWidth!==lastWidth){const initial=!lastWidth;lastWidth=rail.clientWidth;if(initial)align(viewDate);else syncDate();if(root.getClientRects().length)loadDays(scope,[viewDate])}}).observe(rail)
 function drawGames(reset=false){
  const dates=Array.from({length:9},(_,i)=>shiftDay(center,i-3)),groups=dates.map(d=>[d,onDay(scope,d),statusFor(scope,d)])
  const current=groupOf(viewDate),relative=reset?0:current?Math.max(0,rail.scrollLeft-current.offsetLeft):0,focus=document.activeElement,active=rail.contains(focus)?focus.getAttribute('aria-label'):null
  const key=JSON.stringify([scope,center,groups.map(([d,rows,state])=>[d,state,rows.map(g=>[g.id,g.phase,g.sa,g.sb,gameStatus(g),g.checked])]),scoreFailed])
  if(root.dataset.gamesKey===key){if(reset)align(viewDate);return}
  root.dataset.gamesKey=key
  rail.replaceChildren()
  for(const [d,rows,state] of groups){
   const group=el('section','','rd-day');group.dataset.date=d;group.setAttribute('aria-label',dayLabel(d));group.append(el('h3',dayLabel(d),'rd-day-label'))
   const cards=el('div','','rd-day-cards')
   if(rows.length)rows.forEach(g=>cards.append(gameCard(g)))
   else{const msg=state==='ready'?'No games reported':state==='unavailable'?'Scores unavailable · select date to retry':d===viewDate?'Checking scores…':'Scroll to load games';cards.append(el('div',msg,'rd-day-empty'))}
   group.append(cards);rail.append(group)
  }
  align(viewDate,relative)
  if(active)Array.from(rail.querySelectorAll('button')).find(b=>b.getAttribute('aria-label')===active)?.focus({preventScroll:true})
  time.textContent='ESPN · Past dates ← · Future dates → · Eastern time'
 }
 function tickerMotion(){
  const narrow=window.innerWidth<=700
  const travel=Math.max(0,narrow?storyText.scrollHeight-story.clientHeight:storyText.scrollWidth-story.clientWidth)
  story.style.setProperty('--rd-travel',(-travel)+'px')
  story.classList.toggle('rd-scroll',!paused&&!reduced.matches&&travel>8)
 }
 if('ResizeObserver' in window)new ResizeObserver(tickerMotion).observe(story)
 function drawNews(){
  const rows=newsRows(scope);lastNewsCount=rows.length
  if(rows.length){index=(index%rows.length+rows.length)%rows.length;const x=rows[index];if(storyKey!==x.link){storyKey=x.link;storyText.textContent=String(x.publisher||x.league.toUpperCase())+' · '+x.title;story.href=x.link;story.title=storyText.textContent;story.classList.remove('rd-news-in','rd-scroll');void story.offsetWidth;story.classList.add('rd-news-in');tickerMotion()}}
  else{storyKey='';story.href='https://www.espn.com/'+(scope?scope.toLowerCase()+'/':'');storyText.textContent=(newsFailed||news?'Latest headlines unavailable · Browse ESPN ↗':'Checking headlines…');story.title=storyText.textContent;story.classList.remove('rd-scroll')}
  prevNews.disabled=nextNews.disabled=rows.length<2;pause.disabled=!rows.length
 }
 for(const [code,name] of [['','All'],['NBA','NBA'],['NFL','NFL']]){
  const b=button(name,()=>{scope=code;stats.href='./stats.html'+(scope?'?league='+scope:'');index=0;storyKey='';tabs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.league===scope)));jump(viewDate);drawNews()})
  b.dataset.league=code;b.setAttribute('aria-pressed',String(code===scope));tabs.append(b)
 }
 tabs.setAttribute('aria-label','Filter sports')
 desks.push({root,drawGames,drawNews,cycleScores,refreshDates:()=>{if(root.getClientRects().length)loadDays(scope,[viewDate,shiftDay(viewDate,-1),shiftDay(viewDate,1)])},cycle:()=>{if(!paused&&lastNewsCount>1&&Date.now()>=newsHoldUntil&&onScreen(wire)&&!root.closest('[hidden]')&&!scrollInteraction(wire,[pause])&&!document.querySelector('dialog[open]')){index++;drawNews()}}})
 drawGames(true);drawNews();if(root.getClientRects().length)loadDays(scope,[center,shiftDay(center,-1),shiftDay(center,1)])
}
const home=document.getElementById('home'),app=document.getElementById('app'),main=document.querySelector('main')
if(home){
 const dedicated=home.classList.contains('scopeDedicated'),menu=home.querySelector('.scopeTop'),arena=home.querySelector('.arena.scopeHeroFirst'),brand=arena?.querySelector('.scopeHeroBrand');
 let anchor=dedicated?home.querySelector('.scopeDestinationHero')||menu:menu;
 if(!dedicated&&brand&&menu){brand.classList.add('rd-brand-masthead');menu.after(brand);arena.classList.add('rd-sports-gateways');anchor=brand}
 if(anchor)desk(home,'',root=>anchor.after(root))
}
function simulatorDesk(container,sport){
 const masthead=container.querySelector(':scope > header')||container.querySelector('header'),nav=container.querySelector(':scope > .fsRail')
 // Put the main branding immediately after sport navigation; keep the existing header and controls.
 if(masthead&&nav&&masthead.parentElement===nav.parentElement){nav.after(masthead)}
 if(masthead)desk(container,sport,root=>masthead.after(root))
}
if(app)simulatorDesk(app,'NFL')
else if(legacy)simulatorDesk(document.body,'NBA')
else if(main){const scope=location.pathname.endsWith('standings.html')?'NBA':location.pathname.endsWith('stats.html')&&leagues.includes(new URLSearchParams(location.search).get('league'))?new URLSearchParams(location.search).get('league'):'';desk(main,scope,root=>main.prepend(root))}
if(!desks.length)return
// Retain original scores/picks, alerts, news menus and simulation logic; replace only their duplicated, visible strips.
document.documentElement.classList.add('rd-mounted')
window.addEventListener('rotationScores',refreshScores)
refreshScores();refreshNews()
if(legacy){setTimeout(()=>{if(!games){scoreFailed=true;desks.forEach(d=>d.drawGames())}},20000)}
setInterval(()=>{if(!document.hidden){refreshScores();desks.forEach(d=>{d.drawGames();d.refreshDates()})}},60000)
setInterval(()=>{if(!document.hidden)refreshNews()},600000)
setInterval(()=>{if(!document.hidden)desks.forEach(d=>d.cycle())},8500)
setInterval(()=>{if(!document.hidden)desks.forEach(d=>d.cycleScores())},5000)
})()

