/* Sports headquarters: existing brand and destinations, live front page coverage. */
;(()=>{
'use strict';
const home=document.getElementById('home'),S=window.ScopeSports,Q=window.ScopeSeason;if(!home||!S||home.classList.contains('scopeDedicated'))return;
const E=(tag,t='',cls='')=>{let n=document.createElement(tag);if(t!==''&&t!=null)n.textContent=String(t);if(cls)n.className=cls;return n};
const a=(t,h,cls='',ext=false)=>{let n=E('a',t,cls);n.href=h;if(ext){n.target='_blank';n.rel='noopener noreferrer'}return n};
const b=(t,fn,cls='fsMediaButton')=>{let n=E('button',t,cls);n.type='button';n.onclick=fn;return n};
const put=(parent,...kids)=>{parent.append(...kids.filter(Boolean));return parent};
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
const mobileRows=matchMedia('(max-width:700px)');
const url=(view,league='NBA',extra={})=>'./sports-center.html?'+new URLSearchParams({view,league,...extra});
const statUrl=(league,stat)=>'./stats.html?'+new URLSearchParams({league,view:'season',...(stat?{stat}:{})});
const photo=(src,alt='',cls='')=>{let i=E('img','',cls);i.src=src;i.alt=alt;i.loading='lazy';i.decoding='async';i.onerror=()=>{i.hidden=true};return i};
const date=x=>Number.isFinite(Date.parse(x))?new Date(x).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}):'Date unavailable';
const nav=home.querySelector('.scopeTop .links');if(nav&&!nav.querySelector('a[href*="sports-center.html"]'))nav.append(a('Full Scope HQ',url('teams'),'fsMediaNav'));
const arena=home.querySelector('.arena.scopeHeroFirst')||home.querySelector('.arena');if(!arena)return;
const panel=E('section','','fsMedia');panel.id='sports-hq';panel.setAttribute('aria-label','The Full Scope HQ');
const head=put(E('div','','fsMediaHead'),E('div','YOUR ALL-ACCESS SPORTS DESTINATION · NBA · NFL','fsMediaEyebrow'),E('h2','The Full Scope HQ'),a('Explore all teams ↗',url('teams'),'fsMediaAction'));panel.append(head);
const search=E('input','','fsMediaSearch');search.type='search';search.placeholder='Find an NBA or NFL team';search.setAttribute('aria-label','Find a franchise');const matches=E('div','','fsMediaMatches');matches.hidden=true;
const quickControls=put(E('div','','fsMediaControls'),b('Top stories',()=>document.getElementById('fs-top-stories')?.scrollIntoView({block:'start'})),b('Season leaders',()=>document.getElementById('fs-season-leaders')?.scrollIntoView({block:'start'})));
panel.append(put(E('div','','fsMediaUtilities'),quickControls,put(E('div','','fsMediaSearchWrap'),search,matches)));
const coverage=E('nav','','fsCoverage');coverage.setAttribute('aria-label','Explore sports and fan communities');
for(const [key,label,title,desc,href] of [
 ['nba','NBA','League coverage','Analysis, news & game breakdowns',url('news','NBA')],
 ['nfl','NFL','Season updates','News, analysis & playoff outlook',url('news','NFL')],
 ['gm','OUR GM','','Sim, strategy & league news','./football.html?hub=our-gm#home'],
 ['community','COMMUNITY','','Debate, rankings & fan talk','./football.html?hub=community#home']
]){
 const card=a('',href,'fsCoverageCard');card.dataset.coverage=key;
 const arrow=E('span','→','fsCoverageArrow');arrow.setAttribute('aria-hidden','true');
 card.append(E('span',label,'fsCoverageLabel'),...(title?[E('strong',title,'fsCoverageTitle')]:[]),E('span',desc,'fsCoverageDescription'),arrow);
 coverage.append(card);
}
panel.append(coverage);
const quick=put(E('nav','','fsMediaQuick'),a('Game day',url('gameday')),a('Franchise history',url('history')),a('My Full Scope',url('my')),a('Subscribe','https://thefullscope.substack.com/subscribe','fsMediaSubscribe',true));
quick.setAttribute('aria-label','More Full Scope HQ shortcuts');panel.append(quick);
/* Three-player Spurs editorial spotlight. Local licensed photos only. */
const spursPlayers=[
 {name:'Stephon Castle',short:'Castle',number:'5',position:'Guard',id:'4845367',image:'./assets/stephon-castle-2026.png',width:464,height:619,alt:'Stephon Castle wearing his white San Antonio Spurs number 5 jersey during the 2026 Western Conference Finals',description:'The 2025 NBA Rookie of the Year. Follow Castle’s game and explore his player profile, season and career numbers, and the San Antonio roster.',source:'https://commons.wikimedia.org/wiki/File:Stephon_Castle_in_2026_Western_Conference_Finals_(cropped).jpg',author:'Petsbikes / Wikimedia Commons',change:' · cropped by Wcamp9 · PNG conversion · ',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'},
 {name:'Victor Wembanyama',short:'Wemby',number:'1',position:'Forward-Center',id:'5104157',image:'./assets/victor-wembanyama-2025.jpg',width:745,height:987,alt:'Victor Wembanyama wearing San Antonio Spurs number 1 at the 2025 NBA Cup',description:'The 2026 NBA Defensive Player of the Year. Explore Wembanyama’s player profile, season and career numbers, and San Antonio’s roster.',source:'https://commons.wikimedia.org/wiki/File:Victor_Wembanyama_San_Antonio_Spurs_2025_NBA_Cup_(cropped_2).jpg',author:'Daiei Onoguchi / Wikimedia Commons',change:' · crops by Wcamp9 and GYSZ · JPEG re-encoding · ',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'},
 {name:'Dylan Harper',short:'Harper',number:'2',position:'Guard',id:'5037871',image:'./assets/dylan-harper-2026.jpg',width:520,height:693,alt:'Dylan Harper wearing San Antonio Spurs number 2 during the 2026 Western Conference Finals',description:'Selected second overall in 2025 and named to the 2026 All-Rookie First Team. Explore Harper’s player profile, season and career numbers, and San Antonio’s roster.',source:'https://commons.wikimedia.org/wiki/File:Dylan_Harper_in_2026_(cropped).jpg',author:'Petsbikes / Wikimedia Commons',change:' · cropped by Wcamp9 · JPEG re-encoding · ',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}
];
const castle=E('section','','fsCastleSpotlight');castle.id='castleSpotlight';castle.setAttribute('aria-label','Spurs spotlight');
const spursMotion=matchMedia('(prefers-reduced-motion: reduce)');let spursIndex=0,spursPaused=spursMotion.matches,spursHold=0,spursSwipe=null;
const castleFigure=E('figure','','fsCastleFigure'),castleCopy=E('div','','fsCastleCopy');
const spursControls=E('div','','fsSpursControls'),spursChoices=E('div','','fsSpursChoices');spursChoices.setAttribute('aria-label','Choose Spurs spotlight player');
const spursCount=E('span','','fsSpursCount'),spursNotice=E('span','','fsSpursAnnouncer');spursNotice.setAttribute('aria-live','polite');spursNotice.setAttribute('aria-atomic','true');
const spursPrev=b('‹',()=>moveSpurs(-1,true),'fsMediaButton fsSpursArrow');spursPrev.setAttribute('aria-label','Previous Spurs spotlight player');
const spursNext=b('›',()=>moveSpurs(1,true),'fsMediaButton fsSpursArrow');spursNext.setAttribute('aria-label','Next Spurs spotlight player');
const spursPlay=b('',()=>{spursPaused=!spursPaused;spursHold=Date.now()+3000;syncSpursPause()},'fsMediaButton fsSpursPause');
function syncSpursPause(){spursPlay.textContent=spursPaused?'Play':'Pause';spursPlay.setAttribute('aria-label',spursPaused?'Play Spurs spotlight':'Pause Spurs spotlight');spursPlay.setAttribute('aria-pressed',String(spursPaused))}
const spursButtons=spursPlayers.map((p,i)=>{const t=b(p.short+' #'+p.number,()=>showSpurs(i,true),'fsMediaButton fsSpursChoice');t.setAttribute('aria-label','Show '+p.name);const thumb=photo(p.image,'','fsSpursThumb');thumb.loading='eager';thumb.width=29;thumb.height=34;t.prepend(thumb);return t});
spursChoices.append(...spursButtons);spursControls.append(spursPrev,spursChoices,spursCount,spursNext,spursPlay,spursNotice);
const spursCredits=E('details','','fsSpursAllCredits');spursCredits.append(E('summary','Spotlight photo credits'));
for(const p of spursPlayers)spursCredits.append(put(E('p'),E('strong',p.name+' — '),a(p.author,p.source,'',true),E('span',p.change),a(p.license,p.licenseUrl,'',true)));
function drawSpurs(announce=false){
 const p=spursPlayers[spursIndex],pic=photo(p.image,p.alt,'fsCastlePhoto');pic.width=p.width;pic.height=p.height;
 castleFigure.replaceChildren(pic,put(E('figcaption','','fsCastleCredit'),E('span','Photo: '),a(p.author,p.source,'',true),E('span',p.change),a(p.license,p.licenseUrl,'',true)));
 const title=E('h3',p.name);title.id='castleTitle';
 castleCopy.replaceChildren(E('small','SPURS SPOTLIGHT · NBA','fsCastleLabel'),title,E('p','San Antonio Spurs · '+p.position+' · #'+p.number,'fsCastleMeta'),E('p',p.description,'fsCastleDesc'),put(E('div','','fsCastleActions'),a('View '+(p.short==='Wemby'?'Wembanyama':p.short)+'’s player profile ↗',url('player','NBA',{team:'SAS',name:p.name,id:p.id}),'fsCastlePrimary'),a('San Antonio Spurs ↗',url('team','NBA',{team:'SAS'}),'fsCastleSecondary')));
 spursButtons.forEach((t,i)=>{t.setAttribute('aria-pressed',String(i===spursIndex))});spursCount.textContent=(spursIndex+1)+' / '+spursPlayers.length;
 if(announce)spursNotice.textContent=p.name+', '+(spursIndex+1)+' of '+spursPlayers.length;
}
function showSpurs(i,manual=false){if(manual)spursHold=Date.now()+12000;spursIndex=(i+spursPlayers.length)%spursPlayers.length;drawSpurs(manual)}
function moveSpurs(step,manual=false){showSpurs(spursIndex+step,manual)}
syncSpursPause();castle.append(castleFigure,castleCopy,spursControls,spursCredits);panel.append(castle);drawSpurs();
spursMotion.addEventListener?.('change',e=>{if(e.matches){spursPaused=true;syncSpursPause()}});
castle.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!e.target.closest('a,button,summary'))spursSwipe={x:e.clientX,y:e.clientY,id:e.pointerId};spursHold=Date.now()+12000},{passive:true});
castle.addEventListener('pointerup',e=>{if(!spursSwipe)return;const s=spursSwipe;spursSwipe=null;if(e.pointerId!==s.id)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)moveSpurs(dx<0?1:-1,true)},{passive:true});
castle.addEventListener('pointercancel',()=>{spursSwipe=null},{passive:true});
castle.addEventListener('focusin',()=>{spursHold=Date.now()+12000});
setInterval(()=>{if(!spursPaused&&!document.hidden&&castle.isConnected&&Date.now()>=spursHold&&onScreen(castle)&&!scrollInteraction(castle)&&!spursCredits.open&&!document.querySelector('dialog[open]'))moveSpurs(1)},8000);
const castleMasthead=home.querySelector(':scope > .rd-brand-masthead');
if(castleMasthead){const wash=E('span','','fsCastleMastheadWash');wash.setAttribute('aria-hidden','true');castleMasthead.append(wash)}


