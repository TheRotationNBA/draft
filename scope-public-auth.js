/* Public registration candidate. No secret keys, signup tokens, password storage or account enumeration. */
;(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.ScopePublicAuth=factory(root.ScopeAccountConfig,root.ScopeDisplayName,root.fetch.bind(root))})(typeof window!=='undefined'?window:globalThis,(config,D,fetcher)=>{
'use strict';
const URL='https://ttgtgkurnnfimdwaknsb.supabase.co', REDIRECT='https://therotationnba.github.io/draft/scope-account-setup.html';
const enabled=config?.enabled===true&&config?.publicSignupEnabled===true&&config.url===URL&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey)&&typeof config.turnstileSiteKey==='string'&&/^[A-Za-z0-9_-]{15,100}$/.test(config.turnstileSiteKey);
function email(v){if(typeof v!=='string')return '';v=v.trim();return v.length<=320&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(v)?v:''}
function password(p,q){return typeof p==='string'&&p===q&&p.length>=12&&new TextEncoder().encode(p).length<=72&&/\S/.test(p)}
function captcha(v){return typeof v==='string'&&v.length>=10&&v.length<=4096&&!/\s/.test(v)}
const neutral={signup:'If this address can register, a verification email will arrive shortly. Already registered? Sign in or reset your password.',recover:'If an account exists, a password-reset email will arrive shortly.',resend:'If verification is pending, another verification email will arrive shortly.'};
let busy=false;
async function send(kind,data,token){
 if(!enabled)throw Error('Public registration is not open yet.');
 if(!captcha(token))throw Error('Complete the security check first.');
 if(busy)throw Error('Please wait for the current request.');busy=true;
 const path={signup:'signup',recover:'recover',resend:'resend'}[kind];
 try{
  let response;
  try{response=await fetcher(URL+'/auth/v1/'+path+'?redirect_to='+encodeURIComponent(REDIRECT),{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({...data,gotrue_meta_security:{captcha_token:token}}),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})}catch{throw Error('Account email service is temporarily unavailable. Please try later.')}
  const body=await response.json().catch(()=>null);
  if(response.status===429)throw Error('Too many requests. Wait before trying again.');
  if(!response.ok){if(['user_already_exists','email_exists','user_not_found','email_not_confirmed'].includes(body?.error_code))return neutral[kind];throw Error('Account email service could not complete this request. Try again later.')}
  // The hosted server must enforce email confirmation. Never retain an unexpected session.
  if(body?.access_token){try{await fetcher(URL+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:config.publishableKey,Authorization:'Bearer '+body.access_token},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})}catch{}throw Error('Email verification is not configured correctly. Registration is temporarily unavailable.')}
  return neutral[kind]
 }finally{busy=false}
}
function signUp(addr,p,q,name,token){const mail=email(addr),display=D.normalize(name);if(!mail||!password(p,q)||!display)throw Error('Enter a valid email, display name and matching password (12 characters and at most 72 bytes).');return send('signup',{email:mail,password:p,data:{display_name:display}},token)}
function recover(addr,token){const mail=email(addr);if(!mail)throw Error('Enter a valid email address.');return send('recover',{email:mail},token)}
function resend(addr,token){const mail=email(addr);if(!mail)throw Error('Enter a valid email address.');return send('resend',{type:'signup',email:mail},token)}
return Object.freeze({enabled,email,password,captcha,signUp,recover,resend,neutral});
});
