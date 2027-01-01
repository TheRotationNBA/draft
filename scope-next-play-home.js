;(()=>{
'use strict';const home=document.getElementById('home');if(!home)return;let spotlight,card,queued=false;
const e=(tag,t='')=>{let n=document.createElement(tag);n.textContent=t;return n};
function active(){return !home.hidden&&!home.classList.contains('scopeDedicated')&&(!location.hash||location.hash==='#home')&&![...new URLSearchParams(location.search).keys()].some(k=>['hub','movies','fantasy','gm','competition','quotes','sport','read','about'].includes(k))}
function mount(){if(!active()){spotlight?.remove();card?.remove();return}
 const anchor=home.querySelector('#scope-welcome-reel')||home.querySelector('.fsSubRail');if(!anchor)return;
 if(!card){card=e('section');card.id='scope-next-launch-link';card.setAttribute('aria-label','New fan experiences');const copy=e('div');copy.append(e('small','THE NEXT PLAY · NEW EXPERIENCES'),e('h3','More ways to be a fan.'));const a=e('a','Explore new experiences →');a.href='./scope-next-play.html';card.append(copy,a)}
 if(anchor.nextElementSibling!==card)anchor.after(card);
 if(!spotlight){spotlight=e('section');spotlight.dataset.scopeWeeklySpotlight='';spotlight.dataset.compact='true';spotlight.id='scope-home-weekly-spotlight';card.after(spotlight);window.ScopeWeeklySpotlight?.mount(spotlight)}else if(!spotlight.isConnected||spotlight!==card.nextElementSibling){card.after(spotlight)}
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;mount()})}}
new MutationObserver(schedule).observe(home,{childList:true,subtree:false,attributes:true,attributeFilter:['hidden','class']});window.addEventListener('hashchange',schedule);mount();
})();
