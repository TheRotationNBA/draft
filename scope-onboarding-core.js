/* Optional fan preferences: explicit local-only selections using published roster names. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeOnboarding=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const PREF='scopeSportsPrefs',KEY='scopeFanInterestsV1',leagues=['NBA','NFL'];
const interests=[
 {id:'news',name:'Sports news & editorial',detail:'Reported headlines and Nick’s articles',href:'sports-center.html?view=news'},
 {id:'gameday',name:'Game day & statistics',detail:'Schedules, scores and league leaders',href:'sports-studio.html?view=prime'},
 {id:'draft',name:'Drafts & trades',detail:'NBA and NFL front-office simulators',href:'index.html?sport=basketball'},
 {id:'fantasy',name:'Fantasy & franchise',detail:'Manage your team in Our GM',href:'football.html?gm=1#home'},
 {id:'daily',name:'Daily games & trivia',detail:'Challenges, predictions and personal streaks',href:'daily-challenges.html'},
 {id:'compare',name:'Player analysis',detail:'Compare player seasons and career statistics',href:'fan-lab.html?view=compare'},
 {id:'movies',name:'Movies & End Credit Takes',detail:'Film matchups and movie commentary',href:'scope-universe.html?view=cinema'},
 {id:'gm',name:'GM strategy challenges',detail:'Daily GM puzzles and hypothetical scenarios',href:'gm-lab.html?view=daily'}
];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim(),teamOk=x=>typeof x==='string'&&/^(NBA|NFL):[A-Z0-9]{2,4}$/.test(x),codeOk=x=>typeof x==='string'&&/^[A-Z0-9]{2,4}$/.test(x);
const playerOk=x=>x&&leagues.includes(x.league)&&codeOk(x.team)&&typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<100&&!/[\x00-\x1f<>]/.test(x.name);
const playerKey=x=>playerOk(x)?x.league+':'+x.team+':'+norm(x.name):'';
function catalog(raw){
 if(raw?.version===undefined||typeof raw.snapshot!=='string'||raw.snapshot.length>300)return {teams:[],players:[],source:''};
 const teams=[],players=[],seen=new Set();for(const l of leagues)for(const [abbr,t] of Object.entries(raw?.[l]?.teams||{})){
 if(!codeOk(abbr)||typeof t?.name!=='string'||!t.name.trim()||t.name.length>=100)continue;
 teams.push({key:l+':'+abbr,league:l,abbr,name:t.name});
 if(!Array.isArray(t.roster))continue;for(const p of t.roster){const row={league:l,team:abbr,name:p?.name,id:/^\d{1,12}$/.test(String(p?.id))?String(p.id):'',pos:typeof p?.pos==='string'?p.pos.slice(0,15):''};const k=playerKey(row);if(!k||seen.has(k))continue;seen.add(k);players.push({...row,key:k})}
 }
 return {teams:teams.sort((a,b)=>a.league.localeCompare(b.league)||a.name.localeCompare(b.name)),players:players.sort((a,b)=>a.name.localeCompare(b.name)||a.league.localeCompare(b.league)||a.team.localeCompare(b.team)),source:raw.snapshot};
}
function readJSON(storage,key,defaultValue){const raw=storage.getItem(key);if(raw===null||raw===undefined)return{raw:null,value:defaultValue};try{return{raw,value:JSON.parse(raw)}}catch{throw Error('Existing device preferences could not be read safely. Nothing was changed.')}}
function normalizeInterests(v){const chosen=new Set(Array.isArray(v?.interests)?v.interests:[]);return{version:1,interests:interests.filter(i=>chosen.has(i.id)).map(i=>i.id),decision:['saved','skipped'].includes(v?.decision)?v.decision:''}}
function readInterests(storage){try{return normalizeInterests(readJSON(storage,KEY,{}).value)}catch{return normalizeInterests({})}}
function readPrefs(storage){
 const entry=readJSON(storage,PREF,{}),p=entry.value;
 if(!p||typeof p!=='object'||Array.isArray(p)||p.teams!==undefined&&!Array.isArray(p.teams)||p.players!==undefined&&!Array.isArray(p.players))throw Error('Existing sports preferences are not in the expected format. Review My HQ; nothing was changed.');
 return {...entry,value:p};
}
function chosen(storage){const p=readPrefs(storage).value,i=readJSON(storage,KEY,{});if(!i.value||typeof i.value!=='object'||Array.isArray(i.value))throw Error('Existing interest preferences could not be read safely. Nothing was changed.');
 return{teams:[...new Set((p.teams||[]).filter(teamOk))],players:[...new Set((p.players||[]).map(playerKey).filter(Boolean))],...normalizeInterests(i.value)};
}
const delta=(before,after)=>({add:[...after].filter(x=>!before.includes(x)),remove:before.filter(x=>!after.has(x))});
function plan(initial,current){return{teams:delta(initial.teams,current.teams),players:delta(initial.players,current.players),interests:delta(initial.interests,current.interests)}}
function apply(storage,changes,directory){
 const current=readPrefs(storage),int=readJSON(storage,KEY,{});if(!int.value||typeof int.value!=='object'||Array.isArray(int.value))throw Error('Existing interest preferences could not be read safely. Nothing was changed.');
 const p=current.value,teamsByKey=new Map((directory.teams||[]).map(x=>[x.key,x])),playersByKey=new Map((directory.players||[]).map(x=>[x.key,x])),allowed=new Set(interests.map(x=>x.id));
 const get=(k,op)=>Array.isArray(changes?.[k]?.[op])?changes[k][op]:[],bad=()=>{throw Error('Some selections are no longer available. Nothing was saved.')};
 // Remove only source-confirmed choices explicitly deselected; preserve unknown/older follows and other properties.
 for(const [k,known] of [['teams',teamsByKey],['players',playersByKey],['interests',allowed]])for(const op of ['add','remove'])if(get(k,op).some(x=>!known.has(x)))bad();
 let teamList=(p.teams||[]).filter(x=>!get('teams','remove').includes(x)),playerList=(p.players||[]).filter(x=>!get('players','remove').includes(playerKey(x)));
 for(const k of get('teams','add'))if(!teamList.includes(k))teamList.push(k);
 for(const k of get('players','add'))if(!playerList.some(x=>playerKey(x)===k)){const row=playersByKey.get(k);playerList.push({league:row.league,team:row.team,name:row.name,id:row.id})}
 if(teamList.length>62||playerList.length>80)throw Error('Choose at most 62 teams and 80 players. Existing choices were not changed.');
 let selected=normalizeInterests(int.value).interests.filter(x=>!get('interests','remove').includes(x));for(const k of get('interests','add'))if(!selected.includes(k))selected.push(k);
 const next={...p,teams:teamList,players:playerList},nextInterests=normalizeInterests({interests:selected,decision:'saved'});
 try{storage.setItem(PREF,JSON.stringify(next));storage.setItem(KEY,JSON.stringify(nextInterests))}catch{for(const [k,x] of [[PREF,current.raw],[KEY,int.raw]])try{x===null?storage.removeItem(k):storage.setItem(k,x)}catch{}throw Error('Device storage unavailable. Preferences were not saved.')}
 return chosen(storage);
}
function skip(storage){const p=readJSON(storage,KEY,{});if(!p.value||typeof p.value!=='object'||Array.isArray(p.value))throw Error('Existing interest preferences could not be read safely. Nothing was changed.');const old=normalizeInterests(p.value);if(old.decision==='saved')return old;const v={...old,decision:'skipped'};storage.setItem(KEY,JSON.stringify(v));return v}
function recommendations(storage){const ids=new Set(readInterests(storage).interests);return interests.filter(x=>ids.has(x.id))}
return{PREF,KEY,interests,playerKey,norm,catalog,readInterests,chosen,plan,apply,skip,recommendations};
});