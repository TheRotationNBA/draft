(()=>{
const roles={
QB:[
['Rhythm passer','Brock Purdy','Chad Pennington','Quick-game concepts and play action','Can he beat a disguised coverage after his first read closes?'],
['Pocket distributor','Jared Goff','Matt Ryan','Intermediate routes behind a firm pocket','How does his accuracy change when pressure arrives up the middle?'],
['Vertical passer','Justin Herbert','Carson Palmer','Deep digs and sideline throws','Can he vary touch and avoid forcing the deep ball against two high safeties?']],
WR:[
['Slot separator','Zay Flowers','Wes Welker','Motion and option routes against nickel coverage','Can he avoid contact and keep his route on schedule?'],
['Movement receiver','DeVonta Smith','Torry Holt','Crossers and deep overs from a free release','Does he create space at the top of the route against man coverage?'],
['Boundary target','Drake London','Mike Evans','Back-shoulder throws and red-zone fades','Can he separate against press coverage without relying on contested catches?']],
RB:[
['Space back','De’Von Achane','Darren Sproles','Perimeter runs and screens','Can he identify pressure and protect the quarterback on third down?'],
['One-cut runner','James Cook','Jamaal Charles','Outside zone and cutback lanes','How often does he create yardage when the initial gap closes?'],
['Downhill finisher','Josh Jacobs','Steven Jackson','Inside zone and short yardage','Can he redirect before contact and stay on the field for passing downs?']],
TE:[
['Move tight end','Dalton Kincaid','Jordan Reed','Slot mismatches against linebackers','Can he sustain blocks against an edge defender?'],
['Seam target','Sam LaPorta','Dallas Clark','Play action and intermediate seams','Does he recognize open windows against zone coverage?'],
['Inline target','Tucker Kraft','Heath Miller','Two-tight-end formations and play action','Can he sink into sharp routes against smaller defenders?']],
CB:[
['Nickel defender','Mike Sainristil','Antoine Winfield Sr.','Inside leverage against quick slots','Can he finish tackles in space against a larger receiver?'],
['Mirror corner','Denzel Ward','Darrelle Revis','Man coverage on outside receivers','Does he stay square through double moves?'],
['Long press corner','Sauce Gardner','Richard Sherman','Boundary press and deep thirds','Can he turn and recover against sudden inside breaks?']],
S:[
['Deep safety','Jevon Holland','Earl Thomas','Single-high rotations and deep routes','Does he read the quarterback without abandoning leverage?'],
['Split-field safety','Xavier McKinney','Eric Weddle','Quarters coverage and late rotations','Can he match a slot receiver when the pattern changes?'],
['Box safety','Kyle Hamilton','Kam Chancellor','Big nickel and tight end matchups','Can he cover the deep half without losing ground to speed?']],
LB:[
['Coverage linebacker','Jeremiah Owusu-Koramoah','Derrick Brooks','Weak-side pursuit and underneath coverage','How does he work through blocks from pulling guards?'],
['Three-down linebacker','Fred Warner','Luke Kuechly','Middle zones and run fits','Can he diagnose play action and recover into a passing lane?'],
['Pressure linebacker','Zack Baun','Dont’a Hightower','Inside blitzes and pressure disguises','Is he comfortable carrying a tight end vertically?']],
EDGE:[
['Speed rusher','Nolan Smith','Robert Mathis','Wide alignments and outside rushes','Does he have an inside counter when tackles overset?'],
['Stand-up edge','Brian Burns','DeMarcus Ware','Space to attack the tackle from a two-point stance','Can he hold outside leverage on early downs?'],
['Power end','Rashan Gary','Cameron Jordan','Closed-side alignment and speed-to-power rushes','Can he win the corner against tackles who absorb his first move?']],
DL:[
['Penetrating tackle','Ed Oliver','Geno Atkins','One-gap fronts and passing downs','Can he hold his gap against a double team?'],
['Three-technique','Quinnen Williams','Warren Sapp','Attacking a guard’s outside shoulder','Can he finish pressures without opening a cutback lane?'],
['Interior anchor','Jordan Davis','Vince Wilfork','Nose tackle and early-down run defense','How much pressure can he create on long passing downs?']],
OT:[
['Zone tackle','Rashawn Slater','Joe Staley','Reach blocks and outside-zone movement','Can he anchor against a long-arm rush?'],
['Pass protector','Tristan Wirfs','Joe Thomas','Vertical pass sets and wide rush angles','How well does he recover against an inside counter?'],
['Long-lever tackle','Amarius Mims','Jonathan Ogden','Protecting the edge in a deep passing game','Does his pad height leave room for a smaller power rusher?']],
IOL:[
['Mobile interior blocker','Tyler Linderbaum','Jason Kelce','Pulls and second-level blocks','Can he anchor against a heavy nose tackle?'],
['Interior technician','Creed Humphrey','Maurkice Pouncey','Combination blocks and interior pass protection','Does he pick up delayed pressure after a stunt?'],
['Power guard','Quenton Nelson','Larry Allen','Duo runs and short-yardage blocks','Can he redirect against quick interior rushers?']]
}
const features={
'Jeremiah Smith':['A.J. Brown','Julio Jones','Look for how his size translates when the defense rolls a second defender over him.'],
'Leonard Moore':['Christian Gonzalez','Champ Bailey','Compare his cushion against vertical routes with his closing speed on comebacks.'],
'Drew Mestemaker':['Jared Goff','Matt Ryan','Separate throws made on schedule from decisions after the pocket moves.'],
'Dylan Stewart':['Brian Burns','DeMarcus Ware','Check whether early wins off the line lead to pressure when the tackle recovers.'],
'Charlie Becker':['Alec Pierce','Jordy Nelson','Look beyond deep completions to his ability to separate on short routes.'],
'Colin Simmons':['Will Anderson Jr.','Robert Mathis','Compare the first step on passing downs with his discipline against the run.'],
'CJ Carr':['Brock Purdy','Matt Ryan','Study whether the interception rate holds up when his first read is covered.'],
'Jordan Seaton':['Tristan Wirfs','Trent Williams','Isolate true pass sets from quick throws that protect the edge.']
}
function profile(j){
 const [name,pos,school,size,r,t,stats]=B[j],g=groupOf(pos.split('/')[0])
 const ht=size.match(/(\d)['-](\d+)/),inch=ht?12*Number(ht[1])+Number(ht[2]):0,wt=Number(size.match(/(\d+)\s*lbs/i)?.[1]||0)
 const [v,lo,hi]={QB:[inch,75,76],WR:[inch,72,75],CB:[inch,72,74],RB:[wt,200,217],TE:[wt,242,255],DL:[wt,295,317],EDGE:[wt,245,265],LB:[wt,228,240],S:[wt,198,210],OT:[inch,77,79],IOL:[wt,302,320]}[g]||[0,0,0]
 const lane=!v?1:v<lo?0:v>=hi?2:1
 const [role,modern,legend,fit,risk]=(roles[g]||roles.IOL)[lane]
 const [now,past,question]=features[name]||[modern,legend,risk]
 const fits=Object.keys(T).map(k=>[k,priority(needsFor(k),pos)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3)
 const val=k=>Number(stats.find(x=>x.startsWith(k+' '))?.slice(k.length+1))
 let signal='Size-based projection. Verify the role on film.'
 if(g==='WR'||g==='TE'){if(val('REC')&&val('REC Yds'))signal=(val('REC Yds')/val('REC')).toFixed(1)+' yards per catch on '+val('REC')+' receptions.'}
 else if(g==='QB'&&Number.isFinite(val('INT')))signal=val('TD')+' passing touchdowns against '+val('INT')+' interceptions.'
 else if(g==='RB'&&val('AVG'))signal=val('AVG')+' yards per carry with '+val('Rush Yds')+' rushing yards.'
 else if(['OT','IOL'].includes(g))signal=val('GAMES')?val('GAMES')+' games listed. The board has no individual pass-blocking grade.':signal
 else if(Number.isFinite(val('TFL')))signal=['CB','S'].includes(g)&&Number.isFinite(val('PASS DEF'))?val('PASS DEF')+' passes defended and '+val('INT')+' interceptions.':val('TFL')+' tackles for loss'+(Number.isFinite(val('SACKS'))?', including '+val('SACKS')+' sacks.':'.')
 const box=document.createElement('div');box.className='proFile'
 const line=(title,body)=>{let p=document.createElement('p'),b=document.createElement('b');b.textContent=title;p.append(b,document.createElement('br'),String(body));box.append(p)}
 line('PROJECTED ROLE',role+' · '+fit)
 line('MODERN COMP',now);line('HISTORICAL COMP',past)
 line('STAT CHECK',signal.replace(/NaN/g,'—'))
 line('FILM QUESTION',question)
 line('TEAM FITS',fits.length?fits.map(([k])=>T[k].name).join(' · '):'No clear shortage at this position.')
 line('HOW TO READ THIS','Style comparisons use position and build, with selected player-specific examples. Team fits use projected positional depth. Ties are alphabetical. These are simulator estimates.')
 return box
}
document.addEventListener('toggle',e=>{
 if(!e.target.matches('#pool details')||!e.target.open||e.target.querySelector('.proFile'))return
 const j=Number(e.target.closest('.row').querySelector('strong').textContent)-1
 if(B[j])e.target.querySelector('button')?.before(profile(j))
},true)
const style=document.createElement('style')
style.textContent='.proFile{margin:12px 0;background:#08152b;border-radius:12px;padding:12px 14px;border-left:3px solid #59ffd2;overflow-wrap:anywhere}.proFile p{margin:0 0 12px;color:#f4faff;font-size:14px}.proFile b{font-size:11px;letter-spacing:.1em;color:#66ffdf}.proFile p:nth-child(2) b,.proFile p:nth-child(3) b{color:#ffab68}#pool .row:has(details[open]){align-items:start;display:grid;grid-template-columns:auto auto 1fr}#pool .row:has(details[open])>button{grid-column:3}@media(max-width:560px){#pool .row:has(details[open])>div{grid-column:1/-1}#pool .row:has(details[open])>button{grid-column:1/-1}}'
document.head.append(style)
})()
