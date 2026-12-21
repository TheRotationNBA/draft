;(()=>{
const home=document.getElementById('home')
const back=document.querySelector('#fanControls a[href="./football.html#home"]')
if(back){
 back.id='scopeBack'
 back.textContent='← Home'
 document.body.prepend(back)
}
const style=document.createElement('style')
style.textContent=`
@media(prefers-reduced-motion:no-preference){html:has(#home:not([hidden])){scroll-behavior:smooth}}
#scopeBack{display:flex;width:max-content;align-items:center;margin:8px 12px;padding:0 17px;min-height:44px;border-radius:10px;background:#88f8ed;color:#041d2e;font:800 16px system-ui;text-decoration:none}
#scopeBack:hover,#scopeBack:focus-visible{background:white}
body:has(#home:not([hidden])) #scopeBack{display:none}
#home nav a:first-child,#home nav a:last-child{min-height:clamp(120px,12vw,176px);background:linear-gradient(98deg,var(--shade) 47%,transparent 68%),var(--shot) right var(--pos)/53% auto no-repeat,var(--shade)}
#home nav a:first-child{--shade:#400e27;--pos:10%;--shot:url("https://images.unsplash.com/photo-1773161009810-3625731b769f?w=850&auto=format&q=85")}
#home nav a:last-child{--shade:#05373f;--pos:42%;--shot:url("https://images.unsplash.com/photo-1759022484952-b52cdb701708?w=850&auto=format&q=85")}
@media(min-width:741px){#home .issues{grid-template-columns:repeat(2,1fr)}}
@media(min-width:980px){#home .issues{grid-template-columns:repeat(4,1fr)}}
`
document.head.append(style)
const issues=home?.querySelector('.issues')
if(issues && !issues.querySelector('a[href="https://substack.com/redirect/77a6357d-9c21-47f5-86b3-0658d52d3c27"]')){
 issues.insertAdjacentHTML('afterbegin','<a style="--ink:#93edff" href="https://substack.com/redirect/77a6357d-9c21-47f5-86b3-0658d52d3c27" target="_blank" rel="noopener">December 2026<b>VOL. 04</b>Read issue →</a>')
}
})();
(()=>{
'use strict'
const el=id=>document.getElementById(id),nfl=!!el('app'),sport=nfl?'NFL':'NBA',lg=sport.toLowerCase()
const bar=el('fanControls')
if(!bar)return
const css=document.createElement('style')
css.textContent=`
#fanControls{gap:6px}#fanControls button.playGM,#gmroom button.hot{color:#060d18;background:linear-gradient(110deg,#71ffe3,#72caff);font-weight:900;border-color:#60edff}
#gmroom{background:radial-gradient(ellipse at top left,#182e49,transparent 55%),#080d19;color:#fff;border:1px solid #58708a;border-radius:18px;width:min(700px,94vw);padding:18px;max-height:88dvh;margin:auto;box-sizing:border-box;font:15px/1.5 system-ui}
#gmroom::backdrop{background:#020617dc;backdrop-filter:blur(5px)}
#gmroom h2{font:950 italic clamp(24px,5vw,38px)/1.05 Arial;letter-spacing:-1px;margin:14px 0;color:#fff}
#gmroom .lbl,#gmTicker strong{font-weight:900;letter-spacing:.12em;color:#68ffeb;font-size:12px}
#gmroom button,#gmroom input,#gmroom a.gmLink,#gmTicker button{background:#15243c;color:white;border:1px solid #4e637e;border-radius:9px;font:700 14px system-ui;padding:11px;cursor:pointer;min-height:40px;width:auto;box-sizing:border-box}
#gmroom button:disabled{opacity:.55;cursor:default}
#gmroom button:hover,#gmTicker button:hover{border-color:#fff}
#gmroom .gmrow,#gmroom .gmbar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:10px 0}
#gmroom .gmrow strong{width:45px}
#gmroom .gmrow button{flex:1;min-width:0;padding:10px 3px;font-size:13px}
#gmroom .gmrow button b{display:block;color:#66ffef;margin:4px}
#gmroom .gmrow button[aria-pressed=true]{background:#452342;box-shadow:inset 0 0 0 2px #ff569f;border-color:#ff569f}
#gmroom #gmStatus{color:#ffbd78;overflow-wrap:anywhere}
#gmroom .gmstats{background:#050c18;padding:13px;border-left:4px solid #ff3891;margin:14px 0;font-weight:bold}
#gmroom p{font-size:14px;color:#dae6f7}
#gmroom #gmKey{display:block;width:100%;cursor:text}
#gmroom canvas{width:min(100%,380px);display:block;margin:12px auto;border-radius:12px}
#gmTicker{display:flex;align-items:center;gap:9px;background:#0c1727;border:1px solid #2c435a;padding:7px 11px;border-radius:10px;margin:6px auto 14px;max-width:1180px;text-align:left}
#gmTicker a{flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;color:#e0eeff;text-decoration:none;font:600 13px/1.45 system-ui}
#gmTicker a:hover{text-decoration:underline}#gmTicker button{padding:6px;font-size:12px}
@media(max-width:520px){#gmroom{padding:12px}#gmroom .gmrow{gap:4px}#gmroom .gmrow strong{width:100%}#gmTicker{flex-wrap:wrap}#gmTicker a{flex-basis:100%;order:3;-webkit-line-clamp:3}#gmTicker strong{margin-right:auto}#fanControls button,#fanControls a{padding:7px 8px;font-size:12px}}
`
document.head.append(css)
bar.insertAdjacentHTML('afterbegin','<button class="playGM" id="gmPlay">GM Challenge</button><button id="gmCards">Report cards</button><button id="gmSave">Cloud saves</button>')
bar.insertAdjacentHTML('afterend',`<div id="gmTicker"><strong>${sport} MOVES</strong><a id="wireStory" target="_blank" rel="noopener" href="https://www.espn.com/${lg}/transactions">View transactions on ESPN →</a><button id="wirePause" hidden>Pause</button><button id="wireNext" hidden>Next →</button></div>`)
const dlg=document.createElement('dialog')
dlg.id='gmroom';dlg.setAttribute('aria-labelledby','gmTitle')
dlg.innerHTML='<button style="float:right" id="gmClose">Close ×</button><span class="lbl">THE FULL SCOPE &nbsp; / &nbsp; '+sport+'</span><h2 id="gmTitle"></h2><div id="gmBody"></div><p id="gmStatus" role="status"></p>'
document.body.append(dlg)
el('gmClose').onclick=()=>dlg.close()
const status=v=>el('gmStatus').textContent=v
function openRoom(title,html){
 if(nfl)stop();else pauseDraft()
 el('gmTitle').textContent=title;el('gmBody').innerHTML=html;status('')
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
let feeds=[],ix=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function headline(){
 const row=feeds[ix];if(!row)return
 el('wireStory').textContent=row[0]+' · '+row[1]+' — '+row[2]
 el('wireStory').title=el('wireStory').textContent
 el('wirePause').hidden=el('wireNext').hidden=false
 el('wirePause').textContent=paused?'Play':'Pause'
}
async function refresh(){
 for(const url of ['https://raw.githubusercontent.com/TheRotationNBA/draft/main/scope-wire.json','./scope-wire.json']){
 try{
 const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(6000)})
 const a=(await r.json())[lg]
 if(!a?.length)continue
 feeds=a;ix=0;headline();return
 }catch{}
 }
}
el('wireNext').onclick=()=>{if(feeds.length){ix=(ix+1)%feeds.length;headline()}}
el('wirePause').onclick=()=>{paused=!paused;headline()}
setInterval(()=>{if(!document.hidden&&!paused&&!dlg.open&&!el('gmTicker').matches(':hover,:focus-within')&&!document.documentElement.classList.contains('paused'))el('wireNext').click()},12000)
setInterval(()=>{if(!document.hidden&&!paused)refresh()},900000)
refresh()
const positions=nfl?['QB','WR','OT','EDGE','CB']:['PG','SG','SF','PF','C']
const styles=nfl?['Arm • Reads • Legs','Speed • Hands • Size','Anchor • Power • Feet','Burst • Motor • Power','Press • Range • Zone']:['Creator • Floor general • Stopper','Slasher • Two-way • Shooter','Scorer • Wing • Defender','Stretch • Switch • Glass','Star • Roller • Rim']
const cost=[29,19,11,27,23,13,31,18,10,25,21,12,32,20,9],attack=[19,13,7,17,11,9,18,10,5,13,9,6,16,12,4],cover=[10,12,9,13,16,6,15,13,10,17,16,11,18,12,12]
let choices=Array(5).fill(-1),key='fullscope-contest-'+lg
try{const saved=localStorage.getItem(key);if(/^[012]{5}$/.test(saved))choices=saved.split('').map(Number)}catch{}
function slot(i,v){return nfl?14-3*i-v:3*i+v}
function totals(){
 let a=0,b=0,c=0
 choices.forEach((v,i)=>{if(v>=0){let j=slot(i,v);a+=attack[j];b+=cover[j];c+=cost[j]}})
 return {a,b,c,score:a+b+Math.min(a,b),valid:c<=100&&!choices.includes(-1)}
}
function tally(){
 const {a,b,c,score,valid}=totals()
 el('gmStats').textContent=c+'/100 credits · '+a+' impact · '+b+' reliability · '+score+' pts'+(c>100?' · Over by '+(c-100):'')
 el('gmSubmit').disabled=el('gmPoster').disabled=!valid
 for(const btn of dlg.querySelectorAll('[data-role]'))btn.setAttribute('aria-pressed',choices[btn.dataset.role]===+btn.dataset.choice)
 if(valid)try{localStorage.setItem(key,choices.join(''))}catch{}
 status('')
}
function challenge(){
 openRoom('BUILD YOUR FIVE',`<p>${nfl?'Choose five franchise cornerstones':'Build a starting five'} for 100 credits. Pick one profile per row. Score both ratings plus a bonus equal to the lower total. These are game ratings.</p><div class="lbl">CREDITS &nbsp; / &nbsp; IMPACT + RELIABILITY</div>`+positions.map((p,i)=>'<div class="gmrow"><strong>'+p+'</strong>'+styles[i].split(' • ').map((name,v)=>{let j=slot(i,v);return '<button data-role="'+i+'" data-choice="'+v+'">'+name+'<b>'+cost[j]+' cr</b>'+attack[j]+' + '+cover[j]+'</button>'}).join('')+'</div>').join('')+`<div class="gmstats" id="gmStats"></div><div class="gmbar"><button class="hot" id="gmSubmit">Post score</button><button id="gmPoster">Make card</button><button id="gmRank">All-time standings</button><button id="gmClear">Reset</button></div><p>Posting shares your best score publicly under a generated GM number for this browser. No name or email. One best per sport per browser ID.</p>`)
 for(const btn of dlg.querySelectorAll('[data-role]'))btn.onclick=()=>{choices[btn.dataset.role]=+btn.dataset.choice;tally()}
 el('gmClear').onclick=()=>{choices.fill(-1);try{localStorage.removeItem(key)}catch{}tally()}
 el('gmRank').onclick=()=>leagueTable(false)
 el('gmSubmit').onclick=()=>leagueTable(true)
 el('gmPoster').onclick=()=>poster('GM CHALLENGE',totals().score+' PTS',positions.map((p,i)=>p+'   /   '+styles[i].split(' • ')[choices[i]]+'   ·   '+cost[slot(i,choices[i])]+' credits'),challenge)
 tally()
}
el('gmPlay').onclick=challenge
async function leagueTable(post){
 if(post&&!totals().valid)return
 let params={league_id:sport}
 try{
 if(post){
 let ticket=localStorage.getItem('scopeGMid')
 if(!ticket){ticket=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('scopeGMid',ticket)}
 params={...params,ticket,lineup:choices.join('')}
 }
 status('Checking standings…')
 const r=await requestData('rotation_contest',params)
 if(!dlg.open||!el('gmRank'))return
 if(post)localStorage.setItem('scopeGMname',r.mine)
 openRoom('ALL-TIME STANDINGS','<p>Top 25 · '+sport+' GM Challenge · best score per browser ID. Equal scores are ordered by first achievement.</p><div id="gmRanks"></div><button class="hot" id="gmBack">Back to challenge</button>')
 const me=localStorage.getItem('scopeGMname')
 if(me)el('gmRanks').textContent='You · GM '+me+(post?' · Scored '+r.points:'')
 if(!r.leaders.length)el('gmRanks').textContent='Be the first to post a score.'
 r.leaders.forEach(([id,score],i)=>{let row=document.createElement('p');row.textContent='#'+(i+1)+'    GM '+id+'    ·    '+score+' pts';if(id===me)row.style.color='#61ffe4';el('gmRanks').append(row)})
 el('gmBack').onclick=challenge
 }catch{status('Standings unavailable. Check your connection and browser storage. Your lineup is still here.')}
}
function poster(title,hero,lines,back){
 openRoom('YOUR REPORT CARD','<canvas width="1080" height="1350" aria-label="Report card"></canvas><div class="gmbar"><button id="gmDown" class="hot">Download PNG</button><button id="gmShare">Share</button><button id="gmBack">Back</button></div>')
 const canvas=dlg.querySelector('canvas'),c=canvas.getContext('2d')
 const pink=nfl?'#ff4199':'#ff314d',accent=nfl?'#5affe1':'#ffbd63'
 let grad=c.createLinearGradient(0,0,1080,1350);grad.addColorStop(0,nfl?'#0c5852':'#621e31');grad.addColorStop(.38,'#091125');grad.addColorStop(1,'#03060e')
 c.fillStyle=grad;c.fillRect(0,0,1080,1350)
 c.strokeStyle='#ffffff12';c.lineWidth=3
 for(let x=-1700;x<1180;x+=56){c.beginPath();c.moveTo(x,1350);c.lineTo(x+1030,0);c.stroke()}
 c.save();c.translate(905,250);c.rotate(-.55);c.strokeStyle=accent;c.lineWidth=13;c.globalAlpha=.42
 c.beginPath();c.ellipse(0,0,nfl?255:204,nfl?147:204,0,0,Math.PI*2);c.stroke()
 if(nfl){c.beginPath();c.moveTo(-130,0);c.lineTo(130,0);for(let x=-104;x<=104;x+=35){c.moveTo(x,-29);c.lineTo(x,29)}c.stroke()}
 else{c.beginPath();c.moveTo(-204,0);c.lineTo(204,0);c.moveTo(0,-204);c.lineTo(0,204);for(let d of [-1,1]){c.moveTo(d*128,-157);c.quadraticCurveTo(d*10,0,d*128,157)}c.stroke()}c.restore()
 const txt=(v,x,y,sz,col='#fff',max=944)=>{c.font='900 '+sz+'px Arial';c.fillStyle=col;c.fillText(String(v),x,y,max)}
 c.fillStyle=accent;c.fillRect(0,0,1080,18)
 txt(nfl?'THE FULL SCOPE   /   NFL':'THE ROTATION   /   NBA',68,105,39,accent)
 txt(title,68,205,65);txt(hero,60,383,144,'white',930)
 c.fillStyle=pink;c.fillRect(68,436,944,10)
 lines.slice(0,8).forEach((line,i)=>{
 c.fillStyle=i%2?'#182340':'#111c33';c.fillRect(68,478+i*84,944,79)
 const t=String(line);txt(t.length>52?t.slice(0,51)+'…':t,90,530+i*84,36,i===0?accent:'#fff',895)
 })
 txt('SIMULATION   /   THE FULL SCOPE',68,1227,29,accent)
 txt('therotationnba.github.io/draft/',68,1290,39)
 el('gmBack').onclick=back
 const file=lg+'-gm-card.png'
 el('gmDown').onclick=()=>{const a=document.createElement('a');a.href=canvas.toDataURL();a.download=file;a.click()}
 el('gmShare').onclick=()=>canvas.toBlob(async blob=>{
 try{const files=[new File([blob],file,{type:'image/png'})];if(navigator.canShare?.({files}))await navigator.share({files,title});else{el('gmDown').click();status('Downloaded for sharing.')}}catch(e){if(e.name!=='AbortError')status('Use Download PNG to share this card.')}
 })
}
function cards(){
 const teams=nfl?[...new Set(owners.slice(0,historyP.length))]:[...new Set(s.picks.filter(x=>x.player).map(x=>x.owner))]
 openRoom('REPORT CARDS','<p>Choose a team with at least one draft pick or share the grades from your most recent completed trade.</p><div class="gmbar"><select aria-label="Report team" id="gmTeam"></select><button class="hot" id="gmDraftCard">Draft grades</button><button id="gmDealCard">Trade grades</button></div><p>Cards include up to eight highlights. Review the image before sharing.</p>')
 let field=el('gmTeam')
 teams.forEach(k=>field.add(new Option(k,k)))
 const t=nfl?mine:s.control[0];if(teams.includes(t))field.value=t
 el('gmDraftCard').onclick=()=>{
 const k=field.value;if(!k)return status('Draft a player first.')
 let picks=nfl?historyP.flatMap((n,i)=>owners[i]===k?[[n,i]]:[]):s.picks.filter(p=>p.owner===k&&p.player&&s.players.includes(p.player))
 if(!picks.length)return status('No graded picks for this team.')
 const v=picks.map(p=>nfl?pickScore(p[1],p[0]):nbaPickScore(p))
 poster('2027 DRAFT   /   '+k,'GRADE '+grade(v.reduce((a,b)=>a+b,0)/v.length),picks.map((p,i)=>nfl?'#'+(p[1]+1)+'   '+B[p[0]][0]+' · '+B[p[0]][1]+'   /   '+grade(v[i]):'#'+p.n+'   '+p.player+'   /   '+grade(v[i])),cards)
 }
 el('gmDealCard').onclick=()=>{
 const div=document.createElement('div')
 if(nfl)div.innerHTML=log[0]||''
 const text=nfl?div.textContent:s.history.at(-1)||''
 const rows=nfl?[...text.matchAll(/([A-Z]{2,3}) ([ABCDF]\+?) · (\d+) in \/ (\d+) out/g)].map(m=>m[1]+'   '+m[2]+'     '+m[3]+' in / '+m[4]+' out'):[...text.matchAll(/([A-Z]{3}) · Model grade ([ABCDF]\+?) · ([^(\n]+)/g)].map(m=>m[1]+'   '+m[2]+'     '+m[3])
 if(!rows.length)return status('Complete a graded trade first.')
 const assets=nfl?text.split(' · ').filter(x=>x.includes('→')).map(x=>x.split('→')[0].trim()):text.split('\n').filter(x=>x.includes('→'))
 poster(text.startsWith('Sandbox')?'SANDBOX TRADE':'TRADE GRADES',rows.length+' TEAMS',rows.concat(assets),cards)
 }
}
el('gmCards').onclick=cards
let session=null
const encode=a=>{let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(out)}
const decode=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0))
function valid(d){
 const team=t=>typeof t==='string'&&Object.hasOwn(T,t)
 const pick=j=>Number.isInteger(j)&&j>=0&&j<B.length
 return d?.date===activeDate&&d.boardIds?.length===B.length&&d.boardIds.every((id,j)=>B[j][7]===id)&&team(d.mine)&&team(d.team)&&Array.isArray(d.owners)&&d.owners.length===P.length&&d.owners.every(team)&&[32,P.length].includes(d.limit)&&d.historyP.length<=d.limit&&new Set(d.historyP).size===d.historyP.length&&d.historyP.every(pick)&&d.pins.every(pick)&&['rank','balanced','need'].includes(d.strategy)&&d.moves.every(([id,t])=>Number.isInteger(id)&&team(t))&&Object.keys(T).every(t=>Number.isFinite(d.space[t]))&&d.notes.every(x=>typeof x==='string')
}
function cloud(){
 if(!nfl){const l=el('locker');for(let p=l;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;location.hash='saved';l.scrollIntoView({block:'center'});return}
 openRoom('FOOTBALL CLOUD SAVE',`<p>Create an encrypted copy of your draft and applied trades on Supabase. Keep the private code somewhere safe. Anyone with it can open or change this save.</p><p>On a second device, open the same roster date (${activeDate}), enter the code and select Restore. Updates are manual. Creating a new code leaves earlier saves intact.</p><input id="gmKey" type="password" autocomplete="off" aria-label="Private football code" placeholder="Private football code"><div class="gmbar"><button class="hot" id="gmNew">Create code</button><button id="gmCopy">Copy code</button><button id="gmRestore">Restore</button><button id="gmUpdate">Update</button><button id="gmDelete">Delete cloud copy</button></div>`)
 el('gmKey').value=session?.code||''
 el('gmCopy').onclick=async()=>{const f=el('gmKey');if(!f.value)return status('Create a code first.');try{await navigator.clipboard.writeText(f.value);status('Private code copied.')}catch{f.type='text';f.select();status('Copy the selected code manually.')}}
 for(const mode of ['New','Restore','Update','Delete'])el('gm'+mode).onclick=async()=>{
 const field=el('gmKey')
 try{
 let code=field.value.trim()
 if(mode==='New'){
 if(code&&!confirm('Create another save? Keep your old code for access.'))return
 code='NFL-'+encode(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
 }
 if(!/^NFL-[a-zA-Z0-9_-]{43}$/.test(code))return status('Enter the full NFL code.')
 if(['Update','Delete'].includes(mode)&&session?.code!==code)return status('Restore this code first.')
 dlg.querySelectorAll('button').forEach(b=>b.disabled=true)
 field.disabled=true;status('Connecting…')
 const bytes=decode(code.slice(4).replaceAll('-','+').replaceAll('_','/')+'=')
 const access_key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))),i=>i.toString(16).padStart(2,'0')).join('')
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt'])
 if(mode==='Delete'){
 if(!confirm('Permanently delete this football cloud save?'))return status('Cancelled.')
 if(!await requestData('rotation_remove',{access_key,expected:session.rev}))throw Error('Deletion failed.')
 field.value='';session=null;return status('Cloud copy deleted.')
 }
 if(mode==='Restore'){
 const r=await requestData('rotation_sync',{access_key});if(!r)return status('Check the code.')
 const a=decode(r.body),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12)},key,a.slice(12))
 const d=JSON.parse(new TextDecoder().decode(raw))
 if(!valid(d))return status('This save needs a matching football roster and draft board.')
 if(!confirm('Replace the current simulation with this cloud copy? Your local save stays intact.'))return status('Cancelled.')
 recall(d);session={code,rev:r.rev};return dlg.close()
 }
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(footballSnapshot())))
 const a=new Uint8Array(data.byteLength+12);a.set(iv);a.set(new Uint8Array(data),12)
 const r=await requestData('rotation_sync',{access_key,body:encode(a),expected:mode==='New'?0:session.rev})
 session={code,rev:r.rev};field.type='password';field.value=code;status('Saved version '+r.rev+'. Copy and keep your private code.')
 }catch(e){status(e.message||'Save unavailable. Try your local save.')}
 finally{field.disabled=false;dlg.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
}
el('gmSave').onclick=cloud
})()
