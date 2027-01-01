/* Explicit device-only onboarding; no email, credential or cloud calls. */
;(()=>{
'use strict';
const C=window.ScopeOnboarding,root=document.getElementById('fan-onboarding'),host=document.getElementById('fan-onboarding-wizard'),start=document.getElementById('fan-onboarding-start'),summary=document.getElementById('fan-onboarding-summary');
if(!C||!root||!host||!start||!summary)return;
let storage;try{storage=window.localStorage}catch{storage={getItem:()=>{throw Error('Storage unavailable')}}}
const E=(tag,t='',cls='')=>{const x=document.createElement(tag);if(t)x.textContent=t;if(cls)x.className=cls;return x},add=(x,...ys)=>{x.append(...ys);return x},B=(t,fn,cls='')=>{const b=E('button',t,cls);b.type='button';b.onclick=fn;return b};
let initial=null,draft=null,directory=null,loading=null,step=0,league='ALL',search='',more=36,onlyTeams=false,opened=false,serial=0;
const names=['Favorite teams','Favorite players','Your interests','Review & save'];
function tell(t){summary.textContent=t}
function summaryText(){try{const v=C.chosen(storage);start.textContent=v.decision==='saved'?'Change fan preferences':'Choose teams, players & interests';tell(v.teams.length+' followed teams · '+v.players.length+' followed players · '+v.interests.length+' interests. '+(v.decision==='skipped'?'You skipped onboarding earlier; change anytime.':'Private to this device.'))}catch{tell('Device preferences could not be read safely. Nothing will be overwritten.')}}
function refreshOthers(){window.dispatchEvent(new Event('scopefanpreferenceschange'))}
async function source(){if(!loading)loading=fetch('./playbook-data.json',{credentials:'omit',signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(C.catalog).catch(()=>({teams:[],players:[],source:''}));return loading}
function close(){opened=false;serial++;host.hidden=true;start.setAttribute('aria-expanded','false');host.replaceChildren();start.focus()}
function go(n){step=n;league='ALL';search='';more=36;onlyTeams=false;render();host.querySelector('h3')?.focus({preventScroll:true})}
function status(){return add(E('div','','onb-counts'),E('span',draft.teams.size+' teams'),E('span',draft.players.size+' players'),E('span',draft.interests.size+' interests'))}
function toggle(list,key,button,count){const has=list.has(key);if(!has&&list===draft.players&&list.size>=80){tell('You can follow up to 80 players. Remove one to add another.');return}has?list.delete(key):list.add(key);button.setAttribute('aria-pressed',String(!has));button.classList.toggle('onb-selected',!has);count.replaceChildren(...status().children)}
function chip(title,detail,list,key,count){const button=B('',()=>toggle(list,key,button,count),'onb-choice');button.setAttribute('aria-pressed',String(list.has(key)));button.classList.toggle('onb-selected',list.has(key));button.append(E('strong',title),E('small',detail));return button}
function filters(target,draw,playerMode){const group=E('div','','onb-actions');group.setAttribute('role','group');group.setAttribute('aria-label','Filter by league');for(const v of ['ALL','NBA','NFL']){const btn=B(v==='ALL'?'All leagues':v,()=>{league=v;more=36;for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.league===v));draw()});btn.dataset.league=v;btn.setAttribute('aria-pressed',String(league===v));group.append(btn)}
 const input=E('input');input.type='search';input.placeholder=playerMode?'Search player, team or position':'Search team name';input.value=search;input.maxLength=100;input.setAttribute('aria-label',playerMode?'Search favorite players':'Search favorite teams');input.oninput=()=>{search=input.value;more=36;draw()};target.append(group,input);
 if(playerMode&&draft.teams.size){const box=E('input');box.type='checkbox';box.checked=onlyTeams;box.onchange=()=>{onlyTeams=box.checked;more=36;draw()};target.append(add(E('label','','onb-check'),box,E('span','Only show players on my chosen teams')))}
}
function match(s){return C.norm(s).includes(C.norm(search))}
function render(){
 if(!opened||!initial||!draft)return;
 const heading=E('h3',(step+1)+' / 4 · '+names[step]);heading.tabIndex=-1;
 const progress=E('div','','onb-progress');progress.setAttribute('aria-label','Step '+(step+1)+' of 4');for(let i=0;i<4;i++){const x=E('span');x.className=i<=step?'onb-done':'';progress.append(x)}
 const count=status(),content=E('div','','onb-content'),nav=E('div','','onb-actions onb-nav');
 const info=E('p',step===0?'Choose the NBA and NFL teams you want highlighted in your news and upcoming games. Existing saved choices stay selected.':step===1?'Choose players you want reported headlines about. The published roster snapshot may lag transactions; no live contract claims are made.':step===2?'Choose the experiences you want surfaced as shortcuts in your personalized homepage. Notifications and cloud saving remain separate.':'Review these totals, then explicitly save them on this device. Nothing is automatically sent to your account.','onb-note');
 if(step<=1){const filtersHost=E('div','','onb-filters'),rows=E('div','','onb-grid'),result=E('p','','onb-note');result.setAttribute('aria-live','polite');const moreHost=E('div');
 const draw=()=>{let values;if(step===0)values=directory?.teams?.filter(t=>(league==='ALL'||t.league===league)&&match(t.name+' '+t.abbr))||[];else values=directory?.players?.filter(t=>(league==='ALL'||t.league===league)&&(!onlyTeams||draft.teams.has(t.league+':'+t.team))&&match(t.name+' '+t.team+' '+t.pos+' '+(directory.teamNames?.get(t.league+':'+t.team)||'')))||[];
 const limited=values.slice(0,step===0?62:more);rows.replaceChildren(...limited.map(t=>step===0?chip(t.name,t.league,draft.teams,t.key,count):chip(t.name,t.league+' · '+t.team+(t.pos?' · '+t.pos:''),draft.players,t.key,count)));result.textContent=directory?.teams?.length?(values.length?limited.length+' of '+values.length+' matching entries':'No matching entries. Try another league or search.'):'Published roster directory unavailable. Existing choices are preserved; continue to interests or try again later.';moreHost.replaceChildren(...(limited.length<values.length?[B('Show more players',()=>{more+=36;draw()})]:[]));};
 filters(filtersHost,draw,step===1);content.append(filtersHost,result,rows,moreHost);draw();if(directory?.source)content.append(E('p','Source: '+directory.source,'onb-note'));
 }else if(step===2){content.append(add(E('div','','onb-grid'),...C.interests.map(t=>chip(t.name,t.detail,draft.interests,t.id,count))))}
 else{const teamMap=new Map((directory?.teams||[]).map(t=>[t.key,t.name])),playerMap=new Map((directory?.players||[]).map(t=>[t.key,t.name+' · '+t.league+' '+t.team])),interestMap=new Map(C.interests.map(t=>[t.id,t.name]));
 const items=(title,values,map)=>{const card=E('div','','onb-review');card.append(E('h4',title));const list=E('ul');for(const k of values)list.append(E('li',map.get(k)||'Earlier saved choice (kept unchanged)'));if(values.size)card.append(list);else card.append(E('p','None selected'));return card};
 content.append(items('Favorite teams',draft.teams,teamMap),items('Favorite players',draft.players,playerMap),items('Interests',draft.interests,interestMap));
 }
 if(step>0)nav.append(B('Back',()=>go(step-1)));
 if(step<3)nav.append(B('Next · '+names[step+1],()=>go(step+1),'onb-primary'));
 else nav.append(B('Save my fan preferences',()=>{try{const result=C.apply(storage,C.plan(initial,draft),directory||{teams:[],players:[]});close();summaryText();tell('Saved on this device: '+result.teams.length+' teams, '+result.players.length+' players and '+result.interests.length+' interests. Your homepage now uses these selections. Cloud remains unchanged.');refreshOthers()}catch(e){tell(e.message||'Preferences could not be saved.')}} ,'onb-primary'));
 nav.append(B('Skip setup',()=>{try{C.skip(storage);close();summaryText();tell('Setup skipped. Existing teams, players and interests are unchanged. You can choose them later.')}catch(e){tell(e.message||'Could not save the skip choice.')}}),B('Cancel without saving',()=>{close();summaryText()}));
 host.replaceChildren(heading,progress,info,count,content,nav);
}
async function open(fromSignup=false){
 if(opened)return;
 try{initial=C.chosen(storage)}catch(e){tell(e.message||'Device preferences unavailable.');return}
 draft={teams:new Set(initial.teams),players:new Set(initial.players),interests:new Set(initial.interests)};opened=true;step=0;league='ALL';search='';more=36;onlyTeams=false;host.hidden=false;start.setAttribute('aria-expanded','true');if(fromSignup)tell('While you check your email, set up your fan experience on this device. This does not confirm account creation.');if(!directory){host.replaceChildren(E('p','Loading the published team and player directory…'),B('Skip setup',()=>{try{C.skip(storage);close();summaryText()}catch(e){tell(e.message)}}),B('Cancel',()=>{close();summaryText()}));const ticket=++serial,loaded=await source();if(!opened||ticket!==serial)return;directory={...loaded,teamNames:new Map(loaded.teams.map(t=>[t.key,t.name]))}}
 render();host.querySelector('h3')?.focus({preventScroll:true});if(fromSignup)root.scrollIntoView({block:'start',behavior:'auto'});
}
 start.setAttribute('aria-controls','fan-onboarding-wizard');start.setAttribute('aria-expanded','false');start.onclick=()=>open();summaryText();
 window.addEventListener('scopeonboardingoffer',()=>open(true));
 window.addEventListener('storage',e=>{if(!opened&&[C.PREF,C.KEY].includes(e.key))summaryText()});
 if(location.hash==='#fan-onboarding')open();
})();