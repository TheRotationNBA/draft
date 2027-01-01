const test=require('node:test'),assert=require('node:assert/strict'),X=require('../scope-share-card.js');
const secret='ABCDEF0123456789',privateName='Private manager name',email='person@example.com';
test('all graphic deep links are canonical public feature routes, never caller URL or room',()=>{
 for(const kind of ['nba-draft','nfl-draft','nba-trade','nfl-trade','ranked-daily','gm-lab','draft-duel','playbook']){
  const m=X.make(kind,{sport:'NFL',date:'2027-01-01',view:'Expansion Draft',url:'https://evil.example/#'+secret,room:secret,token:secret});
  assert(m.url.startsWith(X.HOME));assert(!m.url.includes(secret));assert(!m.url.includes('room='));assert(!m.url.includes('evil'));assert(!JSON.stringify(m).includes(secret));
 }
 assert.equal(X.make('nba-trade',{}).url,X.HOME+'#desk');assert.equal(X.make('nfl-trade',{}).url,X.HOME+'football.html#trade');
 assert.equal(X.make('gm-lab',{sport:'NBA',date:'2027-01-01'}).url,X.HOME+'gm-lab.html?view=daily&sport=NBA&date=2027-01-01');
 assert.equal(X.make('gm-lab',{sport:'NFL',date:'2027-02-30'}).url,X.HOME+'gm-lab.html?view=daily&sport=NFL');
});
test('private duel uses only anonymous scores and outcome',()=>{
 const m=X.make('draft-duel',{sport:'NBA',score:56,opponentScore:49,outcome:'WIN',name:privateName,room:secret,rows:[{label:privateName,value:secret}]});
 assert.equal(m.score,'56');assert.deepEqual(m.rows,[{label:'Opponent credits',value:'49'},{label:'Result',value:'WIN'}]);assert(!JSON.stringify(m).includes(privateName));assert(!JSON.stringify(m).includes(secret));
 assert(m.status.includes('ANONYMIZED'));
});
test('saved Playbook details and custom titles are private by default; explicit opt-in strips token-like details',()=>{
 let m=X.make('playbook',{view:privateName,detail:email+' '+secret,score:85});assert.equal(m.title,'Shareable Graphics');assert.deepEqual(m.rows,[]);assert(!JSON.stringify(m).includes(email));
 m=X.make('playbook',{view:'Expansion Draft',score:'B+',detail:'My custom team',includeDetails:true});assert.equal(m.rows[0].value,'My custom team');assert(m.status.includes('SELF-REPORTED'));
 m=X.make('playbook',{view:'Expansion Draft',includeDetails:true,detail:'Access key '+secret});assert.equal(m.rows[0].value,'[Private detail omitted]');
 assert.equal(X.make('playbook',{view:'Ranked Challenge',verified:false}).status,'LOCAL PLAYBOOK RESULT · SELF-REPORTED');
 assert(X.make('playbook',{view:'Ranked Challenge',verified:true,score:'500 pts'}).status.includes('SERVER-REPORTED'));
});
test('draft rows bounded, typed metrics, explicit trade proposal vs completed',()=>{
 const rows=Array.from({length:100},(_,i)=>({label:'#'+(i+1)+' · SAS',value:'Public prospect '+i}));
 const m=X.make('nba-draft',{year:2027,rows});assert.equal(m.rows.length,80);assert.equal(m.score,'80');assert.equal(m.title,'2027 NBA Mock Draft');assert(Object.isFrozen(m.rows));
 assert.equal(X.make('nba-trade',{applied:false}).title,'NBA Trade Proposal');assert.equal(X.make('nfl-trade',{applied:true,sandbox:true}).sub,'Sandbox · simulated rules only');
 const unsafe=X.make('nba-draft',{rows:[{label:'SAS',value:email},{label:'NOP',value:'https://evil.example'},{label:'DAL',value:secret}]});assert(unsafe.rows.every(r=>r.value==='[Private detail omitted]'));
 assert.equal(X.make('ranked-daily',{score:'token '+secret,rows:[{label:secret,value:secret},{label:'NBA',value:'100 / 100'}]}).score,'—');
});
test('canvas geometry places footer below all rows and keeps canonical URL untruncated',()=>{
 const trace=[],ctx={font:'',fillStyle:'',strokeStyle:'',lineWidth:0,fillRect(x,y,w,h){trace.push({kind:'rect',x,y,w,h})},strokeRect(){},fillText(s,x,y,max){trace.push({kind:'text',s,x,y,max})},measureText(s){return{width:String(s).length*(parseFloat(this.font.match(/\d+px/)?.[0])||24)*.6}},createLinearGradient(){return{addColorStop(){}}}};
 const canvas={width:0,height:0,getContext:()=>ctx},m=X.make('nba-draft',{rows:Array.from({length:60},(_,i)=>({label:'#'+(i+1),value:'Player '+i}))});X.render(canvas,m);
 assert.equal(canvas.width,1080);assert(canvas.height>476+60*82+128);const footer=trace.find(x=>x.kind==='text'&&x.s===m.url);assert(footer&&footer.y<canvas.height-36&&footer.y>476+60*82);
});
