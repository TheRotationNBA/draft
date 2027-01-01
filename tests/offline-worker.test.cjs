const assert=require('node:assert/strict');
const {test}=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','rotation-worker.js'),'utf8');
const base='https://example.test/draft/';
function response(body,type='text/html',status=200,extra={}){
 return new Response(body,{status,headers:{'content-type':type,...extra}});
}
function setup(){
 const stores=new Map(),events={},received=[];
 const asKey=input=>typeof input==='string'?input:input.url;
 const cacheFor=name=>{
  if(!stores.has(name))stores.set(name,new Map());
  const store=stores.get(name);
  return {
   async match(input){return store.get(asKey(input))?.clone()},
   async put(input,value){store.set(asKey(input),value.clone())},
   async keys(){return [...store.keys()].map(url=>new Request(url))},
   async delete(input){return store.delete(asKey(input))},
   async addAll(inputs){for(const input of inputs)store.set(asKey(input),await context.fetch(input))}
  };
 };
 const context=vm.createContext({URL,URLSearchParams,Request,Response,Headers,AbortController,setTimeout,clearTimeout,Map,Set,
  self:{registration:{scope:base},addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{},matchAll:async()=>[],openWindow:async url=>received.push(url)}},
  caches:{open:async name=>cacheFor(name),delete:async name=>stores.delete(name)},
  fetch:async input=>response('fixture',asKey(input).endsWith('.js')?'text/javascript':'text/html')
 });
 vm.runInContext(source+'\nglobalThis.qa={policy,networkFirst,warmPublic,isCacheable,shellCache,assetCache,assetLimit};',context);
 return {context, ...context.qa,stores,events,received,cacheFor};
}
test('only allowlisted public same-origin GETs and harmless queries reach caching',()=>{
 const {policy}=setup();
 assert.equal(policy(base+'daily-challenges.html').kind,'document');
 assert.equal(policy(base+'daily-challenges.js?v=1').kind,'asset');
 assert.equal(policy(base+'daily-challenges.css?v=1').kind,'asset');
 assert.equal(policy(base+'scope-share-card.js?v=1').kind,'asset');
 assert.equal(policy(base+'football.html?quotes=NBA&daily=1').kind,'document');
 assert.equal(policy(base+'football.html?quotes=NBA&daily=private'),null);
 assert.equal(policy(base+'daily-challenges.html?daily=1'),null);
 for(const input of [
  'https://third-party.test/draft/football.html','https://example.test/another/index.html',
  base+'admin.html',base+'control.js',base+'scope-account.html',base+'scope-account-api.js',base+'scope-notifications.html',base+'scope-fan-competition.html?token=fixture',base+'rest/v1/rpc/scope_club',
  base+'football.html?secret=abc',base+'index.html?account=actual-id',base+'index.html?account=manage&secret=fixture',base+'sports-center.html?view=my&token=abc',
  base+'fantasy.js?actor=abc',base+'scope-wire.json',base+'assets/secret.txt'
 ])assert.equal(policy(input),null,input);
 for(const request of [
  new Request(base+'football.html',{method:'POST',body:'fixture'}),
  new Request(base+'fantasy.js',{headers:{authorization:'Bearer fixture'}}),
  new Request(base+'football.html',{headers:{apikey:'fixture'}}),
  new Request(base+'football.html',{headers:{range:'bytes=0-50'}})
 ])assert.equal(policy(request.url,request),null);
 assert.equal(policy(base+'index.html?account=manage').key,base);
 assert.equal(policy(base+'index.html?sport=basketball&fantasy=1').key,base);
 assert.equal(policy(base+'football.html?quotes=Movies&movies=1').key,base+'football.html');
 assert.equal(policy(base+'sports-center.html?view=my&league=NBA').kind,'document');
 assert.equal(policy(base+'fantasy.js?release=abc').key,base+'fantasy.js?release=abc');
 assert.equal(policy(base+'assets/legend-cards/tim-duncan.jpg').kind,'asset');
 assert.equal(policy(base+'scope-cinema-releases.js?v=1').kind,'asset');
 assert.equal(policy(base+'scope-cinema-releases.js?token=private'),null);
 assert.equal(policy(base+'nba-expansion-core.js?release=1').kind,'asset');
 assert.equal(policy(base+'nba-expansion-core.js?token=private'),null);
 for(const doc of ['gm-lab.html?view=daily&sport=NBA&date=2026-12-31','fan-lab.html?view=predict&league=NFL','movie-matchups.html','scope-passport.html','nick-debates.html'])assert.equal(policy(base+doc).kind,'document');
 for(const asset of ["gm-lab-core.js","gm-lab.js","fan-lab-core.js","fan-lab.js","fan-lab.css","movie-passport.js","movie-passport.css","nick-debates.js","nick-debates.css","simulator-mode.js","simulator-mode.css","scope-navigation-core.js","scope-navigation-next.js","scope-navigation-next.css"])assert.equal(policy(base+asset+'?v=1').kind,'asset');
 for(const url of ['gm-lab.html?date=private-code','gm-lab.html?date=2026-12-31&secret=code','football.html?date=2026-12-31','gm-lab.html?date=2026-12-31&date=2026-12-30','scope-passport.html?token=private','scope-navigation-next.js?token=private'])assert.equal(policy(base+url),null,url);
});
test('network first stores public pages, falls back on outage, never masks 403 or 404',async()=>{
 const a=setup(),r=new Request(base+'football.html?sport=football'),rule=a.policy(r.url,r);
 a.context.fetch=async()=>response('fresh page');
 assert.equal(await (await a.networkFirst(r,rule)).text(),'fresh page');
 a.context.fetch=async()=>{throw Error('offline')};
 assert.equal(await (await a.networkFirst(r,rule)).text(),'fresh page');
 for(const status of [403,404]){
  a.context.fetch=async()=>response('blocked','text/html',status);
  assert.equal((await a.networkFirst(r,rule)).status,status);
 }
 a.context.fetch=async()=>response('outage','text/html',503);
 assert.equal(await (await a.networkFirst(r,rule)).text(),'fresh page');
 a.context.fetch=async()=>response('newer page');
 assert.equal(await (await a.networkFirst(r,rule)).text(),'newer page');
 a.context.fetch=async()=>{throw Error('offline')};
 assert.equal(await (await a.networkFirst(r,rule)).text(),'newer page');
});
test('versioned scripts stay distinct and no-store, private or wrong MIME content is never cached',async()=>{
 const a=setup(),one=new Request(base+'fantasy.js?release=one'),two=new Request(base+'fantasy.js?release=two');
 const rule1=a.policy(one.url,one),rule2=a.policy(two.url,two);
 a.context.fetch=async()=>response('code 1','text/javascript');
 await a.networkFirst(one,rule1);
 a.context.fetch=async()=>{throw Error('offline')};
 assert.equal((await a.networkFirst(two,rule2)).type,'error');
 assert.equal(await (await a.networkFirst(one,rule1)).text(),'code 1');
 for(const res of [
  ()=>response('private','text/javascript',200,{'cache-control':'private'}),
  ()=>response('no store','text/javascript',200,{'cache-control':'no-store'}),
  ()=>response('not javascript','text/html')
 ]){
  a.context.fetch=async()=>res();
  await a.networkFirst(two,rule2);
  assert.equal(await a.cacheFor(a.assetCache).match(rule2.key),undefined);
 }
});
test('warm accepts loaded public assets only; bounded cache, no account or external data',async()=>{
 const a=setup(),fetched=[];
 a.context.fetch=async request=>{
  fetched.push(request.url);
  return response('static',request.url.includes('.js')?'text/javascript':'text/html');
 };
 await a.warmPublic({url:base+'football.html#home'},[
  base+'fantasy.js?release=known',base+'admin.html',base+'scope-wire.json',
  base+'fantasy.js?key=fixture','https://other.test/asset.js',base+'sports-center.html'
 ]);
 assert.deepEqual(fetched.sort(),[base+'fantasy.js?release=known',base+'football.html'].sort());
 assert.equal(a.stores.get(a.assetCache).size,1);
 for(let i=0;i<a.assetLimit+5;i++){
  const r=new Request(base+'fantasy.js?release=v'+i);
  await a.networkFirst(r,a.policy(r.url,r));
 }
 assert.equal(a.stores.get(a.assetCache).size,a.assetLimit);
});
test('activation removes only the legacy cache; notifications open only the safe dashboard',async()=>{
 const a=setup();
 a.cacheFor('rotation-draft-v1');a.cacheFor('unrelated');
 let pending;
 a.events.activate({waitUntil:p=>pending=p});
 await pending;
 assert.equal(a.stores.has('rotation-draft-v1'),false);
 assert.equal(a.stores.has('unrelated'),true);
 let closed=0;
 a.events.notificationclick({notification:{data:{kind:'scope-sports-alert',league:'NFL',url:'https://evil.test'},close:()=>closed++},waitUntil:p=>pending=p});
 await pending;
 assert.equal(closed,1);
 assert.deepEqual(a.received,[base+'sports-center.html?view=my&league=NFL']);
});

