(()=>{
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
#fantasyRoom button:disabled{opacity:.45}
#fantasyRoom label{display:block;margin:6px 0}
#fantasyRoom :is(h2,h3){color:white;font:bold 22px/1.2 system-ui;margin:14px 0}
#fantasyRoom .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(305px,100%),1fr));gap:12px}
#fantasyRoom input[type=number]{width:92px}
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
async function call(act,payload={},id=room){
 if(busy)return
 busy=true;warn('Connecting…')
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act,room:id,payload})
 if(out.error)return warn(out.error)
 me=out.me;d=out.data;room=d.room
 if(me)localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)||'{}'),[room]:d.title}))
 render()
 }catch(e){console.error(e);warn('Could not load this league. Check your connection and refresh.')}finally{busy=false}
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
 const {rooms,manager}=await rpc('directory');if(!dir.isConnected)return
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
function mockDraft(){
 frame('Mock draft · '+sport,btn('exitMock','Back')+'<p>Practice an eight-round snake draft against simulated managers. Picks stay on this device for this session.</p><label>Teams '+sel('mockN',[[4,4],[6,6],[8,8],[10,10],[12,12]],8)+'</label><label>Draft seat '+sel('mockSeat',integers(1,8),1)+'</label>'+btn('mockStart','Begin practice')+'<div id=simGM></div>')
 on('exitMock',lobby);$('mockN').onchange=()=>{$('mockSeat').innerHTML=integers(1,+$('mockN').value).map(([i])=>'<option>'+i+'</option>').join('')}
 on('mockStart',()=>{
 const n=+$('mockN').value,seat=+$('mockSeat').value,stock=[...board],picks=[],own=[],dest=$('simGM')
 if(stock.length<8*n)return warn('Wait for rankings to load and try again.')
 const turn=()=>Math.floor(picks.length/n)%2?n-picks.length%n:1+picks.length%n
 function take(x){if(turn()===seat)own.push(x);picks.push('Team '+turn()+' · '+esc(x.name));stock.splice(stock.indexOf(x),1)}
 function step(){
 while(picks.length<8*n&&turn()!==seat)take(stock[Math.floor(Math.random()*3)])
 dest.innerHTML='<h3>Your team · '+own.map(x=>esc(x.name)).join(' / ')+'</h3>'+(own.length===8?'<strong>Draft complete · '+sum(own.map(x=>x.v))+' combined average points per game</strong>':'<p>Pick '+(picks.length+1)+'</p><input id=mockFilter placeholder="Filter name or position"><div id=mockPool></div>')+'<details><summary>Draft log</summary>'+picks.join('<br>')+'</details>'
 if(own.length===8)return
 function filter(){
 const matches=stock.filter(x=>(x.name+' '+x.pos).toLowerCase().includes($('mockFilter').value.toLowerCase())).slice(0,16)
 $('mockPool').innerHTML=matches.map((x,i)=>'<div class=rowX>'+photo(x.name)+esc(x.name)+' · '+esc(x.pos)+' · '+x.v+btn('mp'+i,'Pick')+'</div>').join('')
 matches.forEach((x,i)=>on('mp'+i,()=>{take(x);step()}))
 }
 $('mockFilter').oninput=filter;filter()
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
 v.innerHTML='<div id=gmAlerts role=status></div>'+(d.notice?'<p class=gmNote>Commissioner · '+esc(d.notice)+'</p>':'')+'<details class=tile><summary>Alerts & draft sound</summary><p>While this room is open, get reminders for draft turns, injuries, incoming trades and the final hour before lock. Enable desktop notifications when supported.</p>'+btn('alertsGM',localStorage.gmAlert==='yes'?'Disable alerts':'Enable alerts')+btn('soundGM',localStorage.gmSound==='yes'?'Mute chime':'Test & enable chime')+'</details>'+tools
 on('alertsGM',async()=>{localStorage.gmAlert=localStorage.gmAlert==='yes'?'no':'yes';if(localStorage.gmAlert==='yes'&&'Notification' in window)try{await Notification.requestPermission()}catch{}render()})
 on('soundGM',()=>{localStorage.gmSound=localStorage.gmSound==='yes'?'no':'yes';if(localStorage.gmSound==='yes'){audioGM??=new AudioContext();audioGM.resume();ring()}render()})
 on('publishGM',()=>call('publish',{listed:d.listed?'no':'yes'}));on('announceGM',()=>call('announce',{text:$('noticeGM').value}))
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
 d=null;me=0;room=''
 const saved=Object.entries(JSON.parse(localStorage.getItem(key)||'{}'))
 frame('Our GM · Fantasy '+(fb?'Football':'Basketball'),'<p>'+(fb?'Weekly head-to-head · 2–12 teams · up to 18 weeks':'New opponent every day · 4–12 teams · daily by default')+'</p><p>Snake draft · customizable flex rosters, scoring and trade rules. Game stats with commissioner corrections and optional automatic finalization. No entry fee.</p><div class=tile>'+btn('newL','Create a league','accent')+' <strong>or</strong> '+input('invite','Invite code',16)+' '+btn('look','View league')+'</div>'+saved.map(([k,v])=>btn('r'+k,v+' · '+k)).join(' ')+'<details><summary>Manager access & recovery</summary><p>Your browser remembers your teams. Save your private key and league codes before changing devices. Anyone with the key can act as you. Only share the league invite.</p>'+btn('backup','Copy private key')+' <input type=password autocomplete=off id="recover" aria-label="Private manager key" placeholder="Private manager key">'+btn('restoreM','Switch manager')+'</details>')
 beat();clubLobby();box.insertAdjacentHTML('beforeend',guide());const spot=document.createElement('div');box.append(spot);leaders(base(0),spot,true)
 on('backup',()=>copy(secret));on('restoreM',()=>{const v=$('recover').value.trim();if(!/^[a-f0-9]{64}$/.test(v))return warn('Check your manager key.');if(confirm('Have you saved your current key? This switches both sports.')){localStorage.setItem('scopeManager',v);init();lobby()}})
 on('newL',()=>editor(false));on('look',()=>call('view',{},$('invite').value.trim().toUpperCase()));saved.forEach(([k])=>on('r'+k,()=>call('view',{},k)))
}
async function copy(x){try{await navigator.clipboard.writeText(x);warn('Copied.')}catch{prompt('Copy this value',x)}}
const defaults={percentages:'yes',automatic:'yes',playoffs:'no',median:'no',duration:fb?18:84,days:fb?7:1,trades:'Review',deadline:fb?12:60,hours:24,clock:0,starters:5,rounds:8}
const configFields={duration:'Matchups in season',days:'Days per matchup',clock:'Pick clock in minutes · 0 for off',starters:'Starters · 1–12',rounds:'Roster size · up to 18',trades:'Trades',deadline:'Last matchup for trades · 0 for none',hours:'Offer expires after hours · 1–168'}
const ids={"date":"2026-12-21","NBA":{"Jayson Tatum":[["PF","SF"],"1822"],"Mitchell Robinson":[["C"],"1887"],"Ron Harper Jr.":[["SF","SG"],"2412"],"Derrick White":[["PG","SG"],"1830"],"Payton Pritchard":[["PG","SG"],"2142"],"Chris Cenac Jr.":[["C","PF"],"4877"],"Paul George":[["PF","SF","SG"],"1074"],"Dillon Mitchell":[["PF","SF"],"4907"],"Jordan Walsh":[["SF","SG"],"2608"],"Hugo González":[["SF","SG"],"4752"],"Sam Hauser":[["PF","SF"],"2329"],"Mike Conley":[["PG"],"1200"],"Luka Garza":[["C"],"2268"],"Baylor Scheierman":[["PF","SF","SG"],"2721"],"Amari Williams":[["C"],"4784"],"Neemias Queta":[["C"],"2302"],"Devin Carter":[["PG","SG"],"2729"],"Josh Minott":[["C","PF","SF"],"2465"],"Mikel Brown Jr.":[["PG","SG"],"4871"],"Keon Ellis":[["PG","SG"],"2432"],"Danny Wolf":[["C","PF","SF"],"4743"],"Jordan Poole":[["PG","SG"],"2012"],"Drake Powell":[["PG","SF","SG"],"4745"],"Egor Dëmin":[["PG","SG"],"4744"],"Joshua Jefferson":[["PF","SF"],"4870"],"Nolan Traore":[["PG"],"4742"],"Moritz Wagner":[["C"],"1932"],"Grant Nelson":[["SF","SG"],"4853"],"Day'Ron Sharpe":[["C"],"2275"],"Noah Clowney":[["C","PF"],"2571"],"Trey Murphy III":[["SF","SG"],"2285"],"Julius Randle":[["C","PF"],"1535"],"Chaney Johnson":[["C","PF"],"4821"],"Ben Saraf":[["PG"],"4746"],"Andre Drummond":[["C"],"1131"],"Jordan Clarkson":[["SF","SG"],"1534"],"Dalton Knecht":[["SF","SG"],"2709"],"Miles McBride":[["PG","SG"],"2256"],"Josh Hart":[["PF","SF","SG"],"1803"],"Pacôme Dadiet":[["PF","SF","SG"],"2732"],"Jose Alvarado":[["PG","SG"],"2322"],"OG Anunoby":[["PF","SF"],"1831"],"Jalen Brunson":[["PG"],"1967"],"Tyler Kolek":[["PG","SG"],"2742"],"Jaden Akins":[["PG","SG"],"4966"],"Mikal Bridges":[["PF","SF","SG"],"1975"],"Karl-Anthony Towns":[["C","PF"],"1613"],"James Wiseman":[["C"],"2122"],"Landry Shamet":[["SF","SG"],"1899"],"Mohamed Diawara":[["PF"],"4767"],"Tyler Nickel":[["PF","SF"],"4893"],"Tyrese Maxey":[["PG","SG"],"2126"],"Labaron Philon Jr.":[["PG","SG"],"4865"],"Kentavious Caldwell-Pope":[["PG","SG"],"1141"],"Anfernee Simons":[["PG","SG"],"1983"],"Jaylen Brown":[["PF","SF","SG"],"1711"],"Caleb Love":[["PG","SG"],"4804"],"Justin Edwards":[["PF","SF"],"2748"],"Rayan Rupert":[["SF","SG"],"2615"],"Joel Embiid":[["C"],"1511"],"LeBron James":[["PF","PG","SF"],"1362"],"Dominick Barlow":[["C","PF"],"2492"],"Adem Bona":[["C"],"2749"],"Jabari Walker":[["C","PF"],"2477"],"Dean Wade":[["PF","SF"],"2008"],"VJ Edgecombe":[["PG","SG"],"4737"],"Tacko Fall":[["C"],"2058"],"Jamal Shead":[["PG","SG"],"2764"],"Kawhi Leonard":[["PF","SF","SG"],"1308"],"Scottie Barnes":[["PF","SF","SG"],"2289"],"Immanuel Quickley":[["PG","SG"],"2157"],"Jaden Bradley":[["PG","SG"],"4910"],"RJ Barrett":[["PF","SF","SG"],"2001"],"Nate Bittle":[["C"],"4967"],"Kyle Anderson":[["PF","SF"],"1548"],"Ja'Kobe Walter":[["SF","SG"],"2723"],"Malachi Smith":[["PG","SG"],"2703"],"Jakob Poeltl":[["C"],"1718"],"Allen Graves":[["C","PF","SF"],"4880"],"Collin Murray-Boyles":[["C","PF"],"4755"],"Trayce Jackson-Davis":[["C"],"2597"],"Alijah Martin":[["PG","SF","SG"],"4786"],"Jamison Battle":[["C","PF","SF"],"2831"],"Noa Essengue":[["PF","SF"],"4736"],"Josh Giddey":[["PG","SG"],"2313"],"Dailyn Swain":[["PF","SF"],"4863"],"Buddy Hield":[["SG"],"1707"],"Caleb Wilson":[["PF","SF"],"4862"],"Nic Claxton":[["C","PF"],"2032"],"Leonard Miller":[["C","PF"],"2621"],"Zach Collins":[["C"],"1866"],"Matas Buzelis":[["PF","SF"],"2835"],"Jordan Hawkins":[["SF","SG"],"2576"],"Tobe Awaka":[["PF","SF"],"4927"],"Jaylin Sellers":[["PG","SG"],"4928"],"Norman Powell":[["SF","SG"],"1637"],"Jalen Smith":[["C","PF"],"2156"],"Tre Jones":[["PG","SF","SG"],"2145"],"Isaac Okoro":[["SF","SG"],"2120"],"Patrick Williams":[["PF"],"2118"],"James Harden":[["PG"],"1240"],"Thomas Bryant":[["C"],"1797"],"Evan Mobley":[["C","PF"],"2259"],"Sam Merrill":[["SF","SG"],"2139"],"Peyton Watson":[["PF","SF"],"2454"],"Craig Porter Jr.":[["PG","SG"],"2640"],"Meleek Thomas":[["PG","SF","SG"],"4895"],"Khalifa Diop":[["C"],"2483"],"Jaylon Tyson":[["PF","SF","SG"],"2712"],"Tyrese Proctor":[["PG","SF","SG"],"4768"],"Jarrett Allen":[["C"],"1787"],"Mario Hezonja":[["PF","SF"],"1660"],"Donovan Mitchell":[["PG","SF","SG"],"1845"],"Zack Austin":[["PF","SF"],"4831"],"Norchad Omier":[["PF","SF"],"4820"],"Jalen Duren":[["C"],"2438"],"Cade Cunningham":[["PG"],"2267"],"Ronald Holland II":[["PF","SF"],"2836"],"Paul Reed":[["C","PF"],"2128"],"Chaz Lanier":[["PG","SG"],"4776"],"Ausar Thompson":[["PF","SF","SG"],"2566"],"Taurean Prince":[["PF","SF"],"1704"],"Isaac Jones":[["PF"],"2780"],"Isaiah Joe":[["SF","SG"],"2125"],"John Collins":[["C","PF"],"1809"],"Ebuka Okorie":[["PG","SG"],"4867"],"Daniss Jenkins":[["PG","SG"],"2776"],"Kevin Huerter":[["SF","SG"],"1941"],"Javonte Green":[["PF","SF","SG"],"2059"],"Tolu Smith":[["C"],"2863"],"Duncan Robinson":[["SF","SG"],"1961"],"Elijah Harkless":[["PG","SF","SG"],"2867"],"Tyrese Haliburton":[["PG","SG"],"2161"],"Obi Toppin":[["PF","SF"],"2119"],"Andrew Nembhard":[["PG","SG"],"2461"],"Braden Smith":[["PG","SG"],"4896"],"Jarace Walker":[["PF","SF"],"2563"],"T.J. McConnell":[["PG"],"1602"],"Kelly Oubre Jr.":[["PF","SF"],"1604"],"Jalen Slawson":[["PF","SF"],"2617"],"Larry Nance Jr.":[["C","PF"],"1620"],"Aaron Nesmith":[["SF","SG"],"2144"],"Kobe Brown":[["PF","SF"],"2579"],"Ben Sheppard":[["SF","SG"],"2562"],"Quenton Jackson":[["PG","SG"],"2521"],"Jay Huff":[["C"],"2335"],"Ivica Zubac":[["C"],"1697"],"Pascal Siakam":[["C","PF","SF"],"1716"],"Jericho Sims":[["C","PF"],"2257"],"Brayden Burries":[["PG","SG"],"4883"],"Myles Turner":[["C"],"1595"],"Gary Trent Jr.":[["SF","SG"],"1982"],"Kel'el Ware":[["C","PF"],"2726"],"Tyler Herro":[["PG","SG"],"2086"],"Caris LeVert":[["SF","SG"],"1690"],"Ryan Rollins":[["PG","SG"],"2463"],"Nate Ament":[["PF","SF"],"4884"],"Kyle Kuzma":[["PF","SF"],"1799"],"AJ Green":[["SF","SG"],"2417"],"Ousmane Dieng":[["PF","SF","SG"],"2482"],"Bogoljub Marković":[["PF","SF"],"4789"],"Jaime Jaquez Jr.":[["PF","SF","SG"],"2583"],"Kasparas Jakučionis":[["PG","SG"],"4759"],"Cormac Ryan":[["PG","SG"],"2856"],"Pete Nance":[["C","PF","SF"],"2657"],"RayJ Dennis":[["PG"],"2860"],"Luguentz Dort":[["SF","SG"],"2095"],"Jalen Johnson":[["PF","SF"],"2284"],"Aaron Wiggins":[["PF","SF","SG"],"2299"],"CJ McCollum":[["PG","SG"],"1450"],"Kingston Flemings":[["PG","SG"],"4876"],"Dyson Daniels":[["PG","SF","SG"],"2449"],"Nickeil Alexander-Walker":[["PG","SF","SG"],"2055"],"Dorian Finney-Smith":[["PF","SF"],"1728"],"Asa Newell":[["C","PF"],"4749"],"Onyeka Okongwu":[["C","PF"],"2136"],"Zuby Ejiofor":[["C","PF"],"4875"],"Jalen Wilson":[["PF","SF"],"2600"],"Corey Kispert":[["SF","SG"],"2266"],"Jock Landale":[["C"],"2317"],"Royce O'Neale":[["PF","SF"],"1841"],"Naz Reid":[["C","PF"],"2036"],"Grant Williams":[["PF"],"2061"],"Coby White":[["PG","SG"],"1998"],"Sion James":[["SF","SG"],"4778"],"Christian Anderson":[["PG","SG"],"4868"],"Kon Knueppel":[["SF","SG"],"4740"],"Grayson Allen":[["SF","SG"],"1959"],"Ryan Kalkbrenner":[["C"],"4777"],"Moussa Diabaté":[["C","PF"],"2474"],"PJ Hall":[["C"],"2773"],"Dennis Schröder":[["PG","SG"],"1254"],"Hannes Steinbach":[["C","PF"],"4869"],"Brandon Miller":[["PF","SF","SG"],"2568"],"Tidjane Salaün":[["C","PF"],"2736"],"Liam McNeeley":[["SF","SG"],"4741"],"Simone Fontecchio":[["C","PF"],"2497"],"Davion Mitchell":[["PG","SG"],"2301"],"Ryan Conwell":[["PG","SG"],"4915"],"Nikola Jović":[["C","PF","SF"],"2480"],"Giannis Antetokounmpo":[["C","PF"],"1380"],"Nick Richards":[["C"],"2141"],"Pelle Larsson":[["SF","SG"],"2768"],"Tim Hardaway Jr.":[["SF","SG"],"1029"],"Klay Thompson":[["PF","SF","SG"],"1081"],"Dru Smith":[["PG","SG"],"2360"],"Bam Adebayo":[["C","PF"],"1846"],"Myron Gardner":[["PF","SF"],"4813"],"Keshad Johnson":[["PF","SF"],"2767"],"Andrew Wiggins":[["PF","SF","SG"],"1525"],"Tre Donaldson":[["PG","SG"],"4914"],"Bobby Portis Jr.":[["C","PF"],"1589"],"Anthony Black":[["PG","SF","SG"],"2590"],"Jevon Carter":[["PG","SG"],"1925"],"Desmond Bane":[["PG","SF","SG"],"2143"],"Jalen Suggs":[["PG","SG"],"2305"],"Paolo Banchero":[["PF"],"2458"],"Kevin Porter Jr.":[["PG","SG"],"2009"],"Jamal Cain":[["SF","SG"],"2537"],"Nikola Vučević":[["C"],"1486"],"Jase Richardson":[["PG","SG"],"4765"],"Colin Castleton":[["PF","SF"],"2642"],"Franz Wagner":[["PF","SF"],"2304"],"Tristan da Silva":[["PF","SF"],"2711"],"Alex Morales":[["PG","SG"],"2658"],"Wendell Carter Jr.":[["C","PF"],"1883"],"Goga Bitadze":[["C"],"2010"],"Bilal Coulibaly":[["PF","SF"],"2565"],"Tre Mann":[["PG","SG"],"2297"],"Trae Young":[["PG"],"1945"],"AJ Dybantsa":[["PF","SF","SG"],"4866"],"Bub Carrington":[["PG","SG"],"2715"],"Deandre Ayton":[["C"],"1974"],"Justin Champagnie":[["PF"],"2324"],"Tre Johnson":[["PG","SG"],"4738"],"Anthony Gill":[["C","PF"],"2192"],"Kyshawn George":[["SF","SG"],"2714"],"Alex Sarr":[["C","PF"],"2733"],"Khris Middleton":[["PF","SF"],"1378"],"Anthony Davis":[["C","PF"],"1272"],"Will Riley":[["PF","SF","SG"],"4739"],"Felix Okpara":[["C","PF"],"4898"],"Christian Braun":[["SF","SG"],"2457"],"Cam Whitmore":[["PF","SF"],"2573"],"Julian Strawther":[["PF","SF","SG"],"2589"],"Marvin Bagley III":[["C"],"1986"],"Tyus Jones":[["PG"],"1614"],"Trevon Brazile":[["PF","SF"],"4922"],"Ryan Nembhard":[["PG","SG"],"4808"],"DeMar DeRozan":[["PF","SF","SG"],"1321"],"Alpha Diallo":[["PG","SG"],"4934"],"Bryce Hopkins":[["PF","SF","SG"],"4923"],"DaRon Holmes II":[["C"],"2730"],"Nikola Jokić":[["C"],"1658"],"Spencer Jones":[["PF","SF"],"2833"],"Zeke Nnaji":[["C","PF"],"2164"],"Cameron Johnson":[["PF","SF","SG"],"2091"],"Jamal Murray":[["PG","SG"],"1747"],"Aaron Gordon":[["C","PF"],"1585"],"LaMelo Ball":[["PG","SG"],"2179"],"Jaden McDaniels":[["PF","SF"],"2135"],"Terrence Shannon Jr":[["PF","SF","SG"],"2716"],"Anthony Edwards":[["PG","SG"],"2133"],"Jaylen Clark":[["SF","SG"],"2602"],"Bones Hyland":[["PG","SG"],"2303"],"Cody Williams":[["SF","SG"],"2725"],"Ayo Dosunmu":[["PG","SG"],"2255"],"Zyon Pullin":[["PG"],"2784"],"Joan Beringer":[["C"],"4747"],"Johni Broome":[["C"],"4774"],"Jonathan Kuminga":[["PF","SF"],"2306"],"Rudy Gobert":[["C"],"1350"],"Isaiah Evans":[["PG","SG"],"4900"],"Trey Lyles":[["C","PF"],"1640"],"Rocco Zikarsky":[["C"],"4779"],"Shai Gilgeous-Alexander":[["PG","SG"],"1957"],"Jared McCain":[["PG","SG"],"2713"],"Jaylin Williams":[["C","PF"],"2475"],"Chet Holmgren":[["C","PF"],"2455"],"Jalen Williams":[["PF","SF","SG"],"2453"],"Alex Caruso":[["PF","SF"],"1801"],"Bennett Stirtz":[["PG","SG"],"4889"],"Aday Mara":[["C","PF"],"4888"],"Micah Peavy":[["PF","SF"],"4783"],"Nique Clifford":[["SF","SG"],"4764"],"Josh Dix":[["PG","SG"],"4920"],"Cason Wallace":[["PG","SF","SG"],"2586"],"Brooks Barnhizer":[["PF","SF"],"4792"],"Ajay Mitchell":[["PG","SF","SG"],"2772"],"Kenrich Williams":[["C","PF"],"1946"],"Nikola Topić":[["PG"],"2734"],"Isaiah Hartenstein":[["C","PF"],"1934"],"Damian Lillard":[["PG","SG"],"1444"],"Scoot Henderson":[["PG","SG"],"2620"],"Ja Morant":[["PG","SG"],"2040"],"John Tonje":[["PG","SG"],"4788"],"Jrue Holiday":[["PG","SG"],"1265"],"Deni Avdija":[["PF","SF","SG"],"2181"],"Micah Potter":[["C"],"2358"],"Branden Carlson":[["C"],"2781"],"Chris Youngblood":[["PG","SG"],"4830"],"Yang Hansen":[["C"],"4763"],"Donovan Clingan":[["C"],"2728"],"Vít Krejčí":[["PF","SF","SG"],"2185"],"Jayson Kent":[["SF"],"4855"],"Toumani Camara":[["PF","SF","SG"],"2613"],"Robert Williams III":[["C"],"1950"],"Sidy Cissoko":[["C","PF","SG"],"2622"],"Jonas Aidoo":[["C"],"4961"],"Harrison Ingram":[["PF","SF"],"2761"],"Kobe Bufkin":[["PG"],"2575"],"Kyle Filipowski":[["C","PF"],"2766"],"Keyonte George":[["PG","SG"],"2580"],"Josh Green":[["SF","SG"],"2155"],"Isaiah Collier":[["PG"],"2724"],"Svi Mykhailiuk":[["SF","SG"],"1907"],"Jaxson Hayes":[["C","PF"],"2053"],"Ace Bailey":[["PF","SF","SG"],"4758"],"Jaren Jackson Jr.":[["C","PF"],"1924"],"Josh Okogie":[["SF","SG"],"1920"],"Darryn Peterson":[["PG","SG"],"4882"],"Lauri Markkanen":[["PF","SF"],"1752"],"Cam Thomas":[["PG","SG"],"2278"],"Brice Sensabaugh":[["PF","SF","SG"],"2581"],"Jusuf Nurkić":[["C"],"1583"],"Mo Bamba":[["C"],"1994"],"Gary Payton II":[["PG","SF","SG"],"1726"],"Yaxel Lendeborg":[["C","PF","SF"],"4864"],"Brandin Podziemski":[["PG","SG"],"2564"],"Will Richard":[["PG","SF","SG"],"4773"],"De'Anthony Melton":[["PG","SG"],"1972"],"Brandon Williams":[["PG"],"2397"],"Gui Santos":[["PF","SF"],"2488"],"LJ Cryer":[["PG"],"4838"],"Al Horford":[["C","PF"],"1257"],"Draymond Green":[["C","PF"],"1082"],"Charles Bassey":[["C"],"2265"],"Stephen Curry":[["PG"],"1085"],"Georges Niang":[["PF"],"1671"],"Malevy Leons":[["C","PF"],"2855"],"Graham Ike":[["PF","SF"],"4949"],"Keaton Wagler":[["PG","SG"],"4881"],"Kobe Sanders":[["PF","SF","SG"],"4787"],"Derrick Jones Jr.":[["PF","SF"],"1736"],"Brandon Ingram":[["PF","SF","SG"],"1698"],"Kris Dunn":[["PG","SG"],"1691"],"Gradey Dick":[["SF","SG"],"2578"],"Darius Garland":[["PG"],"2007"],"Brook Lopez":[["C"],"1178"],"Nick Martinelli":[["PF","SF"],"4911"],"Yanic Konan Niederhäuser":[["C"],"4756"],"Baba Miller":[["PF","SF"],"4913"],"Jalen Pickett":[["PG","SG"],"2619"],"Isaiah Jackson":[["C"],"2260"],"Cam Christie":[["SF","SG"],"2765"],"Rui Hachimura":[["PF","SF"],"2020"],"Max Strus":[["PF","SF"],"1999"],"Adou Thiero":[["PF","SF"],"4781"],"Jarred Vanderbilt":[["C","PF"],"1987"],"Matisse Thybulle":[["SF","SG"],"2017"],"Quentin Grimes":[["SF","SG"],"2258"],"Jaden Hardy":[["PG","SF","SG"],"2485"],"Bronny James":[["PG","SG"],"2755"],"Collin Sexton":[["PG","SG"],"1892"],"Ziaire Williams":[["SF","SG"],"2280"],"Jake LaRavia":[["SF","SG"],"2444"],"Walker Kessler":[["C"],"2441"],"Austin Reaves":[["PG","SG"],"2316"],"Carson Cooper":[["C"],"4930"],"Chris Mañon":[["SF","SG"],"4812"],"Cameron Carr":[["PG","SG"],"4874"],"Sandro Mamukelashvili":[["C","PF"],"2296"],"Kevon Looney":[["C"],"1598"],"Luka Dončić":[["PG"],"1970"],"Ryan Dunn":[["PF","SF"],"2710"],"Drew Timme":[["C","PF"],"2637"],"Dillon Brooks":[["PF","SF","SG"],"1792"],"Dejounte Murray":[["PG","SG"],"1713"],"Luke Kennard":[["PG","SF","SG"],"1777"],"Khaman Maluach":[["C"],"4761"],"Oso Ighodaro":[["C"],"2771"],"Collin Gillespie":[["PG","SG"],"2422"],"Devin Booker":[["PG","SG"],"1648"],"Jamaree Bouyea":[["PF"],"2431"],"Koa Peat":[["PF","SF"],"4887"],"Rasheer Fleming":[["PF"],"4791"],"Miles Bridges":[["PF","SF"],"1913"],"Jordan Goodwin":[["SF","SG"],"2341"],"Duop Reath":[["C","PF"],"2654"],"Pat Spencer":[["SF","SG"],"2505"],"Malik Monk":[["PG","SG"],"1779"],"Darius Acuff Jr.":[["PG","SG"],"4891"],"Zach LaVine":[["SF","SG"],"1526"],"Precious Achiuwa":[["C","PF"],"2152"],"Gabe Vincent":[["PG"],"2084"],"Domantas Sabonis":[["C","PF"],"1739"],"Keegan Murray":[["PF","SF"],"2456"],"De'Andre Hunter":[["PF","SF"],"2050"],"Leaky Black":[["PF","SF"],"2644"],"Jonathan Mogbo":[["C","PF"],"2763"],"Daeqwon Plowden":[["PF","SF"],"2514"],"Dylan Cardwell":[["C","PF"],"4807"],"Alex Karaban":[["PF","SF"],"4890"],"Emanuel Sharp":[["PG","SG"],"4921"],"Maxime Raynaud":[["C"],"4793"],"Max Christie":[["SF","SG"],"2468"],"Walter Clayton Jr.":[["PG"],"4757"],"Naji Marshall":[["PF","SF","SG"],"2233"],"Marcus Sasser":[["PG"],"2567"],"Jett Howard":[["SF","SG"],"2591"],"Zaccharie Risacher":[["SF"],"2737"],"Kyrie Irving":[["PG","SG"],"1054"],"Morez Johnson Jr.":[["C","PF"],"4885"],"Caleb Martin":[["PF","SF","SG"],"2028"],"Daniel Gafford":[["C"],"1997"],"P.J. Washington":[["C","PF","SF"],"2029"],"Moussa Cissé":[["C"],"4818"],"Cooper Flagg":[["PG","SF","SG"],"4760"],"Tobi Lawal":[["PF","SF"],"4917"],"Santi Aldama":[["PF","SF"],"2281"],"Sergio de Larrea":[["PG","SG"],"4886"],"Amen Thompson":[["PG","SF","SG"],"2574"],"Bruce Thornton":[["PG","SG"],"4904"],"Fred VanVleet":[["PG"],"1717"],"Kevin Durant":[["PF","SF"],"1433"],"Jae'Sean Tate":[["SF","SG"],"2193"],"Oscar Tshiebwe":[["C"],"2632"],"Jabari Smith Jr.":[["C","PF"],"2445"],"Steven Adams":[["C"],"1432"],"Reed Sheppard":[["PG","SG"],"2719"],"Tari Eason":[["SF","SG"],"2447"],"Isaiah Crawford":[["PF","SF"],"2779"],"Alperen Sengun":[["C","PF"],"2308"],"Clint Capela":[["C"],"1541"],"Bogdan Bogdanović":[["PG","SF","SG"],"1871"],"Marcus Smart":[["PG","SF","SG"],"1546"],"Jaylen Wells":[["SF","SG"],"2753"],"Scotty Pippen Jr.":[["PG"],"2416"],"Ty Jerome":[["PG","SG"],"2090"],"Jerami Grant":[["PF","SF"],"1512"],"Javon Small":[["PG","SG"],"4780"],"Zach Edey":[["C"],"2718"],"Kris Murray":[["PF","SF","SG"],"2587"],"Olivier-Maxence Prosper":[["C","PF","SF"],"2585"],"Jahmai Mashack":[["PG","SF","SG"],"4782"],"Taylor Hendricks":[["C","PF"],"2582"],"Cedric Coward":[["SF","SG"],"4748"],"Cam Spencer":[["PG","SF","SG"],"2752"],"Cameron Boozer":[["C","PF"],"4873"],"Isaiah Stewart":[["C","PF"],"2159"],"Karim López":[["PF","SF"],"4872"],"Quinten Post":[["C"],"2747"],"GG Jackson":[["PF","SF"],"2603"],"Jeremiah Fears":[["PG","SG"],"4750"],"Zion Williamson":[["PF","SF"],"2054"],"Herbert Jones":[["SF","SG"],"2286"],"Jalen Green":[["SF","SG"],"2309"],"DeAndre Jordan":[["C"],"1328"],"Malik Dia":[["PF","SF"],"4937"],"Trendon Watford":[["PF"],"2325"],"Jaron Pierre Jr.":[["PG","SG"],"4906"],"Bryce McGowens":[["SF","SG"],"2464"],"Julian Reese":[["C"],"4851"],"AJ Johnson":[["PG","SG"],"2738"],"Terance Mann":[["SF","SG"],"2074"],"Michael Porter Jr.":[["PF","SF","SG"],"1988"],"Karlo Matković":[["C","PF"],"2490"],"Yves Missi":[["C"],"2720"],"Derik Queen":[["C","PF"],"4751"],"Bennedict Mathurin":[["SF","SG"],"2435"],"Saddiq Bey":[["PF","SF"],"2131"],"Jordan McLaughlin":[["PG"],"2037"],"Victor Wembanyama":[["C"],"2577"],"Dylan Harper":[["PG","SF","SG"],"4754"],"Keldon Johnson":[["PF","SF"],"2065"],"De'Aaron Fox":[["PG"],"1872"],"Stephon Castle":[["PG","SF","SG"],"2722"],"Luke Kornet":[["C"],"1759"],"Tarris Reed Jr.":[["C"],"4878"],"Carter Bryant":[["PF","SF"],"4753"],"Maliq Brown":[["PF","SF"],"4909"],"Ja'Kobi Gillespie":[["PG","SG"],"4908"],"Tobias Harris":[["PF"],"1487"],"Devin Vassell":[["PF","SF","SG"],"2146"],"David Jones Garcia":[["PF","SF"],"2818"],"Julian Champagnie":[["PF","SF","SG"],"2494"],"Harrison Barnes":[["C","PF"],"1092"]},"NFL":{"Tyler Allgeier":[["RB"],"8132"],"Carson Beck":[["QB"],"13272"],"Jalen Brooks":[["WR"],"11034"],"Phillip Dorsett II":[["WR"],"2334"],"Simi Fehoko":[["WR"],"7812"],"Jerome Ford":[["RB"],"8143"],"Elijah Higgins":[["TE"],"10231"],"Evan Hull":[["RB"],"9220"],"Josh Johnson":[["QB"],"260"],"Hunter Long":[["TE"],"7535"],"Trey McBride":[["TE"],"8130"],"Teagan Quitoriano":[["TE"],"8227"],"Kedon Slovis":[["QB"],"11648"],"Reggie Virgil":[["WR"],"13297"],"Harrison Wallace III":[["WR"],"13670"],"Ke'Shawn Williams":[["WR"],"12971"],"Kendrick Bourne":[["WR"],"4454"],"Jeremiyah Love":[["RB"],"13287"],"Gardner Minshew II":[["QB"],"6011"],"Michael Wilson":[["WR"],"10232"],"Chris Blair":[["WR"],"7521"],"Zachariah Branch":[["WR"],"13320"],"Beaux Collins":[["WR"],"12889"],"Andy Dalton":[["QB"],"829"],"Jahan Dotson":[["WR"],"8119"],"Khalil Herbert":[["RB"],"7608"],"Austin Hooper":[["TE"],"3202"],"Drake London":[["WR"],"8112"],"Jam Miller":[["RB"],"13403"],"Nick Muse":[["TE"],"8523"],"Kyle Pitts Sr.":[["TE"],"7553"],"Bijan Robinson":[["RB"],"9509"],"Jack Strand":[["QB"],"13602"],"Charlie Woerner":[["TE"],"7075"],"Olamide Zaccheaus":[["WR"],"6271"],"Michael Penix Jr.":[["QB"],"11559"],"Brian Robinson Jr.":[["RB"],"8154"],"Rasheen Ali":[["RB"],"11570"],"Mark Andrews":[["TE"],"5012"],"Rashod Bateman":[["WR"],"7571"],"Jacoby Brissett":[["QB"],"3257"],"Josh Cuevas":[["TE"],"13273"],"Joe Fagnano":[["QB"],"13350"],"Zay Flowers":[["WR"],"9997"],"Derrick Henry":[["RB"],"3198"],"Matt Hibner":[["TE"],"13324"],"Justice Hill":[["RB"],"5995"],"Ja'Kobi Lane":[["WR"],"13293"],"Gage Larvadain":[["WR"],"13101"],"Chris Moore":[["WR"],"3269"],"Elijah Sarratt":[["WR"],"13268"],"Nick Vannett":[["TE"],"3258"],"Devontez Walker":[["WR"],"11629"],"Tyler Huntley":[["QB"],"7083"],"Lamar Jackson":[["QB"],"4881"],"Durham Smythe":[["TE"],"5008"],"Josh Allen":[["QB"],"4984"],"Kyle Allen":[["QB"],"5127"],"Skyler Bell":[["WR"],"13402"],"Keon Coleman":[["WR"],"11637"],"James Cook III":[["RB"],"8138"],"Ray Davis":[["RB"],"11575"],"Greg Dortch":[["WR"],"5970"],"Jackson Hawes":[["TE"],"12658"],"Ty Johnson":[["RB"],"6039"],"Dalton Kincaid":[["TE"],"10236"],"Dawson Knox":[["TE"],"5906"],"Keleki Latu":[["TE"],"12765"],"DJ Moore":[["WR"],"4983"],"Khalil Shakir":[["WR"],"8134"],"Tyrell Shavers":[["WR"],"11377"],"Joshua Palmer":[["WR"],"7670"],"Jonathon Brooks":[["RB"],"11583"],"Jalen Coker":[["WR"],"11646"],"Trevor Etienne":[["RB"],"12531"],"Mitchell Evans":[["TE"],"12473"],"Feleipe Franks":[["TE"],"7531"],"Chuba Hubbard":[["RB"],"7594"],"Tetairoa McMillan":[["WR"],"12526"],"John Metchie III":[["WR"],"8147"],"Kenny Pickett":[["QB"],"8160"],"Ja'seem Reed":[["WR"],"13179"],"Ja'Tavion Sanders":[["TE"],"11600"],"Brycen Tremayne":[["WR"],"11157"],"Tommy Tremble":[["TE"],"7694"],"Anthony Tyus III":[["RB"],"12939"],"Darren Waller":[["TE"],"2505"],"Bryce Young":[["QB"],"9228"],"Xavier Legette":[["WR"],"11626"],"Salvon Ahmed":[["RB"],"6918"],"Tyson Bagent":[["QB"],"11256"],"Luther Burden III":[["WR"],"12519"],"Stephen Carlson":[["TE"],"6451"],"Roschon Johnson":[["RB"],"10235"],"Case Keenum":[["QB"],"1737"],"Colston Loveland":[["TE"],"12517"],"Kyle Monangai":[["RB"],"12534"],"Rome Odunze":[["WR"],"11620"],"Kalif Raymond":[["WR"],"3634"],"Sam Roush":[["TE"],"13322"],"D'Andre Swift":[["RB"],"6790"],"Zavion Thomas":[["WR"],"13411"],"Jahdae Walker":[["WR"],"13079"],"Caleb Williams":[["QB"],"11560"],"Nikola Kalinic":[["TE"],"8107"],"Cole Kmet":[["TE"],"6826"],"Hayden Large":[["TE"],"13712"],"Zavier Scott":[["RB"],"11299"],"Tahj Brooks":[["RB"],"12543"],"Chase Brown":[["RB"],"9224"],"Joe Burrow":[["QB"],"6770"],"Ja'Marr Chase":[["WR"],"7564"],"Jack Endries":[["TE"],"13282"],"Joe Flacco":[["QB"],"19"],"Mike Gesicki":[["TE"],"4993"],"Cam Grandy":[["TE"],"12062"],"Tee Higgins":[["WR"],"6801"],"Andrei Iosivas":[["WR"],"10226"],"Dohnte Meyers":[["WR"],"13264"],"Samaje Perine":[["RB"],"4147"],"Drew Sample":[["TE"],"6001"],"Colbie Young":[["WR"],"13477"],"Erick All Jr.":[["TE"],"11592"],"Tanner Hudson":[["TE"],"5409"],"Dillon Bell":[["WR"],"13621"],"Isaiah Bond":[["WR"],"12503"],"Denzel Boston":[["WR"],"13346"],"KC Concepcion":[["WR"],"13298"],"Malachi Corley":[["WR"],"11617"],"Harold Fannin Jr.":[["TE"],"12506"],"Jimmy Horn Jr.":[["WR"],"12523"],"Jerry Jeudy":[["WR"],"6783"],"Quinshon Judkins":[["RB"],"12512"],"Zaire Mitchell-Paden":[["TE"],"8799"],"Carsen Ryan":[["TE"],"13580"],"Dylan Sampson":[["RB"],"12469"],"Raheim Sanders":[["RB"],"12472"],"Shedeur Sanders":[["QB"],"12524"],"Tylan Wallace":[["WR"],"7595"],"Blake Whiteheart":[["TE"],"11201"],"Deshaun Watson":[["QB"],"4017"],"Camden Brown":[["WR"],"13726"],"Jake Ferguson":[["TE"],"8110"],"Ryan Flournoy":[["WR"],"11783"],"Sam Howell":[["QB"],"8162"],"CeeDee Lamb":[["WR"],"6786"],"Kendre Miller":[["RB"],"9757"],"Jonathan Mingo":[["WR"],"10225"],"James Mitchell":[["TE"],"8170"],"George Pickens":[["WR"],"8137"],"Dak Prescott":[["QB"],"3294"],"Luke Schoonmaker":[["TE"],"10871"],"Brevyn Spann-Ford":[["TE"],"11593"],"KaVontae Turpin":[["WR"],"8917"],"Marquez Valdes-Scantling":[["WR"],"5086"],"Javonte Williams":[["RB"],"7588"],"Tyler Goodson":[["RB"],"8207"],"Nate Adkins":[["TE"],"11433"],"Tyler Badie":[["RB"],"8208"],"Pat Bryant":[["WR"],"12492"],"Jonah Coleman":[["RB"],"13345"],"Evan Engram":[["TE"],"4066"],"Troy Franklin":[["WR"],"11627"],"RJ Harvey":[["RB"],"12489"],"Kolbe Katsis":[["WR"],"13981"],"Marvin Mims Jr.":[["WR"],"9494"],"Bo Nix":[["QB"],"11563"],"Jarrett Stidham":[["QB"],"6136"],"Courtland Sutton":[["WR"],"5045"],"Adam Trautman":[["TE"],"6869"],"Jaylen Waddle":[["WR"],"7526"],"DeAndre Carter":[["WR"],"2750"],"Tyler Conklin":[["TE"],"5133"],"Joshua Dobbs":[["QB"],"4179"],"Jahmyr Gibbs":[["RB"],"9221"],"Jared Goff":[["QB"],"3163"],"Sam LaPorta":[["TE"],"10859"],"Tay Martin":[["WR"],"8250"],"Isiah Pacheco":[["RB"],"8205"],"Jacob Saylors":[["RB"],"11237"],"Amon-Ra St. Brown":[["WR"],"7547"],"Isaac TeSlaa":[["WR"],"12535"],"Sione Vaki":[["RB"],"11729"],"Jameson Williams":[["WR"],"8148"],"Brock Wright":[["TE"],"7891"],"Tom Kennedy":[["WR"],"6588"],"Chris Brooks":[["RB"],"11370"],"Matthew Golden":[["WR"],"12501"],"Josh Jacobs":[["RB"],"5850"],"Kaleb Johnson":[["RB"],"12504"],"Tucker Kraft":[["TE"],"9484"],"MarShawn Lloyd":[["RB"],"11581"],"Jordan Love":[["QB"],"6804"],"Bo Melton":[["WR"],"8204"],"Skyy Moore":[["WR"],"8168"],"Mark Redman":[["TE"],"13013"],"Jonnu Smith":[["TE"],"4144"],"J. Michael Sturdivant":[["WR"],"13770"],"Tyrod Taylor":[["QB"],"827"],"Christian Watson":[["WR"],"8167"],"Savion Williams":[["WR"],"12482"],"Jayden Reed":[["WR"],"10222"],"Josh Whyle":[["TE"],"10212"],"Lewis Bond":[["WR"],"13541"],"Kayshon Boutte":[["WR"],"9504"],"Nico Collins":[["WR"],"7569"],"Tank Dell":[["WR"],"9502"],"Emari Demercado":[["RB"],"11199"],"Marvin Harrison Jr.":[["WR"],"11628"],"Xavier Hutchinson":[["WR"],"10218"],"Brevin Jordan":[["TE"],"7568"],"Marlin Klein":[["TE"],"13307"],"Woody Marks":[["RB"],"12474"],"Davis Mills":[["QB"],"7585"],"Foster Moreau":[["TE"],"5985"],"Jaylin Noel":[["WR"],"12536"],"Nikko Remigio":[["WR"],"11320"],"Dalton Schultz":[["TE"],"5001"],"Cade Stover":[["TE"],"11599"],"C.J. Stroud":[["QB"],"9758"],"British Brooks":[["RB"],"12171"],"David Montgomery":[["RB"],"5892"],"Pharaoh Brown":[["TE"],"4443"],"Deion Burks":[["WR"],"13333"],"Ashton Dulin":[["WR"],"6427"],"DJ Giddens":[["RB"],"12471"],"Anthony Gould":[["WR"],"11762"],"Will Mallory":[["TE"],"10220"],"Seth McGowan":[["RB"],"13424"],"Drew Ogletree":[["TE"],"8489"],"Anthony Richardson Sr.":[["QB"],"9229"],"Jonathan Taylor":[["RB"],"6813"],"Laquon Treadwell":[["WR"],"3155"],"Tyler Warren":[["TE"],"12518"],"Quez Watkins":[["WR"],"6927"],"Mo Alie-Cox":[["TE"],"4054"],"Alec Pierce":[["WR"],"8142"],"Ameer Abdullah":[["RB"],"2359"],"LeQuint Allen Jr.":[["RB"],"12544"],"Nate Boerkircher":[["TE"],"13299"],"Josh Cameron":[["WR"],"13394"],"J.K. Dobbins":[["RB"],"6806"],"Quinn Ewers":[["QB"],"12500"],"Tanner Koziol":[["TE"],"13408"],"Trevor Lawrence":[["QB"],"7523"],"Jakobi Meyers":[["WR"],"5947"],"Quintin Morris":[["TE"],"7536"],"Chris Rodriguez Jr.":[["RB"],"10219"],"Brenton Strange":[["TE"],"9480"],"Brian Thomas Jr.":[["WR"],"11631"],"Austin Trammell":[["WR"],"7746"],"Bhayshul Tuten":[["RB"],"12490"],"Parker Washington":[["WR"],"9487"],"CJ Williams":[["WR"],"13554"],"Cyrus Allen":[["WR"],"13413"],"Andrew Armstrong":[["WR"],"12863"],"Jake Briningstool":[["TE"],"12817"],"Josh Downs":[["WR"],"9500"],"Justin Fields":[["QB"],"7591"],"John FitzPatrick":[["TE"],"8500"],"Noah Gray":[["TE"],"7828"],"Emmett Johnson":[["RB"],"13337"],"Travis Kelce":[["TE"],"1466"],"Patrick Mahomes":[["QB"],"4046"],"Jaydn Ott":[["RB"],"13419"],"Rashee Rice":[["WR"],"10229"],"Kenneth Walker III":[["RB"],"8151"],"Xavier Worthy":[["WR"],"11624"],"Jeff Caldwell":[["WR"],"13392"],"Jalen Royals":[["WR"],"12505"],"Brashard Smith":[["RB"],"12455"],"Tyquan Thornton":[["WR"],"8188"],"Jared Wiley":[["TE"],"11595"],"Jack Bech":[["WR"],"12483"],"Malik Benson":[["WR"],"13329"],"Brock Bowers":[["TE"],"11604"],"Ashton Jeanty":[["RB"],"12527"],"Dylan Laube":[["RB"],"11574"],"Michael Mayer":[["TE"],"9482"],"Fernando Mendoza":[["QB"],"13269"],"Chris Myarick":[["TE"],"6529"],"Jalen Nailor":[["WR"],"8180"],"Aidan O'Connell":[["QB"],"10866"],"Carter Runyon":[["TE"],"13122"],"Ian Thomas":[["TE"],"4995"],"Tre Tucker":[["WR"],"10213"],"Mike Washington Jr.":[["RB"],"13305"],"Dareke Young":[["WR"],"8527"],"Derius Davis":[["WR"],"10234"],"Oronde Gadsden":[["TE"],"12493"],"Omarion Hampton":[["RB"],"12507"],"Tre' Harris":[["WR"],"12509"],"Justin Herbert":[["QB"],"6797"],"Patrick Herbert":[["TE"],"12901"],"Quentin Johnston":[["WR"],"9754"],"Charlie Kolar":[["TE"],"8127"],"KeAndre Lambert-Smith":[["WR"],"12670"],"Ladd McConkey":[["WR"],"11635"],"Jaleel McLaughlin":[["RB"],"11439"],"Keaton Mitchell":[["RB"],"9511"],"David Njoku":[["TE"],"4033"],"DJ Uiagalelei":[["QB"],"12773"],"Kimani Vidal":[["RB"],"11647"],"Brenen Thompson":[["WR"],"13380"],"Tutu Atwell":[["WR"],"7562"],"Stetson Bennett IV":[["QB"],"10857"],"Blake Corum":[["RB"],"11586"],"CJ Daniels":[["WR"],"13270"],"Tyler Higbee":[["TE"],"3271"],"Max Klare":[["TE"],"13278"],"Konata Mumpfield":[["WR"],"12718"],"Colby Parkinson":[["TE"],"6865"],"Brennan Presley":[["WR"],"13011"],"Ronnie Rivers":[["RB"],"8195"],"Xavier Smith":[["WR"],"11168"],"Matthew Stafford":[["QB"],"421"],"Jack Stoll":[["TE"],"7946"],"Kyren Williams":[["RB"],"8150"],"Davante Adams":[["WR"],"2133"],"Davis Allen":[["TE"],"10214"],"Dean Connors":[["RB"],"13315"],"Terrance Ferguson":[["TE"],"12487"],"Puka Nacua":[["WR"],"9493"],"Jordan Whittington":[["WR"],"11623"],"Kaytron Allen":[["RB"],"13405"],"Chris Bell":[["WR"],"13311"],"Kevin Coleman Jr.":[["WR"],"13338"],"Caleb Douglas":[["WR"],"13296"],"Greg Dulcich":[["TE"],"8172"],"Ollie Gordon II":[["RB"],"12495"],"Justin Joly":[["TE"],"13400"],"Will Kacmarek":[["TE"],"13434"],"Kyle McCord":[["QB"],"12494"],"Jalen Reagor":[["WR"],"6798"],"Jalen Tolbert":[["WR"],"8117"],"Jared Wayne":[["WR"],"11056"],"Jaylen Wright":[["RB"],"11643"],"De'Von Achane":[["RB"],"9226"],"Seydou Traore":[["TE"],"13429"],"Malik Washington":[["WR"],"11610"],"Malik Willis":[["QB"],"8161"],"Jordan Addison":[["WR"],"9756"],"Gavin Bartholomew":[["TE"],"12700"],"Max Brosmer":[["QB"],"12775"],"Kirk Cousins":[["QB"],"1166"],"Devin Culp":[["TE"],"11820"],"DeeJay Dallas":[["RB"],"6931"],"Tai Felton":[["WR"],"12496"],"T.J. Hockenson":[["TE"],"5844"],"Justin Jefferson":[["WR"],"6794"],"Jeshaun Jones":[["WR"],"11911"],"Aaron Jones Sr.":[["RB"],"4199"],"Jordan Mason":[["RB"],"8408"],"Kyler Murray":[["QB"],"5849"],"Myles Price":[["WR"],"13075"],"Carson Wentz":[["QB"],"3161"],"Cody White":[["WR"],"7039"],"Ben Yurosek":[["TE"],"13121"],"Demond Claiborne":[["RB"],"13347"],"Josh Oliver":[["TE"],"5973"],"Efton Chism III":[["WR"],"12542"],"Tommy DeVito":[["QB"],"11292"],"Romeo Doubs":[["WR"],"8121"],"DeMario Douglas":[["WR"],"9501"],"Hunter Henry":[["TE"],"3214"],"Mack Hollins":[["WR"],"4177"],"Corey Kiner":[["RB"],"12491"],"Lan Larison":[["RB"],"12969"],"Cameron Latu":[["TE"],"10210"],"Drake Maye":[["QB"],"11564"],"Behren Morton":[["QB"],"13295"],"Eli Raridon":[["TE"],"13421"],"Rhamondre Stevenson":[["RB"],"7611"],"Kyle Williams":[["WR"],"12547"],"A.J. Brown":[["WR"],"5859"],"TreVeyon Henderson":[["RB"],"12529"],"Barion Brown":[["WR"],"13533"],"Oscar Delp":[["TE"],"13319"],"Audric Estime":[["RB"],"11579"],"Travis Etienne Jr.":[["RB"],"7543"],"Noah Fant":[["TE"],"5857"],"Juwan Johnson":[["TE"],"7002"],"Alvin Kamara":[["RB"],"4035"],"Bryce Lance":[["WR"],"13420"],"Chris Olave":[["WR"],"8144"],"Spencer Rattler":[["QB"],"11562"],"Tyler Shough":[["QB"],"12545"],"Cedric Tillman":[["WR"],"10444"],"Jordyn Tyson":[["WR"],"13281"],"Devaughn Vele":[["WR"],"11834"],"Treyton Welch":[["TE"],"12079"],"Zamir White":[["RB"],"8139"],"CJ Donaldson":[["RB"],"13277"],"Dalen Cambre":[["WR"],"12888"],"Thomas Fidone II":[["TE"],"12715"],"Malachi Fields":[["WR"],"13285"],"Xavier Gipson":[["WR"],"11306"],"Jalin Hyatt":[["WR"],"9497"],"Theo Johnson":[["TE"],"11597"],"Isaiah Likely":[["TE"],"8131"],"Phil Mafah":[["RB"],"12738"],"Chris Manhertz":[["TE"],"3048"],"J.J. McCarthy":[["QB"],"11565"],"Darnell Mooney":[["WR"],"7090"],"Malik Nabers":[["WR"],"11632"],"Cam Skattebo":[["RB"],"12481"],"Tyrone Tracy Jr.":[["RB"],"11655"],"Jameis Winston":[["QB"],"2306"],"Braxton Berrios":[["WR"],"5121"],"Jaxson Dart":[["QB"],"12508"],"Braelon Allen":[["RB"],"11576"],"Omar Cooper Jr.":[["WR"],"13276"],"Isaiah Davis":[["RB"],"11571"],"Breece Hall":[["RB"],"8155"],"Cade Klubnik":[["QB"],"13303"],"Malik McClain":[["WR"],"13825"],"Adonai Mitchell":[["WR"],"11625"],"Kene Nwangwu":[["RB"],"7720"],"Tim Patrick":[["WR"],"4351"],"Jeremy Ruckert":[["TE"],"8145"],"Kenyon Sadiq":[["TE"],"13330"],"Sterling Shepard":[["WR"],"3200"],"Geno Smith":[["QB"],"1373"],"Mason Taylor":[["TE"],"12498"],"Isaiah Williams":[["WR"],"11608"],"Garrett Wilson":[["WR"],"8146"],"Jelani Woods":[["TE"],"8219"],"Arian Smith":[["WR"],"12539"],"Saquon Barkley":[["RB"],"4866"],"Tank Bigsby":[["RB"],"9225"],"Grant Calcaterra":[["TE"],"8177"],"Darius Cooper":[["WR"],"13150"],"Britain Covey":[["WR"],"8414"],"AJ Dillon":[["RB"],"6828"],"Zach Ertz":[["TE"],"1339"],"Dallas Goedert":[["TE"],"5022"],"Makai Lemon":[["WR"],"13294"],"Tanner McKee":[["QB"],"9230"],"Joe Milton III":[["QB"],"11557"],"Elijah Moore":[["WR"],"7596"],"Johnny Mundt":[["TE"],"4314"],"Cole Payton":[["QB"],"13335"],"Will Shipley":[["RB"],"11577"],"DeVonta Smith":[["WR"],"7525"],"Eli Stowers":[["TE"],"13349"],"Jalen Hurts":[["QB"],"6904"],"Dontayvion Wicks":[["WR"],"9486"],"Germie Bernard":[["WR"],"13274"],"Rico Dowdle":[["RB"],"7021"],"Pat Freiermuth":[["TE"],"7600"],"Eli Heidenreich":[["RB"],"13423"],"Travis Homer":[["RB"],"6012"],"Max Hurleman":[["WR"],"13200"],"DK Metcalf":[["WR"],"5846"],"Lew Nichols":[["RB"],"9510"],"Michael Pittman Jr.":[["WR"],"6819"],"Mason Rudolph":[["QB"],"4972"],"Robert Tonyan":[["TE"],"4602"],"Jaylen Warren":[["RB"],"8228"],"Darnell Washington":[["TE"],"9479"],"Kaden Wetjen":[["WR"],"13491"],"Roman Wilson":[["WR"],"11630"],"Ben Skowronek":[["WR"],"7757"],"Keenan Allen":[["WR"],"1479"],"Kaelon Black":[["RB"],"13414"],"Brandin Cooks":[["WR"],"2197"],"Jacob Cowing":[["WR"],"11616"],"Mike Evans":[["WR"],"2216"],"Luke Farrell":[["TE"],"7842"],"KhaDarel Hodge":[["WR"],"5773"],"Jordan James":[["RB"],"12467"],"Mac Jones":[["QB"],"7527"],"George Kittle":[["TE"],"4217"],"Christian McCaffrey":[["RB"],"4034"],"Brock Purdy":[["QB"],"8183"],"Demarcus Robinson":[["WR"],"3286"],"Deebo Samuel Sr.":[["WR"],"5872"],"Jordan Watkins":[["WR"],"12634"],"Brayden Willis":[["TE"],"10224"],"Christian Kirk":[["WR"],"4950"],"De'Zhaun Stribling":[["WR"],"13417"],"Jake Tonges":[["TE"],"8698"],"AJ Barner":[["TE"],"11603"],"Zach Charbonnet":[["RB"],"9753"],"Sam Darnold":[["QB"],"4943"],"Montorie Foster Jr.":[["WR"],"13199"],"Tory Horton":[["WR"],"12497"],"Nick Kallerup":[["TE"],"13151"],"Cooper Kupp":[["WR"],"4039"],"Jalen Milroe":[["QB"],"12510"],"Nick Mullens":[["QB"],"4464"],"Eric Saubert":[["TE"],"4189"],"Rashid Shaheed":[["WR"],"8676"],"Jaxon Smith-Njigba":[["WR"],"9488"],"Emanuel Wilson":[["RB"],"11435"],"Elijah Arroyo":[["TE"],"12521"],"George Holani":[["RB"],"12048"],"Drew Lock":[["QB"],"5854"],"Jadarian Price":[["RB"],"13286"],"Jalon Daniels":[["QB"],"13425"],"Payne Durham":[["TE"],"10227"],"Emeka Egbuka":[["WR"],"12514"],"Chris Godwin Jr.":[["WR"],"4037"],"Ted Hurst III":[["WR"],"13317"],"Bucky Irving":[["RB"],"11584"],"Kameron Johnson":[["WR"],"11994"],"Tez Johnson":[["WR"],"12485"],"Ko Kieft":[["TE"],"8484"],"Baker Mayfield":[["QB"],"4892"],"Jalen McMillan":[["WR"],"11618"],"Cade Otton":[["TE"],"8111"],"Bauer Sharp":[["TE"],"13308"],"Sean Tucker":[["RB"],"9506"],"Josh Williams":[["RB"],"12787"],"Kenny Gainwell":[["RB"],"7567"],"Elic Ayomanor":[["WR"],"12499"],"Daniel Bellinger":[["TE"],"8225"],"Michael Carter":[["RB"],"7607"],"Julius Chestnut":[["RB"],"8254"],"Chimere Dike":[["WR"],"12540"],"Kylen Granson":[["TE"],"7602"],"Gunnar Helm":[["TE"],"12502"],"David Martin-Robinson":[["TE"],"12357"],"Kalel Mullings":[["RB"],"12516"],"Tony Pollard":[["RB"],"5967"],"Xavier Restrepo":[["WR"],"12520"],"Calvin Ridley":[["WR"],"4981"],"Nicholas Singleton":[["RB"],"13288"],"Carnell Tate":[["WR"],"13279"],"Cam Ward":[["QB"],"12522"],"Wan'Dale Robinson":[["WR"],"8126"],"Tyjae Spears":[["RB"],"9508"],"John Bates":[["TE"],"7716"],"Dyami Brown":[["WR"],"7587"],"Treylon Burks":[["WR"],"8135"],"Jacory Croskey-Merritt":[["RB"],"12533"],"Jayden Daniels":[["QB"],"11566"],"Nick DeGennaro":[["WR"],"13963"],"Stefon Diggs":[["WR"],"2449"],"Austin Ekeler":[["RB"],"4663"],"Robert Henry Jr.":[["RB"],"13418"],"Van Jefferson":[["WR"],"6853"],"Athan Kaliakmanis":[["QB"],"13557"],"Jaylin Lane":[["WR"],"12641"],"Marcus Mariota":[["QB"],"2307"],"Chig Okonkwo":[["TE"],"8210"],"Ben Sinnott":[["TE"],"11596"],"Rachaad White":[["RB"],"8136"],"Antonio Williams":[["WR"],"13301"],"Colson Yankoff":[["TE"],"11942"],"Luke McCaffrey":[["WR"],"11650"],"Terry McLaurin":[["WR"],"5927"],"Jeremy McNichols":[["RB"],"4219"]}}
let injury={},checked='',poolData=[],loadId=0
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
 const free=poolData.filter(([p])=>!d.picks.includes(p)&&!Object.values(d.reserve||{}).includes(p)).sort(([a],[b])=>(values[a]?.rank||9999)-(values[b]?.rank||9999))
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
 return {east:$('eastGM').value,west:$('westGM').value,cup:$('cupGM').value,divisions:v('divisions'),consolation:v('consolation'),format:v('format'),opponents:+v('opponents'),budget:+v('budget'),faab:+v('faab'),ir:v('ir'),keep:+v('keep'),slots:v('Slots').trim().toUpperCase().split(/[, ]+/).filter(Boolean)}
}
function xpValidate(cfg,mode,n){
 if(['Best ball','Guillotine'].includes(cfg.format)&&mode!=='Points')return 'Choose points scoring for this format.'
 if(cfg.format==='Best ball'&&cfg.slots.length)return 'Clear required positions for best ball.'
 if(cfg.slots.length&&cfg.slots.length!==cfg.starters)return 'Enter exactly one position per starter, or clear the field.'
 const allowed=fb?'QB RB WR TE K DST FLEX SUPER UTIL':'PG SG SF PF C G F UTIL'
 if(cfg.slots.some(x=>!allowed.split(' ').includes(x)))return 'Check position codes.'
 if(cfg.budget&&cfg.budget<cfg.rounds)return 'Allow at least one salary credit per roster spot.'
 if(cfg.keep>=cfg.rounds)return 'Leave at least one open draft spot.'
 if(cfg.opponents<1||cfg.opponents>=n)return 'Choose between 1 and '+(n-1)+' opponents.'
 if([cfg.opponents,cfg.keep,cfg.budget,cfg.faab].some(x=>!Number.isInteger(x)||x<0))return 'Use nonnegative whole numbers.'
}
const profile=p=>meta[p]||[values[p]?.pos?.[0]||'—',1]
const playerCost=p=>profile(p)[1]
const isOut=p=>/out|injured reserve|suspension|inactive/i.test(injury[p]||'')
function estimate(p){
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
 const pct=Math.max(0,Math.min(100,50+50*(row[2]-row[3])/Math.max(1,Math.abs(row[2])+Math.abs(row[3]))))
 return '<div class="tile matchF"><div class=rowX>'+badgeGM(a)+' <b>'+row[2]+' – '+row[3]+'</b> '+badgeGM(b)+'</div><div class=scoreTrack><i style="width:'+pct+'%"></i></div>'+(pts?'<small>Estimate '+x.proj+' – '+y.proj+' · '+(x.proj===y.proj?'Even':team(x.proj>y.proj?a:b)+' favored')+'</small>':'')+'</div>'
 })
 return '<h3>Game center · '+period+' '+(j+1)+'</h3><small>Scores refresh with league data. Estimates use reported totals plus one typical game per pending player. They exclude schedule and minutes remaining.</small>'+(cfg.format==='Guillotine'?survivors(j).alive.map(i=>'<p>'+team(i)+' · '+totals[i-1].score+'</p>').join(''):match.join(''))+'<details><summary>Player breakdown</summary>'+teamIds().map(i=>'<h3>'+team(i)+'</h3>'+activeFor(d,i,j).map(p=>'<p>'+esc(p)+' · '+(d.stats[p]?(pts?sum(rawScore(d,p,j))+' pts':'Recorded'):'Pending')+'</p>').join('')).join('')+'</details>'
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
 root.innerHTML='<h3>Week of '+esc(x.week)+'</h3><strong>'+(x.host?'Nick Torrey · '+show(x.host):'Waiting for Nick’s picks')+'</strong><p>'+(x.mine?'Your five · '+show(x.mine):x.locked?'No entry this week.':'Choose your five below.')+'</p>'+(x.mine&&x.host&&x.games?'Your margin · '+sum([total(x.mine),-total(x.host)])+' pts · provisional through reported games.':'')+(x.locked?' Entries locked.':integers(0,4).map(([i])=>'<label>Pick '+(i+1)+sel('np'+i,[['','Choose player'],...poolData.map(([p,pos])=>[p,p+' · '+pos])],x.mine?.[i])+'</label>').join('')+btn('saveN','Save five','accent'))
 on('saveN',()=>{const picks=integers(0,4).map(([i])=>$('np'+i).value);if(!picks.includes('')&&new Set(picks).size===5)load(next,picks);else warn('Choose five different players.')})
 }catch{root.textContent='Challenge unavailable. Try again.'}
 }
 panel.ontoggle=()=>{if(panel.open&&!request)load('no')}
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
const costOf=i=>sum(rosterOf(i).map(playerCost))
function hub(a,j,open){
 const c=d.rules.config,final=d.stage==='final',bb=c.format==='Best ball',mine=rosterOf(me),best=lineup(mine,c),ch=d.challenges?.[j],out=d.reserve?.[me]
 const v=document.createElement('div');a.prepend(v)
 const free=poolData.map(x=>x[0]).filter(p=>!d.picks.includes(p)&&!Object.values(d.reserve||{}).includes(p)&&!isOut(p)).sort((x,y)=>(values[y]?.v||0)-(values[x]?.v||0))
 const weak=[...mine].sort((a,b)=>estimate(a)-estimate(b))[0],fit=p=>(!c.budget||costOf(me)-playerCost(weak)+playerCost(p)<=c.budget)&&(!c.slots?.length||profile(p)[0]===profile(weak)[0])
 const add=free.find(p=>fit(p)&&estimate(p)>estimate(weak)),target=d.picks.filter(p=>!mine.includes(p)&&fit(p)&&estimate(p)>estimate(weak)).sort((p,q)=>estimate(p)-estimate(q))[0]
 v.innerHTML=(final?'<div class="xpBanner xpWin gmWin"><h2>🏆 '+esc(c.cup||'Full Scope Cup')+' · Season '+(d.yr||1)+' champion</h2>'+team(hall())+'</div>':'<details open><summary>Game center · '+esc(c.format||'Classic')+'</summary>'+gameCenter(j)+'</details>')+'<details class=tile><summary>Newsroom & power rankings</summary>'+awardsGM()+recaps()+'</details>'
 if(j){
 const last=d.past[j-1],order=teamIds().map(i=>[i,d.rules.mode==='Points'?points(last,i,j-1):sum(results(last,j-1).map(([u,w,x,y])=>u===i?x:w===i?y:0))]).sort((a,b)=>b[1]-a[1]),val=order.find(([i])=>i===me)[1],rank=order.findIndex(x=>x[1]===val)+1
 const lines=['OUR GM / '+sport,d.title,d.names[me-1],period+' '+j+'  •  Grade '+['A','B','C','D'][Math.floor(4*(rank-1)/d.size)],'#'+rank+'  /  '+val+(d.rules.mode==='Points'?' points':' category wins'),final?'Champion • '+d.names[hall()-1]:'THE FULL SCOPE']
 v.insertAdjacentHTML('beforeend','<p>'+esc(lines.slice(3,5).join(' · '))+'</p>'+btn('pngF','Download report card'))
 on('pngF',()=>{const pic=document.createElement('canvas');pic.width=1080;pic.height=720;const ctx=pic.getContext('2d'),g=ctx.createLinearGradient(0,0,1080,720);g.addColorStop(0,'#073947');g.addColorStop(1,'#5d133e');ctx.fillStyle=g;ctx.fillRect(0,0,1080,720);lines.forEach((s,i)=>{ctx.fillStyle=i%3?'white':'#8ffff0';ctx.font='bold '+(i===2?80:50)+'px system-ui';ctx.fillText(s,60,100+i*108,958)});const link=document.createElement('a');link.download='Our-GM-'+sport+'-'+j+'.png';link.href=pic.toDataURL();link.click()})
 }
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
 return configPlus(cfg)+guide()+'<p>Automatic scoring gives unmatched and inactive starters zero after all reported games finish. Uncheck to review before finalizing.</p>'+Object.entries(optionsF).map(([k,v])=>'<label><input type=checkbox id=opt'+k+' '+(cfg[k]==='yes'?'checked':'')+'> '+v+'</label>').join('')+'<h3>League rules</h3><div class=grid2>'+Object.entries(configFields).map(([k,v])=>{
 const choices=k==='trades'?['Off','Direct','Review']:k==='days'?(fb?[7]:[1,2,3]):null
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
 const val=p=>values[p]?.v
 if([...x,...y].some(p=>val(p)==null))return {html:'Ungraded · missing player statistics.',gap:Infinity}
 const give=sum(x.map(val)),get=sum(y.map(val)),delta=+(get-give).toFixed(2),gap=Math.abs(delta),fair=gap<=Math.max(.5,.05*Math.max(Math.abs(give),Math.abs(get)))
 const verdict=fair?'Balanced':team(delta>0?a:b)+' wins · '+team(delta>0?b:a)+' loses'
 const rate=n=>fair?'B':n>0?'A':gap>Math.max(Math.abs(get),Math.abs(give))*.25?'D':'C'
 return {gap,fair,html:'<strong>'+verdict+'</strong><br>'+team(a)+' · '+rate(delta)+' · '+(delta>0?'+':'')+delta+' '+metric()+'<br>'+team(b)+' · '+rate(-delta)+' · '+(delta<0?'+':'')+(-delta)+' '+metric()+'<br><small>Outgoing '+give+' · Incoming '+get+' · Balanced within 5% or 0.5. Based on per-game production, excluding bonuses, manual entries and injuries.</small>'}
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
 frame(edit?'Edit scoring':'Start a league',btn('cancelF','Back')+(edit?'':'<div class="tile flex">'+input('leagueTitle','League name',32)+input('teamTitle','Your team',24)+'<label>Teams <select id="sizeF">'+(fb?[2,4,6,8,10,12]:[4,6,8,10,12]).map(x=>'<option '+(x===8?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div>')+settings(edit?d.rules.config:defaults)+'<h3>Our GM scoring studio</h3><p>Start with a preset or build your own. You can edit the rules until the draft starts.</p><div class=flex>'+modes.map((v,i)=>btn('preset'+i,v)).join('')+'</div><div id="weights"></div>'+btn('createF',edit?'Save rules':'Create league','accent'))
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
function render(){
 const cfg=d.rules.config,r=d.rules,cat=r.mode==='Categories'
 frame(d.title,'<div class=flex>'+btn('backF','My leagues')+' '+btn('reloadF','Refresh')+' '+btn('copyF','Copy invite code')+'</div><strong>'+room+' · '+d.stage.toUpperCase()+'</strong><p>'+d.names.map((x,i)=>team(i+1)+(i===0?' ★':'')+(me===i+1?' (you)':'')).join(' · ')+'</p><details><summary>'+period+' matchups · '+r.mode+' · View rules</summary><p>'+Object.entries({...configFields,...optionsF}).map(([k,v])=>v+' = '+esc(cfg[k]|| (cfg[k]===0?0:'no'))).join('<br>')+'<br>Starting slots · '+esc(cfg.slots?.join(' ')||'Utility')+'. Opponents · '+(cfg.opponents||1)+'. Salary cap · '+(cfg.budget||'off')+'. Waiver budget · '+(cfg.faab||'rolling')+'. Keepers · '+(cfg.keep||0)+'.  Trades exchange one or two players per side. Review requires commissioner approval. The commissioner can pick for a team once its timer expires. Limits of four pending offers per team and 200 completed trades per season. Our GM scoring with commissioner overrides. Round robin with ties. '+(fb?'Weekly':'Recurring')+' locks follow Eastern time. Star denotes commissioner. Rules freeze at draft start.</p>'+labels.map((x,i)=>r.weights[i]?esc(x)+' '+(cat?r.weights[i]>0?'↑':'↓':r.weights[i]):'').filter(Boolean).join(' · ')+summaryRules(r)+'</p></details><div id="actionF"></div>')
 on('backF',lobby);on('reloadF',()=>call('view'));on('copyF',()=>copy(room))
 const a=$('actionF');leaders(r,box)
 if(!me){a.innerHTML=d.stage==='lobby'?input('nameF','Team name',24)+btn('joinF','Join league','accent'):'Draft already started.';on('joinF',()=>call('join',{name:$('nameF').value}));return}
 social(a);manageGM(a)
 if(d.stage==='lobby'){
 a.innerHTML='<p>'+d.names.length+' of '+d.size+' teams joined. Share your invite code. Refresh to see new teams. Draft order follows join order.</p>'+(me===1?btn('editF','Edit scoring')+(d.size===d.names.length?btn('draftF','Begin snake draft','accent'):''):'')
 on('editF',()=>editor(true));on('draftF',()=>{if(confirm('Lock scoring and begin the draft?'))call('draft')});return
 }
 if(d.stage==='draft'){
 const i=d.picks.length,until=Date.parse(d.tick)+cfg.clock*60000,can=owner(i)===me||me===1&&cfg.clock>0&&Date.now()>=until
 a.innerHTML='<h3 class=xpWin>Pick '+(i+1)+' / '+d.size*cfg.rounds+' · '+team(owner(i))+' on the clock</h3>'+esc(cfg.slots?.join(' ')||'Utility')+(cfg.budget?' · '+costOf(owner(i))+' / '+cfg.budget+' credits':'')+(cfg.clock?'Timer ends '+new Date(until).toLocaleString()+' · Refresh for commissioner override.<br>':'')+(can?input('searchF','Search name, team or position',60)+'<div id="poolF"></div>':'Refresh for the latest pick.')+'<h3>Draft log</h3>'+d.picks.map((p,j)=>'<div>'+(j+1)+'. '+team(owner(j))+' · '+esc(p)+'</div>').reverse().join('')
 a.insertAdjacentHTML('afterbegin','<div id=timeGM></div>');reminder();if(owner(i)===me)ring()
 if(!can)return
 const pool=(poolData.length?poolData:fb?baseline.players.filter(p=>['QB','WR','RB','TE'].includes(p[2])).map(p=>[p[1],p[2],p[0]]):s.roster.map(p=>[p.name,sheet(p)?.[2],sheet(p)?.[0]||p.owner])).filter(p=>!d.picks.includes(p[0])).sort((a,b)=>(values[a[0]]?.rank||9999)-(values[b[0]]?.rank||9999))
 function filter(){const rows=pool.filter(p=>p.join(' ').toLowerCase().includes($('searchF').value.toLowerCase().trim())).slice(0,24)
 $('poolF').innerHTML=rows.map((p,j)=>'<div class=rowX>'+(values[p[0]]?'#'+values[p[0]].rank+' · '+values[p[0]].v+' · ':'')+note(p[0])+(injury[p[0]]?' · ⚠ '+esc(injury[p[0]]):'')+btn('pF'+j,'Draft')+'</div>').join('')||'No matches'
 rows.forEach((p,j)=>on('pF'+j,()=>{if(confirm('Draft '+p[0]+'?'))call('pick',{turn:i,player:p[0]})}))}
 $('searchF').oninput=filter;filter();return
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
 box.showModal()
 try{init();lobby()}catch{warn('Allow browser storage to manage your league.');return}
 const ticket=++loadId
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act:'feed',room:'',payload:{}})
 if(ticket!==loadId)return
 poolData=out.pool||[];meta=Object.fromEntries(poolData.map(([p,x,y])=>[p,[x,y]]));injury=out.health||{};checked=out.checked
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
})
let dirty=false
box.addEventListener('input',()=>dirty=true)
box.addEventListener('close',()=>{d=null;dirty=false;loadId++})
setInterval(async()=>{
 if(!box.open||!d||document.hidden||busy||(dirty&&d.stage!=='draft')||!me||!['season','draft','lobby'].includes(d.stage))return
 const was=d,oldRoom=room
 try{
 const out=await requestData('scope_club',{sport_id:sport,secret,act:'view',room:oldRoom,payload:{}})
 if(busy||(dirty&&d.stage!=='draft')||d!==was||!box.open||oldRoom!==room||!out.data||!out.me||JSON.stringify(out.data)===JSON.stringify(d))return
 const y=box.scrollTop;d=out.data;me=out.me;render();box.scrollTop=y
 }catch{warn('Live refresh unavailable. Use Refresh to retry.')}
},12000)
if(new URLSearchParams(location.search).get("fantasy")==="1")$("fantasyOpen").click()
})()
