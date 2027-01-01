/* Existing private Playbook feedback route, with local-only report preparation. */
;(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeFeedbackCenter=api})(typeof window!=='undefined'?window:globalThis,()=>{
'use strict';
const CATEGORIES=Object.freeze({
 'Navigation and layout':['Home & sports gateways','Start Here','Universal search','Feature guide','Mobile navigation','Tutorials','My Full Scope'],
 'NBA draft and trade':['NBA Mock Draft Simulator','NBA Trade Machine','NBA Future Draft Lab','NBA Trade Finder & CPU Negotiations','Draft Stock Watch','Expansion Draft','Private 1-v-1 Draft Duel'],
 'NFL draft and trade':['NFL Draft Simulator','NFL Trade Machine','NFL roster / cap','Draft Stock Watch','Private 1-v-1 Draft Duel'],
 'Fantasy / Our GM':['Our GM Fantasy Hub','NBA Fantasy Leagues','NFL Fantasy Leagues','Live Shared Fantasy Draft','Fantasy Trades & Waivers','Fantasy Scores, Standings & Injury Management'],
 'Scores, stats and news':['NBA & NFL Stats Center','Game Day','Live scores and schedules','Explore The Full Scope HQ','Prime Time Game Center','News & Moves','Player Center'],
 'Games and competition':['Competition Center','Daily Challenge','NBA Sports Trivia','NFL Sports Trivia','Beat Nick','Fan Passport','Leaderboards','Fan competitions'],
 'Movies and editorial':['End Credit Takes Film Room','Movie Trivia','Movie Matchups','Nick’s Editorial Hub','Reader Mailbag','Nick’s Picks & Debates','The Rotation magazine'],
 'Accounts, saves and privacy':['My Full Scope Account','Encrypted HQ sync','Universe Cloud Saves','Our GM recovery','My saved drafts and trades','Privacy & support','Notification Center'],
 'Accessibility and performance':['Touch / keyboard controls','Screen reader','Text and contrast','Slow page / layout movement','Connection and offline behavior'],
 'Other / not sure':[]
});
const OTHER='Another feature / not sure',TYPES=['Suggestion','Bug report','General feedback'],DEVICES=['Prefer not to say','Android phone / Chrome','iPhone / Safari','Android phone / another browser','iPhone / another browser','Tablet','Desktop / Chrome','Desktop / Edge','Desktop / Safari','Desktop / Firefox','Other'];
const count=s=>[...s].length;
const normalize=s=>typeof s==='string'?s.replace(/\r\n?/g,'\n').trim():'';
function sensitive(s){
 return /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/u.test(s)||
 /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(s)||
 /(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}\b|\b\d{10,15}\b/.test(s)||
 /\b(?:HQ-|UN-)[A-Za-z0-9_-]{20,}|\b[0-9a-f]{48,}\b|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./i.test(s)||
 /(?:password|passphrase|recovery code|private code|access[_ -]?token|refresh[_ -]?token|api[_ -]?key|secret)\s*[:=]\s*\S+/i.test(s)||
 /https?:\/\/[^\s<>]*[?#][^\s<>]*|https?:\/\/[^\s<>]*@|mailto:/i.test(s);
}
function field(s,label,min,max){s=normalize(s);if(count(s)<min||count(s)>max)throw Error(label+' must be '+(min?min+'–':'at most ')+max+' characters.');if(sensitive(s))throw Error(label+' appears to include contact details, private credentials, a sensitive link or unsafe control characters. Remove them before continuing.');return s}
function prepare(raw){
 if(!raw||!TYPES.includes(raw.type))throw Error('Choose a report type.');if(!Object.hasOwn(CATEGORIES,raw.category))throw Error('Choose a category.');
 if(![...CATEGORIES[raw.category],OTHER].includes(raw.feature))throw Error('Choose the affected feature or Not sure.');if(!DEVICES.includes(raw.device))throw Error('Choose a device option.');
 const title=field(raw.title,'Title',3,120),details=field(raw.details,'Details',3,850),steps=field(raw.steps,'Steps',0,400),expected=field(raw.expected,'Expected result',0,250);
 const lines=['Type: '+raw.type,'Category: '+raw.category,'Feature: '+raw.feature,'Device: '+raw.device,'Private reply requested: '+(raw.reply===true?'Yes, in this browser':'No preference'),'','Details:\n'+details];
 if(steps)lines.push('','Steps to reproduce:\n'+steps);if(expected)lines.push('','Expected result or proposed improvement:\n'+expected);
 const body=lines.join('\n');if(count(body)>1800)throw Error('The complete report is '+count(body)+' characters; shorten it to 1,800 or fewer.');
 return {report:'FULL SCOPE PRIVATE FEEDBACK REPORT\nTitle: '+title+'\n\n'+body,payload:{kind:raw.type==='Bug report'?'Bug report':'Feedback',title,body,consent:false},bodyLength:count(body)}
}
function cleanHistory(rows){if(!Array.isArray(rows))throw Error('History unavailable.');return rows.filter(x=>x&&['Feedback','Bug report'].includes(x.kind)&&typeof x.title==='string'&&count(x.title)<=120&&['New','Reviewed','Resolved'].includes(x.status)).slice(0,20).map(x=>({kind:x.kind,title:x.title,status:x.status,reply:typeof x.reply==='string'?x.reply.slice(0,1600):'',created:typeof x.created==='string'&&Number.isFinite(Date.parse(x.created))?x.created:null}))}
const E=(d,tag,text='',cls='')=>{const n=d.createElement(tag);if(text!=='')n.textContent=text;if(cls)n.className=cls;return n};
function select(d,label,items){const wrap=E(d,'label',label),s=E(d,'select');s.setAttribute('aria-label',label);for(const v of items){const o=E(d,'option',v);o.value=v;s.append(o)}wrap.append(s);return [wrap,s]}
function text(d,label,max,multi=false){const wrap=E(d,'label',label),i=E(d,multi?'textarea':'input');i.maxLength=max;i.setAttribute('aria-label',label);if(multi)i.rows=4;else i.type='text';wrap.append(i);return [wrap,i]}
const btn=(d,label,fn,cls='')=>{const b=E(d,'button',label,cls);b.type='button';b.addEventListener('click',fn);return b};
const link=(d,label,href,external=false)=>{const a=E(d,'a',label,'feedback-link');a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a};
function mount(root,{submit,history,isCurrent=()=>true}={}){
 const d=root.ownerDocument,win=d.defaultView;root.replaceChildren();const shell=E(d,'div','','feedback-center');root.append(shell);
 const top=E(d,'section','','feedback-head');top.append(E(d,'small','THE FULL SCOPE · PRIVATE SUPPORT'),E(d,'h2','Feedback & Bug Reports'),E(d,'p','Help us make The Full Scope better. Prepare a clear suggestion or reproducible issue, then choose whether to share it yourself or send it privately to the existing administrator inbox. Nothing is sent automatically.'));
 shell.append(top);
 const form=E(d,'form','','feedback-form');form.addEventListener('submit',e=>e.preventDefault());
 const [tl,t]=select(d,'Report type',TYPES),[cl,c]=select(d,'Category',['Choose a category',...Object.keys(CATEGORIES)]),[fl,f]=select(d,'Affected feature',[OTHER]),[dl,dv]=select(d,'Device / browser (optional; never auto-collected)',DEVICES);
 const [titleLabel,title]=text(d,'Short title (required)',120),[detailsLabel,details]=text(d,'What happened, or what would make it better? (required)',850,true),[stepsLabel,steps]=text(d,'Steps to reproduce (optional)',400,true),[expectedLabel,expected]=text(d,'Expected result / proposed improvement (optional)',250,true);
 title.required=details.required=true;
 const opts=E(d,'div','','feedback-grid');opts.append(tl,cl,fl,dl);form.append(E(d,'h3','1. Describe your report'),opts,titleLabel,detailsLabel,stepsLabel,expectedLabel);
 const replyLabel=E(d,'label','','feedback-check'),reply=E(d,'input');reply.type='checkbox';reply.setAttribute('aria-label','Request a private reply in this browser (optional).');replyLabel.append(reply,E(d,'span','Request a private reply in this browser (optional). No email address or phone number is collected.'));form.append(replyLabel);
 const privacy=E(d,'p','Do not enter names, email addresses, phone numbers, passwords, private codes, screenshots, or links containing account/query information. This report is always private when sent through the staff inbox; publication consent is never requested.','feedback-note');form.append(privacy);
 const status=E(d,'p','','feedback-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const error=E(d,'p','','feedback-error');error.setAttribute('role','alert');error.hidden=true;
 let prepared=null,busy=false,submitted=false;
 const raw=()=>({type:t.value,category:c.value,feature:f.value,device:dv.value,title:title.value,details:details.value,steps:steps.value,expected:expected.value,reply:reply.checked});
 const previewSection=E(d,'section','','feedback-preview');previewSection.hidden=true;const preview=E(d,'pre','','feedback-report');preview.tabIndex=0;preview.setAttribute('aria-label','Prepared feedback report');const counter=E(d,'p','','feedback-note');
 const ackLabel=E(d,'label','','feedback-check'),ack=E(d,'input');ack.type='checkbox';ack.setAttribute('aria-label','I reviewed this report and want to send it privately to The Full Scope staff.');ackLabel.append(ack,E(d,'span','I reviewed this report and want to send it privately to The Full Scope staff. I understand that a reply, if provided, is visible only through this browser’s existing private inbox.'));
 const sendError=E(d,'p','','feedback-error');sendError.setAttribute('role','alert');sendError.hidden=true;
 const actions=E(d,'div','','feedback-actions'),send=btn(d,'Send privately to staff',sendReport,'feedback-primary'),copy=btn(d,'Copy report',copyReport),share=btn(d,'Share report…',shareReport);
 actions.append(copy,share);previewSection.append(E(d,'h3','2. Review your report'),counter,preview,actions,ackLabel,send,sendError,status);
 const prepareBtn=btn(d,'Prepare report',()=>{if(busy)return;clearError();try{prepared=prepare(raw());submitted=false;ack.checked=false;preview.textContent=prepared.report;counter.textContent=prepared.bodyLength+' / 1,800 report characters. Review before sending.';previewSection.hidden=false;paint();status.textContent='Report prepared on this device. Nothing has been sent.';preview.focus()}catch(e){prepared=null;previewSection.hidden=true;showError(e.message);paint()}},'feedback-primary');
 const reset=btn(d,'Clear form',()=>{if(busy)return;form.reset();updateFeatures();invalidate();status.textContent='Form cleared. Nothing was sent.'});
 form.append(prepareBtn,reset,error);shell.append(form,previewSection);
 function clearError(){error.textContent='';error.hidden=true;sendError.textContent='';sendError.hidden=true}
 function showError(s){error.textContent=s;error.hidden=false}
 function paint(){send.disabled=busy||!prepared||!ack.checked||submitted;copy.disabled=busy||!prepared;share.disabled=busy||!prepared;prepareBtn.disabled=busy;reset.disabled=busy;ack.disabled=busy||submitted;for(const el of [t,c,f,dv,title,details,steps,expected,reply])el.disabled=busy}
 function invalidate(){if(busy)return;prepared=null;submitted=false;ack.checked=false;previewSection.hidden=true;clearError();paint();status.textContent=''}
 function updateFeatures(){f.replaceChildren();for(const name of [...(CATEGORIES[c.value]||[]),OTHER]){const o=E(d,'option',name);o.value=name;f.append(o)}}
 c.addEventListener('change',()=>{updateFeatures();invalidate()});for(const el of [t,f,dv,title,details,steps,expected,reply])el.addEventListener('input',invalidate);ack.addEventListener('change',paint);
 async function copyReport(){if(!prepared)return;try{await win.navigator.clipboard.writeText(prepared.report);if(isCurrent())status.textContent='Report copied. No additional staff submission was sent.'}catch{if(!isCurrent())return;const box=E(d,'textarea');box.readOnly=true;box.value=prepared.report;box.setAttribute('aria-label','Copyable feedback report');previewSection.append(box);box.focus();box.select();status.textContent='Copy the selected report text. No additional staff submission was sent.'}}
 async function shareReport(){if(!prepared)return;try{if(typeof win.navigator.share==='function'){await win.navigator.share({title:'Full Scope feedback report',text:prepared.report});if(isCurrent())status.textContent='Device share completed or returned. The staff inbox was not contacted.';return}}catch(e){if(e?.name==='AbortError'){if(isCurrent())status.textContent='Share canceled. Nothing was sent to staff.';return}}await copyReport()}
 async function sendReport(){
  if(busy||!prepared||!ack.checked||submitted||typeof submit!=='function')return;clearError();busy=true;paint();status.textContent='Sending to the private administrator inbox…';
  const payload=prepared.payload;
  try{const r=await submit(payload);if(r?.ok!==true)throw Error('Submission was not confirmed.');if(!isCurrent())return;submitted=true;ack.checked=false;status.textContent='Private report confirmed by the administrator inbox. A response is not guaranteed. Open your private report history below to check status.';await readHistory()}
  catch(e){if(!isCurrent())return;const safe=['Daily submission limit','Check your submission'].includes(e?.message)?e.message+'. ':'';sendError.textContent=safe+'Submission was not confirmed. Your report remains here. Check private history before retrying to avoid a duplicate.';sendError.hidden=false;ack.checked=false;status.textContent='No confirmed send.'}
  finally{busy=false;if(isCurrent())paint()}
 }
 const historyPanel=E(d,'section','','feedback-history'),historyStatus=E(d,'p','History is private to the existing browser identity. It is not an account-wide ticket system. Clearing browser data or moving devices can remove access.','feedback-note'),historyRows=E(d,'div');historyRows.setAttribute('aria-live','polite');const historyBtn=btn(d,'View / refresh private report history',readHistory);
 historyPanel.append(E(d,'h3','3. Private report history'),historyStatus,historyBtn,historyRows);shell.append(historyPanel);
 let historyBusy=false;
 async function readHistory(){if(historyBusy||typeof history!=='function'||!isCurrent())return;historyBusy=true;historyBtn.disabled=true;historyRows.replaceChildren(E(d,'p','Checking your browser’s private inbox…'));try{const rows=cleanHistory(await history());if(!isCurrent())return;historyRows.replaceChildren();if(!rows.length)historyRows.append(E(d,'p','No feedback reports returned for this browser.'));for(const row of rows){const item=E(d,'article','','feedback-history-item');item.append(E(d,'h4',row.title),E(d,'p',row.kind+' · '+row.status+(row.created?' · '+new Date(row.created).toLocaleDateString('en-US'):''),'feedback-note'));if(row.reply)item.append(E(d,'p',row.reply));historyRows.append(item)}}catch{if(isCurrent())historyRows.replaceChildren(E(d,'p','Private report history is unavailable. No records were invented.'))}finally{historyBusy=false;if(isCurrent())historyBtn.disabled=false}}
 const support=E(d,'section','','feedback-support');support.append(E(d,'h3','Other verified routes'),E(d,'p','Ask Nick through the existing private reader inbox for editorial or sports questions. The repository’s public GitHub issue form is another option for a simulator problem; it is public, so review and remove private details before posting. Opening a link does not submit your report.'),link(d,'Ask Nick privately','./playbook.html?view=Ask%20Nick'),link(d,'Privacy & support','./support.html'),link(d,'Open public GitHub issue','https://github.com/TheRotationNBA/draft/issues/new',true));shell.append(support);
 updateFeatures();paint();return shell
}
return {CATEGORIES,TYPES,DEVICES,OTHER,count,sensitive,prepare,cleanHistory,mount}
});
