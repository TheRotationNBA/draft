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
// Fictional expansion draft: a scouting board for each season, no real players or cap claims.
const draftRules={NBA:{slots:5,budget:45,positions:['PG','SG','SF','PF','C']},NFL:{slots:8,budget:70,positions:['QB','RB','WR','TE','OL','DL','LB','DB']}};
function draftBoard(league,seed,year){
 const rules=draftRules[league];if(!rules||!Number.isInteger(year)||year<1||year>10)throw Error('Invalid expansion draft.');
 return rules.positions.flatMap((position,i)=>[0,1,2].map(j=>{
  const id=position+'-'+(j+1),n=hash(seed+':'+year+':'+id),rating=57+j*11+(n%9),potential=Math.min(99,rating+3+((n>>>7)%14)),cost=5+j*4+((n>>>12)%3),age=21+((n>>>18)%7);
  return {id,position,rating,potential,cost,age,role:j===0?'Development prospect':j===1?'Rotation contributor':'High-impact starter'};
 }));
}
function draftGrade(league,seed,year,ids){
 const rules=draftRules[league];if(!rules||!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.length>rules.slots)throw Error('Invalid draft selections.');
 const board=draftBoard(league,seed,year),rows=ids.map(id=>board.find(p=>p.id===id));if(rows.some(x=>!x))throw Error('Unknown draft prospect.');
 const cost=rows.reduce((a,p)=>a+p.cost,0),coverage=new Set(rows.map(p=>p.position)).size;
 if(cost>rules.budget)throw Error('Draft budget exceeded.');
 const rating=rows.length?Math.round(rows.reduce((a,p)=>a+p.rating,0)/rows.length):0;
 const bonus=rows.length?Math.min(.13,(rating/100)*.095*(coverage/rules.slots)+.035*(rows.length/rules.slots)):0;
 return {ids:ids.slice(),cost,coverage,rating,bonus};
}
// Fictional prospects carry forward for three additional seasons. Derive from saved draft history so older saves remain compatible.
function developmentRoster(league,seed,year,history=[]){
 const rules=draftRules[league];if(!rules||!Number.isInteger(year)||year<1||year>11||!Array.isArray(history))throw Error('Invalid development season.');
 const byYear=new Map();for(const row of history){if(row&&Number.isInteger(row.year)&&row.year>=1&&row.year<year&&!byYear.has(row.year))byYear.set(row.year,row)}
 const players=[];
 for(let drafted=Math.max(1,year-3);drafted<year;drafted++){
  const row=byYear.get(drafted);if(!Array.isArray(row?.draft?.ids))continue;
  let grade;try{grade=draftGrade(league,seed,drafted,row.draft.ids)}catch{continue}
  const board=draftBoard(league,seed,drafted);
  for(const id of grade.ids){
   const base=board.find(p=>p.id===id);let rating=base.rating;
   for(let y=drafted;y<year;y++){
    const allocation=byYear.get(y)?.allocation;
    let coach=0,scout=0;try{[,coach,scout]=allocations(allocation)}catch{}
    rating=Math.min(base.potential,rating+Math.floor((coach*.10+scout*.06)+(hash(seed+':development:'+drafted+':'+id+':'+y)%3)));
   }
   players.push({id:drafted+':'+id,prospectId:id,position:base.position,drafted,rating,potential:base.potential,age:base.age+year-drafted,seasonsRemaining:4-(year-drafted)});
  }
 }
 return players.sort((a,b)=>b.rating-a.rating||a.drafted-b.drafted||a.id.localeCompare(b.id));
}
function developmentGrade(league,seed,year,history=[]){
 const players=developmentRoster(league,seed,year,history),rules=draftRules[league],best=[];
 for(const position of rules.positions){const p=players.find(x=>x.position===position);if(p)best.push(p)}
 const rating=best.length?Math.round(best.reduce((s,p)=>s+p.rating,0)/best.length):0;
 const bonus=best.length?Math.min(.075,.075*(rating/100)*(best.length/rules.positions.length)):0;
 return {count:players.length,coverage:best.length,rating,bonus};
}
function season(team,values,seed,number,prev=0,picks=[],history=[]){
 const [roster,coach,scout,fan]=allocations(values);if(!['NBA','NFL'].includes(team)||!Number.isInteger(number)||number<1||number>10)throw Error('Invalid franchise season.');
 const draft=draftGrade(team,seed,number,picks),development=developmentGrade(team,seed,number,history);
 const games=team==='NBA'?82:17,random=(hash(seed+':'+number)%1000)/1000-.5;
 const quality=bounded(.27+roster*.006+coach*.0035+scout*.0025+Math.min(8,prev)*.013+random*.14+draft.bonus+development.bonus,.12,.85);
 const wins=bounded(Math.round(games*quality),0,games),support=bounded(Math.round(20+fan*.9+quality*30),0,100);
 return {year:number,wins,losses:games-wins,support,prospects:Math.min(8,Math.floor(scout/9)),credits:Math.round(35+support*.5+quality*30),allocation:values.slice(),...(development.count?{development:{count:development.count,coverage:development.coverage,rating:development.rating}}:{}),...(picks.length?{draft:{ids:draft.ids,cost:draft.cost,rating:draft.rating,coverage:draft.coverage}}:{})};
}
function film(values,seed,number){
 const [production,cast,marketing,development]=allocations(values);
 if(!Number.isInteger(number)||number<1||number>1000)throw Error('Invalid film project.');
 const quality=bounded(Math.round(22+production*.50+cast*.32+development*.63),0,100);
 const appeal=bounded(Math.round(20+marketing*.7+cast*.35+(hash(seed+':'+number)%31)-15),0,100);
 const revenue=Math.round(30+quality*.70+appeal*.95);
 return {quality,appeal,revenue,profit:revenue-100};
}
return{day,hash,index,shuffle,winner,runner,daily,result,streak,cleanName,allocations,draftRules,draftBoard,draftGrade,developmentRoster,developmentGrade,season,film}
});
