// From the repository root run node --test tests/simulator.test.cjs
const assert=require('node:assert/strict')
const test=require('node:test')
const vm=require('node:vm')
function run(checks){
const elements={},storage={}
const document={createElement:()=>({}),getElementById:id=>elements[id]??={value:'',replaceChildren(){},append(){},style:{},dataset:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},scrollIntoView(){},querySelectorAll:()=>[],addEventListener(){}},querySelectorAll:()=>[],addEventListener(){}}
const localStorage={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}
const alert=console.log
const src=require('fs').readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]

const fixedDate=class extends Date{constructor(...args){super(...(args.length?args:['2026-12-12T17:00:00Z']))}}
vm.runInNewContext(src+'\n'+checks,{Date:fixedDate,document,localStorage,alert,assert,console,clearInterval,setInterval,window:{addEventListener(){}},location:{hash:""}})
}
test('Projected lottery, pick protections and rollover obligations',()=>run(`
assert.equal(Object.keys(existingCaps).length,23)
assert.equal(hardCap('BOS'),1);assert.equal(hardCap('HOU'),2);assert.equal(hardCap('NYK'),0)
base=[["NOP","MIL"],["OKC","LAC"],["IND","IND"],["CHI","CHI"],["ATL","NOP"],["HOU","BKN"],["MEM","UTA"],["SAC","SAC"],["CHA","CHA"],["HOU","PHX"],["CHA","DAL"],["ORL","ORL"],["OKC","DEN"],["MIA","MIA"],["WAS","WAS"],["GSW","GSW"],["UTA","CLE"],["LAC","TOR"],["NOP","NYK"],["SAS","ATL"],["MEM","MEM"],["PHX","MIN"],["POR","POR"],["DET","DET"],["BKN","HOU"],["BOS","BOS"],["OKC","SAS"],["PHI","PHI"],["MEM","LAL"],["TOR","OKC"],["PHI","MIA"],["NYK","WAS"],["WAS","DAL"],["UTA","DEN"],["UTA","ORL"],["WAS","PHX"],["WAS","GSW"],["SAC","CHA"],["SAC","SAC"],["IND","UTA"],["MIL","BKN"],["CHA","POR"],["OKC","CHI"],["NOP","IND"],["UTA","LAC"],["MIL","MIL"],["CHI","CLE"],["TOR","TOR"],["NYK","NYK"],["ATL","ATL"],["CHA","MEM"],["POR","NOP"],["POR","MIN"],["DET","DET"],["NYK","HOU"],["PHX","BOS"],["SAS","SAS"],["PHI","PHI"],["NOP","LAL"],["MIA","OKC"]]
seed.splice(0,16,...base.slice(0,16))
assert.equal(futurePool().find(p=>p.id==='28-MIA-R1').owner,'CHA')
let rng=2027
for(let k=0;k<10000;k++){
 let a=draw16(()=>((rng=Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)
 assert.equal(new Set(a.map(p=>p[1])).size,16)
 let pos=t=>a.findIndex(p=>p[1]===t)+1
 assert(pos('UTA')>5&&pos('WAS')>1)
 assert(seed.slice(0,3).every(p=>pos(p[1])<=12))
 for(let [t,n,other] of [['DAL',2,'CHA'],['DEN',5,'OKC'],['MIA',14,'CHA']])if(t==='DEN'&&pos(t)>5){assert.equal(a[pos(t)-1][0],pos('DEN')<pos('LAC')?'OKC':pos('DEN')<pos('TOR')?'LAC':'TOR')}else assert.equal(a[pos(t)-1][0],pos(t)<=n?t:other)
 let [lo,hi]=[pos('MIL'),pos('NOP')].sort((a,b)=>a-b)
 assert.equal(a[lo-1][0],'NOP');assert.equal(a[hi-1][0],hi<=4?'NOP':'ATL')
 base=projectedRights(a.concat(base.slice(16,30)).map(p=>p[1]))
 let pool=new Map(futurePool().map(p=>[p.id,p.owner]))
 assert.equal(pool.get('28-MIA-R1'),pos('MIA')<=14?'CHA':'MIA')
 assert.equal(pool.get('28-MIA-R2'),pos('DAL')<=2?'CHA':'DET')
 assert.equal(pool.has('28-DEN-R1'),pos('DEN')>5)
}
`))
test('Each team hard cap blocks a one dollar excess',()=>run(`
$('mode').value='screen';$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
for(const [t,level] of Object.entries(existingCaps)){
 const other=t==='BOS'?'SAS':'BOS'
 const a=s.roster.find(p=>p.owner===t&&p.salary>0),b=s.roster.find(p=>p.owner===other&&p.salary>0&&!bonus(p))
 const old=b.salary;b.salary=a.salary+apronValue(level)-teamTotal(t)+1
 evaluateDeal(true,[t,other],new Map([[a.id,other],[b.id,t]]),false,[t,other])
 assert($('msg').textContent.includes(t+' · Existing apron '+level+' hard cap exceeded by $1.'),$('msg').textContent)
 b.salary=old
}
`))
test('Eligibility dates, consent, bonus, poison pill and frozen firsts',()=>run(`
const player=name=>s.roster.find(p=>p.name===name)
for(const name of eligibility.keys())assert(player(name),name)
assert.equal([...eligibility.values()].filter(r=>r.b).length,40)
assert.equal([...eligibility.values()].filter(r=>r.d||r.c||r.g).length,128)
for(const id of frozenPicks)assert(conditions(s.future.find(p=>p.id===id)).length)
assert(conditions(player('Victor Wembanyama'))[0].includes('Poison'))
assert.equal(bonus(player('Jayson Tatum')),15)
assert.equal(conditions(player('Johni Broome')).length,0)
assert.equal(conditions(player('Bradley Beal')).length,2)
assert.equal(conditions(player('Jalen Green'),false).length,0)
assert.equal(conditions(player('Jalen Green'),true).length,1)
s.tradeDate='2026-12-15'
assert.equal(conditions(player('Bradley Beal')).length,1)
assert.equal(s.roster.some(p=>p.name==='DeMar DeRozan'),false)
s.tradeDate='2027-02-03'
assert.equal(conditions(player('Jalen Green')).length,0)
s.snapshot=false
assert.equal(conditions(player('Victor Wembanyama')).length,0)
`))
test('Exception balances and expiry, whole salaries, preview, acceptance and undo',()=>run(`
assert.equal(exceptionBook.length,38)
assert.equal(new Set(exceptionBook.map(r=>r[0])).size,22)
s.tradeDate='2027-02-05'
assert.equal(credits('BOS').length,2)
assert.equal(matchCredit('BOS',[{salary:2628871}],2628871),null)
assert.equal(matchCredit('BOS',[{salary:2628870}],2628870).total,2628870)
assert.equal(matchCredit('BOS',[{salary:1300000},{salary:1300000}],2600000).total,2600000)
s.tradeDate='2027-02-06'
assert.equal(credits('BOS').length,0)
s.tradeDate='2027-01-15'
s.control=['BOS','DET']
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686;$('mode').value='screen'
const p=s.roster.find(p=>p.name==='Chaz Lanier'),assetPick=s.future.find(p=>p.owner==='BOS'&&p.id.endsWith('R2'))
const m=new Map([[p.id,'BOS'],[assetPick.id,'DET']])
evaluateDeal(true,s.control,m,false)
assert.equal(s.creditUsed,undefined)
evaluateDeal(false,s.control,m,false)
assert.equal(credits('BOS')[0].left,145357)
assert.equal(p.owner,'BOS')
undo()
assert.equal(credits('BOS')[0].left,2296274)
s.snapshot=false
assert.equal(credits('BOS').length,0)
`))
test('Bonus allocation, cap boundary, waiver, settlement and undo',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686;$('mode').value='screen'
assert.equal(bonusContracts.size,40)
for(const [name] of bonusContracts){
 const x=s.roster.find(p=>p.name===name)
 assert(bonus(x))
 const b=bonusModel(x)
 assert(Number.isSafeInteger(b.add)&&b.add>=0&&b.add<=b.gross)
}
const white=s.roster.find(p=>p.name==='Derrick White')
const b=bonusModel(white)
assert.equal(b.add,Math.round(b.gross/2))
s.tradeDate='2027-02-11'
assert(bonusModel(white).gross<b.gross)
const other=s.roster.find(p=>p.owner==='PHI'&&!bonus(p)&&p.salary>0)
const teams=['PHI','BOS'],deal=new Map([[white.id,'PHI'],[other.id,'BOS']])
s.control=teams
$('ap1').value=(teamTotal('PHI')-other.salary+white.salary)/1e6
$('cap').value=100;$('ap2').value=300
white.bonusOverride=1
evaluateDeal(true,teams,deal,false)
assert($('msg').textContent.includes('PHI · Existing apron 1 hard cap exceeded by $1.'))
white.bonusOverride=0
assert.equal(bonusModel(white).add,0)
white.bonusOverride=12345
const original=white.salary
$('mode').value='sandbox'
evaluateDeal(false,teams,deal,false)
assert.equal(white.salary,original+12345)
assert.equal(bonusModel(white).add,0)
assert.equal(+sheet(white)[4],white.salary)
undo()
assert.equal(s.roster.find(p=>p.id===white.id).salary,original)
`))
test('Five-source average is complete, sorted and drives CPU best available',()=>run(`
assert.equal(boardSources.length,5)
assert.equal(rankIndex.size,98)
for(let j=0;j<5;j++){
 const ranks=rankRows.map(x=>x[1][j]).filter(n=>n!==61).sort((a,b)=>a-b)
 assert.equal(ranks.join(','),Array.from({length:60},(_,i)=>i+1).join(','))
}
for(let i=1;i<rankRows.length;i++)assert(meanRank(rankRows[i-1][1])<=meanRank(rankRows[i][1]))
for(const [player,ranks] of rankRows)assert.equal(rankIndex.get(player).avg,(ranks.reduce((a,b)=>a+b,0)/5).toFixed(1))
assert.equal(s.players.length,98)
s.strategy='rank'
assert.equal(autoChoice(),s.players[0])
s.picks[0].player=s.players[0]
assert.equal(autoChoice(),s.players[1])
`))
test('Front office and both future classes preserve the main draft',()=>run(`
s.strategy='gm'
assert(s.players.includes(autoChoice()))
assert(['Contend','Balanced','Rebuild','Manage payroll'].includes(planFor('BOS')))
for(const year of [2028,2029]){
 $('labYear').value=String(year)
 futureStart()
 assert.equal(lab.picks.length,year===2029?59:60)
 $('labPlayer').value='1'
 const choice=lab.pool[1]
 labRun('manual')
 assert.equal(lab.results[0].player,choice)
 labRun('all')
 assert.equal(new Set(lab.results.map(p=>p.player)).size,lab.picks.length)
 assert.equal(current().n,1)
}
`))
test('Personal editor preserves consensus and requires a full unique board',()=>run(`
editRanks()
const original=s.players[0]
moveRank(0,4)
assert.equal(editor[3],original)
assert(validBoard(editor))
assert(!validBoard([...editor,editor[0]]))
assert.equal(s.players[0],original)
assert.equal(rankRows[0][0],original)
`))
test('Proposed acquisition packages pass without spending assets',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
$('finderTeam').value='SAS'
const original=JSON.stringify(s)
for(const p of s.roster.filter(p=>p.owner!=='SAS'&&p.salary>0)){
 $('acquirePlayer').value=p.id
 proposeFor()
 if(packages.length)break
}
assert(packages.length>0)
for(const o of packages)assert(evaluateDeal(true,[o.t,o.u],o.map,true,[o.t]))
assert.equal(JSON.stringify(s),original)
`))
test('Cap-room allowance, indexed band, extension matching and aggregation dates',()=>run(`
const cap=164961000,first=209015000
$('cap').value=cap/1e6
assert.equal(salaryLimit(cap-1000000,0,cap,first),1250000)
assert.equal(salaryLimit(cap+10000000,12000000,cap,first),12000000+Math.floor(7500000*cap/136021000))
assert.equal(salaryLimit(first+1,10000000,cap,first),10000000)
assert.equal(lockEnd('2026-12-16'),'2027-02-10')
assert.equal(lockEnd('2026-12-31'),'2027-02-28')
const c=s.roster.find(p=>p.name==='Cason Wallace')
assert.equal(rookieMatch(c),Math.round((7420806+135000000)/6))
assert.equal(c.salary,7420806)
assert.equal(s.roster.filter(p=>rookieMatch(p)>0).length,7)
const m=s.roster.find(p=>p.name==='Mike Conley')
assert(outgoingMatch(m)<m.salary)
s.tradeDate='2027-01-08'
assert.equal(outgoingMatch(m),m.salary)
m.lockUntil='2027-02-10'
assert(conditions(m,true,false).some(v=>v.includes('aggregation')))
assert(!conditions(m,false,false).some(v=>v.includes('aggregation')))
`))
test('2028 and 2029 protections assign every slot once and preserve nonconditional trades',()=>run(`
const owner=(a,t,r=1)=>a.find(p=>p.original===t&&p.round===r)?.owner
const changed=s.future.find(p=>p.id==='28-ORL-R1')
changed.owner='BOS'
assert(!s.future.some(p=>reservedRights.has(p.id)))
for(let i=0;i<1200;i++){
 const a=labOrder(),b=labOrder(),p=resolveFuture(2028,a,a),q=resolveFuture(2029,b,a)
 assert.equal(p.length,60)
 assert.equal(q.length,59)
 for(const rows of [p,q]){
  assert.equal(new Set(rows.map(z=>z.round+z.original)).size,rows.length)
  assert(rows.every(z=>T.includes(z.owner)))
 }
 assert.equal(owner(p,'ORL'),'BOS')
 assert.equal(owner(p,a.find(t=>['GSW','MIL','OKC'].includes(t)),2),'BOS')
 assert.equal(owner(p,'DEN',2),a.indexOf('DEN')<3?'DEN':'WAS')
 assert.equal(owner(q,b.filter(t=>['DET','MIL','NYK'].includes(t))[2],2),'CHI')
 assert.equal(owner(q,'LAC',2),'SAS')
 assert.equal(owner(q,'LAL',2),'MEM')
 assert.equal(owner(p,a.find(t=>['OKC','DAL'].includes(t))),'OKC')
 assert.equal(owner(p,a.find(t=>['CHA','MIN'].includes(t))),'CHA')
 if(a[0]==='BOS')assert.equal(owner(p,'BOS'),'BOS')
 if(a.indexOf('LAC')>=16)assert.equal(owner(p,'LAC'),'BOS')
 assert.equal(owner(q,'IND'),undefined)
 assert.equal(owner(q,'LAL'),'DAL')
 const order=b.filter(t=>t!=='IND')
 const trio=order.filter(t=>['DAL','PHX','HOU'].includes(t))
 assert.equal(owner(q,trio[2]),'NOP')
 assert.equal(owner(q,order.filter(t=>['BOS','MIL','POR'].includes(t))[1]),'WAS')
 if(order.indexOf('ORL')<2){assert.equal(owner(q,'ORL'),'ORL');assert.equal(owner(q,'ORL',2),'MEM')}
 if(order.indexOf('LAC')<3)assert.equal(owner(q,'LAC'),'LAC')
}
`))
test('Future drafts resume independently, support undo and reject corrupted saves',()=>run(`
$('labYear').value='2028'
futureStart()
labRun('next')
const selected=lab.results[0].player
$('labYear').value='2029'
switchClass()
labRun('all')
assert.equal(lab.results.length,59)
const saved=JSON.parse(localStorage.getItem(labStore))
assert(validLab(saved.years[2029],2029))
futureSaves={};lab=null;loadClasses()
assert.equal(lab.results.length,59)
undoFuture()
assert.equal(lab.results.length,58)
$('labYear').value='2028';switchClass()
assert.equal(lab.results[0].player,selected)
undoFuture()
assert.equal(lab.pool.length,classes[2028].length)
assert.equal(current().n,1)
saved.years[2029].results[0].owner='???'
assert(!validLab(saved.years[2029],2029))
`))
test('Sim to team opens all earlier selections in reverse order and undo clears them',()=>run(`
$('targetTeam').value='SAS'
$('recap').open=false
simTo()
assert.equal(current().owner,'SAS')
assert($('recap').open&&!$('recap').hidden)
const selections=s.picks.slice(0,current().n-1).reverse()
assert(selections.length>0)
const lines=$('priorRows').innerHTML.split('<div class="pickLine">').slice(1)
assert.equal(lines.length,selections.length)
selections.forEach((p,i)=>{
 assert(lines[i].includes('#'+p.n+'</strong>'))
 assert(lines[i].includes(clubs[p.owner][0]))
 assert(lines[i].includes(esc(p.player)))
 if(p.original!==p.owner)assert(lines[i].includes('via '+p.original))
})
undo()
assert($('recap').hidden)
assert.equal($('priorRows').innerHTML,'')
`))
test('Memphis protects Boozer in CPU deals and rejects salary filler even with picks',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
$('mode').value='screen'
const cam=s.roster.find(p=>p.name==='Cameron Boozer')
const filler=s.roster.find(x=>x.owner==='SAS'&&!corePrice(x)&&x.salary>0)
assert.equal(cam.owner,'MEM')
assert(refusal([cam],[filler,...s.picks.slice(0,5)]))
const peer=s.roster.find(p=>p.name==='AJ Dybantsa')
assert(refusal([cam],[peer]))
assert.equal(refusal([cam],[peer,s.picks[0]]),'')
const proposal=new Map([[cam.id,'SAS'],[filler.id,'MEM']])
assert.equal(evaluateDeal(true,['SAS','MEM'],proposal,true,['SAS']),false)
evaluateDeal(false,['SAS','MEM'],proposal,false,['SAS'])
assert($('msg').textContent.includes('MEM · Cameron Boozer is a cornerstone'))
assert.equal(cam.owner,'MEM')
`))
test('Spurs cannot get Cameron Boozer and the next pick for Luke Kornet and their pick',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
$('targetTeam').value='SAS'
simTo()
const twenty=current(),nextPick=s.picks[twenty.n]
assert.equal(twenty.owner,'SAS')
assert.equal(nextPick.owner,'MEM')
const offer={team:'MEM',send:s.roster.find(p=>p.name==='Luke Kornet'),pack:[s.roster.find(p=>p.name==='Cameron Boozer'),nextPick]}
assert.equal(offer.send.owner,'SAS')
assert(refusal(offer.pack,[offer.send,twenty]).includes('Cameron Boozer'))
assert.equal(passesOffer(twenty,offer),false)
const bids=offersFor(twenty)
assert(bids.length)
assert(!bids.some(d=>d.pack.some(p=>p.name==='Cameron Boozer')))
`))
test('A marginal move up cannot buy a prospect with multiple team options',()=>run(`
const prospect=s.roster.find(p=>p.name==='Khaman Maluach')
const role=s.roster.find(p=>p.name==='Luke Kornet')
assert(hasDevelopmentYears(prospect))
assert(refusal([prospect,s.picks[21]],[role,s.picks[19]]).includes('multiple team options'))
assert.equal(refusal([prospect],[role,s.picks[0]]),'')
`))
test('Active player searches screen both front offices in all priorities',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
const state=JSON.stringify(s)
let count=0
for(const name of ['Cameron Boozer','Victor Wembanyama','Luke Kornet','Keldon Johnson','Khaman Maluach',"De'Aaron Fox"]){
 const p=s.roster.find(x=>x.name===name)
 $('finderTeam').value=p.owner;$('finderPlayer').value=p.id
 for(const f of ['room','picks','balanced']){
  $('finderFocus').value=f;findOffers()
  for(const d of finderResults){
   count++
   assert.equal(refusal([p],d.pack),'')
   assert.equal(refusal(d.pack,[p]),'')
   assert(finderPass(d))
   if(f==='room')assert(d.saving>0)
   if(f==='picks')assert(d.pack.length>1)
  }
 }
}
assert(count>0)
assert.equal(JSON.stringify(s),state)
`))
test('Every 2027 prospect has a named style, comparison, scouting question and franchise fit',()=>run(`
assert.equal(Object.keys(scouting2027).length,98)
for(const x of s.players){
 const r=scoutFor(x)
 assert(r,x)
 assert(r[0][0]&&r[0][1]&&r[0][3])
 assert(r.slice(1).every(v=>v.length))
 assert(clubs[r[5]])
 assert(scoringCheck(x,r))
}
function scoringCheck(x,r){return scoutingReport(x).includes(esc(r[2]))&&scoutingReport(x).includes(clubs[r[5]][0])}
s.players.reverse()
const stokes=s.players.find(x=>x.startsWith('Tyran Stokes'))
assert.equal(scoutFor(stokes)[2],'Larry Johnson')
assert.equal(scoutFor(stokes)[5],'SAS')
assert.equal(scoutFor('Unknown — PG'),null)
`))
test('Every prospect has two distinct era comparisons and a current roster match',()=>run(`
const activeNames=new Set(s.roster.map(p=>p.name))
for(const x of s.players){
 const r=scoutFor(x)
 assert(activeNames.has(r[7]),x)
 assert(!activeNames.has(r[2]),x)
 assert(r[8].length>30)
 const report=scoutingReport(x)
 assert(report.includes(esc(r[7]))&&report.includes(esc(r[8])))
 assert(scoutSummary(x).includes(esc(r[7])))
}
`))
test('Official order can be restored after a custom draw and never overwrites a live pick',()=>run(`
const saved=projection.map(p=>p.slice())
const actual=saved.slice()
;[actual[0],actual[1]]=[actual[1],actual[0]]
const release={date:'2027-05-20',official:actual,seed:seed.map(p=>p[1])}
assert(!useSeason({...release,official:actual.slice(1)}))
assert(useSeason(release))
usePublished()
assert.equal(current().original,actual[0][1])
lastDraw=draw16()
applyDraw()
assert.equal(s.picks[30].original,lastDraw[15][1])
assert.equal(s.picks[45].original,lastDraw[0][1])
assert(customOrder)
usePublished()
assert(!customOrder)
assert.deepEqual(s.picks.map(p=>p.original),actual.map(p=>p[1]))
s.picks[0].player=s.players[0]
refreshSeason({...release,official:saved},s)
assert.equal(s.picks[0].original,actual[0][1])
assert.equal(s.picks[0].player,s.players[0])
`))
test('Same-tier swaps require complementary depth, matching control and full trade clearance',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686
const byName=n=>s.roster.find(x=>x.name===n)
const wing=byName('AJ Dybantsa'),guard=byName('Darryn Peterson')
// Recreate the pre-Dec 31 depth chart for this specific fit scenario.
clubs.WAS[3][0]=clubs.WAS[4] // no waived salaries in historical fixture
for(const [name,salary,years] of [["Anthony Gill",2449421,1],["Tristan Vukčević",3000000,2]]){
 infoByName.set(name,["WAS",name,"F","",String(salary),years===2?"T3000000":"UFA"])
 s.roster.push({owner:"WAS",name,salary,years,id:name,rating:Math.round(60+salary/165000)})
}
for(const p of s.roster){if(p.name==="Anthony Davis")p.owner="WAS";if(["Draymond Green","Kristaps Porziņģis","Moses Moody"].includes(p.name))p.owner="GSW"}
const original=JSON.stringify(s)
assert(peerFit([wing],[guard]).includes('WAS adds guard'))
assert.equal(refusal([wing],[guard]),'')
assert.equal(refusal([guard],[wing]),'')
assert(!peerFit([wing],[guard,s.picks[0]]))
assert(!peerFit([wing],[{...guard,years:1}]))
assert(!peerFit([wing],[{...guard,owner:wing.owner}]))
assert(!peerFit([byName('Victor Wembanyama')],[byName('Luka Dončić')]))
assert(!peerFit([wing],[byName('Cameron Boozer')]))
$('finderTeam').value=wing.owner;$('finderPlayer').value=wing.id
findOffers()
assert(finderResults.some(d=>d.pack[0]===guard))
assert($('finderResults').innerHTML.includes('Equal-tier swap'))
$('acquirePlayer').value=guard.id
proposeFor()
assert(packages.some(o=>o.items[0]===wing))
assert.equal(JSON.stringify(s),original)
`))


