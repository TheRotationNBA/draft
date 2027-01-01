/* Fan Collection Lab: device-local spatial planning, priorities and private documentation. No appraisal or commerce. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeCollectionLab=api})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
const KEY='scopeCollectionLabV1',CL=80,clean=(v,n=100)=>typeof v==='string'?v.trim().replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n):'',id=v=>typeof v==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(v),date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
function label(v,name,n=100){let x=clean(v,n);if(!x)throw Error('Enter '+name+'.');return x}
function ident(v){if(!id(v))throw Error('Invalid local id.');return v}
function dim(v,min,max,name){let s=String(v??'').trim();if(!/^\d{1,4}(?:\.\d)?$/.test(s))throw Error(name+' must have at most one decimal.');let n=Math.round(Number(s)*10);if(!Number.isInteger(n)||n<min||n>max)throw Error(name+' is outside the allowed range.');return n}
const printable=n=>(n/10).toFixed(n%10?1:0),score=(v,name)=>{if(!/^[0-5]$/.test(String(v)))throw Error(name+' must be 0–5.');return Number(v)};
function shelf(raw){return {w:dim(raw.w,10,10000,'Shelf width'),h:dim(raw.h,10,10000,'Shelf height'),unit:['cm','in','units'].includes(raw.unit)?raw.unit:'units'}}
function piece(raw){return {id:ident(raw.id),name:label(raw.name,'an item label'),x:dim(raw.x,0,10000,'Left position'),y:dim(raw.y,0,10000,'Top position'),w:dim(raw.w,1,10000,'Item width'),h:dim(raw.h,1,10000,'Item height')}}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function fit(s,p,items=[]){if(p.x+p.w>s.w||p.y+p.h>s.h)throw Error('Item exceeds the entered shelf rectangle.');if(items.some(x=>x.id!==p.id&&overlaps(x,p)))throw Error('Item overlaps another planned rectangle.');return p}
function coverage(s,items){return Math.round(items.reduce((a,p)=>a+p.w*p.h,0)/(s.w*s.h)*1000)/10}
function priority(x){return {id:ident(x.id),name:label(x.name,'a wishlist item'),meaning:score(x.meaning,'Meaning'),focus:score(x.focus,'Collection fit'),space:score(x.space,'Display readiness'),note:clean(x.note,300)}}
const rank=x=>x.meaning*5+x.focus*3+x.space*2;
const areas=['Surface','Edges','Corners','Packaging','Display stability'],findings=['Not inspected','No issue observed','Observation noted','Not applicable'];
function inspection(x){let item=label(x.item,'an item label'),d=x.date;if(!date(d))throw Error('Enter a real inspection date.');let fields={};for(let a of areas){let v=x.fields?.[a];if(!findings.includes(v))throw Error('Select an observation for '+a+'.');fields[a]=v}return {id:ident(x.id),item,date:d,fields,note:clean(x.note,1000)}}
function comparison(a,b){if(a.item.toLowerCase()!==b.item.toLowerCase()||a.id===b.id)throw Error('Choose two different inspections of the same item.');return areas.map(k=>({area:k,earlier:a.fields[k],later:b.fields[k],changed:a.fields[k]!==b.fields[k]}))}
const sourceTypes=['Receipt or record','Photograph or label','Personal recollection','Certificate or statement','Other user-held source'],evidence=['Not reviewed','Reviewed personally','Unclear or incomplete'];
function source(x){if(!date(x.date))throw Error('Enter a real source date.');if(!sourceTypes.includes(x.type)||!evidence.includes(x.status))throw Error('Choose source type and review status.');return {id:ident(x.id),item:label(x.item,'an item label'),date:x.date,type:x.type,topic:label(x.topic,'a claim topic',80),claim:label(x.claim,'a source claim',300),status:x.status}}
function differences(rows){let groups=new Map();for(let r of rows){let key=JSON.stringify([r.item.toLowerCase(),r.topic.toLowerCase()]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}return [...groups.values()].filter(g=>new Set(g.map(r=>r.claim.trim().toLowerCase())).size>1)}
const events=['Acquired / received','Transferred internally','Documented','Moved / stored','Other user-recorded event'];
function custody(x){if(!date(x.date)||!events.includes(x.kind))throw Error('Enter a real event date and event type.');return {id:ident(x.id),item:label(x.item,'an item label'),date:x.date,kind:x.kind,note:label(x.note,'a factual personal note',300)}}
const storedDim=n=>printable(n);
function safeState(raw){let s={w:1000,h:600,unit:'cm'};try{s=shelf({w:storedDim(raw.shelf.w),h:storedDim(raw.shelf.h),unit:raw.shelf.unit})}catch{}
let pieces=[],seen=new Set();for(let r of Array.isArray(raw?.pieces)?raw.pieces.slice(0,CL):[]){try{let p=piece({...r,x:storedDim(r.x),y:storedDim(r.y),w:storedDim(r.w),h:storedDim(r.h)});if(!seen.has(p.id)){fit(s,p,pieces);seen.add(p.id);pieces.push(p)}}catch{}}
const accept=(rows,f,max=CL)=>{let out=[],ids=new Set();for(let r of Array.isArray(rows)?rows.slice(0,max):[]){try{let x=f(r);if(!ids.has(x.id)){ids.add(x.id);out.push(x)}}catch{}}return out};
return {shelf:s,pieces,wishlist:accept(raw?.wishlist,priority),inspections:accept(raw?.inspections,inspection,200),sources:accept(raw?.sources,source,200),custody:accept(raw?.custody,custody,200)}}
return {KEY,CL,clean,id,date,dim,printable,shelf,piece,fit,overlaps,coverage,priority,rank,areas,findings,inspection,comparison,sourceTypes,evidence,source,differences,events,custody,safeState}
});