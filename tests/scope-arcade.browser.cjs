'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),C=require('../scope-arcade-core.js'),H=require('../playbook-core.js'),D=require('../playbook-data.json'),S=require('../sports-season-snapshot.json');
const ROOT=path.join(__dirname,'..'),now=Date.parse('2027-01-05T20:00:00Z'),date=C.day(now),inputs={playbook:D,historical:H.historical,season:S};
const MIME={'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
(async()=>{
 const server=http.createServer((req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/+/,''),file=path.resolve(ROOT,name||'scope-arcade.html');if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res)}catch{res.writeHead(400);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 for(const viewport of [{width:390,height:844},{width:1440,height:1000}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});await context.addInitScript(n=>{const Real=Date;window.Date=class extends Real{constructor(...a){super(...(a.length?a:[n]))}static now(){return n}}},now);
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
  const launch=async(game,sport='NBA',mode='daily')=>{await page.goto(origin+'/scope-arcade.html?game='+game+'&sport='+sport+'&mode='+mode);await page.locator('.sa-content h3').first().waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Overflow at '+viewport.width+' '+game);return C.generate(game,game==='film-lockbox'?'Movies':sport,date,mode,0,inputs)};
  const finish=async(expected=100)=>{await page.getByRole('heading',{name:'Run complete'}).waitFor();assert.equal((await page.locator('.sa-result strong').textContent()).trim(),expected+'/100')};
  let g=await launch('roster-relay','NBA');
  for(const [i,r] of g.questions.entries()){await page.getByRole('button',{name:r.nameTeam,exact:true}).click();await page.getByRole('button',{name:r.position,exact:true}).click();await page.getByRole('button',{name:'Lock two choices'}).click();await page.getByRole('button',{name:i===5?'Results':'Next player',exact:true}).click()}
  await finish();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scope.arcade.v1')).length),1);
  g=await launch('memory','NFL');for(let pair=0;pair<4;pair++){for(const id of g.cards.map((c,i)=>c.pair===pair?i+1:0).filter(Boolean))await page.getByRole('button',{name:'Reveal card '+id,exact:true}).click()}
  await finish();
  g=await launch('draft-order','NFL');let rows=g.rows.slice();for(const [i,r] of rows.slice().sort((a,b)=>a.pick-b.pick).entries()){let at=rows.findIndex(x=>x.pick===r.pick);while(at>i){await page.getByRole('button',{name:'Move '+r.name+' up',exact:true}).click();[rows[at-1],rows[at]]=[rows[at],rows[at-1]];at--}}
  await page.getByRole('button',{name:'Check draft order',exact:true}).click();await finish();
  g=await launch('stat-sprint','NBA');for(const [i,r] of g.questions.entries()){const answer=r.rows.reduce((a,b)=>a.value>b.value?a:b);await page.getByRole('button',{name:answer.name,exact:true}).click();await page.getByRole('button',{name:i===4?'Results':'Next matchup',exact:true}).click()}await finish();
  g=await launch('film-lockbox');for(const [i,t] of g.answer.entries())await page.getByLabel('Film for rule '+(i+1),{exact:true}).selectOption(t);await page.getByRole('button',{name:'Unlock the film choices',exact:true}).click();await finish();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scope.arcade.v1')).length),5);
  g=await launch('film-lockbox');for(const [i,t] of g.answer.entries())await page.getByLabel('Film for rule '+(i+1),{exact:true}).selectOption(t);await page.getByRole('button',{name:'Unlock the film choices',exact:true}).click();await finish();await page.getByText('Your first daily result is already locked.',{exact:false}).waitFor();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scope.arcade.v1')).length),5);
  g=await launch('film-lockbox','NBA','practice');for(const [i,t] of g.answer.entries())await page.getByLabel('Film for rule '+(i+1),{exact:true}).selectOption(t);await page.getByRole('button',{name:'Unlock the film choices',exact:true}).click();await finish();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scope.arcade.v1')).length),6);
  assert.deepEqual(errors,[]);console.log('Arcade actual viewport '+viewport.width+'px: completed all five games, daily repeat dedup, practice and no overflow.');await context.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
