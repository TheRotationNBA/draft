/* Full Scope Playbook — original entertainment models, no real league transaction authority. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopePlaybookCore=api})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x)), sum=a=>a.reduce((n,x)=>n+x,0), clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), round=n=>Math.round(n*10)/10;
const hash=s=>{let n=2166136261;for(let c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0};
const rng=s=>{let n=hash(s)||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296}};
const shuffle=(arr,seed)=>{let a=[...arr],r=rng(seed);for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const historical=[
 {sport:'NBA',year:1984,source:'https://www.nba.com/news/history-draft',players:[[1,'Hakeem Olajuwon','C',99],[3,'Michael Jordan','G',100],[5,'Charles Barkley','F',98],[9,'Otis Thorpe','F',83],[11,'Kevin Willis','C',83],[16,'John Stockton','G',97],[19,'Bernard Thompson','G',68],[4,'Sam Perkins','F',86]]},
 {sport:'NBA',year:1996,source:'https://www.nba.com/news/30-years-later-why-1996-nba-draft-class-is-one-of-the-best-ever',players:[[1,'Allen Iverson','G',96],[2,'Marcus Camby','C',89],[4,'Stephon Marbury','G',88],[5,'Ray Allen','G',96],[13,'Kobe Bryant','G',100],[14,'Peja Stojaković','F',90],[15,'Steve Nash','G',98],[17,'Jermaine O’Neal','C',90],[20,'Žydrūnas Ilgauskas','C',86],[24,'Derek Fisher','G',79]]},
 {sport:'NBA',year:2003,source:'https://www.nba.com/news/history-draft',players:[[1,'LeBron James','F',100],[2,'Darko Miličić','C',65],[3,'Carmelo Anthony','F',95],[4,'Chris Bosh','F',94],[5,'Dwyane Wade','G',98],[6,'Chris Kaman','C',84],[18,'David West','F',88],[29,'Josh Howard','F',82],[47,'Mo Williams','G',83],[51,'Kyle Korver','G',85]]},
 {sport:'NBA',year:2011,source:'https://www.nba.com/news/history-draft',players:[[1,'Kyrie Irving','G',95],[4,'Tristan Thompson','C',80],[9,'Kemba Walker','G',88],[11,'Klay Thompson','G',94],[15,'Kawhi Leonard','F',98],[16,'Nikola Vučević','C',89],[19,'Tobias Harris','F',84],[30,'Jimmy Butler','F',95],[60,'Isaiah Thomas','G',83],[38,'Chandler Parsons','F',80]]},
 {sport:'NFL',year:2017,source:'https://www.profootballhof.com/football-history/nfl-draft-history/2020/2017',players:[[1,'Myles Garrett','EDGE',99],[2,'Mitchell Trubisky','QB',72],[6,'Jamal Adams','S',85],[8,'Christian McCaffrey','RB',97],[10,'Patrick Mahomes','QB',100],[11,'Marshon Lattimore','CB',90],[13,'Haason Reddick','EDGE',89],[27,'Tre’Davious White','CB',89],[30,'T.J. Watt','EDGE',99],[41,'Dalvin Cook','RB',89],[67,'Alvin Kamara','RB',93],[74,'Chris Godwin','WR',90]]},
 {sport:'NFL',year:2018,source:'https://www.profootballhof.com/football-history/nfl-draft-history/2020/2018',players:[[1,'Baker Mayfield','QB',87],[2,'Saquon Barkley','RB',97],[3,'Sam Darnold','QB',83],[4,'Denzel Ward','CB',91],[6,'Quenton Nelson','G',98],[7,'Josh Allen','QB',99],[8,'Roquan Smith','LB',97],[11,'Minkah Fitzpatrick','S',95],[12,'Vita Vea','DT',91],[32,'Lamar Jackson','QB',100],[36,'Shaquille Leonard','LB',92],[35,'Nick Chubb','RB',95]]},
 {sport:'NFL',year:2020,source:'https://www.profootballhof.com/football-history/nfl-draft-history/1960/2020',players:[[1,'Joe Burrow','QB',99],[4,'Andrew Thomas','T',90],[5,'Tua Tagovailoa','QB',87],[6,'Justin Herbert','QB',96],[7,'Derrick Brown','DT',91],[13,'Tristan Wirfs','T',98],[16,'A.J. Terrell','CB',90],[17,'CeeDee Lamb','WR',97],[22,'Justin Jefferson','WR',100],[25,'Brandon Aiyuk','WR',89],[26,'Jordan Love','QB',90],[53,'Jalen Hurts','QB',96]]}
];
const legends={
NBA:[['Magic Johnson','G',5,98],['Stephen Curry','G',5,99],['Michael Jordan','G',5,100],['Kobe Bryant','G',5,99],['Oscar Robertson','G',4,95],['John Stockton','G',3,92],['Dwyane Wade','G',4,96],['Allen Iverson','G',3,90],['LeBron James','F',5,100],['Larry Bird','F',5,98],['Tim Duncan','F',5,98],['Kevin Durant','F',4,97],['Kevin Garnett','F',4,96],['Charles Barkley','F',3,93],['Scottie Pippen','F',3,93],['Dirk Nowitzki','F',3,93],['Kareem Abdul-Jabbar','C',5,100],['Bill Russell','C',5,99],['Wilt Chamberlain','C',5,99],['Shaquille O’Neal','C',4,98],['Hakeem Olajuwon','C',4,98],['David Robinson','C',3,95],['Patrick Ewing','C',2,90],['Dikembe Mutombo','C',1,83],['Ray Allen','G',2,86],['Manu Ginóbili','G',1,84],['Klay Thompson','G',1,83],['Dennis Rodman','F',2,88],['Robert Horry','F',1,78],['Ben Wallace','C',2,87],['Paul Pierce','F',2,87]],
NFL:[['Tom Brady','QB',5,100],['Joe Montana','QB',4,98],['Peyton Manning','QB',4,98],['Patrick Mahomes','QB',5,99],['Dan Marino','QB',3,93],['Drew Brees','QB',3,94],['Walter Payton','RB',5,99],['Barry Sanders','RB',5,99],['Jim Brown','RB',5,100],['Emmitt Smith','RB',4,97],['LaDainian Tomlinson','RB',3,95],['Marshall Faulk','RB',3,94],['Jerry Rice','WR',5,100],['Randy Moss','WR',5,99],['Terrell Owens','WR',4,97],['Marvin Harrison','WR',3,94],['Larry Fitzgerald','WR',3,95],['Steve Largent','WR',2,89],['Tony Gonzalez','TE',4,97],['Rob Gronkowski','TE',5,98],['Shannon Sharpe','TE',3,92],['Antonio Gates','TE',2,91],['Lawrence Taylor','DEF',5,100],['Reggie White','DEF',5,99],['Deion Sanders','DEF',5,99],['Ray Lewis','DEF',4,97],['Ed Reed','DEF',4,97],['Aaron Donald','DEF',5,99],['Bruce Smith','DEF',3,95],['Rod Woodson','DEF',3,95],['Troy Polamalu','DEF',2,91],['Brian Urlacher','DEF',2,90],['Derrick Brooks','DEF',1,85],['Jason Witten','TE',1,83],['Frank Gore','RB',1,82],['Steve Smith Sr.','WR',1,83],['Kurt Warner','QB',1,86]]
};
const roles={NBA:{G:2,F:2,C:1},NFL:{QB:1,RB:1,WR:2,TE:1,DEF:2}};
function lineup(sport,players,limit){let counts={},cost=0,power=0;for(const p of players){if(!legends[sport].some(x=>x[0]===p[0])||players.filter(x=>x[0]===p[0]).length!==1)throw Error('Select unique players.');let row=legends[sport].find(x=>x[0]===p[0]);counts[row[1]]=(counts[row[1]]||0)+1;cost+=row[2];power+=row[3]}if(cost>limit)throw Error('Budget exceeded.');if(Object.keys(counts).some(k=>counts[k]>roles[sport][k]))throw Error('Position slots are full.');let complete=Object.entries(roles[sport]).every(([k,n])=>counts[k]===n);return {cost,power:players.length?round(power/players.length):0,counts,complete}}
const groups={NBA:['G','F','C'],NFL:['QB','RB','WR','TE','OL','DL','LB','DB','ST']};
function group(sport,p){let x=String(p).toUpperCase().split(/[-/]/)[0].trim();if(sport==='NBA')return x.includes('C')?'C':x.includes('G')?'G':'F';if(['QB','RB','WR','TE'].includes(x))return x;if(['FB','HB'].includes(x))return 'RB';if(['T','G','C','OL','OT','OG','IOL','LS'].includes(x))return 'OL';if(['DT','DE','DL','EDGE','NT'].includes(x))return 'DL';if(['LB','ILB','OLB'].includes(x))return 'LB';if(['CB','S','DB','FS','SS'].includes(x))return 'DB';return 'ST'}
const charge=(p,i)=>p.hits[i]??null;
function value(sport,p,i){let h=charge(p,i);if(h===null)return 54;if(p.id.startsWith('rook-'))return clamp((p.model||68)+Math.max(0,i-(p.draftYearIndex||0))*2,55,94);return clamp(60+11*Math.log2(1+h/1e6)+(sport==='NFL'&&group(sport,p.pos)==='QB'?5:0),60,99)}
function payroll(s){return sum(s.roster.map(p=>charge(p,s.year)||0))}
const startingSlots=sport=>sport==='NBA'?{G:2,F:2,C:1}:{QB:1,RB:1,WR:2,TE:1,OL:5,DL:4,LB:3,DB:4,ST:1};
function depth(s){
 const slots=startingSlots(s.sport),players=s.roster.filter(p=>charge(p,s.year)!==null);
 return Object.entries(slots).map(([position,target])=>{
  const ranked=players.filter(p=>group(s.sport,p.pos)===position).map(p=>({name:p.name,value:round(value(s.sport,p,s.year))})).sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name));
  return {position,target,known:ranked.length,filled:Math.min(target,ranked.length),gap:Math.max(0,target-ranked.length),starters:ranked.slice(0,target)};
 });
}
function stats(s){let on=s.roster.filter(p=>charge(p,s.year)!==null),by={};for(let p of on){let k=group(s.sport,p.pos);(by[k]??=[]).push(value(s.sport,p,s.year))}let slots=startingSlots(s.sport);let values=Object.entries(slots).flatMap(([k,n])=>Array.from({length:n},(_,i)=>(by[k]||[]).sort((a,b)=>b-a)[i]||50));let quality=round(sum(values)/values.length);return {payroll:payroll(s),budget:s.budgets[s.year],room:s.budgets[s.year]-payroll(s),unknown:s.roster.length-on.length,quality,coverage:Object.keys(by).length+'/'+Object.keys(slots).length,picks:s.rights.filter(x=>!x.used&&x.year>=2027+s.year&&!x.locked).length,grade:quality>=89?'A':quality>=82?'B':quality>=75?'C':quality>=68?'D':'F'}}
function start(data,sport,team){const d=data[sport],t=d?.teams[team];if(!t)throw Error('Choose a franchise.');let roster=t.roster.map(p=>({...clone(p),id:team+'-'+p.id,team}));let base=sum(roster.map(p=>p.hits[0]||0));let budget=sport==='NBA'?Math.max(base,d.ceiling-(t.other||0)):base+Math.max(0,t.space||0);
return {v:1,sport,team,year:0,roster,rights:t.rights.map((x,i)=>({...x,id:'pick-'+i,locked:x.locked||sport==='NBA'&&!/^[HI][A-Z]*$/.test(x.term)})),budgets:Array.from({length:5},(_,i)=>Math.round(budget*1.05**i)),history:[],moves:[],used:[],signed:[],drafted:[],scheme:sport==='NBA'?'Balanced':'Balanced',finished:false,initial:base}}
function offers(data,s,team){if(team===s.team||!data[s.sport].teams[team])return [];return data[s.sport].teams[team].roster.map(p=>({...clone(p),id:team+'-'+p.id,team})).filter(p=>charge(p,s.year)!==null&&!s.used.includes(p.id)&&!s.roster.some(x=>x.name===p.name))}
function trade(s,out,incoming){if(s.finished||s.moves.filter(m=>m.year===s.year&&m.kind==='trade').length>=3)throw Error('Trade window closed.');let p=s.roster.find(x=>x.id===out);if(!p||charge(p,s.year)===null||charge(incoming,s.year)===null||s.used.includes(incoming.id)||s.roster.some(x=>x.name===incoming.name))throw Error('Select valid known-charge players.');let after=payroll(s)-charge(p,s.year)+charge(incoming,s.year);if(after>s.budgets[s.year]&&after>payroll(s))throw Error('Modeled budget would be exceeded.');let delta=round(value(s.sport,incoming,s.year)-value(s.sport,p,s.year));if(delta>13)throw Error('Counterparty rejects: proposed upgrade is too large for a one-player deal.');s.roster=s.roster.filter(x=>x.id!==out).concat(clone(incoming));s.used.push(incoming.id,p.id);s.moves.push({year:s.year,kind:'trade',out:p.name,in:incoming.name,delta});return s}
// Run the exact sandbox rule engine against a clone. Do not write moves or
// change a saved roster until the manager explicitly executes the trade.
function previewTrade(s,out,incoming){
 const before=stats(s),beforeDepth=depth(s);
 try{
  if(!incoming)throw Error('Choose an available incoming player.');
  const copy=clone(s);
  trade(copy,out,incoming);
  return {ok:true,before,after:stats(copy),beforeDepth,afterDepth:depth(copy)};
 }catch(e){return {ok:false,before,beforeDepth,reason:e.message||'Trade unavailable.'}}
}
// Compare identical seasons against the original published snapshot. Both
// scenarios assume no additional moves; this is not a real league forecast.
function outlook(data,s){
 const current=clone(s),baseline=start(data,s.sport,s.team);
 while(!current.finished)advance(current);
 while(!baseline.finished)advance(baseline);
 return current.history.map((r,i)=>({season:r.season,played:i<s.history.length,current:r,baseline:baseline.history[i]}));
}
// Future classes are explicitly fictional archetypes, never claims about real prospects.
function draftClass(data,s){
 if(s.year===0)return data[s.sport].board.map(p=>({...p,fictional:false}));
 const roles=s.sport==='NBA'?['PG','SG','SF','PF','C']:['QB','RB','WR','TE','OT','EDGE','DT','LB','CB','S'];
 const rngClass=rng(s.sport+':'+(2027+s.year)+':fictional-prospects');
 return Array.from({length:s.sport==='NBA'?60:100},(_,i)=>{const pos=roles[i%roles.length];return {name:(2027+s.year)+' '+pos+' prospect '+(i+1),rank:i+1,pos,fictional:true,model:clamp(84-i*.24+rngClass()*4,61,88)}});
}
function draft(data,s,pickId,name){
 if(s.finished)throw Error('Career finished.');
 const p=s.rights.find(x=>x.id===pickId&&!x.locked&&!x.used&&x.year===2027+s.year),q=draftClass(data,s).find(x=>x.name===name);
 if(!p||!q||s.drafted.includes(name)||s.roster.some(x=>x.name===name))throw Error('Use an unencumbered current-class pick and an available prospect.');
 const hit=(s.sport==='NBA'?2e6:1e6)+Math.round(1e6*10/(q.rank+5));
 const hits=Array.from({length:s.budgets.length},(_,i)=>i>=s.year&&i<s.year+4?hit:null);
 if(payroll(s)+hit>s.budgets[s.year])throw Error('Not enough current modeled room. Future charges remain visible in the outlook.');
 p.used=true;s.drafted.push(name);s.roster.push({id:'rook-'+hash(name),name,pos:q.pos||'F',hits,team:s.team,model:q.model??clamp(82-q.rank*.4,60,82),draftYearIndex:s.year,projected:true,fictional:q.fictional});s.moves.push({year:s.year,kind:'draft',in:name,fictional:q.fictional});return s
}
function extensionOptions(s){
 if(s.finished||s.year===s.budgets.length-1)return [];
 return s.roster.filter(p=>charge(p,s.year)!==null&&p.hits.slice(s.year+1).every(x=>x==null));
}
function previewExtension(s,id,years,raise){
 const p=extensionOptions(s).find(x=>x.id===id);
 if(!p||!Number.isInteger(years)||years<1||years>3||!Number.isFinite(raise)||raise<0||raise>30)throw Error('Choose an eligible model contract and 1–3 additional years at a 0–30% raise.');
 const remaining=Math.min(years,s.budgets.length-1-s.year),hit=Math.round(charge(p,s.year)*(1+raise/100));
 const schedule=Array.from({length:remaining},(_,k)=>{const i=s.year+k+1;return {index:i,season:2026+i,hit,room:s.budgets[i]-sum(s.roster.map(x=>charge(x,i)||0))-hit}});
 return {ok:schedule.every(x=>x.room>=0),schedule,player:p.name,remaining};
}
function extend(s,id,years,raise){
 const plan=previewExtension(s,id,years,raise);
 if(!plan.ok)throw Error('Extension exceeds a future modeled budget.');
 const p=s.roster.find(x=>x.id===id);for(const row of plan.schedule)p.hits[row.index]=row.hit;
 p.projectedExtension=true;s.moves.push({year:s.year,kind:'extend',in:p.name,years:plan.remaining,raise});return s
}
function advance(s){if(s.finished)throw Error('Five-season career completed.');let m=stats(s),r=rng(s.sport+s.team+s.year+JSON.stringify(s.moves));let games=s.sport==='NBA'?82:17;let wins=clamp(Math.round(games*(.18+(m.quality-50)*.013)+(r()-.5)*games*.20),0,games);let rounds=wins/games>.54?Math.min(s.sport==='NBA'?4:4,Math.floor((m.quality-65)/8+r()*2)):0;rounds=clamp(rounds,0,4);let row={season:2026+s.year,wins,losses:games-wins,rounds,title:rounds===4,grade:m.grade,quality:m.quality,payroll:m.payroll,room:m.room};s.history.push(row);if(s.year===4){s.finished=true;return s}let expired=s.roster.filter(p=>charge(p,s.year+1)===null);s.roster=s.roster.filter(p=>charge(p,s.year+1)!==null);s.year++;s.moves.push({year:s.year,kind:'advance',expired:expired.length});return s}
function sign(s,p){if(s.finished||!p||s.roster.some(x=>x.name===p.name)||s.signed.filter(x=>x.year===s.year).length>=3)throw Error('Signing limit or duplicate.');const hit=charge(p,s.year);if(hit===null||payroll(s)+hit>s.budgets[s.year])throw Error('Known charge and budget required.');s.roster.push({...clone(p),projected:true});s.used.push(p.id);s.signed.push({year:s.year,name:p.name});s.moves.push({year:s.year,kind:'sign',in:p.name});return s}
function coach(sport,players,scheme,against){let by={};players.forEach(p=>by[group(sport,p.pos)]=(by[group(sport,p.pos)]||0)+1);let cov=Object.keys(by).length;let strengths=sport==='NBA'?{Balanced:cov,'Pace & space':(by.G||0)*1.2+(by.F||0),'Interior defense':(by.C||0)*2+(by.F||0)}:{Balanced:cov,'Pass first':(by.QB||0)*2+(by.WR||0)+(by.OL||0),'Run heavy':(by.RB||0)*2+(by.OL||0),'Pressure defense':(by.DL||0)*1.5+(by.LB||0)+(by.DB||0)};
let fit=clamp(round((strengths[scheme]||0)*9+(against===scheme?5:0)),0,100);return {coverage:cov,fit,assessment:fit>=75?'Strong fit':fit>=50?'Balanced fit':'Needs positional depth'}}
function bracket(arr,seed,choice){if(arr.length<2||(arr.length&(arr.length-1)))throw Error('Use a power of two.');let state={round:1,remaining:[...arr],winners:[],history:[],seed,done:false};return state}
function bracketPick(s,index){if(s.done||![0,1].includes(index))throw Error('Invalid matchup.');let [a,b]=s.remaining.splice(0,2);let win=[a,b][index];s.winners.push(win);s.history.push({round:s.round,a,b,win});if(!s.remaining.length){if(s.winners.length===1){s.done=true;s.champion=s.winners[0]}else{s.round++;s.remaining=s.winners;s.winners=[]}}return s}
const letter=n=>n>=95?'A+':n>=90?'A':n>=85?'B':n>=75?'C':'D';
return {historical,legends,roles,groups,group,clone,rng,shuffle,hash,lineup,start,stats,payroll,value,offers,trade,previewTrade,depth,outlook,draftClass,draft,extensionOptions,previewExtension,extend,advance,sign,coach,bracket,bracketPick,letter,charge,round}
});
