const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const banks=JSON.parse(fs.readFileSync(path.join(__dirname,'..','clubhouse.js'),'utf8').match(/const banks=(.*);\nconst titles=/)[1]);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),norm=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
const perm=(arr,seed)=>[...arr].sort((a,b)=>hash(seed+':'+a).localeCompare(hash(seed+':'+b)));
const questions=[];
for(const [mode,bank] of Object.entries(banks))for(const q of bank.filter(x=>x[6]?.kind==='context')){
 const id=mode+'-'+hash(q[0]).slice(0,20),scope=q[6]?.scope,role=q[4];
 const peers=mode==='Movies'?bank:bank.filter(x=>x[6]?.scope===scope);
 const eligible=peers.filter(x=>norm(x[1])!==norm(q[1]));
 const preferred=mode==='Movies'?eligible:eligible.filter(x=>x[4]===role);
 const unique=a=>[...new Map(a.map(x=>[norm(x),x])).values()];
 const others=unique([...perm(unique(preferred.map(x=>x[1])),id),...perm(unique(eligible.map(x=>x[1])),id),...perm(bank.filter(x=>norm(x[1])!==norm(q[1])).map(x=>x[1]),id)]).slice(0,3);
 const choices=perm([q[1],...others],id+'choices');
 questions.push({id,mode,prompt:q[0],choices,answer:choices.indexOf(q[1]),hints:q.slice(2,5),source:q[5]});
}
const gm=[
 ['Draft','In a modeled pick-value chart worth 1,000 ÷ square root of pick number, what is the value of pick 4?','500','250','1,000','125','Square root of 4 is 2','Divide 1,000 by 2','The value is half the first pick'],
 ['Draft','A team has 80 credits. Its first two prospects cost 24 and 31. How many credits remain?','25','35','49','55','Add the first two costs','Subtract 55 from 80','The remainder is five more than 20'],
 ['Draft','Your team needs a guard. The highest-ranked guard is 7th and your pick is 8th in this model. Which prospect best matches the stated position need?','The available guard ranked 7th','A center ranked 6th','A forward ranked 5th','Any future pick','Position fit is the stated priority','The guard is still available','Ignore positional alternatives'],
 ['Draft','A mock draft has two rounds and 30 selections per round. How many selections are simulated?','60','30','32','90','Multiply rounds by selections','Two groups of thirty','Not an NFL draft'],
 ['Draft','A team owns picks 12 and 24. It trades pick 24 away for pick 32. Which selections does it hold now?','12 and 32','12 and 24','24 and 32','32 only','Keep the untraded pick','Remove 24','Add the incoming pick'],
 ['Draft','A prospect is ranked 8, 10 and 12 across three equally weighted boards. What is the mean rank?','10','8','12','30','Sum the rankings','Divide 30 by three','The middle value is also the mean'],
 ['Draft','A prospect was ranked 18 last week and 11 today. How many positions did the prospect rise?','7','29','11','18','Smaller ranks are better','Subtract 11 from 18','Not the current rank'],
 ['Draft','A team controls pick 5 but wants pick 10. Which direction is this move?','Trade down','Trade up','Waiver claim','Free agency','The new selection is later','The pick number increases','The first pick is earliest'],
 ['Trade','In a simple value-only trade, you send an asset valued at 70 and receive two valued at 38 and 40. What is your net value gain?','8','78','-8','2','Sum incoming assets','Incoming total is 78','Subtract outgoing value'],
 ['Trade','In an illustrative hard-cap model, your team has 12 credits of space and sends a 10-credit player away. What is the maximum incoming cost?','22','12','10','2','Outgoing salary frees room','Add 10 to 12','This is not a real CBA rule'],
 ['Trade','A team has 92 credits committed against a model cap of 100. What is its available space?','8','92','192','0','Subtract commitments from cap','100 minus 92','Less than ten'],
 ['Trade','If a deal is salary-rule compliant but rejected by the other simulated GM, what happens?','The deal remains unexecuted','Assets automatically move','A championship is awarded','The cap is ignored','Approval and acceptance differ','Both sides need to agree','No accepted deal means no transfer'],
 ['Trade','You send two players worth 18 and 23 for a single player worth 42. What is the net value change?','+1','-1','+42','+41','Outgoing is 41','Incoming is 42','Subtract the outgoing total'],
 ['Trade','A model asks both teams to send and receive at least one asset. Which proposal fails?','Team A sends a player and Team B sends nothing','Both teams send a player','Both teams send a pick','Team A sends a player and Team B sends a pick','An empty return violates the stated rule','Check every team','No one-sided transfers'],
 ['Trade','A 100-credit model roster is at 99. A trade adds 9 credits and removes 5. What is the new payroll?','103','99','95','113','Net addition is four','Add four to 99','It exceeds the cap'],
 ['Trade','In an even trade model, 45 incoming value and 45 outgoing value produce what net change?','0','45','90','-45','Subtract equal numbers','Neither side gains modeled value','The answer is neutral'],
 ['Fantasy','A scoring league awards 4 points for a passing touchdown and 1 per 25 passing yards. A QB throws 2 touchdowns and 250 yards. Before other categories, what is the score?','18','12','20','10','Touchdowns contribute 8','Passing yards contribute 10','Add the two totals'],
 ['Fantasy','A basketball format awards 1 point per real point and 1.5 per rebound. A player scores 20 and gets 8 rebounds. What is the fantasy score?','32','28','20','40','Eight rebounds contribute 12','Twenty points contribute 20','Add them'],
 ['Fantasy','A football matchup ends with 120 fantasy points versus 116. What is the winning margin?','4','236','116','120','Subtract smaller score','120 minus 116','Single digits'],
 ['Fantasy','Your roster rule permits one starting QB. Which lineup violates the rule?','Two starting QBs','One starting QB','One starting QB and one bench QB','One starting QB and one running back','Only starters are affected','Limit is one','Bench does not count'],
 ['Fantasy','A custom league awards 3 points for a steal and 2 for a block. A player has 3 steals and 2 blocks. What is the bonus total?','13','11','9','15','Steals add 9','Blocks add 4','Add nine and four'],
 ['Fantasy','A commissioner sets a trade deadline. When can managers submit a trade under that rule?','Before the deadline','After the deadline only','Never','Only during playoffs','A deadline is a time limit','Act before it closes','No late trades'],
 ['Fantasy','You bench a player in a league counting only active starters. What happens to the bench player’s points for that lineup?','They do not count','They double','They replace every starter','They count for both teams','Only active starters score','Bench means inactive','No bonus applies'],
 ['Fantasy','A league gives a five-point bonus for a triple-double. A player scores 28 base fantasy points and qualifies. What is the total?','33','28','23','140','Add the bonus once','Base is 28','Five more than 28'],
];
gm.forEach((x,i)=>{const [mode,prompt,correct,...rest]=x,raw=[correct,...rest.slice(0,3)],id=mode+'-gm-'+(i+1),choices=perm(raw,id);questions.push({id,mode,prompt,choices,answer:choices.indexOf(correct),hints:rest.slice(3),source:'https://therotationnba.github.io/draft/'})});
for(const q of questions){if(q.choices.length!==4||new Set(q.choices.map(x=>x.trim().toLowerCase())).size!==4||q.answer<0||q.hints.length!==3)throw Error(q.id)}
if(new Set(questions.map(q=>q.id)).size!==questions.length)throw Error('Duplicate IDs');
const sqlstr=v=>"'"+String(v).replaceAll("'","''")+"'";
const insert=qs=>'insert into scope_comp.questions(id,mode,prompt,choices,answer,hints,source) values\n'+qs.map(q=>'('+[sqlstr(q.id),sqlstr(q.mode),sqlstr(q.prompt),sqlstr(JSON.stringify(q.choices))+'::jsonb',q.answer,sqlstr(JSON.stringify(q.hints))+'::jsonb',sqlstr(q.source)].join(',')+')').join(',\n')+'\non conflict(id) do update set mode=excluded.mode,prompt=excluded.prompt,choices=excluded.choices,answer=excluded.answer,hints=excluded.hints,source=excluded.source;';
if(process.argv[2]==='--json')console.log(JSON.stringify(questions));
else {const from=Number(process.argv[2]||0),size=Number(process.argv[3]||100); console.log(insert(questions.slice(from,from+size)))}
