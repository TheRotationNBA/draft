;(()=>{
'use strict';
const C=window.ScopeFanPolls,root=document.getElementById('poll-root'),cfg=window.ScopeAccountConfig,bridge=window.ScopeAccount;if(!C||!root)return;
const E=(tag,t='',cl='')=>{const n=document.createElement(tag);n.textContent=t;if(cl)n.className=cl;return n},put=(n,...xs)=>{n.append(...xs.filter(Boolean));return n},p=(s,c)=>E('p',s,c),button=(t,f,cl='')=>{const b=E('button',t,cl);b.type='button';b.onclick=f;return b},anchor=(t,h)=>{const a=E('a',t);a.href=h;return a},card=(t,...xs)=>put(E('section','','card'),E('h2',t),...xs),label=(t,x)=>{x.setAttribute('aria-label',t);return put(E('label',t),x)};
let qpar=new URLSearchParams(location.search),category=String(qpar.get('category')||'NBA').toUpperCase();if(!C.categories.includes(category))category='NBA';let date=C.inWindow(qpar.get('date'))?qpar.get('date'):C.day();
let state={version:C.version,records:[]},storageOK=true;try{state=C.clean(JSON.parse(localStorage.getItem(C.KEY)||'null'))}catch{storageOK=false}
function persist(){try{localStorage.setItem(C.KEY,JSON.stringify(state));storageOK=true}catch{storageOK=false}}
const enabled=cfg?.enabled===true&&cfg?.fanCompetitionEnabled===true&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url||'')&&/^sb_publishable_[\w-]+$/.test(cfg.publishableKey||'');
let account=null,mine=null,mineReady=false,verified=null,readState=enabled?'checking':'disabled',serial=0,busy=false,message='';
const hero=put(E('section','','hero'),E('p','THE FULL SCOPE · FAN ARENA','eyebrow'),put(E('h1'),'THE DAILY ',E('span','TAKE')),p('Three daily questions. Your NBA, NFL and movie opinions. Test your perspective, share your take, and come back tomorrow.'),E('span','FREE · ORIGINAL OPINIONS · NO BETTING','badge'));
const tabs=E('nav','','tabs');tabs.setAttribute('aria-label','Poll categories');const tabMap={};for(const c of C.categories){const b=button(C.labels[c],()=>{category=c;refresh()},'tab-'+c.toLowerCase());tabMap[c]=b;tabs.append(b)}
const content=E('div','','layout'),progress=E('div','','today-meter'),status=E('p','','status');status.setAttribute('role','status');
const dateInput=E('input');dateInput.type='date';dateInput.max=C.day();dateInput.min=C.shift(C.day(),-14);dateInput.value=date;dateInput.onchange=()=>{if(C.inWindow(dateInput.value)){date=dateInput.value;refresh()}else{dateInput.value=date;message='Choose today or a date within the previous 14 days.';render()}};
root.append(hero,progress,tabs,put(E('div','','actions'),label('Poll archive date',dateInput),button('Back to today',()=>{date=C.day();refresh()},'archive-btn')),status,content);
function fact(n,t){return put(E('div','','fact'),E('strong',String(n)),E('span',t))}
function sync(){for(const c of C.categories)tabMap[c].setAttribute('aria-pressed',String(c===category));dateInput.value=date;dateInput.max=C.day();dateInput.min=C.shift(C.day(),-14);try{const u=new URL(location.href);u.search='?category='+category.toLowerCase()+'&date='+date;u.hash='';history.replaceState(history.state,'',u)}catch{}}
function renderProgress(){const r=C.recap(state),dots=E('div','','meter-dots');for(let i=0;i<3;i++)dots.append(E('span','',''+(i<r.today?'done':'')));progress.replaceChildren(E('strong',r.today+'/3 today’s personal opinions'),dots,E('span',r.today===3?'Today’s trio completed!':'Vote in each category to finish today.','muted'))}
function shareUI(q,choice){const txt=C.share(q,choice),field=E('textarea');field.readOnly=true;field.value=txt;field.setAttribute('aria-label','Shareable fan take');const share=button('Share your take',async()=>{if(typeof navigator.share==='function'){try{await navigator.share({text:txt});status.textContent='Share sheet completed.';return}catch(e){if(e?.name==='AbortError'){status.textContent='Share canceled.';return}}}try{await navigator.clipboard.writeText(txt);status.textContent='Your take and public poll link copied.'}catch{field.focus();field.select();status.textContent='Select and copy your take manually.'}},'primary'),copy=button('Copy public question link',async()=>{try{await navigator.clipboard.writeText(C.link(q.date,q.category));status.textContent='Public question link copied.'}catch{field.focus();field.select();status.textContent='Clipboard unavailable. The public link is in your take.'}});return put(E('div'),field,put(E('div','','actions'),share,copy))}
function personal(q,rec){if(!rec)return p(date===C.day()?'Choose your opinion, then see your personal result immediately.':'This is a previous question. You can revisit a saved opinion; new votes are only accepted today.','muted');
 return put(E('div','','take'),E('h3','YOUR TAKE · PERSONAL RESULT'),E('strong',q.choices[rec.choice]),p('You chose what matters most to you. That is a preference, not a right-or-wrong answer.'),p(q.context,'muted'),p('This device record does not count toward community totals. A verified account ballot is separate.','privacy'),shareUI(q,rec.choice))}
function accountPanel(q,rec){
 const panel=card('Verified community results');
 if(!enabled){panel.append(p('Community voting is not active yet. Your guest choice is personal only; no aggregate or percentage has been invented.','privacy'));return panel}
 if(readState==='checking')panel.append(p('Checking actual verified results…','muted'));
 else if(!verified)panel.append(p('Verified community results unavailable. No totals assumed.','privacy'));
 else if(verified.total===0)panel.append(p('No verified account votes have been recorded for this question.'));
 else{panel.append(p(verified.total+' verified account vote'+(verified.total===1?'':'s')+' · Actual recorded counts'));for(let i=0;i<4;i++){const row=E('div','','result-row'),bar=E('div','','bar'),fill=E('span');fill.style.width=verified.percentages[i]+'%';bar.append(fill);row.append(put(E('div','','nums'),E('strong',q.choices[i]),E('span',verified.counts[i]+' · '+verified.percentages[i].toFixed(1)+'%')),bar);panel.append(row)}}
 if(account&&mineReady&&mine?.choice!=null){panel.append(p('Your verified account vote: '+q.choices[mine.choice]+'. Locked for this date.','privacy'))}
 else if(account&&mineReady&&rec&&date===C.day()){const b=button('Confirm verified account vote',()=>submit(q,rec,b),'primary');b.disabled=busy;panel.append(p('This is separate from your guest choice. Confirm once to count it in actual totals.'),b)}
 else if(account&&mineReady&&date===C.day())panel.append(p('Choose a personal option first, then explicitly confirm it for your account.'));
 else if(!account)panel.append(p('Sign in with an enabled confirmed account for one verified vote per category each Eastern day.'),anchor('Open account','./scope-account.html'));
 else if(!mineReady)panel.append(p('Your verified ballot could not be checked. Account voting is unavailable until it is confirmed.'));
 panel.append(button('Refresh verified totals',refresh));return panel
}
function render(){
 if(!C.inWindow(date)){date=C.day();message='The previous date is outside the archive. Showing today.'}
 state=C.clean(state);sync();renderProgress();status.textContent=message;
 const q=C.poll(date,category),rec=C.selected(state,date,category),today=date===C.day(),accent='tab-'+category.toLowerCase();
 const question=put(E('section','','card poll-card '+accent),E('span',C.labels[category]+' · '+date+' Eastern','badge'),E('h2',q.question),p(q.context,'muted'),E('p','Choose your take','eyebrow'));
 const choices=E('div','','choice-grid');
 for(let i=0;i<q.choices.length;i++){const b=button('',()=>{const r=C.vote(state,date,category,i);state=r.state;message=r.ok?'Your choice is locked on this device.':r.reason;if(r.ok){persist();if(!storageOK)message='Choice retained for this session only; device storage unavailable.'}render()},'choice'+(rec?.choice===i?' selected':''));b.append(E('span',String.fromCharCode(65+i)),E('strong',q.choices[i]),rec?.choice===i?E('span','✓ YOUR PICK'):E('span','→'));b.disabled=!!rec||!today;b.setAttribute('aria-label','Vote: '+q.choices[i]);choices.append(b)}
 question.append(choices,personal(q,rec),p('Original Full Scope discussion prompt. No outside data, news claims or attributed opinions are used.','sources'));
 const r=C.recap(state),recapCard=card('Your personal debate record',put(E('div','','facts'),fact(r.opinions,'Opinions saved'),fact(r.completeDays,'Three-poll days'),fact(r.streak,'Complete-day streak'),fact(r.days,'Days participated')),p(storageOK?'Device-local history over the last 30 days; not a public rank.':'Storage unavailable; current session only.','muted'),p('Next question set opens at midnight Eastern. Return tomorrow for three new debates.'));
 content.replaceChildren(question,accountPanel(q,rec),recapCard);content.lastElementChild.classList.add('side');content.children[1].classList.add('side')
}
async function read(q){const r=await fetch(cfg.url+'/rest/v1/rpc/scope_daily_fan_poll_read_v1',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000),body:JSON.stringify({p:{date:q.date,category:q.category}})});if(!r.ok)throw Error('Unavailable');return C.aggregate(await r.json(),q)}
function own(r,q){return r&&r.date===q.date&&r.category===q.category&&r.poll_id===q.id&&(r.choice===null||Number.isInteger(r.choice)&&r.choice>=0&&r.choice<=3)?r:null}
async function refresh(){const n=++serial;account=null;mine=null;mineReady=false;verified=null;readState=enabled?'checking':'disabled';message='';render();if(!enabled)return;
 const q=C.poll(date,category),all=await Promise.allSettled([read(q),bridge?.getSession?bridge.getSession():Promise.resolve(null)]);if(n!==serial)return;
 verified=all[0].status==='fulfilled'?all[0].value:null;readState=verified?'checked':'unavailable';account=all[1].status==='fulfilled'?all[1].value:null;
 if(account&&bridge?.callFanPolls){try{const r=own(await bridge.callFanPolls('mine',{date:q.date,category:q.category}),q);if(n!==serial)return;mine=r;mineReady=!!r}catch{if(n!==serial)return;mineReady=false}}
 render()
}
async function submit(q,rec,b){if(!enabled||!account||!mineReady||mine?.choice!=null||busy||q.date!==C.day()||q.category!==category||q.date!==date||rec.poll_id!==q.id)return;
 busy=true;b.disabled=true;const n=serial;message='Confirming account ballot…';status.textContent=message;
 try{const r=await bridge.callFanPolls('vote',{date:q.date,category:q.category,poll_id:q.id,choice:rec.choice});if(n!==serial)return;const check=own(r,q);if(!check||check.choice==null||typeof r.saved!=='boolean')throw Error('Unconfirmed');const a=C.aggregate(r.results,q);if(!a)throw Error('Unconfirmed totals');mine=check;mineReady=true;verified=a;readState='checked';message=r.saved?'Verified account vote recorded.':'Account vote already locked; showing the existing vote.'}
 catch{if(n===serial)message='Account ballot not confirmed; your personal choice is unchanged. Refresh to check before trying again.'}finally{busy=false;if(n===serial)render()}
}
refresh();setInterval(()=>{const t=C.day();if(dateInput.max!==t){date=t;refresh()}},60000);
})();