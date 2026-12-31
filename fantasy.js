/* Pure, private report calculations from finalized league score records. */
;((root)=>{
 const finite=n=>typeof n==='number'&&Number.isFinite(n),round=n=>Math.round(n*100)/100;
 function periodReport({me,participants,scoring,format,pointTotals={},matches=[],medianEnabled=false,eliminated=false,playoff=false,starterScores=[]}){
  const ids=[...new Set((participants||[]).filter(i=>Number.isInteger(i)&&i>0))];
  if(!ids.includes(me))return {available:false,reason:'Your team was not participating in this finalized period.'};
  if(!['Points','Categories'].includes(scoring))return {available:false,reason:'The scoring format is unavailable.'};
  const rows=(matches||[]).filter(x=>Array.isArray(x)&&x.length>=4&&ids.includes(x[0])&&ids.includes(x[1])&&x[0]!==x[1]&&finite(x[2])&&finite(x[3]));
  if(format!=='Guillotine'&&!rows.some(x=>x[0]===me||x[1]===me))return {available:false,reason:'No completed head-to-head result was recorded for your team.'};
  const byTeam=new Map(ids.map(i=>[i,[]]));
  for(const [a,b,x,y] of rows){byTeam.get(a).push({opponent:b,score:x,against:y});byTeam.get(b).push({opponent:a,score:y,against:x})}
  const scores=ids.map(i=>{const team=byTeam.get(i);const score=scoring==='Points'?pointTotals[i]:team.length?round(team.reduce((s,x)=>s+x.score,0)/team.length):null;return {i,score}});
  if(scores.some(x=>!finite(x.score)))return {available:false,reason:'The finalized league score breakdown is incomplete.'};
  scores.sort((a,b)=>b.score-a.score||a.i-b.i);
  const score=scores.find(x=>x.i===me).score,rank=1+scores.filter(x=>x.score>score).length,tied=scores.filter(x=>x.score===score).length>1,record={wins:0,losses:0,ties:0};
  for(const x of byTeam.get(me))record[x.score>x.against?'wins':x.score<x.against?'losses':'ties']++;
  const ordered=scores.map(x=>x.score).sort((a,b)=>a-b),middle=Math.floor(ordered.length/2),median=medianEnabled&&scoring==='Points'&&!playoff?round(ordered.length%2?ordered[middle]:(ordered[middle-1]+ordered[middle])/2):null;
  const starters=scoring==='Points'?starterScores.filter(x=>typeof x?.name==='string'&&finite(x.score)).map(x=>({name:x.name,score:round(x.score)})).sort((a,b)=>b.score-a.score).slice(0,3):[];
  return {available:true,score,rank,tied,field:scores.length,grade:['A','B','C','D'][Math.min(3,Math.floor(4*(rank-1)/scores.length))],unit:scoring==='Points'?'fantasy points':'categories won per opponent',record,matches:byTeam.get(me),median,medianResult:median===null?null:score>median?'Win':score<median?'Loss':'Tie',starters,eliminated:Boolean(eliminated),playoff:Boolean(playoff),format};
 }
 function csvCell(value){let x=String(value??'');if(typeof value==='string'&&(/^[\s]*[=+@-]/.test(x)||/^[\t\r\n]/.test(x)))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}
 function historyCSV(reports){const head=['Period','Status','Rank','Field','Grade','Score','Units','Wins','Losses','Ties','Median result'];return [head,...reports.map(({label,report:r})=>r.available?[label,'Finalized',r.rank,r.field,r.grade,r.score,r.unit,r.record.wins,r.record.losses,r.record.ties,r.medianResult||'']: [label,r.reason])].map(x=>x.map(csvCell).join(',')).join('\r\n')}
 function leagueDeletionReady(current,original,typed){return current?.me===1&&typeof original?.room==='string'&&/^[A-F0-9]{16}$/.test(original.room)&&current.room===original.room&&typeof original.title==='string'&&original.title.length>0&&current.title===original.title&&typed===original.title}
 const api={periodReport,historyCSV,leagueDeletionReady};if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeGMReports=api
})(typeof window!=='undefined'?window:globalThis);

