/* Shared ESPN game box scores; originally part of clubhouse.js. */
;(()=>{
'use strict'
const $=id=>document.getElementById(id)
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const boxDialog=document.createElement('dialog')
boxDialog.id='scopeBox';boxDialog.setAttribute('aria-label','Game box score')
document.body.append(boxDialog)
const boxCSS=document.createElement('style')
boxCSS.textContent=`
.fsGames .boxPair{display:flex;flex-direction:column;gap:3px;scroll-snap-align:start}
.fsGames .boxPair>button:first-child{flex:1}
.fsGames .boxPair .seeBox,#arenaModal .seeBox{color:#81ffdf;background:#102b39;border:1px solid #377774;font:800 13px system-ui;min-height:35px;text-align:center;border-radius:8px;cursor:pointer}
#arenaModal .seeBox{padding:8px 14px;margin:4px}
.fsGames .boxPair .seeBox:hover,#arenaModal .seeBox:hover{background:#184858}
#scopeBox{width:min(960px,96vw);max-width:96vw;max-height:91dvh;box-sizing:border-box;padding:0;margin:auto;border:1px solid #51889f;border-radius:15px;background:#091427;color:#f2f8ff;font:15px/1.45 system-ui;overscroll-behavior:contain;overflow:auto}
#scopeBox::backdrop{background:#030b18d9;backdrop-filter:blur(6px)}
#scopeBox .bxHead{position:sticky;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:4px;background:linear-gradient(105deg,#172846,#103f4a);padding:10px 12px}
#scopeBox .bxHead strong{font-size:clamp(14px,2vw,20px)}
#scopeBox button{background:#112a41;color:white;border:1px solid #567189;padding:10px;border-radius:8px;font:700 14px system-ui;cursor:pointer}
#scopeBox button[aria-pressed=true]{background:#85f5df;color:#062539}
#scopeBox .bxMain{padding:12px}
#scopeBox .bxTabs{display:flex;gap:5px;margin:12px 0}
#scopeBox .bxTabs button{flex:1}
#scopeBox .bxGrid{overflow-x:auto;border-radius:9px;border:1px solid #344960;max-width:100%;margin:9px 0 15px}
#scopeBox table{border-collapse:separate;border-spacing:0;width:100%;font:14px system-ui;font-variant-numeric:tabular-nums;color:#edf5ff}
#scopeBox :is(th,td){text-align:right;white-space:nowrap;padding:9px;border:0;border-bottom:1px solid #24354e;background:#0d1d30}
#scopeBox tr:nth-child(even) :is(td,th){background:#112640}
#scopeBox tr>:first-child{position:sticky;left:0;text-align:left;max-width:40vw;white-space:normal;min-width:95px;overflow-wrap:anywhere;box-shadow:2px 0 #314258}
#scopeBox thead th{color:#8cfbe3;background:#16344a}
#scopeBox h3{font:800 16px system-ui;color:#ffb78f;text-transform:capitalize;margin:12px 0 5px}
#scopeBox small{display:block;font:13px/1.5 system-ui;color:#c6d5e6}
#scopeBox a{color:#85f5df}
#scopeBox .bxStatus{color:#93ffe6;font-weight:800}
`
document.head.append(boxCSS)
let bxTimer,bxRequest,bxVersion=0
function stopBox(){clearInterval(bxTimer);bxRequest?.abort();bxVersion++}
boxDialog.addEventListener('close',stopBox)
function showBox(g){
 if(!g||!/^\d+$/.test(g.id)||!['NBA','NFL'].includes(g.s))return
 stopBox()
 const version=bxVersion,league=g.s.toLowerCase(),url='https://site.api.espn.com/apis/site/v2/sports/'+(league==='nba'?'basketball/nba':'football/nfl')+'/summary?event='+g.id
 boxDialog.innerHTML='<div class="bxHead"><strong>'+g.s+' · '+h(g.a)+' at '+h(g.b)+'</strong><button id="bxRefresh">Refresh</button><button id="bxExit">Close ×</button></div><div class="bxMain"><div class="bxStatus" id="bxState" role="status">Loading game…</div><small id="bxTime"></small><div id="bxLine"></div><div class="bxTabs" id="bxTabs"></div><div id="bxData"></div><small>ESPN · Stats can lag the broadcast. A dash means no figure was reported. Swipe tables for more columns.</small><a rel="noopener" target="_blank" href="https://www.espn.com/'+league+'/boxscore/_/gameId/'+g.id+'">Full box score on ESPN ↗</a></div>'
 boxDialog.showModal();boxDialog.scrollTop=0
 $('bxExit').onclick=()=>boxDialog.close()
 let data,sides,selected='teams',loading=false
 const val=x=>x==null||x===''?'—':h(x)
 function grid(title,cols,rows){
  if(!rows.length)return ''
  return '<div class="bxGrid" tabindex="0"><table aria-label="'+h(title)+'"><thead><tr>'+cols.map(c=>'<th scope="col">'+val(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope="row">'+val(r[0])+'</th>'+cols.slice(1).map((_,i)=>'<td>'+val(r[i+1])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 }
 function paintStats(){
  const host=$('bxData'),offsets=Array.from(host.querySelectorAll('.bxGrid'),x=>x.scrollLeft)
  for(const b of $('bxTabs').children)b.setAttribute('aria-pressed',String(b.dataset.side===selected))
  const stats=data.boxscore||{}
  let html=''
  if(selected==='teams'){
   const pairs=sides.map(s=>stats.teams?.find(t=>String(t.team.id)===String(s.team.id))?.statistics||[])
   const names=new Map(pairs.flat().map(x=>[x.name,x.label||x.name]))
   html=grid('Team totals',['Team totals',...sides.map(x=>x.team.abbreviation)],Array.from(names,([k,label])=>[label,...pairs.map(list=>list.find(z=>z.name===k)?.displayValue)]))
  }else{
   const groups=stats.players?.find(t=>String(t.team.id)===selected)?.statistics||[]
   for(const group of groups){
    const rows=(group.athletes||[]).filter(x=>x.stats?.length).map(x=>[x.athlete?.displayName||x.athlete?.shortName,...x.stats])
    if(!rows.length)continue
    const name=group.text||group.name||'Player stats'
    if(group.totals?.length)rows.push(['Total',...group.totals])
    html+='<h3>'+h(name)+'</h3>'+grid(name,['Player',...(group.labels||group.keys||[])],rows)
   }
  }
  host.innerHTML=html||'<p>These stats have not been reported yet. Try Refresh or open ESPN below.</p>'
  host.querySelectorAll('.bxGrid').forEach((x,i)=>x.scrollLeft=offsets[i]||0)
 }
 async function refresh(){
  if(loading||version!==bxVersion||!boxDialog.open)return
  loading=true;$('bxRefresh').disabled=true
  const ctrl=bxRequest=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000)
  try{
   const response=await fetch(url,{signal:ctrl.signal,cache:'no-store',credentials:'omit'})
   if(!response.ok)throw Error()
   const d=await response.json(),c=d.header?.competitions?.[0]
   if(version!==bxVersion||!boxDialog.open)return
   if(String(d.header?.id)!==String(g.id)||c?.competitors?.length!==2)throw Error()
   data=d;sides=c.competitors.slice().sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home'))
   const n=Math.max(4,...sides.map(x=>x.linescores?.length||0)),q=Array.from({length:n},(_,i)=>i<4?'Q'+(i+1):i===4?'OT':'OT'+(i-3))
   $('bxLine').innerHTML=grid('Score by quarter',['Team','Total',...q],sides.map(x=>[x.team.abbreviation,x.score,...q.map((_,i)=>x.linescores?.[i]?.displayValue)]))
   const status=c.status?.type||{}
   $('bxState').textContent=(status.shortDetail||status.description||'Game status unavailable')+' · '+sides.map(x=>x.team.abbreviation+' '+(x.score??'—')).join(' / ')
   $('bxTime').textContent='Checked '+new Date().toLocaleTimeString()+(status.completed?'':' · Checks every 30 seconds while open')
   if(!$('bxTabs').children.length){
    for(const [id,text] of [['teams','Teams'],...sides.map(x=>[String(x.team.id),x.team.abbreviation+' players'])]){
     const b=document.createElement('button');b.dataset.side=id;b.textContent=text;b.onclick=()=>{selected=id;paintStats()};$('bxTabs').append(b)
    }
   }
   paintStats()
   if(status.completed)clearInterval(bxTimer)
  }catch{
   if(version===bxVersion&&boxDialog.open)$('bxState').textContent=data?'Refresh failed · Showing earlier figures':'Stats unavailable · Retry or open ESPN below'
  }finally{clearTimeout(timer);loading=false;if(version===bxVersion)$('bxRefresh').disabled=false}
 }
 $('bxRefresh').onclick=refresh
 bxTimer=setInterval(()=>{if(!document.hidden)refresh()},30000);refresh()
}

window.rotationShowBox=showBox
})()
