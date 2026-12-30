/* Shared pure normalizers for Full Scope team, player and media views. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeSports=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const leagues=['NBA','NFL'],aliases={NBA:{GS:'GSW',NY:'NYK',NO:'NOP',SA:'SAS',UTAH:'UTA',WSH:'WAS',BRK:'BKN',PHO:'PHX',BK:'BKN'},NFL:{WAS:'WSH',LA:'LAR',JAC:'JAX',OAK:'LV',SD:'LAC',STL:'LAR'}};
const key=(l,a)=>{a=String(a||'').toUpperCase();return aliases[l]?.[a]||a};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
const validId=x=>/^\d{1,12}$/.test(String(x)),num=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
function recordPct(r){const v=String(r||'').split('-').map(Number);if(v.length<2||v.some(x=>!Number.isFinite(x)||x<0)||v.reduce((a,b)=>a+b,0)===0)return null;return(v[0]+(v[2]||0)/2)/v.reduce((a,b)=>a+b,0)}
const money=x=>num(x)===null?'Unavailable':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(x));
const path=l=>l==='NBA'?'basketball/nba':'football/nfl';
const espnTeamCode=(l,a)=>({GSW:'gs',NYK:'ny',NOP:'no',SAS:'sa',UTA:'utah',WAS:'wsh',WSH:'wsh',JAX:'jax',LAR:'lar'}[key(l,a)]||key(l,a).toLowerCase());
const site=l=>'https://site.api.espn.com/apis/site/v2/sports/'+path(l);
const logo=(l,a)=>'https://a.espncdn.com/i/teamlogos/'+l.toLowerCase()+'/500/scoreboard/'+espnTeamCode(l,a)+'.png';
function safePhoto(v){try{const u=new URL(String(v));return u.protocol==='https:'&&['a.espncdn.com','cdn.nba.com','a.espn.com','images.sidearmdev.com'].includes(u.hostname)?u.href:''}catch{return''}}
function safeStory(x){if(!x||!leagues.includes(String(x.league).toUpperCase())||typeof x.title!=='string'||!x.title.trim()||x.title.length>500||!Number.isFinite(Date.parse(x.posted)))return false;try{const u=new URL(x.link);return u.protocol==='https:'&&u.hostname==='news.google.com'&&u.pathname.startsWith('/rss/articles/')}catch{return false}}
function teamRows(l,data){if(!data?.teams)return[];return Object.entries(data.teams).filter(([a,t])=>/^[A-Z0-9]{2,4}$/.test(a)&&t?.name).map(([a,t])=>{const record=l==='NBA'?(Number.isFinite(t.w)&&Number.isFinite(t.l)?t.w+'-'+t.l:''):t.record;return{league:l,abbr:key(l,a),name:t.name,record:record||'Unavailable',group:t.conference||t.conf||'',pct:l==='NFL'?num(t.pct)??recordPct(record):recordPct(record),rank:num(t.rank),last:t.last||'',streak:t.streak||'',pointDiff:t.diff??null,space:num(t.space),date:data.date||'',color:/^[\da-f]{6}$/i.test(t.color||'')?'#'+t.color:''}})}
function directory(data,l){let arr=(data?.sports||[]).flatMap(s=>(s.leagues||[]).flatMap(x=>x.teams||[]));if(!arr.length)arr=data?.teams||[];return arr.map(x=>x.team||x).filter(x=>validId(x.id)&&x.abbreviation).map(x=>({id:String(x.id),abbr:key(l,x.abbreviation),name:x.displayName||x.name,logo:safePhoto(x.logos?.[0]?.href),color:/^[\da-f]{6}$/i.test(x.color||'')?'#'+x.color:''}))}
function standingsDirectory(data,l){const out=[];function walk(node){if(!node||typeof node!=='object')return;if(node.standings?.entries)for(const entry of node.standings.entries){let t=entry.team;if(validId(t?.id)&&t?.abbreviation)out.push({id:String(t.id),abbr:key(l,t.abbreviation),name:t.displayName||t.name,logo:safePhoto(t.logos?.[0]?.href),color:/^[\da-f]{6}$/i.test(t.color||'')?'#'+t.color:''})}for(const child of node.children||[])walk(child)}walk(data);return out}
function nbaSnapshot(html){const book=String(html).match(/\bbook=(\[\[.*?\]\])/s),faces=String(html).match(/const faceCodes=(\{[^\n]+\})/);if(!book)return[];const data=JSON.parse(book[1]),photos=faces?JSON.parse(faces[1]):{};return data.filter(a=>Array.isArray(a)&&a[0]&&a[1]).map(a=>{const code=photos[a[1]]||'';return {league:'NBA',team:key('NBA',a[0]),name:a[1],pos:a[2],jersey:a[3],salary:/^\d+$/.test(String(a[4]))?num(a[4]):null,contract:a.slice(4),photo:/^n\d+$/.test(code)?'https://cdn.nba.com/headshots/nba/latest/260x190/'+code.slice(1)+'.png':safePhoto(code),id:'',source:'NBA simulator contract snapshot'}})}
function nflSnapshot(data){return(data?.players||[]).filter(a=>Array.isArray(a)&&a[0]&&a[1]).map(a=>({league:'NFL',team:key('NFL',a[0]),name:a[1],pos:a[2],id:validId(a[3])?String(a[3]):'',age:num(a[4]),salary:num(a[5])>0?num(a[5]):null,photo:validId(a[3])?'https://a.espncdn.com/i/headshots/nfl/players/full/'+a[3]+'.png':'',end:num(a[9]),source:'NFL simulator snapshot'}))}
function fallbackNBA(data){return Object.entries(data?.NBA?.teams||{}).flatMap(([team,t])=>(t.roster||[]).map(p=>({league:'NBA',team:key('NBA',team),name:p.name,pos:p.pos,salary:num(p.hits?.[0]),contract:p.hits,photo:'',id:'',source:'Fixed Playbook contract snapshot'})))}
function liveRoster(data,l,abbr){const out=[],seen=new Set();function walk(a){if(!a||typeof a!=='object')return;if(Array.isArray(a)){a.forEach(walk);return}const x=a.athlete||a;if(validId(x.id)&&(x.fullName||x.displayName||x.firstName)&&!seen.has(String(x.id))){seen.add(String(x.id));const injury=x.injuries?.[0];out.push({league:l,team:key(l,abbr),id:String(x.id),name:x.displayName||x.fullName||[x.firstName,x.lastName].filter(Boolean).join(' '),pos:x.position?.abbreviation||x.position?.displayName||'—',jersey:x.jersey||'',age:num(x.age),height:x.displayHeight||'',weight:x.displayWeight||'',experience:x.experience?.years,photo:safePhoto(x.headshot?.href)||'https://a.espncdn.com/i/headshots/'+l.toLowerCase()+'/players/full/'+x.id+'.png',status:injury?.status||x.status?.type?.description||'',injury:injury?.type?.description||injury?.details?.type||'',source:'ESPN roster'})}
 else{if(a.items)walk(a.items);if(a.athletes)walk(a.athletes);if(a.players)walk(a.players)}}walk(data?.athletes||data?.team?.athletes||data?.roster||[]);return out}
/* Never let a roster reporting feed move a player or override a contract.
   Only enrich a unique, identity-compatible published member of the same team. */
