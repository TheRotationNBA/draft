/* Five private original media preparation utilities. No audio, recording, network or posting. */
;(()=>{
'use strict';
const tools=[['prompter','Teleprompter','Scroll your own original script with manual speed, type size, pause and keyboard controls.'],['readtime','Script Reading-Time Planner','Calculate word count, estimated spoken duration and target difference using your chosen reading pace and pause time.'],['captions','WebVTT Caption Cue Editor','Write your original captions manually, enter cue start/end times, validate sequence and download real WebVTT.'],['chapters','Chapter Marker Editor','Enter original recording timestamps and titles, then sort and export a clean chapter list.'],['thumbnail','Thumbnail Title-Safe Tester','Arrange original headline typography within a visual safe guide at different social aspect ratios. Download original vector artwork.']];
const blank={captions:{start:'00:00:00.000',end:'00:00:03.000',text:''},chapters:{start:'00:00:00',text:''}};
const defaults={prompter:{script:'',speed:45,size:32},readtime:{script:'',wpm:145,pause:0,target:60},captions:{rows:[]},chapters:{rows:[]},thumbnail:{headline:'',subtitle:'',ratio:'16:9',font:76,x:50,y:50,palette:'plum',align:'center',margin:8}};
const key='scope-production-utility-v1',clone=x=>JSON.parse(JSON.stringify(x)),clean=(x,n=12000)=>typeof x==='string'?x.slice(0,n):'',val=(x,a,b,d)=>x!==''&&Number.isFinite(Number(x))?Math.max(a,Math.min(b,Math.round(Number(x)))):d,pick=(x,opts,d)=>opts.includes(x)?x:d;
const E=(t,x='',c='')=>{let n=document.createElement(t);n.textContent=x;if(c)n.className=c;return n},B=(t,fn,c='')=>{let n=E('button',t,c);n.type='button';n.onclick=fn;return n},put=(n,...all)=>{n.append(...all);return n};
const pad=(v,n=2)=>String(v).padStart(n,'0'),format=(ms,withMs=true)=>{let total=Math.max(0,withMs?Math.round(ms):Math.round(ms/1000)*1000);let h=Math.floor(total/3600000),m=Math.floor(total/60000)%60,s=Math.floor(total/1000)%60;return pad(h)+':'+pad(m)+':'+pad(s)+(withMs?'.'+pad(total%1000,3):'')};
function parseTime(t,withMs){let m=String(t).trim().match(withMs?/^(\d{2,3}):([0-5]\d):([0-5]\d)\.(\d{3})$/:/^(\d{2,3}):([0-5]\d):([0-5]\d)$/);if(!m)return null;return (+m[1]*3600+ +m[2]*60+ +m[3])*1000+(withMs?+m[4]:0)}
let tool=new URLSearchParams(location.search).get('tool');if(!tools.some(x=>x[0]===tool))tool='prompter';
function norm(t,s){let d=clone(defaults[t]);if(!s||typeof s!=='object')return d;
 if(t==='prompter')return{script:clean(s.script),speed:val(s.speed,10,180,45),size:val(s.size,20,64,32)};
 if(t==='readtime')return{script:clean(s.script),wpm:val(s.wpm,60,300,145),pause:val(s.pause,0,300,0),target:val(s.target,0,3600,60)};
 if(t==='thumbnail')return{headline:clean(s.headline,100),subtitle:clean(s.subtitle,120),ratio:pick(s.ratio,['16:9','1:1','9:16'],'16:9'),font:val(s.font,28,132,76),x:val(s.x,5,95,50),y:val(s.y,5,95,50),palette:pick(s.palette,['plum','teal','orange'],'plum'),align:pick(s.align,['left','center','right'],'center'),margin:val(s.margin,4,15,8)};
 if(Array.isArray(s.rows))d.rows=s.rows.slice(0,100).filter(x=>x&&typeof x==='object').map(x=>t==='captions'?{start:clean(x.start,16),end:clean(x.end,16),text:clean(x.text,500)}:{start:clean(x.start,16),text:clean(x.text,120)});
 return d
}
let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let model=norm(tool,saved[tool]),dirty=false,out='',svgData='',validExport=true,draft=blank[tool]?clone(blank[tool]):null,editing=-1,renderOutput=()=>{},prompter=null,raf=0,running=false,fraction=0,last=0;
const root=document.getElementById('pusTool'),nav=document.getElementById('pusTabs'),meta=tools.find(x=>x[0]===tool);
for(const [id,t]of tools){const a=E('a',t);a.href='./production-utility-studio.html?tool='+id;if(id===tool)a.setAttribute('aria-current','page');a.onclick=e=>{if(dirty&&!confirm('Leave without saving your latest changes?'))e.preventDefault()};nav.append(a)}
const h=E('h2',meta[1]);h.id='pusHeading';root.replaceChildren(E('small','UTILITY '+(tools.indexOf(meta)+1)+' / 5','pusKicker'),h,E('p',meta[2],'pusHint'));
const grid=E('div','','pusGrid'),form=E('div','','pusPanel'),result=E('div','','pusPanel'),status=E('p','','pusStatus');status.setAttribute('role','status');grid.append(form,result);root.append(grid);
const output=E('textarea','','pusOutput');output.readOnly=true;output.id='pusOutput';output.setAttribute('aria-label','Private output preview');
let downloadButton;
function update(s,ok=true){out=s;output.value=s;validExport=ok;if(downloadButton)downloadButton.disabled=!ok}
function mark(){dirty=true;renderOutput()}
function field(obj,k,t,kind='text',opts={},cb=mark){
 const l=E('label','','pusField'),caption=E('span',t);let n;
 if(Array.isArray(kind)){n=E('select');for(const v of kind){let o=E('option',Array.isArray(v)?v[1]:v);o.value=Array.isArray(v)?v[0]:v;n.append(o)}}
 else{n=E(kind==='long'?'textarea':'input');if(kind!=='long')n.type=kind;if(kind==='range'||kind==='number'){n.min=opts.min;n.max=opts.max;n.step=1}else n.maxLength=opts.maxLength||12000}
 n.name=k;n.value=obj[k]??'';
 const labelValue=()=>{if(kind==='range')caption.textContent=t+' · '+obj[k]+(opts.suffix||'')};labelValue();
 n.oninput=()=>{obj[k]=['range','number'].includes(kind)&&n.value!==''?Number(n.value):n.value;labelValue();dirty=true;cb()};
 if(kind==='number')n.onchange=()=>{obj[k]=val(n.value,opts.min,opts.max,defaults[tool][k]);n.value=obj[k];cb()};
 l.append(caption,n);return l
}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;running=false;last=0}
function prompterTool(){
 stop();form.replaceChildren(E('h3','Script and playback settings'),field(model,'script','Original script','long',{maxLength:12000}),field(model,'speed','Scroll speed','range',{min:10,max:180,suffix:' px/s'}),field(model,'size','Text size','range',{min:20,max:64,suffix:' px'}),E('p','The prompter starts only when you press Start, including when reduced-motion is enabled. You can scroll manually at any time.','pusNote'));
 result.replaceChildren(E('h3','Private reading display'));
 prompter=E('div','','pusPrompter');prompter.tabIndex=0;prompter.setAttribute('role','region');prompter.setAttribute('aria-label','Teleprompter script. Space toggles motion, Escape pauses.');let script=E('pre'),label=E('p','Paused.','','');label.setAttribute('role','status');prompter.append(script);
 let play,reset;
 function paint(){play.textContent=running?'Pause scrolling':'Start scrolling';label.textContent=running?'Scrolling…':'Paused. Scroll manually or start when ready.'}
 function frame(now){if(!running||document.hidden){stop();paint();return}if(last){fraction+=(now-last)*model.speed/1000;let step=Math.floor(fraction);if(step){prompter.scrollTop+=step;fraction-=step}}last=now;if(prompter.scrollTop>=prompter.scrollHeight-prompter.clientHeight-1){stop();paint();label.textContent='End of script.';return}raf=requestAnimationFrame(frame)}
 function toggle(){if(running){stop();paint();return}if(!model.script.trim()){status.textContent='Enter your original script first.';return}if(prompter.scrollTop>=prompter.scrollHeight-prompter.clientHeight-1)prompter.scrollTop=0;fraction=0;running=true;last=0;paint();raf=requestAnimationFrame(frame)}
 play=B('Start scrolling',toggle,'pusPrimary');reset=B('Return to top',()=>{stop();prompter.scrollTop=0;paint()});
 prompter.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();toggle()}if(e.key==='Escape'){e.preventDefault();stop();paint()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();paint()}});
 result.append(prompter,put(E('div','','pusControls'),play,reset),label,E('p','Keyboard: focus the reading display, Space to start or pause, Escape to stop. Arrow keys and touch scroll manually.','pusNote'));
 renderOutput=()=>{script.textContent=model.script||'Enter your original script to rehearse it here.';prompter.style.fontSize=model.size+'px';if(!model.script.trim()&&running){stop();paint()}update(model.script)};renderOutput();paint()
}
function wordCount(s){if(typeof Intl.Segmenter==='function')return [...new Intl.Segmenter(undefined,{granularity:'word'}).segment(s)].filter(x=>x.isWordLike).length;return (s.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length}
function readtime(){
 form.replaceChildren(E('h3','Reading time setup'),field(model,'script','Original script or transcript','long',{maxLength:12000}),field(model,'wpm','Reading pace','range',{min:60,max:300,suffix:' words/min'}),field(model,'pause','Total additional pause time (seconds)','number',{min:0,max:300}),field(model,'target','Target duration (seconds; 0 = no target)','number',{min:0,max:3600}),E('p','This is a planning estimate, not measured speaking time. Actual delivery differs by pacing, emphasis and pauses.','pusNote'));
 result.replaceChildren(E('h3','Estimated reading time'));const metrics=E('div','','pusMetrics'),msg=E('p','','pusResult');result.append(metrics,msg,output);
 renderOutput=()=>{const wpm=val(model.wpm,60,300,145),pause=val(model.pause,0,300,0),target=val(model.target,0,3600,60),wc=wordCount(model.script),spoken=wc/wpm*60,total=spoken+pause,delta=target-Math.round(total),paragraphs=model.script.split(/\n\s*\n/).filter(p=>p.trim());
 const metric=(t,v)=>put(E('div','','pusMetric'),E('small',t),E('b',String(v)));metrics.replaceChildren(metric('Word count',wc),metric('Spoken estimate',format(spoken*1000,false)),metric('Pause time',pause+' s'),metric('Total estimate',format(total*1000,false)));
 msg.textContent=target?(delta>=0?delta+' seconds below target.':(-delta)+' seconds over target.'):'No target specified.';
 update('SCRIPT READING-TIME PLAN · ESTIMATE\nWords: '+wc+'\nPace: '+wpm+' words/min\nEstimated speech: '+format(spoken*1000,false)+'\nAdditional pauses: '+pause+' seconds\nTotal estimate: '+format(total*1000,false)+'\n'+msg.textContent+'\n\nParagraph estimates (speech only):\n'+paragraphs.map((p,i)=>(i+1)+'. '+wordCount(p)+' words · '+format(wordCount(p)/wpm*60000,false)).join('\n')+'\n\nActual reading time varies.')
 };renderOutput()
}
function escapeCue(s){return s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/\r\n?/g,'\n').split('\n').filter(x=>x.trim()).join('\n').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function timestampTool(){
 const cue=tool==='captions';form.replaceChildren(E('h3',editing>=0?'Edit selected '+(cue?'cue':'marker'):'Add original '+(cue?'caption cue':'chapter marker')));
 form.append(field(draft,'start',cue?'Cue start (HH:MM:SS.mmm)':'Start (HH:MM:SS)','text',{maxLength:16},()=>{}));
 if(cue)form.append(field(draft,'end','Cue end (HH:MM:SS.mmm)','text',{maxLength:16},()=>{}));
 form.append(field(draft,'text',cue?'Original caption text':'Original chapter title',cue?'long':'text',{maxLength:cue?500:120},()=>{}));
 const add=B(editing>=0?'Update entry':cue?'Add cue':'Add chapter',()=>{const a=parseTime(draft.start,cue),b=cue?parseTime(draft.end,true):null;if(a===null||cue&&(b===null||b<=a)||!draft.text.trim()){status.textContent=cue?'Enter HH:MM:SS.mmm start/end; end must be later than start, and caption text is required.':'Enter HH:MM:SS and an original chapter title.';return}if(editing<0&&model.rows.length>=100){status.textContent='Entry limit reached. Download or remove existing rows.';return}
 let row={start:format(a,cue),text:draft.text.trim()};if(cue)row.end=format(b,true);else row.text=row.text.replace(/\s+/g,' ');if(editing>=0)model.rows[editing]=row;else model.rows.push(row);editing=-1;draft=clone(blank[tool]);dirty=true;status.textContent='Entry added to working document.';timestampTool()},'pusPrimary');
 form.append(put(E('div','','pusActions'),add,B('Clear entry form',()=>{draft=clone(blank[tool]);editing=-1;timestampTool()})),E('p',cue?'WebVTT uses exact millisecond timestamps. Overlapping cues are marked as conflicting for this simple single-track editor; fix them before export.':'Timestamps sort ascending. Same-time markers are flagged. Add a 00:00:00 introduction marker if useful; this is a generic text list, not a platform-specific requirement.','pusNote'));
 const list=E('div','','pusCueList');form.append(list);
 result.replaceChildren(E('h3',cue?'Validated WebVTT preview':'Sorted chapter-marker preview'));const feedback=E('p','','pusResult');feedback.setAttribute('role','status');result.append(feedback,output);
 renderOutput=()=>{
  const rows=model.rows.map((r,i)=>({r,i,a:parseTime(r.start,cue),b:cue?parseTime(r.end,true):null})).sort((x,y)=>(x.a??Infinity)-(y.a??Infinity)||x.i-y.i);
  const issues=[];let maxEnd=-1,prevIndex=-1;rows.forEach(({r,i,a,b},n)=>{if(a===null||(cue&&(b===null||b<=a))||!r.text.trim()){issues.push('Entry '+(i+1)+' has invalid time or text.');return}if(cue){if(a<maxEnd)issues.push('Entry '+(i+1)+' overlaps entry '+(prevIndex+1)+'.');if(b>maxEnd){maxEnd=b;prevIndex=i}}else if(n>0&&rows[n-1].a===a)issues.push('Two markers share '+format(a,false)+'.')});
  list.replaceChildren(E('h3',model.rows.length+' working entries'));
  rows.forEach(({r,i,a,b})=>{const card=put(E('article','','pusCard'),E('b',r.start+(cue?' → '+r.end:'')),E('p',r.text),put(E('div','','pusActions'),B('Edit entry',()=>{draft=clone(r);editing=i;timestampTool();form.querySelector('[name=start]')?.focus()}),B('Remove entry',()=>{if(!confirm('Remove this row?'))return;model.rows.splice(i,1);editing=-1;draft=clone(blank[tool]);dirty=true;timestampTool()},'pusWarn')));list.append(card)});
  feedback.textContent=issues.length?issues.join('\n')+'\nResolve before export.':rows.length?rows.length+' valid, sorted '+(cue?'cues.':'chapter markers.'):'Add an entry to create your file.';
  let text=cue?'WEBVTT\n\n'+rows.map(({r},i)=>(i+1)+'\n'+r.start+' --> '+r.end+'\n'+escapeCue(r.text)).join('\n\n')+'\n':rows.map(({r})=>r.start+' — '+r.text.replace(/\s+/g,' ')).join('\n')+'\n';
  if(issues.length)text='PREVIEW ONLY — resolve timing errors before exporting.\n\n'+text;update(text,rows.length>0&&!issues.length)
 };renderOutput()
}
const colors={plum:['#221b30','#6b315c','#f75db8'],teal:['#12252a','#28666a','#65f2de'],orange:['#231c24','#714b32','#ff9147']};
function thumbnail(){
 form.replaceChildren(E('h3','Title typography and layout'),field(model,'headline','Original thumbnail headline','text',{maxLength:100}),field(model,'subtitle','Optional subheading','text',{maxLength:120}),field(model,'ratio','Preview aspect ratio',[['16:9','16:9 video thumbnail'],['1:1','1:1 square'],['9:16','9:16 vertical']]),field(model,'font','Headline font size','range',{min:28,max:132,suffix:' px'}),field(model,'x','Horizontal anchor','range',{min:5,max:95,suffix:'%'}),field(model,'y','Vertical anchor','range',{min:5,max:95,suffix:'%'}),field(model,'align','Text alignment',[['left','Left'],['center','Center'],['right','Right']]),field(model,'palette','Original vector color palette',[['plum','Fiesta plum'],['teal','Teal'],['orange','Orange']]),field(model,'margin','Sample safe margin','range',{min:4,max:15,suffix:'%'}),E('p','Safe margin is an illustrative guide, not an official platform rule. Preview and exported vector artwork use original geometry and your own text; no uploaded photos or remote fonts.','pusNote'));
 result.replaceChildren(E('h3','Original typography preview'));const art=E('div','','pusThumbnail'),msg=E('p','','pusResult');result.append(art,msg,output);
 const NS='http://www.w3.org/2000/svg',el=(t,attrs={},txt='')=>{const n=document.createElementNS(NS,t);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(txt)n.textContent=txt;return n};
 const ctx=document.createElement('canvas').getContext('2d');
 function wrapped(s,font,max){ctx.font='800 '+font+'px sans-serif';const lines=[];let line='';for(const word of s.trim().split(/\s+/).filter(Boolean)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>max){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines}
 renderOutput=()=>{const H=model.ratio==='16:9'?720:1280,W=model.ratio==='9:16'?720:1280,[base,accent,pop]=colors[model.palette],x=W*model.x/100,y=H*model.y/100,mx=W*model.margin/100,my=H*model.margin/100,font=model.font,alignment={left:'start',center:'middle',right:'end'}[model.align],lines=wrapped(model.headline,font,W-2*mx),sub=wrapped(model.subtitle,Math.max(20,Math.round(font*.42)),W-2*mx);
 const svg=el('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Original thumbnail typography preview'});
 svg.append(el('rect',{width:W,height:H,fill:base}),el('circle',{cx:W*.95,cy:H*.13,r:W*.34,fill:accent}),el('path',{d:'M0 '+(H*.83)+'L'+W+' '+(H*.65)+'V'+H+'H0Z',fill:accent}),el('rect',{x:0,y:0,width:W,height:Math.max(12,H*.018),fill:pop}));
 let top=y-(lines.length*font*1.12+sub.length*font*.52)/2,fit=true;
 function line(t,sz,bold,py,fill){ctx.font=(bold?'800 ':'400 ')+sz+'px sans-serif';const wid=ctx.measureText(t).width,lf=alignment==='start'?x:alignment==='end'?x-wid:x-wid/2;if(lf<mx||lf+wid>W-mx||py-sz<my||py+sz*.22>H-my)fit=false;svg.append(el('text',{x,y:py,'font-size':sz,'font-weight':bold?800:400,'font-family':'sans-serif','text-anchor':alignment,fill},t))}
 lines.forEach((t,i)=>line(t,font,true,top+font*(i*1.12+1),'#fff'));const subsize=Math.max(20,Math.round(font*.42));sub.forEach((t,i)=>line(t,subsize,false,top+font*lines.length*1.12+subsize*(i*1.2+1.25),pop));
 // Export without guide; overlay is only an editing aid.
 svgData=new XMLSerializer().serializeToString(svg);svg.append(el('rect',{x:mx,y:my,width:W-2*mx,height:H-2*my,fill:'none',stroke:'#ffd36a','stroke-width':4,'stroke-dasharray':'14 10'}));art.replaceChildren(svg);
 msg.textContent=!model.headline.trim()?'Enter an original headline to calculate approximate bounds.':fit?'Approximate title bounds fit within the sample safe margin.':'Approximate title bounds cross the sample safe margin. Reposition, shorten or resize the text.';
 update('THUMBNAIL TITLE-SAFE STUDY\nHeadline: '+model.headline+'\nSubtitle: '+model.subtitle+'\nCanvas: '+W+'x'+H+' ('+model.ratio+')\nHeadline font: '+font+' px / Anchor '+model.x+'%, '+model.y+'%\nSample margin: '+model.margin+'%\n'+msg.textContent+'\nApproximate browser font metrics; verify final layout in your publishing tool.',!!model.headline.trim())
 };renderOutput()
}
const render={prompter:prompterTool,readtime,captions:timestampTool,chapters:timestampTool,thumbnail}[tool];render();
function exportFile(text,type,ext){let url=URL.createObjectURL(new Blob([text],{type})),a=E('a');a.href=url;a.download='scope-'+tool+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),500);status.textContent='Private file downloaded.'}
downloadButton=B(tool==='captions'?'Download .vtt':tool==='thumbnail'?'Download original SVG':tool==='chapters'?'Download chapter list .txt':'Download .txt',()=>{if(!validExport)return;if(tool==='captions')exportFile(out,'text/vtt;charset=utf-8','vtt');else if(tool==='thumbnail')exportFile(svgData,'image/svg+xml','svg');else exportFile(out,'text/plain;charset=utf-8','txt')});downloadButton.disabled=!validExport;
function save(){try{if(draft&&(editing>=0||JSON.stringify(draft)!==JSON.stringify(blank[tool]))){status.textContent='Add or update the current entry before saving.';return}let x=JSON.parse(localStorage.getItem(key)||'{}')||{};x[tool]=norm(tool,model);localStorage.setItem(key,JSON.stringify(x));dirty=false;status.textContent='Saved on this browser only.'}catch{status.textContent='Device storage unavailable. Download your work instead.'}}
function reset(){if(!confirm('Clear this tool’s working state and saved copy?'))return;stop();try{let x=JSON.parse(localStorage.getItem(key)||'{}')||{};delete x[tool];localStorage.setItem(key,JSON.stringify(x))}catch{}model=clone(defaults[tool]);draft=blank[tool]?clone(blank[tool]):null;editing=-1;dirty=false;render();status.textContent='This tool was reset.'}
root.append(put(E('div','','pusActions'),B('Save on this device',save,'pusPrimary'),downloadButton,B('Reset this tool',reset,'pusWarn')),status);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
})();
