;(()=>{
'use strict';
const home=document.getElementById('home'),S=window.ScopeSports;if(!home||!S||home.classList.contains('scopeDedicated'))return;
const E=(tag,t='',cls='')=>{let n=document.createElement(tag);if(t)n.textContent=t;if(cls)n.className=cls;return n};
const a=(t,h,cls='')=>{let n=E('a',t,cls);n.href=h;return n};
const url=(view,league='NBA',extra={})=>'./sports-center.html?'+new URLSearchParams({view,league,...extra});
const nav=home.querySelector('.scopeTop .links');if(nav&&!nav.querySelector('a[href*="sports-center.html"]')){let link=a('Sports Center',url('teams'),'fsMediaNav');nav.append(link)}
const arena=home.querySelector('.arena.scopeHeroFirst')||home.querySelector('.arena');if(!arena)return;
let panel=E('section','','fsMedia');panel.setAttribute('aria-label','Sports Center and team coverage');
let heading=E('div','','fsMediaHead');heading.append(E('div','THE FULL SCOPE · SPORTS CENTER','fsMediaEyebrow'),E('h2','Go inside the game'),a('Explore all teams ↗',url('teams'),'fsMediaAction'));panel.append(heading);
let columns=E('div','','fsMediaCols'),left=E('div','','fsMediaTeams'),right=E('div','','fsMediaNews');
for(let [sport,code,label,photo] of [['NBA','SAS','NBA Team Center','San Antonio Spurs logo'],['NFL','NE','NFL Team Center','New England Patriots logo']]){
 let card=a('',url('teams',sport),'fsMediaTeam');let logo=E('img');logo.src=S.logo(sport,code);logo.alt=photo;logo.loading='lazy';logo.onerror=()=>{logo.hidden=true};
 let details=E('div');details.append(E('strong',label),E('span',sport==='NBA'?'30 franchises · rosters & legends':'32 franchises · rosters & legends'));card.append(logo,details,E('span','↗'));left.append(card)}
let shortcuts=E('div','','fsMediaShortcuts');for(let [t,v] of [['Player Center','players'],['Power rankings','rankings'],['My Full Scope','my'],['Nick’s Corner','nick']])shortcuts.append(a(t,url(v)));left.append(shortcuts);
let title=E('div','','fsMediaNewsHead');title.append(E('strong','Headlines'),a('News & moves ↗',url('news')));let list=E('div','Checking the news feed…','fsMediaList');right.append(title,list);columns.append(left,right);panel.append(columns);arena.after(panel);
(async()=>{try{let rows=window.rotationDeskFeed?await window.rotationDeskFeed.news():await window.rotationDeskRead('scope_news',{});if(!Array.isArray(rows))throw Error();let valid=rows.filter(S.safeStory).sort((a,b)=>Date.parse(b.posted)-Date.parse(a.posted));let seen=new Set();valid=valid.filter(x=>{let n=S.norm(x.title);if(seen.has(n))return false;seen.add(n);return true});list.replaceChildren();for(let x of valid.slice(0,4)){let link=a('',x.link,'fsMediaStory');link.target='_blank';link.rel='noopener noreferrer';link.append(E('span',String(x.league).toUpperCase()+' · '+new Date(x.posted).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})),E('strong',x.title));list.append(link)}if(!valid.length)throw Error()}catch{list.replaceChildren(E('p','Headlines feed temporarily unavailable.'),a('Read Nick’s published coverage ↗','https://thefullscope.substack.com/archive'))}})();
})();
