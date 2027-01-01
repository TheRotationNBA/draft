/* Release and editorial cards. Verified publication URLs and existing licensed photos.
   No host scores, personal data, external requests or enrollment. */
;(()=>{
'use strict';
const cards=[
 {type:'release',tag:'WHAT’S NEW · DEC 31, 2026 ET',title:'Eight ways to learn the game',copy:'Short narrated walkthroughs demonstrate NBA and NFL draft and trade tools, Our GM, Daily Challenges, Dream Cast and My Full Scope. Captions are included.',image:'./tutorials/nba-draft.jpg',alt:'The Full Scope NBA Draft Machine tutorial title card',href:'./tutorials.html',cta:'Watch tutorials',secondary:['Explore the feature guide','./features.html'],source:'https://github.com/TheRotationNBA/draft/commit/6111d4c0fe82c91c3d1f3904838ebf66adacf639',credit:'Release record'},
 {type:'release',tag:'WHAT’S NEW · DEC 31, 2026 ET',title:'Find your next move',copy:'The homepage now offers an original narrated welcome reel. Start with the sports and film destinations, then make a pick, plan a trade, or explore the publications.',image:'./tutorials/welcome.jpg',alt:'The Full Scope welcome video title card',href:'./football.html#home',cta:'See the welcome reel',secondary:['Start here','./start-here.html'],source:'https://github.com/TheRotationNBA/draft/commit/eb30d403fea7c4520b967e972ee7a520050190b8',credit:'Release record'},
 {type:'release',tag:'WHAT’S NEW · LAUNCH BUILD',title:'New creative and fan tools',copy:'Explore original identity design, film craft, party game creation, media careers, analytics, research, trip planning and discovery. Free visitor experiences, no betting.',image:null,mark:'NEW',alt:'',href:'./scope-next-play.html',cta:'Discover the newest tools',secondary:['Watch the video playbook','./tutorials.html'],note:'Feature cards and tutorials link to working visitor tools.'},
 {type:'spotlight',tag:'EDITORIAL SPOTLIGHT · WEEK OF DEC 28, 2026',title:'Stephon Castle: keep watching',copy:'The 2025 NBA Rookie of the Year is part of San Antonio’s young core. Explore Castle’s profile and the Spurs roster. This is an editorial spotlight, not an official player ranking.',image:'./assets/stephon-castle-2026.png',alt:'Stephon Castle wearing San Antonio Spurs number 5 in the 2026 Western Conference Finals',href:'./sports-center.html?view=player&league=NBA&team=SAS&name=Stephon%20Castle&id=4845367',cta:'Explore Castle’s profile',secondary:['San Antonio Spurs','./sports-center.html?view=team&league=NBA&team=SAS'],source:'https://commons.wikimedia.org/wiki/File:Stephon_Castle_in_2026_Western_Conference_Finals_(cropped).jpg',credit:'Photo: Petsbikes, crop Wcamp9; PNG conversion',license:['CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],fact:['2025 rookie award · Spurs','https://www.nba.com/spurs/photos/photos-stephon-castle-2025-nba-rookie-of-the-year']},
 {type:'spotlight',tag:'EDITORIAL FEATURE · DEC 2026',title:'The Art of the Comeback',copy:'From Nick Torrey’s published NBA archive. Read his original article on The Full Scope Substack. Publication date is month-only; this selection is not a popularity ranking.',image:'./assets/nick-articles/kyrie-irving.webp',alt:'Existing artwork from Nick Torrey’s featured article',href:'https://thefullscope.substack.com/p/the-art-of-the-comeback',cta:'Read Nick’s original',secondary:['Browse Nick’s editorial hub','./scope-editorial-growth.html'],source:'https://thefullscope.substack.com/p/the-art-of-the-comeback',credit:'Original publication · Dec 2026'},
 {type:'challenge',tag:'FAN CHALLENGE · EACH WEEK',title:'Can you beat Nick?',copy:'Pick five players in Our GM and compare against Nick’s recorded lineup when it is available. The weekly game runs Tuesday at 6 AM Eastern through Monday’s games. Live host picks and reported scores belong on the challenge board.',image:null,mark:'05',alt:'',href:'./index.html?sport=basketball&fantasy=1&beat=1',cta:'Open NBA weekly challenge',secondary:['NFL weekly challenge','./football.html?view=football&fantasy=1&beat=1#draft'],note:'No host picks or scores are claimed here. Lineup availability is shown on the challenge board.'},
 {type:'challenge',tag:'FAN CHALLENGE · DAILY',title:'Make today count',copy:'Try the Daily Challenges: trivia, GM strategy, and personal predictions. Challenge friends to compare their strategy and see which streak you can build.',image:null,mark:'03',alt:'',href:'./daily-challenges.html',cta:'Play daily challenges',secondary:['Weekly Fan Poll','./football.html?competition=Fan%20Poll#home'],note:'Free games. No wagers or cash prizes. Personal progress and ranked competition are separate.'}
];
const E=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
const link=(text,href,cls='')=>{const n=E('a',text,cls);n.href=href;if(href.startsWith('https://')){n.target='_blank';n.rel='noopener noreferrer'}return n};
const button=(text,fn)=>{const b=E('button',text);b.type='button';b.addEventListener('click',fn);return b};
function mount(host){
 if(host.dataset.spotlightMounted)return;
 host.dataset.spotlightMounted='true';
 host.classList.add('swSpotlight');
 const compact=host.dataset.compact==='true';
 const heading=E('h2',compact?'What’s New & Weekly Spotlight':'What’s New & Weekly Spotlight');heading.id='sw-heading-'+(document.querySelectorAll('.swSpotlight').length);
 host.setAttribute('aria-labelledby',heading.id);host.setAttribute('aria-roledescription','carousel');
 const header=E('div','','swHeader');
 const copy=E('div');copy.append(E('p','THE FULL SCOPE · THE NEXT PLAY','swEyebrow'),heading,E('p','Fresh releases, featured reads and fan challenges.','swLead'));header.append(copy);
 if(compact)header.append(link('See all highlights →','./scope-weekly-spotlight.html','swAll'));
 const nav=E('div','','swFilters');nav.setAttribute('aria-label','Filter highlights');
 const groups=[['all','All'],['release','What’s New'],['spotlight','Weekly Spotlight'],['challenge','Fan Challenges']];
 let filter='all',i=0,stopped=matchMedia('(prefers-reduced-motion: reduce)').matches,timer=null,visible=true;
 const content=E('article','','swCard');content.setAttribute('aria-roledescription','slide');
 const announcement=E('span','','swSr');announcement.setAttribute('role','status');announcement.setAttribute('aria-live','polite');
 const controls=E('div','','swControls');
 const prev=button('← Previous',()=>advance(-1,true)),next=button('Next →',()=>advance(1,true)),play=button('',()=>{stopped=!stopped;syncPlay();reset()});
 const count=E('span','','swCount');
 function shown(){return filter==='all'?cards:cards.filter(c=>c.type===filter)}
 function syncPlay(){play.textContent=stopped?'Play rotation':'Pause rotation';play.setAttribute('aria-label',play.textContent)}
 const filters=groups.map(([key,name])=>{const b=button(name,()=>{filter=key;i=0;stopped=true;syncPlay();draw(true);reset()});b.dataset.filter=key;nav.append(b);return b});
 function draw(announce=false){
  const list=shown(),c=list[i];content.dataset.type=c.type;content.setAttribute('aria-label',(i+1)+' of '+list.length+': '+c.title);
  const figure=E('figure','','swMedia');
  if(c.image){const img=E('img');img.src=c.image;img.alt=c.alt;img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>{img.remove();figure.classList.add('swFallback');figure.prepend(E('span','FS','swMark'))});figure.append(img)}
  else{figure.classList.add('swFallback');figure.append(E('span',c.mark,'swMark'),E('span','THE NEXT PLAY','swMarkText'));figure.setAttribute('aria-hidden','true')}
  const body=E('div','','swBody');body.append(E('small',c.tag,'swTag'),E('h3',c.title),E('p',c.copy));
  const actions=E('div','','swActions');actions.append(link(c.cta+' ↗',c.href,'swPrimary'),link(c.secondary[0]+' ↗',c.secondary[1],'swSecondary'));body.append(actions);
  const refs=E('div','','swRefs');
  if(c.source)refs.append(link(c.credit,c.source));if(c.license)refs.append(E('span',' · '),link(c.license[0],c.license[1]));if(c.fact)refs.append(E('span',' · '),link(c.fact[0],c.fact[1]));if(c.note)refs.append(E('span',c.note));
  body.append(refs);content.replaceChildren(figure,body);
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));count.textContent=(i+1)+' / '+list.length;prev.disabled=next.disabled=list.length<2;
  if(announce)announcement.textContent=c.title+', '+(i+1)+' of '+list.length;
 }
 function advance(step,manual){if(manual){stopped=true;syncPlay()}i=(i+step+shown().length)%shown().length;draw(manual);reset()}
 function reset(){clearInterval(timer);if(!stopped)timer=setInterval(()=>{if(host.isConnected&&visible&&!document.hidden&&!(matchMedia('(hover: hover) and (pointer: fine)').matches&&host.matches(':hover'))&&!(host.contains(document.activeElement)&&document.activeElement!==play)&&!document.querySelector('dialog[open]'))advance(1,false)},9500)}
 host.addEventListener('focusin',e=>{if(e.target!==play){stopped=true;syncPlay();reset()}});
 const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener?.('change',e=>{if(e.matches){stopped=true;syncPlay();reset()}});
 if('IntersectionObserver'in window){const obs=new IntersectionObserver(entries=>visible=entries[0].isIntersecting,{threshold:0.05});obs.observe(host)}
 controls.append(play,prev,count,next);host.append(header,nav,content,controls,announcement);
 if(!compact)host.append(E('p','Spotlight selections carry their original dates; a new feature is not assigned automatically. Visit the linked destinations for current data.','swDisclaimer'));
 draw();syncPlay();reset();
}
function boot(){document.querySelectorAll('[data-scope-weekly-spotlight]').forEach(mount)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.ScopeWeeklySpotlight=Object.freeze({mount});
})();
