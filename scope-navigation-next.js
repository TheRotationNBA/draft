/* Public navigation layer. No account credentials, writes to remote services, or private page tracking. */
;(()=>{
'use strict';
const C=window.ScopeNavigation;if(!C||document.querySelector('.scope-next-bar'))return;
const E=(tag,txt='',cls='')=>{const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n};
const add=(n,...xs)=>{n.append(...xs.filter(Boolean));return n};
const b=(title,fn,cls='')=>{const n=E('button',title,cls);n.type='button';n.addEventListener('click',fn);return n};
const a=(title,href,cls='')=>{const n=E('a',title,cls);n.href=href;if(href.startsWith('https://')){n.target='_blank';n.rel='noopener noreferrer'}return n};
const key=location.pathname.split('/').pop()||'index.html',q=new URLSearchParams(location.search),homeActive=()=>key==='football.html'&&!q.get('hub')&&location.hash==='#home'&&!q.has('gm')&&!q.has('quotes')&&!q.has('movies')&&!q.has('fantasy')&&!q.has('play');
const isHome=homeActive(),currentType=q.get('hub')==='cinema'||key==='movie-matchups.html'||key==='scope-universe.html'&&q.get('view')==='cinema'?'cinema':key==='football.html'&&!isHome||(q.get('league')==='NFL'||q.get('sport')==='NFL')?'nfl':'nba';
const mobileViewport=matchMedia('(max-width:760px)');let mobileScroll=mobileViewport.matches,restoreScroll=false,lastWindowY=window.scrollY||0,lastBodyY=0;
document.documentElement.classList.add('scope-next-enabled');document.documentElement.dataset.nextTheme=currentType;
window.scopeScrollTo=(...args)=>{const r=mobileViewport.matches?document.body.scrollTo(...args):window.scrollTo(...args);rememberScroll();return r};
function rememberScroll(){if(restoreScroll||mobileViewport.matches!==mobileScroll)return;if(mobileScroll)lastBodyY=document.body.scrollTop;else lastWindowY=window.scrollY;}
window.addEventListener('scroll',rememberScroll,{passive:true});document.body.addEventListener('scroll',rememberScroll,{passive:true});
if(mobileScroll&&lastWindowY>0){document.body.scrollTop=lastWindowY;lastBodyY=document.body.scrollTop;}
const changeScroll=e=>{if(e.matches===mobileScroll)return;const y=mobileScroll?lastBodyY:lastWindowY;mobileScroll=e.matches;restoreScroll=true;requestAnimationFrame(()=>{window.scopeScrollTo({top:y,left:0,behavior:'instant'});restoreScroll=false;rememberScroll()})};
if(mobileViewport.addEventListener)mobileViewport.addEventListener('change',changeScroll);else if(mobileViewport.addListener)mobileViewport.addListener(changeScroll);
rememberScroll();
let store;try{store=window.localStorage}catch{store={getItem:()=>null,setItem:()=>{throw Error('Storage unavailable')}}}
let rows=[],loading,loaded=false,lastFocus,mode='search',type='All',gamePromise,gameRows=[],gameStatus='Not checked';
const dialog=E('dialog','','scope-next-dialog');dialog.setAttribute('aria-labelledby','scope-next-title');const heading=E('h2','Explore The Full Scope');heading.id='scope-next-title';
const input=E('input','','scope-next-input');input.type='search';input.placeholder='Search teams, players, articles, movies, games';input.setAttribute('aria-label','Search The Full Scope');input.maxLength=100;
const result=E('div','','scope-next-results');result.setAttribute('aria-live','polite');
const statuses=E('p','','scope-next-status'),tabs=E('div','','scope-next-tabs');tabs.setAttribute('aria-label','Search categories');const more=E('nav','','scope-next-more');more.setAttribute('aria-label','More destinations');
const shortcuts=[
 ['Home','./football.html#home'],['NBA HQ','./sports-center.html?view=teams&league=NBA'],['NFL HQ','./sports-center.html?view=teams&league=NFL'],['NBA GM','./?sport=basketball'],['NFL GM','./football.html#draft'],['Game Day','./sports-studio.html?view=prime'],['Our GM','./football.html?hub=our-gm#home'],['End Credit Takes','./football.html?hub=cinema#home'],['Film Room','./scope-universe.html?view=cinema'],['Universe','./scope-universe.html'],['Feature guide','./features.html'],['New fan experiences','./scope-next-play.html'],['My Full Scope','./sports-center.html?view=my'],['Cloud saves','./sports-center.html?view=sync']
];
for(const [title,href] of [...shortcuts,...C.extra.map(x=>[x.title,'./'+x.href])])more.append(a(title,href,'scope-next-chip'));
const close=b('Close',()=>dialog.close(),'scope-next-close');const searchTab=b('Search',()=>setMode('search')),savedTab=b('My shortcuts',()=>setMode('saved')),destTab=b('More destinations',()=>setMode('more'));const controls=add(E('div','','scope-next-mode'),searchTab,savedTab,destTab);
add(dialog,add(E('header','','scope-next-dialog-head'),heading,close),controls,input,tabs,statuses,result,more);document.body.append(dialog);
dialog.addEventListener('close',()=>lastFocus?.focus());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
function localRead(k){return C.read(store,k)}
function renderRows(items,favorites=false){const fragment=document.createDocumentFragment();for(const item of items){const link=a('',item.href,'scope-next-result-link');link.append(E('strong',item.title),E('small',item.kind+' · '+item.detail));link.addEventListener('click',()=>C.addRecent(store,item));const on=localRead('scopeNavFavoriteV1').some(x=>x.href===item.href),star=b(on?'★':'☆',()=>{if(!C.toggleFavorite(store,item))statuses.textContent='Device storage unavailable; this shortcut was not saved.';else render()},'scope-next-star');star.setAttribute('aria-label',(on?'Remove favorite ':'Save favorite ')+item.title);star.setAttribute('aria-pressed',String(on));fragment.append(add(E('div','','scope-next-row'),link,star))}return fragment}
function render(){
 searchTab.setAttribute('aria-pressed',String(mode==='search'));savedTab.setAttribute('aria-pressed',String(mode==='saved'));destTab.setAttribute('aria-pressed',String(mode==='more'));input.hidden=tabs.hidden=mode!=='search';result.hidden=mode==='more';more.hidden=mode!=='more';statuses.hidden=mode==='more';result.replaceChildren();
 if(mode==='more')return;
 if(mode==='saved'){statuses.textContent='Favorites and recent shortcuts stay on this device. Resume opens the last selected search/shortcut; it does not restore a cloud account.';const rec=localRead('scopeNavRecentV1'),fav=localRead('scopeNavFavoriteV1');if(rec.length)result.append(E('h3','Resume'),renderRows(rec.slice(0,1)));result.append(E('h3','Favorites'),fav.length?renderRows(fav,true):E('p','Save a search result with its star button.'),E('h3','Recent shortcuts'),rec.length?renderRows(rec.slice(1)):E('p','No recent shortcuts yet.'));if(rec.length||fav.length)result.append(b('Clear recent shortcuts',()=>{C.save(store,'scopeNavRecentV1',[]);render()}));return}
 for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.kind===type));
 const v=input.value.trim();statuses.textContent=(loaded?'Search uses published roster snapshots, curated film references, editorial/release sources and feature links; current games: '+gameStatus+'.':'Loading public search index…')+(v?'':' Choose a category or type a search.');
 if(!v&&type==='All'){result.append(E('h3','Popular destinations'),renderRows(C.combine(C.extra,shortcuts.map(([title,href])=>({kind:'Game & feature',title,href,detail:'Public destination'}))).slice(0,12)));return}
 const items=C.search(C.combine(rows,gameRows),v,type);if(items.length)result.append(renderRows(items));else result.append(E('p',loaded?'No results in these published sources. Try another name or category.':'Loading matches…'))
}
for(const k of ['All',...C.types]){const x=b(k,()=>{type=k;render()});x.dataset.kind=k;tabs.append(x)}
input.addEventListener('input',render);
function setMode(m){mode=m;render();if(m==='search'){loadIndex();input.focus()}}
function open(m){lastFocus=document.activeElement;if(!dialog.open)dialog.showModal();setMode(m)}
function script(name,global){if(window[global])return Promise.resolve(window[global]);return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='./'+name;s.onload=()=>resolve(window[global]);s.onerror=reject;document.head.append(s)})}
async function publicGames(){
 if(gamePromise)return gamePromise;
 return gamePromise=(async()=>{try{let games;if(typeof window.rotationDeskPublicGames==='function'){const r=await window.rotationDeskPublicGames();games=r.games;gameStatus=r.complete?'today’s reported scoreboard':'partial/unavailable scoreboard'}else{
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),sports=['NBA','NFL'];const r=await Promise.allSettled(sports.map(async s=>{const path=s==='NBA'?'basketball/nba':'football/nfl',res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+day.replaceAll('-','')+'&limit=100',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error();const data=await res.json();if(!Array.isArray(data.events))throw Error();return data.events.map(e=>{const x=e.competitions?.[0],st=(x?.status||e.status)?.type,a=x?.competitors?.find(t=>t.homeAway==='away'),b=x?.competitors?.find(t=>t.homeAway==='home');return {id:String(e.id||''),s,tip:x?.date||e.date,a:a?.team?.abbreviation,b:b?.team?.abbreviation,sa:a?.score,sb:b?.score,phase:st?.completed?'post':st?.state,detail:st?.shortDetail||st?.description}})}));games=r.flatMap(x=>x.status==='fulfilled'?x.value:[]);gameStatus=r.every(x=>x.status==='fulfilled')?'today’s reported scoreboard':'partial/unavailable scoreboard'}
 const valid=(games||[]).filter(g=>C.game(g));gameRows=C.combine(valid.map(C.game));return valid;
 }catch{gameStatus='unavailable';return []}})()
}
async function loadIndex(){if(loading)return loading;return loading=(async()=>{
 rows=C.combine(C.extra,window.ScopeSearchExtra||[],shortcuts.map(([title,href])=>({kind:'Game & feature',title,href,detail:'Public destination'})));render();
 const jobs=[fetch('./playbook-data.json',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>[...C.roster(data),...C.movieReferences(data)]),script('feature-catalog.js?v=community1','FullScopeFeatures').then(C.catalog),script('nick-articles.js?v=1','ScopeNickArticles').then(xs=>(xs||[]).map(x=>({kind:'Article',title:x.title,detail:x.league+' · '+x.date,href:'https://thefullscope.substack.com/p/'+x.slug}))),script('scope-universe-data.js?v=1','ScopeUniverseData').then(x=>(x?.cinema||[]).map(p=>({kind:'Article',title:p.title,detail:'End Credit Takes · '+p.date,href:p.href}))),script('scope-cinema-releases.js?v=2','ScopeCinemaReleases').then(x=>(x?.entries||[]).map(p=>({kind:'Movie',title:p.title,detail:p.studio+' · announced '+p.date+' (check source)',href:p.url}))),publicGames()];
 for(const [i,job] of jobs.entries())job.then(x=>{if(x!==undefined){if(i===1){const verified=C.combine(x),replacement=new Set(verified.map(v=>v.href)),extras=new Set(C.extra.map(v=>C.route(v.href)));rows=rows.filter(v=>!extras.has(v.href)||!replacement.has(v.href))}rows=C.combine(rows,x)}if(dialog.open)render()},()=>{});
 await Promise.allSettled(jobs);loaded=true;if(dialog.open)render();
 })()}
