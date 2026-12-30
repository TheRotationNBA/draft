'use strict'
/* Export only staff-visible aggregate metrics, never account or league identifiers. */
const ScopeAnalyticsExport=(()=>{
 const cell=value=>{let v=String(value??'');if(typeof value==='string'&&/^[\s]*[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const csv=rows=>[['period','metric','segment','value'],...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 const toRows=(period,metric,segment,v)=>valid(v)?[[period,metric,segment,v]]:[];
 const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
 const site=data=>csv((data.days||[]).filter(x=>day(x.day)).flatMap(x=>[['browsers','Browser-days'],['drafts','Completed drafts'],['trades','Trades']].flatMap(([k,m])=>toRows(x.day,m,'All',x[k]))).concat(toRows('Last 30 days','Game center choices','All',data.votes),toRows('Last 30 days','Weekly entries','All',data.entries)));
 const competition=data=>csv((data.days||[]).filter(x=>day(x.day)).flatMap(x=>toRows(x.day,'Ranked entries','All',x.entries).concat(toRows(x.day,'Ranked points','All',x.points))).concat((data.features||[]).filter(x=>typeof x.feature==='string').flatMap(x=>toRows('Last 30 days','Feature browser-days',x.feature,x.browser_days).concat(toRows('Last 30 days','Distinct browsers',x.feature,x.browsers))),(data.subscribers||[]).filter(x=>day(x.day)).flatMap(x=>toRows(x.day,'Confirmed subscribers','Substack',x.total))));
 return {site,competition};
})();
if(typeof module==='object'&&module.exports)module.exports=ScopeAnalyticsExport;

if(typeof document!=='undefined')(()=>{
const $=id=>document.getElementById(id), root=$('content')
const api='https://ttgtgkurnnfimdwaknsb.supabase.co',key='sb_publishable_AjIGZqCtPEHAzMN4bxMlQQ_Jm7TIXwh'
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const date=x=>new Date(x).toLocaleString()
const btn=(id,label,cl='')=>'<button type="button" id="'+id+'" class="'+cl+'">'+label+'</button>'
const link=(url,label)=>'<a class="button" target="_blank" rel="noopener noreferrer" href="'+h(url)+'">'+h(label)+' ↗</a>'
const options=(arr,v)=>arr.map(x=>'<option '+(v===x?'selected':'')+'>'+h(x)+'</option>').join('')
const field=(id,label,value='',type='text',max=180)=>'<label>'+label+'<input id="'+id+'" type="'+type+'" maxlength="'+max+'" value="'+h(value)+'"></label>'
const kinds=['Article','Magazine','Banner','Prediction','Rebuild','Ranking','Trivia'],channels=['Both','NBA','NFL','Movies']
const tabs=['Library','New post','Leagues','Analytics','Access']
function downloadAggregate(csv,filename){
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let invite=new URLSearchParams(location.hash.slice(1)).get('invite'),session,model,admin,dirty=false,locked=false,view='Library',refreshing,resetTimer
if(window!==window.top){document.body.replaceChildren();return}
if(invite){
 history.replaceState(null,'',location.pathname)
 $('welcome').textContent='Set your password'
 $('intro').textContent='Enter the email that received this invitation. Use at least 12 characters and no more than 72 bytes.'
 $('login').textContent='Activate & sign in →';$('again').hidden=false;$('pw').autocomplete='new-password'
}
function message(t='',bad=false){$('msg').textContent=t;$('msg').className=bad?'bad':'';clearTimeout(resetTimer);if(t&&!bad)resetTimer=setTimeout(()=>message(),6000)}
async function run(fn){
 if(locked)return
 locked=true;message('Working…');document.body.setAttribute('aria-busy','true')
 try{await fn();if($('msg').textContent==='Working…')message()}catch(e){message(e.message||'Request failed. Try again.',true)}
 finally{locked=false;document.body.removeAttribute('aria-busy')}
}
async function send(path,body,token=''){
 const headers={'Content-Type':'application/json',apikey:key}
 if(token)headers.Authorization='Bearer '+token
 const r=await fetch(api+path,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(35000)})
 if(r.status===204)return {}
 const v=await r.json()
 if(!r.ok)throw Error(v.msg||v.error_description||v.error||v.message||'Request failed.')
 return v
}
async function call(action,b={}){
 if(session&&session.expires_at*1000<Date.now()+60000){
  refreshing??=send('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token}).finally(()=>{refreshing=null})
  session=await refreshing
 }
 return send('/functions/v1/scope-studio',{...b,action},session?.access_token)
}
async function load(){
 model=await call('list');admin=model.role==='admin';$('who').textContent=admin?'Administrator':'Editor'
}
$('gate').onsubmit=e=>{
 e.preventDefault();run(async()=>{
 const data={email:$('email').value.toLowerCase().trim(),password:$('pw').value}
 if(invite){
  if(data.password!==$('confirmPw').value)throw Error('The passwords do not match.')
  await call('activate',{...data,invite});invite=null
  $('intro').textContent='Password saved. Sign in with the new password.';$('again').hidden=true;$('login').textContent='Sign in';$('welcome').textContent='The Full Scope Media Studio'
 }
 session=await send('/auth/v1/token?grant_type=password',data)
 await load();$('gate').reset();$('gate').hidden=true;$('out').hidden=false;$('desk').hidden=false;library()
 })
}
const leave=()=>!dirty||confirm('Leave without saving these edits?')
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
$('out').onclick=async()=>{if(!leave())return;dirty=false;const old=session;session=null;document.body.replaceChildren();try{await send('/auth/v1/logout?scope=local',{},old?.access_token)}finally{location.replace(location.pathname)}}
function nav(name){
 view=name;dirty=false;message();root.oninput=null
 $('nav').innerHTML=tabs.slice(0,admin?5:2).map((v,i)=>btn('tab'+i,v,v===name?'on':'')).join('')+link('./football.html#home','View site')
 tabs.forEach((v,i)=>{if($('tab'+i))$('tab'+i).onclick=()=>{if(locked||!leave())return;run(async()=>{await load();if(i===0)library();else if(i===1)edit();else if(i===4)access();else dashboard(await call('stats'),i)})}})
 if(admin&&window.ScopePlaybookAdmin){const b=document.createElement('button');b.type='button';b.textContent='Playbook desk';b.className=name==='Playbook desk'?'on':'';b.onclick=()=>{if(locked||!leave())return;run(async()=>{await load();if(!admin)throw Error('Administrator required.');nav('Playbook desk');await window.ScopePlaybookAdmin(root,async(op,payload={})=>{if(!admin||!session)throw Error('Administrator sign-in required.');if(session.expires_at*1000<Date.now()+60000)await call('list');return send('/functions/v1/scope-playbook',{op,payload},session.access_token)},run,message)})};$('nav').append(b)}

 scrollTo(0,0)
}
function status(r){
 if(r.archived)return 'Archived'
 if(r.starts&&Date.parse(r.starts)>Date.now())return 'Scheduled'
 const v=r.pending||r.live
 return !v?'Draft':JSON.stringify(v)===JSON.stringify(r.draft)?'Published':'Live + draft'
}
function library(){
 nav('Library')
 root.innerHTML='<div class="row"><div><small>Publishing desk</small><h1>Content library</h1></div>'+btn('add','＋ New post','primary push')+'</div><p>'+(admin?'Preview, publish or schedule content for The Full Scope.':'Prepare drafts here. An administrator reviews and publishes them.')+' Substack newsletters are sent separately.</p><div class="row toolbar"><input id="find" type="search" placeholder="Search titles…" aria-label="Search titles"><select id="filter" aria-label="Type">'+options(['All types',...kinds])+'</select><select id="state" aria-label="Status">'+options(['Current','Draft','Published','Live + draft','Scheduled','Archived'])+'</select></div><div class="grid" id="cards"></div>'
 $('add').onclick=()=>edit()
 function render(){
  const list=model.pages.filter(r=>($('state').value==='Current'?!r.archived:status(r)===$('state').value)&&($('filter').value==='All types'||r.draft.kind===$('filter').value)&&r.draft.title.toLowerCase().includes($('find').value.toLowerCase()))
  $('cards').innerHTML=list.map((r,i)=>'<article><div class="row"><small>'+h(r.draft.kind)+' / '+h(r.draft.channel)+'</small><span class="chip push '+(status(r)==='Published'?'live':'future')+'">'+status(r)+'</span></div><h3>'+h(r.draft.title)+'</h3><p>'+(status(r)==='Scheduled'?'Goes live '+date(r.starts):'Edited '+date(r.touched))+'</p><div class="row">'+(!r.archived?btn('open'+i,'Edit'):admin?btn('open'+i,'Restore'):'')+btn('look'+i,'Preview')+'</div></article>').join('')||'<p>No items match.</p>'
  list.forEach((r,i)=>{if($('open'+i))$('open'+i).onclick=()=>r.archived?change('restore',r):edit(r);$('look'+i).onclick=()=>preview(r.draft)})
 }
 $('find').oninput=$('state').onchange=$('filter').onchange=render;render()
}
function url(v){const value=model.assets[v]||v;return (value?.startsWith('https://')||model.assets[v]?.startsWith('blob:'))?value:''}
function preview(p){
 $('paper').innerHTML='<h2 style="margin-top:24px">'+h(p.title)+'</h2><small>'+h(p.label||p.channel)+'</small>'+(url(p.cover)?'<img class="cover" alt="" src="'+h(url(p.cover))+'">':'')+'<p class="copy">'+h(p.body)+'</p>'+(p.kind==='Trivia'?'<ol>'+p.choices.map((x,i)=>'<li>'+h(x)+(i===0?' ✓':'')+'</li>').join('')+'</ol>':'')+(url(p.link)?link(p.link,'Open link'):'')+(url(p.pdf)?link(p.pdf,'Open PDF'):'')
 $('preview').showModal()
}
$('close').onclick=()=>$('preview').close()
function change(action,row,page,starts){
 if(['archive','withdraw','publish','schedule','cancel'].includes(action)&&!confirm(({archive:'Remove from the site and keep an archived copy?',withdraw:'Take this off the site and return it to drafts?',publish:'Publish this version on the public site now?',schedule:'Publish this version at '+(starts?date(starts):'the chosen time')+'?',cancel:'Cancel the scheduled version?'})[action]))return
 run(async()=>{
 const reply=await call(action,{id:row?.id,revision:row?.revision,page,starts})
 dirty=false;await load()
 if(action==='save')edit(model.pages.find(r=>r.id===reply.id));else library()
 message(({archive:'Archived',withdraw:'Returned to drafts',publish:'Published',schedule:'Scheduled',restore:'Restored as a draft',cancel:'Schedule canceled',save:'Draft saved'})[action])
 })
}
function edit(row){
 nav(row?'Library':'New post')
 const p=row?.draft||{kind:'Article',channel:'Both',choices:[]},future=row&&status(row)==='Scheduled'
 root.innerHTML='<small>'+h(row?status(row):'New draft')+'</small><h1>'+h(row?'Edit content':'Create content')+'</h1><div class="edit"><div class="panel"><div class="pair"><label>Section<select id="kind">'+options(kinds,p.kind)+'</select></label><label>Audience<select id="channel">'+options(channels,p.channel)+'</select></label></div><p id="tip"></p>'+field('title','Headline or question',p.title)+field('label','Short label or byline',p.label,'text',120)+'<label>Text<textarea rows="9" maxlength="45000" id="body">'+h(p.body)+'</textarea></label><div id="answers">'+[0,1,2,3].map(i=>field('answer'+i,i?'Alternative '+i:'Correct answer',p.choices[i])).join('')+'</div>'+field('link','Article, video or shared rebuild link',p.link,'text',4096)+field('cover','Cover image URL or uploaded file',p.cover,'text',4096)+'<label>Upload cover · JPG, PNG or WebP<input id="imageFile" type="file" accept="image/jpeg,image/png,image/webp"></label><div id="doc">'+field('pdf','PDF URL or uploaded file',p.pdf,'text',4096)+'<label>Upload magazine · PDF up to 50 MB<input type="file" id="docFile" accept="application/pdf"></label></div></div><div class="panel"><h2>Publication</h2><p>Save a draft without changing the live version. Use HTTPS for web links.</p><div class="row">'+btn('previewBtn','Preview')+btn('save','Save draft','primary')+'</div>'+(admin?'<hr><p>Publishing replaces any scheduled version of this item.</p>'+btn('publish','Publish now','primary')+field('time','Publish later · local time','','datetime-local')+btn('schedule','Schedule')+(future?'<p>Scheduled for '+date(row.starts)+'</p>'+btn('cancel','Cancel schedule'):'')+(row?'<hr>'+(row.live||row.pending?btn('withdraw','Unpublish'):'')+btn('archive','Archive','danger'):''):'<p>Only an administrator can publish.</p>')+'</div></div>'
 if(future){let d=new Date(row.starts);$('time').value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
 const toggle=()=>{
  const k=$('kind').value
  $('answers').hidden=k!=='Trivia';$('doc').hidden=k!=='Magazine'
  $('tip').textContent=({Article:'Write a site article or link a Substack post. Choose Movies for End Credit Takes.',Magazine:'Add a PDF or a link to the full issue.',Prediction:'Show your call in Nick’s Corner.',Rebuild:'Paste a challenge link from Nick’s Rebuild and explain your choices.',Ranking:'Enter a ranked list, one player per line. This editorial list leaves simulator ratings intact.',Banner:'Feature an announcement near the top of the homepage.',Trivia:'Enter a question and four distinct answers. Choose NBA, NFL, Movies or Both sports.'})[k]
 }
 toggle();$('kind').onchange=toggle;root.oninput=()=>{dirty=true}
 const read=()=>Object.fromEntries(['title','label','kind','channel','cover','pdf','link','body'].map(k=>[k,$(k).value.trim()]).concat([['choices',$('kind').value==='Trivia'?[0,1,2,3].map(i=>$('answer'+i).value.trim()):[]]]))
 for(const [id,target] of [['imageFile','cover'],['docFile','pdf']]){
  $(id).onchange=()=>run(async()=>{
   const f=$(id).files[0];if(!f)return
   const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'})[f.type]
   if(!ext||f.size>52428800||(ext==='pdf')!==(target==='pdf'))throw Error('Choose a supported file up to 50 MB.')
   message('Uploading '+f.name+'…')
   const signed=await call('upload',{ext})
   const data=new FormData();data.append('cacheControl','3600');data.append('',f)
   const r=await fetch(signed.url,{method:'PUT',body:data,headers:{apikey:key}})
   if(!r.ok)throw Error('File upload failed. Please retry.')
   $(target).value=signed.path;model.assets[signed.path]=URL.createObjectURL(f)
   message('Uploaded. Save the draft to attach it.');dirty=true
  })
 }
 $('previewBtn').onclick=()=>preview(read())
 for(const a of ['save','publish','schedule','archive','withdraw','cancel'])if($(a))$(a).onclick=()=>{
  const p=read();if(p.kind!=='Magazine')p.pdf=''
  if(a==='schedule'&&!$('time').value)return message('Select a future date and time.',true)
  change(a,row,p,a==='schedule'?new Date($('time').value).toISOString():null)
 }
}
function dashboard(data,i){
 nav(tabs[i])
 if(i===2){
 root.innerHTML='<small>Our GM</small><h1>Fantasy leagues</h1><p>Send a notice inside a league or remove a public listing. Commissioners control scoring, rosters and drafts in Our GM.</p><div class="grid">'+data.leagues.map((l,j)=>'<article><small>'+h(l.sport)+' · '+h(l.stage)+'</small><h3>'+h(l.title)+'</h3><p>'+h(l.teams)+' / '+h(l.capacity)+' teams · '+(l.listed==='true'?'Listed':'Private')+'</p>'+field('notice'+j,'League notice',l.notice||'','text',200)+'<div class="row">'+btn('post'+j,'Update notice')+(l.listed==='true'?btn('unlist'+j,'Remove listing','danger'):'')+'</div></article>').join('')+'</div>'
 data.leagues.forEach((l,j)=>{
  function changeRoom(a){
   if(!confirm(a==='notice'?'Change the in-app announcement for '+l.title+'?':'Remove this league from public discovery?'))return
   run(async()=>{await call(a,{target:l.id,message:$('notice'+j).value});dashboard(await call('stats'),2);message('League updated.')})
  }
  $('post'+j).onclick=()=>changeRoom('notice')
  if($('unlist'+j))$('unlist'+j).onclick=()=>changeRoom('unlist')
 })
 }else{
 const sum=k=>data.days.reduce((v,d)=>v+d[k],0),max=Math.max(1,...data.days.map(d=>d.browsers))
 root.innerHTML='<small>Last 30 days · '+data.days.length+' reporting days</small><h1>Site activity</h1><div class="grid">'+[['Browser days',sum('browsers')],['Completed drafts',sum('drafts')],['Trades',sum('trades')],['Game center choices',data.votes],['Weekly entries',data.entries],['Leagues shown',data.leagues.length]].map(([k,n])=>'<article><small>'+k+'</small><div class="big">'+Number(n).toLocaleString()+'</div></article>').join('')+'</div><p>Browser days add the daily browser counts. A returning browser may count on several days. Opted-out visits are excluded.</p><div class="panel"><h2>Daily browsers</h2>'+data.days.map(d=>'<div class="line"><time>'+h(d.day)+'</time><div class="bar" style="width:'+100*d.browsers/max+'%"></div><b>'+h(d.browsers)+'</b></div>').join('')+'</div>'
  root.insertAdjacentHTML('beforeend','<p>Export aggregate site activity for the last 30 days. No visitor identities or league details are included.</p>'+btn('downloadSiteActivity','Download site activity CSV'));
  $('downloadSiteActivity').onclick=()=>downloadAggregate(ScopeAnalyticsExport.site(data),'full-scope-site-activity.csv');
  competitionAdmin();
 }
}
async function competitionCall(op,payload={}){
 if(!admin||!session)throw Error('Administrator sign-in required.')
 if(session.expires_at*1000<Date.now()+60000)await call('list')
 return send('/functions/v1/scope-competition',{op,payload},session.access_token)
}
async function competitionAdmin(){
 if(!admin)return
 const panel=document.createElement('section');panel.className='panel';panel.id='competitionAdmin';panel.innerHTML='<h2>Competition Center</h2><p>Loading private competition analytics…</p>';root.append(panel)
 try{
 const data=await competitionCall('admin_stats');if(!panel.isConnected||view!=='Analytics')return;
 const sums=data.days.reduce((n,d)=>n+Number(d.entries),0),sub=data.subscribers[0],first=data.subscribers.at(-1);
 panel.innerHTML='<h2>Competition analytics & publishing</h2><div class="grid"><article><small>Ranked entries · last 30 days</small><div class="big">'+sums+'</div></article><article><small>Subscription link browser-days</small><div class="big">'+Number(data.features.find(x=>x.feature==='Subscribe click')?.browser_days||0)+'</div></article><article><small>Latest confirmed subscribers</small><div class="big">'+(sub?Number(sub.total).toLocaleString():'Not recorded')+'</div><p>'+(sub&&first&&sub.day!==first.day?'Change since '+h(first.day)+': '+(sub.total-first.total):'Record actual Substack totals below.')+'</p></article></div><p>Anonymous browser-days, counted once per feature per Eastern day. Privacy opt-outs excluded. Subscribe clicks are not confirmed subscriptions.</p><h3>Popular features · last 30 days</h3>'+ (data.features.length?data.features.map(x=>'<p><b>'+h(x.feature)+'</b> · '+h(x.browser_days)+' browser-days · '+h(x.browsers)+' distinct browsers</p>').join(''):'<p>Awaiting engagement.</p>')+'<h3>Daily challenge entries</h3>'+ (data.days.length?data.days.map(x=>'<p>'+h(x.day)+' · '+h(x.entries)+' entries · '+h(x.points)+' points</p>').join(''):'<p>No ranked entries yet.</p>')+'<hr><h3>Nick’s official benchmark</h3><p>Nick plays the daily challenge, then copy his public GM code from My Dashboard. Link the recorded score to the correct date; no entry is manufactured.</p>'+field('compNickCode','Nick’s 12-character GM code','','text',12)+'<label>Challenge date<input type="date" id="compNickDay" value="'+new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})+'"></label>'+btn('compNickLink','Publish Nick’s recorded score','primary')+data.targets.map(t=>'<p>'+h(t.day)+' · '+h(t.score)+' / 600 · GM '+h(t.code)+'</p>').join('')+'<hr><h3>Publish Nick’s Hot Take</h3><p>Write a yes/no prediction that can be resolved objectively. It appears publicly immediately. Do not invent an opinion from Nick without his authorization.</p>'+field('compTakeTitle','Prediction (yes/no statement)','','text',180)+'<label>Details<textarea id="compTakeBody" maxlength="1500"></textarea></label><label>Channel<select id="compTakeSport">'+options(['NBA','NFL','Movies','Both'],'NBA')+'</select></label><label>Voting closes<input id="compTakeClose" type="datetime-local"></label>'+btn('compTakePublish','Publish Hot Take','primary')+'<h3>Published predictions</h3>'+ (data.takes.length?data.takes.map((t,i)=>'<article><small>'+h(t.sport)+' · '+h(date(t.closes))+'</small><h3>'+h(t.title)+'</h3><p>'+h(t.outcome?'Resolved: '+t.outcome:'Open / awaiting result')+'</p>'+(!t.outcome?'<label>Outcome<select id="compOutcome'+i+'"><option value="yes">Yes — correct</option><option value="no">No — incorrect</option><option value="void">Void prediction</option></select></label>'+btn('compResolve'+i,'Record outcome'):'')+'</article>').join(''):'<p>No Hot Takes yet.</p>')+'<hr><h3>Subscriber count</h3><p>Enter the actual subscriber total shown in Nick’s Substack dashboard. No automated subscriber access is assumed.</p>'+field('compSubs','Actual total','','number',9)+btn('compSubsSave','Save subscriber snapshot')+data.subscribers.map(t=>'<p>'+h(t.day)+' · '+h(t.total)+' subscribers</p>').join('')
 panel.insertAdjacentHTML('beforeend','<hr><h3>Aggregate analytics export</h3><p>Daily challenge totals, feature engagement and recorded subscriber totals. No GM identifiers, session data or personal records are exported.</p>'+btn('downloadCompetitionActivity','Download competition analytics CSV'));
 $('downloadCompetitionActivity').onclick=()=>downloadAggregate(ScopeAnalyticsExport.competition(data),'full-scope-competition-analytics.csv');
 const refresh=async()=>{panel.remove();await competitionAdmin()}
 $('compNickLink').onclick=()=>run(async()=>{const code=$('compNickCode').value.trim().toLowerCase(),day=$('compNickDay').value;if(!/^[a-f0-9]{12}$/.test(code)||!day)throw Error('Enter Nick’s actual public GM code and date.');if(!confirm('Publish Nick’s real recorded score for '+day+'?'))return;await competitionCall('admin_target',{code,day});await refresh();message('Nick’s benchmark published.')})
 $('compTakePublish').onclick=()=>run(async()=>{const title=$('compTakeTitle').value.trim(),body=$('compTakeBody').value.trim(),sport=$('compTakeSport').value,closes=$('compTakeClose').value;if(!title||!body||!closes)throw Error('Complete the prediction and closing date.');if(!confirm('Publish this Hot Take under Nick’s editorial section?'))return;await competitionCall('admin_take',{title,body,sport,closes:new Date(closes).toISOString()});await refresh();message('Hot Take published.')})
 data.takes.forEach((t,i)=>{const z=$('compResolve'+i);if(z)z.onclick=()=>run(async()=>{const outcome=$('compOutcome'+i).value;if(!confirm('Record the final outcome for '+t.title+'?'))return;await competitionCall('admin_resolve',{id:t.id,outcome});await refresh();message('Outcome recorded.')})})
 $('compSubsSave').onclick=()=>run(async()=>{const value=$('compSubs').value;if(!/^\d{1,9}$/.test(value))throw Error('Enter an actual nonnegative subscriber count.');await competitionCall('admin_subscribers',{total:Number(value)});await refresh();message('Subscriber snapshot saved.')})
 }catch(e){if(panel.isConnected)panel.textContent='Competition analytics unavailable: '+e.message}
}
function access(){
 nav('Access')
 root.innerHTML='<small>Private workspace</small><h1>Two administrators</h1><p>You both have full publishing, analytics and league controls. This workspace is restricted to these two accounts.</p><div class="grid">'+model.team.map(u=>'<article><small>Administrator</small><h3>'+h(u.email)+'</h3><p>'+(!u.enabled?'Disabled':u.member?'Active':Date.parse(u.expires)>Date.now()?'Invited until '+date(u.expires):'Invitation expired')+'</p></article>').join('')+'</div><br><div class="panel"><h2>Change your password</h2><p>This changes only your own staff password.</p>'+field('oldPw','Current password','','password',72)+field('newPw','New password · at least 12 characters','','password',72)+field('newConfirm','Confirm new password','','password',72)+btn('changePw','Update password','primary')+'</div>'
 $('changePw').onclick=()=>run(async()=>{
  const password=$('newPw').value
  if(password.length<12||new TextEncoder().encode(password).length>72||password!==$('newConfirm').value)throw Error('Use a matching password of 12 characters or more and at most 72 bytes.')
  const verified=await send('/auth/v1/token?grant_type=password',{email:session.user.email,password:$('oldPw').value})
  const r=await fetch(api+'/auth/v1/user',{method:'PUT',headers:{apikey:key,Authorization:'Bearer '+verified.access_token,'Content-Type':'application/json'},body:JSON.stringify({password})})
  if(!r.ok)throw Error('Could not update password. Try a different password.')
  session=verified;access();message('Password changed.')
 })
}
})()

