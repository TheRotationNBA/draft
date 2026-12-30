/* Full Scope Studio: transparent, deterministic sports calculations. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeStudio=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const leagues=['NBA','NFL'],norm=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const num=v=>v!==null&&v!==''&&v!==undefined&&Number.isFinite(Number(v))?Number(v):null;
const date=v=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v||''))return null;const d=new Date(v+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?d:null};
function shift(v,n){const d=date(v);if(!d)return '';d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function day(v){try{return new Date(v).toLocaleDateString('sv-SE',{timeZone:'America/New_York'})}catch{return ''}}
function record(v){const s=String(v||'').match(/^(\d+)-(\d+)(?:-(\d+))?$/);return s?{w:+s[1],l:+s[2],t:+(s[3]||0)}:null}
const pct=r=>{const n=r.w+r.l+r.t;return n?(r.w+r.t*.5)/n:0};
function project(teams,games,picks,league){
 const rows=new Map();for(const t of teams||[]){const r=record(t.record);if(r&&typeof t.abbr==='string')rows.set(t.abbr,{...t,base:{...r},...r,played:0})}
 const applied=new Set();for(const g of games||[]){if(!g||g.phase!=='pre'||applied.has(g.id)||!Object.prototype.hasOwnProperty.call(picks||{},g.id))continue;
 const a=rows.get(g.a),b=rows.get(g.b),choice=picks[g.id];if(!a||!b||a===b||!([g.a,g.b].includes(choice)||league==='NFL'&&choice==='TIE'))continue;
 applied.add(g.id);a.played++;b.played++;if(choice==='TIE'){a.t++;b.t++}else{const w=choice===g.a?a:b,l=w===a?b:a;w.w++;l.l++}
 }
 return [...rows.values()].map(r=>({...r,pct:pct(r),projection:r.w+'-'+r.l+(league==='NFL'&&r.t?'-'+r.t:''),delta:r.w-r.base.w})).sort((a,b)=>b.pct-a.pct||a.abbr.localeCompare(b.abbr));
}
function draftRows(book){if(!book||!Array.isArray(book.current)||!Array.isArray(book.prior))return[];const prior=new Map(book.prior.map((n,i)=>[norm(n),i+1])),seen=new Set();
 return book.current.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&Number.isInteger(x.rank)&&x.rank>0).flatMap(x=>{let k=norm(x.name);if(seen.has(k))return[];seen.add(k);let p=prior.get(k);return [{...x,previous:p??null,change:p==null?null:p-x.rank}]}).sort((a,b)=>a.rank-b.rank);
}
function gradePicks(rows,games){const lookup=new Map((games||[]).filter(g=>g?.phase==='post').map(g=>[String(g.id),g]));return (rows||[]).map(p=>{const g=lookup.get(String(p.id)),a=num(g?.sa),b=num(g?.sb);if(!g||p.a!==g.a||p.b!==g.b||g.s!==p.league||a===null||b===null)return {...p,result:'Pending / not verified'};const won=a===b?'TIE':a>b?g.a:g.b;return {...p,result:won===p.choice?'Correct':'Incorrect',actual:won,score:a+'–'+b}})}
function series(games,a,b){const rows=(games||[]).filter(g=>g?.phase==='post'&&((g.a===a&&g.b===b)||(g.a===b&&g.b===a))&&num(g.sa)!==null&&num(g.sb)!==null);let winsA=0,winsB=0,ties=0;for(const g of rows){const x=+g.sa,y=+g.sb;if(x===y)ties++;else if((x>y?g.a:g.b)===a)winsA++;else winsB++}return {rows,winsA,winsB,ties}}
function quarters(sides){if(!Array.isArray(sides)||sides.length!==2)return[];const n=Math.max(...sides.map(s=>Array.isArray(s.linescores)?s.linescores.length:0));let total=[0,0],out=[];for(let i=0;i<n;i++){const values=sides.map(s=>num(s.linescores?.[i]?.value??s.linescores?.[i]?.displayValue));if(values.some(v=>v===null||v<0))break;total=total.map((t,j)=>t+values[j]);out.push({period:i+1,values,cumulative:[...total],margin:total[0]-total[1]})}return out}
return {leagues,norm,num,date,shift,day,record,pct,project,draftRows,gradePicks,series,quarters};
});
