/* Public-only, network-first recovery. No account, member, or API data is cached. */
const home=new URL('./',self.registration.scope);
const shellCache='rotation-public-shell-v7',assetCache='rotation-public-assets-v7';
const core=['','football.html','rotation.webmanifest','standings.html','standings.json','carson.json','support.html'];
const documents=new Set(['','index.html','football.html','standings.html','support.html','features.html','sports-center.html','sports-studio.html','scope-universe.html','stats.html','playbook.html','draft-duel.html','gm-lab.html','fan-lab.html','movie-matchups.html','scope-passport.html','nick-debates.html','start-here.html','scope-editorial-growth.html','daily-challenges.html','tutorials.html','scope-weekly-spotlight.html','scope-next-play.html','scope-fan-night.html','scope-arcade.html','fan-creator-studio.html','scope-coach-lab.html','scope-fan-polls.html','story-workshop.html','scope-fan-journal.html','sports-literacy-lab.html','scope-identity.html','film-craft-lab.html','scope-party.html','media-career-kit.html','sports-analytics-workshop.html','fan-research-desk.html','scope-game-day-trip.html','scope-discovery.html','scope-rule-decision.html','festival-curator-lab.html','scope-tactics.html','fan-venue-ops.html','scope-rec-league.html','production-utility-studio.html','fan-word-puzzle.html','scope-tv-companion.html','five-minute-arcade.html','sports-logic-arcade.html','scope-scorebook.html','sports-physics-lab.html','fan-illustration-studio.html','scope-collection-lab.html','sports-data-detective.html','scope-access-lab.html','scope-mini-games.html','cinema-interactive-workshop.html']);
const snapshots=new Set(['standings.json','carson.json','nfl-current.json','sports-season-snapshot.json','draft-stock-base.json','playbook-data.json','rotation.webmanifest','scope-discovery-data.json']);
const staticFiles=new Set([
 'entry.js','offline-support.js','rotation.svg','full-scope.svg','fullscope-fiesta.svg','rotation-teaser.svg','end-credit-takes.svg',
 'scope-palette.css','sports.css','sports-desk.css','sports-center.css','sports-hq-extra.css','sports-hq-polish.css','sports-studio.css','scope-universe.css','stats-center.css','feature-visuals.css','legend-cards.css','sports-editorial.css','playbook.css','draft-duel.css',
 'sports-box.js','desk-api.js','sports-desk.js','profiles.js','nick-articles.js','clubhouse.js','competition-core.js','scope-competition.js','playbook-mount.js','feature-catalog.js','feature-visuals.js','legend-cards.js','sports-center-core.js','sports-season.js','sports-editorial.js','sports-legends.js','sports-franchise-history.js','sports-experience-core.js','sports-experience.js','sports-hq-core.js','sports-hq-sync.js','sports-hq-extra.js','sports-center.js','scope-display-name.js','sports-studio-core.js','sports-dynasty-core.js','sports-studio.js','scope-universe.js','scope-universe-data.js','scope-universe-core.js','scope-universe-sync.js','scope-cinema-releases.js','stats-center.js','feature-guide.js','playbook-core.js','nba-expansion-core.js','playbook.js','draft-duel.js','fantasy-feed.js','fantasy.js','gm-lab-core.js','gm-lab.js','fan-lab-core.js','fan-lab.js','fan-lab.css','movie-passport.js','movie-passport.css','nick-debates.js','nick-debates.css','simulator-mode.js','simulator-mode.css','scope-navigation-core.js','scope-navigation-next.js','scope-navigation-next.css'
,'scope-start.js','scope-start.css','scope-editorial-growth.css','scope-editorial-growth.js','scope-editorial-core.js','personal-home.css','personal-home-core.js','personal-home.js','scope-onboarding-core.js','scope-tutorials-core.js','scope-tutorial-entry.js','scope-tutorial-entry.css','scope-tutorials.js','scope-tutorials.css','daily-challenges.js','daily-challenges.css','scope-share-card.js','scope-weekly-spotlight.css','scope-weekly-spotlight.js','scope-next-play.css','scope-next-play-home.js','scope-fan-night-core.js','scope-fan-night.css','scope-fan-night.js','scope-arcade-core.js','scope-arcade.css','scope-arcade.js','fan-creator-core.js','fan-creator-studio.css','fan-creator-studio.js','scope-coach-lab-core.js','scope-coach-lab.css','scope-coach-lab.js','scope-fan-polls-core.js','scope-fan-polls.css','scope-fan-polls.js','story-workshop.css','story-workshop.js','scope-feedback-center.css','scope-feedback-center.js','scope-fan-journal-core.js','scope-fan-journal.css','scope-fan-journal.js','sports-literacy-core.js','sports-literacy-lab.js','sports-literacy-lab.css','scope-identity-core.js','scope-identity.css','scope-identity.js','film-craft-lab.css','film-craft-lab.js','scope-party-core.js','scope-party.css','scope-party.js','media-career-kit.css','media-career-kit.js','sports-analytics-core.js','sports-analytics-workshop.css','sports-analytics-workshop.js','fan-research-desk-core.js','fan-research-desk.css','fan-research-desk.js','scope-game-day-trip-core.js','scope-game-day-trip.css','scope-game-day-trip.js','scope-discovery-core.js','scope-discovery.css','scope-discovery.js','scope-rule-decision-core.js','scope-rule-decision.css','scope-rule-decision.js','festival-curator-lab.css','festival-curator-lab.js','scope-tactics-core.js','scope-tactics.css','scope-tactics.js','fan-venue-ops-core.js','fan-venue-ops.css','fan-venue-ops.js','scope-rec-league-core.js','scope-rec-league.css','scope-rec-league.js','production-utility-studio.css','production-utility-studio.js','fan-word-puzzle-core.js','fan-word-puzzle.css','fan-word-puzzle.js','scope-tv-companion-core.js','scope-tv-companion.css','scope-tv-companion.js','five-minute-arcade-core.js','five-minute-arcade.css','five-minute-arcade.js','sports-logic-arcade.css','sports-logic-arcade-core.js','sports-logic-arcade.js','scope-scorebook.css','scope-scorebook-core.js','scope-scorebook.js','sports-physics-core.js','sports-physics-lab.css','sports-physics-lab.js','fan-illustration-studio.css','fan-illustration-studio.js','scope-collection-lab.css','scope-collection-lab.js','scope-collection-lab-core.js','scope-mini-games-core.js','scope-mini-games.css','scope-mini-games.js','cinema-interactive-workshop.css','cinema-interactive-workshop.js','scope-access-lab-core.js','scope-access-lab.css','scope-access-lab.js','sports-data-detective-core.js','sports-data-detective.css','sports-data-detective.js']);
const navigationParams=new Set(['sport','fantasy','competition','quotes','hub','movies','view','league','feature','tab','beat','interactive','v','qa','daily','game','mode','tool','category']);
const versionParams=new Set(['v','release']);
const assetLimit=160;
function policy(input,request){
 const url=new URL(input,home);
 if(url.origin!==home.origin||!url.pathname.startsWith(home.pathname)||url.username||url.password)return null;
 if(request&&(request.method!=='GET'||request.headers.has('authorization')||request.headers.has('apikey')||request.headers.has('range')))return null;
 const path=url.pathname.slice(home.pathname.length);
 const safe=allowed=>[...url.searchParams].every(([name,value])=>allowed.has(name)&&value.length<=128&&/^[a-zA-Z0-9 ._+:-]*$/.test(value));
 if(documents.has(path)){
  if(url.searchParams.has('game')&&!(({"scope-arcade.html":['roster-relay','memory','draft-order','stat-sprint','film-lockbox'],"five-minute-arcade.html":['tiles','code','nonogram','sequence','maze'],"scope-mini-games.html":['basketball','formation']}[path]||[]).includes(url.searchParams.get('game'))))return null;
  if(url.searchParams.has('mode')&&(!['scope-arcade.html','five-minute-arcade.html'].includes(path)||!['daily','practice'].includes(url.searchParams.get('mode'))))return null;
  if(url.searchParams.has('tool')&&! ({"story-workshop.html":["pitch","trailer","character","scene","review"],"scope-identity.html":["badge","jersey","sign","bracket"],"film-craft-lab.html":["frame","light","continuity","edit","production"],"scope-party.html":["quiz","pairs","tiers","score","words"],"media-career-kit.html":["portfolio","interview","pitch","calendar","media-kit"],"festival-curator-lab.html":["program","pairing","review","audience","conflicts"],"scope-tactics.html":["screen","spacing","zone","assignment"],"scope-rec-league.html":["fixtures","rotation","attendance","practice"],"production-utility-studio.html":["prompter","readtime","captions","chapters","thumbnail"],"scope-scorebook.html":["basketball","football","scouting","recap","calls"],"fan-illustration-studio.html":["card","comic","stickers","animation"],"scope-access-lab.html":["contrast","chart","alt","focus"],"cinema-interactive-workshop.html":["branch"]}[path]||[]).includes(url.searchParams.get('tool')))return null;
  if(url.searchParams.has('category')&&(path!=='scope-fan-polls.html'||!['nba','nfl','movies'].includes(url.searchParams.get('category'))))return null;
  if(url.searchParams.has('daily')&&(path!=='football.html'||url.searchParams.getAll('daily').length!==1||url.searchParams.get('daily')!=='1'||!['NBA','NFL','Movies'].includes(url.searchParams.get('quotes'))))return null;
  // The public static NBA account-management shell contains no account data.
  // Only this exact UI route is accepted; reject arbitrary account values.
  if(url.searchParams.has('account')){
   if(!['','index.html'].includes(path)||url.search!=='?account=manage')return null;
  }else if(url.searchParams.has('date')){
   if(path!=='gm-lab.html'||url.searchParams.getAll('date').length!==1||!/^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('date'))||!safe(new Set([...navigationParams,'date'])))return null;
  }else if(!safe(navigationParams))return null;
  return {kind:'document',key:new URL(path==='index.html'?'':path,home).href,cache:shellCache};
 }
 if(snapshots.has(path)){
  if(!safe(versionParams))return null;
  return {kind:'snapshot',key:new URL(path,home).href,cache:shellCache};
 }
 const image=/^assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g|gif|svg)$/i.test(path);
 if(!(staticFiles.has(path)||image)||!safe(versionParams))return null;
 // Preserve exact version query so a newer script never replaces an older one
 // requested by a cached HTML shell.
 url.hash='';
 return {kind:'asset',key:url.href,cache:assetCache};
}
function isCacheable(response,rule){
 if(!response||response.status!==200||response.redirected||response.type==='opaque')return false;
 if(/\b(?:private|no-store)\b/i.test(response.headers.get('cache-control')||''))return false;
 const type=(response.headers.get('content-type')||'').toLowerCase(),path=new URL(rule.key).pathname;
 if(!type)return false;
 if(rule.kind==='document')return type.includes('text/html');
 if(path.endsWith('.js'))return /javascript|ecmascript/.test(type);
 if(path.endsWith('.css'))return type.includes('text/css');
 if(path.endsWith('.json'))return /json/.test(type);
 if(/\.(?:webp|png|jpe?g|gif|svg)$/i.test(path))return type.startsWith('image/');
 return rule.kind==='snapshot';
}
async function remember(cache,rule,response){
 if(!isCacheable(response,rule))return;
 try{
  await cache.put(rule.key,response.clone());
  if(rule.kind==='asset'){
   const keys=await cache.keys();
   await Promise.all(keys.slice(0,Math.max(0,keys.length-assetLimit)).map(key=>cache.delete(key)));
  }
 }catch{}
}
async function cacheMatch(cache,key){
 try{return await cache.match(key)}catch{return undefined}
}
// When the public origin is unreachable, flag the delivered document itself.
 // navigator.onLine may still report true (Wi-Fi connected without internet).
