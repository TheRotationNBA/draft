/* Personalized homepage: explicit follows, public source reads and device shortcuts only. */
;(()=>{
'use strict';
const C=window.ScopePersonalHome,N=window.ScopeNavigation,S=window.ScopeSports,Q=window.ScopeSeason;
if(!C||!N||!S||!Q)return;
const q=()=>new URLSearchParams(location.search),active=()=>{const p=q();return location.pathname.split('/').pop()==='football.html'&&location.hash==='#home'&&!p.get('hub')&&!['gm','quotes','movies','fantasy','play','competition'].some(k=>p.has(k))};
const E=(tag,t='',cls='')=>{const x=document.createElement(tag);if(t!==''&&t!=null)x.textContent=String(t);if(cls)x.className=cls;return x},add=(e,...xs)=>{e.append(...xs.filter(Boolean));return e},p=t=>E('p',t),B=(t,fn)=>{const b=E('button',t);b.type='button';b.onclick=fn;return b};
let storage;try{storage=window.localStorage}catch{storage={getItem:()=>null,setItem:()=>{throw Error('Storage unavailable')}}}
let snap=null,loading=null,directory=[],host=null,version=0,rendered=false,feeds=null,feedAt=0;
const safeLink=(name,href,detail='',record=false)=>{let clean=N.route(href);if(!clean)return null;const a=E('a');a.href=clean;if(clean.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}a.append(E('strong',name));if(detail)a.append(E('small',detail));if(record)a.onclick=()=>N.addRecent(storage,{kind:'Game & feature',title:name,detail:detail||'Explicit homepage shortcut',href:clean});return a};
const card=(name,...els)=>add(E('section','','ph-card'),E('h3',name),...els),list=rows=>add(E('ul','','ph-list'),...rows.filter(Boolean).map(x=>add(E('li'),x)));
function prefs(){return S.prefs(storage)}
function writePrefs(value){try{storage.setItem('scopeSportsPrefs',JSON.stringify(value));return true}catch{return false}}
function localRow(x){const a=safeLink(x.title,x.href,x.kind+' · '+x.detail);if(a)a.onclick=()=>N.addRecent(storage,x);return a}
async function snapshot(){if(!loading)loading=Q.loadSnapshot().then(s=>{snap=s;directory=C.teams(s);return s}).catch(()=>null);return loading}
async function readFeeds(leagues){const today=C.day(),last=C.shift(today,6),now=Date.now(),cacheKey=leagues.join(',')+'|'+today;if(feeds&&feeds.key===cacheKey&&now-feedAt<120000)return feeds;
 const news=async()=>{try{const rows=window.rotationDeskFeed?.news?await window.rotationDeskFeed.news():await window.rotationDeskRead('scope_news',{});return Array.isArray(rows)?rows:null}catch{return null}};
 const get=async l=>{try{let r=await fetch(S.site(l)+'/scoreboard?dates='+today.replaceAll('-','')+'-'+last.replaceAll('-','')+'&limit=100',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const x=await r.json();return Array.isArray(x.events)?x:null}catch{return null}};
 const [headlines,...scoreboards]=await Promise.all([news(),...leagues.map(get)]);
 const value={key:cacheKey,today,last,headlines,scoreboards:Object.fromEntries(leagues.map((l,i)=>[l,scoreboards[i]])),checked:new Date().toISOString()};feeds=value;feedAt=Date.now();return value;
}
function feedback(el,msg){el.textContent=msg}
function render(){
 if(!host||!host.isConnected||!active())return;const token=++version,pref=prefs(),selected=C.followed(directory,pref),today=C.day();
 const intro=add(E('div','','ph-intro'),add(E('div'),E('div','YOUR FULL SCOPE','ph-kicker'),E('h2','For your teams. For your game.'),p('Personalize this home feed with teams, shortcuts and challenges you choose.')),safeLink('Manage My HQ','sports-center.html?view=my'));
 const note=E('p','Follows, shortcuts and challenge progress are device-local. Optional encrypted dashboard transfer is available from My HQ; this page does not claim account sync.','ph-label');note.setAttribute('role','status');
 const teamCard=card('Favorite teams');if(selected.length){for(const t of selected){const teamLink=safeLink(t.name,'sports-center.html?view=team&league='+t.league+'&team='+t.abbr,t.league);const remove=B('Remove',()=>{const v=prefs();v.teams=v.teams.filter(key=>key!==t.key);if(writePrefs(v))render();else feedback(note,'Device storage unavailable. Follow preferences were not changed.')});remove.setAttribute('aria-label','Remove '+t.name+' from favorites');teamCard.append(add(E('div','','ph-team'),teamLink,remove))}}else teamCard.append(p('No teams followed yet. Choose a team below or follow a player from My HQ.'));
 if(directory.length){const available=directory.filter(t=>!pref.teams.includes(t.key)),label=E('label','Add a favorite team','ph-picker'),select=E('select');
 for(const t of available){const o=E('option',t.league+' · '+t.name);o.value=t.key;select.append(o)}select.setAttribute('aria-label','Choose a favorite team');select.disabled=!available.length;label.append(select);const addBtn=B('Follow team',()=>{const v=prefs(),key=select.value;if(!available.some(t=>t.key===key)||v.teams.includes(key))return;v.teams.push(key);if(writePrefs(v))render();else feedback(note,'Device storage unavailable. Follow preferences were not saved.')});addBtn.disabled=!available.length;teamCard.append(label,addBtn)}else teamCard.append(p('Team directory unavailable. No teams were guessed.'));
 const recent=N.read(storage,'scopeNavRecentV1'),fav=N.read(storage,'scopeNavFavoriteV1'),resume=card('Resume & recent');
 if(recent.length){resume.append(p('Resume your last selected shortcut:'),list([localRow(recent[0])]),p('Recent shortcuts'),list(recent.slice(1,5).map(localRow)));const clear=B('Clear recent shortcuts',()=>{if(N.save(storage,'scopeNavRecentV1',[]))render();else feedback(note,'Device storage unavailable. History was not cleared.')});resume.append(clear)}else resume.append(p('No recent shortcuts. Search or choose a destination to start.'),safeLink('Explore features','features.html'));
 const favorite=card('Saved shortcuts');favorite.append(fav.length?list(fav.slice(0,6).map(localRow)):p('Use the star in Search or My shortcuts to save links.'));favorite.append(safeLink('Explore features','features.html'));
 const challenges=card('Continue challenges'),unfinished=C.unfinished(storage,today);
 challenges.append(unfinished.length?list(unfinished.map(x=>safeLink(x.title,x.href,x.detail,true))):p('No unfinished progress found in these local challenges. Cloud-ranked challenge records are not inferred.'));
 challenges.append(add(E('div','','ph-actions'),safeLink('Daily Passport','scope-universe.html?view=daily','Three historic questions',true),safeLink('Daily GM Lab','gm-lab.html?view=daily','Today’s strategy challenge',true),safeLink('Daily Competition','football.html?hub=competition&competition=Daily%20Challenge#home','Open ranked challenge to verify status',true)));
 const news=card('Relevant reported news'),games=card('Upcoming games for your teams');news.append(p('Checking current reports…'));games.append(p('Checking reported schedules…'));
 const reload=B('Refresh news and schedule',()=>{feedAt=0;render()});host.replaceChildren(intro,note,add(E('div','','ph-grid'),teamCard,news,games,challenges,favorite,resume),reload);
 if(!selected.length&&!pref.players.length){news.append(p('Follow teams or players to see matching reports.'));news.children[1].remove();games.append(p('Follow a team to show its upcoming games.'));games.children[1].remove();reload.disabled=true;return}
 const leagues=[...new Set(selected.map(t=>t.league))];
 readFeeds(leagues).then(r=>{if(token!==version||!host.isConnected||!active())return;const checked=new Date(r.checked).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET';
 news.replaceChildren(E('h3','Relevant reported news'),Pchecked('Public headlines checked '+checked+'. Headlines are reports, not confirmed transactions.'));
 if(r.headlines===null)news.append(p('Reported news unavailable. No headlines were invented.'));
 else{let rows=C.news(r.headlines,selected,pref,S);if(rows.length)news.append(list(rows.map(x=>{const a=E('a');a.href=x.link;a.target='_blank';a.rel='noopener noreferrer';a.append(E('strong',x.title),E('small',String(x.league).toUpperCase()+' · '+new Date(x.posted).toLocaleDateString('en-US',{timeZone:'America/New_York'})));return a})));else news.append(p('No matching reports returned for these follows.'))}
 news.append(safeLink('Open news desk','sports-center.html?view=news'));
 games.replaceChildren(E('h3','Upcoming games for your teams'),Pchecked(r.today+' through '+r.last+' · ESPN schedule checked '+checked+'. This is a schedule, not a second scoreboard.'));
 if(!leagues.length){games.append(p('Follow a team to see upcoming games.'));return}
 const unavailable=leagues.filter(l=>!r.scoreboards[l]);if(unavailable.length)games.append(p('Schedule unavailable for '+unavailable.join(' and ')+'.'));
 const rows=leagues.flatMap(l=>C.upcoming(r.scoreboards[l],l,directory,selected,r.today,r.last)).sort((a,b)=>Date.parse(a.tip)-Date.parse(b.tip)).slice(0,8);
 games.append(rows.length?list(rows.map(x=>safeLink(x.a+' @ '+x.b,'sports-studio.html?view=prime&league='+x.league+'&day='+x.day+'&game='+x.id,new Date(x.tip).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET · '+x.league,true))):p(unavailable.length===leagues.length?'No verified schedule available.':'No matching upcoming games returned by available feeds.'));
 games.append(safeLink('Open Game Day','sports-studio.html?view=prime'));
 }).catch(()=>{if(token===version){news.replaceChildren(E('h3','Relevant reported news'),p('News source unavailable.'));games.replaceChildren(E('h3','Upcoming games for your teams'),p('Schedule source unavailable.'))}})
}
function Pchecked(t){return E('p',t,'ph-label')}
function mount(){
 const home=document.querySelector('#home');if(!active()||!home||home.hidden||home.classList.contains('scopeDedicated')){if(host){host.remove();host=null;version++;rendered=false}return}
 const existing=home.querySelector('.scopePersonal');if(existing){host=existing;return}
 const anchor=home.querySelector('#sports-hq')||home.querySelector(':scope > .rotationDesk');if(!anchor)return;
 host=E('section','','scopePersonal');host.setAttribute('aria-label','Personalized homepage');host.append(p('Preparing your personal Full Scope…'));anchor.after(host);rendered=true;snapshot().then(()=>render());
}
mount();window.addEventListener('load',mount,{once:true});window.addEventListener('hashchange',mount);
 const home=document.querySelector('#home');if(home)new MutationObserver(mount).observe(home,{childList:true,attributes:true,attributeFilter:['hidden','class']});
 window.addEventListener('pageshow',()=>{if(host&&rendered)render();else mount()});window.addEventListener('storage',e=>{if(host&&['scopeSportsPrefs','scopeNavRecentV1','scopeNavFavoriteV1','scopeUniverse:daily:NBA','scopeUniverse:daily:NFL','scope.fanlab.predictions.v1'].includes(e.key))render()});
})();