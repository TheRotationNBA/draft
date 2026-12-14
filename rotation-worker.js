const cacheName='rotation-draft-v1'
const home=new URL('./',self.registration.scope).href
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll([home,home+'rotation.webmanifest',home+'rotation.svg',home+'standings.html',home+'standings.json',home+'full-scope.svg',home+'carson.json',home+'support.html'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const req=event.request
 const url=new URL(req.url)
 url.search='';url.hash=''
 if(req.method!=='GET'||![home,home+'index.html',home+'rotation.webmanifest',home+'rotation.svg',home+'standings.html',home+'standings.json',home+'full-scope.svg',home+'carson.json',home+'support.html'].includes(url.href))return
 const key=url.href===home+'index.html'?home:url.href
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  try{
   const response=await fetch(req,{cache:'no-cache'})
   if(response.ok){try{await cache.put(key,response.clone())}catch{}}
   return response
  }catch{return (await cache.match(key))||Response.error()}
 })())
})

