/* Search, device-local favorites and non-destructive navigation across the Full Scope. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeNavigation=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const types=['Player','Team','Movie','Article','Game','Game & feature'];
const pages=new Set(['index.html','football.html','sports-center.html','sports-studio.html','scope-universe.html','features.html','playbook.html','stats.html','standings.html','draft-duel.html','support.html','fan-lab.html','gm-lab.html','movie-matchups.html','scope-passport.html','nick-debates.html','scope-account.html','scope-fan-competition.html','scope-notifications.html','scope-editorial-growth.html','start-here.html','daily-challenges.html','tutorials.html','scope-weekly-spotlight.html','scope-next-play.html','scope-fan-night.html','scope-arcade.html','fan-creator-studio.html','scope-coach-lab.html','scope-fan-polls.html','story-workshop.html','scope-fan-journal.html','sports-literacy-lab.html','scope-identity.html','film-craft-lab.html','scope-party.html','media-career-kit.html','sports-analytics-workshop.html','fan-research-desk.html','scope-game-day-trip.html','scope-discovery.html','scope-rule-decision.html','festival-curator-lab.html','scope-tactics.html','fan-venue-ops.html','scope-rec-league.html','production-utility-studio.html','fan-word-puzzle.html','scope-tv-companion.html','five-minute-arcade.html','sports-logic-arcade.html','scope-scorebook.html','sports-physics-lab.html','fan-illustration-studio.html','scope-collection-lab.html','sports-data-detective.html','scope-access-lab.html','scope-mini-games.html','cinema-interactive-workshop.html']);
const extra=[
['Daily Challenges','Today’s trivia, GM challenges, predictions and personal streaks','daily-challenges.html'],['Daily GM Lab','GM Lab daily strategy','gm-lab.html?view=daily'],['What If Lab','GM Lab hypothetical scenarios','gm-lab.html?view=whatif'],['Fan comparisons','Fan Lab player comparisons','fan-lab.html?view=compare'],['Fan predictions','Fan Lab local predictions','fan-lab.html?view=predict'],['Movie Matchups','Cinema bracket battles and rankings','movie-matchups.html'],['Fan Passport','Local progress and achievements','scope-passport.html'],['Nick’s Picks & Debates','Editorial debate','nick-debates.html'],["My Full Scope Account","Account setup and local preferences","scope-account.html"],["Verified Fan Competition","Verified Fan Competition","scope-fan-competition.html"],["Personalized Homepage","Personalized Homepage","football.html#home"],["Notification Center","Notification Center","scope-notifications.html"],["Nick’s Editorial Hub","Nick’s Editorial Hub","scope-editorial-growth.html"],["Start Here","Start Here","start-here.html"]
].map(([title,detail,href])=>({kind:'Game & feature',title,detail,href}));
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const knownHosts=new Set(['thefullscope.substack.com','endcredittakes.substack.com','movies.disney.com','www.20thcenturystudios.com','www.universalpictures.com','www.paramount.com','www.focusfeatures.com','www.lionsgate.com','www.rottentomatoes.com','static.rottentomatoes.com','www.universalpicturesathome.com']);
const params=new Set(['view','sport','league','hub','competition','play','fantasy','quotes','movies','gm','team','name','id','day','game','stat','daily','tool','category','mode']);
const base='https://scope.invalid/draft/';
function route(raw){
 if(typeof raw!=='string'||!raw||raw.length>500||/[\x00-\x20\\]/.test(raw)||raw.startsWith('//'))return null;
 let u;try{u=new URL(raw,base)}catch{return null}
 if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 if(u.origin!=='https://scope.invalid'){
  if(!knownHosts.has(u.hostname)||u.search||u.hash||!(['movies.disney.com','www.focusfeatures.com'].includes(u.hostname)?/^\/[a-z0-9-]+\/?$/i.test(u.pathname):u.hostname==='www.lionsgate.com'?u.pathname==='/':['www.rottentomatoes.com','static.rottentomatoes.com'].includes(u.hostname)?/^\/m\/[a-z0-9_-]+\/?$/i.test(u.pathname):/^\/(?:p\/[a-z0-9-]+|archive|subscribe|movies(?:\/[a-z0-9-]+)?\/?)$/i.test(u.pathname)))return null;
  return u.href;
 }
 const file=u.pathname.startsWith('/draft/')?(u.pathname.slice(7)||'index.html'):'';
 if(!pages.has(file)||[...u.searchParams.keys()].some(k=>!params.has(k))||u.hash&&!/^#[a-z0-9_-]{1,40}$/i.test(u.hash))return null;
 // Do not store arbitrary permission/token parameters or unbounded values.
 for(const [k,v] of u.searchParams){if(v.length>100||/[\x00-\x1f<>]/.test(v)||/(token|secret|password|recovery|private.?key)/i.test(k))return null;if(k==='daily'&&(v!=='1'||file!=='football.html'||!['NBA','NFL','Movies'].includes(u.searchParams.get('quotes'))||u.searchParams.getAll('daily').length!==1))return null;if(k==='game'&&file==='scope-arcade.html'){if(!['roster-relay','memory','draft-order','stat-sprint','film-lockbox'].includes(v))return null}else if(k==='game'&&file==='five-minute-arcade.html'){if(!['tiles','code','nonogram','sequence','maze'].includes(v))return null}else if(k==='game'&&file==='scope-mini-games.html'){if(!['basketball','formation'].includes(v))return null}else if(['game','id'].includes(k)&&!/^\d+$/.test(v))return null;if(k==='tool'&&! ({"story-workshop.html":["pitch","trailer","character","scene","review"],"scope-identity.html":["badge","jersey","sign","bracket"],"film-craft-lab.html":["frame","light","continuity","edit","production"],"scope-party.html":["quiz","pairs","tiers","score","words"],"media-career-kit.html":["portfolio","interview","pitch","calendar","media-kit"],"festival-curator-lab.html":["program","pairing","review","audience","conflicts"],"scope-tactics.html":["screen","spacing","zone","assignment"],"scope-rec-league.html":["fixtures","rotation","attendance","practice"],"production-utility-studio.html":["prompter","readtime","captions","chapters","thumbnail"],"scope-scorebook.html":["basketball","football","scouting","recap","calls"],"fan-illustration-studio.html":["card","comic","stickers","animation"],"scope-access-lab.html":["contrast","chart","alt","focus"],"cinema-interactive-workshop.html":["branch"]}[file]||[]).includes(v))return null;if(k==='category'&&(file!=='scope-fan-polls.html'||!['nba','nfl','movies'].includes(v)))return null;if(k==='mode'&&(!['scope-arcade.html','five-minute-arcade.html'].includes(file)||!['daily','practice'].includes(v)))return null}
 return './'+file+u.search+u.hash;
}
function item(x){
 if(!x||!types.includes(x.kind)||typeof x.title!=='string'||!x.title.trim()||x.title.length>180)return null;
 const href=route(x.href);if(!href)return null;
 return{kind:x.kind,title:x.title.trim(),detail:typeof x.detail==='string'?x.detail.slice(0,150):'',href};
}
function combine(...lists){
 const users=new Map();
 for(const x of lists.flat()) {const v=item(x);if(!v)continue;const key=v.kind+'|'+norm(v.title)+'|'+v.href;if(!users.has(key))users.set(key,v)}
 return [...users.values()];
}
function search(rows,q,kind='All',limit=26){
 const words=norm(q).split(' ').filter(Boolean);const score=x=>{const title=norm(x.title),all=title+' '+norm(x.detail)+' '+norm(x.kind);if(words.some(w=>!all.includes(w)))return -1;return title===words.join(' ')?100:title.startsWith(words.join(' '))?80:words.every(w=>title.includes(w))?60:20};
 return rows.filter(x=>kind==='All'||kind===x.kind).map(x=>[x,score(x)]).filter(x=>x[1]>=0).sort((a,b)=>b[1]-a[1]||a[0].title.localeCompare(b[0].title)).slice(0,limit).map(x=>x[0]);
}
function roster(data){
 const result=[];for(const league of ['NBA','NFL'])for(const [team,t] of Object.entries(data?.[league]?.teams||{})){if(!/^[A-Z0-9]{2,5}$/.test(team)||typeof t.name!=='string')continue;
 result.push({kind:'Team',title:t.name,detail:league+' · '+team,href:'sports-center.html?view=team&league='+league+'&team='+team});
 for(const p of (Array.isArray(t.roster)?t.roster:[])){if(typeof p.name!=='string')continue;result.push({kind:'Player',title:p.name,detail:league+' · '+team+' · '+(p.pos||''),href:'sports-center.html?view=player&league='+league+'&team='+team+'&name='+encodeURIComponent(p.name)+(/^\d+$/.test(p.id)?'&id='+p.id:'')})}
 }return result;
}
function movieReferences(data){return (Array.isArray(data?.movies)?data.movies:[]).filter(x=>Array.isArray(x)&&typeof x[1]==='string'&&typeof x[5]==='string').map(x=>({kind:'Movie',title:x[1],detail:'Film reference · '+String(x[2]||'')+' · '+String(x[3]||''),href:x[5]}))}
function catalog(rows){return(Array.isArray(rows)?rows:[]).map(x=>({kind:'Game & feature',title:x.name,detail:x.group,href:x.route}))}
function game(g){if(!g||!['NBA','NFL'].includes(g.s)||!/^\d+$/.test(g.id)||!['pre','in','post'].includes(g.phase)||!/^([A-Z0-9]{2,5})$/.test(g.a)||!/^([A-Z0-9]{2,5})$/.test(g.b)||!Number.isFinite(Date.parse(g.tip)))return null;const day=new Date(g.tip).toLocaleDateString('sv-SE',{timeZone:'America/New_York'});return {kind:'Game',title:g.a+' @ '+g.b,detail:g.s+' · '+day+' · '+(g.phase==='post'?'Final':g.phase==='in'?'Reported in progress':'Scheduled'),href:'sports-studio.html?view=prime&league='+g.s+'&day='+day+'&game='+g.id}}
const read=(storage,key)=>{try{return combine(JSON.parse(storage.getItem(key)||'[]')).slice(0,20)}catch{return[]}};
function save(storage,key,entries){const clean=combine(entries).slice(0,20);try{storage.setItem(key,JSON.stringify(clean));return true}catch{return false}}
function addRecent(storage,row){const v=item(row);return !!v&&save(storage,'scopeNavRecentV1',[v,...read(storage,'scopeNavRecentV1').filter(x=>x.href!==v.href)])}
function toggleFavorite(storage,row){const v=item(row);if(!v)return false;const current=read(storage,'scopeNavFavoriteV1'),exists=current.some(x=>x.href===v.href);return save(storage,'scopeNavFavoriteV1',exists?current.filter(x=>x.href!==v.href):[v,...current])}
return{types,pages,extra,route,item,combine,search,roster,movieReferences,catalog,game,read,save,addRecent,toggleFavorite};
});
