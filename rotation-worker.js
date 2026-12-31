const cacheName='rotation-draft-v1'
const home=new URL('./',self.registration.scope).href
const pages=['','rotation.webmanifest','rotation.svg','standings.html','standings.json','full-scope.svg','carson.json','support.html'].map(name=>home+name)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(pages.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 url.search='';url.hash=''
 const key=url.href===home+'index.html'?home:url.href
 if(!pages.includes(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),6500)
  try{
   const response=await fetch(req,{cache:'no-cache',signal:controller.signal})
   if(response.ok&&!response.redirected){
    try{await cache.put(key,response.clone())}catch{}
   }else if(response.status>=500||response.status===408||response.status===429){
    return (await cache.match(key))||response
   }
   return response
  }catch{return (await cache.match(key))||Response.error()}
  finally{clearTimeout(timer)}
 })())
})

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
