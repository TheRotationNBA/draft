;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeCoachLab=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
const clean=(s,n=100)=>String(s??'').trim().slice(0,n);
const roster={
 NBA:[['PG',320,310],['SG',466,255],['SF',174,255],['PF',405,170],['C',320,110]],
 NFL:[['QB',320,310],['RB',320,355],['WR1',65,245],['WR2',575,245],['TE',460,245],['LT',250,245],['LG',285,245],['C',320,245],['RG',355,245],['RT',390,245],['WR3',160,245]]
};
const board=s=>({sport:roster[s]?s:'NBA',name:'',players:(roster[s]||roster.NBA).map(([id,x,y])=>({id,x,y,route:[]}))});
function move(p,x,y){return {...p,x:clamp(x,20,620),y:clamp(y,22,378)}}
function route(p,x,y){if(p.route.length>=12)return p;return {...p,route:[...p.route,{x:clamp(x,20,620),y:clamp(y,22,378)}]}}
function shotZone(x,y){const dx=Math.abs(Number(x)-320),dy=Math.abs(Number(y)-45),r=Math.hypot(dx,dy);if(r<=66)return 'Rim';if(dx<=100&&dy<=150)return 'Paint';if(dx>=255||r>=265)return 'Three';return 'Midrange'}
function shotValue(zone){return zone==='Three'?3:2}
function shotStats(rows){let made=0,points=0,threes=0;const zones={Rim:[0,0],Paint:[0,0],Midrange:[0,0],Three:[0,0]};for(const r of rows){if(!zones[r.zone])continue;zones[r.zone][1]++;if(r.made){zones[r.zone][0]++;made++;points+=shotValue(r.zone);if(r.zone==='Three')threes++}}const n=Object.values(zones).reduce((a,b)=>a+b[1],0);return {made,n,points,fg:n?100*made/n:0,efg:n?100*(made+.5*threes)/n:0,zones}}
function newDrive(start=25){const yard=clamp(start,1,99);return {yard,down:1,toGo:Math.min(10,100-yard),plays:[],status:'In progress'}}
function play(d,kind,yards){if(d.status!=='In progress')return d;const p={...d,plays:[...d.plays]},n=kind==='Punt'||kind==='Turnover'||kind==='Field goal attempt'?0:clamp(Math.round(yards),-99,99);
p.plays.push({down:d.down,toGo:d.toGo,from:d.yard,kind,yards:n});
if(kind==='Punt'||kind==='Turnover'||kind==='Field goal attempt'){p.status=kind==='Field goal attempt'?'Field goal attempt recorded':kind==='Punt'?'Punt recorded':'Turnover recorded';return p}
p.yard=clamp(d.yard+n,0,100);if(p.yard===100){p.status='Goal line reached';return p}if(p.yard===0){p.status='Own goal line reached';return p}if(n>=d.toGo){p.down=1;p.toGo=Math.min(10,100-p.yard)}else{p.down=d.down+1;p.toGo=Math.min(100-p.yard,d.toGo-n);if(p.down>4){p.down=4;p.status='Turnover on downs'}}return p}
function csv(rows){const esc=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'"+String(v??'').slice(0,1)).replace(/"/g,'""')+'"';return rows.map(r=>r.map(esc).join(',')).join('\r\n')}
return {clamp,clean,board,move,route,shotZone,shotValue,shotStats,newDrive,play,csv};
});
