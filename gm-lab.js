;(()=>{
'use strict';
const C=window.ScopeGMLab,$=s=>document.querySelector(s),root=$('#gm-root'),q=new URLSearchParams(location.search),key='scopeGMLabDailyV1',sport=C.sports.includes(q.get('sport'))?q.get('sport'):'NBA',view=q.get('view')==='whatif'?'whatif':'daily',today=C.day(),asked=q.get('date'),date=C.allowed(asked,today)?asked:today;
const e=(tag,s='',cls='')=>{const n=document.createElement(tag);n.textContent=s;if(cls)n.className=cls;return n};
const add=(n,...kids)=>{n.append(...kids);return n};
const box=(title,...kids)=>add(e('section','','gm-card'),e('h2',title),...kids);
const p=s=>e('p',s),a=(name,href)=>{const n=e('a',name,'gm-link');n.href=href;return n},btn=(name,action)=>{const n=e('button',name);n.type='button';n.onclick=action;return n};
function path(v,s=sport,d=date){const z=new URLSearchParams({view:v,sport:s});if(v==='daily')z.set('date',d);return './gm-lab.html?'+z}
const nav=add(e('nav','','gm-nav'),a('Home','./football.html#home'),a('Daily GM Challenge',path('daily')),a('What If Lab',path('whatif')),a('Sports Studio','./sports-studio.html?view=home&league='+sport),a('NBA',path(view,'NBA')),a('NFL',path(view,'NFL')));
root.append(nav);if(asked&&!C.allowed(asked,today)&&view==='daily')root.append(p('That date is outside the available 30-day archive; showing today’s Eastern challenge.'));
function read(){try{const raw=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(raw)?raw.filter(r=>C.allowed(r?.date,C.day())&&C.sports.includes(r?.sport)&&C.stored(r,r.date,r.sport)).slice(0,62):[]}catch{return []}}
// Keep a durable same-day activity history without counting archive completions as streaks.
function creditDailyGM(rec){
 const at=Date.now();if(C.day(at)!==rec.date||!C.stored(rec,rec.date,rec.sport))return;
 const k='scopeDailyGMV1';try{let rows=JSON.parse(localStorage.getItem(k)||'[]');if(!Array.isArray(rows))rows=[];
 rows=rows.filter(r=>r&&C.sports.includes(r.sport)&&Number.isFinite(r.at)&&r.at>0&&r.at<=8640000000000000&&C.day(r.at)===r.date&&C.stored(r,r.date,r.sport));
 if(!rows.some(r=>r.date===rec.date&&r.sport===rec.sport))rows.unshift({...rec,at});
 localStorage.setItem(k,JSON.stringify(rows.sort((a,b)=>b.at-a.at).slice(0,730)));
 }catch{}
}
function save(rec){try{const old=read().filter(x=>x.date!==rec.date||x.sport!==rec.sport);localStorage.setItem(key,JSON.stringify([rec,...old].slice(0,62)));return true}catch{return false}}
function daily(){
 const c=C.challenge(date,sport),dateInput=e('input'),output=e('div'),selects=[];
 dateInput.type='date';dateInput.value=date;dateInput.max=today;dateInput.min=new Date((C.ordinal(today)-30)*86400000).toISOString().slice(0,10);dateInput.setAttribute('aria-label','Challenge date');dateInput.onchange=()=>{if(C.allowed(dateInput.value,C.day()))location.href=path('daily',sport,dateInput.value)};
 root.append(e('h1','Daily GM Challenge · '+sport),p('Act as a fictional GM. Every device receives the same '+sport+' puzzle for an Eastern calendar date; values are model credits, not real contracts or player projections.'),box(date+' · Build for now and later',add(e('label','Challenge date '),dateInput),p('Budget: '+c.budget+' credits · Winning-now weight '+c.win+' · Future weight '+c.future+'. Select one option per stage. Your utility is now credits × '+c.win+' plus future credits × '+c.future+'. Score is your utility as a percent of the best legal combination.')));
 const fields=box('Draft · Trade · Rebuild');
 for(const g of c.groups){const label=e('label',g.name+' decision'),sel=e('select');sel.setAttribute('aria-label',g.name+' decision');const blank=e('option','Choose…');blank.value='';sel.append(blank);for(const o of g.options){const option=e('option',o.label+' | cost '+o.price+' | now '+o.now+' | future '+o.future);option.value=o.id;sel.append(option)}selects.push(sel);label.append(sel);fields.append(label)}
 const submit=btn('Lock GM decisions',lock),preview=btn('Check budget',()=>{try{const r=C.evaluate(c,selects.map(s=>s.value));output.replaceChildren(p(r.legal?'Legal plan · '+r.left+' budget credits remaining.':'Over budget by '+r.over+' credits.'))}catch(x){output.replaceChildren(p(x.message))}}),actions=add(e('div','','gm-nav'),preview,submit);fields.append(actions,output);root.append(fields);
 function result(rec,persisted){const r=C.stored(rec,date,sport).result;selects.forEach((s,i)=>{s.value=rec.ids[i];s.disabled=true});preview.disabled=true;submit.disabled=true;
  output.replaceChildren(e('h3','Your local result: '+r.score+' / 100'),p('Utility '+r.value+' / '+r.best+' best available. Used '+r.cost+' / '+c.budget+' credits. Now '+r.now+' · Future '+r.future+'.'),p(persisted?'Saved in this browser.':'Storage unavailable; only this session retains the result.'));
if(window.ScopeShareCard)output.append(btn('Share result graphic',()=>ScopeShareCard.open('gm-lab',{sport,date,score:String(r.score)+' / 100',cost:String(r.cost)+' / '+c.budget,utility:String(r.now)+' / '+r.future})));
    const share=e('textarea');share.readOnly=true;share.setAttribute('aria-label','Shareable challenge result');share.value='My self-reported Full Scope GM Lab score: '+r.score+'/100 · '+sport+' · '+date+' · '+new URL(path('daily'),location.href).href;
  const friend=e('input');friend.type='number';friend.min='0';friend.max='100';friend.step='1';friend.setAttribute('aria-label','Friend’s self-reported same-day score');const compare=e('p');output.append(add(e('label','Share this result and exact puzzle link'),share),add(e('label','Friend’s self-reported score for this same sport/date'),friend),btn('Compare locally',()=>{const n=Number(friend.value);compare.textContent=friend.value.trim()!==''&&Number.isInteger(n)&&n>=0&&n<=100?'Self-reported comparison: '+(r.score===n?'Tie':r.score>n?'You lead by '+(r.score-n):'Friend leads by '+(n-r.score))+' points. Not a verified ranking.':'Enter an integer from 0 to 100.'}),compare);
 }
 function lock(){try{if(!C.allowed(date,C.day()))throw Error('This date is no longer available.');const old=read().find(x=>x.date===date&&x.sport===sport);if(old){result(old,true);return}const ids=selects.map(s=>s.value),r=C.evaluate(c,ids);if(!r.legal)throw Error('Plan exceeds budget by '+r.over+' credits.');const rec={version:C.version,date,sport,ids,score:r.score};const persisted=save(rec);if(persisted)creditDailyGM(rec);result(rec,persisted)}catch(x){output.replaceChildren(p(x.message))}}
 const old=read().find(x=>x.date===date&&x.sport===sport);if(old)result(old,true);
 root.append(box('Real ranked competition',p('The GM Lab uses transparent fictional model scores and local saves; they cannot enter the separate server-ranked contest. For verified daily score comparison, play the existing Full Scope Daily Challenge with a friend.'),a('Ranked Daily Challenge','./?competition=Daily%20Challenge'),a('Ranked Head-to-Head','./?competition=Head%20to%20Head')));
}
function whatif(){
 root.append(e('h1','What If Lab · '+sport),p('Change one documented historical draft or trade decision. Compare the immediate player rights and draft capital; the model never invents later games, titles, stats or transactions.'));
 const list=C.cases.filter(x=>x.sport===sport);for(const item of list){let panel=box(item.title,p('Recorded decision: '+item.actual),a('Primary source · original record',item.source)),out=e('div');
  for(const [i,opt] of item.options.entries())panel.append(btn(opt.name,()=>draw(i)));
  function draw(i){const option=item.options[i];out.replaceChildren(e('h3',i===0?'Actual transaction / draft':'Hypothetical alternate'),...option.changes.map(p),p(option.tradeoff))}
  panel.append(out);draw(0);root.append(panel)}
 root.append(box('More ways to explore',a('Alternate championship results','./sports-studio.html?view=whatif&league='+sport),a('Franchise Lab','./sports-studio.html?view=franchise&league='+sport)));
}
if(view==='whatif')whatif();else daily();
})();