async function offlineDocument(response,rule){
 if(!response||rule.kind!=='document')return response;
 try{
  const html=await response.clone().text();
  const marked=html.replace(/<html\b/i,'<html data-scope-cached="true"');
  if(marked===html)return response;
  const headers=new Headers(response.headers);
  for(const name of ['content-length','content-encoding','etag','last-modified'])headers.delete(name);
  headers.set('cache-control','no-store');
  return new Response(marked,{status:response.status,statusText:response.statusText,headers});
 }catch{return response}
}
async function networkFirst(request,rule,keepAlive){
 let cache;try{cache=await caches.open(rule.cache)}catch{return fetch(request)}
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),6500);
 try{
  // Documents and dated snapshots are always revalidated; versioned static
  // resources retain normal HTTP caching behavior.
  const response=await fetch(request,{cache:rule.kind==='asset'?'default':'no-cache',signal:controller.signal});
  if(isCacheable(response,rule)){
   const saved=remember(cache,rule,response);
   if(keepAlive){try{keepAlive(saved)}catch{await saved}}else await saved;
  }
  else if(response.status>=500||response.status===408||response.status===429)return (await offlineDocument(await cacheMatch(cache,rule.key),rule))||response;
  // Do not mask redirects, removed files, 401/403 or other client errors.
  return response;
 }catch{return (await offlineDocument(await cacheMatch(cache,rule.key),rule))||Response.error()}
 finally{clearTimeout(timer)}
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(shellCache);
 // Preserve the original local NBA draft/support shell and add the main NFL shell.
 // The complete asset list is stored only after a visitor actually loads a page.
 await cache.addAll(core.map(name=>new Request(new URL(name,home),{cache:'reload'})));
 const assets=await caches.open(assetCache);
 // Root redirect and offline registration must be usable even on a cold offline launch.
 await assets.addAll(['entry.js','offline-support.js?v=1','rotation.svg','full-scope.svg'].map(name=>new Request(new URL(name,home),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // Do not touch unrelated site caches.
 await caches.delete('rotation-draft-v1');
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const rule=policy(event.request.url,event.request);
 if(rule)event.respondWith(networkFirst(event.request,rule,p=>event.waitUntil(p)));
});
async function warmPublic(source,urls){
 // A same-origin tab can request storage of the resources it already loaded.
 // Revalidate the source URL and every entry, and never accept data/API URLs.
 const page=policy(source.url);
 if(!page||page.kind!=='document')return;
 const rules=[page,...urls.slice(0,70).filter(url=>typeof url==='string'&&url.length<=450).map(url=>{
  try{return policy(url)}catch{return null}
 }).filter(rule=>rule?.kind==='asset')];
 const unique=[...new Map(rules.map(rule=>[rule.key,rule])).values()];
 for(let i=0;i<unique.length;i+=4)await Promise.allSettled(unique.slice(i,i+4).map(async rule=>{
  const cache=await caches.open(rule.cache);
  if(await cacheMatch(cache,rule.key))return;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
  try{
   const response=await fetch(new Request(rule.key,{cache:rule.kind==='asset'?'force-cache':'no-cache',credentials:'same-origin',signal:controller.signal}));
   await remember(cache,rule,response);
  }catch{}finally{clearTimeout(timer)}
 }));
}
self.addEventListener('message',event=>{
 if(event.data?.kind==='scope-warm-public'&&event.source?.url&&Array.isArray(event.data.urls))
  event.waitUntil(warmPublic(event.source,event.data.urls));
});

// A sports alert never opens an arbitrary feed URL. Return to the user's own dashboard.
self.addEventListener('notificationclick',event=>{
 const data=event.notification.data;
 if(data?.kind!=='scope-sports-alert'||!['NBA','NFL'].includes(data.league))return;
 event.notification.close();
 const target=new URL('sports-center.html',home);
 target.search=new URLSearchParams({view:'my',league:data.league}).toString();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=windows.find(c=>c.url===target.href);
  if(existing){await existing.focus();return}
  await self.clients.openWindow(target.href);
 })());
});
