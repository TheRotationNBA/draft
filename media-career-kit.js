/* Original practical creator tools: no external calls or communications. */
;(()=>{
'use strict';
const tabs=[['portfolio','Creator Portfolio','Organize your own selected work, describe your contributions, and export a private sample index.'],['interview','Mock Media Interview','Practice answering an original editor or producer interview prompt using a timer, notes, and a self-check.'],['pitch','Editorial Pitch Draft','Build an original article or segment proposal for a hypothetical editor. This is a draft only; nothing is sent.'],['calendar','Creator Release Calendar','Track your own production deadlines, format, status and next steps. Export the filtered schedule.'],['media-kit','Creator Media Kit','Prepare a one-page introduction using your actual skills, experience and manually sourced audience information.']];
const defaults={portfolio:{rows:[],filter:'all'},interview:{prompt:0,duration:60,notes:'',check:[],last:0},pitch:{subject:'',angle:'',audience:'',why:'',sources:'',format:'Article',deliverable:'',deadline:'',samples:'',intro:''},calendar:{rows:[],filter:'all'},'media-kit':{name:'',focus:'',bio:'',skills:'',experience:'',services:'',sample:'',metric:'',value:'',source:'',asof:''}};
const formatList=['Article','Podcast','Video','Newsletter','Social post','Photo essay','Other'];
const statusList=['Idea','Draft','Review','Ready','Published'];
const prompts=[
 {role:'Sports desk editor',q:'Walk me through how you would verify a time-sensitive roster-change report before publishing it.',hint:'Consider source credibility, date, context, what is confirmed, and how to correct a mistake.'},
 {role:'Cinema publication editor',q:'How would you build a thoughtful spoiler-safe film review while making your own voice clear?',hint:'Discuss audience, personal analysis, craft observations, evidence and avoiding major plot reveals.'},
 {role:'Video producer',q:'Tell me how you would turn an unfamiliar sports or cinema topic into a short, accurate explanatory video.',hint:'Discuss research, a clear hook, visual plan, captions and how you would confirm facts.'},
 {role:'Editorial team lead',q:'Describe how you would respond if a published claim was challenged with new evidence.',hint:'Consider verifying the correction, acknowledging the issue, and updating the appropriate format.'},
 {role:'Creative hiring manager',q:'Explain a piece of original work you are proud of, your specific contribution and what you would improve.',hint:'Use a real example, name your role, describe an outcome honestly, and reflect on learning.'}
];
const checkLabels=['Answered the specific question','Used a concrete example or workflow','Named evidence or honest limits','Finished with a clear takeaway'];
const E=(t,x='',c='')=>{let n=document.createElement(t);n.textContent=x;if(c)n.className=c;return n},B=(t,fn,c='')=>{let n=E('button',t,c);n.type='button';n.onclick=fn;return n},put=(n,...all)=>{n.append(...all);return n};
const key='scope-media-career-v1',clone=x=>JSON.parse(JSON.stringify(x)),clean=x=>typeof x==='string'?x.slice(0,1200):'',pick=(x,choices,otherwise)=>choices.includes(x)?x:otherwise;
const dateOk=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
const safeUrl=x=>{if(!x.trim())return '';try{let u=new URL(x);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
function normalize(id,v){const d=clone(defaults[id]);if(!v||typeof v!=='object')return d;
 if(id==='portfolio'){d.rows=Array.isArray(v.rows)?v.rows.slice(0,30).filter(r=>r&&typeof r==='object'&&clean(r.title).trim()).map(r=>({title:clean(r.title),format:pick(r.format,formatList,'Other'),url:safeUrl(clean(r.url)),skill:clean(r.skill),role:clean(r.role)})):[];d.filter=pick(v.filter,['all',...formatList],'all');return d}
 if(id==='calendar'){d.rows=Array.isArray(v.rows)?v.rows.slice(0,50).filter(r=>r&&typeof r==='object'&&clean(r.title).trim()&&dateOk(r.due)).map(r=>({title:clean(r.title),format:pick(r.format,formatList,'Other'),due:r.due,status:pick(r.status,statusList,'Idea'),next:clean(r.next)})):[];d.filter=pick(v.filter,['all','upcoming','overdue','published'],'all');return d}
 if(id==='interview'){d.prompt=Number.isInteger(v.prompt)&&v.prompt>=0&&v.prompt<prompts.length?v.prompt:0;d.duration=[30,60,90].includes(v.duration)?v.duration:60;d.notes=clean(v.notes);d.check=Array.isArray(v.check)?[...new Set(v.check.filter(x=>Number.isInteger(x)&&x>=0&&x<checkLabels.length))]:[];d.last=Number.isInteger(v.last)&&v.last>=0&&v.last<=90?v.last:0;return d}
 for(const k of Object.keys(d))d[k]=clean(v[k]);if(id==='pitch'){d.format=pick(v.format,formatList,'Article');d.deadline=dateOk(v.deadline)?v.deadline:''}else{d.asof=dateOk(v.asof)?v.asof:'';d.sample=safeUrl(clean(v.sample))}
 return d
}
let tool=new URLSearchParams(location.search).get('tool');if(!tabs.some(t=>t[0]===tool))tool='portfolio';
let stored={};try{stored=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let model=normalize(tool,stored[tool]),dirty=false,out='',renderOutput=()=>{},timer=null,start=0,remaining=model.duration||60,active=false,finishTime=0;
const nav=document.getElementById('mckTabs'),root=document.getElementById('mckTool'),meta=tabs.find(t=>t[0]===tool);
for(const [id,name]of tabs){let a=E('a',name);a.href='./media-career-kit.html?tool='+id;if(id===tool)a.setAttribute('aria-current','page');a.onclick=e=>{if((dirty||active)&&!confirm('Leave this tool without saving your latest changes?'))e.preventDefault()};nav.append(a)}
const h=E('h2',meta[1]);h.id='mckHeading';root.replaceChildren(E('small','CAREER TOOL '+(tabs.indexOf(meta)+1)+' / 5','mckKicker'),h,E('p',meta[2],'mckHint'));
const grid=E('div','','mckGrid'),form=E('div','','mckPanel'),result=E('div','','mckPanel'),status=E('p','','mckStatus'),printed=E('pre','','mckPrint');status.setAttribute('role','status');grid.append(form,result);root.append(grid);
const output=E('textarea','','mckOutput');output.readOnly=true;output.id='mckOutput';output.setAttribute('aria-label','Private working document');
const preview=E('div','','mckResultsList');
result.append(E('h3','Your private document'),E('p','Live preview · nothing is posted or sent. Review your own entries for accuracy before sharing.','mckHint'),preview,output);
function update(text){out=text;output.value=text;printed.textContent=text}
function mark(){dirty=true;renderOutput()}
function field(obj,k,label,kind='text',after=null){let l=E('label','','mckField'),el;if(Array.isArray(kind)){el=E('select');for(const o of kind){const id=Array.isArray(o)?o[0]:o,name=Array.isArray(o)?o[1]:o;let n=E('option',name);n.value=id;el.append(n)}}else{el=E(kind==='long'?'textarea':'input');if(kind!=='long')el.type=kind;el.maxLength=kind==='long'?1200:200}el.value=obj[k]??'';el.name=k;el.oninput=()=>{obj[k]=el.value;if(after)after();else mark()};l.append(E('span',label),el);return l}
const f=x=>clean(x).trim()||'[not provided]';
function localDate(){let d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addOrEdit(id,entry,index){if(!entry.title.trim()){status.textContent='Enter a project title first.';return false}if(id==='portfolio'&&entry.url.trim()&&!safeUrl(entry.url)){status.textContent='Use a valid http or https work link, or leave it blank. Links are never opened automatically.';return false}if(id==='calendar'&&!dateOk(entry.due)){status.textContent='Choose a valid release deadline.';return false}
 const n=normalize(id,{rows:[entry]}).rows[0];if(!n)return false;if(index>=0)model.rows[index]=n;else model.rows.push(n);dirty=true;status.textContent=index>=0?'Entry updated.':'Entry added.';return true}
let editing=-1,draft=null;
function empty(id){return id==='portfolio'?{title:'',format:'Article',url:'',skill:'',role:''}:{title:'',format:'Article',due:'',status:'Idea',next:''}}
function listTool(){
 const id=tool;draft=draft||empty(id);
 form.replaceChildren(E('h3',editing<0?'Add an entry':'Edit selected entry'));
 const defs=id==='portfolio'?[['title','Work title'],['format','Format',formatList],['url','Your sample link (optional; not fetched)','url'],['role','Your specific contribution','long'],['skill','Skills demonstrated']]:[['title','Content project'],['format','Format',formatList],['due','Release deadline','date'],['status','Workflow status',statusList],['next','Next action or dependency','long']];
 for(const [k,label,kind]of defs)form.append(field(draft,k,label,kind,()=>{dirty=true}));
 const submit=B(editing<0?'Add to '+(id==='portfolio'?'portfolio':'calendar'):'Update entry',()=>{if(editing<0&&model.rows.length>=(id==='portfolio'?30:50)){status.textContent='Entry limit reached. Remove an item or export the current list.';return}if(addOrEdit(id,draft,editing)){editing=-1;draft=empty(id);listTool()}},'mckPrimary');
 form.append(put(E('div','','mckActions'),submit,B('Clear entry form',()=>{editing=-1;draft=empty(id);listTool()})));
 if(id==='portfolio')form.append(field(model,'filter','Filter portfolio', [['all','All formats'],...formatList.map(v=>[v,v])],()=>{dirty=true;renderOutput()}));
 else form.append(field(model,'filter','Filter release plan',[['all','All deadlines'],['upcoming','Upcoming / today'],['overdue','Overdue / incomplete'],['published','Marked published']],()=>{dirty=true;renderOutput()}));
 form.append(E('p',id==='portfolio'?'Record only work you created or contributed to. A link is a personal reference, not a verified credit.':'Deadlines use dates on this device. Published means you manually marked the work published, not verified publication.','mckNote'));
 renderOutput=()=>{const today=localDate();let shown=model.rows.map((r,i)=>({r,i}));
 if(id==='portfolio')shown=shown.filter(({r})=>model.filter==='all'||r.format===model.filter);
 else shown=shown.filter(({r})=>model.filter==='all'||(model.filter==='published'?r.status==='Published':r.status!=='Published'&&(model.filter==='overdue'?r.due<today:r.due>=today))).sort((a,b)=>a.r.due.localeCompare(b.r.due)||a.i-b.i);
 preview.replaceChildren(E('p',shown.length+' of '+model.rows.length+' entries shown.','mckTag'));
 for(const {r,i}of shown){
  const card=E('article','','mckCard');card.append(E('b',r.title),E('small',id==='portfolio'?r.format:r.due+' · '+r.format+' · '+r.status));
  card.append(E('p',id==='portfolio'?f(r.role):f(r.next)));
  if(id==='portfolio'&&r.url)card.append(E('small',r.url));
  if(id==='calendar'&&r.status!=='Published'&&r.due<today)card.append(E('small','Past deadline · incomplete','mckAlert'));
  const edit=B('Edit entry',()=>{editing=i;draft=clone(r);listTool();form.querySelector('[name=title]')?.focus()}),del=B('Remove entry',()=>{if(!confirm('Remove this entry from the working list?'))return;model.rows.splice(i,1);editing=-1;draft=empty(id);dirty=true;listTool()},'mckWarn');
  card.append(put(E('div','','mckActions'),edit,del));preview.append(card)
 }
 if(id==='portfolio')update('CREATOR PORTFOLIO · SELF-REPORTED WORK\nFilter: '+model.filter+'\n\n'+shown.map(({r},i)=>[i+1+'. '+r.title+' · '+r.format,'Contribution: '+f(r.role),'Skills: '+f(r.skill),'Reference: '+f(r.url)].join('\n')).join('\n\n')+'\n\nReview entries and credit other contributors accurately.');
 else update('CREATOR RELEASE CALENDAR · PRIVATE PLAN\nAs of '+today+' · Filter '+model.filter+'\n\n'+shown.map(({r})=>[r.due+' — '+r.title+' · '+r.format,'Status: '+r.status+(r.status!=='Published'&&r.due<today?' (past deadline)':''),'Next action: '+f(r.next)].join('\n')).join('\n\n')+'\n\nDates and statuses are manually entered. No automatic publication or reminders.');
 };renderOutput()
}
function stopTimer(){if(timer){clearInterval(timer);timer=null}active=false}
function interview(){
 stopTimer();remaining=model.duration;form.replaceChildren(E('h3','Original practice prompt'),field(model,'prompt','Choose interviewer role',prompts.map((p,i)=>[String(i),p.role]),()=>{model.prompt=Number(model.prompt);model.last=0;dirty=true;interview()}),field(model,'duration','Response time',[['30','30 seconds'],['60','60 seconds'],['90','90 seconds']],()=>{model.duration=Number(model.duration);model.last=0;dirty=true;interview()}));
 const prompt=prompts[model.prompt];form.append(E('h3',prompt.q),E('p',prompt.hint,'mckHint'));
 const clock=E('span','','mckClock');clock.setAttribute('aria-label','Practice time remaining');const label=E('span','Ready','','');let toggle,finish;
 const paint=()=>{clock.textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');label.textContent=active?'Practice in progress':remaining===0?'Time is up':remaining<model.duration?'Paused / finished':'Ready';toggle.textContent=active?'Pause timer':remaining===0?'Start again':'Start practice';finish.disabled=remaining===model.duration};
 const tick=()=>{remaining=Math.max(0,Math.ceil((finishTime-performance.now())/1000));if(!remaining){stopTimer();model.last=model.duration;dirty=true;renderOutput();status.textContent='Time is up. Review your response using the self-check.'}paint()};
 toggle=B('Start practice',()=>{if(active){tick();stopTimer();paint()}else{if(remaining===0)remaining=model.duration;finishTime=performance.now()+remaining*1000;active=true;dirty=true;timer=setInterval(tick,150);paint()}},'mckPrimary');
 finish=B('Finish response',()=>{if(active){tick();stopTimer()}model.last=Math.max(1,model.duration-remaining);remaining=0;dirty=true;renderOutput();paint();status.textContent='Practice complete. Review your own answer.'});
 form.append(put(E('div','','mckTimer'),clock,label),put(E('div','','mckActions'),toggle,finish,B('Reset timer',()=>{stopTimer();remaining=model.duration;model.last=0;dirty=true;renderOutput();paint()})),field(model,'notes','Private response notes (no microphone or recording)','long'),E('h3','Self-check after practicing'));
 checkLabels.forEach((label,i)=>{let input=E('input');input.type='checkbox';input.checked=model.check.includes(i);input.onchange=()=>{model.check=input.checked?[...new Set([...model.check,i])]:model.check.filter(v=>v!==i);mark()};form.append(put(E('label','','mckCheck'),input,E('span',label)))});
 renderOutput=()=>{preview.replaceChildren(E('p',model.check.length+' / '+checkLabels.length+' personal reflection items checked. This is your self-assessment, not a hiring result.','mckTag'));
 update('MOCK MEDIA INTERVIEW · PRIVATE PRACTICE\nRole: '+prompt.role+'\nPrompt: '+prompt.q+'\nPlanned response: '+model.duration+' seconds\n'+(model.last?'Recorded practice timer: '+model.last+' seconds':'No finished timer result yet')+'\n\nResponse notes:\n'+f(model.notes)+'\n\nSELF-CHECK\n'+checkLabels.map((l,i)=>(model.check.includes(i)?'[x] ':'[ ] ')+l).join('\n')+'\n\nThis is a self-review, not a recording, professional evaluation or hiring prediction.')};renderOutput();paint()
}
function pitch(){
 form.replaceChildren(E('h3','Prepare a hypothetical editorial pitch'));
 const fields=[['subject','Proposed working subject'],['angle','Original editorial angle','long'],['audience','Intended readers / viewers'],['why','Why now? What is useful or different?','long'],['sources','Research plan / evidence to verify','long'],['format','Proposed publication format',formatList],['deliverable','Scope or deliverable'],['deadline','Proposed delivery date','date'],['samples','Relevant work samples or experience','long'],['intro','Optional brief introduction','long']];
 for(const [k,t,kind]of fields)form.append(field(model,k,t,kind));
 form.append(E('p','No email address or recipient is requested. Verify your facts and permissions before contacting any publication yourself.','mckNote'));
 renderOutput=()=>{preview.replaceChildren(E('p','DRAFT ONLY · NO EMAIL OR SUBMISSION','mckAlert'));update('EDITORIAL PITCH — PRIVATE DRAFT\nSubject: '+f(model.subject)+'\n\nHello Editor,\n\n'+f(model.intro)+'\n\nPROPOSED ANGLE\n'+f(model.angle)+'\n\nAudience: '+f(model.audience)+'\nWhy it matters now: '+f(model.why)+'\nResearch plan / verification: '+f(model.sources)+'\nFormat: '+model.format+'\nDeliverable: '+f(model.deliverable)+'\nProposed deadline: '+f(model.deadline)+'\nRelevant samples: '+f(model.samples)+'\n\nReview and personalize this draft. No communication has been sent.')};renderOutput()
}
function mediaKit(){
 form.replaceChildren(E('h3','Build your truthful one-page introduction'));
 const fields=[['name','Creator / public working name'],['focus','Sports or cinema focus'],['bio','Concise creator bio','long'],['skills','Actual skills'],['experience','Actual experience / role credits','long'],['services','Types of collaboration you offer','long'],['sample','Optional public portfolio link','url'],['metric','Audience metric, e.g. newsletter subscribers'],['value','Observed value (optional)'],['source','Your manual source, e.g. own dashboard'],['asof','Source measurement date','date']];
 for(const [k,t,kind]of fields){const row=field(model,k,t,kind);const cap={name:80,focus:100,bio:350,skills:180,experience:240,services:220,sample:200,metric:60,value:50,source:120}[k];if(cap){const input=row.querySelector('input,textarea');input.maxLength=cap;model[k]=model[k].slice(0,cap);input.value=model[k]}form.append(row)}
 form.append(E('p','Audience details are omitted unless metric, observed value, named source and measurement date are all entered. This tool never estimates or independently verifies reach. No private contact details are needed.','mckNote'));
 renderOutput=()=>{
 const complete=[model.metric,model.value,model.source].every(x=>x.trim())&&dateOk(model.asof)&&model.asof<=localDate();const invalidLink=model.sample.trim()&&!safeUrl(model.sample);const metricText=complete?'Manual audience report: '+model.metric+' — '+model.value+'\nSource: '+model.source+' · As of '+model.asof+'\nSelf-reported, not independently verified.':'Audience data: not included (no complete dated manual report).';
 preview.replaceChildren(E('p',complete?'Dated manual audience report included.':'Audience data omitted until complete, non-future dated source evidence is entered.','mckTag'));
 if(invalidLink)preview.append(E('p','Invalid URL omitted. Only http/https public links are accepted.','mckAlert'));
 update('CREATOR MEDIA KIT · PRIVATE ONE-PAGE INTRODUCTION\n'+f(model.name)+'\n'+f(model.focus)+'\n\nBIO\n'+f(model.bio)+'\n\nSKILLS\n'+f(model.skills)+'\n\nEXPERIENCE\n'+f(model.experience)+'\n\nCOLLABORATION\n'+f(model.services)+'\n\nWORK SAMPLE\n'+(safeUrl(model.sample)||'[not provided]')+'\n\nAUDIENCE\n'+metricText+'\n\nReview all claims and credits before sharing. No endorsement implied.')
 };renderOutput()
}
const render={portfolio:listTool,calendar:listTool,interview,pitch,'media-kit':mediaKit}[tool];render();
async function copy(){try{await navigator.clipboard.writeText(out);status.textContent='Copied the private document.'}catch{output.focus();output.select();status.textContent='Clipboard unavailable. Copy the selected text manually.'}}
function download(){const blob=new Blob([out],{type:'text/plain;charset=utf-8'}),u=URL.createObjectURL(blob),a=E('a');a.href=u;a.download='media-career-'+tool+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500);status.textContent='Downloaded the private document.'}
function save(){try{if(draft&&draft.title.trim()&&['portfolio','calendar'].includes(tool)){status.textContent='Add or update the current entry first, then save the list.';return}let s=JSON.parse(localStorage.getItem(key)||'{}')||{};s[tool]=normalize(tool,model);localStorage.setItem(key,JSON.stringify(s));dirty=false;status.textContent='Saved on this device only.'}catch{status.textContent='Device storage unavailable. Download your document instead.'}}
function clear(){if(!confirm('Clear this tool’s working state and saved copy?'))return;stopTimer();try{let s=JSON.parse(localStorage.getItem(key)||'{}')||{};delete s[tool];localStorage.setItem(key,JSON.stringify(s))}catch{}model=clone(defaults[tool]);editing=-1;draft=null;dirty=false;render();status.textContent='This tool was reset.'}
root.append(put(E('div','','mckActions'),B('Save on this device',save,'mckPrimary'),B('Copy document',copy),B('Download .txt',download),B('Print document',()=>window.print()),B('Reset this tool',clear,'mckWarn')),status,printed);
window.addEventListener('beforeunload',e=>{if(dirty||active){e.preventDefault();e.returnValue=''}});
})();
