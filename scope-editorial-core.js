/* Source-attributed editorial popularity + original promo cards. No tracking or remote posting. */
;((root)=>{
'use strict';
const metricNames=Object.freeze(['Unique readers','Article views']),sourceLabel='The Full Scope Substack publisher report';
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const day=()=>new Date().toISOString().slice(0,10);
const count=x=>Number.isSafeInteger(x)&&x>=0&&x<=999999999999;
const known=catalog=>new Map((Array.isArray(catalog)?catalog:[]).filter(p=>typeof p?.slug==='string'&&slugPattern.test(p.slug)&&typeof p.title==='string').map(p=>[p.slug,p]));
const source=v=>typeof v==='string'&&/^(?:the full scope )?substack (?:dashboard|publisher dashboard|analytics dashboard|report|publisher report)$/i.test(v.trim());
function articleSlug(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='thefullscope.substack.com'||u.port||u.username||u.password||u.search||u.hash)return null;const m=u.pathname.match(/^\/p\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);return m?.[1]||null}catch{return null}
}
function eligibleReports(rows,catalog){
 const posts=known(catalog),groups=new Map();
 for(const r of rows||[]){
  const slug=articleSlug(r?.link),p=posts.get(slug);
  if(!p||r.title!==p.title||!source(r.source)||!metricNames.includes(r.metric)||!iso(r.start)||!iso(r.end)||r.start>r.end||!count(r.count))continue;
  // Distinct actual source report labels must not be silently combined.
  const key=JSON.stringify([r.source.trim().toLowerCase(),r.metric,r.start,r.end]);
  if(!groups.has(key))groups.set(key,{source:r.source,metric:r.metric,start:r.start,end:r.end,rows:[],invalid:false});
  const group=groups.get(key);if(group.rows.some(q=>q.slug===slug)){group.invalid=true;continue}
  group.rows.push({slug,count:r.count});
 }
 return [...groups.values()].filter(g=>!g.invalid&&g.rows.length>=2);
}
function validateSnapshot(s,catalog,today=day()){
 if(s===null)return null;
 if(!s||s.schema!==1||s.source!==sourceLabel||s.coverage!=='reported-catalog-articles'||!metricNames.includes(s.metric)||!iso(s.start)||!iso(s.end)||!iso(s.approvedOn)||!iso(today)||s.start>s.end||s.end>s.approvedOn||s.approvedOn>today||!Array.isArray(s.articles)||s.articles.length<2||s.articles.length>100)return null;
 const posts=known(catalog),seen=new Set(),rows=[];
 for(const x of s.articles){if(!x||!posts.has(x.slug)||seen.has(x.slug)||!count(x.count))return null;seen.add(x.slug);rows.push({slug:x.slug,count:x.count})}
 rows.sort((a,b)=>b.count-a.count||posts.get(a.slug).title.localeCompare(posts.get(b.slug).title));
 return {schema:1,source:sourceLabel,coverage:'reported-catalog-articles',metric:s.metric,start:s.start,end:s.end,approvedOn:s.approvedOn,articles:rows};
}
function prepareSnapshot(group,catalog,today=day()){
 if(!group||group.invalid||!source(group.source))throw Error('Select actual, comparable Substack publisher-report evidence.');
 const s=validateSnapshot({schema:1,source:sourceLabel,coverage:'reported-catalog-articles',metric:group.metric,start:group.start,end:group.end,approvedOn:today,articles:group.rows},catalog,today);
 if(!s)throw Error('The report must include at least two distinct verified catalog articles with valid counts from the same completed reporting period.');
 return s;
}
function ranked(s,catalog,today=day()){
 const valid=validateSnapshot(s,catalog,today);if(!valid)return [];
 const posts=known(catalog);let rank=0,previous;
 return valid.articles.map((r,i)=>{if(i===0||r.count!==previous)rank=i+1;previous=r.count;return {rank,count:r.count,post:posts.get(r.slug)}});
}
function articleURL(slug){if(typeof slug!=='string'||!slugPattern.test(slug))throw Error('Invalid article');return 'https://thefullscope.substack.com/p/'+slug}
function wrapText(title,measure,maxWidth){
 const words=String(title).split(/\s+/).filter(Boolean),rows=[];let line='';
 for(const word of words){const combined=line?line+' '+word:word;if(measure(combined)<=maxWidth){line=combined;continue}if(line){rows.push(line);line=''}let tail='';for(const ch of word){if(tail&&measure(tail+ch)>maxWidth){rows.push(tail);tail=''}tail+=ch}line=tail}
 if(line)rows.push(line);return rows;
}
const api={metricNames,sourceLabel,articleSlug,eligibleReports,validateSnapshot,prepareSnapshot,ranked,articleURL,wrapText};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeEditorialGrowth=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
