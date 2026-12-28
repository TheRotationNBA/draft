;(()=>{
'use strict';
const E=(tag,text='',cls='')=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
const put=(p,...nodes)=>{p.append(...nodes);return p};
const row=(...x)=>put(E('div','','row'),...x);
const box=(title,body='')=>put(E('article'),E('h3',title),E('p',body));
const button=(label,fn,cl='')=>{let x=E('button',label,cl);x.type='button';x.onclick=fn;return x};
const select=(title,opts,val='')=>{const p=E('label',title),x=E('select');for(const z of opts){let o=E('option',z);o.value=z;x.append(o)}if(val)x.value=val;p.append(x);return [p,x]};
const input=(title,val='',type='text',length=160)=>{let p=E('label',title),x=E('input');x.type=type;x.value=val;x.maxLength=length;p.append(x);return [p,x]};
const area=(title,val='',max=2000)=>{let p=E('label',title),x=E('textarea');x.value=val;x.maxLength=max;p.append(x);return[p,x]};
const check=(title,value=false)=>{let p=E('label',title),x=E('input');x.type='checkbox';x.checked=value;p.prepend(x);return[p,x]};
const K=['Article','Agree/Disagree','Prediction','Awards','Movie Bracket','Player of Week','Survivor','Mailbag','Trivia Vote','Featured Challenge'];
window.ScopePlaybookAdmin=async function(root,call,run,notice){
 root.replaceChildren(E('h1','Playbook desk'),E('p','A private publishing and feedback workspace for the two existing administrators. Use Nick’s own approved words; verify sources and closing dates before publishing. Do not enter passwords or private contact information. Loading…'));
 const data=await call('admin_list');if(!root.isConnected)return;
 const refresh=()=>window.ScopePlaybookAdmin(root,call,run,notice);
 root.replaceChildren(E('h1','Playbook desk'),E('p','Publish article links, verified predictions, polls, community awards, movie brackets, weekly Survivor rounds and reader mail. These controls do not create fictitious performance or change staff permissions.'));
 const facts=E('div','','grid');
 for(const [label,n] of [['Profiles',data.profiles],['Opted-in public',data.publicProfiles],['Actual votes',data.votes],['Movie ratings',data.ratings],['Referred profiles',data.referrals]])facts.append(box(label,String(n)));
 root.append(facts);
 const form=E('section','','panel');form.append(E('h2','Publish a Playbook card'));
 const [kl,kind]=select('Section / card type',K),[tl,title]=input('Title'),[bl,body]=area('Description / editorial text'),[ol,opts]=area('Voting options, one per line (2–32 for ballots)','',3300),[sl,season]=input('Season or series (required for Survivor)','','text',60),[ll,link]=input('Article or challenge HTTPS link (optional)','','url',500),[cl,close]=input('Closes (your local time)','','datetime-local'),[fl,featured]=check('Feature this card on the Playbook',false);
 form.append(row(kl,tl),bl,ol,row(sl,ll),row(cl,fl),E('p','For Oscar predictions, include “Oscar” in the title or season. For Survivor, use the same season label each week and list only eligible teams. Submit only real predictions or approved opinion text. Outcomes must be recorded with a source after closure.'));
 form.append(button('Publish card',()=>run(async()=>{if(!title.value.trim()||!close.value)throw Error('Enter title and close time.');const choices=opts.value.split('\n').map(x=>x.trim()).filter(Boolean);if(!confirm('Publish "'+title.value.trim()+'" to the public Playbook now?'))return;await call('admin_card',{kind:kind.value,title:title.value.trim(),body:body.value.trim(),choices,season:season.value.trim(),link:link.value.trim(),closes:new Date(close.value).toISOString(),featured:featured.checked});await refresh();notice('Published Playbook card.')}),'primary'));root.append(form);
 const desk=E('section','','panel');desk.append(E('h2','Published cards · resolve or hide'));
 if(!data.cards.length)desk.append(E('p','No cards published.'));
 for(const c of data.cards){let a=box(c.title,c.kind+' · '+c.votes+' votes · '+(c.hidden?'Hidden':c.resolved?'Resolved':new Date(c.closes).toLocaleString()));if(c.hidden||c.resolved){if(c.resolved)a.append(E('p','Outcome: '+c.resolved.map(i=>c.choices[i]).join(', ')+' · '+(c.source||'')))}else if(c.choices.length&&Date.parse(c.closes)<=Date.now()){
 let checks=c.choices.map(x=>check(x,false)),[so,source]=input('Outcome verification HTTPS source','','url',500);a.append(E('p','Choose correct outcome(s). Survivor may have multiple winning teams.'),...checks.map(x=>x[0]),so,button('Record verified outcome',()=>run(async()=>{let winner=checks.flatMap((x,i)=>x[1].checked?[i]:[]);if(!winner.length||!source.value.startsWith('https://'))throw Error('Choose outcome and provide a source.');if(!confirm('Resolve this card? Outcome cannot be changed through this form.'))return;await call('admin_resolve',{id:c.id,resolved:winner,source:source.value.trim()});await refresh();notice('Outcome recorded.')})))}else if(c.choices.length)a.append(E('p',c.choices.join(' · ')));
 a.append(button(c.hidden?'Restore to public':'Hide from public',()=>run(async()=>{if(!confirm((c.hidden?'Restore':'Hide')+' this card?'))return;await call('admin_hide',{id:c.id,hidden:!c.hidden});await refresh();notice('Visibility updated.')})));desk.append(a)}
 root.append(desk);
 const inbox=E('section','','panel');inbox.append(E('h2','Reader submissions & feedback'),E('p','Read private questions, mailbag suggestions and problems. A reply is visible to that submitter only. If a reader explicitly opted in, staff can create a separate edited Mailbag card. Do not expose any identifying information.'));
 for(let c of data.inbox){let a=box(c.kind+' · '+c.title,c.body);a.append(E('small',c.status+' · '+new Date(c.created).toLocaleString()+' · '+(c.consent?'Permits editorial consideration':'Private only')));let [sl,s]=select('Status',['New','Reviewed','Resolved'],c.status),[rl,r]=area('Private reply',c.reply||'',1600);a.append(row(sl,rl),button('Save private response',()=>run(async()=>{await call('admin_inbox',{id:c.id,status:s.value,reply:r.value});await refresh();notice('Response saved.')})));inbox.append(a)}
 if(!data.inbox.length)inbox.append(E('p','No submissions yet.'));root.append(inbox)
};
})();
