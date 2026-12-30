/* Full Scope competition: deterministic, fictional-credit franchise model. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeCompetitionCore=api})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const teams={NBA:'ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS'.split(' '),NFL:'ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LAC LAR LV MIA MIN NE NO NYG NYJ PHI PIT SEA SF TB TEN WSH'.split(' ')};
 const roles={NBA:['Lead guard','Wing','Wing defender','Forward','Center','Sixth man'],NFL:['Quarterback','Running back','Receiver','Offensive line','Pass rush','Secondary','Linebacker','Special teams']};
 const names={NBA:['Floor general','Two-way wing','Stretch forward','Rim protector','Scoring guard','Glass cleaner'],NFL:['Field general','Power runner','Route specialist','Pocket protector','Edge threat','Coverage ace','Run stopper','Versatile weapon']};
 const h=s=>{let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619)}return n>>>0};
 const rand=seed=>{let n=h(seed)||1;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296}};
 const round=n=>Math.round(n*10)/10,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const copy=s=>JSON.parse(JSON.stringify(s));
 const cap=s=>s.roster.reduce((n,p)=>n+p.cost,0);
 const minRoster=s=>s.sport==='NBA'?5:7;
 const payrollLimit=100;
 const player=(id,role,name,age,rating,cost,years,potential)=>({id,role,name,age,rating,cost,years,potential});
 function start(sport,team){
  if(!teams[sport]?.includes(team))throw Error('Choose a valid team.');
  const r=rand(sport+team+'legacy2027'),rr=roles[sport];
  return {version:1,sport,team,year:2027,season:1,roster:rr.map((role,i)=>player('init-'+i,role,'Veteran '+role,24+Math.floor(r()*9),65+Math.floor(r()*20),Math.round(55/rr.length)+Math.floor(r()*4),1+Math.floor(r()*3),1+Math.floor(r()*3))),drafted:false,traded:false,signings:0,picks:1,history:[],last:'New franchise · build your roster.'}
 }
 function offers(s){
  const r=rand(s.sport+s.team+s.year+'offers'),rr=roles[s.sport],nn=names[s.sport];
  const build=(kind,n)=>Array.from({length:n},(_,i)=>{let j=(s.season+i+(kind==='draft'?0:kind==='trade'?1:3))%rr.length,age=kind==='draft'?19+Math.floor(r()*4):24+Math.floor(r()*8);let rating=kind==='draft'?65+Math.floor(r()*13):74+Math.floor(r()*13);return player(kind+'-'+s.year+'-'+i,rr[j],nn[j%nn.length]+' '+(kind==='draft'?'prospect':kind==='trade'?'target':'free agent'),age,rating,kind==='draft'?4+i*2:11+i*4,kind==='draft'?3:2,kind==='draft'?3+Math.floor(r()*5):1+Math.floor(r()*3))});
  return {draft:build('draft',3),free:build('free',3),trade:build('trade',3)}
 }
 function ensure(s){if(!s||s.version!==1||!teams[s.sport]?.includes(s.team)||!Array.isArray(s.roster)||!Array.isArray(s.history)||s.year!==2026+s.season||s.season<1||s.season>11||s.roster.length>18||cap(s)>payrollLimit||s.roster.some(p=>!p.id||!Number.isFinite(p.rating)||!Number.isInteger(p.cost)||p.cost<0||!Number.isInteger(p.years)||p.years<1)||new Set(s.roster.map(p=>p.id)).size!==s.roster.length)throw Error('Invalid franchise save.');return s}
 function act(state,action,id,other){
  let s=copy(ensure(state));if(s.season>10)throw Error('Legacy completed. Start a new save.');
  const pool=offers(s),p=s.roster.find(x=>x.id===id),find=(list,key)=>list.find(x=>x.id===key);
  const add=x=>{if(!x||s.roster.some(y=>y.id===x.id))throw Error('Player unavailable.');s.roster.push(copy(x));if(s.roster.length>18||cap(s)>payrollLimit)throw Error('Not enough cap or roster space.');};
  if(action==='draft'){if(s.drafted||!s.picks)throw Error('No draft pick available.');const n=find(pool.draft,id);add(n);s.drafted=true;s.picks--;s.last='Drafted '+n.name;}
  else if(action==='sign'){if(s.signings>=2)throw Error('Two free-agent moves per season.');const n=find(pool.free,id);add(n);s.signings++;s.last='Signed '+n.name+' for '+n.years+' years.'}
  else if(action==='trade'){if(s.traded||!p)throw Error('Only one trade per season.');const n=find(pool.trade,other);if(!n)throw Error('Choose an available trade target.');if(p.rating+7<n.rating&&!s.picks)throw Error('Not enough trade value; add a draft pick or choose a closer target.');let spend=p.rating+7<n.rating;if(spend)s.picks--;s.roster=s.roster.filter(x=>x.id!==p.id);add(n);s.traded=true;s.last='Traded '+p.name+' for '+n.name+(spend?' and sent your draft pick.':'.')}
  else if(action==='extend'){if(!p||p.years!==1)throw Error('Only expiring contracts can be extended.');p.cost+=3;p.years=3;if(cap(s)>100)throw Error('Extension exceeds the model cap.');s.last='Extended '+p.name+' through '+(s.year+2)+'.'}
  else if(action==='reserve'){if(s.roster.length>=minRoster(s))throw Error('Emergency depth is only available below the minimum roster.');const role=roles[s.sport].find(x=>!s.roster.some(x2=>x2.role===x))||roles[s.sport][s.roster.length%roles[s.sport].length];let i=0;while(s.roster.some(x=>x.id==='reserve-'+s.year+'-'+i))i++;add(player('reserve-'+s.year+'-'+i,role,'Reserve '+role,25,55,4,1,1));s.last='Added a one-year emergency reserve for depth.'}
  else if(action==='release'){if(!p)throw Error('Player unavailable.');s.roster=s.roster.filter(x=>x.id!==id);s.last='Released '+p.name+'. This model has no dead cap.'}
  else throw Error('Unknown roster move.');
  return ensure(s)
 }
 function metrics(s){
  ensure(s);const active=[...s.roster].sort((a,b)=>b.rating-a.rating).slice(0,s.sport==='NBA'?8:10),average=active.length?active.reduce((n,p)=>n+p.rating,0)/active.length:0;
  const coverage=new Set(active.map(p=>p.role)).size/roles[s.sport].length,depth=clamp(active.length/minRoster(s),0,1),chemistry=round(coverage*70+depth*30);
  const rating=round(average*.78+chemistry*.22);
  const games=s.sport==='NBA'?82:17,winProb=clamp(.5+(rating-76)*.022,.18,.84);
  return {rating,chemistry,wins:round(games*winProb),cap:cap(s),room:100-cap(s),title:round(Math.pow(winProb, s.sport==='NBA'?8:4)*100)};
 }
 function simulate(state){
  const s=copy(ensure(state));if(s.season>10)throw Error('Legacy complete.');if(s.roster.length<minRoster(s))throw Error('Fill a minimum of '+minRoster(s)+' roster slots first.');
  const x=metrics(s),r=rand(s.team+s.sport+s.year+JSON.stringify(s.roster)),games=s.sport==='NBA'?82:17,p=x.wins/games;let wins=0;
  for(let i=0;i<games;i++)if(r()<p)wins++;
  let playoff=wins>=(s.sport==='NBA'?42:9),rounds=0;const goal=s.sport==='NBA'?4:3;
  if(playoff)for(let i=0;i<goal;i++){if(r()<clamp(p-.05*i,.22,.85))rounds++;else break}
  const title=rounds===goal;
  s.history.push({year:s.year,wins,losses:games-wins,playoff,rounds,title,rating:x.rating,payroll:x.cap});
  s.roster=s.roster.filter(p=>p.years>1).map(p=>({...p,age:p.age+1,years:p.years-1,rating:clamp(p.rating+(p.age<26?p.potential:p.age>=31?-2:1),50,95)}));
  s.year++;s.season++;s.drafted=false;s.traded=false;s.signings=0;s.picks=1;
  s.last=(title?'CHAMPIONS! ':playoff?'Playoff run: '+rounds+' round wins. ':'Missed the playoffs. ')+wins+'–'+(games-wins)+' · expiring contracts removed; players developed or aged.';
  return ensure(s)
 }
 function streak(history,today){const set=new Set(history.map(r=>r.day)),d=new Date(today+'T12:00:00Z');if(!set.has(today))d.setUTCDate(d.getUTCDate()-1);let n=0;while(set.has(d.toISOString().slice(0,10))){n++;d.setUTCDate(d.getUTCDate()-1)}return n}
 function badges(profile,legacy){const run=streak(profile.history||[],profile.day),titles=legacy?.history?.filter(x=>x.title).length||0;return [
  ['First whistle',profile.played>=1,'Complete a ranked challenge'],['Perfect six',profile.perfect>=1,'Score 600 without hints'],['Three-peat',run>=3,'Three consecutive challenge days'],['Weekly warrior',run>=7,'Seven consecutive challenge days'],['Century club',profile.points>=1000,'Earn 1,000 ranked points'],['Film scout',profile.history?.some(x=>x.breakdown?.Movies===100),'Perfect Script Flip daily question'],['Pro scout',profile.history?.some(x=>x.breakdown?.NBA===100&&x.breakdown?.NFL===100),'Perfect NBA and NFL questions on one day'],['The architect',(legacy?.history?.length||0)>=3,'Complete three Legacy seasons'],['Champion',titles>=1,'Win a Legacy title'],['Hot hands',(profile.takes?.correct||0)>=3,'Correct on three resolved Hot Takes']
 ]}
 function filterRanked(leaders,query='',mine=false){
  const q=String(query).trim().toLowerCase().replace(/^gm\s+/,'');
  return (Array.isArray(leaders)?leaders:[]).map((entry,i)=>({entry,rank:i+1})).filter(({entry})=>(!mine||entry.mine===true)&&(!q||String(entry.code||'').toLowerCase().includes(q)));
 }
 return {teams,roles,start,offers,act,metrics,simulate,ensure,streak,badges,minRoster,filterRanked}
});