const cols=E('div','','fsMediaCols'),feature=E('div','','fsFeatured'),news=E('div','','fsMediaNews');news.id='fs-top-stories';
/* Rotate Nick's actual published articles and the exact artwork already in his site. */
const original=[...home.querySelectorAll('.stories a.tile')].map(card=>({title:card.querySelector('b')?.textContent?.replace(/\s*→\s*$/,'')||'',href:card.href,img:card.querySelector('img')?.getAttribute('src'),date:card.querySelector('small')?.textContent||''})).filter(x=>x.title&&x.href&&x.img);
const catalog=window.ScopeNickArticles||[];const storyItems=catalog.length?catalog.map(p=>({title:p.title,href:'https://thefullscope.substack.com/p/'+p.slug,img:p.img,large:p.large,date:p.league+' · '+p.date})):original.length?original:[{title:'Read Nick’s latest sports coverage',href:'https://thefullscope.substack.com/archive',img:'./fullscope-fiesta.svg',date:'The Full Scope'}];const reducedStories=matchMedia('(prefers-reduced-motion: reduce)');let current=0,paused=reducedStories.matches,featureHoldUntil=0;
const heroLink=a('',storyItems[0].href,'fsFeaturedLink',true),featureControl=E('div','','fsFeaturedControls'),pause=b(paused?'Play':'Pause',()=>{paused=!paused;syncFeaturePause();if(!paused)featureHoldUntil=Date.now()+1000}),status=E('span','','fsFeaturedCount');
function syncFeaturePause(){pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',paused?'Play featured stories':'Pause featured stories');pause.setAttribute('aria-pressed',String(paused))}
reducedStories.addEventListener?.('change',e=>{if(e.matches){paused=true;syncFeaturePause()}});
for(const event of ['wheel','touchstart','touchend','pointerdown','pointerup','keydown'])feature.addEventListener(event,()=>{featureHoldUntil=Date.now()+10000},{passive:true});
function drawFeature(){let x=storyItems[current];heroLink.href=x.href;const art=photo(x.large||x.img,'','fsFeaturedPhoto');if(x.large)art.onerror=()=>{art.onerror=()=>{art.hidden=true};art.src=x.img};heroLink.replaceChildren(art,put(E('div','','fsFeaturedCopy'),E('small','NICK’S CORNER · '+x.date),E('strong',x.title),E('span','Read the story ↗')));status.textContent=(current+1)+' / '+storyItems.length}
featureControl.append(b('‹',()=>{current=(current+storyItems.length-1)%storyItems.length;drawFeature()},'fsMediaButton fsSlidePrevious'),status,b('›',()=>{current=(current+1)%storyItems.length;drawFeature()},'fsMediaButton fsSlideNext'),pause);featureControl.firstChild.setAttribute('aria-label','Previous featured story');featureControl.children[2].setAttribute('aria-label','Next featured story');syncFeaturePause();feature.append(heroLink,featureControl);drawFeature();if(storyItems.length>1)setInterval(()=>{if(!paused&&!document.hidden&&panel.isConnected&&Date.now()>=featureHoldUntil&&onScreen(feature)&&!scrollInteraction(feature,[pause])&&!document.querySelector('dialog[open]')){current=(current+1)%storyItems.length;drawFeature()}},8500);
const newsHead=put(E('div','','fsMediaNewsHead'),E('h3','Top stories')),newsFilters=E('div','','fsMediaFilters'),list=E('div','Checking reported headlines…','fsMediaList'),topics=E('div','','fsTopicList');let sport='ALL',topic='',stories=[];
let storiesPaused=reducedStories.matches,manualUntil=0;
const newsPause=b('',()=>{storiesPaused=!storiesPaused;syncNewsPause();if(!storiesPaused)manualUntil=Date.now()+1000},'fsMediaButton fsNewsPause');
function syncNewsPause(){
 newsPause.textContent=storiesPaused?'Play':'Pause';
 newsPause.setAttribute('aria-label',storiesPaused?'Play top stories':'Pause top stories');
 newsPause.setAttribute('aria-pressed',String(storiesPaused));
}
newsPause.hidden=true;syncNewsPause();
newsHead.append(put(E('div','','fsMediaNewsActions'),newsPause,a('News & moves ↗',url('news'))));
list.setAttribute('role','region');list.setAttribute('aria-label','Scrollable top stories');list.tabIndex=0;
function sizeStoryRail(){
 const rows=list.querySelectorAll('.fsMediaStory'),visible=mobileRows.matches?3:5;
 if(rows.length>visible){
  const height=Math.ceil(rows[visible-1].getBoundingClientRect().bottom-rows[0].getBoundingClientRect().top);
  if(height>0)list.style.maxHeight=height+'px';
 }else list.style.maxHeight='';
 newsPause.hidden=rows.length<=visible||list.scrollHeight<=list.clientHeight+2;
}
reducedStories.addEventListener?.('change',e=>{if(e.matches){storiesPaused=true;syncNewsPause()}});
for(const event of ['wheel','touchstart','touchend','pointerdown','pointerup','keydown'])list.addEventListener(event,()=>{manualUntil=Date.now()+10000},{passive:true});
let resizeQueued=false;
window.addEventListener('resize',()=>{if(!resizeQueued){resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;sizeStoryRail()})}});
setInterval(()=>{
 if(storiesPaused||document.hidden||!list.isConnected||scrollInteraction(list)||Date.now()<manualUntil||document.querySelector('dialog[open]'))return;
 const rect=list.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight||!rect.height||list.scrollHeight-list.clientHeight<3)return;
 const rows=[...list.querySelectorAll('.fsMediaStory')];if(rows.length<=(mobileRows.matches?3:5))return;
 const atEnd=list.scrollTop+list.clientHeight>=list.scrollHeight-3;
 const next=rows.find(e=>e.getBoundingClientRect().top>rect.top+3);
 list.scrollTo({top:atEnd?0:next?list.scrollTop+next.getBoundingClientRect().top-rect.top:list.scrollHeight,behavior:reducedStories.matches?'auto':'smooth'});
},5000);
const categoryRules=[['Trades & signings',/\b(trade|trades|signing|signs|signed|waived|free agent|extension)\b/i],['Injuries',/\b(injury|injuries|injured|questionable|out|concussion|surgery)\b/i],['Game coverage',/\b(win|wins|beat|beats|loss|defeat|defeats|score|game|final)\b/i],['Draft & prospects',/\b(draft|prospect|rookie|lottery)\b/i],['Playoff race',/\b(playoff|playoffs|seed|postseason|wild card)\b/i]];
const filterButtons=['ALL','NBA','NFL'].map(l=>{let x=b(l==='ALL'?'All sports':l,()=>{sport=l;topic='';paintNews()});newsFilters.append(x);return[l,x]});
function paintNews(){filterButtons.forEach(([l,x])=>x.setAttribute('aria-pressed',String(l===sport)));const base=stories.filter(x=>sport==='ALL'||String(x.league).toUpperCase()===sport),rule=categoryRules.find(x=>x[0]===topic)?.[1],selected=rule?base.filter(x=>rule.test(x.title)):base;
list.replaceChildren();list.style.maxHeight='';list.scrollTop=0;for(let x of selected.slice(0,18)){let link=a('',x.link,'fsMediaStory',true);link.append(E('span',String(x.league).toUpperCase()+' · '+(x.publisher?x.publisher+' · ':'')+date(x.posted)),E('strong',x.title));list.append(link)}if(!list.children.length)list.append(E('p',stories.length?'No matching headlines.':'Headlines feed temporarily unavailable.'),a('Read Nick’s coverage ↗','https://thefullscope.substack.com/archive','',true));
sizeStoryRail();requestAnimationFrame(sizeStoryRail);
topics.replaceChildren();let counts=categoryRules.map(([name,re])=>[name,base.filter(x=>re.test(x.title)).length]).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]);if(counts.length){topics.append(E('strong','Trending in headlines'));counts.slice(0,4).forEach(([name,n])=>{let x=b(name+' · '+n,()=>{topic=topic===name?'':name;paintNews()},'fsTopicButton');x.setAttribute('aria-pressed',String(topic===name));topics.append(x)});if(topic)topics.append(b('Clear topic',()=>{topic='';paintNews()},'fsTopicButton'))}}
news.append(newsHead,newsFilters,list,topics);
/* Cinematic front page: keep the existing timers, data, cards and controls; reorganize their presentation only. */
panel.classList.add('fsCinematic');cols.classList.add('fsBroadcastGrid');
const dock=E('div','','fsBroadcastDock');dock.setAttribute('role','navigation');dock.setAttribute('aria-label','Quick access to sports and games');
for(const [theme,label,sub,href,icon] of [
 ['nba','Basketball','NBA news, teams & GM','./?sport=basketball','◎'],
 ['nfl','Football','NFL news, teams & GM','./football.html#draft','F'],
 ['gm','Our GM','Fantasy & franchise building','./football.html?hub=our-gm#home','▦'],
 ['compete','Compete','Beat Nick & daily games','./football.html?hub=competition#home','◆']
]){const link=a('',href,'fsBroadcastTile');link.dataset.theme=theme;const mark=E('span',icon,'fsBroadcastIcon');mark.setAttribute('aria-hidden','true');link.append(mark,put(E('span','','fsBroadcastTileCopy'),E('strong',label),E('small',sub)),E('span','↗','fsBroadcastArrow'));dock.append(link)}
const video=E('section','','fsHighlightPanel');video.id='fs-highlights';video.setAttribute('aria-label','Featured official highlights');
video.append(put(E('div','','fsHighlightHead'),E('h3','Featured highlights'),E('small','OFFICIAL SOURCES')));
const videos=[
 {league:'NBA',title:'Spurs vs. Hornets',note:'Team highlights · Dec 31, 2026 · San Antonio Spurs',url:'https://www.nba.com/spurs/videos/team-highlights-vs-charlotte-hornets-12-31-26',img:'./assets/stephon-castle-2026.png'},
 {league:'NBA',title:'Castle, Harper & Johnson',note:'2026 Western Conference Finals · NBA.com',url:'https://www.nba.com/watch/video/castle-harper-and-johhson-come-up-clutch-for-spurs-in-the-4th-quarter',img:'./assets/dylan-harper-2026.jpg'},
 {league:'NBA',title:'Spurs vs. Kings: Wembanyama & team',note:'NBA Cup · Nov 6, 2026 · Official game highlights',url:'https://www.nba.com/game/sas-vs-sac-0022600033?watch=',img:'./assets/victor-wembanyama-2025.jpg'},
 {league:'NFL',title:'Dallas Cowboys vs. Jaguars',note:'Week 16 · NFL official highlights',url:'https://www.nfl.com/videos/game-highlights-jaguars-vs-cowboys-week-16',img:''},
 {league:'NFL',title:'Patriots vs. Jets',note:'Week 16 · NFL official highlights',url:'https://www.nfl.com/videos/game-highlights-patriots-vs-jets-week-16',img:''}
];
for(const v of videos){const link=a('',v.url,'fsHighlightCard',true);link.dataset.league=v.league;link.setAttribute('aria-label','Watch '+v.title+' — official source');const thumb=E('span','','fsHighlightThumb');if(v.img)thumb.append(photo(v.img,'','fsHighlightPhoto'));const play=E('span','▶','fsHighlightPlay');play.setAttribute('aria-hidden','true');thumb.append(play);link.append(thumb,put(E('span','','fsHighlightCopy'),E('small',v.league+' · OFFICIAL VIDEO'),E('strong',v.title),E('span',v.note)),E('span','↗','fsHighlightArrow'));video.append(link)}
video.append(put(E('div','','fsHighlightMore'),a('More Spurs highlights ↗','https://www.nba.com/spurs/videos/', '',true),a('More Cowboys highlights ↗','https://www.dallascowboys.com/video/game-highlights','',true),a('More NBA highlights ↗','https://www.nba.com/watch', '',true),a('More NFL highlights ↗','https://www.nfl.com/videos/channel/game-highlights-vc','',true)));
video.append(E('p','Watch on the official publisher; videos are not copied, rehosted or autoplayed.','fsHighlightNote'));
cols.append(feature,castle,dock,news,video);panel.insertBefore(cols,coverage);
const leadersSection=E('div','','fsLeaders');leadersSection.id='fs-season-leaders';
const leaderHead=put(E('div','','fsLeaderHeading'),E('h3','Season leaders')),leaderActions=E('div','','fsMediaNewsActions');
let leadersPaused=reducedStories.matches;
const leaderPause=b('',()=>{leadersPaused=!leadersPaused;syncLeaderPause();if(!leadersPaused)for(const box of Object.values(boxes))box.holdUntil=Date.now()+1000},'fsMediaButton fsNewsPause');
function syncLeaderPause(){leaderPause.textContent=leadersPaused?'Play':'Pause';leaderPause.setAttribute('aria-label',leadersPaused?'Play season leaders':'Pause season leaders');leaderPause.setAttribute('aria-pressed',String(leadersPaused))}
leaderPause.hidden=true;syncLeaderPause();leaderActions.append(leaderPause,a('Full Stats Center ↗','./stats.html?view=season&league=NBA'));leaderHead.append(leaderActions);leadersSection.append(leaderHead);
const leaderGrid=E('div','','fsLeaderGrid');leadersSection.append(leaderGrid);panel.append(leadersSection);
const keys={NBA:['pointsPerGame','reboundsPerGame','assistsPerGame','stealsPerGame','blocksPerGame','3PointsMadePerGame','points','doubleDouble'],NFL:['passingYards','rushingYards','receivingYards','passingTouchdowns','rushingTouchdowns','receivingTouchdowns','receptions','sacks','totalTackles','interceptions','totalTouchdowns','totalPoints']},boxes={};
function sizeLeaders(){
 let overflow=false;
 for(const {body} of Object.values(boxes)){
  const rows=body.querySelectorAll('.fsLeaderItem'),visible=mobileRows.matches?2:3;
  if(rows.length>visible){const height=Math.ceil(rows[visible-1].getBoundingClientRect().bottom-rows[0].getBoundingClientRect().top);if(height>0)body.style.maxHeight=height+'px';overflow=overflow||body.scrollHeight>body.clientHeight+2}
  else body.style.maxHeight='';
 }
 leaderPause.hidden=!overflow;
}
function drawLeaders(l,result){
 const box=boxes[l];if(!box)return;
 if(!result){box.body.replaceChildren(E('p','Season statistics unavailable.','fsMediaMuted'));sizeLeaders();return}
 box.stamp.textContent=result.season+' regular season · '+(result.source==='live'?'ESPN source · retrieved '+date(result.checked):'ESPN snapshot · '+date(result.checked));
 const oldTop=box.body.scrollTop;box.body.replaceChildren();
 for(let k of keys[l]){const lead=result.groups[k]?.[0];if(!lead)continue;const link=a('',statUrl(l,k),'fsLeaderItem');link.dataset.category=k;link.dataset.league=l;link.append(photo(lead.photo,'','fsLeaderPhoto'),put(E('div','','fsLeaderText'),E('small',Q.categoryLabel(l,k)),E('strong',lead.name),E('span',lead.team||'')),E('b',Q.valFormat(lead.value)));box.body.append(link)}
 if(!box.body.children.length)box.body.append(E('p','No leaders reported.', 'fsMediaMuted'));
 sizeLeaders();box.body.scrollTop=oldTop;requestAnimationFrame(sizeLeaders)
}
for(const l of ['NBA','NFL']){
 const box=E('div','','fsLeaderBox'),stamp=E('p','Loading season statistics…','fsMediaMuted'),body=E('div','','fsLeaderRows');
 body.tabIndex=0;body.setAttribute('role','region');body.setAttribute('aria-label','Scrollable '+l+' season leaders');
 boxes[l]={stamp,body,holdUntil:0};
 for(const event of ['wheel','touchstart','touchend','pointerdown','pointerup','keydown'])body.addEventListener(event,()=>{boxes[l].holdUntil=Date.now()+12000},{passive:true});
 box.append(put(E('div','','fsLeaderLeague'),E('strong',l),a('View all ↗',statUrl(l))),stamp,body);leaderGrid.append(box);
}
window.addEventListener('resize',sizeLeaders);
reducedStories.addEventListener?.('change',e=>{if(e.matches){leadersPaused=true;syncLeaderPause()}});
setInterval(()=>{
 if(leadersPaused||document.hidden||!leaderGrid.isConnected||document.querySelector('dialog[open]'))return;
 for(const box of Object.values(boxes)){
  const {body,holdUntil}=box;if(Date.now()<holdUntil||scrollInteraction(body))continue;
  const rect=body.getBoundingClientRect();if(!rect.height||rect.bottom<0||rect.top>innerHeight||body.scrollHeight-body.clientHeight<3)continue;
  const rows=[...body.querySelectorAll('.fsLeaderItem')],atEnd=body.scrollTop+body.clientHeight>=body.scrollHeight-3,next=rows.find(e=>e.getBoundingClientRect().top>rect.top+3);
  body.scrollTo({top:atEnd?0:next?body.scrollTop+next.getBoundingClientRect().top-rect.top:body.scrollHeight,behavior:reducedStories.matches?'auto':'smooth'});
 }
},6500);
/* Existing destinations: keep the four hubs and direct GM routes intact. */
const lower=E('div','','fsMediaTeams');for(let [l,code,title,desc] of [['NBA','SAS','NBA Team Center','30 franchises · stats, rosters, history'],['NFL','NE','NFL Team Center','32 franchises · stats, rosters, history']]){let card=a('',url('teams',l),'fsMediaTeam');card.append(photo(S.logo(l,code),''),put(E('div'),E('strong',title),E('span',desc)),E('span','↗'));lower.append(card)}
const challenge=a('Play today’s Daily Challenge →','./football.html?hub=competition&competition=Daily%20Challenge#home','fsDaily');lower.append(challenge);panel.append(lower);
let shortcuts=put(E('div','','fsMediaShortcuts'),a('Explore HQ',url('explore')),a('Full Scope Studio','./sports-studio.html'),a('Player Center',url('players')),a('Comparison Lab',url('compare')),a('Analysis Desk',url('analysis')),a('Prospect Tracker',url('prospects')),a('Power rankings',url('rankings')),a('Nick’s Corner',url('nick')),a('NBA GM','./?sport=basketball'),a('NFL GM','./football.html#draft'),a('The Rotation magazine','./football.html?hub=magazines#home'));panel.append(shortcuts);
const favorite=E('div','','fsFavorites');const pref=S.prefs(localStorage);if(pref.teams?.length){favorite.append(E('strong','Your teams'));for(const k of pref.teams.slice(0,6)){let [l,abbr]=k.split(':');favorite.append(put(a('',url('team',l,{team:abbr})),photo(S.logo(l,abbr),''),E('span',abbr)))}panel.append(favorite)}
const score=home.querySelector(':scope > .rotationDesk');if(score)score.after(panel);else arena.after(panel);
(async()=>{try{let rows=window.rotationDeskFeed?await window.rotationDeskFeed.news():await window.rotationDeskRead('scope_news',{});if(!Array.isArray(rows))throw Error();let seen=new Set();stories=rows.filter(S.safeStory).sort((a,b)=>Date.parse(b.posted)-Date.parse(a.posted)).filter(x=>{let k=S.norm(x.title);if(seen.has(k))return false;seen.add(k);return true});paintNews()}catch{paintNews()}})();
if(Q)(async()=>{let snap=await Q.loadSnapshot();let teams=snap?Q.LEAGUES.flatMap(l=>(snap.leagues?.[l]?.teams||[]).map(t=>({...t,league:l}))):[];search.oninput=()=>{let value=Q.norm(search.value);matches.replaceChildren();if(!value){matches.hidden=true;return}let found=teams.filter(t=>Q.norm(t.name+' '+t.abbr+' '+t.league).includes(value)).slice(0,6);matches.hidden=false;for(let t of found)matches.append(put(a('',url('team',t.league,{team:t.abbr}),'fsSearchResult'),photo(Q.teamLogo(t.league,t.abbr),''),E('span',t.name),E('small',t.league)));if(!found.length)matches.append(E('p','No matching franchises.'))};search.onkeydown=e=>{if(e.key==='Escape'){search.value='';matches.hidden=true}if(e.key==='Enter'&&matches.querySelector('a'))matches.querySelector('a').click()};if(snap)for(let l of Q.LEAGUES)drawLeaders(l,Q.snapshotLeaders(snap,l,keys[l],1));await Promise.all(Q.LEAGUES.map(async l=>{try{let r=await Q.leagueLeaders(l,keys[l],1);if(r)drawLeaders(l,r);else if(!snap)drawLeaders(l,null)}catch{if(!snap)drawLeaders(l,null)}}))})();
})();