test('Trade comparisons distinguish package shape, pick range and partial matches',()=>run(`
function comp(a,b,n=23){
 const side=(str,from)=>Array.from(str,k=>({from,p:k==='P'?{name:'Player'}:{n:k==='S'?45:n,year:k==='F'?28:undefined}}))
 return historicalMatch([...side(a,'A'),...side(b,'B')],['A','B'])
}
assert.match(comp('P','RP'),/Melton/)
assert.match(comp('PR','P',4),/No close/)
assert.match(comp('PPS','PPP'),/Anunoby/)
assert.match(comp('PSS','PPF'),/Washington/)
assert.match(comp('SSSSS','R'),/Oklahoma/)
assert.match(comp('R','F',8),/Partial match/)
assert.match(comp('P','P'),/Caruso/)
`))
test('Team plans affect borderline returns without changing the NBA check',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686;$('length').value='60';start(false)
const team=T.find(t=>planFor(t)==='Rebuild')
const first={n:30,owner:team},second={n:31,owner:'ZZZ'}
assert.equal(teamContext([first],[second]).points,-3)
assert.equal(refusal([first],[second],{points:0}),'')
assert.match(refusal([first],[second]),/offset the fit/)
const a=s.picks[19],b=s.picks[24],pair=[a.owner,b.owner]
$('mode').value='screen'
evaluateDeal(false,pair,new Map([[a.id,pair[1]],[b.id,pair[0]]]),false,[pair[1]])
assert.match($('decision').textContent,/Approved.*Declined by our GM/)
assert.equal(a.owner,pair[0])
`))

test('A player swap can pass matching while the CPU protects its star',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686;$('mode').value='screen'
const star=s.roster.find(p=>p.name==='Cameron Boozer')
for(const player of s.roster){
 if(player.owner===star.owner||corePrice(player)||Math.abs(star.salary-player.salary)>3000000)continue
 evaluateDeal(true,[star.owner,player.owner],new Map([[star.id,player.owner],[player.id,star.owner]]),false,[player.owner])
 if($('decision').textContent.includes('Declined by our GM'))break
}
assert.match($('decision').textContent,/Approved.*Declined by our GM/)
assert.equal(star.owner,'MEM')
`))

