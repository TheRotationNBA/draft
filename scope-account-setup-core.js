/* Private, one-time email invitation/recovery setup; no browser persistence. */
;(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ScopeEmailSetupCore=factory()})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const URL='https://ttgtgkurnnfimdwaknsb.supabase.co',k=/^sb_publishable_[A-Za-z0-9_-]+$/,jwt=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,id=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
function parse(hash,search,now=Date.now()){
 if(typeof hash!=='string'||hash.length>40000||search)return null;
 const p=new URLSearchParams(hash.replace(/^#/,''));if(p.has('error')||p.has('error_code')||p.has('error_description'))return null;
 for(const n of ['type','access_token','expires_in'])if(p.getAll(n).length!==1)return null;
 const type=p.get('type'),token=p.get('access_token'),seconds=Number(p.get('expires_in'));
 if(!['invite','recovery'].includes(type)||!token||token.length>12000||!jwt.test(token)||!Number.isSafeInteger(seconds)||seconds<1||seconds>86400)return null;
 return {type,token,expiry:now+Math.min(seconds,3600)*1000}
}
function validPassword(a,b){return typeof a==='string'&&typeof b==='string'&&a===b&&a.length>=12&&a.length<=128&&/\S/.test(a)}
function masked(email){const a=String(email).split('@');if(a.length!==2||!a[0]||!a[1])return 'Your verified email';return a[0].slice(0,1)+'•••@'+a[1]}
function create(config,fetcher,session,now=()=>Date.now()){
 let s=session&&{...session},user=null,busy=false;const usable=()=>s&&s.expiry>now()&&config.url===URL&&k.test(config.publishableKey);
 async function request(path,{method='GET',body}={}){if(!usable())throw Error('Email link expired or unavailable. Ask for a fresh invitation or reset link.');const headers={apikey:config.publishableKey,Authorization:'Bearer '+s.token,Accept:'application/json'};if(body!==undefined)headers['Content-Type']='application/json';let r;
 try{r=await fetcher(URL+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})}catch{throw Error('Could not contact the account service. Please try again.')}
 if(!r.ok)throw Error(r.status===401||r.status===403?'Email link expired or is no longer valid. Ask for a new link.':r.status===429?'Too many requests. Wait before trying again.':'Account request could not be completed.');
 return r.status===204?null:await r.json()
 }
 function validUser(v){return !!v&&id.test(v.id)&&v.is_anonymous!==true&&typeof v.email==='string'&&v.email.includes('@')&&!!v.email_confirmed_at}
 async function verify(){const u=await request('/auth/v1/user');if(!validUser(u)){s=null;throw Error('This link does not identify a confirmed email account. Ask for a new link.')}user=u.id;return {email:masked(u.email),kind:s.type}}
 async function update(a,b){if(busy||!user||!usable()||!validPassword(a,b))throw Error('Confirm a matching password of 12–128 characters while your link is valid.');busy=true;try{const updated=await request('/auth/v1/user',{method:'PUT',body:{password:a}});if(!validUser(updated)||updated.id!==user)throw Error('Password change was not confirmed. Request assistance.');try{await request('/auth/v1/logout?scope=local',{method:'POST'})}catch{}s=null;user=null;return true}finally{busy=false}}
 function clear(){s=null;user=null}
 return Object.freeze({verify,update,clear})
}
return Object.freeze({parse,validPassword,create})
});
