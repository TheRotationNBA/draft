(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeParty=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopePartyMakerV1',tools=['quiz','pairs','tiers','score','words'],tierNames=['S','A','B','C','D','Unranked'];
const defaults=()=>({quiz:{title:'Game Night Quiz',cards:[{prompt:'Which shape has three sides?',options:['Triangle','Square','Circle'],answer:0},{prompt:'Which item measures time?',options:['Ruler','Clock','Compass'],answer:1},{prompt:'Which color is made by combining red and blue paint?',options:['Yellow','Green','Purple'],answer:2}]},pairs:{title:'Find the Pair',cards:[['Basket','Hoop'],['Film','Screen'],['Book','Page'],['Clock','Time']]},tiers:{title:'Our Game Night Favorites',entries:[{text:'Board games',tier:'Unranked'},{text:'Movie night',tier:'Unranked'},{text:'Trivia',tier:'Unranked'},{text:'Charades',tier:'Unranked'}]},score:{title:'Friendly Game Night',teams:['Team One','Team Two'],rounds:[[0,0]]},words:{title:'Forbidden Words',cards:[{word:'Sunrise',forbidden:['Morning','Sun','Sky']},{word:'Popcorn',forbidden:['Movie','Corn','Snack']},{word:'Basketball',forbidden:['Hoop','Court','Ball']}]}});
const str=(x,n,f='')=>typeof x==='string'?[...x.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ')].slice(0,n).join(''):f;
const list=(x,max)=>Array.isArray(x)?x.slice(0,max):[];
const score=x=>Number.isInteger(x)?Math.max(-999,Math.min(999,x)):0;
const answer=x=>Number.isInteger(x)&&x>=0&&x<3?x:0;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
function clean(raw){
 const d=defaults(),s=object(raw)?raw:{};
 for(const k of tools){const x=s[k];if(!object(x))continue;d[k].title=str(x.title,50,d[k].title);
 if(k==='quiz'&&Array.isArray(x.cards))d[k].cards=list(x.cards,30).filter(object).map(v=>({prompt:str(v.prompt,150),options:[0,1,2].map(i=>str(v.options?.[i],70)),answer:answer(v.answer)}));
 if(k==='pairs'&&Array.isArray(x.cards))d[k].cards=list(x.cards,12).filter(Array.isArray).map(v=>[str(v[0],40),str(v[1],40)]);
 if(k==='tiers'&&Array.isArray(x.entries))d[k].entries=list(x.entries,30).filter(object).map(v=>({text:str(v.text,50),tier:tierNames.includes(v.tier)?v.tier:'Unranked'}));
 if(k==='score'){
  if(Array.isArray(x.teams)&&x.teams.length>=2)d[k].teams=list(x.teams,8).map(v=>str(v,32));
  if(Array.isArray(x.rounds))d[k].rounds=list(x.rounds,20).filter(Array.isArray).map(r=>d[k].teams.map((_,i)=>score(r[i])));
  if(!d[k].rounds.length)d[k].rounds=[d[k].teams.map(()=>0)];
 }
 if(k==='words'&&Array.isArray(x.cards))d[k].cards=list(x.cards,30).filter(object).map(v=>({word:str(v.word,65),forbidden:[0,1,2].map(i=>str(v.forbidden?.[i],40))}));
 }
 return d
}
const distinct=v=>new Set(v.map(s=>String(s).trim().toLocaleLowerCase())).size===v.length;
function ready(k,g){
 if(k==='quiz')return g.cards.length>0&&g.cards.every(q=>q.prompt.trim()&&q.options.every(a=>a.trim())&&distinct(q.options));
 if(k==='pairs'){const flat=g.cards.flat();return g.cards.length>=2&&flat.every(x=>x.trim())&&distinct(flat)}
 if(k==='words')return g.cards.length>0&&g.cards.every(q=>[q.word,...q.forbidden].every(a=>a.trim())&&distinct([q.word,...q.forbidden]));
 return true
}
function shuffle(a,rng=Math.random){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(rng()*(i+1))));[r[i],r[j]]=[r[j],r[i]]}return r}
function pairBoard(g,rng){if(!ready('pairs',g))return [];return shuffle(g.cards.flatMap((x,id)=>x.map((text,side)=>({id,side,text,key:id+'-'+side}))),rng)}
function scoreTotals(g){return g.teams.map((_,i)=>g.rounds.reduce((a,r)=>a+score(r[i]),0))}
function importGame(k,text){
 if(!tools.includes(k)||typeof text!=='string'||text.length>90000)throw Error('File is too large or invalid.');
 let x;try{x=JSON.parse(text)}catch{throw Error('Choose a valid Party Maker JSON file.')}
 if(!object(x)||x.format!=='full-scope-party-maker'||x.version!==1||x.tool!==k||!object(x.game))throw Error('This file is not a matching Party Maker export.');
 const g=x.game;if(typeof g.title!=='string')throw Error('Missing title.');
 const good=(a,max,min=0)=>Array.isArray(a)&&a.length>=min&&a.length<=max;
 const sized=(v,n)=>typeof v==='string'&&[...v].length<=n;
 if(k==='quiz'&&(!good(g.cards,30)||g.cards.some(v=>!object(v)||!sized(v.prompt,150)||!good(v.options,3,3)||v.options.some(x=>!sized(x,70))||answer(v.answer)!==v.answer)))throw Error('Quiz deck is invalid or exceeds limits.');
 if(k==='pairs'&&(!good(g.cards,12)||g.cards.some(v=>!good(v,2,2)||v.some(x=>!sized(x,40)))))throw Error('Matching deck is invalid or exceeds limits.');
 if(k==='tiers'&&(!good(g.entries,30)||g.entries.some(v=>!object(v)||!sized(v.text,50)||!tierNames.includes(v.tier))))throw Error('Tier board is invalid or exceeds limits.');
 if(k==='score'&&(!good(g.teams,8,2)||g.teams.some(v=>!sized(v,32))||!good(g.rounds,20,1)||g.rounds.some(v=>!good(v,g.teams.length,g.teams.length)||v.some(x=>score(x)!==x))))throw Error('Score sheet is invalid or exceeds limits.');
 if(k==='words'&&(!good(g.cards,30)||g.cards.some(v=>!object(v)||!sized(v.word,65)||!good(v.forbidden,3,3)||v.forbidden.some(x=>!sized(x,40)))))throw Error('Word deck is invalid or exceeds limits.');
 if(!sized(g.title,50))throw Error('Title exceeds limit.');
 return clean({[k]:g})[k]
}
function exportGame(k,g){if(!tools.includes(k))throw Error('Unknown tool');return JSON.stringify({format:'full-scope-party-maker',version:1,tool:k,game:clean({[k]:g})[k]},null,2)}
function tierText(g){return g.title+'\n'+tierNames.map(t=>t+': '+g.entries.filter(v=>v.tier===t).map(v=>v.text).join(' · ')).join('\n')}
function scoreText(g){const totals=scoreTotals(g);return g.title+'\n'+g.teams.map((t,i)=>t+': '+totals[i]+' points ('+g.rounds.map(r=>score(r[i])).join(', ')+')').join('\n')}
return {KEY,tools,tierNames,defaults,clean,ready,shuffle,pairBoard,scoreTotals,importGame,exportGame,tierText,scoreText}
});
