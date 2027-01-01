/* Scoped browser account bridge. No staff/session token reuse, no signup, no credential export. */
;(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.ScopeAccount=factory(root.ScopeAccountConfig,root.ScopeAccountCore,root.fetch.bind(root),root,()=>root.sessionStorage)})(typeof window!=='undefined'?window:globalThis,(config,C,fetcher,events,storage)=>{
'use strict';
const sessionKey='scopeAccountAccessV1',enabled=config?.enabled===true&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey),uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x);
let current=null,sequence=0;
function change(){try{events.dispatchEvent(new events.Event('scopeaccountchange'))}catch{}}
function cache(v){current=v;try{v?storage().setItem(sessionKey,JSON.stringify({token:v.token,expiry:v.expiry})):storage().removeItem(sessionKey)}catch{}change()}
function retrieve(){if(current)return current;try{const x=JSON.parse(storage().getItem(sessionKey)||'null');if(x&&typeof x.token==='string'&&x.token.length<12000&&Number.isFinite(x.expiry)&&x.expiry>Date.now())return current=x}catch{}return null}
async function request(path,{method='GET',token,body,prefer}={}){if(!enabled)throw Error('Full Scope account activation is pending.');const headers={apikey:config.publishableKey,'Accept':'application/json'};if(token)headers.Authorization='Bearer '+token;if(body!==undefined)headers['Content-Type']='application/json';if(prefer)headers.Prefer=prefer;
 const r=await fetcher(config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok){const err=Error(r.status===409?'The cloud copy changed. Refresh the preview.':'Account service unavailable or access not approved.');err.status=r.status;throw err}
 if(r.status===204)return null;return r.json()
}
async function authorized(){
 if(!enabled)return null;const s=retrieve(),ticket=sequence;if(!s||s.expiry<=Date.now()){if(s)cache(null);return null}
 try{const u=await request('/auth/v1/user',{token:s.token});if(!uuid(u?.id)||u.is_anonymous===true||!u.email_confirmed_at)throw Error('Unapproved');
 const a=await request('/rest/v1/scope_account_access?select=user_id,enabled&user_id=eq.'+encodeURIComponent(u.id),{token:s.token});
 if(!Array.isArray(a)||a.length!==1||a[0].user_id!==u.id||a[0].enabled!==true)throw Error('Unapproved');
 if(ticket!==sequence||current!==s)return null;return {token:s.token,userId:u.id,displayName:typeof u.user_metadata?.display_name==='string'?C.normal({profile:u.user_metadata.display_name}).profile:''}
 }catch(e){if(ticket===sequence&&current===s&&(!e.status||[401,403].includes(e.status)))cache(null);return null}
}
async function getSession(){const s=await authorized();return s?{authenticated:true,userId:s.userId,...(s.displayName?{displayName:s.displayName}:{})}:null}
async function signIn(email,password,captchaToken){if(!enabled)throw Error('Activation pending.');if(typeof email!=='string'||email.length>320||!email.includes('@')||typeof password!=='string'||!password||password.length>512)throw Error('Enter your approved email and password.');
 if(retrieve())throw Error('Sign out of this tab before changing accounts.');
 const requireCaptcha=typeof config.turnstileSiteKey==='string'&&/^[A-Za-z0-9_-]{15,100}$/.test(config.turnstileSiteKey);if(requireCaptcha&&(typeof captchaToken!=='string'||captchaToken.length<10||captchaToken.length>4096))throw Error('Complete the security check first.');
 const ticket=++sequence;const x=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:email.trim(),password,...(requireCaptcha?{gotrue_meta_security:{captcha_token:captchaToken}}:{})}});if(ticket!==sequence)throw Error('Sign-in canceled.');
 if(typeof x?.access_token!=='string'||x.access_token.length>12000||!Number.isFinite(x.expires_in)||x.expires_in<=0)throw Error('Authentication not confirmed.');
 const token=x.access_token,expiry=Date.now()+Math.min(x.expires_in*1000,3600000);
 cache({token,expiry});const s=await getSession();if(!s){try{await request('/auth/v1/logout?scope=local',{method:'POST',token})}catch{}throw Error('Account not approved or sign-in unavailable.');}return s
}
async function signOut(){const s=retrieve();sequence++;cache(null);if(s)try{await request('/auth/v1/logout?scope=local',{method:'POST',token:s.token})}catch{}return null}
async function need(){const s=await authorized();if(!s)throw Error('Sign in to an approved account first.');return s}
async function readPreferences(){const s=await need();const r=await request('/rest/v1/scope_account_state?select=revision,payload&user_id=eq.'+encodeURIComponent(s.userId),{token:s.token});if(!Array.isArray(r)||r.length>1)throw Error('Invalid account state.');if(!r.length)return {revision:0,value:null};if(!Number.isSafeInteger(r[0].revision)||r[0].revision<1||r[0].payload?.version!==1)throw Error('Invalid account state.');return {revision:r[0].revision,value:C.normal(r[0].payload)}}
async function savePreferences(raw,expected){if(!Number.isSafeInteger(expected)||expected<0||expected>=2147483646)throw Error('Refresh the cloud preview first.');const s=await need(),payload=C.normal(raw),update={revision:expected+1,payload},base='/rest/v1/scope_account_state',r=expected===0?await request(base,{method:'POST',token:s.token,body:{user_id:s.userId,...update},prefer:'return=representation'}):await request(base+'?user_id=eq.'+encodeURIComponent(s.userId)+'&revision=eq.'+expected,{method:'PATCH',token:s.token,body:update,prefer:'return=representation'});if(!Array.isArray(r)||r.length!==1||r[0].revision!==expected+1||r[0].user_id!==s.userId)throw Error('Cloud save not confirmed. Refresh preview before retrying.');return {revision:r[0].revision,value:C.normal(r[0].payload)}}
const league=s=>['NBA','NFL'].includes(s),keys=(v,a)=>Object.keys(v).length===a.length&&a.every(k=>Object.hasOwn(v,k));
function fanPayload(op,p){
 if(!p||typeof p!=='object'||Array.isArray(p))return false;
 if(op==='my_entries')return keys(p,[]);
 if(op==='friends_list')return keys(p,[]);
 if(op==='friend_create')return keys(p,['sport'])&&league(p.sport);
 const inviteUuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
 const revision=x=>Number.isSafeInteger(x)&&x>=1&&x<=8;
 if(op==='friend_preview')return keys(p,['code'])&&inviteUuid(p.code);
 if(op==='friend_accept')return keys(p,['code','revision'])&&inviteUuid(p.code)&&revision(p.revision);
 if(op==='friend_rotate'||op==='friend_withdraw')return keys(p,['challenge_id','revision'])&&inviteUuid(p.challenge_id)&&revision(p.revision);
 if(op==='submit_gm')return keys(p,['date','sport','ids'])&&typeof p.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&league(p.sport)&&Array.isArray(p.ids)&&p.ids.length===3&&p.ids.every((id,i)=>typeof id==='string'&&/^[0-2]-[0-2]$/.test(id)&&id[0]===String(i));
 if(op==='pick')return keys(p,['sport','event_id','team_id'])&&league(p.sport)&&typeof p.event_id==='string'&&/^\d{1,16}$/.test(p.event_id)&&typeof p.team_id==='string'&&/^\d{1,12}$/.test(p.team_id);
 if(op==='vote')return keys(p,['poll_id','choice'])&&uuid(p.poll_id)&&Number.isInteger(p.choice)&&p.choice>=0&&p.choice<=7;
 return false
}
async function callFanCompetition(op,payload={}){if(config?.fanCompetitionEnabled!==true)throw Error('Account-ranked competitions are not active yet.');if(!fanPayload(op,payload))throw Error('Unsupported fan action.');const s=await need();return request('/rest/v1/rpc/scope_fan_competition_v1',{method:'POST',token:s.token,body:{op,p:payload}})}
function dailyPollPayload(op,p){
 if(!p||typeof p!=='object'||Array.isArray(p)||!['NBA','NFL','MOVIES'].includes(p.category)||typeof p.date!=='string'||!/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(p.date))return false;
 if(op==='mine')return keys(p,['date','category']);
 return op==='vote'&&keys(p,['date','category','poll_id','choice'])&&typeof p.poll_id==='string'&&new RegExp('^'+p.category.toLowerCase()+'-(0[1-9]|[12][0-9]|30)-v1$').test(p.poll_id)&&Number.isInteger(p.choice)&&p.choice>=0&&p.choice<=3;
}
async function callFanPolls(op,payload={}){
 if(config?.fanCompetitionEnabled!==true)throw Error('Account-ranked competitions are not active yet.');
 if(!dailyPollPayload(op,payload))throw Error('Unsupported daily poll action.');
 const s=await need();return request('/rest/v1/rpc/scope_daily_fan_poll_account_v1',{method:'POST',token:s.token,body:{op,p:payload}});
}
const weeklyRecapEnabled=config?.weeklyRecapEnabled===true;
async function callWeeklyRecap(op,payload={}){
 if(!weeklyRecapEnabled||!['status','subscribe','unsubscribe'].includes(op))throw Error('Weekly email management is not active.');
 if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid preferences.');
 if(op!=='subscribe'&&Object.keys(payload).length)throw Error('Invalid operation.');
 if(op==='subscribe'&&(payload.consent!==true||payload.version!=='weekly-recap-v1'||!payload.topics||!Array.isArray(payload.teams)))throw Error('Explicit consent required.');
 const s=await need();
 return request('/functions/v1/scope-weekly-recap',{method:'POST',token:s.token,body:{op,payload}});
}
return Object.freeze({enabled,getSession,signIn,signOut,readPreferences,savePreferences,callFanCompetition,callFanPolls,weeklyRecapEnabled,callWeeklyRecap})
});