if(typeof document!=='undefined')(()=>{
'use strict'
const $=id=>document.getElementById(id),fb=!!$('app'),sport=fb?'NFL':'NBA',period=fb?'Week':'Matchup',key='scLeagues'+sport
if(!$('fanControls'))return
const box=document.createElement('dialog');box.className='scopeRoom';box.id='fantasyRoom';document.body.append(box)
$('fanControls').insertAdjacentHTML('afterbegin','<button id="fantasyOpen">Our GM · Fantasy '+(fb?'Football':'Basketball')+'</button>')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fc=document.createElement('style')
fc.textContent=`
#fantasyOpen{background:linear-gradient(110deg,#7ffce5,#92d6ff);color:#03172a;font-weight:900}
#fantasyRoom{width:min(930px,96vw);max-width:96vw;max-height:92dvh;box-sizing:border-box;overflow:auto;margin:auto;padding:clamp(14px,3vw,28px);background:radial-gradient(ellipse at top right,#124053,transparent 42%),#071321;color:#f5faff;border:1px solid #67e5df;border-radius:18px;font:15px/1.5 system-ui;text-align:left}
#fantasyRoom::backdrop{background:#010619ce;backdrop-filter:blur(5px)}
#fantasyRoom .end{float:right;position:sticky;top:0;z-index:3}
#fantasyRoom .flex,#fantasyRoom .rowX{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:7px 0}
#fantasyRoom .rowX{justify-content:space-between;border-bottom:1px solid #ffffff19;padding:6px}
#fantasyRoom .tile{padding:14px;border:1px solid #385067;border-radius:12px;background:#102337c9;margin:12px 0}
#fantasyRoom :is(input,button,select){background:#10293e;color:white;border:1px solid #56728b;border-radius:8px;padding:10px;font:600 14px system-ui;max-width:100%;min-width:0;box-sizing:border-box}
#fantasyRoom :is(summary,button){color:#92fff0;cursor:pointer;font-weight:800}
#fantasyRoom .accent{background:#89fbe6;color:#041321}
#fantasyRoom .dangerGM{background:#6b2634;color:#fff1f2;border-color:#ee8091}
#fantasyRoom button:disabled{opacity:.45}
#fantasyRoom label{display:block;margin:6px 0}
#fantasyRoom :is(h2,h3){color:white;font:bold 22px/1.2 system-ui;margin:14px 0}
#fantasyRoom .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(305px,100%),1fr));gap:12px}
#fantasyRoom input[type=number]{width:92px}
#fantasyRoom #liveStock{border:0;padding:0;margin:0;min-width:0}
#fantasyRoom small{font:13px/1.5 system-ui;letter-spacing:0;color:#bcd5eb}
#fantasyRoom .fPop{padding:10px;color:#ffcf93;font-size:17px}
@media(prefers-reduced-motion:no-preference){#fantasyRoom details[open] .fPop{animation:fCheer .5s ease-out}}
@keyframes fCheer{from{transform:translateY(12px);opacity:0}}
`
document.head.append(fc)

const fields=(fb?'Pass yards|Pass TD|Interceptions thrown|Rush yards|Rush TD|Receptions|Receiving yards|Receiving TD|Fumbles lost|Two-point conversions|Completions|Attempts|Carries|Targets|Return TD|FG made|XP made|DST sacks|DST interceptions|DST touchdowns':'Points|Rebounds|Assists|Steals|Blocks|Turnovers|Threes made|FG made|FG attempts|FT made|FT attempts').split('|')
const labels=fields.concat(fb?['Passing bonus','Rushing bonus','Receiving bonus']:['Double-double','Triple-double','Points bonus','Rebounds bonus','Assists bonus'])
const modes=fb?['Full PPR','Half PPR','Standard','6-point pass TD','Categories']:['Points','Categories','Efficiency']
const milestones=fb?['Pass yards','Rush yards','Receiving yards']:['Points','Rebounds','Assists']
const extraStats=fb?fields:fields.concat('Double-digit stats')
const manual=r=>(r.custom||[]).filter(c=>!c.terms.length)
const namesFor=r=>fields.concat(manual(r).map(c=>c.name))
const tierName=([i,n])=>!fb&&i===11?['','','Double-double','Triple-double','Quadruple-double','Quintuple-double'][n]:extraStats[i]+' ≥ '+n
function base(i){
 const cat=fb?i===4:i===1
 const w=fb?(cat?[1,1,-1,1,1,1,1,1,-1,0,0,0,0,0,0]:[.04,i===3?6:4,-2,.1,6,[1,.5,0,1][i],.1,6,-2,2,0,0,0,0,6]):cat?[1,1,1,1,1,-1,1,0,0,0,0]:i===2?[1,1,2,4,4,-2,1,2,-1,1,-1]:[1,1.2,1.5,3,3,-1,0,0,0,0,0]
 if(fb)w.push(...(cat?[0,0,0,0,0]:[3,1,1,2,6]))
 return {mode:cat?'Categories':'Points',stack:false,thresholds:fb?[300,100,100]:[40,15,12],weights:w.concat(Array(labels.length-fields.length).fill(0)),custom:[],...(cat?{}:{tiers:fb?[[0,300,2],[0,400,5],[3,100,3],[6,100,3]]:[[11,2,2],[11,3,5],[11,4,10]]})}
}
function extraValues(a,r){
 let j=fields.length
 return (r.custom||[]).map(c=>{
 const v=c.terms.length?c.terms.reduce((n,[i,f])=>n+(a[i]||0)*f,0):a[j++]||0
 return (c.mark>0?+(v>=c.mark):v)*c.weight
 })
}
function score(a,r){
 const line=a.slice(0,fields.length);while(line.length<fields.length)line.push(0)
 const doubles=line.slice(0,5).filter(x=>x>=10).length
 if(r.tiers){
 const hits=r.tiers.map(([i,n])=>(i===11&&!fb?doubles:line[i])>=n)
 const bonuses=r.tiers.map(([i,n,v],j)=>hits[j]&&(r.stack||!r.tiers.some(([k,m],t)=>hits[t]&&i===k&&m>n))?v:0)
 return line.map((x,i)=>x*r.weights[i]).concat(bonuses,extraValues(a,r))
 }
 if(!fb)line.push(+(doubles===2||r.stack&&doubles>=3),+(doubles>=3))
 line.push(...(fb?[0,3,6]:[0,1,2]).map((j,i)=>+(line[j]>=r.thresholds[i])))
 return line.map((x,i)=>x*r.weights[i]).concat(extraValues(a,r))
}
function playerScore(rec,p){
 const r=d.rules,lines=rec.splits?.[p]||[rec.stats[p]||fields.map(()=>0)]
 return lines.map(x=>score(x,r)).reduce((a,b)=>a.map((v,i)=>v+b[i]))
}
function summaryRules(r){
 const custom=(r.custom||[]).map(c=>esc(c.name)+' · '+(c.terms.map(([i,f])=>esc(fields[i])+' × '+f).join(' + ')||'Manual entry')+(c.mark?' ≥ '+c.mark:'')+' · '+(r.mode==='Categories'?(c.weight>0?'higher wins':'lower wins'):c.weight+' pts'))
 return (r.tiers?'<p>'+r.tiers.map(t=>esc(tierName(t))+' · '+t[2]+' pts').join('<br>')+'</p><p>'+(r.stack?'All reached tiers stack':'Highest reached tier per stat')+' · per game</p>':'')+custom.map(x=>'<p>'+x+'</p>').join('')
}
const sum=a=>Math.round(a.reduce((v,n)=>v+n,0)*100)/100
const btn=(id,label,c='')=>'<button class="'+c+'" id="'+id+'">'+esc(label)+'</button>'
const on=(id,fn)=>{if($(id))$(id).onclick=fn}
const input=(id,title,limit)=>'<label>'+title+' <input autocomplete="off" id="'+id+'" maxlength="'+limit+'"></label>'
const nums=(arr,names,id)=>'<div class=grid2>'+arr.map((x,i)=>'<label class=rowX>'+esc(names[i])+' <input type=number step=any id="'+id+i+'" value="'+Number(x)+'"></label>').join('')+'</div>'
const read=(id,n)=>Array.from({length:n},(_,i)=>+$(id+i).value)
let me=0,d,room='',busy=false,secret
function frame(title,body){
 dirty=false
 box.innerHTML=btn('fx','Close','end')+'<strong>Our GM / '+sport+'</strong><h2>'+esc(title)+'</h2><div id="fmsg" role=status style="color:#ffc27a"></div>'+body
 on('fx',()=>box.close());box.scrollTop=0
}
function warn(x){$('fmsg').textContent=x;box.scrollTop=0}
function init(){
 secret=localStorage.getItem('scopeManager')
 if(!secret){secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('scopeManager',secret)}
}
function cachedLeagueCodes(){
 try{return Object.keys(JSON.parse(localStorage.getItem(key)||'{}')).filter(x=>/^[A-F0-9]{16}$/.test(x)).slice(0,80)}catch{return []}
}
function forgetLeague(id){
 try{const saved=JSON.parse(localStorage.getItem(key)||'{}');if(!Object.prototype.hasOwnProperty.call(saved,id))return false;delete saved[id];localStorage.setItem(key,JSON.stringify(saved));$('r'+id)?.remove();return true}catch{return false}
}
async function call(act,payload={},id=room){
 if(busy){if($('fmsg'))warn('A league request is already in progress. Wait for it to finish.');return}
 busy=true;warn('Connecting…')
 // A visible draft can already show the correct pick while a manual refresh is
 // pending. Disable the whole live player pool (including newly made buttons)
 // until the request resolves; do not silently discard an attempted selection.
 const pool=$('liveStock'),refresh=$('reloadF');
 if(pool){pool.disabled=true;pool.setAttribute('aria-busy','true');if(refresh)refresh.disabled=true}
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act,room:id,payload})
 if(out.error){if(act==='view'&&out.missing===true&&forgetLeague(id)){lobby();return warn('This league no longer exists. It was removed from your saved leagues.')}return warn(out.error)}
 if(act==='delete_league'){
  if(out.deleted!==true||out.room!==id)return warn('Deletion was not confirmed. Refresh before trying again.')
  forgetLeague(id);lobby();return warn('League deleted.')
 }
 me=out.me;d=out.data;room=d.room
 if(act==='pick')draftFilter={pos:'All',q:''}
 if(me)localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)||'{}'),[room]:d.title}))
 render()
 }catch(e){console.error(e);warn('Could not load this league. Check your connection and refresh.')}finally{
  busy=false;
  if(pool?.isConnected){pool.disabled=false;pool.removeAttribute('aria-busy')}
  if(pool&&refresh?.isConnected)refresh.disabled=false;
 }
}
const idMap=fb&&typeof baseline!=='undefined'&&Array.isArray(baseline.players)?Object.fromEntries(baseline.players.map(x=>[x[1],x[3]])):{}
function photo(p){
 if(!fb&&typeof portrait==='function')return portrait(p)
 const id=idMap[p]
 if(id&&typeof face==='function'&&/^\d+$/.test(id))return face(id,'nfl')
 return ''
}
fc.textContent+='#fantasyRoom .gmLine{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}#fantasyRoom .gmLine>*{flex:1 1 auto}#fantasyRoom .face,#fantasyRoom .face img{width:44px;height:44px;object-fit:contain;border-radius:12px;background:#19344a}#fantasyRoom .gmHead{letter-spacing:.12em;color:#91ffe3;font-size:12px;font-weight:850}#fantasyRoom .xpBanner strong{font-size:19px}#fantasyRoom .gmGif{width:94px;vertical-align:middle}#fantasyRoom .gmNote{padding:10px 14px;border-left:3px solid #ff9658;background:#213249}#fantasyRoom .gmTeam{padding:10px;border-radius:10px;background:linear-gradient(125deg,#184957,#202535);border-bottom:3px solid #68f6d8}#fantasyRoom #timeGM{font:800 24px monospace;color:#8dffe5}#fantasyRoom .gmNav{position:sticky;top:-12px;background:#091927;padding:6px 0;z-index:5;gap:5px;display:flex;overflow:auto}#fantasyRoom .gmNav button{white-space:nowrap}#fantasyRoom .tile{overflow-wrap:anywhere}#fantasyRoom button{cursor:pointer}@media (max-width:560px){#fantasyRoom .gmNav button{font-size:12px;padding:9px}#fantasyRoom .grid2{grid-template-columns:1fr}#fantasyRoom input,#fantasyRoom select{font-size:16px}}@media(prefers-reduced-motion:no-preference){#fantasyRoom .gmWin{position:relative;overflow:hidden}#fantasyRoom .gmWin:after{content:"✦  ◆  ★  ✧  ◆  ✦  ✧  ★  ◆  ✦";position:absolute;inset:0;color:#ffca62;letter-spacing:10px;animation:gmShower 2s ease-in 3;opacity:0;pointer-events:none}@keyframes gmShower{0%{opacity:1;transform:translateY(-20%)}100%{opacity:0;transform:translateY(100%)}}}'
let managerID='',audioGM
function ring(){
 if(!audioGM||localStorage.gmSound!=='yes')return
 const a=audioGM,o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);g.gain.value=.04;o.frequency.value=620;o.frequency.setValueAtTime(880,a.currentTime+.12);o.start();o.stop(a.currentTime+.3)
}
function alertGM(k,text){
 if(localStorage.gmAlert!=='yes'||sessionStorage.getItem('alert'+k)===text)return
 sessionStorage.setItem('alert'+k,text)
 if($('gmAlerts'))$('gmAlerts').textContent=text
 try{if(Notification.permission==='granted')new Notification('Our GM · '+sport,{body:text,tag:k})}catch{}
}
function reminder(){
 if(!box.open||!d||!me)return
 if(d.stage==='draft'){
 const ms=Date.parse(d.tick)+d.rules.config.clock*60000-Date.now()
 if($('timeGM'))$('timeGM').textContent=d.rules.config.clock?(ms<=0?'Auto-pick pending':Math.ceil(ms/1000)+'s'):'Untimed'
 if(owner(d.picks.length)===me)alertGM(room+'draft'+d.tick,d.title+' · Your pick is up')
 }
 if(d.stage==='season'&&Date.parse(d.lock)>Date.now()&&Date.parse(d.lock)-Date.now()<3600000)alertGM(room+'lock'+d.lock,d.title+' · Lineups lock in under an hour')
}
setInterval(reminder,1000)
async function encryptedKey(pass,salt){
 const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
function clubLobby(){
 const v=document.createElement('div')
 $('newL').parentNode.after(v)
 v.innerHTML='<div class=gmLine>'+btn('practice','Mock draft')+btn('findGM','Explore leagues')+btn('profileGM','GM career')+'</div><div id=directoryGM></div><details class=tile><summary>Manager account · backup & restore</summary><p>One manager key for both sports. Save a protected copy to open your teams on another device. Keep your passphrase separately. Lost keys cannot be recovered without a backup.</p><label>Backup passphrase <input type=password id=phraseGM minlength=12 autocomplete=off></label>'+btn('exportGM','Save protected key')+'<p>Restore from your backup</p><input type=file id=fileGM accept=".gm">'+btn('importGM','Restore account')+'<p>Only share your public manager ID with a commissioner assigning a team.</p>'+btn('idGM','Copy manager ID')+'</details>'
 on('practice',()=>mockDraft())
 on('exportGM',async()=>{
 try{
 const pass=$('phraseGM').value;if(pass.length<12)return warn('Use at least 12 characters.')
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await encryptedKey(pass,salt)
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(secret))
 const a=document.createElement('a');a.download='Our-GM-backup.gm';a.href=URL.createObjectURL(new Blob([salt,iv,data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);$('phraseGM').value=''
 }catch{warn('Backup unavailable in this browser. Use Copy private key under recovery.')}
 })
 on('importGM',async()=>{
 try{const f=$('fileGM').files[0];if(f?.size!==108)throw Error()
 const b=new Uint8Array(await f.arrayBuffer()),key=await encryptedKey($('phraseGM').value,b.slice(0,16))
 const k=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},key,b.slice(28)))
 if(!/^[a-f0-9]{64}$/.test(k))throw Error()
 if(confirm('Switch accounts in both sports? Save your current key first.')){localStorage.setItem('scopeManager',k);init();lobby()}
 }catch{warn('Check your passphrase and backup file.')}
 })
 const dir=$('directoryGM')
 async function directory(mode){
 dir.textContent='Loading leagues…'
 try{
 const {rooms,manager,missingCached=[]}=await rpc('directory',mode==='mine'?{cached:cachedLeagueCodes()}:{});if(!dir.isConnected)return
 if(mode==='mine'&&Array.isArray(missingCached))for(const code of missingCached)if(typeof code==='string'&&/^[A-F0-9]{16}$/.test(code))forgetLeague(code)
 managerID=manager
 if(mode==='id'){dir.textContent='';return copy(manager)}
 const items=rooms.filter(r=>r.member===(mode!=='public'))
 if(mode==='career'){
 let w=0,l=0,t=0,titles=0,count=0,high=0,played=0
 for(const item of items){
 const o=await requestData('scope_club',{sport_id:sport,act:'view',room:item.room,secret,payload:{}})
 if(!o.me)continue
 const h=await requestData('scope_club',{sport_id:sport,act:'archive',room:item.room,secret,payload:{}})
 if(!dir.isConnected||d)return
 try{for(const season of [o.data,...h.history]){
 d=season;played+=d.past.length
 if(d.stage==='final'){count++;if(hall()===o.me)titles++}
 const rec=power(d.past.length).find(x=>x.i===o.me);w+=rec.w;l+=rec.l;t+=rec.t
 if(d.rules.mode==='Points')d.past.forEach((v,j)=>high=Math.max(high,points(v,o.me,j)))
 }}finally{d=null}
 }
 dir.innerHTML='<div class=xpBanner><small>OUR GM / '+sport+'</small><h3>'+w+' W · '+l+' L · '+t+' T</h3>Regular season across your current franchises · '+count+' seasons finished<p>🏆 '+titles+' titles · Best score '+high+'</p>'+(titles?'★ Champion ':'')+(w>=10?'★ Ten wins ':'')+(played?'★ First matchup':'Play your first matchup to earn a badge.')+'</div>';return
 }
 dir.innerHTML='<h3>'+(mode==='public'?'Open leagues':'My teams')+'</h3>'+(items.map((r,i)=>'<div class=rowX><span>'+esc(r.title)+' · '+esc(r.format||'Classic')+' · '+r.joined+'/'+r.size+'</span>'+btn('visit'+i,r.member?'Manage':'Review & join')+'</div>').join('')||(mode==='public'?'No public openings yet. A commissioner can list a league from the lobby.':'No memberships yet.'))
 items.forEach((r,i)=>on('visit'+i,()=>call('view',{},r.room)))
 }catch{if(dir.isConnected)dir.textContent='League directory unavailable. Try again.'}
 }
 on('findGM',()=>directory('public'));on('profileGM',()=>directory('career'));on('idGM',()=>directory('id'))
 directory('mine')
}
const qbSelect=(id,mode)=>fb?'<label>Quarterbacks '+sel(id,[['Individual','Individual QBs'],['Team','Team QBs']],mode)+'</label><small>Team QBs combine all quarterbacks on one NFL team in one roster spot, including backups.</small>':''
const selectable=([name,x,c,k],cfg)=>k&&(x!=='QB'||name.endsWith(' QBs')===(cfg.qbMode==='Team'))
const proClub=k=>fb?baseline.teams[k]?.name||k:clubs[k]?.[0]||k
function stockFor(cfg,taken){
 return poolData.filter(row=>selectable(row,cfg)&&!taken.includes(row[0])).map(([name,x,c,k])=>{
 const group=name.endsWith(' QBs')?poolData.filter(r=>r[3]===k&&r[1]==='QB'&&r[0]!==name).map(r=>r[0]):[]
 const v=group.length?Math.max(...group.map(p=>values[p]?.v||0)):values[name]?.v||0
 const positions=[...new Set([x,...(fb?[]:values[name]?.pos||[])])]
 return {name,x,c,k,v,group,positions,team:proClub(k)}
 }).sort((a,b)=>b.v-a.v||b.c-a.c||a.name.localeCompare(b.name))
}
let draftFilter={pos:'All',q:''}
function browseDraft(el,stock,select){
 const list=fb?['QB','RB','WR','TE','K','DST']:['PG','SG','SF','PF','C','G','F']
 el.innerHTML='<div class=flex style="margin:14px 0;flex-wrap:wrap">'+['All',...list].map(x=>btn('by'+x,x==='DST'?'D/ST':x)).join('')+'</div><input aria-label="Search players and teams" id=searchF placeholder="Player or team" maxlength=60><p id=countGM></p><div id=poolF></div>'
 let limit=24
 $('searchF').value=draftFilter.q
 function update(){
 const {pos,q}=draftFilter
 for(const x of ['All',...list]){$('by'+x).classList.toggle('accent',pos===x);$('by'+x).setAttribute('aria-pressed',pos===x)}
 const results=stock.filter(r=>(pos==='All'||r.positions.some(x=>x===pos||pos==='G'&&['SG','PG'].includes(x)||pos==='F'&&['SF','PF'].includes(x)))&&[r.name,r.k,r.team,...r.group].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 $('countGM').textContent=results.length+' available · Primary lineup position first · Rosters Dec 22, 2026'
 const rows=results.slice(0,limit)
 $('poolF').innerHTML=rows.map((r,j)=>'<div class=rowX style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #ffffff22">'+(r.group.length?'':photo(r.name))+'<div style="flex:1;min-width:0;overflow-wrap:anywhere"><strong>'+esc(r.name)+'</strong><br>'+esc(r.positions.join(' / ')+' · '+r.team+' ('+r.k+')')+'<br><small>'+r.c+' cr'+(injury[r.name]?' · '+esc(injury[r.name]):'')+(r.group.length?' · '+esc(r.group.join(', ')):values[r.name]?' · #'+values[r.name].rank+' · '+r.v+' avg':'')+'</small></div>'+(select?btn('pF'+j,'Draft'):'')+'</div>').join('')+(results.length>limit?btn('nextGM','Show more'):'')
 if(select)rows.forEach((r,j)=>on('pF'+j,()=>select(r)))
 on('nextGM',()=>{limit+=24;update()})
 }
 for(const x of ['All',...list])on('by'+x,()=>{draftFilter.pos=x;limit=24;update()})
 $('searchF').oninput=()=>{draftFilter.q=$('searchF').value;limit=24;update()};update()
}
function mockDraft(){
 frame('Mock draft · '+sport,btn('exitMock','Back')+'<p>Practice a snake draft against GM. One pick per team each round.</p><div class=flex><label>Teams '+sel('mockN',[[4,4],[6,6],[8,8],[10,10],[12,12]],10)+'</label><label>Draft seat '+sel('mockSeat',integers(1,10),1)+'</label><label>Rounds '+sel('mockRounds',integers(1,30),fb?16:13)+'</label>'+qbSelect('mockQB','Individual')+'</div><p id=mockSize></p>'+btn('mockStart','Begin practice')+'<div id=simGM></div>')
 const size=()=>{$('mockSize').textContent=+$('mockRounds').value*+$('mockN').value+' total selections'}
 on('exitMock',lobby);$('mockN').onchange=()=>{$('mockSeat').innerHTML=integers(1,+$('mockN').value).map(([i])=>'<option>'+i+'</option>').join('');size()};$('mockRounds').onchange=size;size()
 on('mockStart',()=>{
 const n=+$('mockN').value,seat=+$('mockSeat').value,rounds=+$('mockRounds').value,stock=stockFor({qbMode:$('mockQB')?.value},[]),picks=[],own=[],dest=$('simGM')
 if(stock.length<rounds*n)return warn('Waiting for team rosters. Check your connection and try again.')
 draftFilter={pos:'All',q:''}
 $('mockStart').textContent='Restart practice'
 const turn=()=>Math.floor(picks.length/n)%2?n-picks.length%n:1+picks.length%n
 const counts=Array.from({length:n+1},()=>({}))
 function take(x){const t=turn();counts[t][x.x]=(counts[t][x.x]||0)+1;if(t===seat)own.push(x);picks.push((picks.length+1)+'. Team '+t+' · '+esc(x.name+' · '+x.x+' · '+x.k));stock.splice(stock.indexOf(x),1)}
 function step(){
 while(picks.length<rounds*n&&turn()!==seat){
 const opts=stock.filter(x=>(counts[turn()][x.x]||0)<({QB:2,DST:1,K:1,TE:2}[x.x]||rounds)).slice(0,3)
 take(opts[Math.floor(Math.random()*opts.length)]||stock[0])}
 dest.innerHTML='<h3>Your team · '+own.length+' / '+rounds+'</h3>'+own.map(x=>esc(x.name+' ('+x.k+')')).join(' · ')+(own.length===rounds?'<p><strong>Draft complete · '+picks.length+' picks</strong></p>':'<h3>Round '+(own.length+1)+' / '+rounds+' · Pick '+(picks.length+1)+' / '+rounds*n+'</h3><div id=mockPool></div>')+'<details><summary>Draft log</summary>'+picks.join('<br>')+'</details>'
 if(own.length<rounds)browseDraft($('mockPool'),stock,x=>{take(x);draftFilter={pos:'All',q:''};step()})
 }
 step()
 })
}
const stickers={"clap": "R0lGODlhdAAyAPMAABEiOhgyRixeZjyBgE6onV7Lt3b/3nDy1W/v0nX83AAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwECAAAh+QQAEAAAACwAAAAAdAAyAAAE/xDISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHBILBqPyKRyyWw6iwFCAWFAFAYBicDAFWwOXAPBsg1zD9fsUzIwmwvasDdTDqsndXf13iS8C1MGcAB1cxgFboZxXAVSVIxPdQiKAgOLBooVAWGPg3hyEgGIXHxKfl10oBhtBgd1fIUTpwalSY8IGrGHXGOPlp+oAKJ2TmFjqcEWm6inuMCCjmGeTMa5qhanB5eGeW4ItbZczhi6Fo/HAOfPYWhYa7OZFOXyembj82uXk/K/+BKz9TBty4ftT6BBkgApxAIGGoGHBDoNJFgB4JtLegjgm5XFH8UogS6sCFDTzYwUccrCWPJIsaXLlzBjypxJs6bNmzhz6tzJs6fPn0CDCh1KtKjRmhEAACH5BAAQAAAALAAAAAB0ADIAghEiOhkyRi1fZzyAfz2Dgk2lm1/NuXT72wP/CLrc/jDKSau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru9878MBgsFwKBoKgkBjUDRmCM2mEgKNWo8CSCBqMAUK1jCBwWx2MUTrmBpuG6aMrbkkaIfPirLzUr9HqnZccApyeyJ9gXMLgAd4FWBtWQ96iUUFDYWNI5lGSYQCYI6MjhSBl5NcDIhNmKkikE2nDgGSCqN8UbBFbIoLqwe1AJmkHlcXtxa6oFHBi64LnMHDh1bNEsgUnACrsgzYhNVxzx+MB4MT3xLcClbnAOnlzeMeugcY6RFpRZLKDthBYRzM66CL2LWBD7QpWEWsXKJuCvRBJGjlHkJ/uRi0a+DQuc4bB7DWgCjn7s/FBvqAMdAl0lYlSyVhWePwayYvQxE4DdlpzJvHIQRKLtwpdEPPCvhAvmTms5eNehMJtUyKcmmspjhrcGrkSdgyUYICiB0rdqHVKFg1XZg24lcgsEuV6IoKIGUtqlpO0lwK96WScA/mOnOaTS+HL5WmWqVVEcKvKXgTGu4QZIgZJOc6tgmQki47pu8miyP8o7Tp06hTq17NurXr17Bjy55Nu7bt27hz697Nu7dvEwkAACH5BAAQAAAALAAAAAB0ADIAgxEiOhgxRSdSXjyAf0ykml7Lt3X+3WvmzHX93D6EgwAAAAAAAAAAAAAAAAAAAAAAAAT/EMhJq7046827/2AojmRpnmiqrmzrvnAsz3Rt33iu73zv/8CgcEgsGo/IpHLJTAoIhYPBcCAIKNPpdRPIai9eb3WbDBDC3sLES84kwgQw2htHBgrzrFrC5kjFclMHf14JSGdZVhIBAgV7AH0aAnNtfFlbjVkHR5NZhhYBa5cbiAZvU3VYoxKdU6FFpZsbkRhdggCEr6Jfi7RDeKgcvhatcaWVtK0GukOElYEGzxTA0QCtj5a8AoSyRc7Cqxe2VBO5qnm8RdSpGcMUpwappZ/ZeexEseDpFtyDg5rnqPgroAiJMnoUdLljhY7WwiSl4m1h5GhXtAAYM0qIiC7VQzvUTDTpsUgJVxZmAMYtqydNiRl0jxqaunaB2paPSp5EEVSw3pwE1BBOoAkpXJOjSJMqXcq0qdOnUKNKnUq1qtWrWLNq3cq1q9evYMPOiAAAOw==", "ice": "R0lGODlhdAAyAPMAABEiOho3TyhWcDVzjj2FoUWWs1Kz0WXf/2Td/QAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwECAAAh+QQAEAAAACwAAAAAdAAyAAAE4hDISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHBILBqPyKRyyWw6m4KDVFAJEAyIA8IwCEii0nB48CyBD9QJQSw2fNlicnl0TgPWYYM+6wac9YAGdnMgdW9SCIMCBIdohCiGAAVhgxWRj2aUElkHfRh/gZ6YHpFhBRpncKOFmgCmqHBhqx+RnKIWl7OsUxKTvJ+turuOfmGJFIuNlcIcl3hSBgVYnY2hXMywvxLPbH2pbKfYwNoSVtNbXY1w4eLt7u/w8fLz9PX29/j5+vv8/f7/AAMKHEiQRwQAIfkEABAAAAAsAAAAAHQAMgCDESI6Fy9HJ1NtNXKNPoejRpq3VbvZZd7+ZN39AAAAAAAAAAAAAAAAAAAAAAAAAAAABP8QyEmrvTjrzbv/YCiOZGmeaKqubOu+cCzPdG3feK7vfO//wKBwSCwah4OD8mDIBAYFw9JQGAQqyaV226QEtN2jJKsMewvb9IBCToMr36l40jZLBAg3l63fe99zAHUVAnoIeXJ0fYATcWWBgowAAYhTAleTAmhmdQGen59wkkeDEwRbBRhPfIkcjkyQpRJ+HbIbr3ZGsoVaax62GrixjG0HmLWLSwIWo7qMp0sIIMV6yxVSSqmBsmityMkH1hTYBwTDrdBK0h/UbuIT3Qe+c7LFxxydoKEW6e+kjLyWzMPXLIMAAwj9OfNGi6A3SNMkpcumaiAwiL8kUeJySUIATbBUFE3RB0rUw4WPKATcUinlGHBK7gnb1gwPOE4wjf05WeTipHh6LOaUWZCIT49QyFGxgmXoTpcYo0qdSrWq1atYs2rdyrWr169gw4odS7as2bNoIUUAACH5BAAQAAAALAAAAAB0ADIAghEiOhYtRiBDXTRxjD+JpUebuFCwzmTe/gPrCLrc/jDKSau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHBILDYOyIPAISAYkobCILBIWq1LYwbLCBSuVkMVzNViyoDAk4wUK9jJrNmC/iYL2YDA4AZgA4CBc2dxCgJWAw9yaIMaZQRQFIyNhEhZawcEknB9lBJlmIkTcAednhCgSaKfnKejhQCYmq+WgYCutEoKkG2blrgXZYeqD1RvsMC+ugp2SHgKegV9f7bGyUfIaqTTpKvXx78LXq3gbN7fkwBNmFFTY3Dn3/Lz9PX29/j5+vv8/f7/AAMKHEiwoMGDCD8kAAA7", "fire": "R0lGODlhdAAyAPMAABEiOkI8PVNEPnNVQZ5rQ8V/Rv+dSu2USfiZSgAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwECAAAh+QQAEAAAACwAAAAAdAAyAAAE9RDISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHBILBqPyKRyyWw6jQKDdDodSKJSwZUqPRysFCxXCn5WxGOwWAtAcwvhcdVsER8KXi97ve0SClRsbVN5eAeCdH0GiHFZintzj4kafBeVlQGRg46TGHZ5XhOXU2wEU40GoKGdimOipK1Uh6iurJtyr5xumrFUtreMuYuKBQQHUwSowbaVdbDAEsdSAcLLrM1nz5jI1b/ZnM66zwCAUsKqB8nX49/D0Irqu9zr4O2Q9dIHvfPe/f7/AAMKHEiwoMGDCBMqXMiwocOHECNKnEixIo4IACH5BAAQAAAALAAAAAB0ADIAgxEiOkM8PVJEPnVWQaNuRMN+Rv+dSvWYSeaQSPmaSgAAAAAAAAAAAAAAAAAAAAAAAAT/EMhJq7046827/2AojmRpnmiqrmzrvnAsz3Rt33iu73zv/8CgcEgsGnMDg3LJXCIoSSe0uTwgCoQAJkptPivMb43blU7IYgC5bCBc1uW0JHyDd9PoKZvprtipcgB0Nn9eekp4TFYIB1QHFoWDFJI0eRyWEpgABE0CfpQboDKaGZqkTQOfZh2iMaRblKQITJ6HBoEZrTCvb7GgjUtatrgYui+RS7WZvqubTAWQe8kWxi7ISspqzEoHBQUIs07CtmzZEuFtddLYw+RdWb3r5gDofWPrBtmm0gip8dLzOCnxd69ZqW177LXzIDCfOoOwmlkKUKBTNIilwCEYV6naGYRpcdDduojoyMIN+5oFQKWqpMllGEmO/GiwokFeGA7otPLQJUqQFQRYpLmOWsxjHmH61AZRZCJ8RpfOwNlyplKrE4TSIiotKtapSZku5eWU6x6vxF6qXcu2rdu3cOPKnUu3rt27ePPq3cu3r9+/gAMLdhsBACH5BAAQAAAALAAAAAB0ADIAgxEiOkI7PVJEPnJUQbZ3Rf+dSvmaSvGWSe2USf2cSgAAAAAAAAAAAAAAAAAAAAAAAAT/EMhJq7046827/2AojmRpnmiqrmzrvnAsz3Rt33iu73zv/8CgcEgsGo/IpHLJVBae0GghMDFAqRLp84AgYClW7bU5EUe/4WnZ/BxU0uJvk/1EjyVpLtxQoavJAGcagnh3Amlua3WAGISNdwBpXwRQiVmQjBSOF44GYZNQApqYmYVQcAhgkJ5WWAFhqaNmsYBwUrSRq54FCL2norJiuE22UbiSVbNypsKZmxbIzFrDuYulwctvq2MCCFAE2tbXl+IX0dV/r5jn4+zQ2+KUT+CKf+Po2ari5wFRwIF0LBEjFc4eO3kF6AFkI5CJu4J2yvULRc5Mw3sYM2rcyLGjx48gFEOKHEmypMmTKFOqXMmypcuXLCMAADs=", "wow": "R0lGODlhdAAyAPMAABEiOicrRkw6W2hGa4lTfahgjtp0qv+Dv/+DvwAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwECAAAh+QQAEAAAACwAAAAAdAAyAAAE/xDISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHBILBqPyKRyyWw6gQOENDCJSgeTgBQhoAgKBsPBUMBWt1SJFWEGaKXd5Js9KWwLZ8SBYt/6DWlzbX0IeGpSe0sGUoYAi1IGdZCSiGSPCJESj42XmQB9nkmgEm+LiY6MEgJbgJR0n5NukHoTm0xrqldwslcShHGkj5lrVKtsu4JMc10EmAEHCAQAxJqxfGi8XADNkdDS1EyP0ouRi3ijEncWhGm25Kjn1kuj3rDlqen411O+k4vSdu4VcmLlgLEuVgRAe4UK0zps0xAdjMhlYZslxgrR4sXOFTA3wmkmZOxDihHEJpccVmPlhVUaWL1q/ZHJ8gmhgf3U7cNkqSZNfTcbNWm2pc0ahq78OKtANCZFp00yIng5R5uFL2LGlLkglaqfj0/Cih1LtqzZs2jTql3Ltq3bt3Djyp1Lt67du3jz6t27NwIAIfkEABAAAAAsAAAAAHQAMgCCESI6Ky1JTTpbbkhuh1J8pV6N3HWr/4O/A/8Iutz+MMpJq7046827/2AojmRpnmiqrmzrvnAsz3Rt33iu73zvn4GDUOgQDIWBRnBogAgKBsMhaiAIHsth8XhIMrLT77HZkQ6vjAF30FAPC0Uz9+1lyA/ohXvITh/hC2BkHAVHfQuFfw2JQocKe3NjeQqMB44AlQeAiIZiTB6Qmwp3YXZHk5BMpEKoiqZjDXeTgh60gZENsLdcBF4BmYMAtgpgWgy6u0LBG3d1e3J5Rp+cpw4Ea69IekxnC9LKSsiEnZR8QwQL12/Hrg53wZWHjHvoCupCosLiG6ELZk3rynVT8I0VhFR+AgL4B0BhpUn6pnUoSCYLHIajjjjjEqH/IB5vuiwuBJdxSJ0F+5hpBPCNDaMkFBlUWuZpYEltLTGZZJlyJD4QsgDcS7KHTT9qJCFg81dtKM9GAI7GUtjhniadpUTGk9mT2FJ7ijBqJbeID4iYZjYxbJbQ2AOPk9D+LNmErQNGEDlw+VYPK559cA9yzHXqHNKYDwZQOVnmj809lfI1bDdVItM3jzFTVZHJbcQ5l/wabGDV0t1IB2p+XZEq6c1q4Xj5ApY40rJVHx0MqxUpX+fUtedEiZT3M2XRnlXT5LDqUuvlj1BzMVD8NdS2lpWL6MzY49WOuOlI4N7Au2Sv2TukWg6awpPhVKxQWP+gPZauP/Lr38+/v///GwAGKOCABBZo4IEIJqjgggw26OCDEEYoYQgJAAAh+QQAEAAAACwAAAAAdAAyAIIRIjosLUlOO1xvSG6GUXulXo3edaz/g78D/wi63P4wykmrvTjrzbv/YCiOZGmeaKqubOu+cCzPdG3feK7vfO//wKBwSNQJDshCw4A8CBiE5qAhKBiY10KA2lQymk6oVNc0MI5NAqPQfCoCTDDYuyifweoFG+nGxcMKA3MMfwtwcn9JhG0Lgl2LSDtRSFMKe0hmCmgHdH8GlQGXB5UAk6N6YJkAm3Q4rAtYe26OB3mbgKiYC68KsXyBaTx2AAFJk5WXbpeqhmB9w8Wcx5aMO39bjgRoXoW9wQ5/eQDXANnb3pE8l1OyALrRB6p/pGuP1JQA7e/DO69x6AFodRrj4BIdf+niBLS3A56BaJn2DFgH69sSiw4h3ptYjYhHOEWrkpC7F88BPFzjpIDcNlJdmV8KMPEL2ZEks3wvccnU5YNWky3oGAb99EYUvXJyDgBNOcjHyZK5CBpKFE9OqzeI6oE5aq2pJjlLpyYVCgnkVzBhXUollipClSvxDGiJYJTByZtF8urdy7ev37+AAwseTLiw4cOIEytezLix48eQI0ueLCIBADs="}
function badgeGM(i){
 const b=d.brands?.[i]||{}
 return (b.logo?'<img class=xpBadge alt="" src="data:image/jpeg;base64,'+esc(b.logo)+'"> ':'')+'<span style="border-bottom:3px solid '+esc(b.color||'#60e5dc')+'">'+team(i)+'</span>'
}
function divisionSeeds(ranks){
 const ids=ranks.map(x=>x.i)
 if(!d.rules.config.divisions||d.rules.config.divisions==='Off')return ids
 const leaders=[ids[0],ids.find(i=>i%2!==ids[0]%2)]
 return leaders.concat(ids.filter(i=>!leaders.includes(i)))
}
function forecast(){
 const cfg=d.rules.config,end=cfg.duration-2,now=d.past.length,rank=power(now)
 if(now>=end)return 'Regular season complete. See the seeded playoff bracket.'
 const counts=teamIds().map(()=>0),titles=counts.slice(),high=counts.slice(),low=counts.slice()
 const remaining=Array.from({length:end-now},(_,i)=>vs(d.size,now+i))
 const cmp=(a,b)=>2*(b.w-a.w)+b.t-a.t||b.total-a.total||a.i-b.i
 const chance=(a,b)=>a/(a+b)
 const strength=teamIds().map(i=>{const x=rank.find(z=>z.i===i);return (x.w+2+x.t/2)/(x.l+2+x.t/2)})
 const pick=(a,b)=>Math.random()<chance(strength[a-1],strength[b-1])?a:b
 for(let k=0;k<300;k++){
 const table=rank.map(x=>({...x})).sort((a,b)=>a.i-b.i)
 for(const matches of remaining){
 const performance=strength.map(x=>Math.log(x)-Math.log(-Math.log(Math.max(.000001,Math.random()))))
 for(const [a,b] of matches){const winner=performance[a-1]>performance[b-1]?a:b
 table[winner-1].w++;table[(a+b-winner)-1].l++}
 if(withMedian()){
 const mid=performance.slice().sort((x,y)=>y-x)[d.size/2]
 performance.forEach((p,i)=>table[i][p>mid?'w':'l']++)
 }
 }
 const seeds=divisionSeeds(table.sort(cmp));seeds.slice(0,4).forEach(i=>counts[i-1]++)
 titles[pick(pick(seeds[0],seeds[3]),pick(seeds[1],seeds[2]))-1]++
 }
 return '<p>300 simulations using win records, remaining opponents and current tiebreakers. Zero simulated wins does not guarantee elimination.</p>'+rank.map(x=>{
 const games=(end-now)*((cfg.opponents||1)+Number(withMedian())),v=x.w+x.t/2
 const status=cfg.divisions==='Two'?'':rank.filter(r=>r.w+r.t/2>v+games).length>=4?' · eliminated':rank.filter(r=>r.i!==x.i&&r.w+r.t/2+games>=v).length<4?' · clinched':''
 return '<p>'+team(x.i)+' · '+Math.round(counts[x.i-1]/3)+'% playoffs · '+Math.round(titles[x.i-1]/3)+'% title'+status+'</p>'}).join('')
}
function awardsGM(){
 const j=d.past.length-1,rec=d.past[j];if(!rec||d.rules.mode!=='Points')return ''
 const score=p=>sum(rawScore(rec,p,j)),entries=Object.entries(rec.active).flatMap(([i])=>activeFor(rec,+i,j).map(p=>[+i,p,score(p)])).sort((a,b)=>b[2]-a[2])
 const top=entries[0],pickup=entries.find(([i,p])=>d.wire?.some(w=>+w.owner===i&&w.add===p))
 let costly=null
 for(const [i,p,v] of entries){const drop=d.wire?.find(w=>w.drop===p&&w.owner!==i);if(drop){const diff=v-score(drop.add);if(rec.stats[drop.add]&&diff>0&&(!costly||diff>costly.diff))costly={diff,p,i:drop.owner}}}
 return '<h3>'+period+' '+(j+1)+' awards</h3>'+(top?'<p>Top starter · '+esc(top[1])+' · '+team(top[0])+' · '+top[2]+'</p>':'')+(pickup?'<p>Best waiver starter · '+esc(pickup[1])+' · '+team(pickup[0])+'</p>':'')+(costly?'<p>Costliest drop · '+team(costly.i)+' gave up '+esc(costly.p)+' · '+sum([costly.diff])+' points above the replacement</p>':'')
}
function manageGM(a){
 const cfg=d.rules.config,admin=me===1,playing=['ready','season'].includes(d.stage),v=document.createElement('div')
 a.before(v)
 let tools=''
 if(admin){
 tools+='<details class=tile><summary>Commissioner dashboard</summary>'
 if(d.stage==='lobby')tools+='<p>Private by default. Listing makes the name, team names and rules discoverable. Anyone may join until full.</p>'+btn('publishGM',d.listed?'Remove public listing':'List publicly')
 tools+=input('noticeGM','Announcement or ruling',200)+btn('announceGM','Pin announcement')
 if(d.names.length>1)tools+='<h4>Transfer ownership</h4><p>Use the incoming owner’s public manager ID. Their team will appear in My teams. The previous owner loses access.</p>'+sel('oldGM',teamIds().slice(1).map(i=>[i,d.names[i-1]]))+input('managerGM','New manager ID',64)+btn('replaceGM','Transfer team')
 if(playing&&d.rollback)tools+='<h4>Reverse latest roster move</h4><p>Restores all lineups to the moment before the move and clears pending offers and claims. Only within the same lock window.</p>'+input('reasonGM','Reason',140)+btn('undoGM','Reverse move')
 tools+='</details>'
 }
 v.innerHTML=(admin?'<details id=deletePanelGM class=tile><summary>Delete league (commissioner)</summary><p>This permanently removes only the current league, all its teams, draft picks, results, chat, and season history from the site. Only its commissioner can do this. This cannot be undone from the site.</p>'+input('deleteTitleGM','Type the exact league name ('+esc(d.title)+')',32)+btn('deleteGM','Delete league permanently','dangerGM')+'</details>':'')+'<div id=gmAlerts role=status></div>'+(d.notice?'<p class=gmNote>Commissioner · '+esc(d.notice)+'</p>':'')+'<details class=tile><summary>Alerts & draft sound</summary><p>While this room is open, get reminders for draft turns, injuries, incoming trades and the final hour before lock. Enable desktop notifications when supported.</p>'+btn('alertsGM',localStorage.gmAlert==='yes'?'Disable alerts':'Enable alerts')+btn('soundGM',localStorage.gmSound==='yes'?'Mute chime':'Test & enable chime')+'</details>'+tools
 on('alertsGM',async()=>{localStorage.gmAlert=localStorage.gmAlert==='yes'?'no':'yes';if(localStorage.gmAlert==='yes'&&'Notification' in window)try{await Notification.requestPermission()}catch{}render()})
 on('soundGM',()=>{localStorage.gmSound=localStorage.gmSound==='yes'?'no':'yes';if(localStorage.gmSound==='yes'){audioGM??=new AudioContext();audioGM.resume();ring()}render()})
 on('publishGM',()=>call('publish',{listed:d.listed?'no':'yes'}));on('announceGM',()=>call('announce',{text:$('noticeGM').value}))
 if(admin&&$('deleteGM')&&$('deleteTitleGM')){
  const deletionTitle=$('deleteTitleGM'),deleteButton=$('deleteGM'),targetRoom=room,targetTitle=d.title
  const ready=()=>window.ScopeGMReports.leagueDeletionReady({me,room,title:d?.title},{room:targetRoom,title:targetTitle},deletionTitle.value)
  deleteButton.disabled=true
  deletionTitle.oninput=()=>{deleteButton.disabled=!ready()}
  on('deleteActionGM',()=>{const panel=$('deletePanelGM');panel.open=true;panel.scrollIntoView({block:'center'});deletionTitle.focus()})
  on('deleteGM',()=>{
   if(busy)return warn('Another league request is in progress. Wait, then try again.')
   if(!ready())return warn('Type the exact league name and refresh if it changed.')
   if(confirm('Permanently delete "'+targetTitle+'" and its entire '+sport+' league history for all managers?'))call('delete_league',{confirmRoom:targetRoom,confirmTitle:deletionTitle.value},targetRoom)
  })
 }
 on('replaceGM',()=>{if(confirm('Transfer this team and remove the current manager?'))call('replace',{slot:+$('oldGM').value,manager:$('managerGM').value.trim()})})
 on('undoGM',()=>{if(confirm('Reverse the latest roster move and reset pending offers and claims?'))call('undo',{text:$('reasonGM').value})})
 const chat=$('chat')
 if(chat){
 chat.insertAdjacentHTML('afterend','<div class=gmLine>'+Object.keys(stickers).map(k=>btn('gif'+k,k.toUpperCase())).join('')+'</div>'+Object.entries(d.reactions||{}).map(([i,k])=>team(+i)+' '+(matchMedia('(prefers-reduced-motion: reduce)').matches?esc(k):'<img class=gmGif alt="'+esc(k)+'" src="data:image/gif;base64,'+stickers[k]+'">')).join(' '))
 Object.keys(stickers).forEach(kind=>on('gif'+kind,()=>call('reaction',{kind})))
 }
 if(!playing&&d.stage!=='final')return
 if(playing&&cfg.trades!=='Off'&&d.past.length<cfg.deadline){
 const last=d.block?.[me]
 v.insertAdjacentHTML('beforeend','<details class=tile><summary>Trade block</summary>'+Object.entries(d.block||{}).filter(([i,x])=>rosterOf(+i).includes(x.player)).map(([i,x])=>'<p>'+team(+i)+' · '+esc(x.player)+' · wants '+esc(x.want||'offers')+'</p>').join('')+sel('sellGM',[['','Remove listing'],...rosterOf(me).map(p=>[p,p])],last?.player)+input('wantGM','Looking for',70)+btn('blockGM','Update listing')+'</details>')
 on('blockGM',()=>call('block',{player:$('sellGM').value,want:$('wantGM').value}))
 }
 if(cfg.divisions==='Two')v.insertAdjacentHTML('beforeend','<details><summary>Division standings · W–L–T</summary>'+[1,0].map(i=>'<h4>'+esc(i?cfg.east:cfg.west)+'</h4>'+power(d.past.length).filter(x=>x.i%2===i).map(x=>team(x.i)+' · '+[x.w,x.l,x.t].join('–')).join('<br>')).join('')+'</details>')
 if(cfg.playoffs==='yes'){v.insertAdjacentHTML('beforeend','<details id=oddsGM><summary>Playoff predictor</summary><div></div></details>');const el=$('oddsGM');el.ontoggle=()=>{if(el.open&&el.isConnected)el.lastChild.innerHTML=forecast()}}
 for(const p of rosterOf(me))if(injury[p])alertGM(room+p,p+' · '+injury[p])
 for(const x of d.offers||[])if(x.b===me&&x.status==='pending')alertGM(room+x.id,d.title+' · Offer for '+x.get)
}
function jumpGM(){
 const tabs=[['Scores','#actionF'],['Lineup','#start0'],['Waivers','#waiveAdd'],['Trades','#giveF'],['Chat','#chat'],['Rules','#noticeGM']].filter(([_,q])=>box.querySelector(q))
 const nav=document.createElement('nav');nav.className='gmNav';nav.innerHTML=tabs.map(([name],i)=>btn('jump'+i,name)).join('');$('fmsg').after(nav)
 tabs.forEach(([,q],i)=>on('jump'+i,()=>{const x=box.querySelector(q);if(x.closest('details'))x.closest('details').open=true;x.scrollIntoView({block:'center'})}))
}

function lobby(){
 box.style.removeProperty('border-top');d=null;me=0;room=''
 const saved=Object.entries(JSON.parse(localStorage.getItem(key)||'{}'))
 frame('Our GM · Fantasy '+(fb?'Football':'Basketball'),'<p>'+(fb?'Weekly head-to-head · 2–12 teams · up to 18 weeks':'New opponent every day · 4–12 teams · daily by default')+'</p><p>Snake draft · customizable flex rosters, scoring and trade rules. Game stats with commissioner corrections and optional automatic finalization. No entry fee.</p><div class=tile>'+btn('newL','Create a league','accent')+' <strong>or</strong> '+input('invite','Invite code',16)+' '+btn('look','View league')+'</div>'+saved.map(([k,v])=>btn('r'+k,v+' · '+k)).join(' ')+'<details><summary>Manager access & recovery</summary><p>Your browser remembers your teams. Save your private key and league codes before changing devices. Anyone with the key can act as you. Only share the league invite.</p>'+btn('backup','Copy private key')+' <input type=password autocomplete=off id="recover" aria-label="Private manager key" placeholder="Private manager key">'+btn('restoreM','Switch manager')+'</details>')
 beat();clubLobby();box.insertAdjacentHTML('beforeend',guide());const spot=document.createElement('div');box.append(spot);leaders(base(0),spot,true)
 on('backup',()=>copy(secret));on('restoreM',()=>{const v=$('recover').value.trim();if(!/^[a-f0-9]{64}$/.test(v))return warn('Check your manager key.');if(confirm('Have you saved your current key? This switches both sports.')){localStorage.setItem('scopeManager',v);init();lobby()}})
 on('newL',()=>editor(false));on('look',()=>call('view',{},$('invite').value.trim().toUpperCase()));saved.forEach(([k])=>on('r'+k,()=>call('view',{},k)))
}
async function copy(x){try{await navigator.clipboard.writeText(x);warn('Copied.')}catch{prompt('Copy this value',x)}}
const defaults={percentages:'yes',automatic:'yes',playoffs:'no',median:'no',duration:fb?18:84,days:fb?7:1,trades:'Review',deadline:fb?12:60,hours:24,clock:0,starters:5,rounds:fb?16:13}
const configFields={duration:'Matchups in season',days:'Days per matchup',clock:'Pick clock in minutes · 0 for off',starters:'Starters · 1–12',rounds:'Draft rounds / roster spots · up to 30',trades:'Trades',deadline:'Last matchup for trades · 0 for none',hours:'Offer expires after hours · 1–168'}
const ids={"date":"2026-12-21","NBA":{"Jayson Tatum":[["PF","SF"],"1822"],"Mitchell Robinson":[["C"],"1887"],"Ron Harper Jr.":[["SF","SG"],"2412"],"Derrick White":[["PG","SG"],"1830"],"Payton Pritchard":[["PG","SG"],"2142"],"Chris Cenac Jr.":[["C","PF"],"4877"],"Paul George":[["PF","SF","SG"],"1074"],"Dillon Mitchell":[["PF","SF"],"4907"],"Jordan Walsh":[["SF","SG"],"2608"],"Hugo González":[["SF","SG"],"4752"],"Sam Hauser":[["PF","SF"],"2329"],"Mike Conley":[["PG"],"1200"],"Luka Garza":[["C"],"2268"],"Baylor Scheierman":[["PF","SF","SG"],"2721"],"Amari Williams":[["C"],"4784"],"Neemias Queta":[["C"],"2302"],"Devin Carter":[["PG","SG"],"2729"],"Josh Minott":[["C","PF","SF"],"2465"],"Mikel Brown Jr.":[["PG","SG"],"4871"],"Keon Ellis":[["PG","SG"],"2432"],"Danny Wolf":[["C","PF","SF"],"4743"],"Jordan Poole":[["PG","SG"],"2012"],"Drake Powell":[["PG","SF","SG"],"4745"],"Egor Dëmin":[["PG","SG"],"4744"],"Joshua Jefferson":[["PF","SF"],"4870"],"Nolan Traore":[["PG"],"4742"],"Moritz Wagner":[["C"],"1932"],"Grant Nelson":[["SF","SG"],"4853"],"Day'Ron Sharpe":[["C"],"2275"],"Noah Clowney":[["C","PF"],"2571"],"Trey Murphy III":[["SF","SG"],"2285"],"Julius Randle":[["C","PF"],"1535"],"Chaney Johnson":[["C","PF"],"4821"],"Ben Saraf":[["PG"],"4746"],"Andre Drummond":[["C"],"1131"],"Jordan Clarkson":[["SF","SG"],"1534"],"Dalton Knecht":[["SF","SG"],"2709"],"Miles McBride":[["PG","SG"],"2256"],"Josh Hart":[["PF","SF","SG"],"1803"],"Pacôme Dadiet":[["PF","SF","SG"],"2732"],"Jose Alvarado":[["PG","SG"],"2322"],"OG Anunoby":[["PF","SF"],"1831"],"Jalen Brunson":[["PG"],"1967"],"Tyler Kolek":[["PG","SG"],"2742"],"Jaden Akins":[["PG","SG"],"4966"],"Mikal Bridges":[["PF","SF","SG"],"1975"],"Karl-Anthony Towns":[["C","PF"],"1613"],"James Wiseman":[["C"],"2122"],"Landry Shamet":[["SF","SG"],"1899"],"Mohamed Diawara":[["PF"],"4767"],"Tyler Nickel":[["PF","SF"],"4893"],"Tyrese Maxey":[["PG","SG"],"2126"],"Labaron Philon Jr.":[["PG","SG"],"4865"],"Kentavious Caldwell-Pope":[["PG","SG"],"1141"],"Anfernee Simons":[["PG","SG"],"1983"],"Jaylen Brown":[["PF","SF","SG"],"1711"],"Caleb Love":[["PG","SG"],"4804"],"Justin Edwards":[["PF","SF"],"2748"],"Rayan Rupert":[["SF","SG"],"2615"],"Joel Embiid":[["C"],"1511"],"LeBron James":[["PF","PG","SF"],"1362"],"Dominick Barlow":[["C","PF"],"2492"],"Adem Bona":[["C"],"2749"],"Jabari Walker":[["C","PF"],"2477"],"Dean Wade":[["PF","SF"],"2008"],"VJ Edgecombe":[["PG","SG"],"4737"],"Tacko Fall":[["C"],"2058"],"Jamal Shead":[["PG","SG"],"2764"],"Kawhi Leonard":[["PF","SF","SG"],"1308"],"Scottie Barnes":[["PF","SF","SG"],"2289"],"Immanuel Quickley":[["PG","SG"],"2157"],"Jaden Bradley":[["PG","SG"],"4910"],"RJ Barrett":[["PF","SF","SG"],"2001"],"Nate Bittle":[["C"],"4967"],"Kyle Anderson":[["PF","SF"],"1548"],"Ja'Kobe Walter":[["SF","SG"],"2723"],"Malachi Smith":[["PG","SG"],"2703"],"Jakob Poeltl":[["C"],"1718"],"Allen Graves":[["C","PF","SF"],"4880"],"Collin Murray-Boyles":[["C","PF"],"4755"],"Trayce Jackson-Davis":[["C"],"2597"],"Alijah Martin":[["PG","SF","SG"],"4786"],"Jamison Battle":[["C","PF","SF"],"2831"],"Noa Essengue":[["PF","SF"],"4736"],"Josh Giddey":[["PG","SG"],"2313"],"Dailyn Swain":[["PF","SF"],"4863"],"Buddy Hield":[["SG"],"1707"],"Caleb Wilson":[["PF","SF"],"4862"],"Nic Claxton":[["C","PF"],"2032"],"Leonard Miller":[["C","PF"],"2621"],"Zach Collins":[["C"],"1866"],"Matas Buzelis":[["PF","SF"],"2835"],"Jordan Hawkins":[["SF","SG"],"2576"],"Tobe Awaka":[["PF","SF"],"4927"],"Jaylin Sellers":[["PG","SG"],"4928"],"Norman Powell":[["SF","SG"],"1637"],"Jalen Smith":[["C","PF"],"2156"],"Tre Jones":[["PG","SF","SG"],"2145"],"Isaac Okoro":[["SF","SG"],"2120"],"Patrick Williams":[["PF"],"2118"],"James Harden":[["PG"],"1240"],"Thomas Bryant":[["C"],"1797"],"Evan Mobley":[["C","PF"],"2259"],"Sam Merrill":[["SF","SG"],"2139"],"Peyton Watson":[["PF","SF"],"2454"],"Craig Porter Jr.":[["PG","SG"],"2640"],"Meleek Thomas":[["PG","SF","SG"],"4895"],"Khalifa Diop":[["C"],"2483"],"Jaylon Tyson":[["PF","SF","SG"],"2712"],"Tyrese Proctor":[["PG","SF","SG"],"4768"],"Jarrett Allen":[["C"],"1787"],"Mario Hezonja":[["PF","SF"],"1660"],"Donovan Mitchell":[["PG","SF","SG"],"1845"],"Zack Austin":[["PF","SF"],"4831"],"Norchad Omier":[["PF","SF"],"4820"],"Jalen Duren":[["C"],"2438"],"Cade Cunningham":[["PG"],"2267"],"Ronald Holland II":[["PF","SF"],"2836"],"Paul Reed":[["C","PF"],"2128"],"Chaz Lanier":[["PG","SG"],"4776"],"Ausar Thompson":[["PF","SF","SG"],"2566"],"Taurean Prince":[["PF","SF"],"1704"],"Isaac Jones":[["PF"],"2780"],"Isaiah Joe":[["SF","SG"],"2125"],"John Collins":[["C","PF"],"1809"],"Ebuka Okorie":[["PG","SG"],"4867"],"Daniss Jenkins":[["PG","SG"],"2776"],"Kevin Huerter":[["SF","SG"],"1941"],"Javonte Green":[["PF","SF","SG"],"2059"],"Tolu Smith":[["C"],"2863"],"Duncan Robinson":[["SF","SG"],"1961"],"Elijah Harkless":[["PG","SF","SG"],"2867"],"Tyrese Haliburton":[["PG","SG"],"2161"],"Obi Toppin":[["PF","SF"],"2119"],"Andrew Nembhard":[["PG","SG"],"2461"],"Braden Smith":[["PG","SG"],"4896"],"Jarace Walker":[["PF","SF"],"2563"],"T.J. McConnell":[["PG"],"1602"],"Kelly Oubre Jr.":[["PF","SF"],"1604"],"Jalen Slawson":[["PF","SF"],"2617"],"Larry Nance Jr.":[["C","PF"],"1620"],"Aaron Nesmith":[["SF","SG"],"2144"],"Kobe Brown":[["PF","SF"],"2579"],"Ben Sheppard":[["SF","SG"],"2562"],"Quenton Jackson":[["PG","SG"],"2521"],"Jay Huff":[["C"],"2335"],"Ivica Zubac":[["C"],"1697"],"Pascal Siakam":[["C","PF","SF"],"1716"],"Jericho Sims":[["C","PF"],"2257"],"Brayden Burries":[["PG","SG"],"4883"],"Myles Turner":[["C"],"1595"],"Gary Trent Jr.":[["SF","SG"],"1982"],"Kel'el Ware":[["C","PF"],"2726"],"Tyler Herro":[["PG","SG"],"2086"],"Caris LeVert":[["SF","SG"],"1690"],"Ryan Rollins":[["PG","SG"],"2463"],"Nate Ament":[["PF","SF"],"4884"],"Kyle Kuzma":[["PF","SF"],"1799"],"AJ Green":[["SF","SG"],"2417"],"Ousmane Dieng":[["PF","SF","SG"],"2482"],"Bogoljub Marković":[["PF","SF"],"4789"],"Jaime Jaquez Jr.":[["PF","SF","SG"],"2583"],"Kasparas Jakučionis":[["PG","SG"],"4759"],"Cormac Ryan":[["PG","SG"],"2856"],"Pete Nance":[["C","PF","SF"],"2657"],"RayJ Dennis":[["PG"],"2860"],"Luguentz Dort":[["SF","SG"],"2095"],"Jalen Johnson":[["PF","SF"],"2284"],"Aaron Wiggins":[["PF","SF","SG"],"2299"],"CJ McCollum":[["PG","SG"],"1450"],"Kingston Flemings":[["PG","SG"],"4876"],"Dyson Daniels":[["PG","SF","SG"],"2449"],"Nickeil Alexander-Walker":[["PG","SF","SG"],"2055"],"Dorian Finney-Smith":[["PF","SF"],"1728"],"Asa Newell":[["C","PF"],"4749"],"Onyeka Okongwu":[["C","PF"],"2136"],"Zuby Ejiofor":[["C","PF"],"4875"],"Jalen Wilson":[["PF","SF"],"2600"],"Corey Kispert":[["SF","SG"],"2266"],"Jock Landale":[["C"],"2317"],"Royce O'Neale":[["PF","SF"],"1841"],"Naz Reid":[["C","PF"],"2036"],"Grant Williams":[["PF"],"2061"],"Coby White":[["PG","SG"],"1998"],"Sion James":[["SF","SG"],"4778"],"Christian Anderson":[["PG","SG"],"4868"],"Kon Knueppel":[["SF","SG"],"4740"],"Grayson Allen":[["SF","SG"],"1959"],"Ryan Kalkbrenner":[["C"],"4777"],"Moussa Diabaté":[["C","PF"],"2474"],"PJ Hall":[["C"],"2773"],"Dennis Schröder":[["PG","SG"],"1254"],"Hannes Steinbach":[["C","PF"],"4869"],"Brandon Miller":[["PF","SF","SG"],"2568"],"Tidjane Salaün":[["C","PF"],"2736"],"Liam McNeeley":[["SF","SG"],"4741"],"Simone Fontecchio":[["C","PF"],"2497"],"Davion Mitchell":[["PG","SG"],"2301"],"Ryan Conwell":[["PG","SG"],"4915"],"Nikola Jović":[["C","PF","SF"],"2480"],"Giannis Antetokounmpo":[["C","PF"],"1380"],"Nick Richards":[["C"],"2141"],"Pelle Larsson":[["SF","SG"],"2768"],"Tim Hardaway Jr.":[["SF","SG"],"1029"],"Klay Thompson":[["PF","SF","SG"],"1081"],"Dru Smith":[["PG","SG"],"2360"],"Bam Adebayo":[["C","PF"],"1846"],"Myron Gardner":[["PF","SF"],"4813"],"Keshad Johnson":[["PF","SF"],"2767"],"Andrew Wiggins":[["PF","SF","SG"],"1525"],"Tre Donaldson":[["PG","SG"],"4914"],"Bobby Portis Jr.":[["C","PF"],"1589"],"Anthony Black":[["PG","SF","SG"],"2590"],"Jevon Carter":[["PG","SG"],"1925"],"Desmond Bane":[["PG","SF","SG"],"2143"],"Jalen Suggs":[["PG","SG"],"2305"],"Paolo Banchero":[["PF"],"2458"],"Kevin Porter Jr.":[["PG","SG"],"2009"],"Jamal Cain":[["SF","SG"],"2537"],"Nikola Vučević":[["C"],"1486"],"Jase Richardson":[["PG","SG"],"4765"],"Colin Castleton":[["PF","SF"],"2642"],"Franz Wagner":[["PF","SF"],"2304"],"Tristan da Silva":[["PF","SF"],"2711"],"Alex Morales":[["PG","SG"],"2658"],"Wendell Carter Jr.":[["C","PF"],"1883"],"Goga Bitadze":[["C"],"2010"],"Bilal Coulibaly":[["PF","SF"],"2565"],"Tre Mann":[["PG","SG"],"2297"],"Trae Young":[["PG"],"1945"],"AJ Dybantsa":[["PF","SF","SG"],"4866"],"Bub Carrington":[["PG","SG"],"2715"],"Deandre Ayton":[["C"],"1974"],"Justin Champagnie":[["PF"],"2324"],"Tre Johnson":[["PG","SG"],"4738"],"Anthony Gill":[["C","PF"],"2192"],"Kyshawn George":[["SF","SG"],"2714"],"Alex Sarr":[["C","PF"],"2733"],"Khris Middleton":[["PF","SF"],"1378"],"Anthony Davis":[["C","PF"],"1272"],"Will Riley":[["PF","SF","SG"],"4739"],"Felix Okpara":[["C","PF"],"4898"],"Christian Braun":[["SF","SG"],"2457"],"Cam Whitmore":[["PF","SF"],"2573"],"Julian Strawther":[["PF","SF","SG"],"2589"],"Marvin Bagley III":[["C"],"1986"],"Tyus Jones":[["PG"],"1614"],"Trevon Brazile":[["PF","SF"],"4922"],"Ryan Nembhard":[["PG","SG"],"4808"],"DeMar DeRozan":[["PF","SF","SG"],"1321"],"Alpha Diallo":[["PG","SG"],"4934"],"Bryce Hopkins":[["PF","SF","SG"],"4923"],"DaRon Holmes II":[["C"],"2730"],"Nikola Jokić":[["C"],"1658"],"Spencer Jones":[["PF","SF"],"2833"],"Zeke Nnaji":[["C","PF"],"2164"],"Cameron Johnson":[["PF","SF","SG"],"2091"],"Jamal Murray":[["PG","SG"],"1747"],"Aaron Gordon":[["C","PF"],"1585"],"LaMelo Ball":[["PG","SG"],"2179"],"Jaden McDaniels":[["PF","SF"],"2135"],"Terrence Shannon Jr":[["PF","SF","SG"],"2716"],"Anthony Edwards":[["PG","SG"],"2133"],"Jaylen Clark":[["SF","SG"],"2602"],"Bones Hyland":[["PG","SG"],"2303"],"Cody Williams":[["SF","SG"],"2725"],"Ayo Dosunmu":[["PG","SG"],"2255"],"Zyon Pullin":[["PG"],"2784"],"Joan Beringer":[["C"],"4747"],"Johni Broome":[["C"],"4774"],"Jonathan Kuminga":[["PF","SF"],"2306"],"Rudy Gobert":[["C"],"1350"],"Isaiah Evans":[["PG","SG"],"4900"],"Trey Lyles":[["C","PF"],"1640"],"Rocco Zikarsky":[["C"],"4779"],"Shai Gilgeous-Alexander":[["PG","SG"],"1957"],"Jared McCain":[["PG","SG"],"2713"],"Jaylin Williams":[["C","PF"],"2475"],"Chet Holmgren":[["C","PF"],"2455"],"Jalen Williams":[["PF","SF","SG"],"2453"],"Alex Caruso":[["PF","SF"],"1801"],"Bennett Stirtz":[["PG","SG"],"4889"],"Aday Mara":[["C","PF"],"4888"],"Micah Peavy":[["PF","SF"],"4783"],"Nique Clifford":[["SF","SG"],"4764"],"Josh Dix":[["PG","SG"],"4920"],"Cason Wallace":[["PG","SF","SG"],"2586"],"Brooks Barnhizer":[["PF","SF"],"4792"],"Ajay Mitchell":[["PG","SF","SG"],"2772"],"Kenrich Williams":[["C","PF"],"1946"],"Nikola Topić":[["PG"],"2734"],"Isaiah Hartenstein":[["C","PF"],"1934"],"Damian Lillard":[["PG","SG"],"1444"],"Scoot Henderson":[["PG","SG"],"2620"],"Ja Morant":[["PG","SG"],"2040"],"John Tonje":[["PG","SG"],"4788"],"Jrue Holiday":[["PG","SG"],"1265"],"Deni Avdija":[["PF","SF","SG"],"2181"],"Micah Potter":[["C"],"2358"],"Branden Carlson":[["C"],"2781"],"Chris Youngblood":[["PG","SG"],"4830"],"Yang Hansen":[["C"],"4763"],"Donovan Clingan":[["C"],"2728"],"Vít Krejčí":[["PF","SF","SG"],"2185"],"Jayson Kent":[["SF"],"4855"],"Toumani Camara":[["PF","SF","SG"],"2613"],"Robert Williams III":[["C"],"1950"],"Sidy Cissoko":[["C","PF","SG"],"2622"],"Jonas Aidoo":[["C"],"4961"],"Harrison Ingram":[["PF","SF"],"2761"],"Kobe Bufkin":[["PG"],"2575"],"Kyle Filipowski":[["C","PF"],"2766"],"Keyonte George":[["PG","SG"],"2580"],"Josh Green":[["SF","SG"],"2155"],"Isaiah Collier":[["PG"],"2724"],"Svi Mykhailiuk":[["SF","SG"],"1907"],"Jaxson Hayes":[["C","PF"],"2053"],"Ace Bailey":[["PF","SF","SG"],"4758"],"Jaren Jackson Jr.":[["C","PF"],"1924"],"Josh Okogie":[["SF","SG"],"1920"],"Darryn Peterson":[["PG","SG"],"4882"],"Lauri Markkanen":[["PF","SF"],"1752"],"Cam Thomas":[["PG","SG"],"2278"],"Brice Sensabaugh":[["PF","SF","SG"],"2581"],"Jusuf Nurkić":[["C"],"1583"],"Mo Bamba":[["C"],"1994"],"Gary Payton II":[["PG","SF","SG"],"1726"],"Yaxel Lendeborg":[["C","PF","SF"],"4864"],"Brandin Podziemski":[["PG","SG"],"2564"],"Will Richard":[["PG","SF","SG"],"4773"],"De'Anthony Melton":[["PG","SG"],"1972"],"Brandon Williams":[["PG"],"2397"],"Gui Santos":[["PF","SF"],"2488"],"LJ Cryer":[["PG"],"4838"],"Al Horford":[["C","PF"],"1257"],"Draymond Green":[["C","PF"],"1082"],"Charles Bassey":[["C"],"2265"],"Stephen Curry":[["PG"],"1085"],"Georges Niang":[["PF"],"1671"],"Malevy Leons":[["C","PF"],"2855"],"Graham Ike":[["PF","SF"],"4949"],"Keaton Wagler":[["PG","SG"],"4881"],"Kobe Sanders":[["PF","SF","SG"],"4787"],"Derrick Jones Jr.":[["PF","SF"],"1736"],"Brandon Ingram":[["PF","SF","SG"],"1698"],"Kris Dunn":[["PG","SG"],"1691"],"Gradey Dick":[["SF","SG"],"2578"],"Darius Garland":[["PG"],"2007"],"Brook Lopez":[["C"],"1178"],"Nick Martinelli":[["PF","SF"],"4911"],"Yanic Konan Niederhäuser":[["C"],"4756"],"Baba Miller":[["PF","SF"],"4913"],"Jalen Pickett":[["PG","SG"],"2619"],"Isaiah Jackson":[["C"],"2260"],"Cam Christie":[["SF","SG"],"2765"],"Rui Hachimura":[["PF","SF"],"2020"],"Max Strus":[["PF","SF"],"1999"],"Adou Thiero":[["PF","SF"],"4781"],"Jarred Vanderbilt":[["C","PF"],"1987"],"Matisse Thybulle":[["SF","SG"],"2017"],"Quentin Grimes":[["SF","SG"],"2258"],"Jaden Hardy":[["PG","SF","SG"],"2485"],"Bronny James":[["PG","SG"],"2755"],"Collin Sexton":[["PG","SG"],"1892"],"Ziaire Williams":[["SF","SG"],"2280"],"Jake LaRavia":[["SF","SG"],"2444"],"Walker Kessler":[["C"],"2441"],"Austin Reaves":[["PG","SG"],"2316"],"Carson Cooper":[["C"],"4930"],"Chris Mañon":[["SF","SG"],"4812"],"Cameron Carr":[["PG","SG"],"4874"],"Sandro Mamukelashvili":[["C","PF"],"2296"],"Kevon Looney":[["C"],"1598"],"Luka Dončić":[["PG"],"1970"],"Ryan Dunn":[["PF","SF"],"2710"],"Drew Timme":[["C","PF"],"2637"],"Dillon Brooks":[["PF","SF","SG"],"1792"],"Dejounte Murray":[["PG","SG"],"1713"],"Luke Kennard":[["PG","SF","SG"],"1777"],"Khaman Maluach":[["C"],"4761"],"Oso Ighodaro":[["C"],"2771"],"Collin Gillespie":[["PG","SG"],"2422"],"Devin Booker":[["PG","SG"],"1648"],"Jamaree Bouyea":[["PF"],"2431"],"Koa Peat":[["PF","SF"],"4887"],"Rasheer Fleming":[["PF"],"4791"],"Miles Bridges":[["PF","SF"],"1913"],"Jordan Goodwin":[["SF","SG"],"2341"],"Duop Reath":[["C","PF"],"2654"],"Pat Spencer":[["SF","SG"],"2505"],"Malik Monk":[["PG","SG"],"1779"],"Darius Acuff Jr.":[["PG","SG"],"4891"],"Zach LaVine":[["SF","SG"],"1526"],"Precious Achiuwa":[["C","PF"],"2152"],"Gabe Vincent":[["PG"],"2084"],"Domantas Sabonis":[["C","PF"],"1739"],"Keegan Murray":[["PF","SF"],"2456"],"De'Andre Hunter":[["PF","SF"],"2050"],"Leaky Black":[["PF","SF"],"2644"],"Jonathan Mogbo":[["C","PF"],"2763"],"Daeqwon Plowden":[["PF","SF"],"2514"],"Dylan Cardwell":[["C","PF"],"4807"],"Alex Karaban":[["PF","SF"],"4890"],"Emanuel Sharp":[["PG","SG"],"4921"],"Maxime Raynaud":[["C"],"4793"],"Max Christie":[["SF","SG"],"2468"],"Walter Clayton Jr.":[["PG"],"4757"],"Naji Marshall":[["PF","SF","SG"],"2233"],"Marcus Sasser":[["PG"],"2567"],"Jett Howard":[["SF","SG"],"2591"],"Zaccharie Risacher":[["SF"],"2737"],"Kyrie Irving":[["PG","SG"],"1054"],"Morez Johnson Jr.":[["C","PF"],"4885"],"Caleb Martin":[["PF","SF","SG"],"2028"],"Daniel Gafford":[["C"],"1997"],"P.J. Washington":[["C","PF","SF"],"2029"],"Moussa Cissé":[["C"],"4818"],"Cooper Flagg":[["PG","SF","SG"],"4760"],"Tobi Lawal":[["PF","SF"],"4917"],"Santi Aldama":[["PF","SF"],"2281"],"Sergio de Larrea":[["PG","SG"],"4886"],"Amen Thompson":[["PG","SF","SG"],"2574"],"Bruce Thornton":[["PG","SG"],"4904"],"Fred VanVleet":[["PG"],"1717"],"Kevin Durant":[["PF","SF"],"1433"],"Jae'Sean Tate":[["SF","SG"],"2193"],"Oscar Tshiebwe":[["C"],"2632"],"Jabari Smith Jr.":[["C","PF"],"2445"],"Steven Adams":[["C"],"1432"],"Reed Sheppard":[["PG","SG"],"2719"],"Tari Eason":[["SF","SG"],"2447"],"Isaiah Crawford":[["PF","SF"],"2779"],"Alperen Sengun":[["C","PF"],"2308"],"Clint Capela":[["C"],"1541"],"Bogdan Bogdanović":[["PG","SF","SG"],"1871"],"Marcus Smart":[["PG","SF","SG"],"1546"],"Jaylen Wells":[["SF","SG"],"2753"],"Scotty Pippen Jr.":[["PG"],"2416"],"Ty Jerome":[["PG","SG"],"2090"],"Jerami Grant":[["PF","SF"],"1512"],"Javon Small":[["PG","SG"],"4780"],"Zach Edey":[["C"],"2718"],"Kris Murray":[["PF","SF","SG"],"2587"],"Olivier-Maxence Prosper":[["C","PF","SF"],"2585"],"Jahmai Mashack":[["PG","SF","SG"],"4782"],"Taylor Hendricks":[["C","PF"],"2582"],"Cedric Coward":[["SF","SG"],"4748"],"Cam Spencer":[["PG","SF","SG"],"2752"],"Cameron Boozer":[["C","PF"],"4873"],"Isaiah Stewart":[["C","PF"],"2159"],"Karim López":[["PF","SF"],"4872"],"Quinten Post":[["C"],"2747"],"GG Jackson":[["PF","SF"],"2603"],"Jeremiah Fears":[["PG","SG"],"4750"],"Zion Williamson":[["PF","SF"],"2054"],"Herbert Jones":[["SF","SG"],"2286"],"Jalen Green":[["SF","SG"],"2309"],"DeAndre Jordan":[["C"],"1328"],"Malik Dia":[["PF","SF"],"4937"],"Trendon Watford":[["PF"],"2325"],"Jaron Pierre Jr.":[["PG","SG"],"4906"],"Bryce McGowens":[["SF","SG"],"2464"],"Julian Reese":[["C"],"4851"],"AJ Johnson":[["PG","SG"],"2738"],"Terance Mann":[["SF","SG"],"2074"],"Michael Porter Jr.":[["PF","SF","SG"],"1988"],"Karlo Matković":[["C","PF"],"2490"],"Yves Missi":[["C"],"2720"],"Derik Queen":[["C","PF"],"4751"],"Bennedict Mathurin":[["SF","SG"],"2435"],"Saddiq Bey":[["PF","SF"],"2131"],"Jordan McLaughlin":[["PG"],"2037"],"Victor Wembanyama":[["C"],"2577"],"Dylan Harper":[["PG","SF","SG"],"4754"],"Keldon Johnson":[["PF","SF"],"2065"],"De'Aaron Fox":[["PG"],"1872"],"Stephon Castle":[["PG","SF","SG"],"2722"],"Luke Kornet":[["C"],"1759"],"Tarris Reed Jr.":[["C"],"4878"],"Carter Bryant":[["PF","SF"],"4753"],"Maliq Brown":[["PF","SF"],"4909"],"Ja'Kobi Gillespie":[["PG","SG"],"4908"],"Tobias Harris":[["PF"],"1487"],"Devin Vassell":[["PF","SF","SG"],"2146"],"David Jones Garcia":[["PF","SF"],"2818"],"Julian Champagnie":[["PF","SF","SG"],"2494"],"Harrison Barnes":[["C","PF"],"1092"]},"NFL":{"Tyler Allgeier":[["RB"],"8132"],"Carson Beck":[["QB"],"13272"],"Jalen Brooks":[["WR"],"11034"],"Phillip Dorsett II":[["WR"],"2334"],"Simi Fehoko":[["WR"],"7812"],"Jerome Ford":[["RB"],"8143"],"Elijah Higgins":[["TE"],"10231"],"Evan Hull":[["RB"],"9220"],"Josh Johnson":[["QB"],"260"],"Hunter Long":[["TE"],"7535"],"Trey McBride":[["TE"],"8130"],"Teagan Quitoriano":[["TE"],"8227"],"Kedon Slovis":[["QB"],"11648"],"Reggie Virgil":[["WR"],"13297"],"Harrison Wallace III":[["WR"],"13670"],"Ke'Shawn Williams":[["WR"],"12971"],"Kendrick Bourne":[["WR"],"4454"],"Jeremiyah Love":[["RB"],"13287"],"Gardner Minshew II":[["QB"],"6011"],"Michael Wilson":[["WR"],"10232"],"Chris Blair":[["WR"],"7521"],"Zachariah Branch":[["WR"],"13320"],"Beaux Collins":[["WR"],"12889"],"Andy Dalton":[["QB"],"829"],"Jahan Dotson":[["WR"],"8119"],"Khalil Herbert":[["RB"],"7608"],"Austin Hooper":[["TE"],"3202"],"Drake London":[["WR"],"8112"],"Jam Miller":[["RB"],"13403"],"Nick Muse":[["TE"],"8523"],"Kyle Pitts Sr.":[["TE"],"7553"],"Bijan Robinson":[["RB"],"9509"],"Jack Strand":[["QB"],"13602"],"Charlie Woerner":[["TE"],"7075"],"Olamide Zaccheaus":[["WR"],"6271"],"Michael Penix Jr.":[["QB"],"11559"],"Brian Robinson Jr.":[["RB"],"8154"],"Rasheen Ali":[["RB"],"11570"],"Mark Andrews":[["TE"],"5012"],"Rashod Bateman":[["WR"],"7571"],"Jacoby Brissett":[["QB"],"3257"],"Josh Cuevas":[["TE"],"13273"],"Joe Fagnano":[["QB"],"13350"],"Zay Flowers":[["WR"],"9997"],"Derrick Henry":[["RB"],"3198"],"Matt Hibner":[["TE"],"13324"],"Justice Hill":[["RB"],"5995"],"Ja'Kobi Lane":[["WR"],"13293"],"Gage Larvadain":[["WR"],"13101"],"Chris Moore":[["WR"],"3269"],"Elijah Sarratt":[["WR"],"13268"],"Nick Vannett":[["TE"],"3258"],"Devontez Walker":[["WR"],"11629"],"Tyler Huntley":[["QB"],"7083"],"Lamar Jackson":[["QB"],"4881"],"Durham Smythe":[["TE"],"5008"],"Josh Allen":[["QB"],"4984"],"Kyle Allen":[["QB"],"5127"],"Skyler Bell":[["WR"],"13402"],"Keon Coleman":[["WR"],"11637"],"James Cook III":[["RB"],"8138"],"Ray Davis":[["RB"],"11575"],"Greg Dortch":[["WR"],"5970"],"Jackson Hawes":[["TE"],"12658"],"Ty Johnson":[["RB"],"6039"],"Dalton Kincaid":[["TE"],"10236"],"Dawson Knox":[["TE"],"5906"],"Keleki Latu":[["TE"],"12765"],"DJ Moore":[["WR"],"4983"],"Khalil Shakir":[["WR"],"8134"],"Tyrell Shavers":[["WR"],"11377"],"Joshua Palmer":[["WR"],"7670"],"Jonathon Brooks":[["RB"],"11583"],"Jalen Coker":[["WR"],"11646"],"Trevor Etienne":[["RB"],"12531"],"Mitchell Evans":[["TE"],"12473"],"Feleipe Franks":[["TE"],"7531"],"Chuba Hubbard":[["RB"],"7594"],"Tetairoa McMillan":[["WR"],"12526"],"John Metchie III":[["WR"],"8147"],"Kenny Pickett":[["QB"],"8160"],"Ja'seem Reed":[["WR"],"13179"],"Ja'Tavion Sanders":[["TE"],"11600"],"Brycen Tremayne":[["WR"],"11157"],"Tommy Tremble":[["TE"],"7694"],"Anthony Tyus III":[["RB"],"12939"],"Darren Waller":[["TE"],"2505"],"Bryce Young":[["QB"],"9228"],"Xavier Legette":[["WR"],"11626"],"Salvon Ahmed":[["RB"],"6918"],"Tyson Bagent":[["QB"],"11256"],"Luther Burden III":[["WR"],"12519"],"Stephen Carlson":[["TE"],"6451"],"Roschon Johnson":[["RB"],"10235"],"Case Keenum":[["QB"],"1737"],"Colston Loveland":[["TE"],"12517"],"Kyle Monangai":[["RB"],"12534"],"Rome Odunze":[["WR"],"11620"],"Kalif Raymond":[["WR"],"3634"],"Sam Roush":[["TE"],"13322"],"D'Andre Swift":[["RB"],"6790"],"Zavion Thomas":[["WR"],"13411"],"Jahdae Walker":[["WR"],"13079"],"Caleb Williams":[["QB"],"11560"],"Nikola Kalinic":[["TE"],"8107"],"Cole Kmet":[["TE"],"6826"],"Hayden Large":[["TE"],"13712"],"Zavier Scott":[["RB"],"11299"],"Tahj Brooks":[["RB"],"12543"],"Chase Brown":[["RB"],"9224"],"Joe Burrow":[["QB"],"6770"],"Ja'Marr Chase":[["WR"],"7564"],"Jack Endries":[["TE"],"13282"],"Joe Flacco":[["QB"],"19"],"Mike Gesicki":[["TE"],"4993"],"Cam Grandy":[["TE"],"12062"],"Tee Higgins":[["WR"],"6801"],"Andrei Iosivas":[["WR"],"10226"],"Dohnte Meyers":[["WR"],"13264"],"Samaje Perine":[["RB"],"4147"],"Drew Sample":[["TE"],"6001"],"Colbie Young":[["WR"],"13477"],"Erick All Jr.":[["TE"],"11592"],"Tanner Hudson":[["TE"],"5409"],"Dillon Bell":[["WR"],"13621"],"Isaiah Bond":[["WR"],"12503"],"Denzel Boston":[["WR"],"13346"],"KC Concepcion":[["WR"],"13298"],"Malachi Corley":[["WR"],"11617"],"Harold Fannin Jr.":[["TE"],"12506"],"Jimmy Horn Jr.":[["WR"],"12523"],"Jerry Jeudy":[["WR"],"6783"],"Quinshon Judkins":[["RB"],"12512"],"Zaire Mitchell-Paden":[["TE"],"8799"],"Carsen Ryan":[["TE"],"13580"],"Dylan Sampson":[["RB"],"12469"],"Raheim Sanders":[["RB"],"12472"],"Shedeur Sanders":[["QB"],"12524"],"Tylan Wallace":[["WR"],"7595"],"Blake Whiteheart":[["TE"],"11201"],"Deshaun Watson":[["QB"],"4017"],"Camden Brown":[["WR"],"13726"],"Jake Ferguson":[["TE"],"8110"],"Ryan Flournoy":[["WR"],"11783"],"Sam Howell":[["QB"],"8162"],"CeeDee Lamb":[["WR"],"6786"],"Kendre Miller":[["RB"],"9757"],"Jonathan Mingo":[["WR"],"10225"],"James Mitchell":[["TE"],"8170"],"George Pickens":[["WR"],"8137"],"Dak Prescott":[["QB"],"3294"],"Luke Schoonmaker":[["TE"],"10871"],"Brevyn Spann-Ford":[["TE"],"11593"],"KaVontae Turpin":[["WR"],"8917"],"Marquez Valdes-Scantling":[["WR"],"5086"],"Javonte Williams":[["RB"],"7588"],"Tyler Goodson":[["RB"],"8207"],"Nate Adkins":[["TE"],"11433"],"Tyler Badie":[["RB"],"8208"],"Pat Bryant":[["WR"],"12492"],"Jonah Coleman":[["RB"],"13345"],"Evan Engram":[["TE"],"4066"],"Troy Franklin":[["WR"],"11627"],"RJ Harvey":[["RB"],"12489"],"Kolbe Katsis":[["WR"],"13981"],"Marvin Mims Jr.":[["WR"],"9494"],"Bo Nix":[["QB"],"11563"],"Jarrett Stidham":[["QB"],"6136"],"Courtland Sutton":[["WR"],"5045"],"Adam Trautman":[["TE"],"6869"],"Jaylen Waddle":[["WR"],"7526"],"DeAndre Carter":[["WR"],"2750"],"Tyler Conklin":[["TE"],"5133"],"Joshua Dobbs":[["QB"],"4179"],"Jahmyr Gibbs":[["RB"],"9221"],"Jared Goff":[["QB"],"3163"],"Sam LaPorta":[["TE"],"10859"],"Tay Martin":[["WR"],"8250"],"Isiah Pacheco":[["RB"],"8205"],"Jacob Saylors":[["RB"],"11237"],"Amon-Ra St. Brown":[["WR"],"7547"],"Isaac TeSlaa":[["WR"],"12535"],"Sione Vaki":[["RB"],"11729"],"Jameson Williams":[["WR"],"8148"],"Brock Wright":[["TE"],"7891"],"Tom Kennedy":[["WR"],"6588"],"Chris Brooks":[["RB"],"11370"],"Matthew Golden":[["WR"],"12501"],"Josh Jacobs":[["RB"],"5850"],"Kaleb Johnson":[["RB"],"12504"],"Tucker Kraft":[["TE"],"9484"],"MarShawn Lloyd":[["RB"],"11581"],"Jordan Love":[["QB"],"6804"],"Bo Melton":[["WR"],"8204"],"Skyy Moore":[["WR"],"8168"],"Mark Redman":[["TE"],"13013"],"Jonnu Smith":[["TE"],"4144"],"J. Michael Sturdivant":[["WR"],"13770"],"Tyrod Taylor":[["QB"],"827"],"Christian Watson":[["WR"],"8167"],"Savion Williams":[["WR"],"12482"],"Jayden Reed":[["WR"],"10222"],"Josh Whyle":[["TE"],"10212"],"Lewis Bond":[["WR"],"13541"],"Kayshon Boutte":[["WR"],"9504"],"Nico Collins":[["WR"],"7569"],"Tank Dell":[["WR"],"9502"],"Emari Demercado":[["RB"],"11199"],"Marvin Harrison Jr.":[["WR"],"11628"],"Xavier Hutchinson":[["WR"],"10218"],"Brevin Jordan":[["TE"],"7568"],"Marlin Klein":[["TE"],"13307"],"Woody Marks":[["RB"],"12474"],"Davis Mills":[["QB"],"7585"],"Foster Moreau":[["TE"],"5985"],"Jaylin Noel":[["WR"],"12536"],"Nikko Remigio":[["WR"],"11320"],"Dalton Schultz":[["TE"],"5001"],"Cade Stover":[["TE"],"11599"],"C.J. Stroud":[["QB"],"9758"],"British Brooks":[["RB"],"12171"],"David Montgomery":[["RB"],"5892"],"Pharaoh Brown":[["TE"],"4443"],"Deion Burks":[["WR"],"13333"],"Ashton Dulin":[["WR"],"6427"],"DJ Giddens":[["RB"],"12471"],"Anthony Gould":[["WR"],"11762"],"Will Mallory":[["TE"],"10220"],"Seth McGowan":[["RB"],"13424"],"Drew Ogletree":[["TE"],"8489"],"Anthony Richardson Sr.":[["QB"],"9229"],"Jonathan Taylor":[["RB"],"6813"],"Laquon Treadwell":[["WR"],"3155"],"Tyler Warren":[["TE"],"12518"],"Quez Watkins":[["WR"],"6927"],"Mo Alie-Cox":[["TE"],"4054"],"Alec Pierce":[["WR"],"8142"],"Ameer Abdullah":[["RB"],"2359"],"LeQuint Allen Jr.":[["RB"],"12544"],"Nate Boerkircher":[["TE"],"13299"],"Josh Cameron":[["WR"],"13394"],"J.K. Dobbins":[["RB"],"6806"],"Quinn Ewers":[["QB"],"12500"],"Tanner Koziol":[["TE"],"13408"],"Trevor Lawrence":[["QB"],"7523"],"Jakobi Meyers":[["WR"],"5947"],"Quintin Morris":[["TE"],"7536"],"Chris Rodriguez Jr.":[["RB"],"10219"],"Brenton Strange":[["TE"],"9480"],"Brian Thomas Jr.":[["WR"],"11631"],"Austin Trammell":[["WR"],"7746"],"Bhayshul Tuten":[["RB"],"12490"],"Parker Washington":[["WR"],"9487"],"CJ Williams":[["WR"],"13554"],"Cyrus Allen":[["WR"],"13413"],"Andrew Armstrong":[["WR"],"12863"],"Jake Briningstool":[["TE"],"12817"],"Josh Downs":[["WR"],"9500"],"Justin Fields":[["QB"],"7591"],"John FitzPatrick":[["TE"],"8500"],"Noah Gray":[["TE"],"7828"],"Emmett Johnson":[["RB"],"13337"],"Travis Kelce":[["TE"],"1466"],"Patrick Mahomes":[["QB"],"4046"],"Jaydn Ott":[["RB"],"13419"],"Rashee Rice":[["WR"],"10229"],"Kenneth Walker III":[["RB"],"8151"],"Xavier Worthy":[["WR"],"11624"],"Jeff Caldwell":[["WR"],"13392"],"Jalen Royals":[["WR"],"12505"],"Brashard Smith":[["RB"],"12455"],"Tyquan Thornton":[["WR"],"8188"],"Jared Wiley":[["TE"],"11595"],"Jack Bech":[["WR"],"12483"],"Malik Benson":[["WR"],"13329"],"Brock Bowers":[["TE"],"11604"],"Ashton Jeanty":[["RB"],"12527"],"Dylan Laube":[["RB"],"11574"],"Michael Mayer":[["TE"],"9482"],"Fernando Mendoza":[["QB"],"13269"],"Chris Myarick":[["TE"],"6529"],"Jalen Nailor":[["WR"],"8180"],"Aidan O'Connell":[["QB"],"10866"],"Carter Runyon":[["TE"],"13122"],"Ian Thomas":[["TE"],"4995"],"Tre Tucker":[["WR"],"10213"],"Mike Washington Jr.":[["RB"],"13305"],"Dareke Young":[["WR"],"8527"],"Derius Davis":[["WR"],"10234"],"Oronde Gadsden":[["TE"],"12493"],"Omarion Hampton":[["RB"],"12507"],"Tre' Harris":[["WR"],"12509"],"Justin Herbert":[["QB"],"6797"],"Patrick Herbert":[["TE"],"12901"],"Quentin Johnston":[["WR"],"9754"],"Charlie Kolar":[["TE"],"8127"],"KeAndre Lambert-Smith":[["WR"],"12670"],"Ladd McConkey":[["WR"],"11635"],"Jaleel McLaughlin":[["RB"],"11439"],"Keaton Mitchell":[["RB"],"9511"],"David Njoku":[["TE"],"4033"],"DJ Uiagalelei":[["QB"],"12773"],"Kimani Vidal":[["RB"],"11647"],"Brenen Thompson":[["WR"],"13380"],"Tutu Atwell":[["WR"],"7562"],"Stetson Bennett IV":[["QB"],"10857"],"Blake Corum":[["RB"],"11586"],"CJ Daniels":[["WR"],"13270"],"Tyler Higbee":[["TE"],"3271"],"Max Klare":[["TE"],"13278"],"Konata Mumpfield":[["WR"],"12718"],"Colby Parkinson":[["TE"],"6865"],"Brennan Presley":[["WR"],"13011"],"Ronnie Rivers":[["RB"],"8195"],"Xavier Smith":[["WR"],"11168"],"Matthew Stafford":[["QB"],"421"],"Jack Stoll":[["TE"],"7946"],"Kyren Williams":[["RB"],"8150"],"Davante Adams":[["WR"],"2133"],"Davis Allen":[["TE"],"10214"],"Dean Connors":[["RB"],"13315"],"Terrance Ferguson":[["TE"],"12487"],"Puka Nacua":[["WR"],"9493"],"Jordan Whittington":[["WR"],"11623"],"Kaytron Allen":[["RB"],"13405"],"Chris Bell":[["WR"],"13311"],"Kevin Coleman Jr.":[["WR"],"13338"],"Caleb Douglas":[["WR"],"13296"],"Greg Dulcich":[["TE"],"8172"],"Ollie Gordon II":[["RB"],"12495"],"Justin Joly":[["TE"],"13400"],"Will Kacmarek":[["TE"],"13434"],"Kyle McCord":[["QB"],"12494"],"Jalen Reagor":[["WR"],"6798"],"Jalen Tolbert":[["WR"],"8117"],"Jared Wayne":[["WR"],"11056"],"Jaylen Wright":[["RB"],"11643"],"De'Von Achane":[["RB"],"9226"],"Seydou Traore":[["TE"],"13429"],"Malik Washington":[["WR"],"11610"],"Malik Willis":[["QB"],"8161"],"Jordan Addison":[["WR"],"9756"],"Gavin Bartholomew":[["TE"],"12700"],"Max Brosmer":[["QB"],"12775"],"Kirk Cousins":[["QB"],"1166"],"Devin Culp":[["TE"],"11820"],"DeeJay Dallas":[["RB"],"6931"],"Tai Felton":[["WR"],"12496"],"T.J. Hockenson":[["TE"],"5844"],"Justin Jefferson":[["WR"],"6794"],"Jeshaun Jones":[["WR"],"11911"],"Aaron Jones Sr.":[["RB"],"4199"],"Jordan Mason":[["RB"],"8408"],"Kyler Murray":[["QB"],"5849"],"Myles Price":[["WR"],"13075"],"Carson Wentz":[["QB"],"3161"],"Cody White":[["WR"],"7039"],"Ben Yurosek":[["TE"],"13121"],"Demond Claiborne":[["RB"],"13347"],"Josh Oliver":[["TE"],"5973"],"Efton Chism III":[["WR"],"12542"],"Tommy DeVito":[["QB"],"11292"],"Romeo Doubs":[["WR"],"8121"],"DeMario Douglas":[["WR"],"9501"],"Hunter Henry":[["TE"],"3214"],"Mack Hollins":[["WR"],"4177"],"Corey Kiner":[["RB"],"12491"],"Lan Larison":[["RB"],"12969"],"Cameron Latu":[["TE"],"10210"],"Drake Maye":[["QB"],"11564"],"Behren Morton":[["QB"],"13295"],"Eli Raridon":[["TE"],"13421"],"Rhamondre Stevenson":[["RB"],"7611"],"Kyle Williams":[["WR"],"12547"],"A.J. Brown":[["WR"],"5859"],"TreVeyon Henderson":[["RB"],"12529"],"Barion Brown":[["WR"],"13533"],"Oscar Delp":[["TE"],"13319"],"Audric Estime":[["RB"],"11579"],"Travis Etienne Jr.":[["RB"],"7543"],"Noah Fant":[["TE"],"5857"],"Juwan Johnson":[["TE"],"7002"],"Alvin Kamara":[["RB"],"4035"],"Bryce Lance":[["WR"],"13420"],"Chris Olave":[["WR"],"8144"],"Spencer Rattler":[["QB"],"11562"],"Tyler Shough":[["QB"],"12545"],"Cedric Tillman":[["WR"],"10444"],"Jordyn Tyson":[["WR"],"13281"],"Devaughn Vele":[["WR"],"11834"],"Treyton Welch":[["TE"],"12079"],"Zamir White":[["RB"],"8139"],"CJ Donaldson":[["RB"],"13277"],"Dalen Cambre":[["WR"],"12888"],"Thomas Fidone II":[["TE"],"12715"],"Malachi Fields":[["WR"],"13285"],"Xavier Gipson":[["WR"],"11306"],"Jalin Hyatt":[["WR"],"9497"],"Theo Johnson":[["TE"],"11597"],"Isaiah Likely":[["TE"],"8131"],"Phil Mafah":[["RB"],"12738"],"Chris Manhertz":[["TE"],"3048"],"J.J. McCarthy":[["QB"],"11565"],"Darnell Mooney":[["WR"],"7090"],"Malik Nabers":[["WR"],"11632"],"Cam Skattebo":[["RB"],"12481"],"Tyrone Tracy Jr.":[["RB"],"11655"],"Jameis Winston":[["QB"],"2306"],"Braxton Berrios":[["WR"],"5121"],"Jaxson Dart":[["QB"],"12508"],"Braelon Allen":[["RB"],"11576"],"Omar Cooper Jr.":[["WR"],"13276"],"Isaiah Davis":[["RB"],"11571"],"Breece Hall":[["RB"],"8155"],"Cade Klubnik":[["QB"],"13303"],"Malik McClain":[["WR"],"13825"],"Adonai Mitchell":[["WR"],"11625"],"Kene Nwangwu":[["RB"],"7720"],"Tim Patrick":[["WR"],"4351"],"Jeremy Ruckert":[["TE"],"8145"],"Kenyon Sadiq":[["TE"],"13330"],"Sterling Shepard":[["WR"],"3200"],"Geno Smith":[["QB"],"1373"],"Mason Taylor":[["TE"],"12498"],"Isaiah Williams":[["WR"],"11608"],"Garrett Wilson":[["WR"],"8146"],"Jelani Woods":[["TE"],"8219"],"Arian Smith":[["WR"],"12539"],"Saquon Barkley":[["RB"],"4866"],"Tank Bigsby":[["RB"],"9225"],"Grant Calcaterra":[["TE"],"8177"],"Darius Cooper":[["WR"],"13150"],"Britain Covey":[["WR"],"8414"],"AJ Dillon":[["RB"],"6828"],"Zach Ertz":[["TE"],"1339"],"Dallas Goedert":[["TE"],"5022"],"Makai Lemon":[["WR"],"13294"],"Tanner McKee":[["QB"],"9230"],"Joe Milton III":[["QB"],"11557"],"Elijah Moore":[["WR"],"7596"],"Johnny Mundt":[["TE"],"4314"],"Cole Payton":[["QB"],"13335"],"Will Shipley":[["RB"],"11577"],"DeVonta Smith":[["WR"],"7525"],"Eli Stowers":[["TE"],"13349"],"Jalen Hurts":[["QB"],"6904"],"Dontayvion Wicks":[["WR"],"9486"],"Germie Bernard":[["WR"],"13274"],"Rico Dowdle":[["RB"],"7021"],"Pat Freiermuth":[["TE"],"7600"],"Eli Heidenreich":[["RB"],"13423"],"Travis Homer":[["RB"],"6012"],"Max Hurleman":[["WR"],"13200"],"DK Metcalf":[["WR"],"5846"],"Lew Nichols":[["RB"],"9510"],"Michael Pittman Jr.":[["WR"],"6819"],"Mason Rudolph":[["QB"],"4972"],"Robert Tonyan":[["TE"],"4602"],"Jaylen Warren":[["RB"],"8228"],"Darnell Washington":[["TE"],"9479"],"Kaden Wetjen":[["WR"],"13491"],"Roman Wilson":[["WR"],"11630"],"Ben Skowronek":[["WR"],"7757"],"Keenan Allen":[["WR"],"1479"],"Kaelon Black":[["RB"],"13414"],"Brandin Cooks":[["WR"],"2197"],"Jacob Cowing":[["WR"],"11616"],"Mike Evans":[["WR"],"2216"],"Luke Farrell":[["TE"],"7842"],"KhaDarel Hodge":[["WR"],"5773"],"Jordan James":[["RB"],"12467"],"Mac Jones":[["QB"],"7527"],"George Kittle":[["TE"],"4217"],"Christian McCaffrey":[["RB"],"4034"],"Brock Purdy":[["QB"],"8183"],"Demarcus Robinson":[["WR"],"3286"],"Deebo Samuel Sr.":[["WR"],"5872"],"Jordan Watkins":[["WR"],"12634"],"Brayden Willis":[["TE"],"10224"],"Christian Kirk":[["WR"],"4950"],"De'Zhaun Stribling":[["WR"],"13417"],"Jake Tonges":[["TE"],"8698"],"AJ Barner":[["TE"],"11603"],"Zach Charbonnet":[["RB"],"9753"],"Sam Darnold":[["QB"],"4943"],"Montorie Foster Jr.":[["WR"],"13199"],"Tory Horton":[["WR"],"12497"],"Nick Kallerup":[["TE"],"13151"],"Cooper Kupp":[["WR"],"4039"],"Jalen Milroe":[["QB"],"12510"],"Nick Mullens":[["QB"],"4464"],"Eric Saubert":[["TE"],"4189"],"Rashid Shaheed":[["WR"],"8676"],"Jaxon Smith-Njigba":[["WR"],"9488"],"Emanuel Wilson":[["RB"],"11435"],"Elijah Arroyo":[["TE"],"12521"],"George Holani":[["RB"],"12048"],"Drew Lock":[["QB"],"5854"],"Jadarian Price":[["RB"],"13286"],"Jalon Daniels":[["QB"],"13425"],"Payne Durham":[["TE"],"10227"],"Emeka Egbuka":[["WR"],"12514"],"Chris Godwin Jr.":[["WR"],"4037"],"Ted Hurst III":[["WR"],"13317"],"Bucky Irving":[["RB"],"11584"],"Kameron Johnson":[["WR"],"11994"],"Tez Johnson":[["WR"],"12485"],"Ko Kieft":[["TE"],"8484"],"Baker Mayfield":[["QB"],"4892"],"Jalen McMillan":[["WR"],"11618"],"Cade Otton":[["TE"],"8111"],"Bauer Sharp":[["TE"],"13308"],"Sean Tucker":[["RB"],"9506"],"Josh Williams":[["RB"],"12787"],"Kenny Gainwell":[["RB"],"7567"],"Elic Ayomanor":[["WR"],"12499"],"Daniel Bellinger":[["TE"],"8225"],"Michael Carter":[["RB"],"7607"],"Julius Chestnut":[["RB"],"8254"],"Chimere Dike":[["WR"],"12540"],"Kylen Granson":[["TE"],"7602"],"Gunnar Helm":[["TE"],"12502"],"David Martin-Robinson":[["TE"],"12357"],"Kalel Mullings":[["RB"],"12516"],"Tony Pollard":[["RB"],"5967"],"Xavier Restrepo":[["WR"],"12520"],"Calvin Ridley":[["WR"],"4981"],"Nicholas Singleton":[["RB"],"13288"],"Carnell Tate":[["WR"],"13279"],"Cam Ward":[["QB"],"12522"],"Wan'Dale Robinson":[["WR"],"8126"],"Tyjae Spears":[["RB"],"9508"],"John Bates":[["TE"],"7716"],"Dyami Brown":[["WR"],"7587"],"Treylon Burks":[["WR"],"8135"],"Jacory Croskey-Merritt":[["RB"],"12533"],"Jayden Daniels":[["QB"],"11566"],"Nick DeGennaro":[["WR"],"13963"],"Stefon Diggs":[["WR"],"2449"],"Austin Ekeler":[["RB"],"4663"],"Robert Henry Jr.":[["RB"],"13418"],"Van Jefferson":[["WR"],"6853"],"Athan Kaliakmanis":[["QB"],"13557"],"Jaylin Lane":[["WR"],"12641"],"Marcus Mariota":[["QB"],"2307"],"Chig Okonkwo":[["TE"],"8210"],"Ben Sinnott":[["TE"],"11596"],"Rachaad White":[["RB"],"8136"],"Antonio Williams":[["WR"],"13301"],"Colson Yankoff":[["TE"],"11942"],"Luke McCaffrey":[["WR"],"11650"],"Terry McLaurin":[["WR"],"5927"],"Jeremy McNichols":[["RB"],"4219"]}}
let injury={},checked='',poolData=fb?[["A.J. Brown","WR",1,"NE"],["Aaron Jones Sr.","RB",11,"MIN"],["Adam Prentice","RB",1,"DEN"],["Adam Randall","RB",1,"BAL"],["Adam Trautman","TE",1,"DEN"],["Adonai Mitchell","WR",7,"NYJ"],["Ahmani Marshall","RB",1,"CAR"],["Aidan O'Connell","QB",6,"LV"],["AJ Barner","TE",1,"SEA"],["AJ Dillon","RB",1,"PHI"],["AJ Henning","WR",1,"MIA"],["Al-Jay Henderson","RB",1,"NYJ"],["Alec Ingold","RB",1,"LAC"],["Alec Pierce","WR",1,"IND"],["Alex Bachman","WR",1,"LAR"],["Alex Kessman","K",1,null],["Alvin Kamara","RB",5,"NO"],["Amar Johnson","RB",1,"LAC"],["Ameer Abdullah","RB",1,"JAX"],["Amon-Ra St. Brown","WR",20,"DET"],["Andre Szmyt","K",1,"CLE"],["Andrei Iosivas","WR",1,"CIN"],["Andrew Armstrong","WR",1,"KC"],["Andrew Beck","RB",1,"NYJ"],["Andy Borregales","K",1,"NE"],["Andy Dalton","QB",9,"ATL"],["Anthony Gould","WR",1,"IND"],["Anthony Richardson Sr.","QB",13,"IND"],["Anthony Smith","WR",1,"DAL"],["Anthony Tyus III","RB",1,"CAR"],["Antonio Williams","WR",5,"WSH"],["Antwane Wells Jr.","WR",1,"ATL"],["ARI D/ST","DST",1,"ARI"],["ARI QBs","QB",17,"ARI"],["Arian Smith","WR",1,"NYJ"],["Ashton Dulin","WR",1,"IND"],["Ashton Jeanty","RB",17,"LV"],["Athan Kaliakmanis","QB",13,"WSH"],["ATL D/ST","DST",1,"ATL"],["ATL QBs","QB",13,"ATL"],["Audric Estime","RB",2,"NO"],["Austin Ekeler","RB",1,"WSH"],["Austin Hooper","TE",1,"ATL"],["Austin Reed","QB",1,"BAL"],["Austin Trammell","WR",1,"JAX"],["Baker Mayfield","QB",16,"TB"],["BAL D/ST","DST",1,"BAL"],["BAL QBs","QB",19,"BAL"],["Bam Knight","RB",1,"ARI"],["Barion Brown","WR",1,"NO"],["Bauer Sharp","TE",1,"TB"],["Beaux Collins","WR",1,null],["Behren Morton","QB",1,"NE"],["Ben Sauls","K",1,"NYG"],["Ben Sims","TE",1,"SEA"],["Ben Sinnott","TE",1,"WSH"],["Ben Skowronek","WR",1,"PIT"],["Ben VanSumeren","RB",1,"KC"],["Ben Yurosek","TE",1,"MIN"],["Bhayshul Tuten","RB",18,"JAX"],["Bijan Robinson","RB",20,"ATL"],["Blake Corum","RB",15,"LAR"],["Blake Grupe","K",1,"LAR"],["Blake Whiteheart","TE",1,"CLE"],["Bo Melton","WR",1,"GB"],["Bo Nix","QB",17,"DEN"],["Brady Boyd","WR",1,"MIA"],["Brady Cook","QB",1,"MIA"],["Brady Russell","RB",1,"SEA"],["Braelon Allen","RB",10,"NYJ"],["Brandin Cooks","WR",1,"SF"],["Brandon Aiyuk","WR",1,"WSH"],["Brandon Allen","QB",1,"NE"],["Brandon Aubrey","K",1,"DAL"],["Brandon Johnson","WR",1,"PIT"],["Brandon McManus","K",1,"LAR"],["Brandon Smith","WR",1,"PIT"],["Brashard Smith","RB",1,"KC"],["Braxton Berrios","WR",1,"NYG"],["Brayden Willis","TE",1,"SF"],["Breece Hall","RB",13,"NYJ"],["Brenden Bates","TE",1,"JAX"],["Brenen Thompson","WR",1,"LAC"],["Brennan Presley","WR",1,"LAR"],["Brenton Strange","TE",2,"JAX"],["Brett Rypien","QB",1,"LV"],["Brevin Jordan","TE",1,"HOU"],["Brevyn Spann-Ford","TE",1,"DAL"],["Brian Robinson Jr.","RB",8,"ATL"],["Brian Thomas Jr.","WR",1,"JAX"],["Britain Covey","WR",1,"PHI"],["British Brooks","RB",1,"HOU"],["Brittain Brown","RB",1,"CHI"],["Brock Bowers","TE",18,"LV"],["Brock Lampe","RB",1,"BUF"],["Brock Purdy","QB",22,"SF"],["Brock Wright","TE",1,"DET"],["Bryce Lance","WR",1,"NO"],["Bryce Oliver","WR",1,"HOU"],["Bryce Young","QB",21,"CAR"],["Brycen Tremayne","WR",1,"CAR"],["Bub Means","WR",1,"ARI"],["Bucky Irving","RB",20,"TB"],["BUF D/ST","DST",1,"BUF"],["BUF QBs","QB",22,"BUF"],["C.J. Stroud","QB",21,"HOU"],["Cade Klubnik","QB",1,"NYJ"],["Cade Otton","TE",1,"TB"],["Cade Stover","TE",1,"HOU"],["Caden Prieskorn","TE",1,"CIN"],["Cairo Santos","K",1,"CHI"],["Caleb Douglas","WR",9,"MIA"],["Caleb Lohner","TE",1,"DEN"],["Caleb Williams","QB",21,"CHI"],["Calvin Austin III","WR",1,"NYG"],["Calvin Ridley","WR",1,"TEN"],["Cam Grandy","TE",1,"CIN"],["Cam Little","K",1,"JAX"],["Cam Miller","QB",1,"GB"],["Cam Skattebo","RB",10,"NYG"],["Cam Ward","QB",19,"TEN"],["Camden Brown","WR",1,"DAL"],["Cameron Dicker","K",1,"LAC"],["Cameron Dorner","WR",1,"TEN"],["Cameron Latu","TE",1,"NE"],["Cameron Ross","WR",1,"KC"],["CAR D/ST","DST",1,"CAR"],["CAR QBs","QB",21,"CAR"],["Carlos Washington Jr.","RB",1,"MIA"],["Carnell Tate","WR",15,"TEN"],["Carsen Ryan","TE",1,"CLE"],["Carson Beck","QB",1,"ARI"],["Carson Steele","RB",1,"PHI"],["Carson Towt","TE",1,"IND"],["Carson Wentz","QB",1,"MIN"],["Carter Bradley","QB",1,"JAX"],["Carter Runyon","TE",1,"LV"],["Case Keenum","QB",8,"CHI"],["Casey Washington","WR",1,"CAR"],["Caullin Lacy","WR",1,"NYJ"],["Cedric Tillman","WR",1,"NO"],["Cedrick Wilson Jr.","WR",1,"DET"],["CeeDee Lamb","WR",21,"DAL"],["Chad Ryland","K",1,"ARI"],["Chandler Brayboy","WR",1,"NE"],["Charlie Jones","WR",1,"NYG"],["Charlie Kolar","TE",1,"LAC"],["Charlie Smyth","K",1,"NO"],["Charlie Woerner","TE",1,"ATL"],["Chase Brown","RB",13,"CIN"],["Chase McLaughlin","K",1,"TB"],["CHI D/ST","DST",1,"CHI"],["CHI QBs","QB",21,"CHI"],["Chig Okonkwo","TE",1,"WSH"],["Chimere Dike","WR",1,"TEN"],["Chip Trayanum","RB",1,"NYJ"],["Chris Bell","WR",1,"MIA"],["Chris Blair","WR",1,"ATL"],["Chris Boswell","K",1,"PIT"],["Chris Brazzell II","WR",1,"CAR"],["Chris Brooks","RB",1,"GB"],["Chris Godwin Jr.","WR",1,"TB"],["Chris Manhertz","TE",1,"NYG"],["Chris Moore","WR",1,"BAL"],["Chris Myarick","TE",1,"LV"],["Chris Olave","WR",16,"NO"],["Chris Rodriguez Jr.","RB",3,"JAX"],["Christian Kirk","WR",1,"SF"],["Christian McCaffrey","RB",21,"SF"],["Christian Watson","WR",19,"GB"],["Chuba Hubbard","RB",22,"CAR"],["CIN D/ST","DST",1,"CIN"],["CIN QBs","QB",22,"CIN"],["CJ Daniels","WR",1,"LAR"],["CJ Dippre","TE",1,"TB"],["CJ Donaldson","RB",1,"NO"],["CJ Williams","WR",1,"JAX"],["Clayton Tune","QB",1,"BUF"],["CLE D/ST","DST",1,"CLE"],["CLE QBs","QB",19,"CLE"],["Cody Hardy","TE",1,"NYJ"],["Cody Schrader","RB",1,"DEN"],["Cody White","WR",1,"MIN"],["Colbie Young","WR",1,"CIN"],["Colby Parkinson","TE",1,"LAR"],["Cole Burgess","WR",1,"PIT"],["Cole Kmet","TE",1,"CHI"],["Cole Payton","QB",1,"PHI"],["Cole Turner","TE",1,"MIA"],["Coleman Owen","WR",1,"GB"],["Colson Yankoff","TE",1,"WSH"],["Colston Loveland","TE",3,"CHI"],["Connor Heyward","RB",1,"LV"],["Cooper Kupp","WR",1,"SEA"],["Corey Kiner","RB",1,"NE"],["Courtland Sutton","WR",1,"DEN"],["Craig Reynolds","RB",1,"TB"],["Cyrus Allen","WR",1,"KC"],["D.J. Montgomery","WR",1,"IND"],["D'Andre Swift","RB",19,"CHI"],["Dak Prescott","QB",22,"DAL"],["DAL D/ST","DST",1,"DAL"],["DAL QBs","QB",22,"DAL"],["Dalen Cambre","WR",1,"NYG"],["Dallas Goedert","TE",4,"PHI"],["Dallen Bentley","TE",1,"DEN"],["Dalton Kincaid","TE",7,"BUF"],["Dalton Schultz","TE",1,"HOU"],["Dameon Pierce","RB",1,"CHI"],["Damon Bankston","RB",1,"MIN"],["Dan Villari","TE",1,"LAR"],["Dane Key","WR",1,"DEN"],["Daniel Bellinger","TE",1,"TEN"],["Daniel Carlson","K",1,"MIA"],["Daniel Jones","QB",1,"ATL"],["Daniel Sobkowicz","WR",1,"HOU"],["Dareke Young","WR",1,"LV"],["Darius Cooper","WR",1,"PHI"],["Darnell Mooney","WR",1,"NYG"],["Darnell Washington","TE",1,"PIT"],["Darren Waller","TE",5,"CAR"],["Davante Adams","WR",18,"LAR"],["David Martin-Robinson","TE",1,"TEN"],["David Montgomery","RB",8,"HOU"],["David Moore","WR",1,"CAR"],["David Njoku","TE",1,"LAC"],["Davis Allen","TE",1,"LAR"],["Davis Mills","QB",1,"HOU"],["Davon Booth","RB",1,"IND"],["Dawson Knox","TE",1,"BUF"],["Dayton Wade","WR",1,"MIN"],["De'Von Achane","RB",4,"MIA"],["De'Zhaun Stribling","WR",1,"SF"],["Dean Connors","RB",1,"LAR"],["Dean Patterson","WR",1,"TB"],["DeAndre Carter","WR",1,"DET"],["Dee Eskridge","WR",1,"MIN"],["Deebo Samuel Sr.","WR",14,"SF"],["DeeJay Dallas","RB",1,"MIN"],["Deion Burks","WR",1,"IND"],["Demarcus Robinson","WR",1,"SF"],["DeMario Douglas","WR",6,"NE"],["Demond Claiborne","RB",1,"MIN"],["DEN D/ST","DST",1,"DEN"],["DEN QBs","QB",17,"DEN"],["Denzel Boston","WR",6,"CLE"],["Derius Davis","WR",1,"LAC"],["Derrick Henry","RB",18,"BAL"],["Deshaun Watson","QB",19,"CLE"],["DET D/ST","DST",1,"DET"],["DET QBs","QB",21,"DET"],["Devaughn Vele","WR",8,"NO"],["Deven Thompkins","WR",1,"LV"],["Devin Culp","TE",1,"MIN"],["Devin Duvernay","WR",1,"BAL"],["Devin Neal","RB",1,"WSH"],["Devin Singletary","RB",1,"NYG"],["DeVonta Smith","WR",18,"PHI"],["Devontez Walker","WR",1,"BAL"],["Dillon Bell","WR",1,"CLE"],["Dillon Gabriel","QB",1,"CLE"],["DJ Giddens","RB",1,"IND"],["DJ Herman","RB",1,"MIA"],["DJ Moore","WR",11,"BUF"],["DJ Uiagalelei","QB",1,"LAC"],["DK Metcalf","WR",7,"PIT"],["Dohnte Meyers","WR",1,"CIN"],["Dominic Lovett","WR",1,"DET"],["Dominic Zvada","K",1,"NYG"],["Dont'e Thornton Jr.","WR",1,"LV"],["Dontae Fleming","WR",1,"NYG"],["Dontayvion Wicks","WR",5,"PHI"],["Drake Dabney","TE",1,"GB"],["Drake London","WR",15,"ATL"],["Drake Maye","QB",20,"NE"],["Drew Allar","QB",1,"PIT"],["Drew Lock","QB",19,"SEA"],["Drew Ogletree","TE",1,"IND"],["Drew Sample","TE",1,"CIN"],["Drew Stevens","K",1,"WSH"],["Durham Smythe","TE",1,"BAL"],["Dyami Brown","WR",1,"WSH"],["Dylan Drummond","WR",1,"ATL"],["Dylan Laube","RB",1,"LV"],["Dylan Sampson","RB",5,"CLE"],["E.J. Jenkins","TE",1,"ATL"],["Easton Stick","QB",1,"TB"],["Eddy Pineiro","K",1,"SF"],["Efton Chism III","WR",1,"NE"],["Eli Heidenreich","RB",1,"PIT"],["Eli Raridon","TE",1,"NE"],["Eli Stowers","TE",1,"PHI"],["Elic Ayomanor","WR",1,"TEN"],["Elijah Arroyo","TE",1,"SEA"],["Elijah Higgins","TE",1,"ARI"],["Elijah Moore","WR",1,"PHI"],["Elijah Sarratt","WR",1,"BAL"],["Emanuel Wilson","RB",9,"SEA"],["Emari Demercado","RB",1,"HOU"],["Emeka Egbuka","WR",8,"TB"],["Emmanuel Henderson Jr.","WR",1,"SEA"],["Emmett Johnson","RB",11,"KC"],["Eric Gray","RB",1,"IND"],["Eric Rivers Jr.","WR",1,"TB"],["Eric Saubert","TE",1,"SEA"],["Erick All Jr.","TE",1,"CIN"],["Erik Ezukanma","WR",1,"PHI"],["Evan Engram","TE",1,"DEN"],["Evan Hull","RB",1,"ARI"],["Evan McPherson","K",1,"CIN"],["Evan Svoboda","TE",1,"NO"],["Feleipe Franks","TE",1,"CAR"],["Fernando Mendoza","QB",14,"LV"],["Foster Moreau","TE",1,"HOU"],["Frank Gore Jr.","RB",1,"BUF"],["Gage Larvadain","WR",1,null],["Gardner Minshew II","QB",16,"ARI"],["Garrett Greene","WR",1,"TB"],["Garrett Nussmeier","QB",1,"KC"],["Garrett Wilson","WR",12,"NYJ"],["Gavin Bartholomew","TE",1,"MIN"],["GB D/ST","DST",1,"GB"],["GB QBs","QB",21,"GB"],["Geno Smith","QB",17,"NYJ"],["George Holani","RB",1,"SEA"],["George Kittle","TE",14,"SF"],["George Pickens","WR",16,"DAL"],["Germie Bernard","WR",1,"PIT"],["Graham Mertz","QB",1,"HOU"],["Grant Calcaterra","TE",1,"PHI"],["Grant Finley","RB",1,"NYG"],["Greg Desrosiers Jr.","RB",1,"LAC"],["Greg Dortch","WR",1,"BUF"],["Greg Dulcich","TE",1,"MIA"],["Gunnar Helm","TE",1,"TEN"],["Gunner Olszewski","WR",1,"NYG"],["Harold Fannin Jr.","TE",10,"CLE"],["Harrison Bryant","TE",1,"IND"],["Harrison Butker","K",1,"KC"],["Harrison Mevis","K",1,"BAL"],["Harrison Wallace III","WR",1,"ARI"],["Hassan Haskins","RB",1,"CLE"],["Hayden Large","TE",1,"CHI"],["Hayden Rucci","TE",1,"PHI"],["Haynes King","QB",1,"CAR"],["Hendon Hooker","QB",1,"TEN"],["HOU D/ST","DST",1,"HOU"],["HOU QBs","QB",21,"HOU"],["Hunter Henry","TE",3,"NE"],["Hunter Long","TE",1,"ARI"],["Hunter Luepke","RB",1,"DAL"],["Ian Thomas","TE",1,"LV"],["Ian Wheeler","RB",1,"LAC"],["IND D/ST","DST",1,"IND"],["IND QBs","QB",13,"IND"],["Irv Charles","WR",1,"SEA"],["Isaac Guerendo","RB",1,"SF"],["Isaac TeSlaa","WR",1,"DET"],["Isaiah Bond","WR",1,"CLE"],["Isaiah Davis","RB",1,"NYJ"],["Isaiah Hodgins","WR",1,"PIT"],["Isaiah Likely","TE",15,"NYG"],["Isaiah Neyor","WR",1,"GB"],["Isaiah Williams","WR",1,"NYJ"],["Isiah Pacheco","RB",8,"DET"],["Israel Abanikanda","RB",1,"DAL"],["J. Michael Sturdivant","WR",1,"GB"],["J.J. McCarthy","QB",13,"NYG"],["J.K. Dobbins","RB",2,"JAX"],["J'Mari Taylor","RB",1,"JAX"],["Ja'Kobi Lane","WR",1,"BAL"],["Ja'Marr Chase","WR",19,"CIN"],["Ja'Mori Maclin","WR",1,"BUF"],["Ja'seem Reed","WR",1,"CAR"],["Ja'Tavion Sanders","TE",1,"CAR"],["Jabari Small","RB",1,"DET"],["Jacardia Wright","RB",1,"SEA"],["Jack Bech","WR",1,"LV"],["Jack Endries","TE",1,"CIN"],["Jack Stoll","TE",1,"LAR"],["Jack Strand","QB",1,"ATL"],["Jack Westover","TE",1,"WSH"],["Jackson Hawes","TE",1,"BUF"],["Jackson Meeks","WR",1,"DET"],["Jacob Cowing","WR",1,"SF"],["Jacob De Jesus","WR",1,"SEA"],["Jacob Saylors","RB",1,"DET"],["Jacoby Brissett","QB",18,"BAL"],["Jacory Croskey-Merritt","RB",12,"WSH"],["Jadarian Price","RB",1,"SEA"],["Jaden Bradley","WR",1,"WSH"],["Jahan Dotson","WR",1,"ATL"],["Jahdae Walker","WR",1,"CHI"],["Jahmyr Gibbs","RB",22,"DET"],["Jake Bates","K",1,"DET"],["Jake Bobo","WR",1,"SEA"],["Jake Briningstool","TE",1,"KC"],["Jake Browning","QB",1,"LAC"],["Jake Elliott","K",1,"PHI"],["Jake Ferguson","TE",1,"DAL"],["Jake Haener","QB",1,"NYG"],["Jake Moody","K",1,"ATL"],["Jake Tonges","TE",1,"SF"],["Jakobi Meyers","WR",9,"JAX"],["Jaleel McLaughlin","RB",1,"LAC"],["Jalen Brooks","WR",1,"ARI"],["Jalen Coker","WR",10,"CAR"],["Jalen Hurts","QB",19,"PHI"],["Jalen McMillan","WR",1,"TB"],["Jalen Milroe","QB",1,"SEA"],["Jalen Moreno-Cropper","WR",1,"NO"],["Jalen Nailor","WR",1,"LV"],["Jalen Reagor","WR",1,"MIA"],["Jalen Royals","WR",1,"KC"],["Jalen Tolbert","WR",1,"MIA"],["Jalin Hyatt","WR",1,"NYG"],["Jalon Daniels","QB",4,"TB"],["Jam Miller","RB",1,"ATL"],["Jamaal Pritchett","WR",1,"NYJ"],["Jamari Thrash","WR",1,"TEN"],["Jameis Winston","QB",6,"NYG"],["James Conner","RB",1,"ARI"],["James Cook III","RB",21,"BUF"],["James Mitchell","TE",1,"DAL"],["James Proche II","WR",1,"TEN"],["Jameson Geers","TE",1,"MIA"],["Jameson Williams","WR",14,"DET"],["Jared Goff","QB",21,"DET"],["Jared Wayne","WR",1,null],["Jared Wiley","TE",1,"KC"],["Jaren Kanak","TE",1,"TEN"],["Jarrett Stidham","QB",1,"DEN"],["Jashaun Corbin","RB",1,"DAL"],["Jason Brownlee","WR",1,"LV"],["Jason Myers","K",1,"SEA"],["Jason Sanders","K",1,"NYJ"],["Javonte Williams","RB",20,"DAL"],["Jawhar Jordan","RB",1,"HOU"],["JAX D/ST","DST",1,"JAX"],["JAX QBs","QB",20,"JAX"],["Jaxon Smith-Njigba","WR",22,"SEA"],["Jaxson Dart","QB",17,"NYG"],["Jayden Daniels","QB",19,"WSH"],["Jayden Higgins","WR",1,"HOU"],["Jayden Reed","WR",1,"GB"],["Jaydn Ott","RB",1,"KC"],["Jaydon Blue","RB",1,"NO"],["Jaylen Waddle","WR",5,"DEN"],["Jaylen Warren","RB",15,"PIT"],["Jaylen Wright","RB",1,"MIA"],["Jaylin Lane","WR",1,"WSH"],["Jaylin Noel","WR",8,"HOU"],["Jeff Caldwell","WR",1,"KC"],["Jelani Woods","TE",1,"NYJ"],["Jeremiyah Love","RB",7,"ARI"],["Jeremy McNichols","RB",1,"WSH"],["Jeremy Ruckert","TE",1,"NYJ"],["Jerome Ford","RB",1,"ARI"],["Jerry Jeudy","WR",1,"CLE"],["Jeshaun Jones","WR",1,"MIN"],["Jimmy Holiday","WR",1,"KC"],["Jimmy Horn Jr.","WR",1,"CLE"],["Joe Burrow","QB",22,"CIN"],["Joe Fagnano","QB",1,"BAL"],["Joe Flacco","QB",1,"CIN"],["Joe Milton III","QB",14,"PHI"],["Joe Mixon","RB",1,"SEA"],["Joe Royer","TE",1,"CLE"],["Joel Wilson","TE",1,"TEN"],["Joey Aguilar","QB",1,"ARI"],["Joey Slye","K",1,"TEN"],["John Bates","TE",1,"WSH"],["John FitzPatrick","TE",1,null],["John Metchie III","WR",1,"CAR"],["John Michael Gyllenborg","TE",1,"KC"],["Johnny Mundt","TE",1,"PHI"],["Johnny Wilson","WR",1,"PHI"],["Jonah Coleman","RB",17,"DEN"],["Jonathan Mingo","WR",1,"DAL"],["Jonathan Taylor","RB",20,"IND"],["Jonathon Brooks","RB",1,"CAR"],["Jonnu Smith","TE",1,"GB"],["Jordan Addison","WR",2,"MIN"],["Jordan Hudson","WR",1,"DAL"],["Jordan James","RB",1,"SF"],["Jordan Love","QB",21,"GB"],["Jordan Mason","RB",7,"MIN"],["Jordan Moore","WR",1,"CIN"],["Jordan Waters","RB",1,"LAR"],["Jordan Watkins","WR",1,"SF"],["Jordan Whittington","WR",1,"LAR"],["Jordyn Tyson","WR",3,"NO"],["Joseph Manjack IV","WR",1,"NYJ"],["Josh Allen","QB",22,"BUF"],["Josh Cameron","WR",1,"JAX"],["Josh Cuevas","TE",1,"BAL"],["Josh Downs","WR",4,"KC"],["Josh Jacobs","RB",15,"GB"],["Josh Johnson","QB",1,"ARI"],["Josh Kattus","TE",1,"MIN"],["Josh Kelly","WR",1,"HOU"],["Josh Oliver","TE",1,"MIN"],["Josh Pitsenberger","RB",1,"HOU"],["Josh Whyle","TE",1,"GB"],["Josh Williams","RB",1,"TB"],["Joshua Dobbs","QB",1,"DET"],["Joshua Karty","K",1,"LAR"],["Joshua Palmer","WR",1,"BUF"],["Joshua Simon","TE",1,"CAR"],["Josiah Deguara","TE",1,"SF"],["JP Richardson","WR",1,"CHI"],["Julian Hicks","WR",1,"SEA"],["Julian Hill","TE",1,"NE"],["Julius Chestnut","RB",1,"TEN"],["Justice Hill","RB",6,"BAL"],["Justin Fields","QB",1,"KC"],["Justin Herbert","QB",16,"LAC"],["Justin Jackson","RB",1,"DET"],["Justin Jefferson","WR",16,"MIN"],["Justin Joly","TE",1,"MIA"],["Justin Shorter","WR",1,"PHI"],["Justin Tucker","K",1,"KC"],["Justin Watson","WR",1,"KC"],["Juwan Johnson","TE",3,"NO"],["K.J. Osborn","WR",1,"TEN"],["Ka'imi Fairbairn","K",1,"HOU"],["Kaden Davis","WR",1,"CHI"],["Kaden Wetjen","WR",1,"PIT"],["Kaelon Black","RB",1,"SF"],["Kaleb Johnson","RB",1,"GB"],["Kalel Mullings","RB",1,"TEN"],["Kalif Raymond","WR",1,"CHI"],["Kameron Johnson","WR",1,"TB"],["Kansei Matsuzawa","K",1,"LV"],["KaVontae Turpin","WR",1,"DAL"],["Kayshon Boutte","WR",3,"HOU"],["Kaytron Allen","RB",1,"MIA"],["KC Concepcion","WR",9,"CLE"],["KC D/ST","DST",1,"KC"],["KC QBs","QB",21,"KC"],["Ke'Shawn Williams","WR",1,"ARI"],["KeAndre Lambert-Smith","WR",1,"LAC"],["Keaton Mitchell","RB",1,"LAC"],["Kedon Slovis","QB",17,"ARI"],["Keenan Allen","WR",6,"SF"],["Keleki Latu","TE",1,"BUF"],["Kendall Milton","RB",1,"CIN"],["Kendre Miller","RB",1,"DAL"],["Kendrick Bourne","WR",1,"ARI"],["Kendrick Law","WR",1,"DET"],["Kene Nwangwu","RB",1,"NYJ"],["Kenneth Walker III","RB",22,"KC"],["Kenny Fletcher Jr.","TE",1,"GB"],["Kenny Gainwell","RB",2,"TB"],["Kenny Pickett","QB",1,"CAR"],["Kenny Yeboah","TE",1,"ARI"],["Kentrel Bullock","RB",1,"CIN"],["Kenyon Sadiq","TE",1,"NYJ"],["Keon Coleman","WR",1,"BUF"],["Kevin Austin Jr.","WR",1,"NO"],["Kevin Coleman Jr.","WR",1,"MIA"],["KhaDarel Hodge","WR",1,"SF"],["Khalil Dinkins","TE",1,"SF"],["Khalil Herbert","RB",1,"ATL"],["Khalil Shakir","WR",9,"BUF"],["Kimani Vidal","RB",1,"LAC"],["Kirk Cousins","QB",20,"MIN"],["Ko Kieft","TE",1,"TB"],["Kolbe Katsis","WR",1,"DEN"],["Konata Mumpfield","WR",1,"LAR"],["Kurtis Rourke","QB",1,"SF"],["Kyle Allen","QB",1,"BUF"],["Kyle Dixon","WR",1,"NE"],["Kyle Juszczyk","RB",1,"SF"],["Kyle McCord","QB",12,"MIA"],["Kyle Monangai","RB",14,"CHI"],["Kyle Pitts Sr.","TE",1,"ATL"],["Kyle Trask","QB",1,"DAL"],["Kyle Williams","WR",1,"NE"],["Kylen Granson","TE",1,"TEN"],["Kyler Murray","QB",14,"MIN"],["Kyren Williams","RB",15,"LAR"],["Kyrese Rowan","WR",1,"NO"],["LAC D/ST","DST",1,"LAC"],["LAC QBs","QB",16,"LAC"],["Ladd McConkey","WR",10,"LAC"],["LaJohntay Wester","WR",1,"NYG"],["Lake McRee","TE",1,"PIT"],["Lamar Jackson","QB",19,"BAL"],["Lan Larison","RB",1,"NE"],["Lance Mason","TE",1,"NE"],["Laquon Treadwell","WR",1,"IND"],["LAR D/ST","DST",1,"LAR"],["LAR QBs","QB",17,"LAR"],["LeQuint Allen Jr.","RB",1,"JAX"],["Lew Nichols","RB",1,"PIT"],["Lewis Bond","WR",1,"HOU"],["Lil'Jordan Humphrey","WR",1,"DEN"],["Lucas Krull","TE",1,"DEN"],["Lucas Scott","RB",1,"BAL"],["Lucky Jackson","WR",1,"DET"],["Luke Altmyer","QB",1,"DET"],["Luke Farrell","TE",1,"SF"],["Luke Grimm","WR",1,"LAC"],["Luke McCaffrey","WR",1,"WSH"],["Luke Musgrave","TE",1,"GB"],["Luke Schoonmaker","TE",1,"DAL"],["Luther Burden III","WR",12,"CHI"],["LV D/ST","DST",1,"LV"],["LV QBs","QB",14,"LV"],["Mac Jones","QB",1,"SF"],["Mack Hollins","WR",5,"NE"],["Makai Lemon","WR",2,"PHI"],["Malachi Corley","WR",1,"CLE"],["Malachi Fields","WR",2,"NYG"],["Malik Benson","WR",1,"LV"],["Malik Davis","RB",1,"DAL"],["Malik Heath","WR",1,"WSH"],["Malik McClain","WR",1,"NYJ"],["Malik Nabers","WR",13,"NYG"],["Malik Washington","WR",4,"MIA"],["Malik Willis","QB",16,"MIA"],["Marcus Mariota","QB",12,"WSH"],["Mark Andrews","TE",1,"BAL"],["Mark Redman","TE",1,"GB"],["Marlin Klein","TE",1,"HOU"],["Marquez Valdes-Scantling","WR",1,"DAL"],["MarShawn Lloyd","RB",1,"GB"],["Marvin Harrison Jr.","WR",1,"HOU"],["Marvin Mims Jr.","WR",1,"DEN"],["Mason Rudolph","QB",1,"PIT"],["Mason Taylor","TE",1,"NYJ"],["Mason Tipton","WR",1,"NO"],["Matt Gay","K",1,"LV"],["Matt Hibner","TE",1,"BAL"],["Matt Lauter","TE",1,"MIN"],["Matthew Caldwell","QB",1,"LAR"],["Matthew Golden","WR",18,"GB"],["Matthew Stafford","QB",17,"LAR"],["Max Bredeson","RB",1,"MIN"],["Max Brosmer","QB",1,"MIN"],["Max Hurleman","WR",1,"PIT"],["Max Klare","TE",1,"LAR"],["Mecole Hardman Jr.","WR",1,"IND"],["Messiah Swinson","TE",1,"CAR"],["MIA D/ST","DST",1,"MIA"],["MIA QBs","QB",16,"MIA"],["Michael Badgley","K",1,"PIT"],["Michael Bandy","WR",1,"DEN"],["Michael Briscoe","WR",1,"MIN"],["Michael Burton","RB",1,"CLE"],["Michael Carter","RB",1,"TEN"],["Michael Mayer","TE",3,"LV"],["Michael Penix Jr.","QB",13,"ATL"],["Michael Pittman Jr.","WR",1,"PIT"],["Michael Trigg","TE",1,"DAL"],["Michael Wilson","WR",12,"ARI"],["Michael Wortham","WR",1,"JAX"],["Mike Evans","WR",12,"SF"],["Mike Gesicki","TE",4,"CIN"],["Mike Washington Jr.","RB",1,"LV"],["Miles Kitselman","TE",1,"DET"],["MIN D/ST","DST",1,"MIN"],["MIN QBs","QB",20,"MIN"],["Mitchell Evans","TE",1,"CAR"],["Mitchell Tinsley","WR",1,"CIN"],["Mitchell Trubisky","QB",1,"TEN"],["Mo Alie-Cox","TE",1,"IND"],["Moliki Matavao","TE",1,"NO"],["Montorie Foster Jr.","WR",1,"SEA"],["Myles Montgomery","RB",1,"NE"],["Myles Price","WR",1,"MIN"],["Nate Adkins","TE",1,"DEN"],["Nate Boerkircher","TE",1,"JAX"],["Nate Carter","RB",1,"KC"],["NE D/ST","DST",1,"NE"],["NE QBs","QB",20,"NE"],["Nicholas Singleton","RB",1,"TEN"],["Nick DeGennaro","WR",1,"WSH"],["Nick Kallerup","TE",1,"SEA"],["Nick Mullens","QB",1,"SEA"],["Nick Muse","TE",1,"ATL"],["Nick Vannett","TE",1,"BAL"],["Nick Westbrook-Ikhine","WR",1,"IND"],["Nico Collins","WR",15,"HOU"],["Nikko Remigio","WR",1,"HOU"],["Nikola Kalinic","TE",1,"CHI"],["NO D/ST","DST",1,"NO"],["NO QBs","QB",20,"NO"],["Noah Fant","TE",1,"NO"],["Noah Gray","TE",1,"KC"],["Noah Thomas","WR",1,"CIN"],["Noah Whittington","RB",1,"HOU"],["NYG D/ST","DST",1,"NYG"],["NYG QBs","QB",17,"NYG"],["NYJ D/ST","DST",1,"NYJ"],["NYJ QBs","QB",17,"NYJ"],["Odell Beckham Jr.","WR",1,"MIN"],["Olamide Zaccheaus","WR",1,"ATL"],["Ollie Gordon II","RB",10,"MIA"],["Omar Cooper Jr.","WR",7,"NYJ"],["Omari Evans","WR",1,"KC"],["Omarion Hampton","RB",10,"LAC"],["Oronde Gadsden","TE",1,"LAC"],["Oscar Delp","TE",1,"NO"],["Owen Wright","RB",1,"LV"],["Parker Washington","WR",16,"JAX"],["Pat Bryant","WR",11,"DEN"],["Pat Freiermuth","TE",7,"PIT"],["Patrick Gurd","TE",1,"LV"],["Patrick Herbert","TE",1,"LAC"],["Patrick Mahomes","QB",21,"KC"],["Patrick Murtagh","TE",1,"NO"],["Patrick Ricard","RB",1,"NYG"],["Payne Durham","TE",1,"TB"],["Pharaoh Brown","TE",1,"IND"],["PHI D/ST","DST",1,"PHI"],["PHI QBs","QB",19,"PHI"],["Phil Mafah","RB",1,"NYG"],["Phillip Dorsett II","WR",1,"ARI"],["Pierre Strong Jr.","RB",1,"PIT"],["PIT D/ST","DST",1,"PIT"],["PIT QBs","QB",1,"PIT"],["Princeton Fant","TE",1,"DAL"],["Puka Nacua","WR",22,"LAR"],["Qadir Ismail","TE",1,"CHI"],["Quentin Johnston","WR",1,"LAC"],["Quentin Moore","TE",1,"WSH"],["Quentin Skinner","WR",1,"PHI"],["Quez Watkins","WR",1,"IND"],["Quincy Skinner Jr.","WR",1,"GB"],["Quinn Ewers","QB",1,"JAX"],["Quinshon Judkins","RB",11,"CLE"],["Quintin Morris","TE",1,"JAX"],["Rachaad White","RB",1,"WSH"],["Raheim Sanders","RB",1,"CLE"],["Rashee Rice","WR",7,"KC"],["Rasheen Ali","RB",1,"BAL"],["Rashid Shaheed","WR",1,"SEA"],["Rashod Bateman","WR",1,"BAL"],["Ray Davis","RB",1,"BUF"],["Reggie Gilliam","RB",1,"NE"],["Reggie Virgil","WR",1,"ARI"],["Rhamondre Stevenson","RB",14,"NE"],["Ricky Pearsall","WR",1,"SF"],["Ricky White III","WR",1,"SEA"],["Rico Dowdle","RB",1,"PIT"],["Riley Leonard","QB",1,"IND"],["Riley Nowakowski","RB",1,"PIT"],["Riley Patterson","K",1,"BAL"],["Rivaldo Fairweather","TE",1,"CHI"],["RJ Harvey","RB",11,"DEN"],["Robbie Ouzts","RB",1,"SEA"],["Robert Henry Jr.","RB",1,"WSH"],["Robert Tonyan","TE",1,"PIT"],["Roman Hemby","RB",1,"LV"],["Roman Wilson","WR",1,"PIT"],["Rome Odunze","WR",12,"CHI"],["Romeo Doubs","WR",6,"NE"],["Ronnie Bell","WR",1,"ARI"],["Ronnie Rivers","RB",1,"LAR"],["Roschon Johnson","RB",1,"CHI"],["Ryan Fitzgerald","K",1,"CAR"],["Ryan Flournoy","WR",4,"DAL"],["Ryan Miller","WR",1,"NE"],["Salvon Ahmed","RB",1,"CHI"],["Sam Darnold","QB",17,"SEA"],["Sam Ehlinger","QB",1,"DEN"],["Sam Hartman","QB",1,"WSH"],["Sam Howell","QB",1,"DAL"],["Sam LaPorta","TE",8,"DET"],["Sam Roush","TE",1,"CHI"],["Samaje Perine","RB",2,"CIN"],["Samori Toure","WR",1,"IND"],["Saquon Barkley","RB",9,"PHI"],["Savion Williams","WR",1,"GB"],["Scott Matlock","RB",1,"LAC"],["Scotty Miller","WR",1,"CHI"],["SEA D/ST","DST",1,"SEA"],["SEA QBs","QB",19,"SEA"],["Sean Clifford","QB",1,"CIN"],["Sean McKeon","TE",1,"IND"],["Sean Tucker","RB",1,"TB"],["Seth McGowan","RB",1,"IND"],["Seydou Traore","TE",1,"MIA"],["SF D/ST","DST",1,"SF"],["SF QBs","QB",22,"SF"],["Shane Buechele","QB",1,"IND"],["Shawn Bowman","TE",1,"ARI"],["Shedeur Sanders","QB",11,"CLE"],["Simi Fehoko","WR",1,"ARI"],["Sincere McCormick","RB",1,"SF"],["Sione Vaki","RB",1,"DET"],["Skylar Thompson","QB",1,"BAL"],["Skyler Bell","WR",1,"BUF"],["Skyy Moore","WR",1,"GB"],["Spencer Rattler","QB",13,"NO"],["Spencer Shrader","K",1,"IND"],["Stefon Diggs","WR",11,"WSH"],["Stephen Carlson","TE",1,"CHI"],["Stephen Gosnell","WR",1,"BUF"],["Sterling Shepard","WR",1,"NYJ"],["Stetson Bennett IV","QB",1,"LAR"],["T.J. Hockenson","TE",9,"MIN"],["Tahj Brooks","RB",1,"CIN"],["Tai Felton","WR",1,"MIN"],["Tank Bigsby","RB",1,"PHI"],["Tank Dell","WR",4,"HOU"],["Tanner Arkin","TE",1,"GB"],["Tanner Brown","K",1,"NO"],["Tanner Hudson","TE",1,"CIN"],["Tanner Koziol","TE",1,"JAX"],["Tanner McKee","QB",7,"PHI"],["Tay Martin","WR",1,"DET"],["Taylen Green","QB",1,"CLE"],["TB D/ST","DST",1,"TB"],["TB QBs","QB",16,"TB"],["Teagan Quitoriano","TE",1,"ARI"],["Ted Hurst III","WR",2,"TB"],["Tee Higgins","WR",18,"CIN"],["Tejhaun Palmer","WR",1,"LAC"],["TEN D/ST","DST",1,"TEN"],["TEN QBs","QB",19,"TEN"],["Terrance Ferguson","TE",1,"LAR"],["Terrell Jennings","RB",1,"NE"],["Terry McLaurin","WR",5,"WSH"],["Tetairoa McMillan","WR",15,"CAR"],["Tez Johnson","WR",1,"TB"],["Theo Johnson","TE",1,"NYG"],["Theo Wease Jr.","WR",1,"LAC"],["Thomas Fidone II","TE",1,"NYG"],["Thomas Gordon","TE",1,"DET"],["Thomas Odukoya","TE",1,"KC"],["Thomas Yassmin","TE",1,"GB"],["Tim Jones","WR",1,"JAX"],["Tim Patrick","WR",1,"NYJ"],["Tip Reiman","TE",1,"ARI"],["Tom Kennedy","WR",1,"DET"],["Tommy DeVito","QB",8,"NE"],["Tommy Tremble","TE",3,"CAR"],["Tony Pollard","RB",18,"TEN"],["Tory Horton","WR",1,"SEA"],["Travis Etienne Jr.","RB",9,"NO"],["Travis Homer","RB",1,"PIT"],["Travis Hunter","WR",1,"JAX"],["Travis Kelce","TE",12,"KC"],["Tre Tucker","WR",10,"LV"],["Tre Watson","TE",1,"MIA"],["Tre' Harris","WR",1,"LAC"],["Trebor Pena","WR",1,"JAX"],["Trent Sherfield","WR",1,"BUF"],["TreVeyon Henderson","RB",1,"NE"],["Trevor Etienne","RB",1,"CAR"],["Trevor Lawrence","QB",20,"JAX"],["Trey Benson","RB",1,"ARI"],["Trey Lance","QB",1,"LAC"],["Trey McBride","TE",16,"ARI"],["Trey Sermon","RB",1,"ATL"],["Trey Smack","K",1,"GB"],["Treylon Burks","WR",1,"WSH"],["Treyton Welch","TE",1,"NO"],["Treyvhon Saunders","WR",1,"HOU"],["Troy Franklin","WR",1,"DEN"],["Tucker Kraft","TE",3,"GB"],["Tutu Atwell","WR",1,"LAR"],["Ty Chandler","RB",1,"NO"],["Ty Johnson","RB",1,"BUF"],["Ty Pezza","TE",1,"BAL"],["Ty Simpson","QB",1,"LAR"],["Tyjae Spears","RB",1,"TEN"],["Tylan Wallace","WR",1,"CLE"],["Tyler Allgeier","RB",10,"ARI"],["Tyler Badie","RB",1,"DEN"],["Tyler Bass","K",1,"BUF"],["Tyler Conklin","TE",1,"DET"],["Tyler Goodson","RB",1,"DAL"],["Tyler Higbee","TE",1,"LAR"],["Tyler Huntley","QB",13,"BAL"],["Tyler Loop","K",1,"BAL"],["Tyler Scott","WR",1,"LAR"],["Tyler Shough","QB",20,"NO"],["Tyler Warren","TE",6,"IND"],["Tyquan Thornton","WR",11,"KC"],["Tyrell Shavers","WR",1,"BUF"],["Tyren Montgomery","WR",1,"TEN"],["Tyrod Taylor","QB",1,"GB"],["Tyrone Tracy Jr.","RB",1,"NYG"],["Tyson Bagent","QB",1,"CHI"],["Ulysses Bentley IV","RB",1,"CLE"],["Van Jefferson","WR",1,"WSH"],["Velus Jones Jr.","RB",1,"SEA"],["Vinny Anthony II","WR",1,"ATL"],["Wan'Dale Robinson","WR",4,"TEN"],["Wesley Grimes","WR",1,"SF"],["Wil Lutz","K",1,"DEN"],["Will Howard","QB",1,"PIT"],["Will Kacmarek","TE",1,"MIA"],["Will Levis","QB",1,"NYJ"],["Will Mallory","TE",1,"IND"],["Will Pauling","WR",1,"SF"],["Will Reichard","K",1,"MIN"],["Will Sheppard","WR",1,"MIA"],["Will Shipley","RB",1,"PHI"],["Woody Marks","RB",6,"HOU"],["WSH D/ST","DST",1,"WSH"],["WSH QBs","QB",19,"WSH"],["Xavier Gipson","WR",1,"NYG"],["Xavier Guillory","WR",1,"CLE"],["Xavier Hutchinson","WR",5,"HOU"],["Xavier Legette","WR",1,"CAR"],["Xavier Restrepo","WR",1,"TEN"],["Xavier Smith","WR",1,"LAR"],["Xavier Weaver","WR",1,"ARI"],["Xavier Worthy","WR",1,"KC"],["Zach Charbonnet","RB",14,"SEA"],["Zach Ertz","TE",1,"PHI"],["Zach Horton","TE",1,"LAR"],["Zach Wilson","QB",1,"NO"],["Zachariah Branch","WR",1,"ATL"],["Zaire Mitchell-Paden","TE",1,"CLE"],["Zamir White","RB",1,"NO"],["Zavier Scott","RB",1,"CHI"],["Zavion Thomas","WR",1,"CHI"],["Zay Flowers","WR",17,"BAL"],["Zay Jones","WR",1,"ARI"]]:[["Aaron Gordon","C",5,"LAC"],["Aaron Nesmith","SF",5,"IND"],["Aaron Wiggins","PF",6,"ATL"],["Ace Bailey","PF",11,"UTA"],["Aday Mara","C",8,"OKC"],["Adem Bona","C",1,"PHI"],["Adou Thiero","PF",1,"LAL"],["AJ Dybantsa","PF",15,"WAS"],["AJ Green","SF",1,"MIL"],["AJ Johnson","SG",1,"NOP"],["Ajay Mitchell","PG",13,"OKC"],["AK Okereke","F",1,"LAL"],["Al Horford","C",1,"GSW"],["Alex Caruso","PF",4,"OKC"],["Alex Karaban","PF",1,"SAC"],["Alex Morales","SG",1,"ORL"],["Alex Sarr","C",8,"WAS"],["Alijah Martin","SG",1,"TOR"],["Allen Graves","C",1,"TOR"],["Alperen Sengun","C",21,"HOU"],["Alpha Diallo","SG",1,"DEN"],["Amari Williams","C",1,"BOS"],["Amen Thompson","PG",16,"HOU"],["Andre Drummond","C",1,"NYK"],["Andrew Nembhard","PG",11,"IND"],["Andrew Wiggins","PF",1,"MIA"],["Anfernee Simons","SG",1,"PHI"],["Anthony Black","PG",15,"ORL"],["Anthony Davis","C",22,"WAS"],["Anthony Edwards","PG",22,"MIN"],["Anthony Gill","C",1,"WAS"],["Ariel Hukporti","C",1,"PHI"],["Arthur Kaluma","F",1,"LAL"],["Asa Newell","C",1,"ATL"],["Ausar Thompson","PF",18,"DET"],["Austin Reaves","PG",19,"LAL"],["Ayo Dosunmu","PG",14,"MIN"],["Baba Miller","PF",1,"LAC"],["Bam Adebayo","C",20,"MIA"],["Baylor Scheierman","PF",1,"BOS"],["Ben Saraf","PG",1,"BKN"],["Ben Sheppard","SF",1,"IND"],["Ben Simmons","G",1,"SAC"],["Bennedict Mathurin","SF",1,"NOP"],["Bennett Stirtz","SG",1,"OKC"],["Bilal Coulibaly","PF",1,"WAS"],["Blake Wesley","G",1,"IND"],["Bobby Portis Jr.","C",1,"MIA"],["Bogdan Bogdanović","SG",1,"HOU"],["Bogoljub Marković","PF",1,"MIL"],["Bones Hyland","PG",5,"MIN"],["Braden Smith","PG",1,"IND"],["Bradley Beal","G",1,"LAC"],["Branden Carlson","C",1,"POR"],["Brandin Podziemski","PG",13,"GSW"],["Brandon Ingram","PF",17,"LAC"],["Brandon Miller","PF",14,"CHA"],["Brandon Williams","PG",1,"GSW"],["Brayden Burries","SG",7,"MIL"],["Brice Sensabaugh","PF",2,"UTA"],["Bronny James","SG",1,"LAL"],["Brook Lopez","C",8,"LAC"],["Brooks Barnhizer","PF",1,"OKC"],["Bruce Thornton","SG",1,"HOU"],["Bryce Hopkins","PF",1,"DEN"],["Bryce McGowens","SF",1,"NOP"],["Bub Carrington","SG",1,"WAS"],["Buddy Hield","SG",1,"CHI"],["Cade Cunningham","PG",21,"DET"],["Caleb Love","SG",1,"PHI"],["Caleb Martin","PF",1,"DAL"],["Caleb Wilson","PF",17,"CHI"],["Cam Christie","SF",1,"LAC"],["Cam Spencer","PG",10,"MEM"],["Cam Thomas","SG",1,"UTA"],["Cam Whitmore","PF",1,"DEN"],["Cameron Boozer","C",19,"MEM"],["Cameron Carr","SG",1,"LAL"],["Cameron Johnson","PF",6,"DEN"],["Caris LeVert","SF",1,"MIL"],["Carson Cooper","C",1,"LAL"],["Carter Bryant","PF",1,"SAS"],["Cason Wallace","SG",1,"OKC"],["Cedric Coward","SF",18,"MEM"],["Chaney Johnson","C",1,"BKN"],["Charles Bassey","C",3,"GSW"],["Chaz Lanier","SG",1,"DET"],["Chet Holmgren","C",17,"OKC"],["Chris Cenac Jr.","C",1,"BOS"],["Chris Mañon","SF",1,"LAL"],["Chris Youngblood","SG",1,"POR"],["Christian Anderson","SG",1,"CHA"],["Christian Braun","SF",11,"DEN"],["CJ McCollum","PG",10,"ATL"],["Clint Capela","C",1,"HOU"],["Coby White","PG",12,"CHA"],["Cody Williams","SF",1,"MIN"],["Colin Castleton","PF",1,"ORL"],["Collin Gillespie","PG",5,"PHX"],["Collin Murray-Boyles","C",7,"TOR"],["Collin Sexton","SG",1,"LAL"],["Cooper Flagg","PG",22,"DAL"],["Corey Kispert","SF",1,"ATL"],["Cormac Ryan","SG",1,"MIL"],["Craig Porter Jr.","SG",1,"CLE"],["Daeqwon Plowden","PF",1,"SAC"],["Dailyn Swain","PF",1,"CHI"],["Dalton Knecht","SF",1,"NYK"],["Damian Lillard","PG",15,"POR"],["Daniel Gafford","C",10,"DAL"],["Daniss Jenkins","PG",10,"DET"],["Danny Wolf","C",1,"BKN"],["Darius Acuff Jr.","PG",20,"SAC"],["Darius Garland","PG",14,"LAC"],["DaRon Holmes II","C",1,"DEN"],["Darryn Peterson","PG",14,"UTA"],["David Jones Garcia","PF",1,"SAS"],["Davion Mitchell","PG",16,"MIA"],["Day'Ron Sharpe","C",13,"BKN"],["De'Aaron Fox","PG",11,"SAS"],["De'Andre Hunter","PF",7,"SAC"],["De'Anthony Melton","PG",6,"GSW"],["Dean Wade","PF",1,"PHI"],["Deandre Ayton","C",1,"WAS"],["DeAndre Jordan","C",1,"NOP"],["Dejounte Murray","PG",9,"PHX"],["DeMar DeRozan","PF",1,"DEN"],["Deni Avdija","PF",21,"POR"],["Dennis Schröder","PG",1,"CHA"],["Dereck Lively II","C",1,"DAL"],["Derik Queen","C",11,"NOP"],["Derrick Jones Jr.","PF",5,"DEN"],["Derrick White","PG",12,"BOS"],["Desmond Bane","PG",13,"ORL"],["Devin Booker","PG",19,"PHX"],["Devin Carter","SG",1,"BOS"],["Devin Vassell","PF",10,"SAS"],["Dillon Brooks","PF",8,"PHX"],["Dillon Mitchell","PF",1,"BOS"],["Domantas Sabonis","C",18,"SAC"],["Dominick Barlow","C",4,"PHI"],["Donovan Clingan","C",17,"POR"],["Donovan Mitchell","PG",21,"CLE"],["Donte DiVincenzo","G",1,"MIN"],["Dorian Finney-Smith","PF",1,"ATL"],["Drake Powell","SG",1,"BKN"],["Draymond Green","C",3,"GSW"],["Drew Peterson","F",1,"CHI"],["Drew Timme","C",1,"PHX"],["Dru Smith","SG",1,"MIA"],["Duncan Robinson","SF",7,"DET"],["Duop Reath","C",1,"PHX"],["Dylan Cardwell","C",1,"SAC"],["Dylan Harper","PG",15,"SAS"],["Dyson Daniels","PG",18,"ATL"],["Ebuka Okorie","SG",1,"DET"],["Egor Demin","G",1,"BKN"],["Egor Dëmin","PG",1,null],["Elijah Harkless","SG",1,"DET"],["Emanuel Sharp","SG",1,"SAC"],["Ernest Udeh Jr.","C",1,"CLE"],["Evan Mobley","C",16,"CLE"],["Felix Okpara","C",1,"WAS"],["Franz Wagner","PF",21,"ORL"],["Fred VanVleet","PG",12,"HOU"],["Gabe Vincent","PG",1,"SAC"],["Gary Payton II","SG",1,"GSW"],["Gary Trent Jr.","SF",1,"MIL"],["Georges Niang","PF",1,"GSW"],["GG Jackson","PF",1,"MEM"],["Giannis Antetokounmpo","C",22,"MIA"],["Goga Bitadze","C",1,"ORL"],["Gradey Dick","SF",1,"LAC"],["Graham Ike","PF",1,"GSW"],["Grant Nelson","SF",1,"BKN"],["Grant Williams","PF",1,"CHA"],["Grayson Allen","SF",6,"CHA"],["Gui Santos","PF",1,"GSW"],["Hannes Steinbach","C",1,"CHA"],["Harrison Barnes","C",1,"SAS"],["Harrison Ingram","PF",1,"UTA"],["Henri Veesaar","C",1,"ATL"],["Herbert Jones","SF",1,"NOP"],["Hugo González","SF",1,"BOS"],["Immanuel Quickley","PG",16,"TOR"],["Isaac Jones","PF",1,"DET"],["Isaac Okoro","SF",1,"CHI"],["Isaiah Collier","PG",1,"UTA"],["Isaiah Crawford","PF",1,"HOU"],["Isaiah Evans","SG",1,"MIN"],["Isaiah Hartenstein","C",12,"OKC"],["Isaiah Jackson","C",2,"LAC"],["Isaiah Joe","SF",9,"DET"],["Isaiah Stewart","C",1,"MEM"],["Ivica Zubac","C",10,"IND"],["Izaiyah Nelson","F",1,"ORL"],["Ja Morant","PG",11,"POR"],["Ja'Kobe Walter","SF",4,"TOR"],["Ja'Kobi Gillespie","SG",1,"SAS"],["Jabari Smith Jr.","C",12,"HOU"],["Jabari Walker","C",1,"PHI"],["Jaden Akins","SG",1,"NYK"],["Jaden Bradley","SG",1,"TOR"],["Jaden Hardy","SG",1,"LAL"],["Jaden McDaniels","PF",18,"MIN"],["Jae'Sean Tate","SF",1,"HOU"],["Jahmai Mashack","SG",1,"MEM"],["Jaime Jaquez Jr.","PF",8,"MIL"],["Jake LaRavia","SF",1,"LAL"],["Jakob Poeltl","C",9,"TOR"],["Jalen Brunson","PG",19,"NYK"],["Jalen Duren","C",13,"DET"],["Jalen Green","SF",6,"NOP"],["Jalen Johnson","PF",20,"ATL"],["Jalen Pickett","SG",1,"LAC"],["Jalen Slawson","PF",1,"IND"],["Jalen Smith","C",12,"CHI"],["Jalen Suggs","PG",9,"ORL"],["Jalen Williams","PF",12,"OKC"],["Jalen Wilson","PF",1,"ATL"],["Jamal Cain","SF",1,"ORL"],["Jamal Murray","PG",21,"DEN"],["Jamal Shead","PG",2,"TOR"],["Jamaree Bouyea","PF",1,"PHX"],["James Harden","PG",17,"CLE"],["James Wiseman","C",1,"NYK"],["Jamir Watkins","G",1,"WAS"],["Jamison Battle","C",1,"TOR"],["Jarace Walker","PF",1,"IND"],["Jared McCain","SG",5,"OKC"],["Jaren Jackson Jr.","C",9,"UTA"],["Jaron Pierre Jr.","SG",1,"NOP"],["Jarred Vanderbilt","C",1,"LAL"],["Jarrett Allen","C",13,"CLE"],["Jase Richardson","SG",1,"ORL"],["Javon Small","PG",1,"MEM"],["Javonte Green","PF",1,"DET"],["Jaxson Hayes","C",8,"UTA"],["Jay Huff","C",1,"IND"],["Jayden Quaintance","F",1,"SAS"],["Jaylen Brown","PF",19,"PHI"],["Jaylen Clark","SF",1,"MIN"],["Jaylen Wells","SF",1,"MEM"],["Jaylin Sellers","SG",1,"CHI"],["Jaylin Williams","C",1,"OKC"],["Jaylon Tyson","PF",1,"CLE"],["Jayson Kent","SF",1,"POR"],["Jayson Tatum","PF",21,"BOS"],["Jerami Grant","PF",1,"MEM"],["Jeremiah Fears","PG",14,"NOP"],["Jericho Sims","C",1,"MIL"],["Jett Howard","SF",1,"DAL"],["Jevon Carter","SG",1,"ORL"],["Jimmy Butler III","F",1,"GSW"],["Joan Beringer","C",1,"MIN"],["Jock Landale","C",1,"ATL"],["Joel Embiid","C",20,"PHI"],["John Collins","C",5,"DET"],["John Tonje","SG",1,"POR"],["John Ukomadu","F",1,"WAS"],["Johni Broome","C",1,"MIN"],["Johnny Furphy","G",1,"IND"],["Jonas Aidoo","C",1,"UTA"],["Jonathan Isaac","F",1,"ORL"],["Jonathan Kuminga","PF",11,"MIN"],["Jonathan Mogbo","C",1,"SAC"],["Jordan Clarkson","SF",1,"NYK"],["Jordan Goodwin","SF",2,"PHX"],["Jordan Hawkins","SF",1,"CHI"],["Jordan McLaughlin","PG",1,"SAS"],["Jordan Miller","G",1,"LAC"],["Jordan Poole","SG",1,"BKN"],["Jordan Walsh","SF",1,"BOS"],["Jose Alvarado","SG",1,"NYK"],["Josh Dix","SG",1,"OKC"],["Josh Giddey","PG",15,"CHI"],["Josh Green","SF",1,"UTA"],["Josh Hart","PF",9,"NYK"],["Josh Minott","C",1,"BKN"],["Josh Okogie","SF",1,"UTA"],["Joshua Jefferson","PF",1,"BKN"],["Jrue Holiday","PG",10,"POR"],["Julian Champagnie","PF",4,"SAS"],["Julian Phillips","F",1,"HOU"],["Julian Reese","C",1,"NOP"],["Julian Strawther","PF",1,"DEN"],["Julius Randle","C",19,"BKN"],["Justin Champagnie","PF",3,"WAS"],["Justin Edwards","PF",1,"PHI"],["Jusuf Nurkić","C",13,"UTA"],["Kam Jones","G",1,"MIL"],["Karim López","PF",1,"MEM"],["Karl-Anthony Towns","C",21,"NYK"],["Karlo Matković","C",1,"NOP"],["Kasparas Jakučionis","PG",1,"MIL"],["Kawhi Leonard","PF",20,"TOR"],["Keaton Wagler","SG",1,"LAC"],["Keegan Murray","PF",6,"SAC"],["Kel'el Ware","C",9,"MIL"],["Keldon Johnson","PF",1,"SAS"],["Kelly Oubre Jr.","PF",6,"IND"],["Kenrich Williams","C",1,"OKC"],["Kentavious Caldwell-Pope","SG",1,"PHI"],["Keon Ellis","SG",1,"BKN"],["Keshad Johnson","PF",1,"MIA"],["Kevin Durant","PF",17,"HOU"],["Kevin Huerter","SF",3,"DET"],["Kevin McCullar Jr.","G",1,"TOR"],["Kevin Porter Jr.","SG",1,"ORL"],["Kevon Looney","C",1,"LAL"],["Keyonte George","PG",18,"UTA"],["Khalifa Diop","C",1,"CLE"],["Khaman Maluach","C",1,"PHX"],["Khris Middleton","PF",1,"WAS"],["Kingston Flemings","PG",1,"ATL"],["Klay Thompson","PF",5,"MIA"],["Koa Peat","PF",1,"PHX"],["Kobe Brown","PF",1,"IND"],["Kobe Bufkin","PG",1,"UTA"],["Kobe Sanders","PF",1,"LAC"],["Kon Knueppel","SF",1,"CHA"],["Kris Dunn","PG",3,"DEN"],["Kris Murray","PF",1,"MEM"],["Kristaps Porzingis","C",1,"GSW"],["Kristaps Porziņģis","F-C",1,null],["Kylan Boswell","G",1,"CHA"],["Kyle Anderson","PF",1,"TOR"],["Kyle Filipowski","C",1,"UTA"],["Kyle Kuzma","PF",7,"MIL"],["Kyrie Irving","PG",18,"DAL"],["Kyshawn George","SF",16,"WAS"],["Labaron Philon Jr.","SG",1,"PHI"],["LaMelo Ball","PG",16,"MIN"],["Landry Shamet","SF",1,"NYK"],["Larry Nance Jr.","C",1,"IND"],["Lauri Markkanen","PF",12,"UTA"],["Lawson Lovering","C",1,"MEM"],["Leaky Black","PF",1,"SAC"],["LeBron James","PF",19,"PHI"],["Leonard Miller","C",1,"CHI"],["Liam McNeeley","SF",1,"CHA"],["LJ Cryer","PG",1,"GSW"],["Luguentz Dort","SF",1,"ATL"],["Luka Dončić","PG",22,"LAL"],["Luka Garza","C",1,"BOS"],["Luke Kennard","SG",1,"PHX"],["Luke Kornet","C",1,"SAS"],["Malachi Smith","SG",1,"TOR"],["Malevy Leons","C",1,"GSW"],["Malik Dia","PF",1,"NOP"],["Malik Monk","PG",1,"SAC"],["Maliq Brown","PF",1,"SAS"],["Marcus Sasser","PG",1,"DAL"],["Marcus Smart","SG",1,"HOU"],["Mario Hezonja","PF",1,"CLE"],["Mark Williams","C",1,"PHX"],["Marvin Bagley III","C",1,"DEN"],["Matas Buzelis","PF",9,"CHI"],["Matisse Thybulle","SF",2,"LAL"],["Max Christie","SF",1,"DAL"],["Max Strus","PF",1,"LAC"],["Maxime Raynaud","C",1,"SAC"],["Meleek Thomas","SG",4,"CLE"],["Micah Peavy","PF",1,"OKC"],["Micah Potter","C",1,"POR"],["Michael Ajayi","F",1,"CHA"],["Michael Porter Jr.","PF",16,"NOP"],["Mikal Bridges","PF",6,"NYK"],["Mike Conley","PG",1,"BOS"],["Mikel Brown Jr.","PG",3,"BKN"],["Miles Bridges","PF",14,"PHX"],["Miles McBride","SG",1,"NYK"],["Mitchell Robinson","C",1,"BOS"],["Mo Bamba","C",2,"UTA"],["Mohamed Diawara","PF",1,"NYK"],["Morez Johnson Jr.","C",1,"DAL"],["Moritz Wagner","C",1,"BKN"],["Moses Moody","G",1,"GSW"],["Mouhamed Gueye","F",1,"ATL"],["Moussa Cissé","C",1,"DAL"],["Moussa Diabaté","C",14,"CHA"],["Myles Turner","C",8,"MIL"],["Myron Gardner","PF",1,"MIA"],["Nae'Qwan Tomlin","F",1,"CLE"],["Naji Marshall","PF",2,"DAL"],["Nate Ament","PF",1,"MIL"],["Nate Bittle","C",1,"TOR"],["Naz Reid","C",15,"CHA"],["Neemias Queta","C",7,"BOS"],["Nic Claxton","C",1,"CHI"],["Nick Martinelli","PF",1,"LAC"],["Nick Richards","C",1,"MIA"],["Nickeil Alexander-Walker","SG",15,"ATL"],["Nikola Jokić","C",22,"DEN"],["Nikola Jović","C",1,"MIA"],["Nikola Topić","PG",1,"OKC"],["Nikola Vučević","C",1,"ORL"],["Nique Clifford","SF",1,"OKC"],["Noa Essengue","PF",1,"CHI"],["Noah Clowney","C",1,"BKN"],["Noah Penda","F",1,"ORL"],["Nolan Traore","PG",4,"BKN"],["Norchad Omier","PF",1,"CLE"],["Norman Powell","SF",13,"CHI"],["Obi Toppin","PF",1,"IND"],["OG Anunoby","PF",15,"NYK"],["Olivier-Maxence Prosper","C",1,"MEM"],["Onyeka Okongwu","C",14,"ATL"],["Oscar Tshiebwe","C",1,"HOU"],["Oso Ighodaro","C",1,"PHX"],["Ousmane Dieng","PF",1,"MIL"],["P.J. Washington","C",10,"DAL"],["Pacome Dadiet","F",1,"NYK"],["Pacôme Dadiet","PF",1,null],["Paolo Banchero","PF",21,"ORL"],["Pascal Siakam","C",19,"IND"],["Pat Spencer","SF",1,"PHX"],["Patrick Williams","PF",1,"CHI"],["Paul George","PF",16,"BOS"],["Paul Reed","C",11,"DET"],["Payton Pritchard","PG",7,"BOS"],["Pelle Larsson","SF",3,"MIA"],["Pete Nance","C",1,"MIL"],["Peyton Watson","PF",8,"CLE"],["PJ Hall","C",1,"CHA"],["Precious Achiuwa","C",4,"SAC"],["Quadir Copeland","G",1,"HOU"],["Quentin Grimes","SF",4,"LAL"],["Quenton Jackson","SG",2,"IND"],["Quinten Post","C",1,"MEM"],["Rafael Castro","F",1,"ATL"],["Rasheer Fleming","PF",1,"PHX"],["Rayan Rupert","SF",1,"PHI"],["RayJ Dennis","PG",1,"ATL"],["Reed Sheppard","SG",1,"HOU"],["Richie Saunders","G",1,"MEM"],["RJ Barrett","PF",17,"TOR"],["Robert Williams III","C",1,"POR"],["Rocco Zikarsky","C",1,"MIN"],["Ron Harper Jr.","SF",1,"BOS"],["Ronald Holland II","PF",1,"DET"],["Royce O'Neale","PF",1,"CHA"],["Rudy Gobert","C",11,"MIN"],["Rui Hachimura","PF",10,"DEN"],["Ryan Conwell","SG",1,"MIA"],["Ryan Dunn","PF",1,"PHX"],["Ryan Kalkbrenner","C",1,"CHA"],["Ryan Nembhard","SG",1,"DEN"],["Ryan Rollins","PG",8,"MIL"],["Saddiq Bey","PF",9,"NOP"],["Sam Hauser","PF",1,"BOS"],["Sam Merrill","SF",1,"CLE"],["Sandro Mamukelashvili","C",1,"LAL"],["Santi Aldama","PF",1,"DAL"],["Scoot Henderson","SG",1,"POR"],["Scottie Barnes","PF",22,"TOR"],["Scotty Pippen Jr.","PG",1,"MEM"],["Sean Pedulla","G",1,"SAC"],["Sergio de Larrea","SG",1,"DAL"],["Shaedon Sharpe","G",1,"POR"],["Shai Gilgeous-Alexander","PG",22,"OKC"],["Sidy Cissoko","C",1,"POR"],["Simone Fontecchio","C",1,"MIA"],["Sion James","SF",1,"CHA"],["Spencer Jones","PF",1,"DEN"],["Stephen Curry","PG",20,"GSW"],["Stephon Castle","PG",18,"SAS"],["Steven Adams","C",1,"HOU"],["Svi Mykhailiuk","SF",1,"UTA"],["T.J. McConnell","PG",1,"IND"],["Tacko Fall","C",1,"PHI"],["Tari Eason","SF",7,"HOU"],["Tarik Biberović","F",1,"DAL"],["Tarris Reed Jr.","C",1,"SAS"],["Taurean Prince","PF",1,"DET"],["Taylor Hendricks","C",1,"MEM"],["Terance Mann","SF",1,"NOP"],["Terrence Shannon Jr","PF",4,"MIN"],["Thomas Bryant","C",1,"CLE"],["Thomas Sorber","C",1,"OKC"],["Tidjane Salaün","C",1,"CHA"],["Tim Hardaway Jr.","SF",1,"MIA"],["Tobe Awaka","PF",1,"CHI"],["Tobi Lawal","PF",1,"DAL"],["Tobias Harris","PF",1,"SAS"],["Tolu Smith","C",1,"DET"],["Toumani Camara","PF",7,"POR"],["Trae Young","PG",17,"WAS"],["Trayce Jackson-Davis","C",1,"TOR"],["Tre Donaldson","SG",1,"MIA"],["Tre Johnson","SG",1,"WAS"],["Tre Jones","PG",6,"CHI"],["Tre Mann","SG",1,"WAS"],["Trendon Watford","PF",1,"NOP"],["Trevon Brazile","PF",1,"DEN"],["Trey Lyles","C",1,"MIN"],["Trey Murphy III","SF",13,"BKN"],["Tristan da Silva","PF",5,"ORL"],["Tristan Vukčević","F",1,"WAS"],["Ty Jerome","PG",17,"MEM"],["Tyler Bilodeau","F",1,"BKN"],["Tyler Herro","PG",16,"MIL"],["Tyler Kolek","PG",1,"NYK"],["Tyler Nickel","PF",1,"NYK"],["Tyreke Key","G",1,"TOR"],["Tyrese Haliburton","PG",20,"IND"],["Tyrese Maxey","PG",20,"PHI"],["Tyrese Proctor","SG",1,"CLE"],["Tyus Jones","PG",1,"DEN"],["Ugonna Onyenso","C",1,"DET"],["Victor Wembanyama","C",22,"SAS"],["Vít Krejčí","PF",1,"POR"],["VJ Edgecombe","PG",15,"PHI"],["Vladislav Goldin","C",1,"MIA"],["Walker Kessler","C",19,"LAL"],["Walter Clayton Jr.","PG",1,"DAL"],["Wendell Carter Jr.","C",12,"ORL"],["Will Richard","SG",1,"GSW"],["Will Riley","PF",1,"WAS"],["Yang Hansen","C",1,"POR"],["Yanic Konan Niederhauser","C",1,"LAC"],["Yanic Konan Niederhäuser","C",1,null],["Yaxel Lendeborg","C",18,"GSW"],["Yves Missi","C",3,"NOP"],["Zaccharie Risacher","SF",2,"DAL"],["Zach Collins","C",1,"CHI"],["Zach Edey","C",3,"MEM"],["Zach LaVine","SF",14,"SAC"],["Zack Austin","PF",1,"CLE"],["Zeke Nnaji","C",1,"LAC"],["Ziaire Williams","SF",1,"LAL"],["Zion Williamson","PF",20,"NOP"],["Zuby Ejiofor","C",1,"ATL"],["Zyon Pullin","PG",1,"MIN"]],loadId=0
const optionsF={...(fb?{}:{percentages:'Include FG% and FT% in Categories'}),automatic:'Auto-finalize completed matchups',median:'Extra regular-season result vs median (points only)',playoffs:'Top four playoffs in the last two matchups'}
const phrases={range:'🔥 Too hot to handle!',broom:'🧹 Get the broom ready!',clock:'⏳ Your lead is on borrowed time!',clap:'👏 Respect. That was a great pick!'}
function extras(a){
 const cfg=d.rules.config
 const wall=document.createElement('details')
 wall.className='tile'
 wall.innerHTML='<summary>League reactions · '+Object.keys(d.jabs||{}).length+'</summary><div class=flex>'+Object.entries(phrases).map(([k,v])=>btn('jab'+k,v)).join('')+'</div><p>One reaction per manager every 30 seconds. Refresh to see replies.</p>'+Object.entries(d.jabs||{}).sort((a,b)=>Date.parse(b[1].stamp)-Date.parse(a[1].stamp)).map(([i,x])=>'<div class=fPop>'+team(+i)+' · '+esc(phrases[x.phrase])+'</div>').join('')
 if(d.stage!=='final')a.before(wall)
 Object.keys(phrases).forEach(k=>on('jab'+k,()=>call('jab',{phrase:k})))
 if(d.stage==='final')return
 const holdings=rosterOf(me)
 const wire=document.createElement('details')
 wire.className='tile'
 const free=poolData.filter(row=>selectable(row,d.rules.config)).filter(([p])=>!d.picks.includes(p)&&!Object.values(d.reserve||{}).includes(p)).sort(([a],[b])=>(values[a]?.rank||9999)-(values[b]?.rank||9999))
 const alerts=holdings.filter(p=>injury[p])
 wire.innerHTML='<summary>Injuries ('+alerts.length+') & waiver wire</summary><p>'+(checked?'Updated · '+esc(new Date(checked).toLocaleString()):'Injury feed unavailable')+'</p>'+alerts.map(p=>'<div>⚠ '+esc(p)+' · '+esc(injury[p])+'</div>').join('')+'<p>One pending claim per team. Claims run at 3 AM Eastern, beginning in reverse draft order. Winners move to the back. Locked starters change next matchup.</p><p>Order · '+(d.priority||d.names.map((_,i)=>d.size-i)).map(team).join(' → ')+'</p>'+(d.claim?'<p>Pending · '+esc(d.claim.drop)+' → '+esc(d.claim.add)+'</p>'+btn('cancelClaim','Cancel claim'):'')+'<label>Drop <select id="waiveDrop">'+holdings.map(p=>'<option>'+esc(p)+'</option>').join('')+'</select></label><label>Add <select id="waiveAdd">'+free.map(([p,pos])=>'<option value="'+esc(p)+'">'+esc(p)+' · '+esc(pos)+(injury[p]?' · '+esc(injury[p]):'')+'</option>').join('')+'</select></label>'+btn('claimF',d.claim?'Replace claim':'Submit claim')+'<h3>Recent pickups</h3>'+(d.wire||[]).map(c=>'<p>'+team(c.owner)+' · '+esc(c.drop)+' → '+esc(c.add)+'</p>').join('')
 if(cfg.faab)wire.insertAdjacentHTML('beforeend','<label>Blind bid · '+(cfg.faab-(d.spent?.[me]||0))+' credits left. Highest bid wins, ties use waiver order. <input type=number min=0 id=bidF value="'+(d.claim?.bid||0)+'"></label>')
 a.prepend(wire)
 on('cancelClaim',()=>call('waiver',{cancel:'yes'}))
 on('claimF',()=>call('waiver',{bid:+($('bidF')?.value||0),player:$('waiveAdd').value,drop:$('waiveDrop').value}))
}
function bracket(){return divisionSeeds(power(d.rules.config.duration-2))}
function median(rows){const a=rows.flatMap(r=>r.slice(2)).sort((a,b)=>a-b);return (a[a.length/2]+a[a.length/2-1])/2}
function withMedian(){return d.rules.config.median==='yes'&&d.rules.mode==='Points'}
function playoff(j){return d.rules.config.playoffs==='yes'&&j>=d.rules.config.duration-2}
function matchups(j){
 if(!playoff(j))return vs(d.size,j)
 const seeds=bracket(),cut=d.rules.config.duration-2
 if(j===cut)return [[seeds[0],seeds[3]],[seeds[1],seeds[2]]]
 if(!d.past[cut])return []
 const semi=results(d.past[cut],cut)
 if(d.rules.config.consolation==='Off')return [winner(semi).sort((a,b)=>seeds.indexOf(a)-seeds.indexOf(b))]
 return [winner(semi),semi.map(([u,v,x,y])=>x>=y?v:u)].map(row=>row.sort((a,b)=>seeds.indexOf(a)-seeds.indexOf(b)))
}
function guide(){
 return '<details class=tile><summary>Scoring guide · Commissioner options</summary><p>'+(fb?'Half PPR balances catches and yardage. Full PPR favors volume. Standard rewards yards and touchdowns. Six-point pass TDs raise quarterback value.':'Daily opponents keep the schedule moving. Choose two or three days for a larger sample. Efficiency penalizes missed shots. The default Categories preset includes FG% and FT% from team makes divided by attempts. Zero attempts count as 0%. Categories awards one matchup win for taking more categories, with negative weights favoring lower totals.')+'</p><p>Median scoring gives a second result against the middle score, reducing schedule luck. Playoff seeding uses record, then total points or categories won, then draft order. Higher seeds advance on ties.</p><p>Box scores refresh during active periods. Only games starting at or after the lock on the included Eastern calendar dates count. Use a lock before the earliest game. Automatic finalization checks after 5 AM Eastern the next day after the last date. Unmatched or inactive starters get zero when enabled. Turn it off for manual review. Commissioner corrections take priority. Final scores freeze.</p></details>'
}

const settingsPlus={format:'Classic',opponents:1,budget:0,faab:0,ir:'no',keep:0,slots:[]}
let nick=null,historyCache=[],meta={},feedReady=false
const sel=(id,choices,choice)=>'<select id="'+id+'">'+choices.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===String(choice)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'
const integers=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,i)=>[i+a,i+a])
const configPlus=cfg=>{
 const c={...settingsPlus,...cfg}
 const pick=(label,key,items)=>'<label>'+label+' '+sel('xp'+key,items.map(x=>[x,x]),c[key])+'</label>'
 const num=(label,key,max)=>'<label>'+label+' <input id="xp'+key+'" type=number min=0 max="'+max+'" step=1 value="'+Number(c[key])+'"></label>'
 return '<details class=tile open><summary>Commissioner control center</summary><div class=grid2>'+pick('Divisions','divisions',['Off','Two'])+pick('Third-place playoff','consolation',['On','Off'])+'<label>Odd draft slots <input maxlength=18 id=eastGM value="'+esc(c.east||'East')+'"></label><label>Even draft slots <input maxlength=18 id=westGM value="'+esc(c.west||'West')+'"></label><label>Trophy name <input maxlength=30 id=cupGM value="'+esc(c.cup||'Full Scope Cup')+'"></label><small>With two divisions, division winners earn the top two playoff seeds. Next two qualify by record. Enable playoffs below. A timed draft automatically picks by position and salary value on the next minute check.</small>'+pick('Competition','format',['Classic','Best ball','Guillotine','Tournament','Postseason'])+num('Opponents per matchup','opponents',11)+num('Salary cap · credits (0 off)','budget',5000)+num('Blind waiver budget (0 rolling)','faab',10000)+num('Keepers (0 redraft)','keep',17)+pick('One injured reserve slot','ir',['no','yes'])+'</div><button id="allVs" type=button>Everyone vs everyone</button><button id="dynasty" type=button>Dynasty · keep all but one</button><p>Best ball uses your highest scoring players each period. Guillotine eliminates the lowest scorer each round, with later draft slots losing ties. Both use points. Tournament and postseason use the final two matchups for a top-four bracket with a third-place game. Use a playoff start date for postseason play.</p><p>Cap prices are game credits from a preseason production ranking, fixed for this build. Reserve one credit per unfilled spot. Set keepers below roster size.</p><label>Required starting positions <input id=xpSlots value="'+esc(c.slots.join(' '))+'" placeholder="'+(fb?'QB RB WR TE FLEX SUPER K DST':'PG SG SF PF C UTIL')+'"></label><small>Enter one per starter or leave blank for all utility. '+(fb?'FLEX = RB/WR/TE. SUPER also allows a QB. DST = team defense.':'Use PG, SG, SF, PF, C, G, F or UTIL. Players use their listed primary position.')+' Best ball uses utility only. Bench size equals roster size minus starters.</small></details>'
}
function xpRead(){
 const v=k=>$('xp'+k).value
 return {qbMode:$('qbMode')?.value||'Individual',east:$('eastGM').value,west:$('westGM').value,cup:$('cupGM').value,divisions:v('divisions'),consolation:v('consolation'),format:v('format'),opponents:+v('opponents'),budget:+v('budget'),faab:+v('faab'),ir:v('ir'),keep:+v('keep'),slots:v('Slots').trim().toUpperCase().split(/[, ]+/).filter(Boolean)}
}
function xpValidate(cfg,mode,n){
 if(['Best ball','Guillotine'].includes(cfg.format)&&mode!=='Points')return 'Choose points scoring for this format.'
 if(cfg.format==='Best ball'&&cfg.slots.length)return 'Clear required positions for best ball.'
 if(cfg.slots.length&&cfg.slots.length!==cfg.starters)return 'Enter exactly one position per starter, or clear the field.'
 const allowed=fb?'QB RB WR TE K DST FLEX SUPER UTIL':'PG SG SF PF C G F UTIL'
 if(cfg.slots.some(x=>!allowed.split(' ').includes(x)))return 'Check position codes.'
 if(cfg.rounds<cfg.starters)return 'Choose at least one round per starter.'
 if(cfg.budget&&cfg.budget<cfg.rounds)return 'Allow at least one salary credit per roster spot.'
 if(cfg.keep>=cfg.rounds)return 'Leave at least one open draft spot.'
 if(cfg.opponents<1||cfg.opponents>=n)return 'Choose between 1 and '+(n-1)+' opponents.'
 if([cfg.opponents,cfg.keep,cfg.budget,cfg.faab].some(x=>!Number.isInteger(x)||x<0))return 'Use nonnegative whole numbers.'
}
const profile=p=>meta[p]||[values[p]?.pos?.[0]||'—',1]
const playerCost=p=>profile(p)[1]
const isOut=p=>/out|injured reserve|suspension|inactive/i.test(injury[p]||'')
function estimate(p){
 if(p.endsWith(' QBs'))return Math.max(0,...poolData.filter(x=>x[3]===p.split(' ')[0]&&x[1]==='QB'&&x[0]!==p).map(x=>estimate(x[0])))
 const v=values[p]
 if(isOut(p)||!v)return 0
 const avg=board.filter(x=>x.pos.includes(v.pos[0])).slice(0,30)
 const mean=avg.reduce((n,x)=>n+x.v,0)/Math.max(1,avg.length)
 return (v.v*v.gp+mean*3)/(v.gp+3)*(/questionable/i.test(injury[p]||'')?.8:1)
}
function lineup(roster,cfg){
 let left=[...roster].sort((a,b)=>estimate(b)-estimate(a))
 const slots=cfg.slots?.length?[...cfg.slots]:Array(cfg.starters).fill('UTIL')
 const order=s=>({UTIL:3,SUPER:2,G:1,F:1,FLEX:1}[s]||0)
 return slots.sort((a,b)=>order(a)-order(b)).map(s=>{
 const i=left.findIndex(p=>s==='UTIL'||profile(p)[0]===s||(s==='G'?['PG','SG']:s==='F'?['SF','PF']:s==='SUPER'?['QB','RB','WR','TE']:s==='FLEX'?['RB','WR','TE']:[]).includes(profile(p)[0]))
 return i<0?null:left.splice(i,1)[0]
 }).filter(Boolean)
}
function note(p){return photo(p)+esc(p)+' · '+esc(profile(p)[0])+' · '+playerCost(p)+' cr'+(injury[p]?' · ⚠ '+esc(injury[p]):'')}
function teamIds(){return d.names.map((_,i)=>i+1)}
function vs(n,j){
 if(d.rules.config.format==='Guillotine')return []
 return Array.from({length:Math.min(n-1,d.rules.config.opponents||1)},(_,i)=>pairs(n,j+i)).flat()
}
function rawScore(rec,p,j){
 const base=playerScore(rec,p),extra=d.challenges?.[j]
 if(extra)base.push((rec.splits?.[p]||[rec.stats[p]||[]]).some(v=>v[extra[0]]>=extra[1])?extra[2]:0)
 return base
}
function activeFor(rec,i,j){
 const ps=rec.active[i]||[]
 if(d.rules.config.format!=='Best ball')return ps
 return [...ps].sort((a,b)=>sum(rawScore(rec,b,j))-sum(rawScore(rec,a,j))).slice(0,d.rules.config.starters)
}
const points=(rec,i,j)=>sum(activeFor(rec,i,j).map(p=>sum(rawScore(rec,p,j))))
function survivors(end){
 let alive=teamIds(),dropped=[]
 d.past.slice(0,end).forEach((rec,j)=>{
 if(alive.length<2)return
 alive.sort((a,b)=>points(rec,b,j)-points(rec,a,j)||a-b)
 dropped.push(alive.pop())
 })
 return {alive,dropped}
}
function power(end){
 const out=teamIds().map(i=>({i,w:0,l:0,t:0,total:0}))
 const stop=Math.min(end,d.past.length,d.rules.config.duration-(d.rules.config.playoffs==='yes'?2:0))
 for(let j=0;j<stop;j++){
 const res=results(d.past[j],j),mid=median(res)
 const seen=new Set()
 for(const [a,b,x,y] of res)for(const [i,v,z] of [[a,x,y],[b,y,x]]){
 const item=out[i-1]
 item[v>z?'w':v<z?'l':'t']++
 if(!seen.has(i)){
 if(withMedian())item[v>mid?'w':v<mid?'l':'t']++
 seen.add(i)
 }
 item.total+=v
 }
 }
 return out.sort((a,b)=>2*(b.w-a.w)+b.t-a.t||b.total-a.total||a.i-b.i)
}
function winner(rows){return rows.map(([a,b,x,y])=>x>=y?a:b)}
function hall(){
 const n=d.past.length,mode=d.rules.config.format
 if(mode==='Guillotine')return survivors(n).alive[0]
 if(n&&playoff(n-1))return winner(results(d.past[n-1],n-1))[0]
 return power(n)[0]?.i
}
function recaps(){
 const n=d.past.length
 if(!n)return '<p>Power rankings, upsets and weekly recaps unlock after your first result.</p>'
 if(d.rules.config.format==='Guillotine'){
 const s=survivors(n)
 return '<h3>Still standing</h3>'+s.alive.map(team).join(' · ')+'<h3>Elimination order</h3>'+s.dropped.map(team).join(' → ')
 }
 const rank=power(n),before=power(n-1),at=i=>before.findIndex(x=>x.i===i)
 const last=results(d.past[n-1],n-1),sorted=last.slice().sort((a,b)=>Math.abs(a[2]-a[3])-Math.abs(b[2]-b[3]))
 const upset=last.filter(x=>x[2]!==x[3]).map(([a,b,x,y])=>x>y?[a,b]:[b,a]).sort((a,b)=>at(b[0])-at(b[1])-at(a[0])+at(a[1]))[0]
 const close=sorted[0]
 let best=null
 d.past.forEach((rec,j)=>results(rec,j).forEach(([a,b,x,y])=>{if(!best||Math.abs(x-y)>best.margin)best={a:x>=y?a:b,margin:Math.abs(x-y),j}}))
 const losses=(d.deals||[]).map(x=>{const amt=p=>values[p]?.v||0;const diff=amt(x.give)+amt(x.addA)-amt(x.get)-amt(x.addB);return [diff>=0?x.a:x.b,Math.abs(diff)]}).sort((a,b)=>b[1]-a[1])
 return '<h3>'+period+' '+n+' · League newsroom</h3><p>'+team(rank[0].i)+' leads the regular-season table. '+(close?'Closest game · '+team(close[0])+' '+close[2]+' – '+close[3]+' '+team(close[1])+'. ':'')+(n>1&&upset&&at(upset[0])>at(upset[1])?'Biggest upset · '+team(upset[0])+' beat '+team(upset[1])+'.':'')+'</p><p>Largest margin · '+team(best.a)+' by '+sum([best.margin])+' in '+period+' '+(best.j+1)+'. '+(losses.length?'Steepest trade cost at current values · '+team(losses[0][0])+' gave up '+sum([losses[0][1]])+' more per game.':'')+'</p><h3>Power rankings</h3>'+rank.map((x,i)=>'<div class=rowX><strong>#'+(i+1)+' '+team(x.i)+'</strong> '+x.w+'–'+x.l+'–'+x.t+' · '+(n===1?'Opening rank':at(x.i)>i?'Up '+(at(x.i)-i):at(x.i)<i?'Down '+(i-at(x.i)):'Holding steady')+'</div>').join('')
}
fc.textContent+='#fantasyRoom .scoreTrack i{animation:arRise .75s ease-out}#fantasyRoom meter{accent-color:#75f4dd;width:88px}#fantasyRoom .matchF{background:linear-gradient(125deg,#142d44,#17182d);border:1px solid #8fffe635}'
function gameCenter(j){
 const cfg=d.rules.config
 const pts=d.rules.mode==='Points'
 const totals=teamIds().map(i=>{
 const roster=activeFor(d,i,j),proj=sum(roster.map(p=>d.stats[p]?sum(rawScore(d,p,j)):estimate(p)))
 return {i,proj,score:points(d,i,j)}
 })
 const pairsNow=cfg.format==='Guillotine'?[]:matchups(j)
 const scores=results(d,j);const match=pairsNow.map(([a,b])=>{
 const x=totals[a-1],y=totals[b-1],row=scores.find(v=>v[0]===a&&v[1]===b)
 const scale=Math.max(5,.15*(Math.abs(x.proj)+Math.abs(y.proj)))
 const pct=pts?Math.max(1,Math.min(99,Math.round(100/(1+Math.exp((y.proj-x.proj)/scale))))):Math.round(100*(row[2]+1)/(row[2]+row[3]+2))
 return '<div class="tile matchF"><div class=rowX>'+badgeGM(a)+' <b>'+row[2]+' – '+row[3]+'</b> '+badgeGM(b)+'</div><div class=scoreTrack><i style="width:'+pct+'%"></i></div>'+(pts?'<small>Illustrative win chance · '+team(a)+' '+pct+'% / '+team(b)+' '+(100-pct)+'%<br>Estimate '+x.proj+' – '+y.proj+' · '+(x.proj===y.proj?'Even':team(x.proj>y.proj?a:b)+' favored')+'</small>':'')+'</div>'
 })
 return '<h3>Game center · '+period+' '+(j+1)+'</h3><small>Scores refresh with league data. Estimates use reported totals plus one typical game per pending player. They exclude schedule and minutes remaining. Points win estimates use a logistic curve with a spread of 15% of combined projected totals (minimum 5). Category bars show relative category leads. These estimates are uncalibrated.</small>'+(cfg.format==='Guillotine'?survivors(j).alive.map(i=>'<p>'+team(i)+' · '+totals[i-1].score+'</p>').join(''):match.join(''))+'<details><summary>Player breakdown</summary>'+teamIds().map(i=>'<h3>'+team(i)+'</h3>'+activeFor(d,i,j).map(p=>'<p>'+esc(p)+' · '+(d.stats[p]?(pts?sum(rawScore(d,p,j))+' pts':'Recorded'):'Pending')+'</p>').join('')).join('')+'</details>'
}
fc.textContent+='.scoreTrack{background:#ff7293;height:5px;margin:10px 0}.scoreTrack i{background:#66f8df;display:block;height:100%;transform-origin:left}.xpBanner{padding:18px;background:linear-gradient(112deg,#183653,#702048);border-radius:16px;margin:12px auto}.xpBadge{width:36px;height:36px;border-radius:50%;vertical-align:middle;object-fit:cover} @media(prefers-reduced-motion:no-preference){.scoreTrack i,.xpWin{animation:xpReveal .7s ease-out}@keyframes xpReveal{from{opacity:.1;transform:scale(.75)}}}'
const rpc=(act,payload={})=>requestData('scope_club',{sport_id:sport,secret,room,act,payload})
function beat(){
 const panel=document.createElement('details')
 panel.className='xpBanner'
 panel.innerHTML='<summary>★ Beat Nick Torrey · Weekly challenge</summary><p>Pick any five players. Each week runs Tuesday at 6 AM Eastern through Monday’s games. Uses standard Our GM '+(fb?'full PPR':'points')+' scoring with default bonuses.</p>'+btn('thisN','This week')+btn('nextN','Prepare next week')+'<div id=nickBoard></div>'
 $('newL').parentNode.after(panel)
 let request=0
 async function load(next,list){
 const id=++request,root=$('nickBoard')
 root.textContent='Loading…'
 try{
 const x=await rpc('beat',{next,...list?{list}:{}});if(!poolData.length){const feed=await rpc('feed');poolData=feed.pool||[]}
 if(id!==request||!root.isConnected)return
 if(x.error){root.textContent=x.error;return}
 const total=players=>sum(players.flatMap(p=>(x.games?.[p]||[]).map(v=>sum(score(v,base(0))))))
 const show=players=>players.map(esc).join(' · ')+'<br>'+((x.locked&&x.games)?total(players)+' points':'')
 root.innerHTML='<h3>Week of '+esc(x.week)+'</h3><strong>'+(x.host?'Nick Torrey · '+show(x.host):'Waiting for Nick’s picks')+'</strong><p>'+(x.mine?'Your five · '+show(x.mine):x.locked?'No entry this week.':'Choose your five below.')+'</p>'+(x.mine&&x.host&&x.games?'Your margin · '+sum([total(x.mine),-total(x.host)])+' pts · provisional through reported games.':'')+(x.locked?' Entries locked.':integers(0,4).map(([i])=>'<label>Pick '+(i+1)+sel('np'+i,[['','Choose player'],...poolData.filter(([p])=>!p.endsWith(' QBs')).map(([p,pos])=>[p,p+' · '+pos])],x.mine?.[i])+'</label>').join('')+btn('saveN','Save five','accent'))
 on('saveN',()=>{const picks=integers(0,4).map(([i])=>$('np'+i).value);if(!picks.includes('')&&new Set(picks).size===5)load(next,picks);else warn('Choose five different players.')})
 }catch{root.textContent='Challenge unavailable. Try again.'}
 }
 panel.ontoggle=()=>{if(panel.open&&!request)load('no')};if(new URLSearchParams(location.search).has('beat')){panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}))}
 on('thisN',()=>load('no'));on('nextN',()=>load('yes'))
}
function social(a){
 const cfg=d.rules.config,b=d.brands?.[me]||{},v=document.createElement('details'),others=teamIds().filter(i=>i!==me).map(i=>[i,d.names[i-1]])
 const badge=i=>{const x=d.brands?.[i];return '<span style="border-bottom:3px solid '+esc(x?.color||'#79efe5')+'">'+(x?.logo?'<img class=xpBadge alt="" src="data:image/jpeg;base64,'+esc(x.logo)+'"> ':'')+team(i)+'</span>'}
 const votes=Object.values(d.poll?.votes||{})
 v.className='tile';a.before(v)
 v.innerHTML='<summary>Season '+(d.yr||1)+' · '+esc(cfg.format||'Classic')+' · Teams, chat & polls</summary><p>'+teamIds().map(badge).join(' · ')+'</p><label>Team color <input id=xcolor type=color value="'+esc(b.color||'#74eddc')+'"></label><label>Team logo <input type=file id=xlogo accept="image/jpeg,image/png,image/webp"></label><label>Rival '+sel('xrival',[[0,'None'],...others],b.rival)+'</label>'+btn('brand','Save team identity')+btn('archive','Hall of Fame & lifetime records')+'<div id=xhistory></div><h3>League poll</h3>'+(d.poll?esc(d.poll.question)+['Yes','No'].map(c=>btn('vote'+c,c+' · '+votes.filter(x=>x===c).length)).join(''):'')+(!d.poll||me===1?input('question','Yes or no question',110)+btn('poll','Start poll'):'')+'<h3>League chat</h3>'+input('chatText','Message',220)+btn('chat','Post')+(me===1?btn('clearChat','Clear chat'):'')+(d.chat||[]).map(x=>'<p><b>'+team(x.from)+'</b> · '+esc(x.text)+'</p>').join('')
 on('poll',()=>call('poll',{text:$('question').value}));on('chat',()=>call('chat',{text:$('chatText').value}));on('clearChat',()=>confirm('Clear league messages?')&&call('clearChat'))
 for(const choice of ['Yes','No'])on('vote'+choice,()=>call('vote',{choice}))
 on('brand',async()=>{
 let logo=b.logo||''
 try{const f=$('xlogo').files[0];if(f){const img=await createImageBitmap(f),c=document.createElement('canvas');c.width=c.height=112;c.getContext('2d').drawImage(img,0,0,112,112);img.close();logo=c.toDataURL('image/jpeg',.75).split(',')[1]}
 call('brand',{logo,color:$('xcolor').value,rival:+$('xrival').value})}catch{warn('Please choose a smaller JPEG or PNG.')}
 })
 on('archive',async()=>{
 const orig=d
 try{
 const res=await rpc('archive')
 if(orig!==d)return
 const records=Object.fromEntries(others.map(([i])=>[i,[0,0,0]]))
 let html=''
 for(const ss of [orig,...res.history]){
 d=ss
 if(d.stage==='final')html+='<p>🏆 Season '+(d.yr||1)+' · '+team(hall())+'</p>'
 d.past.forEach((r,j)=>results(r,j).forEach(([u,v,x,y])=>{if(me!==u&&me!==v)return;const opp=me===u?v:u;records[opp][x===y?2:(x>y)===(u===me)?0:1]++}))
 }
 d=orig
 $('xhistory').innerHTML=(html||'<p>No champions yet.</p>')+'Your lifetime W–L–T'+others.map(([i])=>'<div>'+(i===b.rival?'🔥 Rival · ':'')+team(i)+' · '+records[i].join('–')+'</div>').join('')
 }catch{warn('Could not load season history.')}finally{if(d!==orig&&v.isConnected)d=orig}
 })
}
function cycleUI(a,j){
 const c=d.rules.config
 const div=document.createElement('details');div.className='tile';a.append(div)
 const show=legs=>legs.map((x,i)=>team(x.team)+' sends '+esc(x.player)+(x.round?' + next year R'+Number(x.round):'')+' → '+team(legs[(i+1)%legs.length].team)).join('<br>')
 div.innerHTML='<summary>Multi-team trades & future picks</summary>'+(d.multiLog||[]).map(x=>'<p>Completed<br>'+show(x.legs)+'</p>').join('')
 if(c.trades==='Off'||j>=c.deadline||d.stage==='final')return
 div.insertAdjacentHTML('beforeend','<p>Each team sends one player to the next. The last sends to you. Include different future rounds for all teams or leave all blank. Everyone must sign.</p><label>Teams '+sel('numLeg',integers(2,d.size),Math.min(3,d.size))+'</label><div id=legs></div>'+btn('cycle','Propose exchange'))
 const ids=[me,...teamIds().filter(i=>i!==me)]
 const indexes=()=>ids.slice(0,+$('numLeg').value).map((_,i)=>i)
 function reset(){
 $('legs').innerHTML=indexes().map(i=>'<div class=tile>'+sel('leg'+i,(i?ids.slice(1):[me]).map(k=>[k,d.names[k-1]]),ids[i])+'<span id=own'+i+'></span>'+sel('round'+i,[[0,'No future pick'],...integers((c.keep||0)+1,c.rounds).map(([r])=>[r,'Round '+r])])+'</div>').join('')
 indexes().forEach(i=>{const el=$('leg'+i);el.onchange=()=>{$('own'+i).innerHTML=sel('asset'+i,rosterOf(+el.value).map(p=>[p,p]))};el.onchange()})
 }
 $('numLeg').onchange=reset;reset()
 on('cycle',()=>call('cycle',{legs:indexes().map(i=>({team:+$('leg'+i).value,player:$('asset'+i).value,round:+$('round'+i).value||null}))}))
 ;(d.cycles||[]).forEach((x,i)=>{
 if(!x.legs.some(l=>l.team===me)&&me!==1)return
 div.insertAdjacentHTML('beforeend','<p>'+show(x.legs)+'<br>Signed · '+x.signed.map(team).join(', ')+' · '+new Date(x.until).toLocaleString()+'</p>'+(!x.signed.includes(me)?btn('sign'+i,'Approve'):'')+btn('reject'+i,'Close proposal'))
 on('sign'+i,()=>call('sign',{id:x.id,decision:'accept'}));on('reject'+i,()=>call('sign',{id:x.id,decision:'decline'}))
 })
}
/* Each report is computed only from the existing authenticated, finalized history. */
let reportSelection=null;
function attachReportHistory(container,count){
 const engine=window.ScopeGMReports;
 if(!engine)return;
 const panel=document.createElement('details');panel.className='tile';panel.id='gmReportHistory';panel.open=count>0;
 panel.innerHTML='<summary>My GM report cards · finalized history</summary><p>Automatically available after each finalized '+period.toLowerCase()+'. Your report uses the league’s recorded scores and rules. It is private to this league view; downloads stay on this device.</p>';
 container.append(panel);
 if(!count){panel.insertAdjacentHTML('beforeend','<p>No finalized periods yet. The first report arrives after scoring is finalized.</p>');return}
 const reports=d.past.map((rec,j)=>{
  const cfg=d.rules.config,mode=d.rules.mode,isPlayoff=playoff(j),elimination=cfg.format==='Guillotine',label=period+' '+(j+1);
  try{
   const matches=elimination?[]:results(rec,j),participants=elimination?survivors(j).alive:[...new Set(matches.flatMap(x=>x.slice(0,2)))];
   const pointTotals=mode==='Points'?Object.fromEntries(participants.map(i=>[i,points(rec,i,j)])):{};
   const starterScores=mode==='Points'&&participants.includes(me)?activeFor(rec,me,j).map(name=>({name,score:sum(rawScore(rec,name,j))})):[];
   return {label,report:engine.periodReport({me,participants,scoring:mode,format:cfg.format,pointTotals,matches,medianEnabled:withMedian()&&!isPlayoff,eliminated:elimination&&survivors(j+1).dropped.includes(me)&&participants.includes(me),playoff:isPlayoff,starterScores})}
  }catch{return {label,report:{available:false,reason:'The finalized score breakdown is unavailable.'}}}
 });
 let prior=reportSelection&&reportSelection.room===room&&reportSelection.season===(d.yr||1)?reportSelection.index:reports.length-1;
 if(prior<0||prior>=reports.length)prior=reports.length-1;
 panel.insertAdjacentHTML('beforeend','<label>Finalized '+period.toLowerCase()+' '+sel('reportPeriod',reports.map((x,i)=>[i,x.label]).reverse(),prior)+'</label><div id="reportContents" role="status"></div><div class="flex">'+btn('pngF','Download report card')+btn('reportCSV','Download full report history (CSV)')+'</div>');
 const picked=() => reports[Number($('reportPeriod').value)];
 function draw(){
  const {label,report:r}=picked(),body=$('reportContents');
  $('pngF').disabled=!r.available;
  if(!r.available){body.textContent=r.reason;return}
  const outcome=r.format==='Guillotine'?(r.eliminated?'Eliminated this period':'Survived this period'):r.record.wins+'–'+r.record.losses+'–'+r.record.ties+' head-to-head';
  body.innerHTML='<div class="xpBanner"><strong>'+esc(label)+' · Grade '+esc(r.grade)+'</strong><p>#'+r.rank+(r.tied?' (tie)':'')+' of '+r.field+' participating teams · '+r.score+' '+esc(r.unit)+'</p><p>'+esc(outcome)+(r.medianResult?' · League median '+esc(r.medianResult)+' ('+r.median+')':'')+'</p></div>'+r.matches.map(x=>'<p>'+team(x.opponent)+' · '+x.score+' – '+x.against+'</p>').join('')+(r.starters.length?'<h3>Top scoring starters</h3>'+r.starters.map(x=>'<p>'+esc(x.name)+' · '+x.score+' pts</p>').join(''):'')+'<small>Grade reflects rank within the participating field, not a prediction. Category leagues compare average categories won per opponent; playoff ties follow your league’s separate tiebreaker rules.</small>';
 }
 $('reportPeriod').onchange=()=>{const idx=Number($('reportPeriod').value);reportSelection=idx===reports.length-1?null:{room,season:d.yr||1,index:idx};draw()};draw();
 on('pngF',()=>{
  const {label,report:r}=picked();if(!r.available)return;
  const lines=['OUR GM / '+sport,d.title,d.names[me-1],label+' · Grade '+r.grade,'#'+r.rank+' of '+r.field+(r.tied?' (tie)':'')+' · '+r.score+' '+r.unit,'THE FULL SCOPE · FINALIZED'];
  const pic=document.createElement('canvas');pic.width=1080;pic.height=720;const ctx=pic.getContext('2d');if(!ctx)return;
  const g=ctx.createLinearGradient(0,0,1080,720);g.addColorStop(0,'#073947');g.addColorStop(1,'#5d133e');ctx.fillStyle=g;ctx.fillRect(0,0,1080,720);
  lines.forEach((s,i)=>{ctx.fillStyle=i%3?'white':'#8ffff0';ctx.font='bold '+(i===2?68:48)+'px system-ui';ctx.fillText(String(s),60,100+i*105,958)});
  const a=document.createElement('a');a.download='Our-GM-'+sport+'-'+label.replace(/[^a-z0-9]+/gi,'-')+'.png';a.href=pic.toDataURL();a.click()
 });
 on('reportCSV',()=>{const a=document.createElement('a');a.download='Our-GM-'+sport+'-report-history.csv';a.href=URL.createObjectURL(new Blob([engine.historyCSV(reports)],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
}
const costOf=i=>sum(rosterOf(i).map(playerCost))
function hub(a,j,open){
 const c=d.rules.config,final=d.stage==='final',bb=c.format==='Best ball',mine=rosterOf(me),best=lineup(mine,c),ch=d.challenges?.[j],out=d.reserve?.[me]
 const v=document.createElement('div');a.prepend(v)
 const free=poolData.filter(row=>selectable(row,d.rules.config)).map(x=>x[0]).filter(p=>!d.picks.includes(p)&&!Object.values(d.reserve||{}).includes(p)&&!isOut(p)).sort((x,y)=>(values[y]?.v||0)-(values[x]?.v||0))
 const weak=[...mine].sort((a,b)=>estimate(a)-estimate(b))[0],fit=p=>(!c.budget||costOf(me)-playerCost(weak)+playerCost(p)<=c.budget)&&(!c.slots?.length||profile(p)[0]===profile(weak)[0])
 const add=free.find(p=>fit(p)&&estimate(p)>estimate(weak)),target=d.picks.filter(p=>!mine.includes(p)&&fit(p)&&estimate(p)>estimate(weak)).sort((p,q)=>estimate(p)-estimate(q))[0]
 v.innerHTML=(final?'<div class="xpBanner xpWin gmWin"><h2>🏆 '+esc(c.cup||'Full Scope Cup')+' · Season '+(d.yr||1)+' champion</h2>'+team(hall())+'</div>':'<details open><summary>Game center · '+esc(c.format||'Classic')+'</summary><div id=liveGMStats>'+gameCenter(j)+'</div></details>')+'<details class=tile><summary>Newsroom & power rankings</summary>'+awardsGM()+recaps()+'</details>'
 if(!bb&&!final){
 const protectedGM=!!d.protection?.[me]
 v.insertAdjacentHTML('beforeend','<details class=tile><summary>Injury protection · '+(protectedGM?'ON':'OFF')+'</summary><p>In the last ten minutes before lineup lock, replace starters reported out, inactive, suspended or on injured reserve with the highest-priced unflagged bench player at the same primary position. No waiver moves. Requires an injury feed checked within 24 hours.</p>'+btn('autoCover',protectedGM?'Turn off':'Enable for my team')+(d.lastCover?.[me]?'<p>Last replacement · '+esc(d.lastCover[me])+'</p>':'')+'</details>')
 on('autoCover',()=>call('protect',{enabled:protectedGM?'no':'yes'}))
 }
 const rankNow=teamIds().map(i=>({i,total:sum(rosterOf(i).map(estimate))})).sort((a,b)=>b.total-a.total)
 v.insertAdjacentHTML('beforeend','<details class=tile><summary>Roster grades & player tracker</summary><p>Relative roster depth using per-game estimates for the full current roster, including bench players. Grades change with roster moves.</p>'+rankNow.map(({i,total},n)=>'<p><strong>'+['A','B','C','D'][Math.floor(n*4/d.size)]+'</strong> · '+team(i)+' · '+total+'</p>').join('')+'<h3>My starters</h3>'+activeFor(d,me,j).map(p=>'<p>'+note(p)+' · '+(d.stats[p]?sum(rawScore(d,p,j))+' reported points':'Pending')+'</p>').join('')+'</details>')
 attachReportHistory(v,j);

 if(final){
 v.insertAdjacentHTML('beforeend',(c.keep?'<h3>Keep '+c.keep+' · '+Object.keys(d.keepers||{}).length+' confirmed</h3>'+mine.map((p,i)=>'<label><input type=checkbox id=kp'+i+' '+(d.keepers?.[me]?.includes(p)?'checked':'')+'>'+esc(p)+'</label>').join('')+btn('keepF','Confirm keepers'):'')+(me===1?btn('renew','Archive and begin next draft'):''))
 on('keepF',()=>call('keep',{list:mine.filter((p,i)=>$('kp'+i).checked)}));on('renew',()=>confirm('Archive this season and start the next draft?')&&call('renew'));return
 }
 v.insertAdjacentHTML('beforeend','<p>'+(c.budget?'Salary · '+costOf(me)+' / '+c.budget+' credits · ':'')+esc(c.slots?.join(' ')||'Utility starters')+'</p><details class=tile><summary>Assistant GM · lineup & moves</summary><p>Estimates blend your scoring averages with position averages and discount injury risk. Missing data counts as zero.</p>'+best.map(note).join('<br>')+'<p>'+(best.length<c.starters?'Missing required positions. ':'')+(add?'Waivers · consider '+note(add)+' for '+esc(weak)+'. ':'')+(target&&c.trades!=='Off'?'Trade target · '+note(target)+' from '+team(owner(d.picks.indexOf(target)))+'.':'')+'</p>'+(open&&!bb&&best.length===c.starters?btn('suggestF','Use suggested lineup'):'')+'</details>'+(ch?'<p>Bonus · '+esc(fields[ch[0]])+' ≥ '+ch[1]+' in a game · +'+ch[2]+' once per player</p>':''))
 on('suggestF',()=>call('line',{list:best}))
 if(me===1&&open&&d.rules.mode==='Points'){
 v.insertAdjacentHTML('beforeend','<details><summary>Commissioner · period bonus</summary>'+sel('metric',fields.map((p,i)=>[i,p]),ch?.[0])+'<label>Minimum <input id=xmark type=number value="'+(ch?.[1]||(fb?400:50))+'"></label><label>Bonus <input id=xbonus type=number value="'+(ch?.[2]??5)+'"></label>'+btn('challenge','Set bonus')+'</details>')
 on('challenge',()=>call('challenge',{stat:+$('metric').value,mark:+$('xmark').value,bonus:+$('xbonus').value}))
 }
 if(open&&c.ir==='yes'){
 v.insertAdjacentHTML('beforeend','<details><summary>Injured reserve · '+esc(out||'Open')+'</summary>'+ (out?'Release a player to bring back '+esc(out):'Choose an injury-listed player and an available replacement.')+sel('rdrop',mine.filter(p=>out||injury[p]).map(p=>[p,p]))+(out?'':sel('radd',free.map(p=>[p,p])))+btn('reserve','Confirm swap')+'</details>')
 on('reserve',()=>{if($('rdrop').value&&confirm('Confirm this reserve move?'))call('reserve',{drop:$('rdrop').value,player:out||$('radd').value})})
 }
}

function settings(cfg){
 return qbSelect('qbMode',cfg.qbMode||'Individual')+configPlus(cfg)+guide()+'<p>Automatic scoring gives unmatched and inactive starters zero after all reported games finish. Uncheck to review before finalizing.</p>'+Object.entries(optionsF).map(([k,v])=>'<label><input type=checkbox id=opt'+k+' '+(cfg[k]==='yes'?'checked':'')+'> '+v+'</label>').join('')+'<h3>League rules</h3><div class=grid2>'+Object.entries(configFields).map(([k,v])=>{
 const choices=k==='rounds'?integers(1,30).map(([v])=>+v):k==='trades'?['Off','Direct','Review']:k==='days'?(fb?[7]:[1,2,3]):null
 return '<label class=rowX>'+v+(choices?'<select id="cf'+k+'">'+choices.map(x=>'<option '+(cfg[k]===x?'selected':'')+'>'+x+'</option>').join('')+'</select>':'<input type=number min=0 id="cf'+k+'" value="'+Number(cfg[k])+'">')+'</label>'
 }).join('')+'</div><p>Up to '+(fb?18:180)+' matchups. Direct trades need both owners. Review adds commissioner approval. Pick clock expiry lets the commissioner select for the owner. All teams draft in join order, reversing each round. Set the first lock after the draft.</p>'
}
function configuration(){return Object.fromEntries([...Object.keys(optionsF).map(k=>[k,$('opt'+k).checked?'yes':'no']),...Object.keys(configFields).map(k=>[k,k==='trades'?$('cftrades').value:+$('cf'+k).value])])}
function rosterOf(i){return d.picks.filter((p,j)=>owner(j)===i)}
let board=[],values={}
function rankings(r){
 const data=window.scopeFeed?.[sport]||{}
 board=Object.entries(data).map(([name,[pos,gp,tot]])=>{
 const a=tot.map(x=>x/gp);if(fb)while(a.length<20)a.push(0)
 if(!fb&&r.stack)a[11]+=a[12]
 const vec=a.map((x,i)=>x*r.weights[i]);if(!fb&&r.tiers){vec[11]=0;vec[12]=0}
 vec.push(...extraValues(a.slice(0,fields.length),r).filter((_,i)=>r.custom[i].terms.length&&!r.custom[i].mark))
 if(r.mode==='Categories'&&r.config?.percentages==='yes')vec.push(a[8]?a[7]/a[8]:0,a[10]?a[9]/a[10]:0)
 return {name,pos,gp,vec,v:sum(vec)}
 })
 if(r.mode==='Categories'){
 for(let i=0;i<(board[0]?.vec.length||0);i++){
 if(i<(fb?20:13)&&!r.weights[i])continue
 const sorted=[...board].sort((a,b)=>a.vec[i]-b.vec[i])
 let j=0
 while(j<sorted.length){let k=j+1;while(k<sorted.length&&sorted[k].vec[i]===sorted[j].vec[i])k++
 for(let q=j;q<k;q++)sorted[q].vec[i]=100*(j+k-1)/2/(sorted.length-1)
 j=k}
 }
 board.forEach(p=>p.v=+(sum(p.vec)/(r.weights.slice(0,fb?15:13).filter(Boolean).length+(r.custom||[]).filter(c=>c.terms.length&&!c.mark).length+(r.config?.percentages==='yes'?2:0))||0).toFixed(2))
 }
 board.sort((a,b)=>b.v-a.v||b.gp-a.gp)
 values=Object.fromEntries(board.map((p,i)=>[p.name,{...p,rank:i+1}]))
}
function bonusNotes(rec,p){
 const r=d.rules,z=playerScore(rec,p),notes=[]
 ;(r.tiers||[]).forEach((t,i)=>{const x=z[fields.length+i];if(x)notes.push(tierName(t)+' · '+x+' pts')})
 ;(r.custom||[]).forEach((c,i)=>{const x=z[z.length-r.custom.length+i];notes.push(c.name+' · '+(r.mode==='Categories'?sum([x/c.weight]):sum([x])+' pts'))})
 return notes.length?'<br><small>'+notes.map(esc).join(' / ')+'</small>':''
}
const metric=()=>d?.rules?.mode==='Categories'?'category index':'pts/game'
function leaders(r,where,standalone=false){
 rankings(r)
 const el=document.createElement('details');el.open=standalone;el.className='tile'
 const pos=fb?['QB','RB','WR','TE']:['PG','SG','SF','PF','C']
 el.innerHTML='<summary>Player rankings · Top 20 by position</summary><div class=flex><select aria-label="Position" id="topPos">'+['Overall',...pos].map(x=>'<option>'+x+'</option>').join('')+'</select><input id="rankQ" aria-label="Player name" placeholder="Find a player" autocomplete=off></div><small>Our GM · '+(standalone?modes[0]:r.mode)+' · '+metric()+' · 2026 season totals updated '+esc(window.scopeFeed?.date||'unavailable')+' UTC. Rankings exclude per-game bonuses, manual categories and threshold formulas. Category index averages enabled stat percentiles. Small samples can move rankings.</small><div id="rankList"></div>'
 if(standalone)where.append(el);else $('actionF').before(el)
 function filter(){
 let list=board.filter(p=>($('topPos').value==='Overall'||p.pos.includes($('topPos').value))).map((p,i)=>({...p,num:i+1})).filter(p=>p.name.toLowerCase().includes($('rankQ').value.trim().toLowerCase())).slice(0,20)
 $('rankList').innerHTML=list.map(p=>'<div class=rowX>'+photo(p.name)+'<span><strong>'+p.num+'</strong> '+esc(p.name)+'<br><small>'+esc(p.pos.join('/'))+' · '+p.gp+' games'+(injury[p.name]?' · ⚠ '+esc(injury[p.name]):'')+(d?.picks?.includes(p.name)?' · '+team(owner(d.picks.indexOf(p.name))):'')+'</small></span><b>'+p.v.toFixed(2)+'</b></div>').join('')||'No matching players with statistics.'
 }
 $('topPos').onchange=filter;$('rankQ').oninput=filter;filter()
}
function gradeTrade(a,b,x,y){
 const val=p=>p.endsWith(' QBs')?estimate(p):values[p]?.v
 if([...x,...y].some(p=>val(p)==null))return {html:'Ungraded · missing player statistics.',gap:Infinity}
 const give=sum(x.map(val)),get=sum(y.map(val)),delta=+(get-give).toFixed(2),gap=Math.abs(delta),fair=gap<=Math.max(.5,.05*Math.max(Math.abs(give),Math.abs(get)))
 const verdict=fair?'Balanced':team(delta>0?a:b)+' wins · '+team(delta>0?b:a)+' loses'
 const rate=n=>fair?'B':n>0?'A':gap>Math.max(Math.abs(get),Math.abs(give))*.25?'D':'C'
 return {gap,fair,html:'<meter aria-label="Trade balance" min=0 max=100 value="'+Math.max(0,100-100*gap/Math.max(1,Math.abs(give),Math.abs(get)))+'"></meter> <strong>'+verdict+'</strong><br>'+team(a)+' · '+rate(delta)+' · '+(delta>0?'+':'')+delta+' '+metric()+'<br>'+team(b)+' · '+rate(-delta)+' · '+(delta<0?'+':'')+(-delta)+' '+metric()+'<br><small>Outgoing '+give+' · Incoming '+get+' · Balanced within 5% or 0.5. Based on per-game production, excluding bonuses, manual entries and injuries.</small>'}
}
function analyzer(){
 const b=+$('toF').value,x=$('giveF').value,y=$('getF').value
 const option=p=>'<option>'+esc(p)+'</option>'
 $('extraF').innerHTML='<div class=flex><label>Also send <select id=addA><option value="">None</option>'+rosterOf(me).filter(p=>p!==x).map(option).join('')+'</select></label><label>Also receive <select id=addB><option value="">None</option>'+rosterOf(b).filter(p=>p!==y).map(option).join('')+'</select></label></div>'
 function recalc(){
 const aa=$('addA').value,bb=$('addB').value
 $('sendF').disabled=!!aa!==!!bb
 if($('sendF').disabled){$('gradeF').textContent='Add one player on each side to balance roster size.';return}
 const v=gradeTrade(me,b,[x,aa].filter(Boolean),[y,bb].filter(Boolean))
 $('gradeF').innerHTML=v.html
 if(v.fair||!isFinite(v.gap))return
 let best=v
 for(const p of rosterOf(me))for(const q of rosterOf(b)){
 if(p===x||q===y)continue
 const z=gradeTrade(me,b,[x,p],[y,q])
 if(z.gap<best.gap)best={...z,p,q}
 }
 if(best.p){
 $('gradeF').insertAdjacentHTML('beforeend','<div class=tile><strong>'+(best.fair?'Fair package':'Closest improvement')+'</strong><br>Add '+esc(best.p)+' from '+team(me)+' and '+esc(best.q)+' from '+team(b)+' instead of any extras.<br>'+best.html+'<br>'+btn('applyFair','Preview this package')+'</div>')
 on('applyFair',()=>{$('addA').value=best.p;$('addB').value=best.q;recalc()})
 }else $('gradeF').insertAdjacentHTML('beforeend','<p>No closer two-for-two package with these main players. Try changing the main offer.</p>')
 }
 $('addA').onchange=$('addB').onchange=recalc;recalc()
}

function trades(a,j){
 const cfg=d.rules.config
 const div=document.createElement('div');a.append(div)
 div.innerHTML='<h3>Trade center · '+cfg.trades+'</h3>'+(d.deals||[]).map(v=>'<p>'+team(v.a)+' sent '+esc([v.give,v.addA].filter(Boolean).join(' + '))+' to '+team(v.b)+' for '+esc([v.get,v.addB].filter(Boolean).join(' + '))+' · effective matchup '+v.effective+'</p>').join('')
 if(cfg.trades==='Off'||j>=cfg.deadline||d.stage==='final'){div.insertAdjacentHTML('beforeend','Trading closed.');return}
 const options=i=>rosterOf(i).map(p=>'<option>'+esc(p)+'</option>').join('')
 div.insertAdjacentHTML('beforeend','<div class=tile>One-for-one or two-for-two trades after lineup lock take effect next matchup. Limit four open proposals per owner.<div class=flex><label>Send <select id=giveF>'+options(me)+'</select></label><label>To <select id=toF>'+d.names.map((n,i)=>i+1===me?'':'<option value="'+(i+1)+'">'+team(i+1)+'</option>').join('')+'</select></label><label>Receive <select id=getF></select></label>'+'</div><div id=extraF></div><div class=tile id=gradeF></div><div>'+btn('sendF','Propose trade')+'</div></div>')
 $('toF').onchange=()=>{$('getF').innerHTML=options(+$('toF').value);analyzer()};$('giveF').onchange=$('getF').onchange=analyzer;$('toF').onchange()
 on('sendF',()=>call('offer',{to:+$('toF').value,give:$('giveF').value,get:$('getF').value,addA:$('addA').value||null,addB:$('addB').value||null}))
 ;(d.offers||[]).filter(v=>Date.parse(v.until)>Date.now()&&(me===v.a||me===v.b||me===1&&v.status==='review')).forEach((v,i)=>{
 const review=v.status==='review',can=review?me===1:me===v.b
 div.insertAdjacentHTML('beforeend','<div class=tile>'+team(v.a)+' offers '+esc([v.give,v.addA].filter(Boolean).join(' + '))+' for '+team(v.b)+'’s '+esc([v.get,v.addB].filter(Boolean).join(' + '))+' · '+(review?'Commissioner review':'Awaiting owner')+' · Expires '+new Date(v.until).toLocaleString()+'<br>'+gradeTrade(v.a,v.b,[v.give,v.addA].filter(Boolean),[v.get,v.addB].filter(Boolean)).html+'<br>'+(can?btn('accept'+i,review?'Approve':'Accept'):'')+(can&&!review?btn('counter'+i,'Build counteroffer'):'')+btn('decline'+i,me===v.a?'Withdraw':'Decline')+'</div>')
 on('counter'+i,()=>{$('toF').value=v.a;$('toF').onchange();$('getF').value=v.give;$('giveF').value=v.get;analyzer();$('giveF').scrollIntoView({block:'center'});$('sendF').textContent='Send new offer · original stays open'})
 for(const decision of ['accept','decline'])on(decision+i,()=>call(review?'review':'respond',{id:v.id,decision}))
 })
}

function editor(edit){
 frame(edit?'Edit scoring':'Start a league',btn('cancelF','Back')+(edit?'':'<div class="tile flex">'+input('leagueTitle','League name',32)+input('teamTitle','Your team',24)+'<label>Teams <select id="sizeF">'+(fb?[2,4,6,8,10,12]:[4,6,8,10,12]).map(x=>'<option '+(x===10?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div>')+settings(edit?d.rules.config:defaults)+'<h3>Our GM scoring studio</h3><p>Start with a preset or build your own. You can edit the rules until the draft starts.</p><div class=flex>'+modes.map((v,i)=>btn('preset'+i,v)).join('')+'</div><div id="weights"></div>'+btn('createF',edit?'Save rules':'Create league','accent'))
 on('allVs',()=>{$('xpopponents').value=(edit?d.size:+$('sizeF').value)-1});on('dynasty',()=>{$('xpkeep').value=+$('cfrounds').value-1})
 on('cancelF',edit?render:lobby)
 const customList=()=>[...box.querySelectorAll('.customF')].map(row=>({
 name:row.querySelector('.catName').value.trim(),weight:+row.querySelector('.catValue').value,mark:+row.querySelector('.catMark').value,
 terms:[...row.querySelectorAll('.termF')].map(el=>[+el.querySelector('select').value,+el.querySelector('input').value])
 }))
 const rules=()=>{
 const cat=$('weights').dataset.mode==='Categories'
 const cfg={...configuration(),...xpRead()},custom=customList()
 if(cfg.format==='Guillotine'){cfg.duration=(edit?d.size:+$('sizeF').value)-1;cfg.playoffs='no';cfg.trades='Off';cfg.median='no'}
 if(['Tournament','Postseason'].includes(cfg.format))cfg.playoffs='yes'
 cfg.deadline=Math.min(cfg.deadline,cfg.duration)
 if(custom.some(c=>!c.terms.length))cfg.automatic='no'
 if(cat)cfg.median='no'
 return {config:cfg,mode:cat?'Categories':'Points',weights:read('weight',fields.length).concat(Array(labels.length-fields.length).fill(0)),thresholds:[300,100,100],stack:!!$('stack')?.checked,custom,...(cat?{}:{tiers:[...box.querySelectorAll('.tierF')].map(row=>[+row.querySelector('select').value,...[...row.querySelectorAll('input')].map(x=>+x.value)])})}
 }
 const selectStat=(names,i)=>'<select aria-label="Stat">'+names.map((v,k)=>'<option value="'+k+'" '+(k===i?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'
 function fill(r){
 const cat=r.mode==='Categories'
 $('weights').dataset.mode=r.mode
 $('weights').innerHTML='<h3>Our GM · '+r.mode+'</h3><p>'+(cat?'Positive means higher wins. Negative means lower wins. Zero turns off a category.':'Enter points per stat. Use negative numbers for penalties and zero to ignore a stat.')+'</p>'+nums(r.weights.slice(0,fields.length),fields,'weight')+
 (cat?'':'<div class=tile><h3>Game bonuses</h3><p>Choose a stat, minimum and award. Each level applies once per player per game.'+(fb?'':' Double-digit stats count points, rebounds, assists, steals and blocks at 10 or more. Set 4 for a quadruple-double.')+'</p><div id=tiersF></div>'+btn('addTier','+ Add bonus')+'<label><input id=stack type=checkbox '+(r.stack?'checked':'')+'> Stack all reached bonuses for each stat</label><small>Off awards only the highest threshold reached for each stat.</small></div>')+
 '<div class=tile><h3>Create your own categories</h3><p>Combine up to five stats or record your own number. A minimum of 0 uses the total. A positive minimum counts each game that reaches it.</p><div id=customRows></div><div class=flex>'+btn('formulaF','+ Formula')+btn('manualF','+ Manual stat')+btn('exampleF',fb?'+ Example · Total yards':'+ Example · Stocks')+'</div><p id=manualNote></p></div>'+
 '<div class=tile><h3>Test your scoring</h3><strong id=previewF></strong><div id=breakF></div><details><summary>Edit sample game</summary>'+nums(fb?[400,2,0,20,0,0,0,0,0,0,25,35,4,0,0,0,0,0,0,0]:[25,10,10,10,1,3,3,9,18,4,5],fields,'sample')+'<div id=sampleExtra></div></details></div>'
 function tier([i,n,value]){
 if(box.querySelectorAll('.tierF').length>=24)return warn('Maximum 24 bonuses.')
 const row=document.createElement('div');row.className='tierF flex'
 row.innerHTML=selectStat(extraStats,i)+'<label>Minimum <input type=number min=1 max=9999 value="'+n+'"></label><label>Points <input type=number step=any value="'+value+'"></label><button>Remove</button><small></small>'
 row.querySelector('button').onclick=()=>{row.remove();preview()}
 $('tiersF').append(row)
 }
 function custom(c){
 if(box.querySelectorAll('.customF').length>=12)return warn('Maximum 12 custom categories.')
 const row=document.createElement('div');row.className='tile customF'
 row.innerHTML='<label>Category name <input class=catName maxlength=36 placeholder="Name this stat" value="'+esc(c.name)+'"></label><div class=terms></div>'+(c.terms.length?'<button class=addTerm>+ Add stat</button>':'<small>Manual · enter one total per starter per matchup.</small>')+'<div class=flex><label>Minimum <input class=catMark type=number min=0 step=any value="'+c.mark+'"></label><label>'+(cat?'Direction (+1 or −1)':'Points')+' <input class=catValue type=number step=any value="'+c.weight+'"></label><button class=remove>Remove category</button></div>'
 function term([i,f]){
 const terms=row.querySelector('.terms')
 if(terms.children.length>=5)return
 const line=document.createElement('div');line.className='termF flex'
 line.innerHTML=selectStat(fields,i)+'<label>× <input aria-label="Multiplier" type=number step=any value="'+f+'"></label><button>Remove stat</button>'
 line.querySelector('button').onclick=()=>{if(terms.children.length>1){line.remove();preview()}else warn('A formula needs one stat. Remove the category to start over.')}
 terms.append(line)
 }
 c.terms.forEach(term)
 if(c.terms.length)row.querySelector('.addTerm').onclick=()=>{term([0,1]);preview()}
 row.querySelector('.remove').onclick=()=>{row.remove();preview()}
 $('customRows').append(row)
 }
 if(!cat){
 const tiers=r.tiers||[...(fb?[]:[[11,2,r.weights[11]],[11,3,r.weights[12]]]),...r.thresholds.map((n,j)=>[(fb?[0,3,6]:[0,1,2])[j],n,r.weights[labels.length-3+j]])].filter(t=>t[2])
 tiers.forEach(tier)
 on('addTier',()=>{tier(fb?[0,500,10]:[0,50,5]);preview()})
 }
 ;(r.custom||[]).forEach(custom)
 on('formulaF',()=>{custom({name:'',mark:0,weight:1,terms:[[0,1]]});preview()})
 on('manualF',()=>{custom({name:'',mark:0,weight:1,terms:[]});preview()})
 on('exampleF',()=>{custom({name:fb?'Total yards':'Stocks',mark:fb?150:0,weight:fb?3:1,terms:[[3,1],[fb?6:4,1]]});preview()})
 if(fb){
 $('weights').insertAdjacentHTML('beforeend','<details><summary>Set yards per point</summary><small>Each entry updates the per-yard weight above.</small>'+nums([25,10,10],milestones,'yards')+'</details>')
 ;[0,3,6].forEach((k,i)=>{const y=$('yards'+i),w=$('weight'+k);y.value=w.value>0?1/w.value:'';y.oninput=()=>{w.value=y.value>0?1/y.value:0};w.oninput=()=>{y.value=w.value>0?1/w.value:''}})
 }
 function preview(){
 const x=rules(),names=namesFor(x)
 const manualNames=names.slice(fields.length)
 if($('sampleExtra').dataset.names!==JSON.stringify(manualNames)){
 $('sampleExtra').dataset.names=JSON.stringify(manualNames)
 $('sampleExtra').innerHTML=nums(manualNames.map(()=>0),manualNames,'customTest')
 }
 const statline=read('sample',fields.length).concat(read('customTest',manualNames.length)),a=score(statline,x)
 $('manualNote').textContent=manualNames.length?'Manual categories require commissioner review. Automatic finalization is off.':''
 if(manualNames.length)$('optautomatic').checked=false
 $('optautomatic').disabled=!!manualNames.length
 const tiers=x.tiers||[]
 box.querySelectorAll('.tierF small').forEach((e,i)=>e.textContent=tierName(tiers[i]))
 $('previewF').textContent=cat?(x.weights.filter(Boolean).length+x.custom.length+(x.config.percentages==='yes'?2:0))+' active categories':'Sample player · '+sum(a)+' pts'
 const lines=cat?[]:['Base stats · '+sum(a.slice(0,fields.length))+' pts',...tiers.flatMap((t,i)=>a[fields.length+i]?[tierName(t)+' · '+t[2]+' pts']:[])]
 x.custom.forEach((c,i)=>lines.push((c.name||'Untitled')+' · '+(cat?Math.round(a[a.length-x.custom.length+i]/(c.weight||1)*100)/100:sum([a[a.length-x.custom.length+i]])+' pts')))
 $('breakF').innerHTML=lines.map(t=>'<p>'+esc(t)+'</p>').join('')
 }
 $('weights').oninput=preview
 if($('optpercentages'))$('optpercentages').onchange=preview
 preview()
 }
 modes.forEach((v,i)=>on('preset'+i,()=>{if(!confirm('Replace stat weights and bonus tiers? Your named categories will stay.'))return;const next=base(i);next.custom=customList();fill(next)}));fill(edit?d.rules:base(0))
 $('cfduration').onchange=()=>{$('cfdeadline').value=Math.min(+$('cfdeadline').value,+$('cfduration').value)};on('createF',()=>{
 const x=rules()
 const err=xpValidate(x.config,x.mode,edit?d.size:+$('sizeF').value);if(err)return warn(err)
 if(x.custom.some(c=>!c.name||!c.weight||c.mark<0||c.terms.some(t=>!t[1])))return warn('Give each category a name, nonzero weight and valid formula.')
 if(new Set(x.custom.map(c=>c.name.toLowerCase())).size!==x.custom.length)return warn('Category names must be unique.')
 if(x.tiers?.some(([i,n,w])=>!Number.isInteger(n)||n<1||!w||(!fb&&i===11&&(n<2||n>5))))return warn('Set each tier to a whole positive minimum and nonzero award. Double-digit counts range from 2 to 5.')
 if(x.tiers&&new Set(x.tiers.map(([i,n])=>i+'-'+n)).size!==x.tiers.length)return warn('Use different minimums for the same stat.')
 call(edit?'rules':'new',{rules:rules(),...edit?{}:{name:$('teamTitle').value,title:$('leagueTitle').value,cap:+$('sizeF').value}},edit?room:'')})
}
function owner(i){if(d.stage==='draft'&&d.draftOrder?.[i])return d.draftOrder[i];return Math.floor(i/d.size)%2?d.size-i%d.size:i%d.size+1}
function team(i){return esc(d.names[i-1])}
let activityExpanded=false,activityKind='All',activityRoom=''
function drawActivity(state){
 const card=$('leagueEvents')
 if(!card)return
 const events=state.activity||[],show=events.filter(x=>activityKind==='All'||x.kind===activityKind)
 const list=card.querySelector('.historyItems')
 list.innerHTML=show.map(e=>'<p style="border-top:1px solid #2a4259;padding-top:10px"><small style="color:#89f9e3">'+esc(e.kind)+' · '+esc(new Date(e.at).toLocaleString())+'</small><br>'+esc(e.text)+'</p>').join('')||'<p>No activity for this filter yet.</p>'
 card.querySelector('summary').textContent='League activity · '+events.length+' recent'
}
function activityPanel(a){
 if(activityRoom!==room){activityExpanded=false;activityKind='All';activityRoom=room}
 const card=document.createElement('details')
 card.id='leagueEvents';card.className='tile';card.open=activityExpanded
 card.innerHTML='<summary>League activity</summary><label>Filter '+sel('eventType',['All','League','Draft','Trade','Waivers','Poll','Results'].map(x=>[x,x]),activityKind)+'</label><small>Last 50 updates · refreshes while visible</small><div class=historyItems style="max-height:335px;overflow:auto"></div>'
 a.before(card);drawActivity(d)
 card.ontoggle=()=>{if(card.isConnected)activityExpanded=card.open}
 const filter=$('eventType')
 filter.oninput=e=>e.stopPropagation()
 filter.onchange=()=>{activityKind=filter.value;drawActivity(d)}
}

function render(){
 const cfg=d.rules.config,r=d.rules,cat=r.mode==='Categories'
 frame(d.title,'<div class=flex>'+btn('backF','My leagues')+' '+btn('reloadF','Refresh')+' '+btn('copyF','Copy invite code')+(me===1?' '+btn('deleteActionGM','Delete league','dangerGM'):'')+'</div><p id=gmRole>'+ (me===1?'Commissioner · this manager key controls the league.':me>1?'Team manager · only the commissioner (first team, marked ★) can delete this league.':'Guest · if you created this league, restore your private manager key under My leagues.')+'</p><strong>'+room+' · '+d.stage.toUpperCase()+'</strong><p>'+d.names.map((x,i)=>team(i+1)+(i===0?' ★':'')+(me===i+1?' (you)':'')).join(' · ')+'</p><details><summary>'+period+' matchups · '+r.mode+' · View rules</summary><p>'+Object.entries({...configFields,...optionsF}).map(([k,v])=>v+' = '+esc(cfg[k]|| (cfg[k]===0?0:'no'))).join('<br>')+'<br>Starting slots · '+esc(cfg.slots?.join(' ')||'Utility')+'. Opponents · '+(cfg.opponents||1)+'. Salary cap · '+(cfg.budget||'off')+'. Waiver budget · '+(cfg.faab||'rolling')+'. Keepers · '+(cfg.keep||0)+'.  Trades exchange one or two players per side. Review requires commissioner approval. The commissioner can pick for a team once its timer expires. Limits of four pending offers per team and 200 completed trades per season. Our GM scoring with commissioner overrides. Round robin with ties. '+(fb?'Weekly':'Recurring')+' locks follow Eastern time. Star denotes commissioner. Rules freeze at draft start.</p>'+labels.map((x,i)=>r.weights[i]?esc(x)+' '+(cat?r.weights[i]>0?'↑':'↓':r.weights[i]):'').filter(Boolean).join(' · ')+summaryRules(r)+'</p></details><div id="actionF"></div>')
 box.style.setProperty('--gmTint',/^#[a-f0-9]{6}$/i.test(d.brands?.[me]?.color)?d.brands[me].color:'var(--accent,#82efdf)')
 box.style.borderTop='4px solid var(--gmTint)'
 on('backF',lobby);on('reloadF',()=>call('view'));on('copyF',()=>copy(room))
 const a=$('actionF');leaders(r,box)
 if(!me){a.innerHTML=d.stage==='lobby'?input('nameF','Team name',24)+btn('joinF','Join league','accent'):'Draft already started.';on('joinF',()=>call('join',{name:$('nameF').value}));return}
 activityPanel(a);social(a);manageGM(a)
 if(d.stage==='lobby'){
 a.innerHTML='<p>'+d.names.length+' of '+d.size+' teams joined · '+cfg.rounds+' rounds · '+(cfg.rounds*d.size)+' picks'+(fb?' · '+(cfg.qbMode||'Individual')+' QBs':'')+'. GM can fill the last open spot and draft automatically. Share your invite code. Refresh to see new teams. Draft order follows join order.</p>'+(me===1?btn('editF','Edit rules & rounds')+(d.bot?btn('unGM','Remove GM'):d.names.length===d.size-1?btn('addGM','Fill last spot with GM'):'')+(d.size===d.names.length?btn('draftF','Begin snake draft','accent'):''):'')
 on('addGM',()=>call('gm'));on('unGM',()=>call('ungm'));on('editF',()=>editor(true));on('draftF',()=>{if(confirm('Lock scoring and begin the draft?'))call('draft')});return
 }
 if(d.stage==='draft'){
 const i=d.picks.length,until=Date.parse(d.tick)+cfg.clock*60000,can=owner(i)===me||me===1&&cfg.clock>0&&Date.now()>=until
 a.innerHTML='<h3 class=xpWin>Round '+(1+Math.floor(i/d.size))+' / '+cfg.rounds+' · Pick '+(i+1)+' / '+d.size*cfg.rounds+' · '+team(owner(i))+' on the clock</h3>'+esc(cfg.slots?.join(' ')||'Utility')+(cfg.budget?' · '+costOf(owner(i))+' / '+cfg.budget+' credits':'')+(cfg.clock?'Timer ends '+new Date(until).toLocaleString()+' · Refresh for commissioner override.<br>':'')+'<fieldset id="liveStock" aria-label="Available draft players"></fieldset><h3>Draft log</h3>'+d.picks.map((p,j)=>'<div>'+(j+1)+'. '+team(owner(j))+' · '+esc(p)+'</div>').reverse().join('')
 a.insertAdjacentHTML('afterbegin','<div id=timeGM></div>');reminder();if(owner(i)===me)ring()
 browseDraft($('liveStock'),stockFor(cfg,d.picks),can?x=>{if(confirm('Draft '+x.name+'?'))call('pick',{turn:i,player:x.name})}:null);return
 }
 season(a);jumpGM()
}
function pairs(n,round){
 const a=Array.from({length:n},(_,i)=>i+1)
 for(let i=0;i<round%(n-1);i++)a.splice(1,0,a.pop())
 return a.slice(0,n/2).map((v,i)=>[v,a[n-1-i]])
}
function results(rec,j){
 const a=Object.fromEntries(Object.entries(rec.active).map(([i,list])=>[i,activeFor(rec,+i,j).map(p=>rawScore(rec,p,j)).reduce((a,b)=>a.map((x,k)=>x+b[k]))]))
 if(!fb&&d.rules.mode==='Categories'&&d.rules.config.percentages==='yes')for(const [i,list] of Object.entries(rec.active)){
 const total=n=>list.reduce((v,p)=>v+(rec.stats[p]?.[n]||0),0)
 a[i].push(total(8)?total(7)/total(8):0,total(10)?total(9)/total(10):0)
 }
 return matchups(j).map(([u,v])=>{const count=(x,y)=>d.rules.mode==='Points'?sum(a[x]):a[x].filter((z,i)=>z>a[y][i]+1e-8).length
 return [u,v,count(u,v),count(v,u)]})
}
function season(a){
 const cfg=d.rules.config,j=d.past.length,open=d.stage==='ready'||Date.parse(d.lock)>Date.now()&&d.stage==='season',mine=d.picks.filter((p,i)=>owner(i)===me)
 const record=d.names.map((_,i)=>({i:i+1,w:0,l:0,t:0,total:0}))
 function rows(rec,n,past){
 const res=results(rec,n),mid=median(res)
 if(past&&!playoff(n)&&withMedian())for(const [u,v,x,y] of res)for(const [i,p] of [[u,x],[v,y]])record[i-1][p>mid?'w':p<mid?'l':'t']++
 return (withMedian()&&!playoff(n)?'<small>League median · '+(+mid.toFixed(3))+'</small>':'')+res.map(([u,v,x,y])=>{if(past&&!playoff(n)){record[u-1].total+=x;record[v-1].total+=y;record[u-1][x>y?'w':x<y?'l':'t']++;record[v-1][x<y?'w':x>y?'l':'t']++}
 return '<p>'+team(u)+' <strong>'+x+' – '+y+'</strong> '+team(v)+'</p>'}).join('')
 }
 const history=d.past.map((rec,n)=>'<details><summary>'+period+' '+(n+1)+'</summary>'+rows(rec,n,true)+'</details>').reverse().join('')
 const next=d.stage==='final'?'Season complete':'<h3>'+period+' '+(j+1)+(d.lock?' · Lock '+new Date(d.lock).toLocaleString():'')+'</h3>'+rows(d,j,false)
 a.innerHTML='<div class=tile>'+next+'</div><details><summary>Opponent schedule</summary>'+Array.from({length:cfg.duration},(_,n)=>playoff(n)?(n===cfg.duration-2?'Semifinals':'Championship'):period+' '+(n+1)+' · '+(cfg.format==='Guillotine'?'Elimination':vs(d.size,n).filter(pair=>pair.includes(me)).map(pair=>team(pair.find(x=>x!==me))).join(', '))).join('<br>')+'</details>'+(cfg.format==='Guillotine'?'':'<h3>Standings · W–L–T</h3>'+power(j).map(z=>team(z.i)+' · '+z.w+'–'+z.l+'–'+z.t).join('<br>'))+'<h3>'+(cfg.format==='Best ball'?'Best ball · top ':'My starters · choose ')+cfg.starters+'</h3>'+mine.map((p,i)=>'<div><label><input type=checkbox '+(d.active[me].includes(p)?'checked ':'')+(open&&cfg.format!=='Best ball'?'':'disabled ')+'id="start'+i+'"> '+note(p)+'</label></div>').join('')+(cfg.format==='Best ball'?'Automatic selection':open?btn('lineF','Save starters','accent'):'Lineups locked')+'<div id="adminF"></div><h3>Results</h3>'+history
 on('lineF',()=>call('line',{list:mine.filter((_,i)=>$('start'+i).checked)}))
 extras(a);hub(a,j,open);cycleUI(a,j)
 if(cfg.playoffs==='yes'){
 const cut=cfg.duration-2
 const stage=n=>matchups(n).map(([u,v])=>team(u)+' vs '+team(v)).join(' · ')||'Pending'
 const final=d.past[cut+1]?results(d.past[cut+1],cut+1)[0]:null
 a.insertAdjacentHTML('afterbegin','<div class=tile><h3>Playoff bracket</h3>'+(j<cut?'Projected seeds':'Seeds')+' · '+bracket().slice(0,4).map(team).join(' / ')+'<p>Semifinals · '+stage(cut)+'</p><p>Final · '+stage(cut+1)+'</p>'+(final?'<strong>Champion · '+team(final[2]>=final[3]?final[0]:final[1])+'</strong>':'')+'<small>Higher seed wins playoff ties. Regular season standings freeze at the semifinals.</small></div>')
 }
 if(d.hold)a.insertAdjacentHTML('afterbegin','<p role=status>'+esc(d.hold)+'</p>')
 trades(a,j);const admin=$('adminF')
 if(me===1&&d.stage==='ready'){
 admin.innerHTML='<h3>First lineup lock</h3>Choose a time before the first game in your local time zone. Each matchup advances by '+cfg.days+' day(s) on the same Eastern clock. Close each period before the next lock.<br><input type=datetime-local id="lockF">'+btn('goF','Start season')
 on('goF',()=>{if($('lockF').value&&confirm('Start with this lock time?'))call('start',{lock:new Date($('lockF').value).toISOString()})})
 }
 if(d.stage!=='season')return
 const players=Object.values(d.active).flat()
 admin.innerHTML='<h3>Starter scores</h3>'+Object.entries(d.active).map(([k,list])=>'<details><summary>'+team(k)+'</summary>'+list.map(p=>'<div>'+esc(p)+(injury[p]?' · '+esc(injury[p]):'')+' · '+(d.stats[p]?d.rules.mode==='Points'?sum(playerScore(d,p)): 'Recorded':'Pending')+(d.stats[p]?'<br><small>'+namesFor(d.rules).map((x,i)=>esc(x)+' '+(d.stats[p][i]??'Pending')).join(' · ')+'</small>'+bonusNotes(d,p):'')+'</div>').join('')+'</details>').join('')
 if(me!==1||open)return
 admin.insertAdjacentHTML('beforeend','<h3>Commissioner · box scores</h3><p>Saving an override replaces the game feed for this player. A manual line counts as one combined game for bonuses.</p><select id="playerF">'+players.map((p,i)=>'<option value="'+i+'" '+(d.stats[p]?'':'')+'>'+(d.stats[p]?'✓ ':'')+esc(p)+'</option>').join('')+'</select><div id="boxF"></div>'+btn('submitF','Record stats','accent')+' '+btn('endF','Finalize '+period))
 const player=()=>players[+$('playerF').value]
 function draw(){$('boxF').innerHTML=nums(namesFor(d.rules).map((_,i)=>d.stats[player()]?.[i]??0),namesFor(d.rules),'lineStat')}
 $('playerF').value=Math.max(0,players.findIndex(p=>!d.stats[p]||d.stats[p].length<namesFor(d.rules).length));$('playerF').onchange=draw;draw()
 on('submitF',()=>call('box',{round:j,player:player(),line:read('lineStat',namesFor(d.rules).length)}))
 on('endF',()=>{if(confirm('Finalize these results permanently?'))call('finish',{round:j})})
}
on('fantasyOpen',async()=>{
 draftFilter={pos:'All',q:''};box.showModal()
 try{init();lobby()}catch{warn('Allow browser storage to manage your league.');return}
 const ticket=++loadId
 const resume=sessionStorage.getItem('scopeLaunch'+sport)
 if(resume)sessionStorage.removeItem('scopeLaunch'+sport)
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act:'feed',room:'',payload:{}})
 if(ticket!==loadId)return
 if(out.pool?.some(r=>r[3]))poolData=out.pool;meta=Object.fromEntries(poolData.map(([p,x,y])=>[p,[x,y]]));injury=out.health||{};checked=out.checked
 if(out.updated&&out.totals){
 const live={}
 for(const [name,[positions,code]] of Object.entries(ids[sport])){
 const row=out.totals[code]
 if(row?.[0]>0&&row[1]?.length===(fb?15:13))live[name]=[positions,...row]
 }
 if(Object.keys(live).length>300){
 window.scopeFeed??={}
 window.scopeFeed[sport]=live
 window.scopeFeed.date=out.updated.slice(0,10)
 if(!d&&$('topPos')&&!dirty&&!$('invite')?.value&&!box.querySelector('.xpBanner[open]')){rankings(base(0));$('topPos').onchange()}
 }
 }
 }catch{if(!d)warn('Live injury reports unavailable. Check your connection.')}
 if(resume&&ticket===loadId&&box.open&&!d&&!dirty&&$('newL'))call('view',{},resume)
})
let dirty=false
box.addEventListener('input',()=>dirty=true)
box.addEventListener('close',()=>{d=null;dirty=false;loadId++})
// Returning to a foreground tab should not wait for the next 12-second tick.
let refreshingLeague=false
async function refreshOpenLeague(){
 if(refreshingLeague||!box.open||!d||document.hidden||busy||!me||!['ready','season','draft','lobby','final'].includes(d.stage))return
 refreshingLeague=true
 const was=d,oldRoom=room,oldSecret=secret
 const stillOpen=()=>d===was&&box.open&&!busy&&room===oldRoom&&secret===oldSecret
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act:'view',room:oldRoom,payload:{}})
 if(!stillOpen())return
 if(out.missing===true){forgetLeague(oldRoom);lobby();warn('This league was deleted and is no longer available.');return}
 if(out.data&&!out.me){lobby();warn('Manager access changed.');return}
 if(!out.data||!out.me)return
 // Preserve deletion confirmation through background draft/season updates;
 // still honor confirmed removal, changes in role, room, or title immediately.
 if($('deletePanelGM')?.open){
  if(out.data.room!==oldRoom){render();warn('The refreshed room did not match this league. Reopen it before retrying.');return}
  if(out.me!==1||out.data.title!==was.title){d=out.data;me=out.me;render();warn('League identity or commissioner access changed. Review the refreshed league.');return}
  if(JSON.stringify(out.data)!==JSON.stringify(was)){const message=$('fmsg');if(message&&!message.textContent)message.textContent='The league updated. Your deletion confirmation has been preserved. Refresh to show other changes.';const button=$('reloadF');if(button)button.textContent='Refresh · update available'}
  return
 }
 if($('fmsg')?.textContent==='Live refresh unavailable. Use Refresh to retry.')$('fmsg').textContent=''
 if(dirty&&d.stage!=='draft'){
  // Never discard a manager's unfinished lineup, chat or league-form input
  // when another session advances the league. Surface the update instead.
  const next=out.data
  const changed=out.me!==me||next.stage!==d.stage||next.past?.length!==d.past?.length||next.lock!==d.lock||JSON.stringify(next.names)!==JSON.stringify(d.names)||JSON.stringify(next.picks)!==JSON.stringify(d.picks)
  if(changed){
   const message=$('fmsg'),refresh=$('reloadF')
   if(message&&!message.textContent)message.textContent='The league changed on another device. Refresh when ready; your current input has not been replaced.'
   if(refresh)refresh.textContent='Refresh · update available'
  }
  if(d.stage==='season'&&next.past?.length===d.past?.length&&JSON.stringify(next.stats)!==JSON.stringify(d.stats)&&$('liveGMStats')){const prior=d;try{d=next;$('liveGMStats').innerHTML=gameCenter(d.past.length)}finally{d=prior}}
  d.activity=next.activity;drawActivity(d);return
 }
 if(JSON.stringify(out.data)===JSON.stringify(d))return
 const y=box.scrollTop;d=out.data;me=out.me;render();box.scrollTop=y
 }catch{
  if(stillOpen()&&$('fmsg')&&!$('fmsg').textContent)$('fmsg').textContent='Live refresh unavailable. Use Refresh to retry.'
 }finally{refreshingLeague=false}
}
setInterval(refreshOpenLeague,12000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOpenLeague()})
window.addEventListener('pageshow',event=>{if(event.persisted)refreshOpenLeague()})
if(new URLSearchParams(location.search).get("fantasy")==="1")$("fantasyOpen").click()
})()
