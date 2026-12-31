const test=require('node:test'),assert=require('node:assert/strict'),X=require('../nba-expansion-core.js'),data=require('../playbook-data.json');
const teams=data.NBA.teams;
const partition=(t)=>X.partition(t,teams[t].roster),names=rows=>rows.map(x=>x.player.name),lookup=(t,n)=>partition(t).protected.find(x=>x.player.name===n);
test('verified young investments protected, regardless of salary',()=>{
 for(const [team,name,reason] of [['SAS','Stephon Castle','2024 lottery pick #4'],['NOP','Derik Queen','2025 lottery pick #13'],['SAS','Dylan Harper','2025 lottery pick #2'],['NOP','Jeremiah Fears','2025 lottery pick #7'],['DAL','Cooper Flagg','2025 lottery pick #1'],['MEM','Cameron Boozer','2026 lottery pick #3'],['UTA','Darryn Peterson','2026 lottery pick #2'],['WAS','AJ Dybantsa','2026 lottery pick #1'],['CHI','Caleb Wilson','2026 lottery pick #4'],['PHI','VJ Edgecombe','2025 lottery pick #3'],['CHA','Kon Knueppel','2025 lottery pick #4'],['HOU','Amen Thompson','2023 lottery pick #4']]){
  assert(lookup(team,name)?.reason.includes(reason),team+' '+name);assert(!names(partition(team).available).includes(name));assert.equal(X.claim(teams,[],team,name),null);
 }
});
test('all 30 existing teams have exactly eight protected and meaningful disjoint known-charge availability',()=>{
 assert.equal(Object.keys(teams).length,30);
 for(const [team,{roster}] of Object.entries(teams)){const before=JSON.stringify(roster),p=partition(team);assert.equal(p.protected.length,8,team);assert(p.available.length>0,team);
 const all=[...p.protected,...p.available,...p.unavailable];assert.equal(new Set(all.map(x=>x.player.name)).size,all.length);assert.equal(all.length,roster.length,team);
 assert([...p.protected,...p.available].every(x=>Number.isSafeInteger(x.player.hits[0])&&x.player.hits[0]>0));assert(p.unavailable.every(x=>x.player.hits[0]==null||x.player.hits[0]<=0));assert.equal(JSON.stringify(roster),before);assert.deepEqual(X.partition(team,[...roster].reverse()),p,team);}
});
test('recent lottery pick and team rotation beat salary-only fallback; no guessed charges',()=>{
 const fixture=[{name:'Derik Queen',hits:[5000000,6000000]},...Array.from({length:9},(_,i)=>({name:'Veteran '+i,hits:[40000000+i*1e6,41000000]})),{name:'No charge',hits:[null,6000000]}];const p=X.partition('OTHER',fixture);
 assert(names(p.protected).includes('Derik Queen'));assert(names(p.unavailable).includes('No charge'));assert(!X.claim({OTHER:{roster:fixture}},[],'OTHER','No charge'));
});
test('legacy protected picks remain identifiable; undo restores ability to claim',()=>{
 const queen=teams.NOP.roster.find(p=>p.name==='Derik Queen'),old=[{...queen,origin:'NOP'}],candidate=partition('SAS').available[0].player;
 assert(X.savedIssues(teams,old)[0].reason.includes('Now protected'));assert.equal(X.claim(teams,old,'SAS',candidate.name),null);
 const first=X.claim(teams,[],'SAS',candidate.name);assert(first);assert.equal(first.origin,'SAS');assert.equal(X.claim(teams,[first],'SAS',partition('SAS').available[1].player.name),null);
 const changed={...first,hits:[first.hits[0]+1000]};assert(X.savedIssues(teams,[changed]).some(x=>x.reason.includes('charge changed')));
});
test('existing budget and roster cap preserved',()=>{
 let picks=[];for(const team of Object.keys(teams)){let candidates=partition(team).available.map(x=>x.player).sort((a,b)=>a.hits[0]-b.hits[0]);for(const p of candidates){let claim=X.claim(teams,picks,team,p.name);if(claim){picks.push(claim);break}}if(picks.length===8)break}
 assert.equal(picks.length,8);assert.equal(X.savedIssues(teams,picks).length,0);assert(picks.reduce((n,p)=>n+p.hits[0],0)<=70000000);const unused=Object.keys(teams).find(t=>!picks.some(p=>p.origin===t));assert.equal(X.claim(teams,picks,unused,partition(unused).available[0].player.name),null);
 const expensive={...picks[0],hits:[99999999]};assert(X.savedIssues(teams,[expensive]).some(x=>x.index===-1));
});
