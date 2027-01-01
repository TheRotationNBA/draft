/* A single optional how-to link on each relevant feature. No video request or autoplay. */
;(()=>{'use strict';const C=window.ScopeTutorials;if(!C)return;let frame=0,link=null;
function place(){frame=0;const file=location.pathname.split('/').pop()||'index.html',id=C.route(location.pathname,location.search,location.hash),feature=C.byId(id);let target=null;
 if(file==='index.html')target=document.querySelector('header .hero > div');
 else if(file==='football.html'){const h=document.querySelector('#home'),main=document.querySelector('#app');const active=[h,main].filter(Boolean).find(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none');target=active===h?(h.querySelector('.scopeTop')||h.querySelector('.scopeDestinationHero')):main?.querySelector('header')||document.querySelector('header');}
 else if(file==='daily-challenges.html')target=document.querySelector('.dc-hero');
 else if(file==='playbook.html'&&feature)target=document.querySelector('header.top nav');
 else if(file==='sports-center.html'&&feature)target=document.querySelector('#sc-content .sc-hero .sc-actions');
 else if(file==='scope-account.html')target=document.querySelector('.acct-header nav');
 else if(['scope-fan-night.html','scope-fan-journal.html','fan-creator-studio.html','sports-literacy-lab.html','scope-arcade.html','scope-fan-polls.html','story-workshop.html','draft-duel.html','scope-passport.html'].includes(file)&&feature)target=document.querySelector('header nav')||document.querySelector('header')||document.querySelector('main');
 else if(file==='features.html')target=document.querySelector('header nav');
 const general=file==='features.html'||(file==='football.html'&&!feature);
 if((!feature&&!general)||!target){link?.remove();return}
 if(!link){link=document.createElement('a');link.className='scope-tutorial-entry';link.id='scope-tutorial-entry'}
 if(link.parentElement!==target)target.append(link);
 const href='./tutorials.html'+(feature?'?view='+feature.id:'');const label=feature?'▶ Watch how it works':'▶ Video tutorials';
 if(link.getAttribute('href')!==href)link.setAttribute('href',href);
 if(link.textContent!==label)link.textContent=label;
 link.setAttribute('aria-label',feature?'Watch how '+feature.title+' works':'Explore video tutorials');link.title=feature?.teaser||'Short, narrated walkthroughs of the site';
}
function schedule(){if(!frame)frame=requestAnimationFrame(place)}
 place();window.addEventListener('hashchange',schedule);window.addEventListener('popstate',schedule);window.addEventListener('load',schedule,{once:true});document.addEventListener('click',schedule,{passive:true});const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});
})();
