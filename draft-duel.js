;(()=>{
'use strict';
const apiURL='https://ttgtgkurnnfimdwaknsb.supabase.co/rest/v1/rpc/scope_club',key='sb_publishable_AjIGZqCtPEHAzMN4bxMlQQ_Jm7TIXwh',tokenKey='scopeDraftDuelManagerV1',savedKey='scopeDraftDuelRoomV1';
const $=s=>document.querySelector(s),root=$('#duel-content'),message=$('#duel-message'),params=new URLSearchParams(location.search);
const E=(tag,t='',cls='')=>{const x=document.createElement(tag);if(t!==''&&t!=null)x.textContent=String(t);if(cls)x.className=cls;return x};
const put=(x,...kids)=>{x.append(...kids.filter(Boolean));return x};
const btn=(t,f,cls='',disabled=false)=>{let b=E('button',t,cls);b.type='button';b.disabled=disabled;b.onclick=f;return b};
const card=(h,...kids)=>put(E('section','','st-panel'),E('h2',h),...kids);
const note=t=>E('p',t,'duel-note'),control=(...kids)=>put(E('div','','duel-controls'),...kids);
const input=(label,value='',max=24)=>{const f=E('input');f.value=value;f.maxLength=max;f.setAttribute('aria-label',label);f.autocomplete='off';return [put(E('label',label),f),f]};
const read=k=>{try{return localStorage.getItem(k)}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
let memoryToken='',saved;try{saved=JSON.parse(read(savedKey)||'null')}catch{}
const validRoom=x=>/^[A-F0-9]{16}$/.test(x||'');
let league=['NBA','NFL'].includes(params.get('league'))?params.get('league'):['NBA','NFL'].includes(saved?.league)?saved.league:'NBA';
let room=validRoom(params.get('room'))?params.get('room'):saved?.league===league&&validRoom(saved.room)?saved.room:'',state=null,me=0,pool=[],poolChecked='',loading=false,revision=0,search='',position='',limit=40,formName='',feedStamp=0,refreshTask=null,actionBusy=false;
function token(){let t=read(tokenKey)||memoryToken;if(!/^[a-f0-9]{64}$/.test(t||'')){t=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');memoryToken=t;write(tokenKey,t)}return t}
async function api(act,payload={},id=room,l=league){const r=await fetch(apiURL,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({sport_id:l,secret:token(),act,room:id,payload}),signal:AbortSignal.timeout(14000),credentials:'omit'});const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'Draft service unavailable');return d}
function status(t,bad=false){message.replaceChildren(t?E('div',t,'duel-status'+(bad?' alert':'')):E('span'))}
function syncURL(){const url=new URL(location.href);url.searchParams.set('league',league);if(room)url.searchParams.set('room',room);else url.searchParams.delete('room');history.replaceState(null,'',url);document.querySelectorAll('[data-duel-league]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.duelLeague===league)))}
function invite(){const u=new URL(location.href);u.searchParams.set('league',league);u.searchParams.set('room',room);return u.href}
function copyText(t){if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>status('Invite link copied. Share only with your opponent.')).catch(()=>showLink(t));else showLink(t)}
function showLink(t){const [l,x]=input('Copy invite link',t,250);x.readOnly=true;root.prepend(card('Invite link',l));x.select()}
function rules(){return {mode:'Points',stack:false,weights:Array.from({length:league==='NBA'?16:23},(_,i)=>i===0?1:0),thresholds:[300,100,100],custom:[],tiers:[],config:{duel:'yes',format:'Classic',trades:'Off',deadline:0,duration:1,hours:24,clock:0,days:league==='NBA'?1:7,starters:5,rounds:5,budget:0,faab:0,keep:0,opponents:1,slots:[],automatic:'no',playoffs:'no',qbMode:'Individual'}}}
const required=()=>league==='NBA'?{G:2,F:2,C:1}:{QB:1,RB:1,WR:2,TE:1};
function group(pos){return league==='NBA'?['PG','SG','G'].includes(pos)?'G':['SF','PF','F'].includes(pos)?'F':pos:pos}
const owner=i=>Math.floor(i/2)%2?2-i%2:i%2+1;
const roster=side=>(state?.picks||[]).filter((_,i)=>owner(i)===side);
function used(side){const o={};for(const name of roster(side)){const p=state.duelPositions?.[name];if(p)o[p]=(o[p]||0)+1}return o}
function isDuel(d){return d?.rules?.config?.duel==='yes'&&d.size===2}
function accept(result){if(!isDuel(result.data))throw Error('This code does not identify a Draft Duel. Use the Our GM room link for fantasy leagues.');state=result.data;me=Number(result.me);room=state.room;syncURL();if(me){saved={room,league};write(savedKey,JSON.stringify(saved));}}
async function loadPool(force=false){if(!force&&pool.length&&Date.now()-feedStamp<60000)return;const l=league,n=revision;const d=await api('feed',{},'',l);if(n!==revision||l!==league)return;if(!Array.isArray(d.pool))throw Error('Player pool unavailable');pool=d.pool.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string'&&Number.isFinite(Number(x[2]))&&x[3]&&!(x[1]==='QB'&&/ QBs$/.test(x[0]))&&required()[group(x[1])]).map(x=>({name:x[0],pos:x[1],value:Number(x[2]),team:String(x[3])})).sort((a,b)=>b.value-a.value||a.name.localeCompare(b.name));poolChecked=d.updated?new Date(d.updated).toLocaleString('en-US',{timeZone:'America/New_York'}):'';feedStamp=Date.now()}
async function action(act,payload={},id=room){if(actionBusy)return;actionBusy=true;const n=revision;status('Connecting…');try{
 // A background poll can overlap a click. Queue the click behind the poll; never silently discard it.
 if(refreshTask)await refreshTask;if(n!==revision)return;
 if(act==='pick'&&(state?.stage!=='draft'||state.picks.length!==payload.turn||owner(state.picks.length)!==me||state.picks.includes(payload.player))){status('Draft changed while refreshing. Review the updated pick and try again.',true);return}
 loading=true;const result=await api(act,payload,id);if(n!==revision)return;accept(result);status('');render();if(state.stage==='draft'){await loadPool();if(n===revision)render()}
 }catch(e){if(n===revision)status(e.message,true)}finally{loading=false;actionBusy=false}}
function refresh(force=false){if(refreshTask)return refreshTask;if(!room||loading||actionBusy||document.hidden&&!force)return Promise.resolve();loading=true;const n=revision;
 refreshTask=(async()=>{try{const result=await api('view');if(n!==revision)return;const changed=JSON.stringify(result.data)!==JSON.stringify(state)||Number(result.me)!==me;accept(result);if(changed||force){status('');render();}if(state.stage==='draft'&&(!pool.length||Date.now()-feedStamp>60000)){await loadPool(force);if(n===revision)render()}if(force)status('Room refreshed.')}catch(e){if(n===revision)status(e.message+' · Use Refresh to reconnect.',true)}finally{loading=false;refreshTask=null}})();return refreshTask}

function reset(){revision++;room='';state=null;me=0;pool=[];feedStamp=0;search='';position='';limit=40;syncURL();status('');lobby()}
function lobby(){
 const [nameLabel,name]=input('Your team name',formName,24),[roomLabel,code]=input('Invite code','',16);name.oninput=()=>formName=name.value;code.style.textTransform='uppercase';
 root.replaceChildren(card('Create a private '+league+' Draft Duel',note(league==='NBA'?'Build two guards, two forwards and one center.':'Draft one QB, one RB, two WRs and one TE.'),put(E('div','','duel-room'),nameLabel,btn('Create room',()=>action('new',{cap:2,name:name.value.trim(),title:'Private Draft Duel',rules:rules()},''),'duel-cta')),put(E('div','','duel-room'),roomLabel,btn('Open invite',()=>{const value=code.value.trim().toUpperCase();if(!validRoom(value))return status('Enter the 16-character invitation code.',true);room=value;syncURL();refresh(true)})),note('The room is shared by invite. Use a team nickname, not personal information. Your browser keeps a private access key. Do not share that key; copy only the invite link.')));
 if(saved?.league===league&&validRoom(saved.room))root.append(card('Resume saved duel',btn('Resume '+saved.room,()=>{room=saved.room;syncURL();refresh(true)})))
}
function rosterBox(side){const players=roster(side),counts=used(side),box=E('section','','duel-roster'+(state.stage==='draft'&&owner(state.picks.length)===side?' active':'')),score=players.reduce((n,p)=>n+(Number(state.duelValues?.[p])||0),0);box.append(E('h2',(state.names[side-1]||'Waiting for opponent')+(me===side?' · You':'')),E('div',score+' cr','duel-credit'),note(players.length+'/5 selected'));
 for(const [pos,max] of Object.entries(required())){const list=players.filter(p=>state.duelPositions?.[p]===pos);for(let i=0;i<max;i++)box.append(put(E('div','','duel-slot'),put(E('span'),E('small',pos),E('b',list[i]||'Open slot')),list[i]?E('strong',state.duelValues?.[list[i]]+' cr'):null))}return box}
function render(){if(!state){lobby();return}
 const picked=state.picks||[],stage=state.stage;
 const top=card('Room '+room,control(btn('Copy invite',()=>copyText(invite()),'duel-cta'),btn('Refresh',()=>refresh(true)),btn('Back to rooms',reset)),note('Only players with an invite code can join. Keep it private.'));root.replaceChildren(top);
 if(!me){const [label,name]=input('Your team name',formName,24);name.oninput=()=>formName=name.value;root.append(card('Join '+state.names[0]+'’s duel',stage==='lobby'&&state.names.length<2?put(E('div','','duel-room'),label,btn('Join duel',()=>action('join',{name:name.value.trim()}),'duel-cta')):note('This room is full or has already started.')));return}
 root.append(put(E('div','','duel-board'),rosterBox(1),rosterBox(2)));
 if(stage==='lobby'){root.append(card('Draft lobby',note(state.names.length+'/2 managers connected'),state.names.length===2?me===1?btn('Start five-round draft',()=>action('draft'),'duel-cta'):note('Waiting for the host to start.'):note('Share your invite with the second GM.')));return}
 const board=E('div','','duel-picks');for(let i=0;i<10;i++){const name=picked[i],turn=owner(i);board.append(put(E('div','','duel-pick'+(i===picked.length?' next':'')),E('small','Pick '+(i+1)+' · '+(state.names[turn-1]||'GM '+turn)),E('b',name||'—')))}root.append(card('Draft order',board));
 if(stage==='ready'){const a=Number(state.duelPoints?.['1']),b=Number(state.duelPoints?.['2']);if(Number.isFinite(a)&&Number.isFinite(b)){const result=a===b?'Draw · '+a+' credits each':state.names[a>b?0:1]+' wins · '+Math.max(a,b)+' to '+Math.min(a,b)+' credits';root.prepend(E('div',result,'duel-winner'));root.append(card('Duel complete',note('The server froze each pick’s credit value, enforced roster slots and calculated both scores. This is a private entertainment result, not a ranked fantasy score.'),btn('Start another duel',reset,'duel-cta'),window.ScopeShareCard?btn('Share anonymous result graphic',()=>ScopeShareCard.open('draft-duel',{sport:league,score:String(me===1?a:b),opponentScore:String(me===1?b:a),outcome:a===b?'DRAW':(me===1?a>b:b>a)?'WIN':'LOSS'})):null))}else root.append(note('Final score has not been reported. Refresh the room.'));return}
 if(stage!=='draft')return root.append(note('Room is unavailable.'));
 const current=owner(picked.length),turnText=current===me?'You are on the clock':'Waiting for '+state.names[current-1],p=card('Round '+(Math.floor(picked.length/2)+1)+' · '+turnText);root.append(p);
 if(roster(me).length===5){p.append(note('Your roster is complete. Waiting for the final pick from your opponent.'));return}
 if(!pool.length){p.append(note('Loading player pool…'));return}
 const usedBy=used(me),q=E('input');q.type='search';q.value=search;q.placeholder='Search players or teams';q.setAttribute('aria-label','Search available players');q.className='duel-search';const select=E('select');select.setAttribute('aria-label','Filter position');select.add(new Option('All open positions',''));for(const pos of Object.keys(required()))select.add(new Option(pos,pos));select.value=position;
 const items=E('div','','duel-pool'),more=btn('Show more players',()=>{limit+=40;draw()});
 function draw(){const candidates=pool.filter(x=>!picked.includes(x.name)&&(usedBy[group(x.pos)]||0)<required()[group(x.pos)]&&(!position||group(x.pos)===position)&&(!search||(x.name+' '+x.team).toLowerCase().includes(search.toLowerCase())));items.replaceChildren();for(const x of candidates.slice(0,limit)){items.append(put(E('div','','duel-player'),put(E('div'),E('b',x.name),E('small',x.pos+' · '+x.team+' · '+x.value+' credits')),btn('Draft',()=>action('pick',{turn:picked.length,player:x.name}),'duel-cta',current!==me)))}if(!candidates.length)items.append(note('No available players match the filter. Change position or search.'));more.hidden=candidates.length<=limit}
 q.oninput=()=>{search=q.value;limit=40;draw()};select.onchange=()=>{position=select.value;limit=40;draw()};p.append(control(q,select),note('Pool values can refresh; the server records the value at each pick.'+(poolChecked?' Pool checked '+poolChecked+' ET.':'')),items,more);draw();
}
document.querySelectorAll('[data-duel-league]').forEach(b=>b.onclick=()=>{if(b.dataset.duelLeague!==league&&!loading){league=b.dataset.duelLeague;reset()}});
syncURL();if(room){root.replaceChildren(card('Connecting to draft room',note('Checking invitation…'),btn('Back to rooms',reset)));refresh(true)}else lobby();
setInterval(()=>{if(room&&(!state||['lobby','draft'].includes(state.stage))&&!document.hidden)refresh()},5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&room)refresh()});
})();
