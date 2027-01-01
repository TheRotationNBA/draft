;(()=>{
'use strict';
const el=(tag,s='',cl='')=>{const e=document.createElement(tag);e.textContent=s;if(cl)e.className=cl;return e};
const link=(s,v)=>{const a=el('a',s,'scopePlaybookLink');a.href='./playbook.html?view='+encodeURIComponent(v);return a};
const put=(parent,...nodes)=>{parent.append(...nodes.filter(Boolean));return parent};
const css=el('style');css.textContent=`
.scopePlaybookLink{display:inline-flex;align-items:center;justify-content:center;min-height:44px;border:1px solid #54838e;border-radius:10px;background:#163749;color:#edfdff!important;font:750 14px/1.25 system-ui;padding:10px;text-decoration:none;white-space:normal;text-align:center;box-sizing:border-box}
.scopePlaybookLink:hover{background:#22645f}
.scopePlaybookMovie{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.scopePlaybookMovie a{flex:1 1 150px}.scopePlaybookNav{font-size:12px;min-height:34px;padding:5px 8px}
#home .scopeHubs{max-width:1332px;margin:14px auto 20px;color:#f5fbff;border:0;background:none;padding:0}
#home .scopeHubGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
#home .scopeHubCard{--hub:#83f7e0;position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:18px;min-width:0;min-height:146px;padding:18px;text-align:left;border:1px solid var(--hub);border-radius:16px;background:linear-gradient(110deg,var(--panel),#0b1824e8 64%,#0a1526ab),var(--photo) center/cover,#102333;color:white;box-shadow:0 9px 22px #0004;cursor:pointer;font:inherit;text-decoration:none;transition:transform .18s,border-color .18s,box-shadow .18s}
#home .scopeHubCard:after{content:"";position:absolute;inset:0 0 auto;width:100%;height:3px;background:var(--hub);z-index:-1;opacity:.85}
#home .scopeHubCard:hover,#home .scopeHubCard:focus-visible{background:linear-gradient(110deg,var(--panel),#183039db 69%,#19364d99),var(--photo) center/cover,#102333;box-shadow:0 0 0 1px var(--hub),0 0 22px #8bf4db19}
#home .scopeHubCard[data-hub=competition]{--hub:#ffb77e;--panel:#3b1c24;--photo:var(--realcourt)}
#home .scopeHubCard[data-hub=gm-universe]{--hub:#8efcee;--panel:#073742;--photo:var(--crowd)}
#home .scopeHubCard[data-hub=our-gm]{--hub:#80f2b1;--panel:#153d2e;--photo:var(--realball)}
#home .scopeHubCard[data-hub=community]{--hub:#d4a5ff;--panel:#35203e;--photo:var(--historic)}
#home .scopeHubMark{font:25px/1 system-ui;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;background:#0916229c;border:1px solid var(--hub);border-radius:11px}
#home .scopeHubCard strong{font:italic 950 clamp(18px,2.2vw,29px)/1.05 system-ui;letter-spacing:-.03em;display:block;overflow-wrap:anywhere}
#home .scopeHubCard small{font:650 13px/1.3 system-ui;display:block;color:#e5effb;margin-top:6px}
#home .scopeHubCard .scopeHubArrow{position:absolute;right:15px;top:17px;font:850 23px/1 system-ui;color:var(--hub)}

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
/* Distinct destinations share the original simulator and account engine. */
#home .scopeHubs[hidden],#home .scopeHubGrid[hidden],#home .scopeDestinationNav[hidden],#home .scopeDestinationHero[hidden],#home .scopeHomeOnly[hidden]{display:none!important}
#home.scopeDedicated > :not(.scopeTop):not(.scopeHubs):not(.bottom):not(.credits):not([data-scope-show]){display:none!important}
#home .scopeDestinationNav{display:flex;align-items:center;justify-content:flex-start;gap:7px;flex-wrap:wrap;margin:0 0 15px;padding:0;list-style:none}
#home nav.scopeDestinationNav a{display:inline-flex;flex-direction:row;align-items:center;justify-content:center;width:auto;aspect-ratio:auto;min-height:42px;padding:8px 13px;border:1px solid #496175;background:#102132;border-radius:8px;font:750 13px system-ui;color:#eaf6fa;letter-spacing:normal;text-shadow:none;white-space:nowrap}
#home nav.scopeDestinationNav a:after{content:none}
#home nav.scopeDestinationNav a[aria-current=page]{border-color:#84f8e5;background:#22474a;color:#b5ffef}
#home .scopeDestinationHero{--dest-accent:#84fae7;--dest-photo:var(--realcourt);position:relative;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:clamp(145px,17vw,225px);border:1px solid #688b9b;border-bottom:4px solid var(--dest-accent);border-radius:15px;padding:clamp(20px,3.5vw,42px);overflow:hidden;background:linear-gradient(100deg,#091728 8%,#10293be8 53%,#16203170),var(--dest-photo) center/cover,#0d2332;box-shadow:0 7px 25px #0004}
#home .scopeDestinationHero[data-hub=gm-universe]{--dest-photo:var(--crowd)}
#home .scopeDestinationHero[data-hub=competition]{--dest-accent:#ffb77e;--dest-photo:var(--realcourt)}
#home .scopeDestinationHero[data-hub=our-gm]{--dest-accent:#80f2b1;--dest-photo:var(--realball)}
#home .scopeDestinationHero[data-hub=community]{--dest-accent:#d4a5ff;--dest-photo:var(--historic)}
#home .scopeDestinationHero[data-hub=cinema]{--dest-accent:#ffb77e;background:linear-gradient(110deg,#291221,#76223c 78%,#41203d)}
#home .scopeDestinationHero h1{font:italic 950 clamp(28px,5vw,61px)/1.05 system-ui;letter-spacing:-.045em;margin:6px 0 10px;text-transform:none}
#home .scopeDestinationHero p{font-size:clamp(14px,1.6vw,18px);color:#e7f1f5;margin:0}
#home .scopeDestinationHero small{color:var(--dest-accent)}
#home .scopeDestinationHero img{width:clamp(88px,15vw,170px);max-height:155px;object-fit:contain;flex:none}
#home.scopeDedicated .scopeHubPanel{border:0;background:none;box-shadow:none;padding:0;margin:26px 0 30px}
#home.scopeDedicated .scopeHubGroup{margin:0 0 24px}
#home.scopeDedicated .scopeHubGroup h3{font:850 clamp(17px,2vw,22px)/1.2 system-ui;color:#a9f8ed;margin:0 0 12px}
#home.scopeDedicated .scopeHubLinks{gap:10px}
#home.scopeDedicated .scopeHubLinks :is(button,a){min-height:63px;border-color:#48697f;background:linear-gradient(130deg,#153448,#102133);border-radius:12px;padding:14px;box-shadow:0 5px 12px #0002}
#home.scopeDedicated .scopeHubLinks :is(button,a):hover{border-color:#91f9e6;background:#215a61}
#home .scopeQuickFeature{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:14px 16px;margin:15px 0;border:1px solid #577481;border-radius:12px;background:linear-gradient(115deg,#16394b,#20233b)}
#home .scopeQuickFeature strong{font:850 18px system-ui}
#home .scopeQuickFeature a,#home .scopeEditorialLink{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid #79c9c2;background:#174248;color:#e9fff9;font-weight:800;text-decoration:none}
#home .scopeQuickFeature a:hover,#home .scopeEditorialLink:hover{background:#235b63}
#home .scopeStats{border:1px solid #40586e;border-radius:13px;padding:14px 16px;margin:16px 0;background:linear-gradient(120deg,#102639,#102033)}
#home .scopeStatsHead{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
#home .scopeStatsHead h2{font:italic 900 20px/1.1 system-ui;margin:0}
#home .scopeStatsHead a{font:750 13px system-ui;color:#98f4e4}
#home .scopeStatsGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
#home .scopeStat{min-width:0;background:#091928;border-radius:9px;border:1px solid #324a5b;padding:10px}
#home .scopeStat small{display:block;letter-spacing:.09em;color:#a0eadd;margin-bottom:5px}
#home .scopeStat strong{font:800 14px/1.35 system-ui;overflow-wrap:anywhere;display:block}
#home .scopeStat em{font:850 20px/1.3 system-ui;color:#fff;display:block;letter-spacing:-.02em}
#home .scopeStat time{display:block;font-size:11px;color:#bec8d9;margin-top:3px}
#home .scopeStats p{color:#bdcddd;font-size:12px;margin:8px 0 0}
#home .scopeHubCard:hover{transform:translateY(-2px)}
@media(max-width:740px){#home .scopeStatsGrid{grid-template-columns:repeat(2,minmax(0,1fr))}#home .scopeDestinationNav{gap:5px;flex-wrap:wrap;padding:3px 2px 7px}#home nav.scopeDestinationNav a{flex:none;padding:8px 9px;font-size:12px}#home .scopeDestinationHero{min-height:130px;gap:8px;padding:16px}#home .scopeDestinationHero img{width:82px}#home .scopeQuickFeature{padding:12px}#home.scopeDedicated .scopeHubLinks :is(button,a){min-height:53px}}
@media(max-width:390px){#home .scopeStats{padding:12px 9px}#home .scopeStat{padding:9px 7px}#home .scopeDestinationHero img{width:64px}}
@media(prefers-reduced-motion:reduce){#home .scopeHubCard{transition:none;transform:none}}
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
 const cards=el('div','','scopeHubGrid'),panels={};
 const destinations=[...categories,['magazines','📚','The Rotation','Magazines, articles & interactive features'],['cinema','🎬','End Credit Takes','Movies, TV & cinema games'],['about','👤','Meet Nick Torrey','Creator of The Full Scope']];
 const path=key=>'./football.html'+(key?'?hub='+encodeURIComponent(key):'')+'#home';
 const pageLink=(name,key,cls='')=>{const a=el('a',name,cls);a.href=path(key);return a};
 const subnav=el('nav','','scopeDestinationNav');subnav.setAttribute('aria-label','Explore The Full Scope');const homeLink=pageLink('← Home','');homeLink.setAttribute('aria-label','Return to homepage');subnav.append(homeLink);
 for(const [key,,title] of destinations)subnav.append(pageLink(title,key));
 const hero=el('section','','scopeDestinationHero'),heroText=el('div'),heroTitle=el('h1'),heroDesc=el('p'),heroLogo=el('img');
 heroLogo.alt='';heroLogo.src='./fullscope-fiesta.svg';heroText.append(el('small','THE FULL SCOPE'),heroTitle,heroDesc);hero.append(heroText,heroLogo);
 hubs.append(subnav,hero,cards);
 const query=new URLSearchParams(location.search);
 const competitionDestination=['GM Legacy Mode','Draft Stock Watch','GM War Room'].includes(query.get('competition'))?'gm-universe':['Weekly Fan Poll','Head-to-Head','My Dashboard','Nick’s Hot Takes'].includes(query.get('competition'))?'community':'competition';
 const requested=query.get('hub')||(query.has('movies')||query.get('quotes')==='Movies'?'cinema':query.has('competition')?competitionDestination:['NBA','NFL'].includes(query.get('quotes'))?'competition':'');
 const active=destinations.some(d=>d[0]===requested)?requested:'';
 for(const [key,icon,title,subtitle] of categories){
  const b=pageLink('',key,'scopeHubCard');b.id='hubCard-'+key;b.dataset.hub=key;
  const mark=el('span',icon,'scopeHubMark'),arrow=el('span','›','scopeHubArrow');mark.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
  b.append(mark,arrow,put(el('span'),el('strong',title),el('small',subtitle)));cards.append(b);
  const panel=el('section','','scopeHubPanel');panel.id='hubPanel-'+key;panel.hidden=key!==active;panel.setAttribute('aria-label',title);panels[key]=panel;hubs.append(panel);
 }
 const cinema=el('section','','scopeHubPanel');cinema.id='hubPanel-cinema';cinema.hidden=active!=='cinema';cinema.setAttribute('aria-label','End Credit Takes games');hubs.append(cinema);panels.cinema=cinema;
 function group(panel,title,...items){if(!items.length)return;const g=el('section','','scopeHubGroup'),row=el('div','','scopeHubLinks');g.append(el('h3',title),put(row,...items));panel.append(g);return row}
 function shelf(panel,child){if(child)panel.append(put(el('div','','nrShelf'),child))}
 const games=panels.competition,universe=panels['gm-universe'],our=panels['our-gm'],community=panels.community;
 // Reuse original elements, including their handlers and data; retain an empty
 // hidden anchor for staff-published homepage banners that arrive asynchronously.
 const rebuild=nr.children[0],trivia=nr.children[1];
 nr.hidden=true;const wire=home.querySelector(':scope > .wire'),scores=home.querySelector(':scope > .fsScores');arena.after(...[wire,scores,nr,hubs].filter(Boolean));
 const actions=[...competition.querySelectorAll('.scLaunches button')],take=(titles)=>titles.map(t=>actions.find(b=>b.textContent===t)).filter(Boolean);
 const gmActions=take(['GM Legacy Mode','Draft Stock Watch','GM War Room']),communityActions=take(['Weekly Fan Poll','Head-to-Head','My Dashboard','Nick’s Hot Takes']);
 const remaining=actions.filter(b=>!gmActions.includes(b)&&!communityActions.includes(b));
 competition.querySelector('.scHeading')?.remove();const oldGrid=competition.querySelector('.scLaunches');oldGrid.replaceChildren(...remaining);oldGrid.classList.add('scopeHubLinks');games.append(competition);
 const duel=el('a','Private 1-v-1 Draft Duel');duel.href='./draft-duel.html';group(games,'Fan arena',duel,...playLinks(featureGroups.competition));
 const statDoor=el('a','NBA & NFL Stats Center');statDoor.href='./stats.html';group(games,'League analytics',statDoor);
 const releaseGame=el('a','Basketball Release');releaseGame.href='./scope-mini-games.html?game=basketball';const formationGame=el('a','Football Formation Logic Puzzle');formationGame.href='./scope-mini-games.html?game=formation';group(games,'Basketball & football games',releaseGame,formationGame);
 shelf(games,trivia);if(quotes)games.append(quotes);
 const corner=home.querySelector('#nickCorner'),weekly=corner?.children[1];
 if(weekly)games.append(put(el('div','','fsCorner'),weekly));
 group(universe,'GM modes & draft stock',...gmActions);group(universe,'Franchise experiences',...playLinks(featureGroups['gm-universe']));
 shelf(universe,rebuild);
 if(gm){const title=gm.querySelector('h2');if(title)title.textContent='Draft & trade simulators';universe.append(gm)}
 our.append(fantasy);
 group(community,'Members & challenges',...communityActions,...playLinks(featureGroups.community));
 const nbaRoom=el('a','NBA multiplayer draft room'),nflRoom=el('a','NFL multiplayer draft room');nbaRoom.href='./?sport=basketball&fantasy=1';nflRoom.href='./football.html?fantasy=1#draft';const duelRoom=el('a','Private 1-v-1 Draft Duel');duelRoom.href='./draft-duel.html';group(community,'Draft with friends',duelRoom,nbaRoom,nflRoom);
 group(community,'The Rotation interactive',...playLinks(featureGroups.editorial));
 // Keep all original content nodes and their event handlers; route cards are normal links.
 const movies=home.querySelector('#movieStrip');
 if(movies){
  cinema.append(movies);
  const external=el('a','Read Nick’s End Credit Takes on Substack ↗','scopeEditorialLink');
  external.href='https://endcredittakes.substack.com/';external.target='_blank';external.rel='noopener noreferrer';cinema.prepend(external);
  const ticket=home.querySelector('#endCredit');if(ticket)ticket.after(pageLink('Explore movie games & cinema challenges →','cinema','scopeEditorialLink'));
 }
 const fantasyNav=home.querySelector('[data-fantasy]');if(fantasyNav){fantasyNav.href=path('our-gm');fantasyNav.textContent='Our GM';fantasyNav.onclick=null}
 const competeNav=home.querySelector('.scopeTop .scNavEntry');if(competeNav)competeNav.replaceWith(pageLink('Compete','competition','scNavEntry'));
 const movieNav=home.querySelector('.scopeTop a[href*="movies=1"]');if(movieNav){movieNav.href=path('cinema');movieNav.onclick=null}
 const aboutNav=home.querySelector('[data-about]');if(aboutNav){aboutNav.href=path('about');aboutNav.onclick=null}
 for(const a of home.querySelectorAll('a[href="#home"]:not([data-about])'))a.href=path('');
 for(const a of home.querySelectorAll('a[href="#draft"]'))a.href='./football.html#draft';
 for(const a of home.querySelectorAll('a[href="#magazines"]'))a.href=path('magazines');
 const issue=home.querySelector('#magazines'),stories=home.querySelector('.stories')?.parentElement,author=home.querySelector('#scopeAuthor');
 if(issue){issue.append(pageLink('Explore The Rotation & interactive magazine →','magazines','scopeEditorialLink'))}
 if(active==='magazines'){
  issue?.setAttribute('data-scope-show','');
  stories?.setAttribute('data-scope-show','');
  const extras=el('section','','scopeHubPanel');
  group(extras,'Interactive magazine & reader features',...playLinks(featureGroups.editorial));
  hubs.append(extras);
 }
 if(active==='about')author?.setAttribute('data-scope-show','');
 if(active==='cinema'){
  // The original cinema invitation is clickable on the home page; the
  // destination header uses the same existing End Credit Takes artwork.
  heroLogo.src='./end-credit-takes.svg';
 }
 if(active){
  const desc=destinations.find(d=>d[0]===active);
  home.classList.add('scopeDedicated');home.dataset.scopePage=active;
  hero.dataset.hub=active;heroTitle.textContent=desc[2];heroDesc.textContent=desc[3];
  subnav.querySelectorAll('a').forEach(a=>{if(a.href===new URL(path(active),location.href).href)a.setAttribute('aria-current','page')});
  cards.hidden=true;subnav.hidden=false;hero.hidden=false;
  document.title=desc[2]+' | The Full Scope';
 }else{
  subnav.hidden=true;hero.hidden=true;cards.hidden=false;
 }
 // Feature exactly one quick challenge, not an extra wall of game buttons.
 const quick=el('section','','scopeQuickFeature scopeHomeOnly');quick.hidden=!!active;
 const daily=el('a','Play daily challenge →');daily.href='./football.html?hub=competition&competition=Daily%20Challenge#home';
 quick.append(put(el('div'),el('small','COMPETITION CENTER'),el('strong','Today’s challenge')),daily);
 hubs.after(quick);
 // Display dated, published league snapshots; never substitute fake/live stats.
 const stats=el('section','','scopeStats scopeHomeOnly');stats.hidden=!!active;stats.setAttribute('aria-label','League standings snapshot');
 const nbalink=el('a','NBA standings ↗');nbalink.href='./stats.html?league=NBA';
 const nfllink=el('a','NFL standings ↗');nfllink.href='./stats.html?league=NFL';
 const heading=put(el('div','','scopeStatsHead'),el('h2','Around the leagues'),put(el('div'),nbalink,document.createTextNode('  ·  '),nfllink));
 const table=el('div','','scopeStatsGrid'),note=el('p','Published team records · select a league for full standings.');
 stats.append(heading,table,note);quick.after(stats);
 function stat(label,teams,date,fallback){
  const cell=el('div','','scopeStat');cell.append(el('small',label));
  if(teams.length){
   const sameRecord=teams.every(t=>t.record===teams[0].record);if(sameRecord)cell.append(el('strong',teams.map(t=>t.name).join(' / ')),el('em',teams[0].record));else for(const team of teams)cell.append(el('strong',team.name),el('em',team.record));const t=el('time','As of '+date);t.dateTime=date;cell.append(t);
  }else{cell.append(el('strong','Records unavailable'),el('p',fallback))}
  table.append(cell);
 }
 function nbaTeams(data,conf){
  const a=Object.values(data?.teams||{}).filter(t=>t.conference===conf&&Number.isFinite(t.rank)&&Number.isInteger(t.w)&&Number.isInteger(t.l)&&typeof t.name==='string').sort((a,b)=>a.rank-b.rank);
  return a.slice(0,1).map(t=>({name:t.name,record:t.w+'–'+t.l}));
 }
 function nflTeams(data,conf){
  const a=Object.values(data?.teams||{}).filter(t=>t.conf===conf&&Number.isFinite(t.pct)&&typeof t.record==='string'&&typeof t.name==='string').sort((a,b)=>b.pct-a.pct||a.name.localeCompare(b.name));
  return a.filter(t=>t.pct===a[0]?.pct).map(t=>({name:t.name,record:t.record}));
 }
 const read=async file=>{try{const r=await fetch('./'+file,{cache:'no-cache',signal:AbortSignal.timeout(8000)});if(r.ok){const d=await r.json();if(/^\d{4}-\d{2}-\d{2}$/.test(d.date))return d}}catch{}return null};
 if(!active){
  table.append(el('p','Loading published team records…'));
  Promise.all([read('standings.json'),read('nfl-current.json')]).then(([nba,nfl])=>{
   table.replaceChildren();
   for(const c of ['East','West'])stat('NBA '+c,nbaTeams(nba,c),nba?.date,'See NBA standings.');
   for(const c of ['AFC','NFC'])stat('NFL '+c+' · top record',nflTeams(nfl,c),nfl?.date,'See NFL standings.');
  });
 }

}
const movies=home?.querySelector('#movieStrip');if(movies){
 const s=el('div','','scopePlaybookMovie');s.append(...playLinks(featureGroups.cinema));const story=el('a','Branching Movie Story Builder');story.href='./cinema-interactive-workshop.html?tool=branch';s.append(story);movies.append(s);
}
const n=home?.querySelector('.scopeTop nav')||home?.querySelector('.scopeTop [role=navigation]')||home?.querySelector('.scopeTop');if(n){let a=link('Playbook','Franchise Takeover');a.classList.add('scopePlaybookNav');n.append(a)}
const studio=document.querySelector('#scopeCompetitionStudio')||document.querySelector('.fsStudio .scopeQuotes');if(studio){let p=el('div','','scopePlaybookMovie');p.append(link('Open Full Scope Playbook','Franchise Takeover'));studio.after(p)}else{let t=document.querySelector('#sportSwitch');if(t)t.append(link('Playbook','Franchise Takeover'))}
})();
