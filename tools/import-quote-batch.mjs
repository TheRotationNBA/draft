#!/usr/bin/env node
// Usage: node tools/import-quote-batch.mjs NBA approved.json [--write]
// Default is a dry run. Reviewer must check each attribution and publication right.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const [category,input,...flags]=process.argv.slice(2);
const categories=['NBA','NFL','Movies'];
if(!categories.includes(category)||!input||flags.some(f=>f!=='--write')){
 console.error('Usage: node tools/import-quote-batch.mjs NBA|NFL|Movies approved.json [--write]');process.exit(2);
}
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const target=path.join(root,'clubhouse.js');
const normalize=t=>String(t).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
const requireText=(v,min=1)=>typeof v==='string'&&v.trim().length>=min;
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const fail=message=>{throw new Error(message)};
try{
 const source=fs.readFileSync(target,'utf8'), start=source.lastIndexOf('const banks='), end=source.indexOf(';\nconst titles=',start);
 if(start<0||end<0)fail('Quote data markers missing; not modifying the file.');
 const banks=JSON.parse(source.slice(start+'const banks='.length,end));
 const rows=JSON.parse(fs.readFileSync(input,'utf8'));
 if(!Array.isArray(rows)||rows.length<1||rows.length>250)fail('Batch must contain 1–250 records.');
 const count=banks[category].length, milestone=250;
 if(count>=250||count+rows.length>milestone)fail('Batch would exceed next milestone '+milestone+'; split the input.');
 const existing=new Set(Object.values(banks).flat().map(r=>normalize(r[0])));
 const newRows=[];
 for(const [i,row] of rows.entries()){
  const prefix='Record '+(i+1)+': ';
  const kind=row?.kind||'quote';
  if(!['quote','context'].includes(kind))fail(prefix+'kind must be quote or context.');
  const prompt=kind==='context'?row?.prompt:row?.quote;
  if(!row||!requireText(prompt)||!normalize(prompt)||!requireText(row.answer))fail(prefix+'prompt (or quote) and answer required.');
  if(kind==='context'&&(/^['“”\"]|['“”\"]$/.test(prompt.trim())))fail(prefix+'original context clues must not be presented as dialogue.');
  if(!Array.isArray(row.hints)||row.hints.length!==3||!row.hints.every(h=>requireText(h))||new Set(row.hints.map(normalize)).size!==3)fail(prefix+'three distinct hints required.');
  if(row.hints.some(h=>normalize(h)===normalize(row.answer)))fail(prefix+'a hint discloses the exact answer.');
  let url;try{url=new URL(row.source)}catch{fail(prefix+'valid source URL required.')}
  if(url.protocol!=='https:')fail(prefix+'HTTPS attribution source required.');
  if(row.scope!==undefined&&(!['Pro','College'].includes(row.scope)||category==='Movies'))fail(prefix+'scope must be Pro or College for sports only.');
  if(!requireText(row.verifiedBy)||!date(row.verifiedOn)||!requireText(row.rightsBasis,8))fail(prefix+'reviewer, verification date and documented publication rights basis required.');
  const key=normalize(prompt);
  if(existing.has(key))fail(prefix+'duplicate question (including capitalization/punctuation variants).');
  // A longer/shorter version of the same speaker or film quote is a likely duplicate,
  // and must be reviewed before accepting it into the verified collection.
  const related=[...banks[category],...newRows].find(q=>normalize(q[1])===normalize(row.answer)&&Math.min(key.length,normalize(q[0]).length)>=8&&(key.includes(normalize(q[0]))||normalize(q[0]).includes(key)));
  if(related)fail(prefix+'possible duplicate excerpt for the same answer; review.');
  existing.add(key);
  newRows.push([prompt.trim(),row.answer.trim(),...row.hints.map(h=>h.trim()),url.href,{verifiedBy:row.verifiedBy.trim(),verifiedOn:row.verifiedOn,rightsBasis:row.rightsBasis.trim(),...(kind==='context'?{kind:'context',sourceType:category==='Movies'?'film-reference':'context-reference'}:{}),...(category==='Movies'?{}:{scope:row.scope||'Pro'})}]);
 }
 banks[category].push(...newRows);
 console.log(category+': '+count+' + '+newRows.length+' = '+banks[category].length+' / 250 unique rows (next milestone '+milestone+').');
 if(flags.includes('--write')){
  const updated=source.slice(0,start)+'const banks='+JSON.stringify(banks)+source.slice(end);
  // All validation has finished; never write a partially accepted batch.
  const temp=target+'.quote-import-tmp';fs.writeFileSync(temp,updated);fs.renameSync(temp,target);
  console.log('Wrote validated quote batch to clubhouse.js. Review diff and test before publishing.');
 }else console.log('Dry run only; no file changed. Use --write after editorial review.');
}catch(e){console.error(e.message);process.exit(1)}
