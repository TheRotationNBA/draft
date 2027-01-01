/* Device-local homepage selectors. No hidden activity logging or account credentials. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopePersonalHome=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const leagues=['NBA','NFL'],validId=x=>/^\d{1,12}$/.test(String(x)),validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const read=(storage,k,fallback)=>{try{return JSON.parse(storage.getItem(k)||'null')??fallback}catch{return fallback}};
function day(t=Date.now()){return new Date(t).toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}
function shift(d,n){if(!validDay(d))return null;let x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function teams(snapshot){return leagues.flatMap(league=>{const raw=snapshot?.leagues?.[league]?.teams;if(!Array.isArray(raw)||!Number.isFinite(Date.parse(snapshot?.asOf)))return[];return raw.filter(t=>t&&validId(t.id)&&/^[A-Z0-9]{2,4}$/.test(t.abbr)&&typeof t.name==='string'&&t.name.length>0&&t.name.length<100).map(t=>({league,id:String(t.id),abbr:t.abbr,name:t.name,key:league+':'+t.abbr}))})}
function followed(directory,prefs){const keys=new Set(Array.isArray(prefs?.teams)?prefs.teams:[]);return directory.filter(t=>keys.has(t.key))}
function news(rows,selected,prefs,S){if(!Array.isArray(rows)||!S?.safeStory||!S?.teamMatch||!S?.norm)return[];const pl=Array.isArray(prefs?.players)?prefs.players:[],seen=new Set();
return rows.filter(S.safeStory).sort((a,b)=>Date.parse(b.posted)-Date.parse(a.posted)).filter(x=>{const league=String(x.league).toUpperCase(),title=S.norm(x.title);let match=selected.some(t=>t.league===league&&S.teamMatch(x,t))||pl.some(p=>p.league===league&&typeof p.name==='string'&&S.norm(p.name).length>3&&(' '+title+' ').includes(' '+S.norm(p.name)+' '));if(!match||seen.has(x.link))return false;seen.add(x.link);return true}).slice(0,6)}
function upcoming(raw,league,directory,selected,from,to,now=Date.now()){
 if(!leagues.includes(league)||!validDay(from)||!validDay(to)||!Array.isArray(raw?.events))return[];
 const known=new Map(directory.filter(t=>t.league===league).map(t=>[t.id,t])),chosen=new Set(selected.filter(t=>t.league===league).map(t=>t.id)),seen=new Set(),out=[];
 for(const e of raw.events){const c=e.competitions?.[0],tip=c?.date||e.date,t=Date.parse(tip),state=c?.status?.type||e.status?.type,competitors=c?.competitors;
 if(!validId(e.id)||seen.has(String(e.id))||!Number.isFinite(t)||t<=now||state?.state!=='pre'||state?.completed===true||typeof state.name==='string'&&state.name!=='STATUS_SCHEDULED'||!Array.isArray(competitors)||competitors.length!==2)continue;
 const d=day(t),away=competitors.find(x=>x.homeAway==='away'),home=competitors.find(x=>x.homeAway==='home'),a=known.get(String(away?.team?.id)),b=known.get(String(home?.team?.id));if(d<from||d>to||!a||!b||a.id===b.id||!chosen.has(a.id)&&!chosen.has(b.id))continue;
 seen.add(String(e.id));out.push({league,id:String(e.id),tip,day:d,a:a.name,b:b.name});
 }
 return out.sort((a,b)=>Date.parse(a.tip)-Date.parse(b.tip)).slice(0,8);
}
function unfinished(storage,today=day()){
 if(!validDay(today))return[];const out=[];
 for(const l of leagues){const d=read(storage,'scopeUniverse:daily:'+l,{}),a=d?.[today];if(a&&typeof a==='object'&&!Array.isArray(a)){const n=Object.keys(a).length;if(n>0&&n<3)out.push({title:l+' Daily Passport',detail:n+' of 3 responses stored today',href:'scope-universe.html?view=daily&league='+l})}}
 const fan=read(storage,'scope.fanlab.predictions.v1',{}),p=Array.isArray(fan?.picks)?fan.picks:[],r=Array.isArray(fan?.results)?fan.results:[];
 for(const l of leagues){const status=new Map(r.filter(x=>x?.league===l&&validId(x.eventId)).map(x=>[String(x.eventId),x]));const needs=new Set(p.filter(x=>x?.league===l&&validId(x.eventId)&&Number.isFinite(x.start)&&x.start<=Date.now()).filter(x=>{const v=status.get(String(x.eventId));return !v||v.status==='pending'||v.status==='unverified'||(['correct','incorrect'].includes(v.status)&&!(v.verifiedFinal===true&&v.source==='ESPN scoreboard'))}).map(x=>String(x.eventId)));if(needs.size)out.push({title:l+' Fan Predictions',detail:needs.size+' saved '+(needs.size===1?'game needs':'games need')+' a result check',href:'fan-lab.html?view=predict&league='+l})}
 return out;
}
/* Layout controls never alter the existing follows, shortcuts or challenge records. */
const LAYOUT_KEY='scopePersonalHomeLayoutV1',CARD_ORDER=['teams','news','games','challenges','favorites','resume'],optional=CARD_ORDER.filter(k=>k!=='teams');
function normalizeLayout(raw){
 const v=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 return{filter:typeof v.filter==='string'&&/^(ALL|NBA|NFL|(?:NBA|NFL):[A-Z0-9]{2,4})$/.test(v.filter)?v.filter:'ALL',
 priority:optional.includes(v.priority)?v.priority:'balanced',hidden:[...new Set(Array.isArray(v.hidden)?v.hidden.filter(k=>optional.includes(k)):[])],
 compact:v.compact===true,days:v.days===3?3:7};
}
function readLayout(storage){return normalizeLayout(read(storage,LAYOUT_KEY,null))}
function saveLayout(storage,value){try{storage.setItem(LAYOUT_KEY,JSON.stringify(normalizeLayout(value)));return true}catch{return false}}
function resetLayout(storage){try{storage.removeItem(LAYOUT_KEY);return true}catch{return false}}
function cardOrder(layout){const v=normalizeLayout(layout),rest=CARD_ORDER.filter(k=>!v.hidden.includes(k));
 return v.priority!=='balanced'&&rest.includes(v.priority)?[v.priority,...rest.filter(k=>k!==v.priority)]:rest}
function focus(layout,selected,prefs){
 const v=normalizeLayout(layout),teams=Array.isArray(selected)?selected:[],players=Array.isArray(prefs?.players)?prefs.players:[];
 const filter=v.filter.includes(':')&&!teams.some(t=>t.key===v.filter)?'ALL':v.filter;
 const include=(l,abbr)=>filter==='ALL'||filter===l||filter===l+':'+abbr;
 return{filter,teams:teams.filter(t=>include(t.league,t.abbr)),prefs:{...prefs,players:players.filter(p=>include(p.league,p.team))}};
}
return{day,shift,teams,followed,news,upcoming,unfinished,LAYOUT_KEY,normalizeLayout,readLayout,saveLayout,resetLayout,cardOrder,focus};
});