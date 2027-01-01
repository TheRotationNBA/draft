;(()=>{
'use strict';
const home=document.getElementById('home');
if(!home)return;
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
const quiet=()=>motion.matches||navigator.connection?.saveData===true;
const links=[
 ['Explore the website','./features.html'],
 ['My Full Scope account','./scope-account.html'],
 ['Subscribe to The Full Scope','https://thefullscope.substack.com/subscribe'],
 ['Read The Rotation magazine','./football.html?hub=magazines#home'],
 ['Subscribe to End Credit Takes','https://endcredittakes.substack.com/subscribe'],
 ['Follow Nick on LinkedIn','https://www.linkedin.com/in/nick-torrey-749277439/']
];
let host,video,unmute,replay,autoStarted=false,queued=false;
const E=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e};
const isHome=()=>!home.hidden&&!home.classList.contains('scopeDedicated')&&(!location.hash||location.hash==='#home')&&![...new URLSearchParams(location.search).keys()].some(k=>['hub','movies','fantasy','gm','competition','quotes','sport','read','about'].includes(k));
function mount(){
 host=E('section','','scopeWelcomeReel');host.id='scope-welcome-reel';host.setAttribute('aria-labelledby','scopeWelcomeHeading');
 const player=E('div','','scopeWelcomePlayer');
 const heading=E('div','','scopeWelcomeIntro');
 heading.append(E('small','START HERE · 40-SECOND TOUR'),E('h2','Welcome to The Full Scope'));heading.lastChild.id='scopeWelcomeHeading';
 video=E('video','','scopeWelcomeVideo');video.controls=true;video.playsInline=true;video.defaultMuted=true;video.muted=true;video.preload=quiet()?'none':'metadata';video.poster='./tutorials/welcome.jpg';video.setAttribute('aria-label','Welcome to The Full Scope promotional tour');video.src='./tutorials/welcome.mp4';
 const captions=E('track');captions.kind='captions';captions.label='English';captions.srclang='en';captions.src='./tutorials/welcome.vtt';video.append(captions);
 const bar=E('div','','scopeWelcomeControls');
 unmute=E('button','Turn sound on');unmute.type='button';unmute.onclick=()=>{video.muted=!video.muted;if(video.paused)video.play().catch(()=>{});};
 video.addEventListener('volumechange',()=>{unmute.textContent=video.muted?'Turn sound on':'Mute sound';unmute.setAttribute('aria-pressed',String(!video.muted));});
 unmute.setAttribute('aria-pressed','false');
 replay=E('button','Play welcome video');replay.type='button';replay.onclick=()=>{if(video.ended)video.currentTime=0;video.play().catch(()=>{});};
 video.addEventListener('playing',()=>{replay.textContent='Playing';replay.disabled=true;});
 video.addEventListener('pause',()=>{replay.textContent=video.ended?'Replay welcome video':'Play welcome video';replay.disabled=false;});
 video.addEventListener('ended',()=>{replay.textContent='Replay welcome video';replay.disabled=false;});
 bar.append(unmute,replay);
 const desc=E('p','Captions are included. Sound is optional. The welcome reel plays once, not on a loop.');
 player.append(heading,video,bar,desc);
 const actions=E('div','','scopeWelcomeActions');
 actions.append(E('small','YOUR NEXT MOVE'),E('h3','Read. Play. Compete.'),E('p','Draft and trade like a GM, build a fantasy league, try daily challenges, and explore our sports and cinema coverage.'));
 const grid=E('div','','scopeWelcomeLinks');
 for(const [title,url] of links){const a=E('a',title);a.href=url;if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}grid.append(a)}
 actions.append(grid,E('p','The website and games are free to explore. My Full Scope accounts are currently available by invitation. The publications have separate subscriptions.','scopeWelcomeNote'));
 host.append(player,actions);
}
function sync(){
 if(!isHome()){if(host){video.pause();host.remove();host=null;}return}
 if(!host)mount();
 const anchor=home.querySelector('.fsSubRail')||home.querySelector('.rotationDesk')||home.querySelector('.scopeTop');
 if(anchor&&host.parentNode!==anchor.parentNode)anchor.after(host);
 else if(anchor&&anchor.nextElementSibling!==host)anchor.after(host);
 else if(!anchor&&!host.isConnected)home.prepend(host);
 if(!autoStarted&&!quiet()&&host.isConnected){
  autoStarted=true;video.autoplay=true;video.muted=true;
  video.play().catch(()=>{replay.disabled=false;replay.textContent='Play welcome video';});
 }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;sync()});}}
 motion.addEventListener?.('change',()=>{if(motion.matches&&video){video.autoplay=false;video.pause();}});
 new MutationObserver(schedule).observe(home,{childList:true,subtree:false,attributes:true,attributeFilter:['hidden','class']});
 window.addEventListener('hashchange',schedule);window.addEventListener('pageshow',schedule);sync();
})();
