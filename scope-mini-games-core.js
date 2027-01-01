(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeMiniGames=Object.freeze(api)})(globalThis,()=>{'use strict';
const KEY='scopeMiniGamesV1',tools=['basketball','formation'];
const starts=()=>({basketball:{meter:0,direction:1,attempts:0,score:0},formation:{slots:['','','','',''],checked:false,success:false}});
function meterTick(g){let v=g.meter+g.direction*5,dir=g.direction;if(v>=100){v=100;dir=-1}if(v<=0){v=0;dir=1}return {...g,meter:v,direction:dir}}
function shot(g){if(g.attempts>=5)return g;return {...g,attempts:g.attempts+1,score:g.score+(g.meter>=45&&g.meter<=55?2:0)}}
const formationTokens=['Q','T','C','R','W'];
function formationCheck(slots){const valid=Array.isArray(slots)&&slots.length===5&&slots.every(x=>formationTokens.includes(x))&&new Set(slots).size===5;const pos=t=>slots.indexOf(t);const clues=[{text:'Each of the five tokens appears exactly once.',ok:valid},{text:'Center C occupies slot 3.',ok:slots[2]==='C'},{text:'Receiver R is immediately to the right of C.',ok:pos('C')!==-1&&pos('R')===pos('C')+1},{text:'Wing W is to the right of R.',ok:pos('R')!==-1&&pos('W')>pos('R')},{text:'Quarterback Q is to the left of T.',ok:pos('Q')!==-1&&pos('T')>pos('Q')}];return {clues,success:clues.every(c=>c.ok)}}
function formationMove(g,i,token){if(!Number.isInteger(i)||i<0||i>=5||!['',...formationTokens].includes(token))return g;const slots=g.slots.slice();slots[i]=token;return {...g,slots,checked:false,success:false}}
function formationVerify(g){return {...g,checked:true,success:formationCheck(g.slots).success}}

function record(k,g){return k==='formation'?Number(g.success):g.score||0}
function cleanRecords(x){const o={};for(const k of tools)if(Number.isSafeInteger(x?.[k])&&x[k]>=0&&x[k]<=30)o[k]=x[k];return o}
return {KEY,tools,starts,meterTick,shot,formationTokens,formationCheck,formationMove,formationVerify,record,cleanRecords}
});