test('Recover mid-draft negotiations, apply sandbox once and resume all 60 picks',()=>run(`
$('cap').value=164.961;$('ap1').value=209.015;$('ap2').value=221.686;$('length').value='60';start(false)
next();next()
seats=T.slice(0,10);s.control=[seats[0]]
const players=seats.map(t=>list(t).find(p=>p.name))
players.forEach((p,i)=>routes.set(p.id,seats[(i+1)%10]))
$('mode').value='screen'
recordRound('You');save();routes.clear();load()
assert.equal(routes.size,10)
assert.equal(rounds.length,1)
assert.equal(current().n,3)
$('mode').value='sandbox';trade(false)
assert.equal($('decision').textContent,'Completed in Sandbox')
assert.equal(s.history.length,1)
players.forEach((p,i)=>assert.equal(s.roster.find(x=>x.id===p.id).owner,seats[(i+1)%10]))
assert.equal(routes.size,0)
trade(false)
assert.equal(s.history.length,1)
s.strategy='gm';sim(true);save();undo();load()
assert.equal(new Set(s.picks.map(p=>p.player)).size,60)
assert.ok(s.picks.every(p=>p.player))
`))

test('Chicago reflects Peterson release and includes the updated dead cap',()=>run(`
assert.equal(s.roster.filter(p=>p.name==='Drew Peterson').length,0)
assert.equal(teamTotal('CHI'),166185502)
assert.equal(clubs.CHI[3][0]-clubs.CHI[4],1490878)
`))

