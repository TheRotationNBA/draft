/* Local, opt-in result graphics. No tracking, uploads, third-party image service, private room links or account state. */
;(function(root,factory){const X=factory(typeof window==='undefined'?null:window);if(typeof module==='object'&&module.exports)module.exports=X;else root.ScopeShareCard=X})(typeof window==='undefined'?globalThis:window,function(win){
'use strict';
const HOME='https://therotationnba.github.io/draft/',palette={dark:'#081b2a',navy:'#17213c',teal:'#39e2cc',pink:'#ff59b8',orange:'#ff9d4e',cream:'#fff7e9'};
const views=['Franchise Takeover','Historical Redraft','Trade Deadline Frenzy','Expansion Draft','Coaching Simulator','Greatest Team Ever','GM Report Card','Full Scope Tournament','Predict the Season','Start, Bench, Cut','Blind Player Rankings','$15 Dream Team','Survivor Challenge','Sports Connections','Ask Nick','Agree or Disagree','Receipt Check','Reader Mailbag','The Rotation Awards','Interactive Magazine','Player of the Week','Guess the Movie','Movie Bracket Battles','Build Your Dream Cast','Movie Rankings','Oscar Predictor','Cinema Connections','Personalized News','Public Profiles','Friends & Challenges','Weekly Performance','Shareable Graphics','Referral Competition','Featured Challenge','Feedback & Bug Reports','Ranked Challenge','Full Scope Championship'];
const canonDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00Z'))&&new Date(x+'T00:00Z').toISOString().slice(0,10)===x?x:'';
const year=x=>Number.isInteger(x)&&x>=1980&&x<=2050?x:2027;
const league=x=>x==='NFL'?'NFL':'NBA';
function text(x,max=96){
 if(typeof x!=='string'&&typeof x!=='number')return '';
 const s=String(x).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
 // Safety net, not an identity detector. Callers must only pass public sports labels;
 // URLs, email, UUID/secrets, long token-like strings and private-room labels are always omitted.
 if(/https?:|www\.|mailto:|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b(?:token|password|passcode|private key|access key|invite code|room code|auth|credential|secret)\b|\b[a-f0-9]{16,}\b|\b[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\b|\b[A-Za-z0-9_-]{32,}\b/i.test(s))return '[Private detail omitted]';
 return Array.from(s).slice(0,max).join('');
}
function scoreText(x){const s=typeof x==='number'&&Number.isFinite(x)?String(x):typeof x==='string'?x.trim():'';return /^(?:[A-F][+-]?|\d{1,9}(?:\.\d{1,2})?(?:\s*\/\s*\d{1,9})?(?:\s*(?:pts|points|picks|assets|credits|wins|players|correct|%))?)$/i.test(s)?s:''}
function make(kind,data={}){
 let sport=league(data.sport),d=canonDate(data.date),title='',status='FAN SIMULATION · ENTERTAINMENT',url='',metric='',sub='',rows=[];
 switch(kind){
  case 'nba-draft':title=year(data.year)+' NBA Mock Draft';url=HOME+'#mock';metric='DRAFT PICKS';break;
  case 'nfl-draft':title=year(data.year)+' NFL Mock Draft';url=HOME+'football.html#draft';metric='DRAFT PICKS';break;
  case 'nba-trade':title='NBA '+(data.applied===true?'Simulated Trade':'Trade Proposal');url=HOME+'#desk';metric='TRADE ASSETS';break;
  case 'nfl-trade':title='NFL '+(data.applied===true?'Simulated Trade':'Trade Proposal');url=HOME+'football.html#trade';metric='TRADE ASSETS';break;
  case 'ranked-daily':title='Daily Challenge';url=HOME+'?competition=Daily%20Challenge';status='SERVER-REPORTED RANKED RESULT';metric='TOTAL SCORE';break;
  case 'gm-lab':title=sport+' Daily GM Challenge';url=HOME+'gm-lab.html?view=daily&sport='+sport+(d?'&date='+d:'');status='LOCAL MODEL · SELF-REPORTED';metric='GM SCORE';break;
  case 'draft-duel':title=sport+' Draft Duel';url=HOME+'draft-duel.html?league='+sport;status='SERVER-REPORTED PRIVATE DUEL · ANONYMIZED';metric='YOUR CREDITS';break;
  case 'playbook':{const view=views.includes(data.view)?data.view:'Shareable Graphics';title=view;url=HOME+'playbook.html?view='+encodeURIComponent(view);status='LOCAL PLAYBOOK RESULT · SELF-REPORTED';metric='RESULT';if(view==='Ranked Challenge'||view==='Full Scope Championship'){status=data.verified===true?'SERVER-REPORTED RANKED POINTS':'LOCAL PLAYBOOK RESULT · SELF-REPORTED';url=HOME+'?competition='+encodeURIComponent(view==='Ranked Challenge'?'Leaderboard':'Championship')}break}
  default:throw Error('Unsupported result card');
 }
 if(kind==='draft-duel'){ // No usernames, team names, player names, room code or arbitrary caller text.
   rows=[{label:'Opponent credits',value:scoreText(data.opponentScore)||'—'},{label:'Result',value:['WIN','LOSS','DRAW'].includes(data.outcome)?data.outcome:'Completed'}];
 }else if(kind==='ranked-daily'){rows=(Array.isArray(data.rows)?data.rows:[]).filter(r=>['NBA','NFL','Movies','Draft','Trade','Fantasy','Nick'].includes(r.label)).map(r=>({label:r.label,value:scoreText(r.value)||'—'}));
 }else if(kind==='playbook'){if(data.includeDetails===true&&typeof data.detail==='string'){const detail=text(data.detail,220);if(detail)rows.push({label:'Result detail',value:detail})}}
 else if(kind==='gm-lab'){rows=[{label:'Budget used',value:scoreText(data.cost)||'—'},{label:'Now / Future',value:scoreText(data.utility)||'—'}]}
 else{rows=(Array.isArray(data.rows)?data.rows:[]).slice(0,80).map(r=>({label:text(r?.label,64),value:text(r?.value,110),detail:text(r?.detail,48)})).filter(r=>r.label&&r.value)}
 if(d)sub=d+' · Eastern challenge date';
 if(kind==='nba-draft'||kind==='nfl-draft')sub='Mock draft · '+rows.length+' selection'+(rows.length===1?'':'s');
 if(kind==='nba-trade'||kind==='nfl-trade'){sub=data.sandbox===true?'Sandbox · simulated rules only':data.applied===true?'Applied in simulation only':'Proposal · not a completed real trade'}
 const score=scoreText(data.score)||((kind.includes('draft')&&kind!=='draft-duel'||kind.includes('trade'))?String(rows.length):'—');
 return Object.freeze({kind,title,url,status,metric,sub,score,rows:Object.freeze(rows.map(Object.freeze))});
}
function fit(ctx,s,x,y,max,size,weight=700,color=palette.cream){
 ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.fillStyle=color;
 let t=String(s);if(ctx.measureText(t).width>max){while(t&&ctx.measureText(t+'…').width>max)t=t.slice(0,-1);t+='…'}ctx.fillText(t,x,y);
}
function render(canvas,model,logo=null){
 const W=1080,H=Math.max(1080,720+model.rows.length*82);canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');
 const gradient=c.createLinearGradient(0,0,W,H);gradient.addColorStop(0,palette.dark);gradient.addColorStop(.52,palette.navy);gradient.addColorStop(1,'#321e42');c.fillStyle=gradient;c.fillRect(0,0,W,H);
 const colors=[palette.teal,palette.pink,palette.orange];for(let i=0;i<colors.length;i++){c.fillStyle=colors[i];c.fillRect(0,i*12,W,12);c.fillRect(0,H-36+i*12,W,12)}
 c.strokeStyle=palette.teal;c.lineWidth=3;c.strokeRect(30,48,W-60,H-96);
 let headerX=63;if(logo){try{c.drawImage(logo,63,68,118,118);headerX=205}catch{}}
 fit(c,'THE FULL SCOPE',headerX,122,W-headerX-60,47,900,palette.cream);
 fit(c,'THE ROTATION   •   PLAY / BUILD / COMPETE',headerX,162,W-headerX-60,23,700,palette.teal);
 fit(c,model.title.toUpperCase(),64,243,950,56,900,palette.cream);fit(c,model.status,64,283,950,26,700,palette.orange);fit(c,model.sub,64,319,950,25,600,'#c7dbe5');
 c.fillStyle='#162a42';c.fillRect(64,347,952,105);c.fillStyle=palette.pink;c.fillRect(64,347,12,105);fit(c,model.metric,93,388,500,26,800,palette.teal);fit(c,model.score,93,438,900,60,900,palette.cream);
 let y=476;for(let i=0;i<model.rows.length;i++){const r=model.rows[i];c.fillStyle=i%2?'#182c43':'#22334d';c.fillRect(64,y,952,76);c.fillStyle=colors[i%3];c.fillRect(64,y,8,76);
 // Wide label + value on second line makes names legible on phone-sized previews.
 fit(c,r.label.toUpperCase(),88,y+27,925,22,800,colors[i%3]);fit(c,r.value+(r.detail?'  •  '+r.detail:''),88,y+61,915,31,700,palette.cream);y+=82}
 let fy=H-128;c.fillStyle='#0b2233';c.fillRect(64,fy-12,952,78);fit(c,'YOUR TURN — TRY THE FULL SCOPE',85,fy+20,910,26,900,palette.pink);
 // Include the actual canonical feature URL, never a private room, save code, or current location.
 let linkSize=24;do{c.font='700 '+linkSize+'px Arial, sans-serif';if(c.measureText(model.url).width<=915)break;linkSize--}while(linkSize>10);c.fillStyle=palette.cream;c.fillText(model.url,85,fy+53,915);
 return canvas;
}
function png(canvas){return new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(Error('PNG unavailable')),'image/png')}catch(e){reject(e)}})}
function filename(model){return 'full-scope-'+model.kind+'-'+(model.kind==='gm-lab'?'challenge':'result')+'.png'}
function saveBlob(blob,model){const u=win.URL.createObjectURL(blob),a=win.document.createElement('a');a.href=u;a.download=filename(model);win.document.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(u),30000)}
let dialog=null,logoPromise=null;
function getLogo(){if(!logoPromise)logoPromise=new Promise(resolve=>{let i=new win.Image(),done=false;const finish=x=>{if(done)return;done=true;resolve(x)};i.onload=()=>finish(i);i.onerror=()=>finish(null);i.src='./fullscope-fiesta.svg';win.setTimeout(()=>finish(null),2500)});return logoPromise}
async function open(kind,data){
 if(!win?.document)return null;const model=make(kind,data),doc=win.document,el=(tag,s='')=>{let x=doc.createElement(tag);x.textContent=s;return x},button=(s,f)=>{let b=el('button',s);b.type='button';b.onclick=f;return b};
 if(dialog){try{dialog.close()}catch{}dialog.remove()}
 const d=el('dialog');dialog=d;d.setAttribute('aria-label','Share result graphic');d.style.cssText='width:min(94vw,720px);max-height:90vh;overflow:auto;background:#12253a;color:#fff;border:2px solid #39e2cc;border-radius:16px;padding:14px;box-sizing:border-box';
 const status=el('p','Preparing local image…');status.setAttribute('role','status');const close=button('Close ×',()=>{try{d.close()}catch{d.remove()}}),canvas=el('canvas');canvas.style.cssText='display:block;width:100%;height:auto;max-width:620px;margin:auto';canvas.setAttribute('aria-label','Result graphic preview');const preview=el('div');preview.style.cssText='max-height:56vh;overflow:auto;border:1px solid #597a8d';preview.append(canvas);
 const urlField=el('input');urlField.type='text';urlField.readOnly=true;urlField.value=model.url;urlField.setAttribute('aria-label','Public feature link');urlField.style.cssText='width:100%;max-width:100%;box-sizing:border-box;margin:7px 0';
 let blob=null,working=false;
 const download=button('Download PNG',()=>{if(blob){saveBlob(blob,model);status.textContent='Image downloaded. Attach it in your social app.'}}),share=button('Share graphic',async()=>{if(!blob||working)return;working=true;share.disabled=true;
 try{const f=new win.File([blob],filename(model),{type:'image/png'}),payload={files:[f],title:'The Full Scope · '+model.title,text:'Try it yourself: '+model.url};
 if(typeof win.navigator.share==='function'&&typeof win.navigator.canShare==='function'&&win.navigator.canShare(payload)){await win.navigator.share(payload);status.textContent='Share sheet completed.'}
 else{saveBlob(blob,model);status.textContent='Image sharing is unavailable here. PNG downloaded; attach it manually and copy the feature link.'}
 }catch(e){if(e?.name==='AbortError')status.textContent='Share canceled.';else{saveBlob(blob,model);status.textContent='Could not share this image. PNG downloaded; attach it manually.'}}finally{working=false;share.disabled=false}});
 const copy=button('Copy feature link',async()=>{try{await win.navigator.clipboard.writeText(model.url);status.textContent='Public feature link copied.'}catch{urlField.focus();urlField.select();status.textContent='Clipboard unavailable. Select and copy the public link.'}});
 download.disabled=share.disabled=true;const actions=el('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';for(const b of [download,share,copy,close])b.style.minHeight='44px';actions.append(download,share,copy);
 d.append(close,el('h2','Share your result'),el('p','Preview only. Nothing is posted or uploaded automatically. The public link opens this feature, not your private session.'),actions,urlField,status,preview);doc.body.append(d);d.addEventListener('close',()=>{d.remove();if(dialog===d)dialog=null},{once:true});if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
 try{render(canvas,model);const logo=await getLogo();if(dialog!==d)return null;if(logo)render(canvas,model,logo);try{blob=await png(canvas)}catch{render(canvas,model);blob=await png(canvas)}if(dialog!==d)return null;download.disabled=share.disabled=false;status.textContent='PNG ready. Review the preview, then download or share.'}catch{status.textContent='PNG unavailable in this browser. You can still copy the public feature link.'}
 return {model,canvas,dialog:d};
}
return {HOME,make,render,png,open,filename,text,scoreText};
});
