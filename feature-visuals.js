;(()=>{
'use strict';
const data=window.FullScopeFeatures;if(!Array.isArray(data))return;
const byId=new Map(data.map(f=>[f.id,f]));
const slug=s=>String(s||'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const aliases={'competition':'competition-center','head-to-head':'head-to-head-challenge','our-gm-fantasy-hub':'our-gm-fantasy-hub','competition-center':'competition-center','gm-universe':'gm-universe','our-gm':'our-gm-fantasy-hub','community':'community-hub','nba-gm':'nba-mock-draft-simulator','nfl-gm':'nfl-draft-simulator','nba-multiplayer-draft-room':'nba-fantasy-leagues','nfl-multiplayer-draft-room':'nfl-fantasy-leagues','fantasy-basketball':'nba-fantasy-leagues','fantasy-football':'nfl-fantasy-leagues','basketball':'nba-mock-draft-simulator','football':'nfl-draft-simulator','daily-challenge':'daily-challenge','gm-legacy-mode':'gm-legacy-mode','nicks-hot-takes':'nicks-hot-takes','the-rotation':'the-rotation-magazine','nba-nfl-stats-center':'nba-nfl-stats-center','standings':'nba-nfl-stats-center','daily-leaders':'daily-player-leaders','team-game-log':'team-game-logs','compare-teams':'head-to-head-team-comparisons','stats-center':'nba-nfl-stats-center','scoreboard':'scoreboard-game-calendar','draft-duel':'private-1-v-1-draft-duel','2027-mock-draft-simulator':'nba-mock-draft-simulator','2027-big-board':'nba-prospect-big-board-profiles','trade-machine':'nba-trade-machine','trade-finder':'nba-trade-finder-cpu-negotiations','my-saves':'my-gm-saves-recovery','around-the-leagues':'nba-nfl-stats-center','latest-articles':'latest-articles','meet-nick-torrey':'meet-nick-torrey','our-gm-fantasy':'our-gm-fantasy-hub','movie-trivia':'movie-trivia','nba-standings':'nba-nfl-stats-center','nfl-standings':'nba-nfl-stats-center','nba-gm-universe':'gm-universe','nfl-gm-universe':'gm-universe','draft':'nfl-draft-simulator','big-board':'nfl-prospect-big-board','rosters-cap':'nfl-rosters-cap','front-office':'gm-universe','fan-arena':'competition-center','my-full-scope':'community-hub','end-credit-takes':'end-credit-takes','news':'news-wire','league-analytics':'nba-nfl-stats-center','build-your-league':'our-gm-fantasy-hub','fan-arena':'competition-center','draft-with-friends':'private-1-v-1-draft-duel','gm-modes-draft-stock':'draft-stock-watch','franchise-experiences':'franchise-takeover','members-challenges':'friends-challenges','the-rotation-interactive':'interactive-magazine','interactive-magazine-reader-features':'interactive-magazine','todays-challenge':'daily-challenge','nba-rebuild':'nicks-rebuild','nfl-rebuild':'nicks-rebuild','nba-trivia':'nba-sports-trivia','nfl-trivia':'nfl-sports-trivia','draft-trade-simulators':'gm-universe','nicks-rebuild':'nicks-rebuild','sports-trivia':'nba-sports-trivia','fantasy-basketball':'nba-fantasy-leagues','fantasy-football':'nfl-fantasy-leagues','public-member-profiles':'public-profiles','personalized-team-news':'personalized-news','friends-private-challenges':'friends-challenges','shareable-results-graphics':'shareable-graphics'};
const E=(t,s='',c='')=>{const e=document.createElement(t);e.textContent=s;if(c)e.className=c;return e};
const lookup=t=>byId.get(slug(t))||byId.get(aliases[slug(t)]);
function mark(f){const m=E('img','','fsFeatureMark');m.alt='';m.src=f.image;m.loading='eager';m.decoding='async';m.width=96;m.height=96;return m}
function tag(el,f,heading=false){if(!f||el.querySelector(':scope > .fsFeatureMark'))return;el.prepend(mark(f));el.classList.add(heading?'fsFeatureHeading':'fsFeatureGraphic')}
function link(t,href,secondary=false){const a=E('a',t,secondary?'secondary':'');a.href=href;if(href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}return a}
const full='https://thefullscope.substack.com/subscribe',film='https://endcredittakes.substack.com/subscribe';
function subscribeRail(cinema=false){const r=E('section','','fsSubRail');r.dataset.publication=cinema?'cinema':'sports';r.setAttribute('data-scope-show','');r.setAttribute('aria-label','Subscribe to Nick’s publications');r.append(mark(byId.get(cinema?'subscribe-to-end-credit-takes':'subscribe-to-the-full-scope')));const copy=E('div','','fsSubCopy');copy.append(E('strong',cinema?'Stay for the next story.':'Get The Full Scope in your inbox.'),E('small',cinema?'Nick’s movie and TV coverage, plus cinema commentary.':'Nick’s sports analysis, The Rotation magazine and new fan features.'));const actions=E('div','','fsSubActions');actions.append(link(cinema?'Subscribe to End Credit Takes':'Subscribe free',cinema?film:full),link('Explore every feature','./features.html',true));r.append(copy,actions);return r;}

// End Credit Takes: published article cards, with titles, dates and original Substack thumbnails.
const cinemaPosts=[{"href":"https://endcredittakes.substack.com/p/the-odyssey-was","title":"The Odyssey Was...","date":"Dec 28, 2026","category":"Spoiler-free review","img":"https://substackcdn.com/image/fetch/%24s_%217O4h%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2C%24fp_%210.5%3A0.691%21/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F050a9347-38ac-4577-8f48-cbdcde895000_1000x1481.jpeg"},{"href":"https://endcredittakes.substack.com/p/heart-of-the-beast-was","title":"Heart Of The Beast Was...","date":"Dec 21, 2026","category":"Spoiler-free review","img":"https://substackcdn.com/image/fetch/%24s_%21djvY%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2C%24fp_%210.9458%3A0.2026%21/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F0cc72d3d-5b00-4148-8fdc-f137225458fb_1000x1481.jpeg"},{"href":"https://endcredittakes.substack.com/p/madden-what-was-the-point","title":"Madden: What Was The Point?","date":"Nov 24, 2026","category":"Film commentary","img":"https://substackcdn.com/image/fetch/%24s_%21OpDV%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2Cg_auto/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F1ca37428-7af5-4839-90ad-1c8b8806838f_2000x1333.jpeg"},{"href":"https://endcredittakes.substack.com/p/why-versus-movies-dont-work","title":"Why Versus Movies Don't Work","date":"Nov 13, 2026","category":"Film analysis","img":"https://substackcdn.com/image/fetch/%24s_%211PvH%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2Cg_auto/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F502a6bae-6710-4e8f-962a-13fcc84ce875_1671x941.png"},{"href":"https://endcredittakes.substack.com/p/the-blind-side-an-inspirational-story","title":"The Blind Side: An Inspirational Story with a Problematic Perspective","date":"Oct 12, 2026","category":"Film analysis","img":"https://substackcdn.com/image/fetch/%24s_%21t_UW%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2C%24fp_%210.5%3A0.25%21/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F65c4bb9e-a640-47bf-80e0-f186375e6036_480x640.jpeg"},{"href":"https://endcredittakes.substack.com/p/the-whisper-man-was","title":"The Whisper Man Was...","date":"Aug 29, 2026","category":"Movie review","img":"https://substackcdn.com/image/fetch/%24s_%214Njo%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2Cg_auto/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F79ae1412-aa81-436c-a1ce-45320799ae3a_1000x1481.jpeg"},{"href":"https://endcredittakes.substack.com/p/best-introductory-scenes-pennywise","title":"Best Introductory Scenes: Pennywise","date":"Aug 23, 2026","category":"Scene analysis","img":"https://substackcdn.com/image/fetch/%24s_%21mwVQ%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2Cg_auto/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fd830490f-1f59-4f10-9c2c-00df0855a355_1920x1080.jpeg"},{"href":"https://endcredittakes.substack.com/p/netflixs-the-last-house-was","title":"Netflix's The Last House was...","date":"Aug 10, 2026","category":"Movie review","img":"https://substackcdn.com/image/fetch/%24s_%21C2ib%21%2Cw_320%2Ch_213%2Cc_fill%2Cf_auto%2Cq_auto%3Agood%2Cfl_progressive%3Asteep%2C%24fp_%210.5%3A0.4441%21/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F8557f2d8-f0d5-4d72-bf5a-479584dd1ede_800x1000.jpeg"}];
function cinemaArticles(){
 const section=E('section','','fsCinemaArticles');section.setAttribute('data-scope-show','');section.setAttribute('aria-label','End Credit Takes article carousel');
 const header=E('div','','fsCinemaHead'),heading=E('div');heading.append(E('small','END CREDIT TAKES'),E('h2','Latest articles'));
 const all=link('All articles ↗','https://endcredittakes.substack.com/archive');header.append(heading,all);
 const track=E('div','','fsCinemaTrack');track.tabIndex=0;track.setAttribute('role','region');track.setAttribute('aria-label','Scrollable End Credit Takes articles');
 for(const post of cinemaPosts){
   const card=link('',post.href);card.className='fsCinemaCard';card.setAttribute('aria-label',post.title);
   const image=E('img','','fsCinemaPhoto');image.src=post.img;image.alt='';image.loading='lazy';image.decoding='async';image.width=320;image.height=213;image.referrerPolicy='no-referrer';
   image.addEventListener('error',()=>{image.src='./end-credit-takes.svg';image.classList.add('fsCinemaFallback')},{once:true});
   const copy=E('div','','fsCinemaCopy');copy.append(E('small',post.category+' · '+post.date),E('strong',post.title),E('span','Read on Substack ↗'));card.append(image,copy);track.append(card);
 }
 const controls=E('div','','fsCinemaControls'),prev=E('button','‹'),next=E('button','›'),toggle=E('button','Pause'),count=E('span','','fsCinemaCount');
 for(const b of [prev,next,toggle])b.type='button';
 prev.setAttribute('aria-label','Previous End Credit Takes article');next.setAttribute('aria-label','Next End Credit Takes article');
 controls.append(prev,toggle,next,count);section.append(header,track,controls);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
 let paused=reduced.matches,holdUntil=0,hovered=false,visible=false;
 function sync(){toggle.textContent=paused?'Play':'Pause';toggle.setAttribute('aria-label',paused?'Play End Credit Takes articles':'Pause End Credit Takes articles');toggle.setAttribute('aria-pressed',String(paused))}
 function positions(){return [...track.children].map(c=>c.offsetLeft-track.firstElementChild.offsetLeft)}
 function current(){const at=track.scrollLeft;return positions().reduce((best,x,i,all)=>Math.abs(x-at)<Math.abs(all[best]-at)?i:best,0)}
 function status(){const n=current();count.textContent=(n+1)+' / '+cinemaPosts.length}
 function scroll(step,manual=false){
   const max=Math.max(0,track.scrollWidth-track.clientWidth),at=track.scrollLeft,p=positions(),i=current();
   let left=step>0?(at>=max-3?0:Math.min(max,p[Math.min(i+1,p.length-1)])):(at<3?max:p[Math.max(0,i-1)]);
   if(manual)holdUntil=Date.now()+10000;
   track.scrollTo({left,behavior:reduced.matches?'auto':'smooth'});
 }
 prev.onclick=()=>scroll(-1,true);next.onclick=()=>scroll(1,true);
 toggle.onclick=()=>{paused=!paused;holdUntil=Date.now()+800;sync()};
 for(const ev of ['touchstart','touchend','pointerdown','wheel','keydown'])track.addEventListener(ev,()=>{holdUntil=Date.now()+10000},{passive:true});
 section.addEventListener('pointerenter',e=>{if(fine.matches&&e.pointerType==='mouse')hovered=true});
 section.addEventListener('pointerleave',()=>{hovered=false});
 track.addEventListener('scroll',status,{passive:true});window.addEventListener('resize',status,{passive:true});
 reduced.addEventListener?.('change',e=>{if(e.matches){paused=true;sync()}});
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting},{threshold:.15}).observe(track);else visible=true;
 const timer=setInterval(()=>{
   if(!section.isConnected){clearInterval(timer);return}
   if(paused||document.hidden||!visible||hovered||Date.now()<holdUntil||section.querySelector(':focus-visible')||document.querySelector('dialog[open]'))return;
   scroll(1);
 },6000);
 sync();status();return section;
}

function author(){const a=document.querySelector('#home #scopeAuthor');if(!a||a.querySelector('.fsAuthorIntro'))return;
 const original=a.querySelector('.bio')?.textContent||'Nick Torrey started The Full Scope to take a closer look at the NBA and NFL.';
 const ticket=a.querySelector('.movieTicket'),extra=[...a.querySelectorAll(':scope > .scopeEditorialLink')],linkedin=[...a.querySelectorAll('a')].find(x=>x.href.includes('linkedin.com'))?.href;
 const hero=E('div','','fsAuthorIntro'),txt=E('div');txt.append(E('small','FOUNDER & WRITER'),E('h2','MEET NICK TORREY'),E('p',original),E('p','From the front office to the final buzzer, Nick brings the sports conversation into The Rotation, interactive GM tools and fan challenges.'));const brand=E('img');brand.src='./fullscope-fiesta.svg';brand.alt='The Full Scope Sports Talk logo';hero.append(txt,brand);
 const grid=E('div','','fsAuthorGrid');
 for(const [id,t,d] of [['nba-mock-draft-simulator','Basketball','A closer look at the NBA, the San Antonio Spurs, prospects and roster building.'],['nfl-draft-simulator','Football','NFL analysis, New England Patriots coverage and the moves that shape a franchise.'],['end-credit-takes','Movies & TV','Beyond sports, discover Nick’s film and television writing at End Credit Takes.']]){const c=E('article','','fsAuthorCard'),b=E('div');b.append(E('strong',t),E('p',d));c.append(mark(byId.get(id)),b);grid.append(c)}
 const actions=E('div','','fsAuthorActions');actions.append(link('Subscribe to The Full Scope',full),link('Read The Rotation','./football.html?hub=magazines#home',true),link('Ask Nick','./playbook.html?view=Ask%20Nick',true));if(linkedin)actions.append(link('Connect on LinkedIn',linkedin,true));actions.append(link('Subscribe to End Credit Takes',film,true));a.replaceChildren(hero,grid,actions);if(ticket)a.append(ticket);a.append(...extra);
}
function decorate(){
 const home=document.querySelector('#home'),isHome=home&&getComputedStyle(home).display!=='none';
 if(home){
  // Add a publication call-to-action below the existing score/news desk; preserve the header and logo order.
  const score=home.querySelector('.rotationDesk'),isCinema=home.dataset.scopePage==='cinema';
  if(score){
   // Scope the rail to its actual parent, since destination layouts move the desk into a hub.
   const rails=[...home.querySelectorAll('.fsSubRail')],kind=isCinema?'cinema':'sports';
   const rail=rails.find(r=>r.dataset.publication===kind)||subscribeRail(isCinema);
   for(const r of rails)if(r!==rail)r.remove();
   let articleShelf=home.querySelector('.fsCinemaArticles');
   if(isCinema){
    if(!articleShelf)articleShelf=cinemaArticles();
    if(score.nextElementSibling!==articleShelf)score.after(articleShelf);
    if(articleShelf.nextElementSibling!==rail)articleShelf.after(rail);
   }else{
    articleShelf?.remove();
    if(score.nextElementSibling!==rail)score.after(rail);
   }
  }
  const nav=home.querySelector('.scopeTop .links');if(nav&&!nav.querySelector('[data-feature-guide]')){let a=link('Feature guide','./features.html',true);a.className='fsGuideLink';a.dataset.featureGuide='yes';nav.append(a)}
  if(nav&&!nav.querySelector('[data-scope-universe]')){const more=link('Universe','./scope-universe.html',true);more.dataset.scopeUniverse='yes';more.className='fsGuideLink';nav.append(more)}
  if(isHome&&home.dataset.scopePage==='cinema'){const shelf=home.querySelector('.fsCinemaArticles .fsCinemaHead');if(shelf&&!shelf.querySelector('[data-film-room]')){const a=link('Film Room','./scope-universe.html?view=cinema',true);a.dataset.filmRoom='yes';shelf.append(a)}}
  author();
  for(const b of home.querySelectorAll('.scopeHubCard')){const f=byId.get(aliases[b.dataset.hub]||b.dataset.hub);const m=b.querySelector('.scopeHubMark');if(f&&m&&!m.querySelector('img')){m.replaceChildren(mark(f));m.classList.add('fsFeatureGraphic')}}
 }
 // The text of each control is unchanged: existing accessible names, event handlers and links remain intact.
 const controls=document.querySelectorAll('#home .scopeHubLinks :is(button,a),#launch button,#sections button,.discover-result,#home #fantasyLeagues a,#home .gm .pill,.st-tabs[data-feature-tabs] button,.st-hero~nav button,.st-views button,.st-tabs button[data-view],#home .nrShelf a');
 for(const b of controls){if(b.classList.contains('fsFeatureGraphic'))continue;let f=lookup(b.textContent.trim());if(!f&&b.href){const u=new URL(b.href,location.href);f=lookup(u.searchParams.get('view')||'')}tag(b,f)}
 for(const b of document.querySelectorAll('#home #movieStrip .scopePlaybookMovie a,#home .nrShelf a'))if(!b.classList.contains('fsFeatureGraphic'))tag(b,lookup(b.getAttribute('aria-label')||b.textContent));
 const headings=document.querySelectorAll('#home .scopeHubPanel h2,#home .scopeHubPanel h3,#home #magazines h2,#home .nrShelf strong,#home .scopeStatsHead h2,#home .scopeQuickFeature strong,#home #fantasyLeagues h2,#home .stories h2,#home #movieStrip h2,#workspace > h2,#scDialog > h2,main .st-hero h1,.duel-hero h1,body > section h2,body > section h3,#mock > h2,#bigBoard > h3,#desk > h3,#finder > h2,#saved > h2,#community > h2,.rotationDesk h2');
 for(const h of headings){if(!h.classList.contains('fsFeatureHeading'))tag(h,lookup(h.textContent.trim()),true)}
 // Standalone Playbook, Stats Center, Duel and standings pages.
 const main=document.querySelector('body > main');if(main&&!main.closest('#home')){
  if(home&&main.contains(home)){for(const rail of main.querySelectorAll(':scope > .fsSubRail'))rail.remove()}
  else if(!main.querySelector(':scope > .fsSubRail')){const desk=main.querySelector(':scope > .rotationDesk');if(desk)desk.after(subscribeRail(false));else main.append(subscribeRail(false))}
 }
 // Simulator pages retain their own top controls: add a small conversion/guide bar just after the score desk.
 const app=document.querySelector('#app');const simDesk=app?.querySelector('.rotationDesk')||document.querySelector('body > .rotationDesk');
 if(simDesk&&!simDesk.parentElement.querySelector(':scope > .fsSubRail'))simDesk.after(subscribeRail(false));
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate,{once:true});else decorate();
// Mount the static hub controls once, with a second pass after load. Never
// observe the entire sports desk: its ticker and live score changes must not
// trigger relayouts while users are clicking or tapping neighboring controls.
window.addEventListener('load',schedule,{once:true});
window.addEventListener('hashchange',schedule);
document.addEventListener('click',()=>setTimeout(schedule,120),{passive:true});
document.addEventListener('input',()=>setTimeout(schedule,160),{passive:true});
const work=document.querySelector('#workspace');
if(work){let timer;new MutationObserver(records=>{
 if(!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList.contains('fsFeatureMark')&&!n.classList.contains('fsSubRail'))))return;
 clearTimeout(timer);timer=setTimeout(schedule,220);
}).observe(work,{childList:true,subtree:true})}
})();