test('Roster and consensus board portraits supply HTTPS images with initials fallback',()=>run(`
for(const name of [...s.roster.map(p=>p.name),...rankRows.map(row=>row[0])]){
 const html=portrait(name)
 assert.match(html,/src="https:\\/\\//,name)
 assert.match(html,/data-initials="[A-Z]+"/,name)
 assert.ok(html.includes('onerror="this.remove()"'))
}
assert.ok(!portrait('Custom Prospect — PG').includes('<img'))
`))

test('New trade date follows Eastern time and respects the deadline',()=>run(`
assert.equal(initialTradeDay(new Date('2026-12-15T04:59:59Z')),'2026-12-14')
assert.equal(initialTradeDay(new Date('2026-12-15T05:00:00Z')),'2026-12-15')
assert.equal(initialTradeDay(new Date('2027-04-01')),'2027-02-11')
assert.equal(initialTradeDay(new Date('2026-11-30')),'2026-12-12')
setTradeDate('2027-01-09')
assert.equal(tradeDay(),'2027-01-09')
setTradeDate('2027-02-12')
assert.equal(tradeDay(),'2027-01-09')
`))

test('Elite draft slots require a strong return and compensation to move down',()=>run(`
assert(s.snapshot)
const [one,two]=s.picks
const neutral={points:0}
assert.match(refusal([one],[two],neutral),/Moving down/)
assert.equal(refusal([two],[one],neutral),'')
assert.equal(refusal([one],[two,s.picks[29]],neutral),'')
assert.match(refusal([one],s.picks.slice(18,23),neutral),/top-ten/)
`))
test('One extra top-ten pick cannot cover two developing players',()=>run(`
const pair=s.roster.filter(p=>!corePrice(p)&&hasDevelopmentYears(p)).slice(0,2)
assert.equal(pair.length,2)
assert.match(refusal(pair,[s.picks[0]]),/multiple team options/)
assert.match(refusal([pair[0],s.picks[10]],[s.picks[9]]),/multiple team options/)
`))

