(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeIdentity=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopeIdentityLabV1', tools=['badge','jersey','sign','bracket'], palettes=[['#101a31','#54ead6','#f779a5'],['#241532','#ffab63','#faf4e7'],['#0d2534','#81fab5','#55a5ff'],['#37212b','#f7df8f','#e8789e'],['#191b26','#f4f6ff','#957aff']];
const layouts={badge:['shield','circle','diamond'],jersey:['side','diagonal','band'],sign:['stack','stripe','spotlight']};
const defaultNames=['Team One','Team Two','Team Three','Team Four','Team Five','Team Six','Team Seven','Team Eight'];
const defaults=()=>({badge:{name:'Neon Owls',city:'NIGHT LEAGUE',shape:'shield',symbol:'star',palette:0},jersey:{name:'Neon Owls',number:'24',style:'side',palette:0},sign:{title:'BRING THE ENERGY',subtitle:'DEFEND OUR COURT',layout:'stack',palette:1},bracket:{title:'FRIENDS GAME NIGHT',size:8,names:defaultNames.slice(),picks:{},palette:0}});
const trim=(s,n,f='')=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,n):f;
const one=(x,list,d)=>list.includes(x)?x:d;
const palette=x=>Number.isInteger(x)&&x>=0&&x<palettes.length?x:0;
function clean(raw){
 const d=defaults(),b=raw?.badge||{},j=raw?.jersey||{},s=raw?.sign||{},t=raw?.bracket||{};
 d.badge={name:trim(b.name,24,d.badge.name),city:trim(b.city,24,d.badge.city),shape:one(b.shape,layouts.badge,'shield'),symbol:one(b.symbol,['star','bolt','orbit','mountain'],'star'),palette:palette(b.palette)};
 d.jersey={name:trim(j.name,24,d.jersey.name),number:typeof j.number==='string'&&/^\d{0,2}$/.test(j.number)?j.number:'24',style:one(j.style,layouts.jersey,'side'),palette:palette(j.palette)};
 d.sign={title:trim(s.title,38,d.sign.title),subtitle:trim(s.subtitle,42,d.sign.subtitle),layout:one(s.layout,layouts.sign,'stack'),palette:palette(s.palette)};
 d.bracket={title:trim(t.title,38,d.bracket.title),size:t.size===4?4:8,names:defaultNames.map((n,i)=>trim(t.names?.[i],24,n)),picks:{},palette:palette(t.palette)};
 for(const [id,v] of Object.entries(t.picks||{}))if(/^[0-2]-[0-3]$/.test(id)&&Number.isInteger(v)&&v>=0&&v<8)d.bracket.picks[id]=v;
 const result=derive(d.bracket);d.bracket.picks=result.valid;
 return d
}
function derive(b){
 const n=b.size===4?4:8,rounds=[],valid={};let slots=Array.from({length:n},(_,i)=>i);
 for(let round=0;slots.length>1;round++){
  const matches=[];const next=[];
  for(let i=0;i<slots.length;i+=2){const id=round+'-'+i/2,a=slots[i],c=slots[i+1],v=b.picks?.[id],winner=a!=null&&c!=null&&(v===a||v===c)?v:null;if(winner!=null)valid[id]=winner;matches.push({id,round,a,b:c,winner});next.push(winner)}
  rounds.push(matches);slots=next
 }
 return {rounds,champion:slots[0]??null,valid}
}
function selectWinner(b,id,winner){
 const t=clean({bracket:b}).bracket,match=derive(t).rounds.flat().find(m=>m.id===id);
 if(!match||match.a==null||match.b==null||![match.a,match.b].includes(winner))return t;
 if(t.picks[id]!==winner){t.picks[id]=winner;let [r,i]=id.split('-').map(Number);while(++r<3){i=Math.floor(i/2);delete t.picks[r+'-'+i]}}
 return clean({bracket:t}).bracket
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const text=(x,y,s,size,color,weight=800,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'" font-family="system-ui, sans-serif" font-size="'+size+'" font-weight="'+weight+'">'+esc(s)+'</text>';
const fit=(s,max,base)=>Math.max(12,Math.min(base,Math.floor(max/(Math.max(1,[...s].length)*.62))));
const rect=(x,y,w,h,color,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color+'"/>';
const path=(d,fill,stroke='none',w=0)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const svg=(w,h,title,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(title)+'"><title>'+esc(title)+'</title>'+body+'</svg>';
function badge(b){
 const [bg,a,c]=palettes[b.palette],shape=b.shape==='circle'?'M240 29 A211 211 0 1 0 240 451 A211 211 0 1 0 240 29':b.shape==='diamond'?'M240 20 L452 240 240 460 28 240Z':'M53 60 L240 19 427 60 403 285 Q375 390 240 456 Q105 390 77 285Z';
 let sym=b.symbol==='bolt'?path('M265 81 L173 220 237 220 213 294 309 156 245 156Z',a):b.symbol==='mountain'?path('M123 266 L212 117 257 192 289 139 366 266Z',a)+path('M181 169 L212 117 243 169 216 160Z',c):b.symbol==='orbit'?circle(240,189,52,a)+'<ellipse cx="240" cy="189" rx="100" ry="32" transform="rotate(-30 240 189)" fill="none" stroke="'+c+'" stroke-width="15"/>':path('M240 95 L265 156 333 162 281 205 298 272 240 233 182 272 199 205 147 162 215 156Z',a);
 return svg(480,480,'Original fictional team badge',path(shape,bg,a,12)+path(shape,'none',c,3)+sym+rect(84,302,312,59,bg,9)+text(240,342,b.name||'YOUR TEAM',fit(b.name||'YOUR TEAM',302,36),a)+text(240,385,b.city,fit(b.city,260,18),c,650))
}
function jersey(j){
 const [bg,a,c]=palettes[j.palette];let body=rect(0,0,720,480,'#e9eef4',18);
 for(let i=0;i<2;i++){const x=i?365:15;const outline='M'+(x+85)+' 68 L'+(x+128)+' 50  '+(x+157)+' 82 '+(x+195)+' 82 '+(x+223)+' 50 '+(x+264)+' 68 '+(x+320)+' 141 '+(x+268)+' 186 '+(x+244)+' 162 '+(x+244)+' 396 '+(x+104)+' 396 '+(x+104)+' 162 '+(x+80)+' 186 '+(x+28)+' 141Z';
 body+=path(outline,bg,a,5);
 if(j.style==='side')body+=rect(x+106,180,14,214,c)+rect(x+228,180,14,214,c);
 else if(j.style==='diagonal')body+=path('M'+(x+107)+' 270 L'+(x+241)+' 169 '+(x+241)+' 200 '+(x+107)+' 301Z',c);
 else body+=rect(x+107,270,134,24,c)+rect(x+107,302,134,9,a);
 body+=text(x+175,137,i?'BACK':'FRONT',16,a,600)+text(x+175,220,j.name||'YOUR TEAM',fit(j.name||'YOUR TEAM',130,22),a)+text(x+175,257,j.number||'00',43,'#fff')+text(x+175,432,i?'BACK VIEW':'FRONT VIEW',17,'#19283e',650)
 }
 return svg(720,480,'Original fictional jersey front and back',body)
}
function sign(s){
 const [bg,a,c]=palettes[s.palette];let b=rect(0,0,800,500,bg,22);
 if(s.layout==='stripe')b+=path('M0 48 L800 0 800 80 0 148Z',a)+path('M0 380 L800 315 800 416 0 481Z',c);
 else if(s.layout==='spotlight')b+=circle(400,250,214,c)+circle(400,250,195,bg)+circle(400,250,182,a)+circle(400,250,175,bg);
 else b+=rect(50,55,700,8,a)+rect(50,437,700,8,c)+rect(50,55,8,390,a)+rect(742,55,8,390,c);
 b+=rect(28,193,744,110,bg,10)+text(400,263,s.title||'YOUR MESSAGE',fit(s.title||'YOUR MESSAGE',700,58),'#fff')+rect(100,326,600,65,bg,10)+text(400,370,s.subtitle,fit(s.subtitle,560,32),a)+text(400,465,'FAN-MADE DESIGN',14,c,600);
 return svg(800,500,'Original fan sign',b)
}
function bracket(b){
 const [bg,a,c]=palettes[b.palette],d=derive(b),w=1120,h=590;let body=rect(0,0,w,h,bg,16)+text(36,55,b.title||'YOUR TOURNAMENT',fit(b.title||'YOUR TOURNAMENT',880,36),a,800,'start')+text(36,82,b.size+' PARTICIPANTS · SINGLE ELIMINATION',16,c,650,'start');
 const columns=d.rounds.length,spacing=(w-64)/(columns+1),name=i=>i==null?'TBD':b.names[i]||('Team '+(i+1));
 for(let r=0;r<columns;r++){const matches=d.rounds[r],x=30+r*spacing,boxW=spacing-24,dy=440/matches.length;body+=text(x,117,r===columns-1?'FINAL':'ROUND '+(r+1),16,c,650,'start');
 for(let j=0;j<matches.length;j++){const m=matches[j],y=130+j*dy+dy/2-43;body+=rect(x,y,boxW,80,'#28384b',8);
 for(let k=0;k<2;k++){const id=k?m.b:m.a,sel=id!=null&&m.winner===id;if(sel)body+=rect(x+5,y+5+k*37,boxW-10,34,'#143e50',5);
 body+=text(x+12,y+27+k*37,(sel?'✓ ':'')+name(id),fit(name(id),boxW-32,17),sel?a:'#f6f8ff',650,'start')}
 if(r<columns-1)body+=path('M'+(x+boxW)+' '+(y+40)+' H'+(x+spacing-12)+' V'+(130+Math.floor(j/2)*(2*dy)+dy-3)+' H'+(x+spacing),'none',c,2)
 }}
 const x=30+columns*spacing;body+=text(x,117,'CHAMPION',16,c,650,'start')+rect(x,305,spacing-24,64,'#28384b',8)+text(x+12,345,name(d.champion),fit(name(d.champion),spacing-45,19),a,800,'start')+text(w-34,h-18,'FAN-MADE · FRIENDLY GAME',13,c,500,'end');
 return svg(w,h,'Custom friendly tournament bracket',body)
}
function render(tool,raw){const s=clean(raw);return ({badge,jersey,sign,bracket})[one(tool,tools,'badge')](s[one(tool,tools,'badge')])}
return {KEY,tools,palettes,layouts,defaults,clean,derive,selectWinner,render,esc}
});
