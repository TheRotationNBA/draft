;(()=>{
'use strict';
const C=window.ScopeFanLab,S=window.ScopeSeason,$=q=>document.querySelector(q),Q=new URLSearchParams(location.search),root=$('#fl-content'),status=$('#fl-status'),KEY='scope.fanlab.predictions.v1';
let league=Q.get('league')==='NFL'?'NFL':'NBA',view=Q.get('view')==='predict'?'predict':'compare',snap=null,version=0,selected={},day=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'}),storageOK=true;
const empty=()=>({picks:[],forecasts:[],results:[]});
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(!v)return empty();return {picks:Array.isArray(v.picks)?v.picks.filter(x=>x&&typeof x==='object').slice(0,500):[],forecasts:Array.isArray(v.forecasts)?v.forecasts.filter(x=>x&&typeof x==='object').slice(0,100):[],results:Array.isArray(v.results)?v.results.filter(x=>x&&typeof x==='object').slice(0,500):[]}}catch{storageOK=false;return empty()}}
let data=read();
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));storageOK=true;return true}catch{storageOK=false;return false}}
const E=(tag,txt='',cls='')=>{const x=document.createElement(tag);if(txt!==''&&txt!=null)x.textContent=String(txt);if(cls)x.className=cls;return x},add=(e,...kids)=>{e.append(...kids);return e},P=(txt,cls='fl-muted')=>E('p',txt,cls),panel=(title,...kids)=>add(E('section','','fl-panel'),E('h2',title),...kids);
const fmt=v=>v==null?'Not available':Number(v).toLocaleString('en-US',{maximumFractionDigits:2});
const B=(t,fn)=>{let b=E('button',t);b.type='button';b.onclick=fn;return b};
const tab=(id,on,fn)=>{let b=$('#'+id);b.setAttribute('aria-pressed',String(on));b.onclick=fn};
function select(label,options,value,fn){const s=E('select');s.setAttribute('aria-label',label);for(const [v,t] of options)s.append(new Option(t,v));s.value=value;s.onchange=()=>fn(s.value);return add(E('label',label,'fl-control'),s)}
function setView(v,l){view=v;league=l;let p=new URLSearchParams({view,league});history.replaceState(null,'','?'+p);render()}
function profile(p){let pic=E('img');pic.src=S.headshot(league,p.id);pic.alt='';pic.loading='lazy';pic.onerror=()=>pic.remove();return add(E('div','','fl-person'),pic,add(E('div'),E('h3',p.name),P(p.position||'Position unavailable')))}
function bar(label,value,max){let el=add(E('div','','fl-bar'),E('span',label+': '+fmt(value)));if(value!==null&&Number.isFinite(value)&&max>0){const fill=E('div','','fl-fill');fill.style.width=Math.min(100,Math.max(0,value/max*100))+'%';const track=add(E('div','','fl-track'),fill);track.setAttribute('aria-hidden','true');el.append(track)}return el}
async function compare(token){
 const roster=C.snapshotPlayers(snap,league);if(roster.length<2){root.append(panel('Source unavailable',P('The published season snapshot is not available. No player metrics can be displayed.')));return}
 const cfg=selected[league]||(selected[league]={a:roster[0].id,b:roster[1].id});let a=roster.find(x=>x.id===cfg.a)||roster[0],b=roster.find(x=>x.id===cfg.b)||roster[1];
 const choices=roster.map(p=>[p.id,p.name+(p.position?' · '+p.position:'')]);
 root.append(panel('Choose two players',add(E('div','','fl-grid'),select('Player one',choices,a.id,v=>{cfg.a=v;render()}),select('Player two',choices,b.id,v=>{cfg.b=v;render()})),P('Available players are those listed in the published ESPN regular-season leader snapshot; it is not the full roster.')));
 if(a.id===b.id){root.append(panel('Choose a different player',P('Select two distinct players to compare.')));return}
 const season=snap.leagues[league],metrics=Object.keys(season.leaders),section=panel(S.label(league,season.year)+' season comparison',P('ESPN leader snapshot published '+new Date(snap.asOf).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET.'),add(E('div','','fl-grid'),profile(a),profile(b)));
 for(const key of metrics){const x=a.stats[key],y=b.stats[key];if(!x&&!y)continue;const max=Math.max(x?.value??0,y?.value??0);section.append(add(E('div','','fl-metric'),E('strong',S.categoryLabel(league,key)),add(E('div','','fl-bars'),bar(a.name+(x?.rank?' (#'+x.rank+')':''),x?.value??null,max),bar(b.name+(y?.rank?' (#'+y.rank+')':''),y?.value??null,max))))}
 section.append(P('A missing value means this player is not in the published leader list for that category; it does not mean zero.'));root.append(section);
 const careers=panel('Career by season',P('Retrieving verified career rows from ESPN…'));root.append(careers);
 const [ca,cb]=await Promise.all([S.career(league,a.id),S.career(league,b.id)]);if(token!==version)return;
 careers.replaceChildren(E('h2','Career by season'));
 if(!ca&&!cb){careers.append(P('Career feed unavailable. Dated leader snapshot remains above; no historical values are invented.'));return}
 const cats=new Map();for(const c of [...(ca?.categories||[]),...(cb?.categories||[])])if(c.rows?.length&&c.cols?.length&&!cats.has(c.name))cats.set(c.name,c.label);
 const options=[...cats.entries()];if(!options.length){careers.append(P('No compatible career statistics available.'));return}
 let cat=options[0][0],metric='';
 const chart=E('div'),controls=E('div','','fl-grid');careers.append(P('Career rows retrieved from ESPN '+new Date().toLocaleString('en-US',{timeZone:'America/New_York'})+' ET. Source labels are retained; not all players have every season or statistic.'),controls,chart);
 function draw(){const xa=ca?.categories?.find(c=>c.name===cat),xb=cb?.categories?.find(c=>c.name===cat),all=new Map();for(const c of [xa,xb])for(const col of c?.cols||[])if(C.careerSeries(c,col.key).length&&!all.has(col.key))all.set(col.key,col.name||col.label);
 const m=[...all];if(!m.length){chart.replaceChildren(P('No numerical career rows for this category.'));return}if(!all.has(metric))metric=m[0][0];
 controls.replaceChildren(select('Career category',options,cat,v=>{cat=v;metric='';draw()}),select('Statistic',m,metric,v=>{metric=v;draw()}));
 const sa=C.careerSeries(xa,metric),sb=C.careerSeries(xb,metric),max=Math.max(0,...sa.map(x=>x.value),...sb.map(x=>x.value));
 const series=(p,rows)=>add(E('div','','fl-series'),E('h3',p.name),...(rows.length?rows.map(r=>bar(r.label,r.value,max)):[P('No reported career rows for this statistic.')]));
 chart.replaceChildren(add(E('div','','fl-grid'),series(a,sa),series(b,sb)),P('Bars share one scale for the selected statistic; exact reported values are shown. Multiple source rows in a season remain separate rather than being summed.'))}
 draw();
}
function dayShift(v,n){const z=new Date(v+'T12:00:00Z');z.setUTCDate(z.getUTCDate()+n);return z.toISOString().slice(0,10)}
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'});
const base=l=>'https://site.api.espn.com/apis/site/v2/sports/'+(l==='NBA'?'basketball/nba':'football/nfl')+'/scoreboard';
async function schedule(l,d){const response=await fetch(base(l)+'?dates='+d.replace(/-/g,'')+'&limit=100',{credentials:'omit',signal:AbortSignal.timeout(15000),cache:'no-store'});if(!response.ok)throw Error('Scoreboard unavailable');return C.normalizeEvents(await response.json(),l,d)}
function predictionsPanel(container,events,token){
 container.replaceChildren(E('h2','Game predictions'),P('Only games listed as upcoming and scheduled in the future can be picked. Games close at listed tipoff/kickoff. This is a device clock and browser history, not a tamper-proof contest.'));
 if(!events.length){container.append(P('No matching ESPN events available on this date. Try another date.'));return}
 for(const event of events){let saved=data.picks.find(x=>x.league===league&&x.eventId===event.eventId);
 const host=E('article','','fl-game'),actions=E('div','','fl-actions');host.append(E('h3',event.teams.map(t=>t.name).join(' vs ')),P(new Date(event.start).toLocaleString('en-US',{timeZone:'America/New_York'})+' ET · '+(event.detail||event.status)),actions);
 if(saved)host.append(P('Saved choice: '+saved.team+' · '+new Date(saved.when).toLocaleString()));
 for(const team of event.teams){const button=B('Pick '+team.name,async()=>{if(token!==version)return;button.disabled=true;try{const live=(await schedule(league,day)).find(x=>x.eventId===event.eventId);if(token!==version)return;const pick=C.makePick(live,team.id);if(!pick){status.textContent='Game no longer available for predictions. No pick was saved.';return}if(data.picks.find(x=>x.league===pick.league&&x.eventId===pick.eventId)){status.textContent='Your first saved pick is locked on this device.';return}if(data.picks.length>=500){status.textContent='Device history is at its 500-pick limit.';return}data.picks.push(pick);const persisted=save();render();status.textContent=persisted?'Prediction saved on this browser.':'Browser storage unavailable; pick lasts only while this page is open.'}catch{status.textContent='Could not recheck the start time. No pick saved.'}finally{button.disabled=false}});button.disabled=!!saved||event.status!=='pre'||event.start<=Date.now();actions.append(button)}
 container.append(host)}
}
function outcomes(entries){const map=new Map(data.results.map(x=>[x.league+':'+x.eventId,x]));const states=entries.map(p=>C.resultStatus(map.get(p.league+':'+p.eventId)));return C.summarize(states)}
function weeklyPanel(){
 const rows=C.weeklyLeaderboard(data.picks,data.results,league);
 const panelEl=panel(league+' personal weekly accuracy leaderboard',P('Compare your own weeks (Monday–Sunday, Eastern Time). Only verified final-game win/loss picks qualify. Ranked by accuracy, then graded sample size, then most recent week. Unverified, void and pending picks never count.'));
 if(!rows.length){panelEl.append(P('No eligible weekly results yet. Save game predictions and verify the final scores to start your personal leaderboard.'));return panelEl}
 const table=E('table'),head=E('tr');for(const x of ['Rank','Week (ET)','Accuracy','Correct / graded','Pending / not graded'])head.append(E('th',x));table.append(add(E('thead'),head));const body=E('tbody');
 rows.forEach((r,i)=>body.append(add(E('tr'),E('td',i+1),E('td',r.start+' – '+r.end),E('td',r.accuracy.toFixed(1)+'%'),E('td',r.correct+' / '+r.graded),E('td',r.pending+' / '+(r.void+r.unverified)))));
 return add(panelEl,add(E('div','','fl-history'),add(table,body)),P('Small samples may create volatile rankings. This is local device history only, not a community leaderboard or cross-device contest.'));
}
function historyPanel(){
 const entries=data.picks.filter(p=>p.league===league),n=outcomes(entries),h=panel('Your device prediction record',P('Accuracy comes only from verified final games in this device history. Not a public ranking; other fans’ records are not collected.'));
 const tiles=E('div','','fl-results');for(const [k,v] of [['Accuracy',n.accuracy===null?'—':Math.round(n.accuracy)+'%'],['Correct',n.correct],['Incorrect',n.incorrect],['Pending',n.pending],['Void / unverified',n.void+n.unverified]])tiles.append(add(E('p'),E('strong',v),E('span',k)));h.append(tiles);
 const refresh=B('Verify saved game results',async()=>{const activeLeague=league,gen=version;refresh.disabled=true;const groups=[...new Set(entries.map(x=>x.day).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().reverse();let checked=0,failed=0;for(let i=0;i<groups.length;i+=3){if(gen!==version)return;await Promise.all(groups.slice(i,i+3).map(async d=>{try{const events=await schedule(activeLeague,d);const rows=entries.filter(p=>p.day===d);for(const p of rows){const event=events.find(e=>e.eventId===p.eventId);let state=C.settle(p,event);data.results=data.results.filter(r=>r.league!==p.league||r.eventId!==p.eventId);data.results.push({league:p.league,eventId:p.eventId,status:state,checked:new Date().toISOString(),source:'ESPN scoreboard',verifiedFinal:state==='correct'||state==='incorrect'});checked++}}catch{failed++}}))}const persisted=save();if(gen===version){render();status.textContent='Rechecked '+checked+' saved game predictions'+(failed?' · '+failed+' source dates unavailable':'')+(persisted?'.':' · browser storage unavailable.')}});
 h.append(add(E('div','','fl-actions'),refresh));refresh.disabled=entries.length===0;
 const table=E('table'),head=E('tr');for(const x of ['Date','Prediction','Result','Last checked'])head.append(E('th',x));table.append(add(E('thead'),head));const body=E('tbody');
 for(const p of [...entries].reverse()){let result=data.results.find(r=>r.league===p.league&&r.eventId===p.eventId);body.append(add(E('tr'),E('td',p.day),E('td',p.team),E('td',C.resultStatus(result)),E('td',result?.checked?new Date(result.checked).toLocaleDateString():'—')))}table.append(body);
 if(entries.length)h.append(add(E('div','','fl-history'),table));else h.append(P('No game predictions saved for this league yet.'));return h;
}
function forecastsPanel(){const s=snap?.leagues?.[league],r=C.snapshotPlayers(snap,league),season=s?.year||S.year(league);
 const p=panel('Award & playoff forecasts',P('Make a season MVP or championship forecast. These are personal notes, not scored contest entries. A final award or championship is not inferred from standings, so these remain ungraded until an authoritative result is available.'));
 if(!s||!r.length){p.append(P('Verified snapshot unavailable; no new candidates can be selected.'));return p}
 const choices={mvp:r.map(x=>[x.id,x.name]),champion:s.teams.map(t=>[String(t.id),t.name])};let kind='mvp',target=choices.mvp[0]?.[0],controls=E('div','','fl-grid');
 function draw(){controls.replaceChildren(select('Forecast type',[['mvp','Season MVP'],['champion','Playoff champion']],kind,v=>{kind=v;target=choices[kind][0]?.[0];draw()}),select('Your selection',choices[kind],target,v=>{target=v}))}
 draw();p.append(P('Candidate lists: ESPN snapshot '+snap.asOf.slice(0,10)+', '+S.label(league,season)+'. Players are limited to the snapshot’s leader identities.'),controls,B('Save forecast',()=>{const item=choices[kind].find(([id])=>id===target);if(!item)return;if(data.forecasts.length>=100){status.textContent='Device forecast history is full.';return}data.forecasts.push({league,season,kind,target,name:item[1],when:Date.now()});const persisted=save();render();status.textContent=persisted?'Personal forecast saved.':'Browser storage unavailable; forecast is temporary.'}));
 const list=data.forecasts.filter(x=>x.league===league).slice(-10).reverse();if(list.length){const ul=E('ul');for(const x of list)ul.append(E('li',S.label(league,x.season)+' '+(x.kind==='mvp'?'MVP':'Champion')+': '+x.name+' — ungraded personal forecast'));p.append(E('h3','Recent forecasts'),ul)}return p;
}
async function predict(token){
 const picker=E('input');picker.type='date';picker.value=day;picker.setAttribute('aria-label','Game date');picker.min=dayShift(today(),-30);picker.max=dayShift(today(),14);picker.onchange=()=>{if(/^\d{4}-\d{2}-\d{2}$/.test(picker.value)){day=picker.value;render()}};
 const datePanel=panel('Choose game date',add(E('div','','fl-actions'),B('Previous day',()=>{if(day>picker.min){day=dayShift(day,-1);render()}}),picker,B('Next day',()=>{if(day<picker.max){day=dayShift(day,1);render()}}),B('Today',()=>{day=today();render()})),P('Date uses Eastern Time. No monetary stakes, prizes or wagering.'));
 const games=panel('Game predictions',P('Checking ESPN schedule…'));root.append(datePanel,games,historyPanel(),weeklyPanel(),forecastsPanel());
 try{const events=await schedule(league,day);if(token===version)predictionsPanel(games,events,token)}catch{if(token===version)games.replaceChildren(E('h2','Game predictions'),P('ESPN schedule unavailable. No picks accepted until the source responds.'))}
}
async function render(){const token=++version;tab('fl-compare',view==='compare',()=>setView('compare',league));tab('fl-predict',view==='predict',()=>setView('predict',league));tab('fl-nba',league==='NBA',()=>setView(view,'NBA'));tab('fl-nfl',league==='NFL',()=>setView(view,'NFL'));root.replaceChildren();root.setAttribute('aria-busy','true');status.textContent=!storageOK?'Browser storage is unavailable or unreadable. Device history may be temporary.':'';
 try{if(view==='compare')await compare(token);else await predict(token)}catch{if(token===version)root.append(panel('Source or view unavailable',P('Try refreshing the page. No unverifiable statistics or outcomes have been substituted.')))}finally{if(token===version)root.setAttribute('aria-busy','false')}}
S.loadSnapshot().then(s=>{snap=s;render()}).catch(()=>render());
})();