function reconcileRoster(live,snap){
 const identity=x=>[x.league,key(x.league,x.team),norm(x.name)].join(':');
 const group=rows=>{const m=new Map();for(const p of rows){const k=identity(p);if(!m.has(k))m.set(k,[]);m.get(k).push(p)}return m};
 const incoming=group(live),published=group(snap),matched=new Set();
 const players=snap.map(s=>{
  const candidates=incoming.get(identity(s))||[];
  if(candidates.length!==1||published.get(identity(s))?.length!==1)return {...s,liveDetails:false};
  const p=candidates[0];
  if(validId(s.id)&&validId(p.id)&&String(s.id)!==String(p.id))return {...s,liveDetails:false};
  matched.add(p);
  return {...s,id:validId(p.id)?p.id:s.id,photo:p.photo||s.photo||'',pos:p.pos&&p.pos!=='—'?p.pos:s.pos,jersey:p.jersey!==''&&p.jersey!=null?p.jersey:s.jersey,age:p.age??s.age,height:p.height||s.height,weight:p.weight||s.weight,experience:p.experience??s.experience,status:p.status||'',injury:p.injury||'',liveDetails:true};
 });
 return {players,matched:matched.size,unmatched:live.filter(p=>!matched.has(p)).map(p=>p.name),retained:players.filter(p=>!p.liveDetails).length};
}
function matchRoster(live,snap){return reconcileRoster(live,snap).players}
function games(data,l){return(data?.events||[]).flatMap(ev=>{const c=ev.competitions?.[0],a=c?.competitors?.find(t=>t.homeAway==='away'),b=c?.competitors?.find(t=>t.homeAway==='home'),st=c?.status?.type||ev.status?.type;if(!validId(ev.id)||!a?.team||!b?.team)return[];const sc=t=>num(t.score?.value??t.score?.displayValue??t.score);return[{id:String(ev.id),s:l,tip:c.date||ev.date,phase:st?.completed?'post':st?.state||'pre',detail:st?.shortDetail||st?.description||'',a:key(l,a.team.abbreviation),b:key(l,b.team.abbreviation),sa:sc(a),sb:sc(b),aid:String(a.team.id||''),bid:String(b.team.id||'')}]}).filter(x=>Number.isFinite(Date.parse(x.tip)))}
function teamMatch(x,t){const title=norm(x.title);const name=norm(t.name).split(' '),nickname=name.at(-1);return title.includes(norm(t.name))||new RegExp('(?:^| )'+nickname+'(?: |$)').test(title)}
function rankTeams(rows){return rows.filter(t=>t.pct!==null&&Number.isFinite(t.pct)).sort((a,b)=>b.pct-a.pct||a.name.localeCompare(b.name))}
function forecast(rows,iterations=1200,seed=4711){const ranked=rankTeams(rows).slice(0,8);if(ranked.length<8)return[];let count=new Map(ranked.map(t=>[t.abbr,0])),r=seed>>>0;const random=()=>{r=(Math.imul(1664525,r)+1013904223)>>>0;return r/4294967296};const duel=(a,b)=>random()<Math.min(.85,Math.max(.15,.5+(a.pct-b.pct)*.72))?a:b;for(let i=0;i<iterations;i++){const win=duel(duel(duel(ranked[0],ranked[7]),duel(ranked[3],ranked[4])),duel(duel(ranked[1],ranked[6]),duel(ranked[2],ranked[5])));count.set(win.abbr,count.get(win.abbr)+1)}return ranked.map(t=>({...t,prob:count.get(t.abbr)/iterations})).sort((a,b)=>b.prob-a.prob)}
function prefs(storage){const defaults={teams:[],players:[],ranks:{},sport:'NBA'};try{const x=JSON.parse(storage.getItem('scopeSportsPrefs')||'null');if(x&&typeof x==='object'){defaults.teams=Array.isArray(x.teams)?x.teams.filter(v=>/^(NBA|NFL):[A-Z0-9]{2,4}$/.test(v)).slice(0,62):[];defaults.players=Array.isArray(x.players)?x.players.filter(v=>v&&leagues.includes(v.league)&&typeof v.name==='string'&&v.name.length<100&&/^[A-Z0-9]{2,4}$/.test(v.team)).slice(0,80):[];defaults.ranks=x.ranks&&typeof x.ranks==='object'?x.ranks:{};defaults.sport=leagues.includes(x.sport)?x.sport:'NBA'}}catch{}return defaults}
return {leagues,key,norm,validId,num,own,recordPct,money,site,espnTeamCode,logo,safePhoto,safeStory,teamRows,directory,standingsDirectory,nbaSnapshot,nflSnapshot,fallbackNBA,liveRoster,matchRoster,reconcileRoster,games,teamMatch,rankTeams,forecast,prefs}
});

