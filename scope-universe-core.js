/* Original browser-local games. Historical questions use the dated franchise archive. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeUniverse=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const day=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);
const hash=s=>{let n=2166136261;for(let c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
const index=(seed,n)=>hash(seed)%n;
const shuffle=(arr,seed)=>arr.map((v,i)=>({v,k:hash(seed+':'+i)})).sort((a,b)=>a.k-b.k).map(x=>x.v);
const winner=r=>r[4]||r[1],runner=r=>r[5]||r[2];
function daily(history,date,league){
 const rows=(history?.finals?.[league]||[]).filter(r=>Number.isInteger(r[0])&&winner(r)&&runner(r));
 if(rows.length<8) return [];
 const choices=[...new Set(rows.map(winner))];
 return shuffle(rows,date+league+'questions').slice(0,3).map((r,i)=>{
  const correct=winner(r);
  const wrong=shuffle(choices.filter(x=>x!==correct),date+league+i+'wrong').slice(0,3);
  return {id:league+':'+date+':'+i,year:r[0],question:league==='NBA'?'Who won the '+r[0]+' NBA Finals?':'Who won the Super Bowl for the '+r[0]+' NFL season?',answer:correct,options:shuffle([correct,...wrong],date+i),detail:correct+' defeated '+runner(r)+' ('+r[3]+').'};
 });
}
function result(questions,answers){return questions.reduce((a,q)=>a+(answers?.[q.id]===q.answer?1:0),0)}
function streak(dates,current){
 const set=new Set(dates);let t=Date.parse(current+'T00:00:00Z'),n=0;if(!Number.isFinite(t))return 0;
 if(!set.has(current))t-=86400000;
 while(set.has(new Date(t).toISOString().slice(0,10))){n++;t-=86400000}return n;
}
const cleanName=s=>String(s||'').trim().slice(0,50);
const bounded=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function allocations(values){if(!Array.isArray(values)||values.length!==4||values.some(x=>!Number.isInteger(x)||x<0||x>100)||values.reduce((a,b)=>a+b,0)!==100)throw Error('Allocate exactly 100 credits across the four categories.');return values}
function season(team,values,seed,number,prev=0){
 const [roster,coach,scout,fan]=allocations(values);if(!['NBA','NFL'].includes(team)||!Number.isInteger(number)||number<1||number>10)throw Error('Invalid franchise season.');
 const games=team==='NBA'?82:17,random=(hash(seed+':'+number)%1000)/1000-.5;
 const quality=bounded(.27+roster*.006+coach*.0035+scout*.0025+Math.min(8,prev)*.013+random*.14,.12,.85);
 const wins=bounded(Math.round(games*quality),0,games),support=bounded(Math.round(20+fan*.9+quality*30),0,100);
 return {year:number,wins,losses:games-wins,support,prospects:Math.min(8,Math.floor(scout/9)),credits:Math.round(35+support*.5+quality*30),allocation:values.slice()};
}
function film(values,seed,number){
 const [production,cast,marketing,development]=allocations(values);
 if(!Number.isInteger(number)||number<1||number>1000)throw Error('Invalid film project.');
 const quality=bounded(Math.round(22+production*.50+cast*.32+development*.63),0,100);
 const appeal=bounded(Math.round(20+marketing*.7+cast*.35+(hash(seed+':'+number)%31)-15),0,100);
 const revenue=Math.round(30+quality*.70+appeal*.95);
 return {quality,appeal,revenue,profit:revenue-100};
}
return{day,hash,index,shuffle,winner,runner,daily,result,streak,cleanName,allocations,season,film}
});
