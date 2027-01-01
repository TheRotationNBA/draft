(function(root,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeTactics=Object.freeze(api)})(globalThis,()=>{
'use strict';
const KEY='scopeTacticsPracticeV1',tools=['screen','spacing','zone','assignment'],coverages=['switch','drop','hedge'],cuts=['baseline','flare','stagger'],shifts=['stay','help','corner'],routes=['slant','out','seam','corner','curl'],zones=['cover2','cover3'],sides=['left','right'];
const receivers=[['X','Outside receiver'],['Z','Outside receiver'],['Slot','Slot receiver'],['TE','Tight end'],['RB','Running back']],defenders=[['CB1','Cornerback'],['CB2','Cornerback'],['NB','Nickel back'],['S1','Safety'],['S2','Safety'],['LB1','Linebacker'],['LB2','Linebacker']];
const defaults=()=>({screen:{coverage:'drop',step:0},spacing:{cut:'baseline',shift:'stay'},zone:{coverage:'cover2',route:'slant',side:'left',step:0},assignment:{map:{X:'',Z:'',Slot:'',TE:'',RB:''}}});
const one=(x,l,d)=>l.includes(x)?x:d,integer=(x,lo,hi)=>Number.isInteger(x)?Math.max(lo,Math.min(hi,x)):lo;
function clean(s){const d=defaults();d.screen={coverage:one(s?.screen?.coverage,coverages,'drop'),step:integer(s?.screen?.step,0,3)};d.spacing={cut:one(s?.spacing?.cut,cuts,'baseline'),shift:one(s?.spacing?.shift,shifts,'stay')};d.zone={coverage:one(s?.zone?.coverage,zones,'cover2'),route:one(s?.zone?.route,routes,'slant'),side:one(s?.zone?.side,sides,'left'),step:integer(s?.zone?.step,0,3)};for(const [id] of receivers)d.assignment.map[id]=one(s?.assignment?.map?.[id],defenders.map(d=>d[0]),'');return d}
const pnrOff={B:[[145,300],[245,240],[352,190],[443,175]],R:[[300,270],[300,240],[335,145],[350,82]]};
const pnrDef={
 switch:{guard:[[152,270],[242,212],[318,160],[350,100]],big:[[315,242],[315,216],[373,175],[437,151]],summary:'The two defenders exchange assignments after the screen. The original ball defender takes the roller; the big takes the ball handler.',tradeoff:'This changes who guards whom. A size or speed mismatch can matter, so help decisions are still necessary.'},
 drop:{guard:[[152,270],[240,214],[327,174],[421,150]],big:[[315,242],[350,174],[350,116],[350,94]],summary:'The original guard pursues the ball handler; the screener defender retreats toward the basket and stays with the roller area.',tradeoff:'Protecting depth near the basket can leave space around the screen. This diagram does not estimate shot quality.'},
 hedge:{guard:[[152,270],[243,216],[350,166],[430,160]],big:[[315,242],[282,190],[347,170],[350,103]],summary:'The big temporarily shows toward the ball handler, then recovers toward the rolling screener as the guard reconnects.',tradeoff:'The temporary show requires timing and communication. An early pass or slip may create a different problem.'}
};
function screen(c,step){const def=pnrDef[one(c,coverages,'drop')],n=integer(step,0,3);return {step:n,positions:{B:pnrOff.B[n],R:pnrOff.R[n],D1:def.guard[n],D2:def.big[n]},paths:{B:pnrOff.B.slice(0,n+1),R:pnrOff.R.slice(0,n+1),D1:def.guard.slice(0,n+1),D2:def.big.slice(0,n+1)},summary:def.summary,tradeoff:def.tradeoff,phase:['Before screen','Screen encounter','Coverage response','Recovery / exchange'][n]}}
const ball=[120,280],cutStart=[575,270],cutRoutes={baseline:[[575,270],[580,87],[410,76]],flare:[[575,270],[565,322],[610,370]],stagger:[[575,270],[505,255],[470,180],[365,180]]};
const spacingDef={stay:[[250,275],[470,220],[345,108]],help:[[250,275],[330,177],[345,108]],corner:[[250,275],[580,316],[345,108]]};
function distanceToSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
function spacing(cut,shift){const path=cutRoutes[one(cut,cuts,'baseline')],target=path.at(-1),positions=spacingDef[one(shift,shifts,'stay')],distances=positions.map((p,i)=>({id:'D'+(i+1),distance:distanceToSegment(p,ball,target)})),closest=distances.reduce((a,b)=>a.distance<=b.distance?a:b);return {ball,path,target,positions,closest,distance:closest.distance,blocked:closest.distance<=22,threshold:22}}
// Distances in diagram units, not physical yards. Boundaries have intentional small gaps between spot zones.
const fieldRoutes={slant:[[100,350],[100,302],[170,235],[260,205]],out:[[100,350],[100,265],[100,230],[50,230]],seam:[[100,350],[130,255],[160,165],[170,70]],corner:[[100,350],[125,262],[165,155],[50,77]],curl:[[100,350],[100,275],[120,205],[108,250]]};
function zoneRects(c){
 if(c==='cover3')return [{x:26,y:26,w:183,h:147,label:'Deep left third'},{x:226,y:26,w:188,h:147,label:'Deep middle third'},{x:431,y:26,w:183,h:147,label:'Deep right third'},...Array.from({length:4},(_,i)=>({x:26+i*150,y:192,w:132,h:127,label:'Under '+(i+1)}))];
 return [{x:26,y:26,w:282,h:147,label:'Deep left half'},{x:332,y:26,w:282,h:147,label:'Deep right half'},...Array.from({length:5},(_,i)=>({x:26+i*120,y:192,w:108,h:127,label:'Under '+(i+1)}))]
}
function zone(c,r,side,step){const coverage=one(c,zones,'cover2'),path=fieldRoutes[one(r,routes,'slant')].map(([x,y])=>[side==='right'?640-x:x,y]),n=integer(step,0,3),pos=path[n],rects=zoneRects(coverage),inside=rects.filter(a=>pos[0]>=a.x&&pos[0]<=a.x+a.w&&pos[1]>=a.y&&pos[1]<=a.y+a.h);return {rects,path:path.slice(0,n+1),pos,inside,step:n,complete:n===3}}
const fits={X:['CB1','CB2','S1','S2'],Z:['CB1','CB2','S1','S2'],Slot:['NB','CB1','CB2','S1','S2'],TE:['LB1','LB2','S1','S2','NB'],RB:['LB1','LB2','S1','S2','NB']};
function assignments(map){const m=clean({assignment:{map}}).assignment.map,counts={};for(const v of Object.values(m))if(v)counts[v]=(counts[v]||0)+1;
 const rows=receivers.map(([id,label])=>({id,label,defender:m[id],state:!m[id]?'missing':counts[m[id]]>1?'duplicate':'covered',fit:m[id]?fits[id].includes(m[id]):null})),missing=rows.filter(x=>x.state==='missing').length,duplicates=Object.keys(counts).filter(k=>counts[k]>1),spare=defenders.filter(([k])=>!counts[k]).map(([k])=>k);
 return {rows,missing,duplicates,spare,complete:missing===0&&duplicates.length===0}
}
return {KEY,tools,coverages,cuts,shifts,routes,zones,sides,receivers,defenders,defaults,clean,screen,spacing,zone,distanceToSegment,assignments}
});
