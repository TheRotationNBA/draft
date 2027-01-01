/* Official Cloudflare Turnstile widget. Tokens stay in closure, one action per token. */
;(()=>{'use strict';const cfg=window.ScopeAccountConfig;const required=typeof cfg?.turnstileSiteKey==='string'&&/^[A-Za-z0-9_-]{15,100}$/.test(cfg.turnstileSiteKey);let loading;
function load(){if(window.turnstile?.render)return Promise.resolve(window.turnstile);if(loading)return loading;loading=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.referrerPolicy='no-referrer';s.onload=()=>window.turnstile?.render?resolve(window.turnstile):reject(Error('Security check did not load. Reload and try again.'));s.onerror=()=>reject(Error('Security check unavailable. Reload and try again.'));document.head.append(s)});return loading}
function mount(container,action){
 let token='',id=null,provider=null,disposed=false;
 if(!required)return Object.freeze({consume:()=>undefined,reset(){},remove(){}});
 container.hidden=false;container.textContent='Loading security check…';container.setAttribute('aria-live','polite');
 load().then(t=>{if(disposed)return;provider=t;container.replaceChildren();id=t.render(container,{sitekey:cfg.turnstileSiteKey,action,theme:'dark',size:'flexible','response-field':false,callback:v=>{token=v},'expired-callback':()=>{token=''},'timeout-callback':()=>{token=''},'error-callback':()=>{token=''}})}).catch(()=>{if(!disposed)container.textContent='Security check unavailable. Reload and try again.'});
 function reset(){token='';if(provider&&id!==null)try{provider.reset(id)}catch{}}
 function remove(){disposed=true;token='';if(provider&&id!==null)try{provider.remove(id)}catch{}}
 function consume(){if(!token||disposed||(provider?.isExpired&&provider.isExpired(id)))throw Error('Complete the security check before continuing.');const value=token;token='';return value}
 return Object.freeze({consume,reset,remove})
}
window.ScopeCaptcha=Object.freeze({required,mount});
})();
