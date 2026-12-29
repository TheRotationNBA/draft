/* Live read-only analytics. No generated or fabricated league statistics. */
;(()=>{
'use strict';
const $=s=>document.querySelector(s),E=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text!==''&&text!=null)e.textContent=String(text);if(cls)e.className=cls;return e},put=(e,...items)=>{e.append(...items);return e};
const q=new URLSearchParams(location.search),views=['standings','season','leaders','schedule','compare'],leagues=['NBA','NFL'];
const Q=window.ScopeSeason;
let seasonMetrics={};
let league=leagues.includes(q.get('league'))?q.get('league'):'NBA',view=views.includes(q.get('view'))?q.get('view'):'standings',generation=0,cache=new Map(),chosen={},compare={},metric={},teamFilter='';
const root=$('#st-content'),now=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),shift=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
let day=shift(now(),-1);
const sport=l=>l==='NBA'?'basketball/nba':'football/nfl',base='https://site.api.espn.com/apis/',stamp=()=>new Date().toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET';
const validID=id=>/^\d+$/.test(String(id)),safeAbbr=x=>/^[A-Z0-9]{2,5}$/.test(String(x)),number=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x);
async function fetchJSON(url,ttl=120000,force=false){
 const old=cache.get(url);if(!force&&old&&Date.now()-old.at<ttl)return old.data;
 const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('ESPN feed unavailable');const data=await r.json();cache.set(url,{at:Date.now(),data});if(cache.size>150)cache.delete(cache.keys().next().value);return data;
}
const btn=(t,f,cls='')=>{let b=E('button',t,cls);b.type='button';b.onclick=f;return b};
const panel=(title,...kids)=>put(E('section','','st-panel'),E('h2',title),...kids);
const note=t=>E('p',t,'st-muted'),status=t=>E('p',t,'st-status');
function select(label,options,value,change){const s=E('select');s.setAttribute('aria-label',label);for(const a of options){const [v,t]=Array.isArray(a)?a:[a,a];s.add(new Option(t,v))}s.value=value;s.onchange=()=>change(s.value);return put(E('label',label),s)}
function img(url){let e=E('img');e.alt='';e.loading='lazy';e.src=url;e.onerror=()=>e.remove();return e}
function teamLogo(l,abbr){return img('https://a.espncdn.com/i/teamlogos/'+l.toLowerCase()+'/500/scoreboard/'+abbr.toLowerCase()+'.png')}
function teamName(t,l=league){return put(E('span','','st-team'),...(safeAbbr(t.abbr)?[teamLogo(l,t.abbr)]:[]),E('span',t.name))}
const table=(headers,rows,label)=>{let t=E('table','','st-table');t.setAttribute('aria-label',label);const h=E('tr');for(const x of headers)h.append(E('th',x));t.append(put(E('thead'),h));const body=E('tbody');for(const row of rows){const tr=E('tr');for(const x of row){const td=E('td');td.append(x instanceof Node?x:document.createTextNode(String(x??'—')));tr.append(td)}body.append(tr)}t.append(body);return put(E('div','','st-scroll'),t)};
const stat=(entry,...names)=>{for(const name of names){const x=entry.stats.find(s=>s.name===name||s.abbreviation===name);if(x)return x.displayValue??x.value??'—'}return '—'};
const numeric=(entry,...names)=>{for(const name of names){const x=entry.stats.find(s=>s.name===name||s.abbreviation===name);const n=number(x?.value??x?.displayValue);if(n!==null)return n}return null};
function parseStandings(data){
 const out=[],seen=new Set();
 function walk(node,parents=[]){const path=[...parents,node.name||node.abbreviation||''].filter(Boolean);for(const entry of node.standings?.entries||[]){const t=entry.team;if(!validID(t?.id)||seen.has(String(t.id))||!Array.isArray(entry.stats))continue;seen.add(String(t.id));out.push({id:String(t.id),abbr:String(t.abbreviation||'').toUpperCase(),name:t.displayName||t.name||t.abbreviation,group:path.at(-1)||'League standings',stats:entry.stats})}
 for(const c of node.children||[])walk(c,path)}
 walk(data);if(!out.length)throw Error('No standings reported');return out;
}
async function standingsData(l,force=false){return parseStandings(await fetchJSON(base+'v2/sports/'+sport(l)+'/standings',180000,force))}
function setURL(){const u=new URL(location.href);u.searchParams.set('league',league);u.searchParams.set('view',view);history.replaceState(null,'',u);for(const b of document.querySelectorAll('.st-tabs button[data-league],.st-tabs button[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.league===league||b.dataset.view===view));$('#st-source').href=view==='season'&&Q?Q.leagueSource(league):'https://www.espn.com/'+league.toLowerCase()+'/standings'}
function navigate(l,v){league=l;view=v;setURL();draw()}
for(const b of document.querySelectorAll('.st-tabs button'))b.onclick=()=>navigate(b.dataset.league||league,b.dataset.view||view)
const gameButton=(g)=>btn('Box score',()=>window.rotationShowBox?.(g),'st-logbtn');
const dropdown=(rows,label,value,fn)=>select(label,rows.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[t.id,t.name]),value,fn);
function mainStandings(rows,l){
 const groups=new Map();for(const t of rows){if(!groups.has(t.group))groups.set(t.group,[]);groups.get(t.group).push(t)}
 const search=E('input');search.type='search';search.placeholder='Search team';search.setAttribute('aria-label','Find a team');search.value=teamFilter;
 const grid=E('div','','st-grid'),control=put(E('div','','st-controls'),put(E('label','Find a team'),search),btn('Refresh standings',()=>draw(true)));
 const groupSort=g=>g.slice().sort((a,b)=>(numeric(a,'playoffSeed','rank','divisionRank')??999)-(numeric(b,'playoffSeed','rank','divisionRank')??999)||(numeric(b,'winPercent','PCT')??-1)-(numeric(a,'winPercent','PCT')??-1));
 const leaders=Array.from(groups.values()).map(g=>groupSort(g)[0]);
 function render(){grid.replaceChildren();for(const [name,group] of groups){const g=groupSort(group).filter(t=>(t.name+' '+t.abbr).toLowerCase().includes(teamFilter.toLowerCase()));if(!g.length)continue;
 const headers=l==='NBA'?['#','Team','W','L','PCT','GB','L10','STRK']:['#','Team','W','L','T','PCT','PF','PA','STRK'];
 const lines=g.map(t=>{let click=btn(t.name,()=>{chosen[l]=t.id;navigate(l,'schedule')},'st-logbtn');click.style.padding='4px';click.style.minHeight='34px';click.style.border='0';click.style.background='transparent';click.style.textAlign='left';const team=put(E('span','','st-team'),...(safeAbbr(t.abbr)?[teamLogo(l,t.abbr)]:[]),click);
 const a=[groupSort(group).indexOf(t)+1,team,stat(t,'wins','W'),stat(t,'losses','L')];
 return l==='NBA'?[...a,stat(t,'winPercent','PCT'),stat(t,'gamesBehind','GB'),stat(t,'lastTen','L10'),stat(t,'streak','STRK')]:[...a,stat(t,'ties','T'),stat(t,'winPercent','PCT'),stat(t,'pointsFor','PF'),stat(t,'pointsAgainst','PA'),stat(t,'streak','STRK')]});
 grid.append(panel(name,table(headers,lines,name)))}
 if(!grid.children.length)grid.append(status('No matching teams.'))}
 search.oninput=()=>{teamFilter=search.value;render()};render();
 root.replaceChildren(put(E('div','','st-highlight'),...leaders.map(t=>put(E('article','','st-card'),...(safeAbbr(t.abbr)?[teamLogo(l,t.abbr)]:[]),put(E('div'),E('small',t.group),E('b',t.name),E('strong',stat(t,'wins','W')+'–'+stat(t,'losses','L')))))),control,note('ESPN standings · checked '+stamp()+' · select a team for its game log.'),grid)
}
function compareTeams(rows,l){
 const p=compare[l]||[rows[0].id,rows[1]?.id||rows[0].id],a=rows.find(t=>t.id===p[0])||rows[0],b=rows.find(t=>t.id===p[1])||rows[1]||rows[0];compare[l]=[a.id,b.id];
 const controls=put(E('div','','st-controls'),dropdown(rows,'Team A',a.id,id=>{compare[l][0]=id;compareTeams(rows,l)}),dropdown(rows,'Team B',b.id,id=>{compare[l][1]=id;compareTeams(rows,l)}));
 const keys=[['Wins','wins','W'],['Losses','losses','L'],['Win percentage','winPercent','PCT'],['Points for','pointsFor','PF'],['Points against','pointsAgainst','PA'],['Point differential','pointDifferential','DIFF']];
 const card=panel('Compare '+a.abbr+' vs '+b.abbr,controls,put(E('div','','st-grid'),put(E('div','','st-card'),teamName(a,l)),put(E('div','','st-card'),teamName(b,l))));
 for(const [label,...k] of keys){const x=numeric(a,...k),y=numeric(b,...k);if(x===null&&y===null)continue;const max=Math.max(Math.abs(x||0),Math.abs(y||0),1),col=(v,t)=>{const fill=E('div','','st-fill');fill.style.width=v===null?'0%':100*Math.abs(v)/max+'%';return put(E('div'),E('b',t+' · '+(v===null?'—':v)),put(E('div','','st-meter'),fill))};card.append(put(E('div','','st-compare'),E('h3',label),put(E('div','','st-bars'),col(x,a.abbr),col(y,b.abbr))))}
 root.replaceChildren(card,note('Comparison uses only the latest reported ESPN standings values; bar lengths use magnitudes, with signed values shown. No predicted winner.'))
}
function parseGames(events,l){const out=[];for(const ev of events||[]){const c=ev.competitions?.[0],a=c?.competitors?.find(t=>t.homeAway==='away'),b=c?.competitors?.find(t=>t.homeAway==='home'),st=(c?.status||ev.status)?.type;if(!validID(ev.id)||!safeAbbr(a?.team?.abbreviation)||!safeAbbr(b?.team?.abbreviation))continue;const score=t=>t.score?.displayValue??t.score?.value??t.score??null;out.push({id:String(ev.id),s:l,tip:c.date||ev.date,phase:st?.completed?'post':st?.state,detail:st?.shortDetail||st?.description||'',a:a.team.abbreviation,b:b.team.abbreviation,sa:score(a),sb:score(b),aid:String(a.team.id),bid:String(b.team.id)})}return out}
const formatDate=d=>Number.isFinite(Date.parse(d))?new Date(d).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',weekday:'short'}):'—';
async function teamSchedule(rows,l,n){let t=rows.find(t=>t.id===chosen[l])||rows[0];chosen[l]=t.id;
 const controls=put(E('div','','st-controls'),dropdown(rows,'Team',t.id,id=>{chosen[l]=id;draw()}),btn('Refresh',()=>draw(true)));
 const p=panel('Team game log',controls,teamName(t,l),status('Loading schedule…'));root.replaceChildren(p);
 const data=await fetchJSON(base+'site/v2/sports/'+sport(l)+'/teams/'+t.id+'/schedule');if(n!==generation)return;
 const games=parseGames(data.events,l);const finals=games.filter(g=>g.phase==='post').sort((a,b)=>Date.parse(b.tip)-Date.parse(a.tip)),future=games.filter(g=>g.phase!=='post').sort((a,b)=>Date.parse(a.tip)-Date.parse(b.tip));
 function rowsFor(list){return list.map(g=>{const home=g.bid===t.id,own=number(home?g.sb:g.sa),opp=number(home?g.sa:g.sb);return [formatDate(g.tip), (home?'vs ':'at ')+(home?g.a:g.b),g.phase==='post'&&own!==null&&opp!==null?(own>opp?'W ':own<opp?'L ':'T ')+own+'–'+opp:g.detail||'Scheduled',g.phase==='pre'?'—':gameButton(g)]})}
 p.lastChild.remove();p.append(note('Schedule source: ESPN · '+games.length+' games reported'),E('h3','Completed games'),finals.length?table(['Date','Opponent','Result','Details'],rowsFor(finals),'Completed games'):status('No completed games reported'),E('h3','Upcoming and live'),future.length?table(['Date','Opponent','Status','Details'],rowsFor(future),'Upcoming and live games'):note('No upcoming games reported'))
}
const nbaMetrics=[['pts','Points'],['reb','Rebounds'],['ast','Assists'],['stl','Steals'],['blk','Blocks'],['3pm','Three-pointers made']];
const nflMetrics=[['passing:yds','Passing yards'],['passing:td','Passing TD'],['rushing:yds','Rushing yards'],['rushing:td','Rushing TD'],['receiving:yds','Receiving yards'],['receiving:rec','Receptions'],['receiving:td','Receiving TD'],['defensive:sacks','Sacks'],['interceptions:int','Interceptions']];
function athleteStats(summary,g,l){const out=[];for(const t of summary.boxscore?.players||[]){for(const category of t.statistics||[]){const labels=(category.labels||category.names||[]).map(x=>String(x).toLowerCase());const name=String(category.name||category.type||'').toLowerCase();for(const a of category.athletes||[]){const player=a.athlete;if(!validID(player?.id)||a.didNotPlay||!Array.isArray(a.stats))continue;
 const values={};labels.forEach((key,i)=>{let v=number(a.stats[i]);if(l==='NBA'&&key==='3pt'){const match=/^(\d+)-\d+$/.exec(a.stats[i]);if(match)values['3pm']=+match[1]}else if(v!==null)values[l==='NBA'?key:name+':'+key]=v});out.push({id:String(player.id),name:player.displayName||player.shortName||'Unknown',team:t.team?.abbreviation||'',game:g,values})}}}return out}
async function dailyLeaders(l,n,force=false){
 const metrics=l==='NBA'?nbaMetrics:nflMetrics;let m=metric[l]||metrics[0][0];const date=E('input');date.type='date';date.value=day;date.max=now();date.setAttribute('aria-label','Leaders game date');date.onchange=()=>{if(date.value&&date.value<=now()){day=date.value;draw()}};
 const body=E('div'),p=panel('Daily player leaders',put(E('div','','st-controls'),put(E('label','Game date (ET)'),date),btn('Yesterday',()=>{day=shift(now(),-1);draw()}),btn('Today',()=>{day=now();draw()}),select('Stat category',metrics,m,v=>{metric[l]=v;render()}),btn('Refresh',()=>draw(true))),body);root.replaceChildren(p);body.append(status('Loading completed/live game box scores…'));
 let items=[],done=0,skipped=0,complete=0;const data=await fetchJSON(base+'site/v2/sports/'+sport(l)+'/scoreboard?dates='+day.replaceAll('-','')+'&limit=100',60000,force);if(n!==generation)return;
 const games=parseGames(data.events,l).filter(g=>g.tip&&new Date(g.tip).toLocaleDateString('sv-SE',{timeZone:'America/New_York'})===day&&['in','post'].includes(g.phase));let cursor=0;
 function render(){if(n!==generation)return;const key=metric[l]||m;const label=metrics.find(x=>x[0]===key)[1];const map=new Map();for(const a of items){const v=a.values[key];if(v===undefined)continue;const k=a.id+'|'+a.game.id;const old=map.get(k);if(!old||v>old.value)map.set(k,{...a,value:v})}const ranked=[...map.values()].sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name)).slice(0,20);
 body.replaceChildren(note(day+' ET · '+done+'/'+games.length+' finished/live box scores loaded'+(skipped?' · '+skipped+' unavailable':'')+' · '+complete+' final · live stats provisional.'));
 if(ranked.length){const top=E('div','','st-highlight');for(const a of ranked.slice(0,3))top.append(put(E('article','','st-card'),img('https://a.espncdn.com/i/headshots/'+l.toLowerCase()+'/players/full/'+a.id+'.png'),put(E('div'),E('small',a.team+' · '+label),E('b',a.name),E('strong',a.value))));body.append(top,table(['#','Player','Team',label,'Game'],ranked.map((a,i)=>[i+1,a.name,a.team,a.value,gameButton(a.game)]),'Top 20 '+label))}
 else body.append(status(cursor<games.length?'Checking remaining games…':games.length?'No figures reported in this category.':'No completed or in-progress games reported for this date.'))}
 async function worker(){while(n===generation&&cursor<games.length){const g=games[cursor++];try{const z=await fetchJSON(base+'site/v2/sports/'+sport(l)+'/summary?event='+g.id,g.phase==='post'?1800000:60000,force);const rows=athleteStats(z,g,l);if(!rows.length)throw Error();items.push(...rows);done++;if(g.phase==='post')complete++}catch{skipped++}render()}}
 await Promise.all(Array.from({length:Math.min(4,games.length)},worker));render();
}
async function seasonLeaders(l,n,force=false){if(!Q)throw Error('Season statistics module unavailable');const options=Q.statLabel[l].map(x=>[x[0],x[1]]),requested=new URLSearchParams(location.search).get('stat'),chosen=seasonMetrics[l]||options.find(x=>x[0]===requested)?.[0]||options[0][0],body=E('div'),p=panel('Season player leaders',put(E('div','','st-controls'),select('Season stat category',options,chosen,v=>{seasonMetrics[l]=v;let u=new URL(location.href);u.searchParams.set('stat',v);history.replaceState(null,'',u);draw()}),btn('Refresh',()=>draw(true))),body);root.replaceChildren(p);body.dataset.seasonState='loading';body.append(status('Loading regular-season leaders…'));function render(result){if(n!==generation)return;if(!result){body.replaceChildren(status('Season leaders unavailable.'),put(E('p','','st-muted'),document.createTextNode('Use the ESPN stats source below.')));return}body.dataset.seasonSource=result.source;const rows=result.groups[chosen]||[],date=Number.isFinite(Date.parse(result.checked))?new Date(result.checked).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'}):'Date unavailable',metricName=Q.categoryLabel(l,chosen);body.replaceChildren(note(result.season+' regular season · '+(result.source==='live'?'ESPN source retrieved ':'Published ESPN snapshot · captured ')+date+' · Reported leaderboard order.'));if(!rows.length){body.append(status('No players reported for this category.'));return}const playerLink=a=>{let link=E('a',a.name,'st-season-player');link.href=a.team?'./sports-center.html?'+new URLSearchParams({view:'player',league:l,team:a.team,name:a.name,id:a.id}):'https://www.espn.com/'+l.toLowerCase()+'/player/stats/_/id/'+a.id;return link};const teamLink=a=>{if(!a.team)return E('span','—');let link=E('a',a.team);link.href='./sports-center.html?'+new URLSearchParams({view:'team',league:l,team:a.team});return put(E('span','','st-team'),teamLogo(l,a.team==='SAS'?'SA':a.team==='GSW'?'GS':a.team==='NYK'?'NY':a.team==='NOP'?'NO':a.team==='UTA'?'UTAH':a.team==='WAS'?'WSH':a.team),link)};let top=E('div','','st-highlight');for(const a of rows.slice(0,3))top.append(put(E('article','','st-card st-season-card'),img(a.photo),put(E('div'),E('small','#'+a.rank+' · '+(a.team||'—')+' · '+metricName),playerLink(a),E('strong',Q.valFormat(a.value)))));body.append(top,table(['Rank','Player','Team',metricName],rows.map(a=>[a.rank,playerLink(a),teamLink(a),Q.valFormat(a.value)]),'Season '+metricName))}let snap=await Q.loadSnapshot();if(snap)render(Q.snapshotLeaders(snap,l,[chosen],20));let result=await Q.leagueLeaders(l,[chosen],20,force);if(result)render(result);else if(!snap)render(null);if(n===generation)body.dataset.seasonState='ready'}
async function draw(force=false){const n=++generation,l=league,v=view;root.replaceChildren(status('Loading ESPN data…'));try{if(v==='leaders'){await dailyLeaders(l,n,force);return}if(v==='season'){await seasonLeaders(l,n,force);return}const rows=await standingsData(l,force);if(n!==generation)return;if(v==='standings')mainStandings(rows,l);else if(v==='compare')compareTeams(rows,l);else await teamSchedule(rows,l,n)}catch(e){if(n===generation)root.replaceChildren(panel('Data temporarily unavailable',status(e.message||'No data returned'),btn('Try again',()=>draw(true)),note('Use the ESPN source link below if the feed is unavailable.')))}}
setURL();draw()
})();