test('Weekly draw reconciles both rounds and current cap sheets',()=>run(`
const order=projection.slice(0,30).map(p=>p[1])
assert.deepEqual(projectedRights(order),projection)
assert.equal(new Set(s.roster.map(p=>p.name)).size,523)
assert.equal(new Set(s.future.map(p=>p.id)).size,s.future.length)
for(const t of T)assert.equal(teamTotal(t),clubs[t][3][0])
for(const p of s.roster){assert.equal(sheet(p)[0],p.owner);assert.equal(amount(sheet(p)[4]),p.salary)}
for(let i=0;i<100;i++){
 const picks=projectedRights(draw16().map(p=>p[1]).concat(order.slice(16)))
 for(const r of [0,30])assert.equal(new Set(picks.slice(r,r+30).map(p=>p[1])).size,30)
 assert.deepEqual(picks.slice(30,46).map(p=>p[1]),picks.slice(0,16).reverse().map(p=>p[1]))
 const pair=picks.filter(([o,t],i)=>i<30&&['MIL','NOP'].includes(t))
 assert.equal(pair[0][0],'NOP')
 assert.equal(pair[1][0],picks.indexOf(pair[1])<4?'NOP':'ATL')
}
`))

test('Wesley counts once for Indiana and the previous Clippers charge stays put',()=>run(`
const wesley=s.roster.filter(p=>p.name==='Blake Wesley')
assert.equal(wesley.length,1)
assert.equal(wesley[0].owner,'IND')
assert.equal(wesley[0].salary,Math.round(2449421*113/174))
assert.match(conditions(wesley[0]).join(' '),/Mar 20/)
assert.equal(teamTotal('IND'),207890648)
assert.equal(clubs.LAC[3][0]-clubs.LAC[4],2291688)
`))



test('Unranked former prospects remain usable but are labeled watchlist',()=>run(`
const p=rankRows.at(-1)[0],old=rankIndex.get(p)
rankIndex.set(p,{...old,ranks:[61,61,61,61,61],avg:'61.0'})
assert.match(ranking(p),/Watchlist/)
assert.match(ranking(p,true),/Prospect watchlist/)
assert(!ranking(p,true).includes('Consensus #'))
rankIndex.set(p,old)
`))


test('Denver reflects reported DeRozan release without losing the retained cap charge',()=>run(`
assert.equal(s.roster.some(p=>p.name==='DeMar DeRozan'),false)
assert.equal(s.roster.filter(p=>p.owner==='DEN').length,17)
assert.equal(clubs.DEN[4],205727377)
assert.equal(teamTotal('DEN'),209331458)
assert.equal(clubs.DEN[3][0]-clubs.DEN[4],3604081)
assert.equal(teamTotal('WAS'),195035099)
assert.equal(clubs.WAS[3][0]-clubs.WAS[4],4300000)
assert(!s.roster.some(p=>['Anthony Gill','Tristan Vukčević'].includes(p.name)))
assert.equal(clubs.DEN[3][0]+clubs.DEN[3][1],164961000)
`))
