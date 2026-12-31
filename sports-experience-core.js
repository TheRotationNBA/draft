/* The Full Scope — transparent comparison, alert and achievement helpers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeExperienceCore=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const text=x=>typeof x==='string'?x.trim().slice(0,220):'',num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
const clean=x=>text(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function alertType(title){let s=clean(title);return /\b(injury|injured|injuries|questionable|concussion|surgery|injury report|out for|out of|ruled out|doubtful)\b/.test(s)?'injury':/\b(trade|trades|traded|signing|signings|signs|signed|waived|waives|release|released|free agent|extension)\b/.test(s)?'trade':'news'}
const id=(type,l,title,when)=>[type,l,clean(title),String(when||'').slice(0,10)].join(':').slice(0,340);
function alertPrefs(storage){const out={trade:true,injury:true,game:true,news:true,seen:[]};try{let o=JSON.parse(storage.getItem('scopeSportsAlertsV1'));for(let k of ['trade','injury','game','news'])if(typeof o?.[k]==='boolean')out[k]=o[k];if(Array.isArray(o?.seen))out.seen=o.seen.filter(x=>typeof x==='string'&&x.length<=340).slice(-250)}catch{}return out}
/* Prepare the existing site worker only after opt-in. Bounded waiting avoids a stuck alert panel. */
async function alertWorker(serviceWorker,timeout=2500){
 if(!serviceWorker)return null;
 let timer;
 try{
  const get=async()=>{let reg=await serviceWorker.getRegistration();if(reg?.active)return reg;if(!reg)reg=await serviceWorker.register('./rotation-worker.js');return reg?.active?reg:await serviceWorker.ready};
  return await Promise.race([get(),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout)})]);
 }catch{return null}finally{clearTimeout(timer)}
}
async function sendAlert(row,{serviceWorker,Notification,enabled,open,worker=alertWorker}){
 if(!row||!['NBA','NFL'].includes(row.league)||typeof row.title!=='string'||typeof row.id!=='string'||!enabled()||Notification?.permission!=='granted')return false;
 const title='The Full Scope · '+row.league,options={body:row.title.slice(0,180),tag:row.id.slice(0,340),icon:'./full-scope.svg',data:{kind:'scope-sports-alert',league:row.league}};
 const reg=await worker(serviceWorker);
 if(!enabled()||Notification?.permission!=='granted')return false;
 try{if(reg?.active){await reg.showNotification(title,options);return true}}catch{}
 if(!enabled()||Notification?.permission!=='granted')return false;
 try{const note=new Notification(title,options);note.onclick=()=>{note.close();open('./sports-center.html?view=my&league='+row.league)};return true}catch{return false}
}
function compareTeams(a,b,defs){return defs.map(([key,label,src,low,unit])=>{let x=a?.metrics?.[key],y=b?.metrics?.[key],u=num(x?.value),v=num(y?.value),delta=u==null||v==null?null:u-v;return{key,label,unit:unit||'',a:u,b:v,rankA:num(x?.rank),rankB:num(y?.rank),delta,better:delta==null||Math.abs(delta)<1e-8?null:((delta>0)!==!!low?'a':'b')}})}
function compareCareer(a,b,year){const result=[];for(let ca of a?.categories||[]){const cb=b?.categories?.find(x=>x.name===ca.name),ra=ca.rows?.find(x=>x.year===year),rb=cb?.rows?.find(x=>x.year===year);if(!cb||!ra||!rb)continue;let columns=ca.cols.flatMap((c,i)=>{let j=cb.cols.findIndex(x=>x.key===c.key),u=ra.stats[i],v=rb.stats[j];return j<0||u==null||v==null?[]:[{key:c.key,label:c.name||c.label,a:String(u),b:String(v)}]});if(columns.length)result.push({name:ca.name,label:ca.label,season:ra.season,rows:columns})}return result}
function achievements(storage){let result={career:null,activity:[],best:[]};try{const s=JSON.parse(storage.getItem('scopePlaybookV1')||'{}');const p=s?.takeover;if(p&&Array.isArray(p.history)){let h=p.history.filter(x=>Number.isFinite(x?.season)&&Number.isFinite(x?.wins)&&Number.isFinite(x?.losses));result.career={seasons:h.length,titles:h.filter(x=>x.title===true).length,last:h.at(-1)||null}}if(Array.isArray(s?.activity))result.activity=s.activity.slice(0,5).flatMap(x=>text(x?.title)?[{title:text(x.title),detail:text(x.detail),date:text(x.date),score:['number','string'].includes(typeof x.score)?String(x.score).slice(0,30):''}]:[])}catch{}for(let sport of ['NBA','NFL','Movies'])try{let n=Number(storage.getItem('scopeQuoteBest:'+sport));if(Number.isFinite(n)&&n>0)result.best.push({sport,score:n})}catch{}return result}
function depthGroups(roster,l,reported=[]){const stats=new Map(reported.map(x=>[String(x.id),x.values||{}])),sortMetric=(p,group)=>{let s=stats.get(String(p.id))||{};return num(s[l==='NBA'?'pointsPerGame':group==='QB'?'passingYards':group==='RB'?'rushingYards':['WR','TE'].includes(group)?'receivingYards':['DL','LB','DB'].includes(group)?'totalTackles':''])};let g=l==='NBA'?['Guards','Wings / forwards','Centers','Other']:['QB','RB','WR','TE','OL','DL','LB','DB','Special teams','Other'];let rows=Object.fromEntries(g.map(k=>[k,[]]));for(let p of roster){let pos=String(p.pos||'').toUpperCase();let k=l==='NBA'?(/C/.test(pos)?'Centers':/F/.test(pos)?'Wings / forwards':/G/.test(pos)?'Guards':'Other'):/^QB/.test(pos)?'QB':/^(RB|FB|HB)/.test(pos)?'RB':/^WR/.test(pos)?'WR':/^TE/.test(pos)?'TE':/^(OT|OG|C$|G$|T$|OL|IOL)/.test(pos)?'OL':/^(DE|DT|DL|NT|EDGE)/.test(pos)?'DL':/^(LB|ILB|OLB|MLB)/.test(pos)?'LB':/^(CB|S$|FS|SS|DB)/.test(pos)?'DB':/^(K|P|LS)/.test(pos)?'Special teams':'Other';rows[k].push({...p,sortMetric:sortMetric(p,k)})}return g.map(k=>({group:k,players:rows[k].sort((a,b)=>(b.sortMetric??-Infinity)-(a.sortMetric??-Infinity)||String(a.name).localeCompare(String(b.name)))})).filter(x=>x.players.length)}
return {alertType,id,alertPrefs,alertWorker,sendAlert,compareTeams,compareCareer,achievements,depthGroups};
});
