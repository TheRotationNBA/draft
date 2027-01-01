/* Executable, dependency-injected staged HTTP adapter; never deployed. */
'use strict';const A=require('./weekly-recap-account.cjs'),W=require('./weekly-recap-delivery.cjs');
const ACCOUNT='/scope-weekly-recap',UNSUB='/weekly-recap-unsubscribe',limit=16384;
const baseHeaders={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const reply=(data,status=200,headers={})=>new Response(data==null?null:JSON.stringify(data),{status,headers:{...baseHeaders,'Content-Type':'application/json; charset=utf-8',...headers}});
async function body(req){if(Number(req.headers.get('content-length'))>limit)throw Error('oversize');let text=await req.text();if(text.length>limit)throw Error('oversize');return text}
const safeToken=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v)?v:'';
function handler({authenticate,store,config,provider,allowedOrigin='https://therotationnba.github.io'}){if(typeof authenticate!=='function'||!store)throw Error('Server authentication and store required');return async req=>{
 const url=new URL(req.url),method=req.method,origin=req.headers.get('origin'),path=url.pathname;
 if(path.endsWith(ACCOUNT)){
 const cors=origin===allowedOrigin?{'Access-Control-Allow-Origin':allowedOrigin,'Vary':'Origin'}:{};if(origin&&origin!==allowedOrigin)return reply({error:'Origin not permitted.'},403);
 if(method==='OPTIONS')return new Response(null,{status:204,headers:{...baseHeaders,...cors,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Max-Age':'600'}});
 if(method!=='POST')return reply({error:'Method not allowed.'},405,cors);
 if(!/^Bearer [^\s]{10,12000}$/.test(req.headers.get('authorization')||''))return reply({error:'Approved account required.'},403,cors);
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'JSON required.'},415,cors);
 try{let data=JSON.parse(await body(req));if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==2||!Object.hasOwn(data,'op')||!Object.hasOwn(data,'payload'))return reply({error:'Invalid request.'},400,cors);let r=await A.accountRequest({authenticate:()=>authenticate(req),store,config,provider,op:data.op,payload:data.payload});let {status,...result}=r;return reply(result,status,cors)}catch{return reply({error:'Request unavailable or invalid.'},400,cors)}
 }
 if(path.endsWith(UNSUB)){
 let raw=safeToken(url.searchParams.get('token'));
 if(method==='GET'){const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Weekly recap unsubscribe</title><main><h1>Turn off weekly recap emails?</h1><p>To confirm, select Unsubscribe. Visiting this page alone does not change your settings.</p><form method="post" action="'+UNSUB+'"><input type="hidden" name="token" value="'+raw+'"><button name="List-Unsubscribe" value="One-Click">Unsubscribe</button></form></main></html>';return new Response(html,{status:200,headers:{...baseHeaders,'Content-Type':'text/html; charset=utf-8'}})}
 if(method!=='POST')return reply({error:'Method not allowed.'},405);
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('content-type')||''))return reply({error:'Form required.'},415);
 try{let form=new URLSearchParams(await body(req));if(!raw)raw=safeToken(form.get('token'));let r=await W.unsubscribe({store,raw,method:'POST',oneClick:form.get('List-Unsubscribe')==='One-Click'});return r.status===204?new Response(null,{status:204,headers:baseHeaders}):reply({error:'Confirmation required.'},r.status)}catch{return reply({error:'Request unavailable.'},400)}
 }
 return reply({error:'Not found.'},404)
}}
module.exports={handler};
