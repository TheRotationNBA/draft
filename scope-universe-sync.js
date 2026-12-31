/* Separate encrypted Universe locker. No GM account, public rankings, staff data, or credentials enter this payload. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('node:crypto').webcrypto);else root.ScopeUniverseSync=factory(root.crypto)})(typeof window!=='undefined'?window:globalThis,function(crypto){
'use strict';
const keys=Object.freeze(['lineup:NBA','lineup:NFL','daily:NBA','daily:NFL','passportRewards','owner:NBA','owner:NFL','reading:sports','reading:cinema','watch','films']);
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),AAD=enc.encode('FullScopeUniverse:v1'),maxBytes=175000;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function tree(v,depth=0){
 if(depth>8)throw Error('Backup nesting is invalid.');
 if(v===null||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return v;
 if(typeof v==='string'){if(v.length>4000)throw Error('Backup text is too long.');return v}
 if(Array.isArray(v)){if(v.length>3000)throw Error('Backup list is too large.');return v.map(x=>tree(x,depth+1))}
 if(object(v)){const rows=Object.entries(v);if(rows.length>3000)throw Error('Backup object is too large.');let out=Object.create(null);for(const [k,x] of rows){if(k.length>150||['__proto__','prototype','constructor'].includes(k))throw Error('Invalid backup property.');out[k]=tree(x,depth+1)}return out}
 throw Error('Unsupported backup value.');
}
function normal(raw){
 if(!object(raw)||raw.version!==1||!object(raw.data)||Object.keys(raw.data).some(k=>!keys.includes(k)))throw Error('This is not a supported Universe backup.');
 const data=Object.create(null);
 for(const k of keys){if(!Object.hasOwn(raw.data,k))continue;const v=raw.data[k];
  const valid=k.startsWith('owner:')?v===null||object(v)&&typeof v.name==='string'&&typeof v.city==='string'&&typeof v.seed==='string'&&Array.isArray(v.history)&&v.history.length<=10:k.startsWith('daily:')?object(v):k==='passportRewards'?object(v)&&Array.isArray(v.collection)&&Array.isArray(v.claims):Array.isArray(v);
  if(!valid)throw Error('Backup data is invalid: '+k);
  if(k.startsWith('lineup:')&&(v.length>(k.endsWith('NBA')?5:11)||v.some(x=>typeof x!=='string')))throw Error('Invalid lineup');
  if(k.startsWith('reading:')&&v.some(x=>typeof x!=='string'||!/^https:\/\/(thefullscope|endcredittakes)\.substack\.com\/p\//.test(x)))throw Error('Invalid article bookmark');
  if(k==='watch'&&(v.length>200||v.some(x=>!object(x)||typeof x.id!=='string'||typeof x.title!=='string'||typeof x.date!=='string'||typeof x.done!=='boolean')))throw Error('Invalid watchlist');
  if(k==='films'&&(v.length>100||v.some(x=>!object(x)||typeof x.title!=='string'||typeof x.genre!=='string'||!['quality','appeal','revenue','profit'].every(y=>Number.isFinite(x[y])))))throw Error('Invalid film history');
  data[k]=tree(v);
 }
 const out={version:1,data};if(enc.encode(JSON.stringify(out)).length>maxBytes)throw Error('Your Universe backup is too large for the current free locker. No data was replaced.');return out;
}
function snapshot(storage){const data={};for(const k of keys){let v=storage.getItem('scopeUniverse:'+k);if(v!==null){try{data[k]=JSON.parse(v)}catch{throw Error('Local Universe data could not be read. No data was changed.')}}}return normal({version:1,data})}
function restore(storage,raw){const v=normal(raw),previous=new Map();for(const k of keys)previous.set(k,storage.getItem('scopeUniverse:'+k));try{for(const k of keys){let f='scopeUniverse:'+k;if(Object.hasOwn(v.data,k))storage.setItem(f,JSON.stringify(v.data[k]));else storage.removeItem(f)}}catch{for(const [k,x] of previous){let f='scopeUniverse:'+k;try{x===null?storage.removeItem(f):storage.setItem(f,x)}catch{}}throw Error('Browser storage is unavailable. Restore failed; previous data was restored where possible.')}return v}
function summary(raw){const v=normal(raw).data;return {cards:v.passportRewards?.collection?.length||0,lineups:(v['lineup:NBA']?.length||0)+(v['lineup:NFL']?.length||0),days:Object.keys(v['daily:NBA']||{}).length+Object.keys(v['daily:NFL']||{}).length,franchises:Number(!!v['owner:NBA'])+Number(!!v['owner:NFL']),seasons:(v['owner:NBA']?.history?.length||0)+(v['owner:NFL']?.history?.length||0),articles:(v['reading:sports']?.length||0)+(v['reading:cinema']?.length||0),watchlist:v.watch?.length||0,films:v.films?.length||0}}
const encode=a=>{let r='';for(let i=0;i<a.length;i+=8192)r+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(r)};
const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)),canonical=a=>'UN-'+encode(a).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const code=()=>canonical(crypto.getRandomValues(new Uint8Array(32)));
async function derive(v){if(typeof v!=='string'||!/^UN-[A-Za-z0-9_-]{43}$/.test(v))throw Error('Enter the complete UN- Universe code.');const a=decode(v.slice(3).replaceAll('-','+').replaceAll('_','/')+'=');if(a.length!==32||canonical(a)!==v)throw Error('Invalid Universe code.');
 const access=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode('FullScopeUniverse locker v1:'+v))),x=>x.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',a,'AES-GCM',false,['encrypt','decrypt']);return{access,key}}
async function seal(v,raw){const data=normal(raw),{access,key}=await derive(v),iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,enc.encode(JSON.stringify(data)))),out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return {access_key:access,body:encode(out)}}
async function unseal(v,body){if(typeof body!=='string'||body.length<40||body.length>250000||!/^[A-Za-z0-9+/]+={0,2}$/.test(body))throw Error('Invalid encrypted Universe backup.');const {key}=await derive(v),a=decode(body);return normal(JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),additionalData:AAD},key,a.slice(12)))))}
return {keys,normal,snapshot,restore,summary,code,derive,seal,unseal};
});
