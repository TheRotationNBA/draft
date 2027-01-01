/* Original teaching examples; verified pro-rule references reviewed Dec 31, 2026. */
;(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeLiteracy=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const KEY='scopeSportsLiteracyV1',views=['nba-clock','nfl-clock','nba-box','nfl-box','catch'];
const sources={
 nba7:{title:'NBA Official, Rule 7 — Shot clock',url:'https://official.nba.com/rule-no-7-24-second-clock/'},
 nba5:{title:'NBA Official, Rule 5 — Scoring and timing',url:'https://official.nba.com/rule-no-5-scoring-and-timing/'},
 nbaStats:{title:'NBA Stats glossary — FG%, eFG%, TS%',url:'https://www.nba.com/stats/help/glossary'},
 nfl:{title:'NFL Football Operations — 2026 official rules, Rules 4 and 8',url:'https://operations.nfl.com/rules-officiating/2026-nfl-rulebook'},
 nflPdf:{title:'2026 NFL Official Playing Rules (full PDF)',url:'https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf'},
 nflStats:{title:'NFL 2026 Record & Fact Book — passing statistics',url:'https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2026/2026-Record-and-Fact-Book.pdf'},
 nflNet:{title:'NFL club media guide — gross and net passing distinction',url:'https://static.www.nfl.com/league/apps/league-site/media-guides/2025/GB.pdf#page=104'},
 nflBasic:{title:'NFL Football Operations — football terms',url:'https://operations.nfl.com/rules-officiating/nfl-football-basics/football-terms'}
};
const nbaScenarios=[
 {name:'Deflected pass',quarter:2,game:130,shot:12,event:'A pass is knocked out by the defender after 5 seconds. No foul or change of possession.',elapsed:5,type:'deflect',why:'The offense keeps its existing shot-clock balance; the whistle stops game timing.',rule:'Rule 7, II and IV; Rule 5, V',refs:['nba7','nba5']},
 {name:'Own rebound',quarter:3,game:260,shot:6,event:'The shot touches the rim and the same offense collects the rebound after a total of 4 seconds. Play continues.',elapsed:4,type:'oreb',why:'A rim-contact miss followed by the shooting team’s recovery starts a fresh 14-second shot clock.',rule:'Rule 7, IV(d)',refs:['nba7']},
 {name:'Clean steal',quarter:1,game:210,shot:10,event:'The defense secures a clean steal after 5 seconds. There is no whistle.',elapsed:5,type:'steal',why:'A new possession normally receives a 24-second shot clock. The game clock keeps running.',rule:'Rule 7, IV(c)',refs:['nba7']},
 {name:'Late-period steal',quarter:4,game:17,shot:8,event:'The defender gains control after 3 seconds. There is no stoppage.',elapsed:3,type:'steal',why:'With at most 24 seconds left in the period, a new possession ordinarily has no active shot clock; the period clock governs.',rule:'Rule 7, II(9)',refs:['nba7']},
 {name:'Frontcourt kicked ball',quarter:2,game:80,shot:4,event:'A defender deliberately kicks the ball after 2 seconds. The offense will inbound in its frontcourt.',elapsed:2,type:'frontcourt',why:'For this frontcourt defensive violation, the shot clock becomes the greater of the remaining balance or 14 seconds.',rule:'Rule 7, IV(e)',refs:['nba7']},
 {name:'Frontcourt foul, plenty of time',quarter:3,game:314,shot:19,event:'A regular, non-shooting defensive foul occurs after 2 seconds. The offense retains the ball and will inbound in the frontcourt. No free throws.',elapsed:2,type:'frontcourt',why:'The remaining 17 seconds already exceeds the 14-second minimum, so it is retained.',rule:'Rule 7, IV(e)',refs:['nba7']},
 {name:'Airball, offense recovers',quarter:2,game:200,shot:6,event:'A shot misses the rim; the offense retrieves it after 4 total seconds. No whistle.',elapsed:4,type:'airball',why:'No rim contact and no new possession means no shot-clock reset.',rule:'Rule 7, IV(b)',refs:['nba7']},
 {name:'Made basket late in fourth',quarter:4,game:78,shot:12,event:'The offense makes an ordinary field goal after 4 seconds. No foul. The other team is about to inbound.',elapsed:4,type:'made',why:'In the closing two minutes of regulation, a made field goal stops the game clock. The next possession has a fresh shot-clock allotment.',rule:'Rule 5, V; Rule 7, IV(c)',refs:['nba5','nba7']}
];
function nbaOutcome(s){const game=s.game-s.elapsed,left=s.shot-s.elapsed;let shot=left,owner='A',status='running';
 if(s.type==='deflect')status='stopped';
 if(s.type==='oreb')shot=14;
 if(s.type==='steal'||s.type==='made'){shot=game<=24?'off':24;owner='B';if(s.type==='made')status='stopped'}
 if(s.type==='frontcourt'){shot=Math.max(14,left);status='stopped'}
 return{game,shot,owner,status};
}
const nflScenarios=[
 {name:'Routine inbounds tackle',quarter:3,game:480,timeout:3,event:'A runner is tackled in bounds after six seconds. No penalty, timeout or change of possession.',elapsed:6,type:'inbounds',why:'The game clock keeps running after an ordinary inbounds tackle; the usual between-play clock is 40 seconds.',rule:'Rule 4, §4 and §6',refs:['nfl','nflPdf']},
 {name:'Incomplete pass',quarter:4,game:86,timeout:2,event:'A legal forward pass falls incomplete after four seconds. Nothing else stops play.',elapsed:4,type:'incomplete',why:'The incompletion stops game timing until the ensuing snap. It does not itself require the shorter administrative play clock.',rule:'Rule 4, §3, §4(f), §6',refs:['nfl','nflPdf']},
 {name:'Out of bounds, third quarter',quarter:3,game:408,timeout:3,event:'A runner goes out of bounds after five seconds. No turnover or foul.',elapsed:5,type:'early-oob',why:'The clock stops at the boundary, then normally restarts when the referee makes the ball ready in this part of the game.',rule:'Rule 4, §3 Art. 2(a), §4(c), §6',refs:['nfl','nflPdf']},
 {name:'Out of bounds, late fourth',quarter:4,game:290,timeout:2,event:'A runner goes out of bounds after six seconds, inside the final five minutes of the second half.',elapsed:6,type:'late-oob',why:'In this late-half window, the clock remains stopped until the next snap.',rule:'Rule 4, §3 Art. 2(a)(3), §4(c), §6',refs:['nfl','nflPdf']},
 {name:'Charged team timeout',quarter:4,game:74,timeout:2,event:'An inbounds play lasts four seconds. Two more seconds run off before the offense is granted a timeout while the ball is dead.',elapsed:6,type:'timeout',why:'The charged timeout consumes one available team timeout, stops game timing until the snap and gives a 25-second administrative play clock.',rule:'Rule 4, §3, §5 and §6',refs:['nfl','nflPdf']},
 {name:'Two-minute warning',quarter:4,game:125,timeout:1,event:'Between downs, the running game clock reaches the two-minute mark. Officials signal the warning; no team calls timeout.',elapsed:5,type:'warning',why:'The automatic stoppage does not charge a team timeout. The next snap restarts game timing and the administrative play clock is 25 seconds.',rule:'Rule 4, §4(h), §6 Art. 2(c)',refs:['nfl','nflPdf']},
 {name:'Change of possession',quarter:2,game:340,timeout:3,event:'An interception return ends in bounds after seven seconds. There are no penalties.',elapsed:7,type:'turnover',why:'Game timing stops after the possession-changing down. The new offense will start a 25-second play clock; game timing resumes on the snap.',rule:'Rule 4, §3, §4(i), §6 Art. 2(a)',refs:['nfl','nflPdf']}
];
function nflOutcome(s){const game=s.game-s.elapsed;let restart='running',play=40,timeout=s.timeout;
 if(['incomplete','late-oob','timeout','warning','turnover'].includes(s.type))restart='snap';if(s.type==='early-oob')restart='ready';
 if(['timeout','warning','turnover'].includes(s.type))play=25;
 if(s.type==='timeout')timeout--;
 return{game,restart,play,timeout};
}
const catchScenarios=[
 {name:'Secure catch and turn',story:'A receiver controls the ball above the turf, plants both feet in bounds, then tucks the ball and turns upfield while maintaining control. No unusual circumstance.',facts:['yes','yes','yes','no'],why:'All ordinary catch elements are clearly present.'},
 {name:'Only one foot',story:'A receiver controls the pass before it touches the ground. A single foot touches in bounds; the other lands outside. No other body part touched in bounds, and no defender carried the player out. The receiver holds the ball.',facts:['yes','no','unknown','no'],why:'A single foot alone does not fulfill the usual inbounds requirement.'},
 {name:'Ball reaches the ground first',story:'The receiver briefly juggles the pass; it hits the turf before secure control. Both feet are inside the boundary. No special circumstance.',facts:['no','yes','no','no'],why:'The player never gained secure control before the ball reached the turf, so the ordinary criteria fail.'},
 {name:'Knee in bounds',story:'A receiver controls the ball before ground contact, lands on a knee inside the boundary, and holds the ball long enough to tuck it away. No defender carried the receiver.',facts:['yes','yes','yes','no'],why:'An inbounds knee qualifies as body contact beyond the hands; two feet are not the only way to satisfy that element.'},
 {name:'Falls before completing the process',story:'The receiver initially controls the ball and gets both feet down, but dives, loses it on impact before any football action or enough time to perform one, and it strikes the ground before recovery. No exceptional ruling.',facts:['yes','yes','no','no'],why:'The final control/action part of the catch process was not completed before loss of possession.'},
 {name:'Carried across the boundary',story:'A receiver controls the pass. An opponent holds the receiver up and carries them outside before a foot or other qualifying body part reaches the ground. That special fact is explicit.',facts:['yes','no','unknown','yes'],why:'The ordinary checklist alone is insufficient: Rule 8-1-3 Note 5 contains a special held-up-and-carried-out provision that can deem this complete.'},
 {name:'Missing camera evidence',story:'The replay clearly shows initial ball control, but the boundary foot contact and subsequent control are obscured. No special circumstance can be established.',facts:['yes','unknown','unknown','unknown'],why:'Missing evidence does not justify inventing a completed or incomplete pass from this hypothetical description.'}
];
const catchFields=['Control before the ball reaches the ground','Qualifying inbounds body contact','Football action or enough maintained control to perform it','Special rule or exception involved'];
function catchResult(f){if(!Array.isArray(f)||f.length!==4||f.some(x=>!['yes','no','unknown'].includes(x)))return 'review';if(f[3]!=='no')return 'review';if(f.slice(0,3).includes('no'))return 'incomplete';if(f.slice(0,3).includes('unknown'))return 'review';return 'complete'}
const examplesNBA=[{twoM:6,twoA:10,threeM:0,threeA:2,ftM:4,ftA:4},{twoM:2,twoA:6,threeM:4,threeA:6,ftM:2,ftA:2}];
const examplesNFL=[{cmp:24,att:32,yds:192,td:2,int:1,sacks:3,sackYds:21,conv:5,third:12},{cmp:14,att:28,yds:224,td:1,int:0,sacks:1,sackYds:6,conv:3,third:10}];
const nbaFields=[['twoM','2-point makes'],['twoA','2-point attempts'],['threeM','3-point makes'],['threeA','3-point attempts'],['ftM','Free throw makes'],['ftA','Free throw attempts']];
const nflFields=[['cmp','Completions'],['att','Pass attempts'],['yds','Gross passing yards'],['td','Passing touchdowns'],['int','Interceptions thrown'],['sacks','Sacks taken'],['sackYds','Yards lost on sacks'],['conv','Team 3rd-down conversions'],['third','Team 3rd-down attempts']];
function integer(v,min=0,max=999){return v!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null}
const ratio=(a,b)=>b===0?null:a/b,percent=(a,b)=>{const v=ratio(a,b);return v===null?null:100*v};
function nbaBox(input){const v={};for(const [k] of nbaFields){v[k]=integer(input[k],0,150);if(v[k]===null)return{error:'Enter whole numbers from 0 to 150 in every field.'}}if(v.twoM>v.twoA||v.threeM>v.threeA||v.ftM>v.ftA)return{error:'Makes cannot exceed attempts.'};const fgm=v.twoM+v.threeM,fga=v.twoA+v.threeA,points=2*v.twoM+3*v.threeM+v.ftM;return{fgm,fga,points,fg:percent(fgm,fga),efg:percent(fgm+0.5*v.threeM,fga),ts:percent(points,2*(fga+0.44*v.ftA)),ft:percent(v.ftM,v.ftA)}}
function nflBox(input){const v={};for(const [k] of nflFields){const min=k==='yds'?-999:0,max=k==='yds'||k==='sackYds'?999:150;v[k]=integer(input[k],min,max);if(v[k]===null)return{error:'Enter whole numbers in the labeled ranges; yards may be negative.'}}if(v.cmp>v.att||v.td>v.cmp||v.int>v.att-v.cmp||v.conv>v.third||(!v.cmp&&v.yds!==0)||(!v.sacks&&v.sackYds!==0))return{error:'Check completions, attempts, touchdowns, interceptions, sacks and conversions for a consistent line.'};return{completion:percent(v.cmp,v.att),ypa:ratio(v.yds,v.att),tdRate:percent(v.td,v.att),intRate:percent(v.int,v.att),net:v.yds-v.sackYds,thirdRate:percent(v.conv,v.third)}}
function round(v,places=1){return v==null?'—':Number(v).toFixed(places)}
function matches(actual,guess,tolerance=0.11){if(actual==null)return String(guess).trim()==='—'||String(guess).trim().toLowerCase()==='n/a';return String(guess).trim()!==''&&Number.isFinite(Number(guess))&&Math.abs(actual-Number(guess))<=tolerance}
function fresh(){return {version:1,progress:{'nba-clock':{},'nfl-clock':{},catch:{}},nba:examplesNBA.map(x=>({...x})),nfl:examplesNFL.map(x=>({...x}))}}
function normalize(v){const d=fresh();if(!v||v.version!==1)return d;for(const [k,list] of [['nba-clock',nbaScenarios],['nfl-clock',nflScenarios],['catch',catchScenarios]])for(let i=0;i<list.length;i++)if(v.progress?.[k]?.[i]===true)d.progress[k][i]=true;for(const [k,fields] of [['nba',nbaFields],['nfl',nflFields]])if(Array.isArray(v[k])&&v[k].length===2)d[k]=v[k].map((x,i)=>Object.fromEntries(fields.map(([key])=>[key,typeof x?.[key]==='number'||typeof x?.[key]==='string'&&x[key].length<=8?x[key]:d[k][i][key]])));return d}
function load(s){try{return normalize(JSON.parse(s.getItem(KEY)||'null'))}catch{return fresh()}}
function save(s,v){try{s.setItem(KEY,JSON.stringify(normalize(v)));return true}catch{return false}}
return{KEY,views,sources,nbaScenarios,nbaOutcome,nflScenarios,nflOutcome,catchScenarios,catchFields,catchResult,examplesNBA,examplesNFL,nbaFields,nflFields,nbaBox,nflBox,matches,round,fresh,load,save};
});