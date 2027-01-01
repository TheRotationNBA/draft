/* Staging-only account preference handler. No network, transport, secrets, or DB access. */
'use strict';const C=require('../scope-weekly-recap-core.js'),W=require('./weekly-recap-delivery.cjs');
const keys=(v,list)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===list.length&&list.every(k=>Object.hasOwn(v,k));
const ownerOK=a=>a?.approved===true&&a?.verified===true&&typeof a.id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(a.id)&&/^[0-9a-f]{64}$/.test(a.addressTag||'');
function valid(p){return keys(p,['consent','version','topics','teams'])&&p.consent===true&&p.version===W.CONSENT&&keys(p.topics,C.types)&&C.types.every(t=>typeof p.topics[t]==='boolean')&&Object.values(p.topics).some(Boolean)&&Array.isArray(p.teams)&&p.teams.length<=12&&p.teams.every(C.team)&&new Set(p.teams).size===p.teams.length}
async function accountRequest({authenticate,store,config,provider,op,payload}){const a=await authenticate();if(!ownerOK(a))return{status:403,error:'Account not approved or verified.'};const deliveryReady=W.enabled(config,provider);
if(op==='status'&&keys(payload,[])){let r=await store.subscription(a.id);return {status:200,enabled:W.eligible(r,a),deliveryReady}}
if(op==='unsubscribe'&&keys(payload,[])){await store.revokeOwner(a.id);return{status:200,enabled:false,deliveryReady}}
if(op!=='subscribe'||!valid(payload))return{status:400,error:'Explicit consent and valid selected topics required.'};
if(!deliveryReady)return{status:503,error:'Delivery is not configured; no subscription saved.'};const p=C.prefs(payload),r=await store.saveConsent({ownerId:a.id,addressTag:a.addressTag,consentVersion:W.CONSENT,topics:p.topics,teams:p.teams,enabled:true});return{status:200,enabled:W.eligible(r,a),deliveryReady}}
module.exports={accountRequest,valid};