;(()=>{
'use strict';
const el=(tag,s='',cl='')=>{const e=document.createElement(tag);e.textContent=s;if(cl)e.className=cl;return e};
const link=(s,v)=>{const a=el('a',s,'scopePlaybookLink');a.href='./playbook.html?view='+encodeURIComponent(v);return a};
const put=(parent,...nodes)=>{parent.append(...nodes.filter(Boolean));return parent};
const css=el('style');css.textContent=`
.scopePlaybookLink{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border:1px solid #54838e;border-radius:10px;background:#163749;color:#edfdff!important;font:750 14px/1.25 system-ui;padding:10px;text-decoration:none;white-space:normal;text-align:center;box-sizing:border-box}
.scopePlaybookLink:hover{background:#22645f}
.scopePlaybookMovie{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.scopePlaybookMovie a{flex:1 1 150px}.scopePlaybookNav{font-size:12px;min-height:34px;padding:5px 8px}
#home .scopeHubs{max-width:1332px;margin:14px auto 20px;color:#f5fbff}
#home .scopeHubGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
#home .scopeHubCard{--hub:#83f7e0;position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:18px;min-width:0;min-height:146px;padding:18px;text-align:left;border:1px solid var(--hub);border-radius:16px;background:linear-gradient(110deg,var(--panel),#0b1824e8 64%,#0a1526ab),var(--photo) center/cover,#102333;color:white;box-shadow:0 9px 22px #0004;cursor:pointer;font:inherit}
#home .scopeHubCard:after{content:"";position:absolute;inset:0 0 auto;width:100%;height:3px;background:var(--hub);z-index:-1;opacity:.85}
#home .scopeHubCard:hover,#home .scopeHubCard[aria-expanded=true]{background:linear-gradient(110deg,var(--panel),#183039db 69%,#19364d99),var(--photo) center/cover,#102333;box-shadow:0 0 0 1px var(--hub),0 0 22px #8bf4db19}
#home .scopeHubCard[data-hub=competition]{--hub:#ffb77e;--panel:#3b1c24;--photo:var(--realcourt)}
#home .scopeHubCard[data-hub=gm-universe]{--hub:#8efcee;--panel:#073742;--photo:var(--crowd)}
#home .scopeHubCard[data-hub=our-gm]{--hub:#80f2b1;--panel:#153d2e;--photo:var(--realball)}
#home .scopeHubCard[data-hub=community]{--hub:#d4a5ff;--panel:#35203e;--photo:var(--historic)}
#home .scopeHubMark{font:25px/1 system-ui;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;background:#0916229c;border:1px solid var(--hub);border-radius:11px}
#home .scopeHubCard strong{font:italic 950 clamp(18px,2.2vw,29px)/1.05 system-ui;letter-spacing:-.03em;display:block;overflow-wrap:anywhere}
#home .scopeHubCard small{font:650 13px/1.3 system-ui;display:block;color:#e5effb;margin-top:6px}
#home .scopeHubCard .scopeHubArrow{position:absolute;right:15px;top:17px;font:850 23px/1 system-ui;color:var(--hub)}
#home .scopeHubCard[aria-expanded=true] .scopeHubArrow{transform:rotate(90deg)}
#home .scopeHubPanel{margin:12px 0 0;padding:clamp(14px,2.2vw,24px);background:linear-gradient(130deg,#183040,#121e31 75%);border:1px solid #607f8f;border-radius:16px;min-width:0}
#home .scopeHubPanel[hidden],#home .nrShelf[hidden]{display:none!important}
#home .scopeHubPanelHead{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}
#home .scopeHubPanelHead h2{font:italic 950 clamp(23px,3vw,36px)/1.1 system-ui;color:#fff;margin:0;text-transform:none;letter-spacing:-.03em}
#home .scopeHubClose{border:1px solid #6d8797;border-radius:9px;background:#132737;color:#fff;padding:9px 13px;font:700 13px system-ui;min-height:44px;cursor:pointer}
#home .scopeHubGroup{margin:12px 0 0;min-width:0}
#home .scopeHubGroup h3{font:850 15px/1.2 system-ui;letter-spacing:.01em;color:#a6e9e5;margin:0 0 9px}
#home .scopeHubLinks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,174px),1fr));gap:8px}
#home .scopeHubLinks :is(button,a){box-sizing:border-box;min-width:0;min-height:49px;display:flex;align-items:center;justify-content:center;padding:10px 9px;border:1px solid #568194;border-radius:10px;color:#f1f8ff!important;background:#102b3d;font:750 14px/1.25 system-ui;cursor:pointer;text-align:center;text-decoration:none;white-space:normal;overflow-wrap:anywhere}
#home .scopeHubLinks :is(button,a):hover{background:#255061;border-color:#9dfce8}
#home .scopeHubPanel #scopeCompetition{background:transparent;border:0;box-shadow:none;padding:0;margin:0}
#home .scopeHubPanel .scLaunches{margin-top:0}
#home .scopeHubPanel .nrShelf{grid-template-columns:1fr;margin:10px 0}
#home .scopeHubPanel #fantasyLeagues{margin:0}
#home .scopeHubPanel .gm{margin:10px 0 0}
#home .scopeHubPanel .fsCorner{margin:10px 0}
#home .scopeHubPanel .scopeQuotes{margin:10px 0}
#home .scopeHubCard:focus-visible,#home .scopeHubClose:focus-visible,#home .scopeHubLinks :focus-visible{outline:3px solid #fff;outline-offset:3px}
@media(max-width:900px){#home .scopeHubGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}#home .scopeHubCard{min-height:125px;padding:14px;gap:12px}#home .scopeHubCard strong{font-size:clamp(17px,3vw,25px)}}
@media(max-width:390px){#home .scopeHubGrid{gap:7px}#home .scopeHubCard{padding:10px;min-height:123px;border-radius:12px;gap:9px}#home .scopeHubMark{width:35px;height:35px;font-size:21px}#home .scopeHubCard strong{font-size:clamp(15px,4.6vw,18px)}#home .scopeHubCard small{font-size:12px}#home .scopeHubCard .scopeHubArrow{right:10px;top:12px}#home .scopeHubPanel{padding:12px}#home .scopeHubLinks{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){#home .scopeHubCard{transition:none}}
`;document.head.append(css);

const home=document.querySelector('#home'),arena=home?.querySelector(':scope > .arena'),competition=home?.querySelector(':scope > #scopeCompetition'),nr=home?.querySelector(':scope > .nrShelf'),quotes=home?.querySelector(':scope > .scopeQuotes:not(.movieQuotes)'),fantasy=home?.querySelector('#fantasyLeagues'),gm=home?.querySelector(':scope > .gm');
const categories=[
 ['competition','🏆','Competition Center','Games & rankings'],
 ['gm-universe','🎮','GM Universe','Career & franchise modes'],
 ['our-gm','📊','Our GM','Fantasy leagues'],
 ['community','👥','Community','Members & challenges']
];
const featureGroups={
 competition:['Full Scope Tournament','Predict the Season','Start, Bench, Cut','Blind Player Rankings','$15 Dream Team','Survivor Challenge','Sports Connections','Featured Challenge'],
 'gm-universe':['Franchise Takeover','Historical Redraft','Trade Deadline Frenzy','Expansion Draft','Coaching Simulator','Greatest Team Ever','GM Report Card'],
 community:['Personalized News','Public Profiles','Friends & Challenges','Weekly Performance','Shareable Graphics','Referral Competition','Feedback & Bug Reports'],
 editorial:['Ask Nick','Agree or Disagree','Receipt Check','Reader Mailbag','The Rotation Awards','Interactive Magazine','Player of the Week'],
 cinema:['Guess the Movie','Movie Bracket Battles','Build Your Dream Cast','Movie Rankings','Oscar Predictor','Cinema Connections']
};
const featureList=['Historical Redraft','Start, Bench, Cut','Guess the Movie','Sports Connections','$15 Dream Team','Trade Deadline Frenzy','Blind Player Rankings'];
const featured=featureList[Math.floor(Date.parse(new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}))/86400000)%featureList.length];
const playLinks=(names)=>names.map(v=>link(v===featured?'Featured: '+v:v,v));
if(home&&arena&&competition&&nr&&fantasy&&!home.querySelector('#scopeHubs')){
 const hubs=el('section','','scopeHubs');hubs.id='scopeHubs';hubs.setAttribute('aria-label','The Full Scope platform');
 const cards=el('div','','scopeHubGrid'),panels={},buttons={};hubs.append(cards);
 let active='';
 function select(key,scroll=false,write=true){
  if(!panels[key])key='';
  active=key;
  for(const [id,p] of Object.entries(panels)){p.hidden=id!==key;buttons[id].setAttribute('aria-expanded',String(id===key))}
  if(write){const url=new URL(location.href);if(key)url.searchParams.set('hub',key);else url.searchParams.delete('hub');url.hash='home';history.replaceState(history.state,'',url)}
  if(scroll&&key){panels[key].scrollIntoView({block:'start',behavior:'instant'});panels[key].focus({preventScroll:true})}
 }
 for(const [key,icon,title,subtitle] of categories){
  const b=el('button','','scopeHubCard');b.type='button';b.id='hubCard-'+key;b.dataset.hub=key;b.setAttribute('aria-controls','hubPanel-'+key);b.setAttribute('aria-expanded','false');
  const mark=el('span',icon,'scopeHubMark'),arrow=el('span','›','scopeHubArrow');mark.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
  b.append(mark,arrow,put(el('span'),el('strong',title),el('small',subtitle)));b.onclick=()=>{if(active===key){select('');return}select(key);if(panels[key].getBoundingClientRect().top>innerHeight-180)panels[key].scrollIntoView({block:'start',behavior:'instant'})};
  cards.append(b);buttons[key]=b;
  const p=el('section','','scopeHubPanel');p.id='hubPanel-'+key;p.hidden=true;p.tabIndex=-1;p.setAttribute('aria-labelledby',b.id);
  const close=el('button','Close ×','scopeHubClose');close.type='button';close.setAttribute('aria-label','Close '+title);close.onclick=()=>{select('');b.scrollIntoView({block:'nearest',behavior:'instant'});b.focus({preventScroll:true})};
  p.append(put(el('div','','scopeHubPanelHead'),el('h2',title),close));panels[key]=p;hubs.append(p);
 }
 function group(panel,title,...items){if(!items.length)return;const g=el('section','','scopeHubGroup'),row=el('div','','scopeHubLinks');g.append(el('h3',title),put(row,...items));panel.append(g);return row}
 function shelf(panel,child){if(child)panel.append(put(el('div','','nrShelf'),child))}
 const games=panels.competition,universe=panels['gm-universe'],our=panels['our-gm'],community=panels.community;
 // Reuse original elements, including their handlers and data; retain an empty
 // hidden anchor for staff-published homepage banners that arrive asynchronously.
 const rebuild=nr.children[0],trivia=nr.children[1];
 nr.hidden=true;arena.after(nr);nr.after(hubs);
 const actions=[...competition.querySelectorAll('.scLaunches button')],take=(titles)=>titles.map(t=>actions.find(b=>b.textContent===t)).filter(Boolean);
 const gmActions=take(['GM Legacy Mode','Draft Stock Watch','GM War Room']),communityActions=take(['Weekly Fan Poll','Head-to-Head','My Dashboard','Nick’s Hot Takes']);
 const remaining=actions.filter(b=>!gmActions.includes(b)&&!communityActions.includes(b));
 competition.querySelector('.scHeading')?.remove();const oldGrid=competition.querySelector('.scLaunches');oldGrid.replaceChildren(...remaining);oldGrid.classList.add('scopeHubLinks');games.append(competition);
 group(games,'Fan arena',...playLinks(featureGroups.competition));
 shelf(games,trivia);if(quotes)games.append(quotes);
 const corner=home.querySelector('#nickCorner'),weekly=corner?.children[1];
 if(weekly)games.append(put(el('div','','fsCorner'),weekly));
 group(universe,'GM modes & draft stock',...gmActions);group(universe,'Franchise experiences',...playLinks(featureGroups['gm-universe']));
 shelf(universe,rebuild);
 if(gm){const title=gm.querySelector('h2');if(title)title.textContent='Draft & trade simulators';universe.append(gm)}
 our.append(fantasy);
 group(community,'Members & challenges',...communityActions,...playLinks(featureGroups.community));
 group(community,'The Rotation interactive',...playLinks(featureGroups.editorial));
 // Keep original fantasy shortcut usable when its destination panel is closed.
 const fantasyNav=home.querySelector('[data-fantasy]');if(fantasyNav){fantasyNav.href='./football.html?hub=our-gm#home';fantasyNav.textContent='Our GM';fantasyNav.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();select('our-gm',true)}}
 const competeNav=home.querySelector('.scopeTop .scNavEntry');if(competeNav){competeNav.setAttribute('aria-label','Open Competition Center');competeNav.onclick=()=>select('competition',true)}
 const homeNav=home.querySelector('.scopeTop a[href="#home"]:not([data-about])');if(homeNav){homeNav.href='./football.html#home';homeNav.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();select('');window.scrollTo(0,0)}}
 const request=new URLSearchParams(location.search).get('hub');if(panels[request])select(request,false,false);
}
const movies=home?.querySelector('#movieStrip');if(movies){
 const s=el('div','','scopePlaybookMovie');s.append(...playLinks(featureGroups.cinema));movies.append(s);
}
const n=home?.querySelector('.scopeTop nav')||home?.querySelector('.scopeTop [role=navigation]')||home?.querySelector('.scopeTop');if(n){let a=link('Playbook','Franchise Takeover');a.classList.add('scopePlaybookNav');n.append(a)}
const studio=document.querySelector('#scopeCompetitionStudio')||document.querySelector('.fsStudio .scopeQuotes');if(studio){let p=el('div','','scopePlaybookMovie');p.append(link('Open Full Scope Playbook','Franchise Takeover'));studio.after(p)}else{let t=document.querySelector('#sportSwitch');if(t)t.append(link('Playbook','Franchise Takeover'))}
})();
