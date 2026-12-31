// Exercise the production fantasy calculations without a DOM, network, or real league.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../fantasy.js'),'utf8');
function extract(name){
 const start=source.search(new RegExp('^(?:function '+name+'\\(|const '+name+'=)','m'));
 assert.ok(start>=0,`Production function ${name} missing`);
 const rest=source.slice(start);const end=rest.slice(1).search(/\n(?:function |const |let |async function |if\(typeof document)/);
 assert.ok(end>=0,`Production function ${name} end missing`);return rest.slice(0,end+1);
}
const names=['extraValues','score','playerScore','sum','teamIds','pairs','vs','rawScore','activeFor','points','survivors','results','power','winner','hall','divisionSeeds','bracket','median','withMedian','playoff','matchups'];
function engine(league,d){const fb=league==='NFL',ctx=vm.createContext({fb,d,fields:Array(fb?20:11).fill('stat')});vm.runInContext(names.map(extract).join('\n')+'\nthis.api={results,power,matchups,points,activeFor,survivors,bracket,winner,hall,median,pairs}',ctx);return ctx.api}
function norm(x){return JSON.parse(JSON.stringify(x))}
function fixture(league,opts={}){const n=opts.n||6,total=opts.total||(league==='NBA'?84:18),len=league==='NFL'?20:11;
 const rules={mode:'Points',weights:[1,...Array((league==='NFL'?23:16)-1).fill(0)],thresholds:[300,100,100],custom:[],stack:false,tiers:[],config:{duration:total,format:'Classic',opponents:opts.opponents||1,starters:1,median:'yes',playoffs:'yes',consolation:'On',...opts.config}};
 const active=Object.fromEntries(Array.from({length:n},(_,j)=>[j+1,[`Player ${j+1}`]]));
 const past=Array.from({length:total},(_,j)=>({active,stats:Object.fromEntries(Array.from({length:n},(_,i)=>[`Player ${i+1}`,[(j*7+(i+1)*11)%47,...Array(len-1).fill(0)]]))}));
 return {names:Array.from({length:n},(_,i)=>`Team ${i+1}`),size:n,rules,past};
}
for(const league of ['NBA','NFL'])test(`${league} full season, standings, playoffs, median, no duplicate opponents`,()=>{
 const n=league==='NBA'?12:6,opp=league==='NBA'?3:2,d=fixture(league,{n,opponents:opp,config:{divisions:'Two'}}),e=engine(league,d),reg=d.past.length-2;
 const expected=Array.from({length:n},(_,i)=>({i:i+1,w:0,l:0,t:0,total:0}));
 for(let j=0;j<reg;j++){
  const rec=d.past[j],matches=norm(e.results(rec,j)),sets=Array.from({length:n+1},()=>new Set()),p=Object.fromEntries(Object.entries(rec.active).map(([i,[name]])=>[i,rec.stats[name][0]]));
  const all=Object.values(p).sort((a,b)=>a-b),middle=(all[n/2-1]+all[n/2])/2;
  assert.equal(matches.length,n*opp/2);
  for(const [a,b,x,y] of matches){assert.notEqual(a,b);assert.ok(!sets[a].has(b)&&!sets[b].has(a));sets[a].add(b);sets[b].add(a);assert.equal(x,p[a]);assert.equal(y,p[b]);const aa=expected[a-1],bb=expected[b-1];aa[x>y?'w':x<y?'l':'t']++;bb[y>x?'w':y<x?'l':'t']++;aa.total+=x;bb.total+=y;}
  for(let i=1;i<=n;i++){assert.equal(sets[i].size,opp);expected[i-1][p[i]>middle?'w':p[i]<middle?'l':'t']++;}
 }
 expected.sort((a,b)=>2*(b.w-a.w)+b.t-a.t||b.total-a.total||a.i-b.i);
 assert.deepEqual(norm(e.power(d.past.length)),expected);
 const seeds=norm(e.bracket());assert.equal(new Set(seeds).size,n);assert.notEqual(seeds[0]%2,seeds[1]%2);
 const semi=norm(e.results(d.past[reg],reg)),finals=norm(e.results(d.past[reg+1],reg+1));
 assert.deepEqual(semi.map(x=>x.slice(0,2)),[[seeds[0],seeds[3]],[seeds[1],seeds[2]]]);assert.equal(finals.length,2);
 const winners=norm(e.winner(semi));assert.deepEqual([...finals[0].slice(0,2)].sort((a,b)=>a-b),winners.sort((a,b)=>a-b));
 assert.equal(e.hall(),norm(e.winner(finals))[0]);
 assert.ok(expected.every(x=>x.w+x.l+x.t===reg*(opp+1)));
});
test('tied playoff results advance higher seeds; consolation can be disabled',()=>{
 const d=fixture('NBA',{n:4,total:8,config:{consolation:'Off'}});for(const row of d.past)for(const p of Object.keys(row.stats))row.stats[p][0]=10;
 const e=engine('NBA',d);assert.deepEqual(norm(e.bracket()),[1,2,3,4]);assert.deepEqual(norm(e.matchups(6)),[[1,4],[2,3]]);assert.deepEqual(norm(e.matchups(7)),[[1,2]]);assert.equal(e.hall(),1);
});
test('best ball uses best players and guillotine removes lowest with deterministic ties',()=>{
 const d=fixture('NBA',{n:4,total:3,config:{format:'Guillotine',playoffs:'no'}});for(const row of d.past)for(const p of Object.keys(row.stats))row.stats[p][0]=10;
 const e=engine('NBA',d);assert.deepEqual(norm(e.survivors(3)),{alive:[1],dropped:[4,3,2]});assert.equal(e.hall(),1);
 const b=fixture('NFL',{n:4,total:3,config:{format:'Best ball',playoffs:'no',starters:1}}),r=b.past[0];r.active={...r.active,1:['Player 1','Bench 1']};r.stats['Bench 1']=[99,...Array(19).fill(0)];const be=engine('NFL',b);assert.deepEqual(norm(be.activeFor(r,1,0)),['Bench 1']);assert.equal(be.points(r,1,0),99);
});
test('basketball percentages compare team makes and attempts, turnovers reward lower total',()=>{
 const d=fixture('NBA',{n:4,total:3,config:{playoffs:'no',percentages:'yes',median:'no'}});d.rules.mode='Categories';delete d.rules.tiers;d.rules.weights=Array(16).fill(0);d.rules.weights[5]=-1;d.rules.weights[0]=1;
 const row=d.past[0];row.stats['Player 1']=[20,0,0,0,0,2,0,7,10,2,3];row.stats['Player 4']=[30,0,0,0,0,5,0,7,20,1,3];const e=engine('NBA',d);
 assert.deepEqual(norm(e.results(row,0))[0],[1,4,3,1]);
});
