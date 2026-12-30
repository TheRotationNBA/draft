/* Separate encrypted locker for sports preferences. Never includes GM tokens, passwords or manager recovery keys. */
;(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./sports-hq-core.js'),require('node:crypto').webcrypto);else root.ScopeHQSync=factory(root.ScopeHQCore,root.crypto)})(typeof window!=='undefined'?window:globalThis,(C,crypto)=>{
'use strict';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const encode=a=>{let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(out)};
const decode=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
const code=()=> 'HQ-'+encode(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
async function derive(v){if(!C.validCode(v))throw Error('Enter the complete HQ sync code.');let bytes=decode(v.slice(3).replaceAll('-','+').replaceAll('_','/')+'=');
 if(bytes.length!==32||codeCanonical(bytes)!==v)throw Error('Invalid HQ sync code.');
 const access=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('FullScopeHQ preferences v1:'+v))),b=>b.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);return {access,key}}
function codeCanonical(a){return 'HQ-'+encode(a).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')}
async function seal(v,raw){const {access,key}=await derive(v),iv=crypto.getRandomValues(new Uint8Array(12)),payload=encoder.encode(JSON.stringify(C.dashboard(raw))),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('FullScopeHQ:v1')},key,payload),out=new Uint8Array(12+ct.byteLength);out.set(iv);out.set(new Uint8Array(ct),12);return {access_key:access,body:encode(out)}}
async function unseal(v,payload){if(typeof payload!=='string'||payload.length<40||payload.length>250000||!/^[A-Za-z0-9+/=]+$/.test(payload))throw Error('Invalid encrypted dashboard backup.');const {key}=await derive(v),a=decode(payload),raw=JSON.parse(decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),additionalData:encoder.encode('FullScopeHQ:v1')},key,a.slice(12))));if(raw?.version!==1)throw Error('Unsupported dashboard backup version.');return C.dashboard(raw)}
function local(storage){const read=(k,def)=>{try{return JSON.parse(storage.getItem(k)||'null')??def}catch{return def}};return C.dashboard({prefs:read('scopeSportsPrefs',{}),alerts:read('scopeSportsAlertsV1',{}),watches:{NBA:read('scopeProspectWatchV1:NBA',[]),NFL:read('scopeProspectWatchV1:NFL',[])}})}
function restore(storage,raw){const v=C.dashboard(raw),next={'scopeSportsPrefs':JSON.stringify(v.prefs),'scopeSportsAlertsV1':JSON.stringify(v.alerts),'scopeProspectWatchV1:NBA':JSON.stringify(v.watches.NBA),'scopeProspectWatchV1:NFL':JSON.stringify(v.watches.NFL)},previous={};for(let k of Object.keys(next))previous[k]=storage.getItem(k);try{for(let [k,val] of Object.entries(next))storage.setItem(k,val)}catch(e){for(let [k,val] of Object.entries(previous)){try{if(val===null)storage.removeItem(k);else storage.setItem(k,val)}catch{}}throw Error('Browser storage is unavailable. Current dashboard was not replaced.')}return v}
return {code,derive,seal,unseal,local,restore}
});
