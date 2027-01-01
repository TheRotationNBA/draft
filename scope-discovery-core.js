
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeDiscovery=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const VIEWS=[['market-map','Market Pinpoint','Locate a franchise market on a real geographic map.'],['roster-path','Roster Link Lab','Trace club and position connections across a published roster snapshot.'],['film-path','Film Credit Paths','Explore chains between performers through documented shared film credits.'],['distance','Sports Distance Explorer','Compare straight-line market-to-market distance and build a theoretical multi-stop circuit.']];
const SPORTS=['NBA','NFL'],KEY='scope.discovery.v1',clean=x=>typeof x==='string'&&x.trim().length<=160?x.trim():'';
function day(ms=Date.now()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(ms),get=t=>p.find(x=>x.type===t).value;return get('year')+'-'+get('month')+'-'+get('day')}
function validDay(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return false;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s}
function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function coord(p){return p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180}
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,earth=6371.0088;
function distance(a,b){if(!coord(a)||!coord(b))return null;const dlat=rad(b.lat-a.lat),dlon=rad(b.lon-a.lon),v=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlon/2)**2;return earth*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,v))))}
function projection(p){return {x:24+(p.lon+126)*12,y:24+(50-p.lat)*14}}
function gcLine(a,b){if(!coord(a)||!coord(b))return [];const vector=p=>[Math.cos(rad(p.lat))*Math.cos(rad(p.lon)),Math.cos(rad(p.lat))*Math.sin(rad(p.lon)),Math.sin(rad(p.lat))],u=vector(a),v=vector(b),angle=distance(a,b)/earth;if(angle<1e-9)return [a,b];const sin=Math.sin(angle);if(Math.abs(sin)<1e-8)return [a,b];return Array.from({length:33},(_,i)=>{const t=i/32,w=u.map((x,j)=>(Math.sin((1-t)*angle)*x+Math.sin(t*angle)*v[j])/sin);return {lat:deg(Math.atan2(w[2],Math.hypot(w[0],w[1]))),lon:deg(Math.atan2(w[1],w[0]))}})}
function teams(data){return Array.isArray(data?.teams)?data.teams.filter(t=>t&&SPORTS.includes(t.sport)&&typeof t.id==='string'&&clean(t.name)&&coord(data.markets?.[t.market])):[]}
function round(data,sport,date,attempt=0){if(!SPORTS.includes(sport)||!validDay(date))return null;const league=teams(data).filter(t=>t.sport===sport),markets=[...new Set(league.map(x=>x.market))];if(markets.length<8)return null;
 const r=rng('scope-market-map-v1:'+sport+':'+date+':'+attempt),selected=shuffle(markets,r).slice(0,5),questions=selected.map(k=>{
  const team=shuffle(league.filter(t=>t.market===k),r)[0],choices=[k];for(const c of shuffle(markets.filter(x=>x!==k),r)){if(choices.every(x=>distance(data.markets[x],data.markets[c])>=380))choices.push(c);if(choices.length===4)break}
  return {team,answer:k,choices:shuffle(choices,r)}
 });return questions.every(x=>x.choices.length===4)?questions:null
}
function routeDistance(data,ids){if(!Array.isArray(ids)||ids.length<2||ids.length>4)return null;const by=new Map(teams(data).map(t=>[t.id,t])),selected=ids.map(k=>by.get(k));if(selected.some(t=>!t))return null;const legs=[];for(let i=1;i<selected.length;i++){const from=selected[i-1],to=selected[i],a=data.markets[from.market],b=data.markets[to.market];legs.push({from,to,km:distance(a,b),arc:gcLine(a,b)})}return {selected,legs,km:legs.reduce((n,x)=>n+x.km,0)}}
function graph(){return {nodes:new Map(),adj:new Map()}}
function node(g,id,meta){if(!g.nodes.has(id)){g.nodes.set(id,{id,...meta});g.adj.set(id,new Set())}return id}
function connect(g,a,b){if(!g.adj.has(a)||!g.adj.has(b)||a===b)return;g.adj.get(a).add(b);g.adj.get(b).add(a)}
function rosterGraph(data,sport){const g=graph();if(!SPORTS.includes(sport))return g;const rows=[],count=new Map();for(const [code,t] of Object.entries(data?.[sport]?.teams||{}))for(const p of Array.isArray(t?.roster)?t.roster:[]){
 const name=clean(p?.name),position=clean(p?.pos),team=clean(t.name);if(!name||!position||!team||position==='—')continue;const norm=name.toLowerCase();count.set(norm,(count.get(norm)||0)+1);rows.push({name,position,team,code,norm,source:link(t.link)})
 }
 for(const r of rows.filter(x=>count.get(x.norm)===1)){const player=node(g,'player:'+r.norm,{type:'player',name:r.name,team:r.team,position:r.position,source:r.source}),club=node(g,'team:'+r.code,{type:'team',name:r.team,source:r.source}),position=node(g,'position:'+r.position,{type:'position',name:r.position});connect(g,player,club);connect(g,player,position)}
 return g
}
function link(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function filmGraph(trivia,playbook){const g=graph(),films=new Map(),actors=new Map(),ref=new Map();
 if(!Array.isArray(trivia)||!Array.isArray(playbook?.movies))return g;
 for(const q of playbook.movies){const title=clean(q?.[1]),year=String(q?.[2]||''),source=link(q?.[5]);if(title&&/^\d{4}$/.test(year)&&source)ref.set(title+'|'+year,source)}
 function addFilm(key,t,year,kind,source,names){if(!films.has(key))films.set(key,{key,title:t,year,kind,source,names:new Set()});for(const n of names){const a=clean(n);if(a)films.get(key).names.add(a)}}
 for(const q of Array.isArray(trivia[0])?trivia[0]:[]){const m=String(q?.[0]||'').match(/^Which (\d{4}) film features both (.+?) and (.+)\?$/),title=clean(q?.[1]);if(!m||!title)continue;const source=ref.get(title+'|'+m[1]);if(source)addFilm('cast:'+title+'|'+m[1],title,Number(m[1]),'Referenced cast credit',source,[m[2],m[3]])}
 for(const q of Array.isArray(trivia[1])?trivia[1]:[]){const m=String(q?.[0]||'').match(/^Who earned a Best (?:Supporting )?(?:Actor|Actress) nomination for (.+) at the (\d{4}) Oscars\?$/),actor=clean(q?.[1]);if(!m||!actor)continue;const title=clean(m[1]),year=Number(m[2]);if(!title||year<1929||year>2100)continue;addFilm('award:'+title+'|'+year,title,year,'Academy acting nominations','https://www.oscars.org/oscars/ceremonies/'+year,[actor])}
 for(const f of films.values())if(f.names.size>=2){const k=node(g,'film:'+f.key,{type:'film',name:f.title,year:f.year,kind:f.kind,source:f.source});for(const actor of f.names){const a=node(g,'actor:'+actor,{type:'actor',name:actor});connect(g,a,k)}}
 return g
}
function shortest(g,start,end){if(!g.nodes.has(start)||!g.nodes.has(end))return null;if(start===end)return [g.nodes.get(start)];
 const queue=[start],prev=new Map([[start,null]]);for(let i=0;i<queue.length;i++){const v=queue[i];for(const n of g.adj.get(v)||[]){if(prev.has(n))continue;prev.set(n,v);if(n===end){const path=[];let at=end;while(at!==null){path.unshift(g.nodes.get(at));at=prev.get(at)}return path}queue.push(n)}}return null
}
function people(g,type){return [...g.nodes.values()].filter(x=>x.type===type).sort((a,b)=>a.name.localeCompare(b.name))}
function suggested(g,type,date,attempt=0){const p=people(g,type);if(p.length<2)return null;const r=rng('scope-link-example:'+type+':'+date+':'+attempt),chosen=shuffle(p,r);let fallback=null;for(let i=0;i<Math.min(16,chosen.length);i++)for(let j=i+1;j<Math.min(chosen.length,i+50);j++){const path=shortest(g,chosen[i].id,chosen[j].id);if(!path)continue;if(!fallback)fallback=[chosen[i].id,chosen[j].id];if(path.length>=5&&path.length<=9)return [chosen[i].id,chosen[j].id]}return fallback}
function read(store){try{const r=JSON.parse(store?.getItem(KEY)||'{}');return r&&typeof r==='object'&&!Array.isArray(r)?{map:Array.isArray(r.map)?r.map.filter(x=>x&&SPORTS.includes(x.sport)&&validDay(x.date)&&['daily','practice'].includes(x.mode)&&Number.isInteger(x.score)&&x.score>=0&&x.score<=5).slice(0,400):[],last:r.last&&typeof r.last==='object'?r.last:{}}:{map:[],last:{}}}catch{return{map:[],last:{}}}}
function save(store,state){try{store.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
function record(state,sport,date,mode,score){if(mode==='daily'&&state.map.some(x=>x.sport===sport&&x.date===date&&x.mode==='daily'))return false;state.map=[{sport,date,mode,score},...state.map].slice(0,400);return true}
return{VIEWS,SPORTS,KEY,day,validDay,rng,shuffle,distance,projection,gcLine,teams,round,routeDistance,rosterGraph,filmGraph,shortest,people,suggested,read,save,record};
});

