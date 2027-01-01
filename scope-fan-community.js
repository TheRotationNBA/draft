/* Account-ranked monthly and friend competition UI. No storage, external sends, directory lookup or contact info. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeFanCommunity=api})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
const validMonth=x=>typeof x==='string'&&/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(x);
const linkFor=(code,sport)=>uuid(code)&&['NBA','NFL'].includes(sport)?'https://therotationnba.github.io/draft/scope-fan-competition.html?sport='+sport+'#challenge='+code.toLowerCase():null;
const publicCode=x=>typeof x==='string'&&/^[0-9a-f-]{36}$/i.test(x)?'GM '+x.replace(/-/g,'').slice(0,12):'—';
const monthRange=today=>{const d=new Date(today+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-11);return d.toISOString().slice(0,7)};
const node=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
const append=(x,...ys)=>{x.append(...ys.filter(Boolean));return x},p=s=>node('p',s),card=(t,...xs)=>append(node('section','','fc-card'),node('h2',t),...xs);
const button=(s,f)=>{const b=node('button',s);b.type='button';b.onclick=f;return b},label=(s,x)=>{x.setAttribute('aria-label',s);return append(node('label',s),x)};
const anchor=(s,h)=>{const a=node('a',s);a.href=h;return a};
function table(headers,rows){const t=node('table'),head=node('thead'),body=node('tbody');head.append(append(node('tr'),...headers.map(x=>node('th',x))));for(const r of rows)body.append(append(node('tr'),...r.map(x=>node('td',String(x)))));return append(node('div','','fc-scroll'),append(t,head,body))}
function capture(){const m=location.hash.match(/^#challenge=([^&]+)$/);if(!m||!uuid(m[1]))return '';try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}return m[1].toLowerCase()}
function mount(host,{bridge,read,today}){
 let sport='NBA',account=null,month=today().slice(0,7),privateCode=capture(),invite=null,preview=null,serial=0,working=false;
 const monthInput=node('input');monthInput.type='month';monthInput.value=month;monthInput.max=month;monthInput.min=monthRange(month);monthInput.onchange=()=>{month=monthInput.value;refresh(sport,account)};
 const monthlyBody=node('div'),friendBody=node('div'),friendStatus=node('p','','fc-status');friendStatus.setAttribute('role','status');
 const monthPanel=card('Monthly GM Championship',p('Server-scored Daily GM Challenge only, separately for NBA and NFL. Qualify with at least five completed Eastern calendar dates. Rank by total points, then completed days; exact ties share rank and closed-month championship. Current month is provisional.'),label('Championship month',monthInput),monthlyBody);
 const friendPanel=card('Private friend challenges',p('Create a seven-day GM challenge starting tomorrow in Eastern time. Share its private invitation yourself. The recipient must sign in, review the invitation and accept before the start. No messages are sent automatically.'),friendStatus,friendBody);
 host.append(monthPanel,friendPanel);
 function status(s){friendStatus.textContent=s}
 function monthly(data){
  monthlyBody.replaceChildren();
  if(!data||data.month!==month){monthlyBody.append(p('Monthly rankings unavailable. No standings assumed.'));return}
  monthlyBody.append(node('h3',sport+' · '+month),p(data.closed===true?'Closed Eastern calendar month.':'In progress — no champion declared yet.'));
  if(data.closed===true){const n=Number(data.championsTotal);monthlyBody.append(p(n>0?(n===1?'Monthly champion: ':'Monthly co-champions: ')+data.items.filter(x=>x.champion===true).map(x=>publicCode(x.code)).join(', ')+(n>data.items.filter(x=>x.champion===true).length?' · More tied champions than the display limit.':''):'No qualified champion this month.'))}
  if(!data.items.length){monthlyBody.append(p('No server-verified entries yet.'));return}
  monthlyBody.append(table(['Rank','GM','Points','Days','Status'],data.items.map(x=>[x.rank==null?'—':x.rank,publicCode(x.code),x.points,x.days,data.closed===true&&x.champion===true?'Champion':x.rank==null?'Qualifying · '+x.days+'/5':data.closed?'Qualified':'Provisional'])),p('Up to 100 entries shown; only server-verified Daily GM scores count. Existing browser GM standings remain separate.'));
 }
 function inviteControls(){
  if(!invite)return null;const href=linkFor(invite.invite_code,invite.sport);if(!href)return null;
  const field=node('input');field.type='text';field.readOnly=true;field.value=href;field.style.width='100%';
  return card('Private invitation ready',p(invite.sport+' · '+invite.start+' through '+invite.end+' Eastern. This code is returned only now; rotate the link if you lose it. Never post the invitation publicly.'),label('Private invitation link',field),button('Copy private invitation',async()=>{try{await navigator.clipboard.writeText(href);status('Private invitation copied. Share only with your intended friend.')}catch{field.focus();field.select();status('Select and copy the private invitation manually.')}}),button('Hide invitation',()=>{invite=null;renderFriends(lastList)}));
 }
 let lastList=null;
 window.addEventListener('hashchange',()=>{const incoming=capture();if(incoming){privateCode=incoming;preview=null;renderFriends(lastList);status('Private invitation detected. Review before accepting.')}});
 async function perform(op,payload,onResult,b){
  if(!account||working)return;working=true;if(b)b.disabled=true;status('Checking with the server…');
  try{const result=await bridge.callFanCompetition(op,payload);onResult(result);await refresh(sport,account)}catch{status('Request not confirmed. Refresh and try again.')}finally{working=false;if(b)b.disabled=false}
 }
 function previewCard(){
  if(!preview?.available)return null;const box=card('Invitation to review',p(preview.sport+' · '+preview.start+' through '+preview.end+' Eastern'),p('Accepting lets the other participant see only your pseudonymous code and verified scores on common challenge dates. The link cannot accept for you.'));
  const reviewedCode=preview.code,reviewedRevision=preview.revision;
  const accept=button('Accept 7-day challenge',()=>{if(!preview||privateCode!==reviewedCode||preview.code!==reviewedCode){status('Invitation changed. Review the current code before accepting.');return}perform('friend_accept',{code:reviewedCode,revision:reviewedRevision},r=>{if(r.accepted===true){privateCode='';preview=null;status('Challenge accepted. Both participants are enrolled.')}else{preview=null;status(r.limited?'Too many attempts or active challenges. Try later.':'Invitation changed, expired or already accepted. Check it again.')}},accept)});
  box.append(accept,button('Ignore invitation',()=>{privateCode='';preview=null;status('Invitation ignored. Nothing was accepted.');renderFriends(lastList)}));return box
 }
 function renderFriends(data){
  lastList=data;friendBody.replaceChildren();
  if(!account){friendBody.append(p('Sign in with an enabled confirmed account to create or accept a private challenge.'),anchor('Open account','./scope-account.html'));if(privateCode)friendBody.append(p('A private invitation was detected. Reopen the invitation after signing in.'));return}
  const create=button('Create '+sport+' friend challenge',()=>perform('friend_create',{sport},r=>{if(r.created===true&&linkFor(r.invite_code,r.sport)){invite=r;status('Invitation created. Share privately; it does not enroll anyone.')}else status('Invitation limit reached. Withdraw an unused challenge or try later.')},create));
  const input=node('input');input.type='text';input.maxLength=36;input.value=privateCode;input.autocomplete='off';input.spellcheck=false;
  const check=button('Review invitation',()=>{if(!uuid(privateCode)){status('Enter the private invitation code from your friend.');return}const reviewedCode=privateCode;perform('friend_preview',{code:reviewedCode},r=>{if(privateCode!==reviewedCode){preview=null;status('Invitation changed. Review the current code before accepting.');return}preview=r.available===true?{...r,code:reviewedCode}:null;status(preview?'Review the invitation before accepting.':r.limited?'Too many attempts. Try again later.':'Invitation unavailable, expired or already used.')},check)});
  const shownPreview=previewCard();input.oninput=()=>{privateCode=input.value.trim().toLowerCase();preview=null;if(shownPreview)shownPreview.hidden=true};
  friendBody.append(create,label('Private invitation code',input),check,inviteControls(),shownPreview);
  const list=card('My private challenges');friendBody.append(list);
  if(!data){list.append(p('Private challenges unavailable. Nothing assumed.'));return}
  if(!Array.isArray(data.items)||!data.items.length){list.append(p('No private challenges yet.'));return}
  for(const x of data.items){const c=card(x.sport+' · '+x.start+' through '+x.end,p('Status: '+x.status+(x.opponent_code?' · Opponent '+publicCode(x.opponent_code):'')));
   if(['scheduled','live','closed'].includes(x.status)){c.append(p('Common verified days '+x.common_days+' · You '+x.your_points+' / Opponent '+x.their_points+' points · wins '+x.wins+' / losses '+x.losses+' / ties '+x.ties));if(x.result==='provisional')c.append(p('Provisional — results close after the final Eastern day.'));else if(x.result==='insufficient')c.append(p('No winner: fewer than three common verified dates.'));else if(['win','loss','tie'].includes(x.result))c.append(p('Closed outcome: '+({win:'You win',loss:'Opponent wins',tie:'Tie'}[x.result])));if(x.result==='provisional'||x.result==='insufficient')c.append(p('Only dates both participants completed count.'))}
   if(x.can_rotate===true){const rot=button('Rotate private link',()=>perform('friend_rotate',{challenge_id:x.challenge_id,revision:x.revision},r=>{if(r.saved===true&&linkFor(r.invite_code,r.sport)){invite=r;status('New invitation created. Previous invitation is invalid.')}else status('Challenge changed or link rotation limit reached.')},rot));c.append(rot)}
   if(x.can_withdraw===true){const wd=button('Withdraw challenge',()=>{if(!confirm('Withdraw this private challenge? The invitation and in-progress outcome will no longer be available.'))return;perform('friend_withdraw',{challenge_id:x.challenge_id,revision:x.revision},r=>{if(r.saved===true){if(invite?.challenge_id===x.challenge_id)invite=null;status('Challenge withdrawn.')}else status('Challenge changed or already closed.')},wd)});c.append(wd)}
   list.append(c)
  }
 }
 async function refresh(s,a){
  const n=++serial;sport=s;account=a||null;monthInput.max=today().slice(0,7);monthInput.min=monthRange(monthInput.max);
  if(!validMonth(month)){monthlyBody.replaceChildren(p('Choose a valid calendar month.'));return}
  monthlyBody.replaceChildren(p('Checking verified monthly results…'));renderFriends(null);
  const settled=await Promise.allSettled([read('monthly_gm_ranks',{sport:s,month}),a?bridge.callFanCompetition('friends_list',{}):Promise.resolve(null)]);
  if(n!==serial)return;
  monthly(settled[0].status==='fulfilled'?settled[0].value:null);renderFriends(settled[1].status==='fulfilled'?settled[1].value:null)
 }
 return {refresh};
}
return {mount,linkFor,validMonth,uuid,monthRange,publicCode};
});
