/* Five original, fully local film craft practice models. No external media or services. */
;(()=>{
'use strict';
const items=[['frame','Frame Composition','Place an original geometric subject inside different aspect crops and inspect thirds, edges and safe area.'],['light','Lighting & Mood','Adjust key, fill, background and direction to compare stylized lighting relationships.'],['continuity','Continuity Detective','Compare original matched set illustrations and identify genuine changes, then review the evidence.'],['edit','Edit Sequencing','Reorder six original shot cards and evaluate the sequence against a chosen storytelling goal.'],['production','Production Decision Lab','Balance three crew decisions within a fictional 45-minute production window. Compare tradeoffs and revise your plan.']];
const defaults={frame:{x:50,y:52,size:70,ratio:'16:9',grid:true},light:{key:75,fill:35,back:25,angle:30,mood:'neutral'},continuity:{round:0,selected:[],checked:false},edit:{goal:'clarity',order:['arrival','detail','choice','obstacle','action','resolution']},production:{scene:'dialogue',camera:'balanced',sound:'direct',continuity:'notes'}};
const clone=x=>JSON.parse(JSON.stringify(x)),key='scope-film-craft-v1',E=(t,x='',c='')=>{const n=document.createElement(t);n.textContent=x;if(c)n.className=c;return n},B=(t,fn,c='')=>{const n=E('button',t,c);n.type='button';n.onclick=fn;return n},put=(n,...all)=>{n.append(...all);return n};
let tool=new URLSearchParams(location.search).get('tool');if(!items.some(x=>x[0]===tool))tool='frame';
const val=(x,min,max,d)=>Number.isFinite(Number(x))?Math.max(min,Math.min(max,Math.round(Number(x)))):d;
const pick=(x,opts,d)=>opts.includes(x)?x:d;
const props=['lamp','cup','book','clock','chair','plant'];
const shots=[
 {id:'arrival',title:'Empty harbor',desc:'Wide shot establishes location',symbol:'wide'},
 {id:'detail',title:'Lantern goes dark',desc:'Close-up supplies the cause',symbol:'detail'},
 {id:'choice',title:'Keeper notices',desc:'Reaction gives emotional context',symbol:'face'},
 {id:'obstacle',title:'Storm at the gate',desc:'Obstacle raises tension',symbol:'storm'},
 {id:'action',title:'Keeper raises lantern',desc:'Action answers the problem',symbol:'action'},
 {id:'resolution',title:'Harbor light returns',desc:'Wide shot provides resolution',symbol:'glow'}
];
const scenes=[
 {name:'Desk before the call',a:[1,1,1,1,1,1],b:[2,1,2,1,1,2]},
 {name:'Studio between takes',a:[2,2,1,2,1,2],b:[2,1,1,1,2,2]},
 {name:'Quiet room after a break',a:[1,2,2,1,2,1],b:[1,2,1,2,2,2]}
];
function norm(t,s){const d=clone(defaults[t]);if(!s||typeof s!=='object')return d;
 if(t==='frame')return{x:val(s.x,10,90,50),y:val(s.y,20,80,52),size:val(s.size,35,100,70),ratio:pick(s.ratio,['16:9','4:3','9:16'],'16:9'),grid:s.grid===true};
 if(t==='light')return{key:val(s.key,0,100,75),fill:val(s.fill,0,100,35),back:val(s.back,0,100,25),angle:val(s.angle,0,100,30),mood:pick(s.mood,['neutral','warm','cool'],'neutral')};
 if(t==='continuity')return{round:val(s.round,0,2,0),selected:Array.isArray(s.selected)?[...new Set(s.selected.filter(v=>props.includes(v)))]:[],checked:s.checked===true};
 if(t==='edit'){const ids=shots.map(x=>x.id);return{goal:pick(s.goal,['clarity','tension'],'clarity'),order:Array.isArray(s.order)&&s.order.length===ids.length&&new Set(s.order).size===ids.length&&s.order.every(v=>ids.includes(v))?s.order:ids}}
 return{scene:pick(s.scene,['dialogue','movement','detail'],'dialogue'),camera:pick(s.camera,['wide','balanced','coverage'],'balanced'),sound:pick(s.sound,['ambient','direct','double'],'direct'),continuity:pick(s.continuity,['quick','notes','review'],'notes')};
}
let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let model=norm(tool,saved[tool]),out='',art='',draw=()=>{},dirty=false;
const nav=document.getElementById('fclTabs'),wrap=document.getElementById('fclTool'),item=items.find(x=>x[0]===tool);
for(const [id,t]of items){let a=E('a',t);a.href='./film-craft-lab.html?tool='+id;if(id===tool)a.setAttribute('aria-current','page');a.onclick=e=>{if(dirty&&!confirm('Leave without saving your latest changes?'))e.preventDefault()};nav.append(a)}
const heading=E('h2',item[1]);heading.id='fclHeading';wrap.replaceChildren(E('small','CRAFT LAB '+(items.indexOf(item)+1)+' / 5','fclKicker'),heading,E('p',item[2],'fclHint'));
const body=E('div','','fclGrid'),controls=E('div','','fclPanel'),result=E('div','','fclPanel'),status=E('p','','fclStatus');status.setAttribute('role','status');
body.append(controls,result);wrap.append(body);
function change(){dirty=true;draw()}
function slider(t,k,min,max,suffix=''){const n=E('input');n.type='range';n.name=k;n.min=min;n.max=max;n.value=model[k];const text=E('span',t+' · '+model[k]+suffix);n.oninput=()=>{model[k]=Number(n.value);text.textContent=t+' · '+model[k]+suffix;change()};return put(E('label','','fclField'),text,n)}
function select(t,k,opts,after=null){const n=E('select');n.name=k;for(const [id,name]of opts){let o=E('option',name);o.value=id;n.append(o)}n.value=model[k];n.onchange=()=>{model[k]=n.value;if(after)after();change()};return put(E('label','','fclField'),E('span',t),n)}
const metric=(t,v,max)=>{let p=E('progress');p.value=v;p.max=max;p.setAttribute('aria-label',t+' '+v+' of '+max);return put(E('div','','fclMetric'),E('small',t),E('b',v+' / '+max),p)};
function svg(mark,desc){return '<svg class="fclArt" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+desc+'" viewBox="0 0 640 360">'+mark+'</svg>'}
const panel=(title,note)=>{result.replaceChildren(E('h3',title),E('p',note,'fclHint'))};
function artBox(mark,desc){const d=E('div');d.innerHTML=svg(mark,desc);return d}
function frame(){
 controls.replaceChildren(E('h3','Compose the frame'),slider('Horizontal position','x',10,90,'%'),slider('Vertical position','y',20,80,'%'),slider('Subject scale','size',35,100,'%'),select('Delivery aspect ratio','ratio',[['16:9','16:9 widescreen'],['4:3','4:3 classic'],['9:16','9:16 vertical']]),B(model.grid?'Hide thirds guide':'Show thirds guide',()=>{model.grid=!model.grid;frame();change();controls.querySelector('button')?.focus()}),E('p','A 5% interior guide is an illustrative planning margin, not a platform specification. The subject should fit the intended crop unless cropping is deliberate.','fclNote'));
 panel('Composition preview','Move the sliders to explore framing. Pink guide = chosen crop, teal dashed grid = thirds, gold dashed outline = sample safe margin.');
 const image=E('div'),msg=E('p','','fclResult');result.append(image,msg);draw=()=>{
  const w=model.ratio==='16:9'?640:model.ratio==='4:3'?480:202.5,L=(640-w)/2,R=L+w,m=w*.05,x=model.x*6.4,y=model.y*3.6,s=model.size/100;
  const a='<rect width="640" height="360" fill="#24374d"/><circle cx="515" cy="79" r="54" fill="#ffd36a" opacity=".7"/><path d="M0 245L115 137L215 229L310 142L450 247L640 131V360H0Z" fill="#68517b"/><path d="M0 284Q160 215 312 277T640 255V360H0Z" fill="#234d53"/><path d="M0 319H640" stroke="#ffc77b" stroke-width="3"/>';
  const person='<g transform="translate('+x+' '+y+') scale('+s+')"><ellipse cx="0" cy="0" rx="33" ry="38" fill="#c9eddf"/><path d="M-53 120Q-50 44 0 36Q50 44 53 120Z" fill="#ff9147"/><circle cx="0" cy="0" r="4" fill="#332c43"/></g>';
  const guide='<rect x="'+L+'" width="'+w+'" height="360" fill="none" stroke="#f75db8" stroke-width="3"/><rect x="'+(L+m)+'" y="18" width="'+(w-2*m)+'" height="324" fill="none" stroke="#ffd36a" stroke-width="2" stroke-dasharray="8 6"/>';
  const thirds=model.grid?[1,2].map(i=>'<path d="M'+(L+w*i/3)+' 0V360M'+L+' '+120*i+'H'+R+'" stroke="#65f2de" stroke-width="1.5" stroke-dasharray="7 6"/>').join(''):'';
  const shade='<rect width="'+L+'" height="360" fill="#13101d" opacity=".75"/><rect x="'+R+'" width="'+L+'" height="360" fill="#13101d" opacity=".75"/>';
  art=svg(a+person+shade+guide+thirds,'Original geometric subject and landscape with crop guides');
  image.innerHTML=art;const inside=x-53*s>=L+m&&x+53*s<=R-m&&y-38*s>=18&&y+120*s<=342;
  const distance=Math.min(...[L+w/3,L+2*w/3].flatMap(px=>[120,240].map(py=>Math.hypot(x-px,y-py))));
  msg.textContent=(inside?'Subject fits the sample safe margin.':'Subject extends outside the sample safe margin; reposition or deliberately crop.')+'\nNearest thirds intersection: '+Math.round(distance)+' illustration pixels from the subject anchor. Centered framing can also be intentional.';
  out='FRAME COMPOSITION\nAspect: '+model.ratio+'\nSubject: '+model.x+'% horizontal / '+model.y+'% vertical; scale '+model.size+'%\n'+msg.textContent
 };draw()
}
function light(){
 controls.replaceChildren(E('h3','Shape the lighting'),slider('Key intensity','key',0,100,'%'),slider('Fill intensity','fill',0,100,'%'),slider('Background / rim','back',0,100,'%'),slider('Key angle: left to right','angle',0,100,'%'),select('Color mood','mood',[['neutral','Neutral'],['warm','Warm amber'],['cool','Cool teal']]),E('p','Values are stylized relative controls, not measured light levels or camera exposure values. The color mood is a creative choice.','fclNote'));
 panel('Lighting preview','Observe how the highlight and shadow areas change, independently of background brightness.');const image=E('div'),msg=E('p','','fclResult');result.append(image,msg);draw=()=>{
  const hue=model.mood==='warm'?35:model.mood==='cool'?190:48,ambient=14+model.fill*.48,bright=Math.min(94,ambient+model.key*.58),back=12+model.back*.45,dir=model.angle;
  const col=(l,sat=50)=>'hsl('+hue+' '+sat+'% '+l+'%)';
  const mark='<defs><radialGradient id="fclBg"><stop stop-color="'+col(back,40)+'"/><stop offset="1" stop-color="#151623"/></radialGradient><linearGradient id="fclFace" x1="'+dir+'%" x2="'+(100-dir)+'%" y1="0%" y2="35%"><stop stop-color="'+col(bright,62)+'"/><stop offset="1" stop-color="'+col(ambient,37)+'"/></linearGradient></defs><rect width="640" height="360" fill="url(#fclBg)"/><ellipse cx="320" cy="320" rx="150" ry="21" fill="#10101b"/><path d="M187 319Q207 198 320 199Q433 198 453 319Z" fill="url(#fclFace)" stroke="'+col(back,65)+'" stroke-width="'+(3+model.back/6)+'"/><circle cx="320" cy="139" r="92" fill="url(#fclFace)" stroke="'+col(back,65)+'" stroke-width="'+(2+model.back/8)+'"/><path d="M'+(45+dir*5.5)+' 38L320 139" stroke="'+col(85,75)+'" stroke-width="3" opacity="'+model.key/100+'" stroke-dasharray="10 8"/><circle cx="'+(45+dir*5.5)+'" cy="38" r="20" fill="'+col(75,80)+'" opacity="'+Math.max(.08,model.key/100)+'"/>';
  art=svg(mark,'Original geometric lighting subject');image.innerHTML=art;const contrast=bright-ambient;
  msg.textContent=(contrast<16?'Gentle modeled contrast':contrast<37?'Moderate modeled contrast':'Strong modeled contrast')+' · stylized brightness spread '+Math.round(contrast)+' points. Fill lifts the shadow side; background or rim helps separate the subject from its setting.';
  out='LIGHTING STUDY\nKey '+model.key+' / Fill '+model.fill+' / Background '+model.back+' / Direction '+model.angle+'\nMood: '+model.mood+'\n'+msg.textContent
 };draw()
}
const meanings={lamp:['Lamp amber','Lamp teal'],cup:['Cup left','Cup right'],book:['Closed book','Open book'],clock:['Clock at 9','Clock at 3'],chair:['Chair near desk','Chair away'],plant:['Plant two leaves','Plant three leaves']};
function sceneArt(v){return '<rect width="640" height="360" fill="#273340"/><path d="M0 282H640V360H0Z" fill="#1b2531"/><rect x="100" y="179" width="440" height="24" rx="4" fill="#a56a50"/><path d="M130 203H147V330H130ZM493 203H510V330H493Z" fill="#755046"/><path d="M160 86H192L211 133H141Z" fill="'+(v[0]===1?'#ffd36a':'#65f2de')+'"/><path d="M174 133V179M150 179H198" stroke="#b5aec1" stroke-width="5"/><rect x="'+(v[1]===1?250:305)+'" y="146" width="38" height="32" rx="4" fill="#f75db8"/>'+(v[2]===1?'<rect x="378" y="158" width="85" height="21" fill="#936bce"/>':'<path d="M378 179V150L420 160L463 150V179L420 171Z" fill="#d0bdf5"/>')+'<circle cx="509" cy="65" r="40" fill="#f7efe3" stroke="#775b7c" stroke-width="7"/><path d="M509 65V41M509 65H'+(v[3]===1?485:533)+'" stroke="#231a2a" stroke-width="5" stroke-linecap="round"/><g transform="translate('+(v[4]===1?274:385)+' 216)"><rect width="88" height="67" rx="8" fill="#695287"/><path d="M0 66V133M88 66V133M0 82H88" stroke="#aa79a9" stroke-width="8"/></g><rect x="44" y="259" width="65" height="56" rx="5" fill="#c97760"/><path d="M77 259Q23 227 43 197Q83 202 77 259M77 259Q125 218 111 186Q77 201 77 259'+(v[5]===2?'M77 259Q44 174 77 153Q99 191 77 259':'')+'" fill="#a5e78a"/>'}
function continuity(){
 const s=scenes[model.round],changed=props.filter((_,i)=>s.a[i]!==s.b[i]);controls.replaceChildren(E('h3','Case '+(model.round+1)+' · '+s.name),E('p','Compare the two set illustrations. Select every prop that changed between takes. Some props are unchanged.','fclHint'));
 const choices=E('div','','fclProps');props.forEach((p,i)=>{let b=B(p[0].toUpperCase()+p.slice(1),()=>{if(model.checked)return;model.selected=model.selected.includes(p)?model.selected.filter(x=>x!==p):[...model.selected,p];dirty=true;continuity();controls.querySelectorAll('.fclProps button')[i]?.focus();});b.setAttribute('aria-pressed',String(model.selected.includes(p)));b.disabled=model.checked;choices.append(b)});controls.append(choices);
 const check=B('Check selected differences',()=>{model.checked=true;dirty=true;continuity();controls.querySelector('.fclActions button:nth-child(2)')?.focus()},'fclPrimary');check.disabled=model.checked;controls.append(put(E('div','','fclActions'),check,B('Retry this case',()=>{model.selected=[];model.checked=false;dirty=true;continuity();controls.querySelector('.fclProps button')?.focus()}),B('Next case',()=>{model.round=(model.round+1)%scenes.length;model.checked=false;model.selected=[];dirty=true;continuity()})));
 panel('Take A versus Take B','Use the visual scenes or open the accessible prop descriptions below.');const pair=E('div','','fclScenePair');[s.a,s.b].forEach((v,i)=>{let f=E('figure');f.append(artBox(sceneArt(v),'Original room set, take '+(i?'B':'A')),E('figcaption','Take '+(i?'B':'A')));pair.append(f)});result.append(pair);
 let desc=E('details');desc.append(E('summary','Accessible prop descriptions'),E('p','Take A: '+s.a.map((v,i)=>meanings[props[i]][v-1]).join('; ')+'.'),E('p','Take B: '+s.b.map((v,i)=>meanings[props[i]][v-1]).join('; ')+'.'));result.append(desc);
 const hit=changed.filter(p=>model.selected.includes(p)),wrong=model.selected.filter(p=>!changed.includes(p)),miss=changed.filter(p=>!model.selected.includes(p));
 const msg=model.checked?'Found '+hit.length+' of '+changed.length+' changes.\nCorrect: '+(hit.join(', ')||'none')+'\nFalse alarms: '+(wrong.join(', ')||'none')+'\nMissed: '+(miss.join(', ')||'none')+'\nEvidence: '+changed.map(p=>meanings[p][s.a[props.indexOf(p)]-1]+' → '+meanings[p][s.b[props.indexOf(p)]-1]).join('; '):model.selected.length+' props selected. Check when ready.';
 let feedback=E('p',msg,'fclResult');feedback.setAttribute('role','status');result.append(feedback);out='CONTINUITY CASE '+(model.round+1)+'\n'+s.name+'\n'+msg;draw=()=>{}
}
function shotArt(kind){const common='<rect width="640" height="360" fill="#26394f"/><path d="M0 270H640V360H0Z" fill="#2e6667"/>';let shape={wide:'<path d="M30 265L220 83L365 265L490 155L640 265Z" fill="#9b689a"/>',detail:'<path d="M260 120H380V270H260Z" fill="#17151e" stroke="#ff9147" stroke-width="15"/>',face:'<circle cx="320" cy="140" r="85" fill="#e2dbd0"/><path d="M180 360Q180 230 320 226Q460 230 460 360Z" fill="#ff9147"/>',storm:'<path d="M0 90Q50 15 130 85T260 85T390 85T520 85T640 85V155H0Z" fill="#716d97"/><path d="M190 120L150 230M400 120L355 235M510 120L470 230" stroke="#82c8ed" stroke-width="15"/>',action:'<path d="M100 300L330 132" stroke="#d4d7d9" stroke-width="45"/><rect x="300" y="55" width="120" height="140" rx="15" fill="#ffd36a"/>',glow:'<circle cx="320" cy="172" r="145" fill="#ffd36a"/><path d="M0 270H640V360H0Z" fill="#806c52"/>'}[kind];return common+shape}
function edit(){
 controls.replaceChildren(E('h3','Reorder shot cards'),select('Storytelling goal','goal',[['clarity','Clarity / cause and effect'],['tension','Tension / curiosity']]),E('p','Move the original shots earlier or later. The rubric is transparent and more than one sequence can work.','fclHint'));
 const list=E('ol','','fclShotList');model.order.forEach((id,i)=>{const s=shots.find(x=>x.id===id),li=E('li','','fclShot');li.dataset.shot=id;
 const a=artBox(shotArt(s.symbol),s.title);li.append(a,put(E('div'),E('b',(i+1)+'. '+s.title),E('small',s.desc)));
 const mv=(delta)=>{let j=i+delta;[model.order[i],model.order[j]]=[model.order[j],model.order[i]];dirty=true;edit();controls.querySelectorAll('.fclShot')[j]?.querySelector('button:not([disabled])')?.focus()};
 const up=B('↑',()=>mv(-1)),down=B('↓',()=>mv(1));up.setAttribute('aria-label','Move '+s.title+' earlier');down.setAttribute('aria-label','Move '+s.title+' later');up.disabled=i===0;down.disabled=i===model.order.length-1;li.append(put(E('div','','fclActions'),up,down));list.append(li)});controls.append(list);
 panel('Sequence feedback','These are illustrative editorial prompts, not a universal quality grade. Try a different goal or another order.');
 const box=E('div'),msg=E('p','','fclResult');result.append(box,msg);draw=()=>{
 let at=x=>model.order.indexOf(x),tests=model.goal==='clarity'?
 [['Orient viewers early',at('arrival')<=1,'An early wide shot establishes place.'],['Cause before action',at('detail')<at('action'),'Present the dark lantern before the response.'],['Reaction before action',at('choice')<at('action'),'The keeper’s reaction motivates the action.'],['End on result',at('resolution')===5,'The restored light resolves the problem.']]:
 [['Open with a question',at('obstacle')<=1||at('detail')<=1,'An early disruption creates curiosity.'],['Delay explanation',at('detail')>0&&at('detail')<at('action'),'Reveal the cause after the opening but before the response.'],['Raise pressure before response',at('obstacle')<at('action'),'A visible obstacle builds suspense.'],['Reveal outcome late',at('resolution')>=4,'A late payoff preserves tension.']];
 box.replaceChildren(...tests.map(([t,v,n])=>put(E('div','','fclMetric'),E('b',(v?'✓ ':'○ ')+t),E('small',n))));
 msg.textContent=tests.filter(t=>t[1]).length+' / 4 selected-goal prompts met. Try alternatives; a different artistic goal may favor another arrangement.';
 out='EDIT SEQUENCE · '+model.goal+'\n'+model.order.map((id,i)=>(i+1)+'. '+shots.find(s=>s.id===id).title).join('\n')+'\n\n'+tests.map(([t,v,n])=>(v?'Met: ':'Consider: ')+t+' — '+n).join('\n')+'\n'+msg.textContent
 };draw()
}
const options={
 camera:{wide:['One master shot',8,2,0,1],balanced:['Master plus two angles',15,5,0,2],coverage:['Detailed shot coverage',24,8,0,3]},
 sound:{ambient:['One microphone pass',6,0,2,0],direct:['Dedicated dialogue check',12,0,6,0],double:['Record alternate sound take',18,0,9,0]},
 continuity:{quick:['Quick visual check',4,0,0,2],notes:['Log props and positions',9,0,0,6],review:['Review takes and reset marks',15,0,0,9]}
};
const goals={dialogue:{coverage:4,audio:6,continuity:4,note:'Dialogue needs clear sound while maintaining adequate reaction coverage.'},movement:{coverage:7,audio:2,continuity:5,note:'Movement benefits from sufficient angles and consistent positions.'},detail:{coverage:3,audio:4,continuity:8,note:'A prop-focused scene benefits from careful resets and detail continuity.'}};
function production(){
 controls.replaceChildren(E('h3','Plan a fictional 45-minute shoot'),select('Scene assignment','scene',[['dialogue','Two-person conversation'],['movement','Geometric movement sequence'],['detail','Prop detail and insert sequence']]));
 for(const k of Object.keys(options))controls.append(select(k==='camera'?'Director / camera plan':k==='sound'?'Sound crew plan':'Script supervisor / continuity plan',k,Object.entries(options[k]).map(([id,v])=>[id,v[0]+' · '+v[1]+' min'])));
 controls.append(E('p','Adjust the plan rather than pick a single “correct” answer. The targets and times are imaginary training values, not real crew or safety guidance.','fclHint'));
 panel('Production tradeoffs','See whether your plan fits the time window and the selected creative goal.');const metrics=E('div','','fclMetrics'),msg=E('p','','fclResult');result.append(metrics,msg);draw=()=>{
 const g=goals[model.scene],picked=Object.keys(options).map(k=>options[k][model[k]]),sum=i=>picked.reduce((n,v)=>n+v[i],0),mins=sum(1),cov=sum(2),audio=sum(3),con=sum(4);
 metrics.replaceChildren(metric('Crew minutes used',mins,60),metric('Coverage',cov,8),metric('Sound attention',audio,9),metric('Continuity attention',con,12));
 const unmet=[cov<g.coverage?'coverage':null,audio<g.audio?'sound':null,con<g.continuity?'continuity':null].filter(Boolean);
 msg.textContent=g.note+'\n'+(mins<=45?(45-mins)+' minutes remain in this fictional plan.':(mins-45)+' minutes over the fictional window; rebalance the choices.')+'\n'+(unmet.length?'Below practice targets: '+unmet.join(', ')+'.':'All selected practice targets met.')+'\nTargets: coverage '+g.coverage+', sound '+g.audio+', continuity '+g.continuity+'.';
 out='FICTIONAL PRODUCTION PLAN\nScene: '+model.scene+'\n'+picked.map(v=>v[0]+' — '+v[1]+' min').join('\n')+'\n'+msg.textContent
 };draw()
}
const render={frame,light,continuity,edit,production}[tool];render();
function exportFile(content,type,extension){let u=URL.createObjectURL(new Blob([content],{type})),a=E('a');a.href=u;a.download='film-craft-'+tool+'.'+extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),500)}
const actions=E('div','','fclActions');actions.append(B('Save on this device',()=>{try{let s=JSON.parse(localStorage.getItem(key)||'{}')||{};s[tool]=norm(tool,model);localStorage.setItem(key,JSON.stringify(s));dirty=false;status.textContent='Saved on this device only.'}catch{status.textContent='Device storage unavailable. Download your result.'}},'fclPrimary'),B('Download result .txt',()=>{exportFile(out,'text/plain;charset=utf-8','txt');status.textContent='Result downloaded.'}));
if(['frame','light'].includes(tool))actions.append(B('Download original SVG',()=>{exportFile(art,'image/svg+xml','svg');status.textContent='Original vector study downloaded.'}));
actions.append(B('Reset this tool',()=>{if(!confirm('Clear this tool’s working state and saved copy?'))return;try{let s=JSON.parse(localStorage.getItem(key)||'{}')||{};delete s[tool];localStorage.setItem(key,JSON.stringify(s))}catch{}model=clone(defaults[tool]);dirty=false;render();status.textContent='This tool was reset.'},'fclWarn'));wrap.append(actions,status);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
})();
