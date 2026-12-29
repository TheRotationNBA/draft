/* One sports desk across the homepage, destinations, simulators, Playbook and standings. */
;(()=>{
'use strict'
const legacy=window.rotationDeskFeed, read=window.rotationDeskRead
const el=(tag,text='',className='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n}
const button=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
const link=(text,href,external=false)=>{const a=el('a',text);a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a}
const tz='America/New_York', leagues=['NBA','NFL'], reduced=matchMedia('(prefers-reduced-motion: reduce)')
const validGame=g=>g&&leagues.includes(g.s)&&/^\d+$/.test(String(g.id))&&/^[A-Z0-9]{2,5}$/.test(g.a)&&/^[A-Z0-9]{2,5}$/.test(g.b)&&['pre','in','post'].includes(g.phase)
const date=(v,options)=>Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('en-US',{timeZone:tz,...options}):'Time unavailable'
const recent=g=>Date.now()-Date.parse(g.checked)<300000
const hot=g=>g.phase==='in'&&recent(g)
const gameStatus=g=>g.phase==='pre'?date(g.tip,{weekday:'short',hour:'numeric',minute:'2-digit'})+' ET':g.phase==='in'&&!hot(g)?'Delayed · last reported':String(g.detail|| (g.phase==='post'?'Final':'In progress'))
const safeNews=x=>x&&['nba','nfl'].includes(x.league)&&typeof x.title==='string'&&x.title.trim()&&typeof x.link==='string'&&/^https:\/\/news\.google\.com\/rss\/articles\//.test(x.link)&&Date.now()-Date.parse(x.posted)<172800000&&Date.parse(x.posted)<=Date.now()+600000
const desks=[]
let games,news,newsFailed=false,scoreFailed=false,scoreLoading=false,newsLoading=false
const filtered=(scope)=> (games||[]).filter(g=>!scope||g.s===scope).sort((a,b)=>{
 const rank=g=>hot(g)?0:g.phase==='in'?1:g.phase==='post'?2:3
 return rank(a)-rank(b)||(a.phase==='pre'?1:-1)*(Date.parse(a.tip)-Date.parse(b.tip))
})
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
  if(legacy){const b=button('Game & picks',()=>legacy.openGames(g.s,String(g.id)),'rd-box');b.setAttribute('aria-label','Game and picks '+g.a+' at '+g.b);card.append(b)}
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
function allGames(scope){
 if(legacy){legacy.openGames(scope);return}
 const body=dialog('All games & box scores'),grid=el('div','','rd-games-grid')
 const rows=filtered(scope)
 if(rows.length)rows.forEach(g=>grid.append(gameCard(g)))
 else grid.append(el('p','No scores are available from the feed.'))
 body.append(grid)
}
function desk(parent,scope,placement){
 const root=el('section','','rotationDesk');root.dataset.scopeShow='';root.setAttribute('aria-label','Scores, box scores and sports news')
 const head=el('div','','rd-head'),title=el('h2','Scoreboard','rd-title'),tabs=el('div','','rd-tabs'),actions=el('div','','rd-actions')
 const rail=el('div','','rd-rail');rail.setAttribute('aria-label','Game scores, scroll for more');rail.tabIndex=0
 const meta=el('div','','rd-meta'),time=el('small','Loading latest games…'),stats=link('Standings & stats ↗','./standings.html')
 stats.className='rd-stat-link';meta.append(time,stats)
 const back=button('‹',()=>rail.scrollBy({left:-Math.max(180,rail.clientWidth*.75),behavior:reduced.matches?'instant':'smooth'}),'rd-arrow'),next=button('›',()=>rail.scrollBy({left:Math.max(180,rail.clientWidth*.75),behavior:reduced.matches?'instant':'smooth'}),'rd-arrow')
 back.setAttribute('aria-label','Previous games');next.setAttribute('aria-label','Next games')
 actions.append(button(legacy?'All games & picks':'All games',()=>allGames(scope),'rd-all'),back,next)
 head.append(title,tabs,actions)
 const wire=el('div','','rd-wire'),wireTag=el('span','NEWS','rd-wire-tag'),story=link('Loading headlines…','https://www.espn.com/',true),wireControls=el('div','','rd-wire-controls')
 story.className='rd-story';const storyText=el('span','Checking headlines…','rd-story-text');story.replaceChildren(storyText)
 let index=0,paused=reduced.matches,storyKey='',lastNewsCount=0
 const prevNews=button('‹',()=>{index--;drawNews()},'rd-arrow'),nextNews=button('›',()=>{index++;drawNews()},'rd-arrow'),pause=button(paused?'Play':'Pause',()=>{paused=!paused;pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',pause.textContent+' headlines');tickerMotion()})
 prevNews.setAttribute('aria-label','Previous headline');nextNews.setAttribute('aria-label','Next headline');pause.setAttribute('aria-label',pause.textContent+' headlines')
 wireControls.append(prevNews,pause,nextNews,button('All news',()=>allNews(scope),'rd-all'));wire.append(wireTag,story,wireControls)
 root.append(head,rail,meta,wire)
 placement(root)
 function arrows(){back.disabled=rail.scrollLeft<=1;next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2}
 rail.addEventListener('scroll',arrows,{passive:true});if('ResizeObserver' in window)new ResizeObserver(arrows).observe(rail)
 function drawGames(){
  const rows=filtered(scope),old=rail.scrollLeft,focus=document.activeElement,active=rail.contains(focus)?focus.getAttribute('aria-label'):null
  const key=JSON.stringify([scope,rows.map(g=>[g.id,g.phase,g.sa,g.sb,gameStatus(g),g.checked]),scoreFailed,!!games])
  if(root.dataset.gamesKey===key)return
  root.dataset.gamesKey=key
  rail.replaceChildren()
  rows.slice(0,24).forEach(g=>rail.append(gameCard(g)))
  if(!rows.length){
   const empty=el('div','','rd-empty');empty.append(el('p',games?'No recent or upcoming games for this league.':scoreFailed?'Score feed temporarily unavailable.':'Checking latest scores…'))
   if(!games||scoreFailed){const a=link('NBA scores ↗','https://www.espn.com/nba/scoreboard',true),b=link('NFL scores ↗','https://www.espn.com/nfl/scoreboard',true);empty.append(a,b)}
   rail.append(empty)
  }
  rail.scrollLeft=old
  if(active)Array.from(rail.querySelectorAll('button')).find(b=>b.getAttribute('aria-label')===active)?.focus({preventScroll:true})
  const latest=rows.map(g=>Date.parse(g.checked)).filter(Number.isFinite).sort((a,b)=>b-a)[0]
  time.textContent=latest?'ESPN · '+(Date.now()-latest>=300000?'Last reported ':'Updated ')+date(new Date(latest).toISOString(),{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET':scoreFailed?'Score feed unavailable · ESPN links available':'Scores refresh every minute when available'
  arrows()
 }
 function tickerMotion(){
  const travel=Math.max(0,storyText.scrollWidth-story.clientWidth)
  story.style.setProperty('--rd-travel',(-travel)+'px')
  story.classList.toggle('rd-scroll',!paused&&!reduced.matches&&window.innerWidth>700&&travel>8)
 }
 if('ResizeObserver' in window)new ResizeObserver(tickerMotion).observe(story)
 function drawNews(){
  const rows=newsRows(scope);lastNewsCount=rows.length
  if(rows.length){index=(index%rows.length+rows.length)%rows.length;const x=rows[index];if(storyKey!==x.link){storyKey=x.link;storyText.textContent=String(x.publisher||x.league.toUpperCase())+' · '+x.title;story.href=x.link;story.title=storyText.textContent;story.classList.remove('rd-news-in','rd-scroll');void story.offsetWidth;story.classList.add('rd-news-in');tickerMotion()}}
  else{storyKey='';story.href='https://www.espn.com/'+(scope?scope.toLowerCase()+'/':'');storyText.textContent=(newsFailed||news?'Latest headlines unavailable · Browse ESPN ↗':'Checking headlines…');story.title=storyText.textContent;story.classList.remove('rd-scroll')}
  prevNews.disabled=nextNews.disabled=pause.disabled=rows.length<2
 }
 for(const [code,name] of [['','All'],['NBA','NBA'],['NFL','NFL']]){
  const b=button(name,()=>{scope=code;index=0;storyKey='';rail.scrollLeft=0;tabs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.league===scope)));drawGames();drawNews()})
  b.dataset.league=code;b.setAttribute('aria-pressed',String(code===scope));tabs.append(b)
 }
 tabs.setAttribute('aria-label','Filter sports')
 desks.push({root,drawGames,drawNews,cycle:()=>{if(!paused&&lastNewsCount>1&&root.getClientRects().length&&!root.closest('[hidden]')&&!root.matches(':hover,:focus-within')&&!document.querySelector('dialog[open]')){index++;drawNews()}}})
 drawGames();drawNews()
}
const home=document.getElementById('home'),app=document.getElementById('app'),main=document.querySelector('main')
if(home){const anchor=home.querySelector('.scopeTop');if(anchor)desk(home,'',root=>anchor.after(root))}
if(app){const anchor=app.querySelector('.fsRail')||app.querySelector('header');if(anchor)desk(app,'NFL',root=>anchor.after(root))}
else if(legacy){const anchor=document.querySelector('body > .fsRail')||document.querySelector('body > header');if(anchor)desk(document.body,'NBA',root=>anchor.after(root))}
else if(main){const scope=location.pathname.endsWith('standings.html')?'NBA':'';desk(main,scope,root=>main.prepend(root))}
if(!desks.length)return
// Retain original scores/picks, alerts, news menus and simulation logic; replace only their duplicated, visible strips.
document.documentElement.classList.add('rd-mounted')
window.addEventListener('rotationScores',refreshScores)
refreshScores();refreshNews()
if(legacy){setTimeout(()=>{if(!games){scoreFailed=true;desks.forEach(d=>d.drawGames())}},20000)}
setInterval(()=>{if(!document.hidden){refreshScores();desks.forEach(d=>d.drawGames())}},60000)
setInterval(()=>{if(!document.hidden)refreshNews()},600000)
setInterval(()=>{if(!document.hidden)desks.forEach(d=>d.cycle())},8500)
})()
