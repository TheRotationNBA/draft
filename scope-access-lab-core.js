(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeAccessLab=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopeAccessLabV1',tools=['contrast','chart','alt','focus'],purposes=['informative','decorative','functional'],patterns=['solid','stripe','dots','cross'];
const defaults=()=>({contrast:{foreground:'#ffffff',background:'#18293b',sample:'Your original headline'},chart:{title:'Example game activity',colors:['#61e6d8','#f779a5','#ffab63'],patterns:['stripe','dots','cross'],gray:false,labels:true},alt:{context:'Fictional chart showing three categories',purpose:'informative',a:'Chart',b:'Three example categories: Alpha 8, Beta 5, Gamma 3.'},focus:{title:'Fictional control layout',controls:[{label:'Search',enabled:true},{label:'Filters',enabled:true},{label:'Results',enabled:true},{label:'Save',enabled:true}]}});
const text=(v,n,d='')=>typeof v==='string'?[...v.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ')].slice(0,n).join(''):d,hex=(v,d='#000000')=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d,one=(v,a,d)=>a.includes(v)?v:d,obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function clean(raw){const d=defaults(),s=obj(raw)?raw:{};
 if(obj(s.contrast)){const x=s.contrast;d.contrast={foreground:hex(x.foreground,d.contrast.foreground),background:hex(x.background,d.contrast.background),sample:text(x.sample,80,d.contrast.sample)}}
 if(obj(s.chart)){const x=s.chart;d.chart={title:text(x.title,50,d.chart.title),colors:d.chart.colors.map((v,i)=>hex(x.colors?.[i],v)),patterns:d.chart.patterns.map((v,i)=>one(x.patterns?.[i],patterns,v)),gray:x.gray===true,labels:x.labels!==false}}
 if(obj(s.alt)){const x=s.alt;d.alt={context:text(x.context,240,d.alt.context),purpose:one(x.purpose,purposes,'informative'),a:text(x.a,240,d.alt.a),b:text(x.b,240,d.alt.b)}}
 if(obj(s.focus)){const x=s.focus;d.focus.title=text(x.title,50,d.focus.title);if(Array.isArray(x.controls)&&x.controls.length)d.focus.controls=x.controls.slice(0,10).filter(obj).map(c=>({label:text(c.label,32),enabled:c.enabled!==false}));if(!d.focus.controls.length)d.focus.controls=defaults().focus.controls}
 return d
}
function rgb(h){const x=hex(h);return [1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255)}
function luminance(h){const [r,g,b]=rgb(h).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function threshold(a,b){const ratio=contrast(a,b);return {ratio,normalAA:ratio>=4.5,largeAA:ratio>=3,normalAAA:ratio>=7,largeAAA:ratio>=4.5}}
function gray(h){const l=luminance(h),v=Math.round((l<=.0031308?l*12.92:1.055*l**(1/2.4)-.055)*255).toString(16).padStart(2,'0');return '#'+v.repeat(3)}
const names=['Alpha','Beta','Gamma'],values=[8,5,3],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function chart(raw){const g=clean({chart:raw}).chart,colors=g.colors.map(h=>g.gray?gray(h):h);let defs='',bars='';
 for(let i=0;i<3;i++){const c=colors[i],pat=g.patterns[i],ink=contrast(c,'#ffffff')>=contrast(c,'#000000')?'#ffffff':'#000000',id='p'+i;defs+='<pattern id="'+id+'" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="'+c+'"/>';
 if(pat==='stripe')defs+='<path d="M-3 3L3-3M0 12L12 0M9 15L15 9" stroke="'+ink+'" stroke-width="2"/>';
 if(pat==='dots')defs+='<circle cx="6" cy="6" r="2.4" fill="'+ink+'"/>';
 if(pat==='cross')defs+='<path d="M0 6H12M6 0V12" stroke="'+ink+'" stroke-width="1.5"/>';
 defs+='</pattern>';const y=90+i*78;bars+='<rect x="138" y="'+y+'" width="'+values[i]*49+'" height="50" rx="5" fill="url(#'+id+')" stroke="#ffffff"/>';
 if(g.labels)bars+='<text x="122" y="'+(y+31)+'" text-anchor="end">'+names[i]+'</text><text x="'+(151+values[i]*49)+'" y="'+(y+31)+'">'+values[i]+'</text>'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380" role="img" aria-label="'+esc(g.title)+'; fictional values Alpha 8, Beta 5, Gamma 3"><defs>'+defs+'</defs><rect width="640" height="380" rx="20" fill="#152539"/><g font-family="system-ui,sans-serif" font-size="20" font-weight="700" fill="#ffffff"><text x="30" y="45">'+esc(g.title)+'</text>'+bars+'<text x="30" y="350" font-size="15">Synthetic data · original sample chart</text></g></svg>'
}
function chartPairs(g){return [[0,1],[0,2],[1,2]].map(([i,j])=>({a:names[i],b:names[j],ratio:contrast(g.colors[i],g.colors[j]),patternsDiffer:g.patterns[i]!==g.patterns[j]}))}
function altPreview(g,key){const t=g[key]||'';if(g.purpose==='decorative')return {role:'hidden',name:'',guidance:'Decorative image: empty text alternative when it adds no information.'};if(g.purpose==='functional')return {role:'button',name:t,guidance:'Describe the action or destination, not merely the image appearance.'};return {role:'img',name:t,guidance:'Describe relevant information and purpose in the surrounding context.'}}
function focusOrder(g){return g.controls.map((c,i)=>({...c,index:i})).filter(c=>c.enabled)}
function move(g,i,delta){const a=g.controls.slice(),j=i+delta;if(i<0||i>=a.length||j<0||j>=a.length)return g;[a[i],a[j]]=[a[j],a[i]];return {...g,controls:a}}
function exportText(k,g){if(k==='contrast'){const r=threshold(g.foreground,g.background);return 'Text contrast: '+g.foreground+' / '+g.background+'\nRatio '+r.ratio.toFixed(3)+':1\nAA normal '+r.normalAA+' · AA large '+r.largeAA+'\nAAA normal '+r.normalAAA+' · AAA large '+r.largeAAA+'\nSolid sRGB pair only; not full conformance.'}if(k==='chart')return chart(g);if(k==='alt')return 'Context: '+g.context+'\nPurpose: '+g.purpose+'\nDraft A: '+g.a+'\nDraft B: '+g.b+'\nPreview A: '+altPreview(g,'a').name+'\nPreview B: '+altPreview(g,'b').name;return g.title+'\nEnabled DOM keyboard order:\n'+focusOrder(g).map((c,i)=>(i+1)+'. '+c.label).join('\n')+'\nDisabled: '+g.controls.filter(c=>!c.enabled).map(c=>c.label).join(', ')+'\nFictional layout; test actual website independently.'}
return {KEY,tools,purposes,patterns,defaults,clean,luminance,contrast,threshold,gray,chart,chartPairs,altPreview,focusOrder,move,exportText}
});
