/* Pure companion functions for The Full Scope HQ; no external services or user identifiers. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeHQCore=api})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const leagues=['NBA','NFL'], norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(), day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'});
function validDay(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;let d=new Date(v+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v}
function shift(v,n){if(!validDay(v)||!Number.isInteger(n))return day();let d=new Date(v+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
const bounded=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function dashboard(value){
 const a=value&&typeof value==='object'?value:{},p=a.prefs&&typeof a.prefs==='object'?a.prefs:{},a1=a.alerts&&typeof a.alerts==='object'?a.alerts:{};
 const teams=Array.isArray(p.teams)?[...new Set(p.teams.filter(v=>typeof v==='string'&&/^(NBA|NFL):[A-Z0-9]{2,4}$/.test(v)))].slice(0,62):[];
 const players=Array.isArray(p.players)?p.players.filter(x=>x&&leagues.includes(x.league)&&typeof x.name==='string'&&x.name.trim()&&/^[A-Z0-9]{2,4}$/.test(x.team)).slice(0,80).map(x=>({league:x.league,team:x.team,name:bounded(x.name,99),id:/^\d{1,12}$/.test(String(x.id))?String(x.id):''})):[];
 const ranks={},watches={};for(let l of leagues){ranks[l]=Array.isArray(p.ranks?.[l])?[...new Set(p.ranks[l].filter(v=>typeof v==='string'&&/^[A-Z0-9]{2,4}$/.test(v)))].slice(0,32):[];watches[l]=Array.isArray(a.watches?.[l])?[...new Set(a.watches[l].map(v=>bounded(v,100)).filter(Boolean))].slice(0,100):[]}
 const alerts={};for(let t of ['trade','injury','game','news'])alerts[t]=typeof a1[t]==='boolean'?a1[t]:true;
 alerts.seen=Array.isArray(a1.seen)?a1.seen.filter(v=>typeof v==='string'&&v.length<=350).slice(-250):[];
 return {version:1,prefs:{teams,players,ranks,sport:leagues.includes(p.sport)?p.sport:'NBA'},alerts,watches}
}
function phaseRows(rows,phase='all',follow=[],followOnly=false){
 return (Array.isArray(rows)?rows:[]).filter(g=>g&&['pre','in','post'].includes(g.phase)&&(phase==='all'||g.phase===phase)&&(!followOnly||follow.includes(g.s+':'+g.a)||follow.includes(g.s+':'+g.b))).sort((a,b)=>({in:0,pre:1,post:2}[a.phase]-{in:0,pre:1,post:2}[b.phase])||Date.parse(a.tip)-Date.parse(b.tip))
}
function vault(history,league,teams){
 const h=history||{},rows=[],names=new Map(teams.map(t=>[t.abbr,t.name]));for(let [team,v] of Object.entries(h.records?.[league]||{})){for(let r of v.records||[]){if(!Array.isArray(r)||r.length<3||typeof r[1]!=='string'||!Number.isFinite(Number(r[2])))continue;rows.push({type:'record',team,name:names.get(team)||team,category:String(r[0]),person:r[1],value:Number(r[2]),source:v.source})}}
 for(let row of h.finals?.[league]||[]){if(!Array.isArray(row)||row.length<4)continue;const [year,winner,runner,result]=row;rows.push({type:'final',team:winner,opponent:runner,name:row[4]||names.get(winner)||winner,person:row[5]||names.get(runner)||runner,category:league==='NBA'?'NBA Finals':'Super Bowl',year,value:result,source:h.sources?.[league]})}
 return rows;
}
function searchVault(rows,search,mode,team){const terms=norm(search).split(' ').filter(Boolean);return rows.filter(x=>(mode==='all'||mode===x.type)&&(!team||x.team===team||x.opponent===team)&&terms.every(q=>norm([x.type,x.team,x.opponent,x.name,x.person,x.category,x.value,x.year].join(' ')).includes(q)))}
function matchQuestion(q,snapshot,l,labels){
 const terms=norm(q);if(!terms||terms.length<3)return null;
 const league=/\bnfl\b|football|passing yards|rushing yards|receiving yards/.test(terms)?'NFL':/\bnba\b|basketball|rebounds|assists/.test(terms)?'NBA':l;
 const data=snapshot?.leagues?.[league];if(!data)return null;
 const teams=data.teams||[],matching=teams.filter(t=>terms.includes(norm(t.name))||new RegExp('(?:^| )'+norm(t.abbr)+'(?: |$)').test(terms)||terms.includes(norm(t.name).split(' ').at(-1))).sort((a,b)=>b.name.length-a.name.length);
 const known=labels[league]||[], stat=known.find(([k,n])=>terms.includes(norm(n))||terms.includes(norm(k)))||known.find(([k,n])=>terms.includes(norm(n).replace(/ per game| yards| percentage/g,'')));
 if(matching.length&&/record|rank|standing|wins|losses|team/.test(terms))return {kind:'team',league,teams:matching.slice(0,2)};
 if(stat&&/lead|most|top|highest|best|who/.test(terms))return {kind:'leaders',league,key:stat[0],label:stat[1]};
 if(matching.length)return {kind:'team',league,teams:matching.slice(0,2)};
 if(/standings|record|top team|best team|league rank/.test(terms))return {kind:'standings',league,teams:[...teams].filter(t=>Number.isInteger(t.leagueRank)).sort((a,b)=>a.leagueRank-b.leagueRank).slice(0,5)};
 return null;
}
function validCode(s){return typeof s==='string'&&/^HQ-[A-Za-z0-9_-]{43}$/.test(s)}
function dailyReminder(league,date,time,now=new Date()){
 if(!leagues.includes(league)||!validDay(date)||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!(now instanceof Date)||!Number.isFinite(+now))throw Error('Choose a valid reminder time.');
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const start=date.replace(/-/g,'')+'T'+time.replace(':','')+'00';
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Full Scope//Daily Scope Reminder//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:daily-scope-'+league.toLowerCase()+'@therotationnba.github.io','DTSTAMP:'+stamp,'DTSTART:'+start,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:The Daily Scope ('+league+')','DESCRIPTION:Open The Full Scope for your daily sports briefing.','URL:https://therotationnba.github.io/draft/sports-center.html?view=daily&league='+league,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Read The Daily Scope','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
}
return {leagues,norm,day,validDay,shift,dashboard,phaseRows,vault,searchVault,matchQuestion,validCode,dailyReminder}
});