const tool=add(E('div','','scope-next-tools'),a('The Full Scope','./football.html#home'),add(E('div'),b('Search',()=>open('search')),b('My shortcuts',()=>open('saved')),b('More',()=>open('more'))));
document.body.prepend(tool);
const bar=E('nav','','scope-next-bar');bar.setAttribute('aria-label','Full Scope mobile navigation');
const navs=[['⌂','Home','./football.html#home',isHome],['◉','Sports','./sports-center.html?view=teams',key==='sports-center.html'&&q.get('view')!=='my'],['▶','Play','./football.html?hub=competition#home',q.get('hub')==='competition'],['★','My HQ','./sports-center.html?view=my',q.get('view')==='my']];
for(const [icon,title,href,current] of navs){const n=a('',href),sym=E('span',icon);sym.setAttribute('aria-hidden','true');n.append(sym,E('span',title));if(current)n.setAttribute('aria-current','page');n.addEventListener('click',()=>C.addRecent(store,{kind:'Game & feature',title,detail:'Public destination',href}));bar.append(n)}
const m=b('',()=>open('more'));const sym=E('span','•••');sym.setAttribute('aria-hidden','true');m.append(sym,E('span','More'));bar.append(m);document.body.append(bar);
for(const link of more.querySelectorAll('a'))link.addEventListener('click',()=>C.addRecent(store,{kind:'Game & feature',title:link.textContent,detail:'Public destination',href:link.getAttribute('href')}));
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!dialog.open&&!/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target?.tagName||'')&&!e.target?.isContentEditable){e.preventDefault();open('search')}});
function homeCinema(){
 const home=document.querySelector('#home');if(!homeActive()||!home||home.hidden||home.classList.contains('scopeDedicated'))return;
 const panel=home.querySelector('.fsMedia'),feature=panel?.querySelector('.fsFeatured');if(!panel||!feature||panel.querySelector('.scope-next-cinema'))return;
 const wrap=E('div','','scope-next-cinema'),game=E('article','','scope-next-feature-game');game.append(E('small','FEATURED GAME · ET'),E('h3','Today’s scoreboard'),E('p','Checking reported schedules…'),a('Open Game Day','./sports-studio.html?view=prime','scope-next-chip'));
 const columns=panel.querySelector('.fsMediaCols');
 if(panel.classList.contains('fsCinematic')){wrap.append(game);wrap.classList.add('fsCinematicGame');const quick=panel.querySelector('.fsMediaQuick');if(quick)quick.after(wrap);else panel.append(wrap)}
 else{wrap.append(feature,game);if(columns)columns.prepend(wrap);else panel.append(wrap)}
 publicGames().then(games=>{if(!game.isConnected)return;const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),rank={in:0,pre:1,post:2},g=games.filter(x=>new Date(x.tip).toLocaleDateString('sv-SE',{timeZone:'America/New_York'})===today).sort((x,y)=>rank[x.phase]-rank[y.phase]||Date.parse(x.tip)-Date.parse(y.tip))[0];if(!g){game.querySelector('p').textContent=gameStatus.includes('unavailable')?'Scoreboard temporarily unavailable.':'No games reported today.';return}const row=C.item(C.game(g));if(!row)return;const logo=(t)=>{const n=E('img');n.alt='';n.width=72;n.height=72;n.loading='lazy';n.src='https://a.espncdn.com/i/teamlogos/'+g.s.toLowerCase()+'/500/'+t.toLowerCase()+'.png';n.onerror=()=>n.hidden=true;return n};const score=g.phase==='pre'?'@':[g.sa,g.sb].every(x=>x!==null&&x!==undefined&&/^\d+$/.test(String(x)))?g.sa+' – '+g.sb:'@';const matchup=add(E('div','','scope-next-matchup'),add(E('div'),logo(g.a),E('strong',g.a)),E('strong',score),add(E('div'),logo(g.b),E('strong',g.b)));game.replaceChildren(E('small','FEATURED GAME · '+g.s),matchup,E('p',g.phase==='pre'?new Date(g.tip).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET · '+(g.detail||'Scheduled'):g.phase==='post'?'Reported final':'Reported in progress · open Game Day for latest'),a('Game details →',row.href,'scope-next-chip'))});
}
homeCinema();window.addEventListener('load',homeCinema,{once:true});window.addEventListener('hashchange',()=>setTimeout(homeCinema,100));
})();

/* Shared public page polish. No data writes, scoring changes, logins, or external media requests.
   Highlights use direct, verified publisher links and local licensed stills; video plays on the publisher. */
;(()=>{
'use strict';
const root=document.documentElement;if(root.dataset.scopePolish==='1')return;root.dataset.scopePolish='1';
const E=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const key=location.pathname.split('/').pop()||'index.html';
const clips={
 NBA:[
  {title:'Spurs vs. Hornets',detail:'San Antonio Spurs · Dec 31, 2026',source:'https://www.nba.com/spurs/videos/team-highlights-vs-charlotte-hornets-12-31-26',image:'./assets/stephon-castle-2026.png',mark:'SAS'},
  {title:'Castle, Harper & Johnson',detail:'NBA · 2026 West Finals',source:'https://www.nba.com/watch/video/castle-harper-and-johhson-come-up-clutch-for-spurs-in-the-4th-quarter',image:'./assets/dylan-harper-2026.jpg',mark:'SAS'},
  {title:'Spurs vs. Kings',detail:'Wembanyama & team · Nov 6, 2026',source:'https://www.nba.com/game/sas-vs-sac-0022600033?watch=',image:'./assets/victor-wembanyama-2025.jpg',mark:'SAS'}
 ],
 NFL:[
  {title:'Dallas Cowboys vs. Jaguars',detail:'Dallas · Week 16 · NFL',source:'https://www.nfl.com/videos/game-highlights-jaguars-vs-cowboys-week-16',mark:'DAL'},
  {title:'New England Patriots vs. Jets',detail:'New England · Week 16 · NFL',source:'https://www.nfl.com/videos/game-highlights-patriots-vs-jets-week-16',mark:'NE'}
 ]
};
const more={
 NBA:[['More Spurs highlights','https://www.nba.com/spurs/videos/']],
 NFL:[['More Cowboys highlights','https://www.dallascowboys.com/video/game-highlights'],['More Patriots highlights','https://www.patriots.com/video/']]
};
const link=(title,url,cls='')=>{const a=E('a',title,cls);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
let rendered='',panel;
function context(){
 const p=new URLSearchParams(location.search),league=p.get('league')?.toUpperCase(),view=p.get('view')||'teams';
 if(key==='index.html'||key==='standings.html')return {league:'NBA',anchor:key==='index.html'?document.querySelector('nav[aria-label="Simulator"]')||document.querySelector('#ribbon'):document.querySelector('main > nav')};
 if(key==='football.html'){
  if(location.hash==='#home'||p.has('hub')||p.has('movies')||p.has('quotes')||p.has('gm')||p.has('fantasy')||p.has('play'))return null;
  const app=document.getElementById('app');if(!app||app.hidden)return null;
  return {league:'NFL',anchor:app.querySelector(':scope > nav#tabs')||app.querySelector(':scope > header')};
 }
 if(key==='sports-center.html'&&['teams','team','players','player','gameday','history','news','rankings','analysis','compare','prospects'].includes(view))return {league:league==='NFL'?'NFL':'NBA',anchor:document.querySelector('.sc-nav')};
 if(key==='stats.html')return {league:league==='NFL'?'NFL':'NBA',anchor:document.querySelector('.st-views')};
 if(key==='sports-studio.html'&&(league==='NBA'||league==='NFL'))return {league,anchor:document.querySelector('.ss-nav')};
 return null
}
function make(league){
 const section=E('section','','scope-sport-highlights');section.id='scope-sport-highlights';section.dataset.league=league;section.setAttribute('aria-label',league==='NBA'?'Spurs video highlights':'Cowboys and Patriots video highlights');
 const heading=E('div','','scope-sport-highlight-head');const left=E('div');left.append(E('span',league+' · OFFICIAL VIDEO','scope-sport-highlight-kicker'),E('h2',league==='NBA'?'Spurs highlights':'Cowboys & Patriots highlights'));const sources=E('div','','scope-sport-highlight-sources');
 for(const [title,url] of more[league])sources.append(link(title+' ↗',url));
 heading.append(left,sources);section.append(heading);
 const rail=E('div','','scope-sport-highlight-rail');rail.tabIndex=0;rail.setAttribute('role','region');rail.setAttribute('aria-label','Swipe or scroll through official highlight videos');
 for(const item of clips[league]){
  const a=link('',item.source,'scope-sport-highlight-card');a.setAttribute('aria-label','Watch '+item.title+' on the official publisher');
  const thumb=E('span','','scope-sport-highlight-thumb');
  if(item.image){const img=E('img');img.src=item.image;img.alt='';img.width=56;img.height=64;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>img.hidden=true);thumb.append(img)}
  else thumb.append(E('b',item.mark,'scope-sport-highlight-mark'));
  const play=E('span','▶','scope-sport-highlight-play');play.setAttribute('aria-hidden','true');thumb.append(play);
  const copy=E('span','','scope-sport-highlight-copy');copy.append(E('strong',item.title),E('small',item.detail));
  a.append(thumb,copy,E('span','↗','scope-sport-highlight-arrow'));rail.append(a)
 }
 section.append(rail,E('p','Watch on the official publisher · no copied video or autoplay.','scope-sport-highlight-note'));
 return section
}
function sync(){
 const c=context();
 if(!c?.anchor){if(panel){panel.remove();panel=null;rendered=''}return}
 if(panel?.isConnected&&rendered===c.league)return;
 if(panel)panel.remove();rendered=c.league;panel=make(c.league);c.anchor.after(panel)
}
sync();
window.addEventListener('load',sync,{once:true});window.addEventListener('hashchange',()=>setTimeout(sync,0));window.addEventListener('popstate',()=>setTimeout(sync,0));
if(key==='stats.html')document.addEventListener('click',e=>{if(e.target.closest('.st-hero .st-tabs button[data-league]'))setTimeout(sync,0)});
})();