/* A local connection notice; no tracking, subscriptions or account data. */
(()=> {
 'use strict';
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 function signal(){
  // Keep the existing NBA draft-room connection message in place.
  if(document.getElementById('connection'))return;
  let banner=document.getElementById('scopeOfflineStatus');
  if(navigator.onLine){if(banner)banner.hidden=true;return}
  if(!banner){
   banner=document.createElement('div');banner.id='scopeOfflineStatus';banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');
   banner.style.cssText='box-sizing:border-box;position:relative;padding:10px 14px;margin:0 auto 8px;width:100%;max-width:1160px;border:1px solid #d6a255;border-radius:8px;color:#ffe4b2;background:#28202c;text-align:center;font:600 13px/1.45 system-ui';
   banner.textContent='Offline · Saved pages only. Live scores, news, cloud saves and fantasy actions need internet.';
   document.body.prepend(banner);
  }
  banner.hidden=false;
 }
 signal();
 window.addEventListener('online',signal);
 window.addEventListener('offline',signal);
 let warmed=null;
 function warm(worker){
  if(!worker||worker===warmed||!navigator.onLine)return;
  try{
   const loaded=[...document.querySelectorAll('script[src],link[rel="stylesheet"][href]')].map(el=>el.src||el.href);
   const visible=[...document.images].filter(img=>img.complete&&img.naturalWidth>0).map(img=>img.currentSrc||img.src);
   const local=[...new Set([...loaded,...visible])].filter(value=>{
    try{return new URL(value,location.href).origin===location.origin}catch{return false}
   }).slice(0,70);
   worker.postMessage({kind:'scope-warm-public',urls:local});warmed=worker;
  }catch{}
 }
 async function prepare(){
  if(!navigator.onLine)return;
  try{
   await navigator.serviceWorker.register('./rotation-worker.js');
   const registration=await navigator.serviceWorker.ready;
   warm(registration.active);
  }catch{} // Older browsers or denied storage continue to run online.
 }
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(document.readyState==='complete')warm(navigator.serviceWorker.controller);
 });
 if(document.readyState==='complete')prepare();
 else window.addEventListener('load',prepare,{once:true});
})();
