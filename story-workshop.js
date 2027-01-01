/* Private original-story tools. No server, upload, tracking, media generation or AI. */
;(()=>{
'use strict';
const TOOLS=[
 ['pitch','Pitch builder','Build a logline and a concise pitch from your own protagonist, goal and stakes.'],
 ['trailer','Trailer storyboard','Arrange visual tiles, shot descriptions and sound notes into a timed trailer.'],
 ['character','Character arc','Explore a character’s wants, needs, contradictions and transformation.'],
 ['scene','Scene / episode planner','Organize story beats, conflict, purpose and transitions into a practical shoot or episode outline.'],
 ['review','Spoiler-safe review','Polish an original critique with a five-category rubric and a separate private spoiler note.']
], KEY='scope-story-workshop-v1', LIMIT=20;
const defaults={
 pitch:{title:'',genre:'Drama',hero:'',goal:'',obstacle:'',stakes:'',hook:'',audience:''},
 trailer:{title:'',rows:[{duration:5,visual:'',audio:'',text:''},{duration:10,visual:'',audio:'',text:''},{duration:15,visual:'',audio:'',text:''}]},
 character:{name:'',role:'',wants:'',needs:'',belief:'',wound:'',strength:'',flaw:'',trigger:'',choice:'',end:''},
 scene:{title:'',format:'Short film',rows:[{label:'Setup',location:'',action:'',conflict:'',transition:''},{label:'Turning point',location:'',action:'',conflict:'',transition:''},{label:'Resolution',location:'',action:'',conflict:'',transition:''}]},
 review:{title:'',format:'Film',verdict:'',performances:'',craft:'',themes:'',recommend:'',spoilers:'',story:3,acting:3,direction:3,sound:3,impact:3}
};
const rowKeys={trailer:['duration','visual','audio','text'],scene:['label','location','action','conflict','transition']};
const spec={
 pitch:[['title','Original project title'],['genre','Genre',['Drama','Comedy','Mystery','Adventure','Science fiction','Documentary','Animation','Thriller','Other']],['hero','Who is the protagonist? (include an article if needed)','long'],['goal','What do they need to accomplish? (verb phrase)','long'],['obstacle','What is in their way?','long'],['stakes','What could they lose?','long'],['hook','What makes this idea different?','long'],['audience','Who would connect with this story?']],
 trailer:[['title','Original trailer title']],
 character:[['name','Original character name'],['role','Role in the story'],['wants','External want','long'],['needs','Internal need','long'],['belief','Starting belief','long'],['wound','Formative pressure or wound','long'],['strength','Strength'],['flaw','Contradiction / flaw'],['trigger','Event that forces a choice','long'],['choice','Decisive action / sacrifice','long'],['end','Ending belief or behavior','long']],
 scene:[['title','Original project title'],['format','Format',['Short film','Feature','Episode','Web series','Stage scene','Other']]],
 review:[['title','Title or working title'],['format','Format',['Film','Episode','Series','Short film','Original draft']],['verdict','Opening take, without plot reveals','long'],['performances','Performance / character observations','long'],['craft','Direction, editing, images or sound','long'],['themes','Themes and personal response (no reveals)','long'],['recommend','Who should watch it, and why?','long'],['spoilers','PRIVATE SPOILER NOTES — never in the default export','long']]
};
const rubric=[['story','Story / structure'],['acting','Performances'],['direction','Direction / visual craft'],['sound','Sound / music'],['impact','Emotional impact']];
const clone=x=>JSON.parse(JSON.stringify(x));
const safeString=x=>typeof x==='string'?x.slice(0,1200):'';
const safeNumber=(x,low,high,fallback)=>Number.isFinite(Number(x))?Math.max(low,Math.min(high,Math.round(Number(x)))):fallback;
function normalize(id,x){
 let out=clone(defaults[id]);if(!x||typeof x!=='object')return out;
 for(const k of Object.keys(out)){
  if(k==='rows'){if(Array.isArray(x.rows)){out.rows=x.rows.slice(0,LIMIT).filter(r=>r&&typeof r==='object').map(r=>Object.fromEntries(rowKeys[id].map(k=>[k,k==='duration'?safeNumber(r[k],1,120,5):safeString(r[k])])));if(!out.rows.length)out.rows=clone(defaults[id].rows)}}
  else if(typeof out[k]==='number')out[k]=safeNumber(x[k],1,5,3);
  else if(typeof x[k]==='string')out[k]=safeString(x[k]);
 }
 return out;
}
const E=(tag,t='',cls='')=>{let n=document.createElement(tag);n.textContent=t;if(cls)n.className=cls;return n};
const button=(t,fn,cls='')=>{let n=E('button',t,cls);n.type='button';n.onclick=fn;return n};
const f=x=>x.trim()||'[to develop]';
const seconds=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
let tool=new URLSearchParams(location.search).get('tool');if(!TOOLS.some(t=>t[0]===tool))tool='pitch';
let stored={};try{stored=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
let model=normalize(tool,stored[tool]),dirty=false;
const tabs=document.getElementById('stwTools'),editor=document.getElementById('stwEditor');
for(const [id,name] of TOOLS){let a=E('a',name);a.href='./story-workshop.html?tool='+id;if(id===tool)a.setAttribute('aria-current','page');a.addEventListener('click',e=>{if(dirty&&!confirm('Leave without saving your latest edits?'))e.preventDefault()});tabs.append(a)}
const item=TOOLS.find(t=>t[0]===tool);
editor.replaceChildren(E('small','CREATIVE TOOL '+String(TOOLS.indexOf(item)+1).padStart(2,'0')+' / 05','stwKicker'),E('h2',item[1]),E('p',item[2],'stwHint'));
editor.querySelector('h2').id='stwToolHeading';
const columns=E('div','','stwColumns'),form=E('div','','stwForm'),result=E('div','','stwResult'),status=E('p','','stwStatus');
status.setAttribute('role','status');columns.append(form,result);editor.append(columns,status);
const preview=E('textarea');preview.id='stwOutput';preview.readOnly=true;preview.setAttribute('aria-label','Generated working document');
const visual=E('div','','stwTimeline'),score=E('p','','stwScore');
let num=0,rowContainer;
function mark(){dirty=true;renderOutput()}
function field(label,value,kind,change,opts={}){
 const wrap=E('label','','stwField');wrap.append(E('span',label));
 let input;
 if(Array.isArray(kind)){input=E('select');for(const o of kind){let el=E('option',o);el.value=o;input.append(el)}}
 else{input=E(kind==='long'?'textarea':'input');if(kind==='number'){input.type='number';input.min=opts.min||1;input.max=opts.max||120;input.step=1}else if(kind!=='long')input.type='text';input.maxLength=kind==='long'?1200:160}
 input.value=value;input.id='stwField'+(++num);if(opts.name)input.name=opts.name;
 input.addEventListener('input',()=>{change(kind==='number'?safeNumber(input.value,opts.min||1,opts.max||120,5):input.value);mark()});
 if(kind==='number')input.addEventListener('change',()=>input.value=kind==='number'?safeNumber(input.value,opts.min||1,opts.max||120,5):input.value);
 wrap.append(input);return wrap
}
function move(i,delta){const j=i+delta;if(j<0||j>=model.rows.length)return;[model.rows[i],model.rows[j]]=[model.rows[j],model.rows[i]];mark();renderRows();rowContainer.querySelectorAll('.stwTile')[j]?.querySelector('button')?.focus()}
function renderRows(){
 rowContainer.replaceChildren();
 model.rows.forEach((row,i)=>{
  const tile=E('article','','stwTile');tile.append(E('h3',(tool==='trailer'?'Shot ':'Beat ')+(i+1)));
  const grid=E('div','','stwGrid');
  const defs=tool==='trailer'?[['duration','Duration (seconds)','number'],['visual','Visual / framing','long'],['audio','Original sound / silence notes','long'],['text','Original on-screen words','long']]:[['label','Beat label'],['location','Location / shot'],['action','Action and story purpose','long'],['conflict','Conflict / emotional turn','long'],['transition','Transition / next beat','long']];
  for(const [k,label,kind] of defs)grid.append(field(label,row[k],kind,v=>row[k]=v,{name:'row-'+i+'-'+k}));
  tile.append(grid);const actions=E('div','','stwButtons');
  const up=button('↑ Move earlier',()=>move(i,-1)),down=button('↓ Move later',()=>move(i,1)),del=button('Remove',()=>{model.rows.splice(i,1);mark();renderRows();status.textContent='Item removed from draft.'},'stwWarn');
  up.disabled=i===0;down.disabled=i===model.rows.length-1;del.disabled=model.rows.length<2;actions.append(up,down,del);tile.append(actions);rowContainer.append(tile)
 });
 const add=button(tool==='trailer'?'+ Add shot':'+ Add story beat',()=>{if(model.rows.length>=LIMIT)return;model.rows.push(tool==='trailer'?{duration:5,visual:'',audio:'',text:''}:{label:'',location:'',action:'',conflict:'',transition:''});mark();renderRows();rowContainer.querySelector('.stwTile:last-of-type input')?.focus()});
 add.disabled=model.rows.length>=LIMIT;rowContainer.append(add)
}
function output(){
 const m=model;
 if(tool==='pitch')return ['PITCH SHEET',f(m.title),'Genre: '+m.genre,'','LOGLINE', 'When '+f(m.hero)+' must '+f(m.goal)+', '+f(m.obstacle)+' stands in the way. At stake: '+f(m.stakes)+'.','','PITCH','Protagonist: '+f(m.hero),'Goal: '+f(m.goal),'Obstacle: '+f(m.obstacle),'Stakes: '+f(m.stakes),'Distinctive hook: '+f(m.hook),'Intended audience: '+f(m.audience),'','Revise the logline for grammar, specificity and a compelling choice.'].join('\n');
 if(tool==='trailer'){let elapsed=0;return ['TIMED TRAILER STORYBOARD',f(m.title),'Total duration: '+seconds(m.rows.reduce((n,r)=>n+r.duration,0)),'',...m.rows.flatMap((r,i)=>{const start=elapsed;elapsed+=r.duration;return ['SHOT '+(i+1)+' | '+seconds(start)+'–'+seconds(elapsed)+' ('+r.duration+' sec)','Visual: '+f(r.visual),'Original sound notes: '+f(r.audio),'On-screen text: '+f(r.text),'']})].join('\n')}
 if(tool==='character')return ['CHARACTER ARC',f(m.name),'Role: '+f(m.role),'','ACT I — STARTING POINT','External want: '+f(m.wants),'Internal need: '+f(m.needs),'Starting belief: '+f(m.belief),'Formative pressure: '+f(m.wound),'Strength: '+f(m.strength),'Contradiction / flaw: '+f(m.flaw),'','ACT II — PRESSURE','Trigger: '+f(m.trigger),'','ACT III — CHANGE','Decisive action: '+f(m.choice),'Ending belief: '+f(m.end),'','Revision question: does the decisive action show the contrast between the starting and ending beliefs?'].join('\n');
 if(tool==='scene')return ['SCENE / EPISODE PLAN',f(m.title),'Format: '+m.format,'',...m.rows.flatMap((r,i)=>['BEAT '+(i+1)+': '+f(r.label),'Location / shot: '+f(r.location),'Action and purpose: '+f(r.action),'Conflict / turn: '+f(r.conflict),'Transition: '+f(r.transition),''])].join('\n');
 return ['SPOILER-SAFE REVIEW DRAFT',f(m.title),'Format: '+m.format,'','OPENING TAKE',f(m.verdict),'','PERFORMANCES',f(m.performances),'','CRAFT',f(m.craft),'','THEMES & RESPONSE',f(m.themes),'','RECOMMENDATION',f(m.recommend),'','PERSONAL RUBRIC (NOT AN OFFICIAL RATING)',...rubric.map(([k,t])=>t+': '+m[k]+'/5'),'Average: '+(rubric.reduce((v,[k])=>v+m[k],0)/rubric.length).toFixed(1)+'/5','','Important: manually review all text for accidental spoilers before sharing. Private spoiler notes excluded.'].join('\n')
}
function renderOutput(){
 preview.value=output();visual.replaceChildren();
 if(tool==='trailer'){
  const total=model.rows.reduce((v,r)=>v+r.duration,0);score.textContent='Total running time · '+seconds(total);
  model.rows.forEach((r,i)=>{const block=E('span','Shot '+(i+1)+' · '+r.duration+'s');block.style.flexGrow=String(r.duration);visual.append(block)})
 } else if(tool==='review'){score.textContent='Personal rubric average · '+(rubric.reduce((v,[k])=>v+model[k],0)/5).toFixed(1)+' / 5'}
 else score.textContent='';
}
async function copy(){try{await navigator.clipboard.writeText(preview.value);status.textContent='Copied your working document.'}catch{preview.focus();preview.select();status.textContent='Clipboard not available. Copy the selected text manually.'}}
function download(){const blob=new Blob([preview.value],{type:'text/plain;charset=utf-8'}),u=URL.createObjectURL(blob),a=E('a');a.href=u;a.download='full-scope-'+tool+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500);status.textContent='Downloaded your working document.'}
function save(){try{let latest={};try{latest=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{};latest[tool]=normalize(tool,model);localStorage.setItem(KEY,JSON.stringify(latest));dirty=false;status.textContent='Saved on this browser only.'}catch{status.textContent='Device storage unavailable. Download your work to retain it.'}}
function clear(){if(!confirm('Clear this tool’s working draft and saved copy? This does not erase other tools.'))return;try{let latest=JSON.parse(localStorage.getItem(KEY)||'{}')||{};delete latest[tool];localStorage.setItem(KEY,JSON.stringify(latest))}catch{};model=clone(defaults[tool]);dirty=false;renderForm();renderOutput();status.textContent='This draft was cleared.'}
function renderForm(){
 form.replaceChildren();
 for(const [k,label,kind] of spec[tool])form.append(field(label,model[k],kind,v=>model[k]=v,{name:k}));
 if(model.rows){rowContainer=E('div','','stwRows');form.append(rowContainer);renderRows()}
 if(tool==='review'){const g=E('div','','stwGrid');for(const [k,t] of rubric)g.append(field(t,model[k],'number',v=>model[k]=v,{name:k,min:1,max:5}));form.append(E('h3','Personal rubric (1–5)'),g,E('p','Spoiler notes stay separate, and are excluded from copy and download. This form cannot automatically detect spoilers in other fields.','stwNote'))}
 const actions=E('div','','stwButtons');actions.append(button('Save on this device',save,'stwPrimary'),button('Clear this draft',clear,'stwWarn'));form.append(actions)
}
result.append(E('h3','Your working document'),E('p','Live preview · built from your own writing. Edit the fields to revise.'),score,visual,preview);
const actions=E('div','','stwButtons');actions.append(button('Copy document',copy,'stwPrimary'),button('Download .txt',download));result.append(actions,E('p','Exports are private files, not public posts. No files, media, accounts, or opinions are sent to a server.','stwNote'));
renderForm();renderOutput();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
})();