test('denied or unavailable cache storage cannot break ordinary online navigation',async()=>{
 const a=setup(),request=new Request(base+'football.html'),rule=a.policy(request.url,request);
 a.context.caches.open=async()=>{throw Error('storage denied')};
 a.context.fetch=async()=>response('online anyway');
 assert.equal(await (await a.networkFirst(request,rule)).text(),'online anyway');
 a.context.caches.open=async()=>({match:async()=>{throw Error('cache unavailable')},put:async()=>{throw Error('quota')}});
 assert.equal(await (await a.networkFirst(request,rule)).text(),'online anyway');
 a.context.fetch=async()=>{throw Error('offline')};
 assert.equal((await a.networkFirst(request,rule)).type,'error');
});

test('only a delivered cached document is marked as offline; the stored original is unchanged',async()=>{
 const a=setup(),r=new Request(base+'football.html'),rule=a.policy(r.url,r);
 a.context.fetch=async()=>response('<!doctype html><html lang="en"><body>public</body></html>');
 assert.doesNotMatch(await (await a.networkFirst(r,rule)).text(), /data-scope-cached/);
 a.context.fetch=async()=>response('unavailable','text/html',503);
 const offline=await a.networkFirst(r,rule);
 assert.match(await offline.text(), /<html data-scope-cached="true" lang="en">/);
 assert.doesNotMatch(await (await a.cacheFor(a.shellCache).match(rule.key)).text(),/data-scope-cached/);
});
