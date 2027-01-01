'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),G=require('../gm-lab-core.js');
const ROOT=path.join(__dirname,'..'),stamp=Date.parse('2027-01-05T20:00:00Z'),date='2027-01-05';
const MIME={'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webmanifest':'application/manifest+json'};
const fixture={events:[{id:'771234',date:new Date(stamp+3600000).toISOString(),competitions:[{status:{type:{state:'pre',name:'STATUS_SCHEDULED',completed:false,detail:'Fixture scheduled game'}},competitors:[{homeAway:'home',team:{id:'17',displayName:'Fixture Home'}},{homeAway:'away',team:{id:'18',displayName:'Fixture Away'}}]}]}]};
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/+/,''),file=path.resolve(ROOT,name||'index.html');if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res)}catch{res.writeHead(400);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 for(const viewport of [{width:390,height:844},{width:1366,height:900}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});await context.addInitScript(n=>{const RealDate=Date;window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[n]))}static now(){return n}}},stamp);
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();if(/espn\.com$/i.test(u.hostname)&&u.pathname.endsWith('/scoreboard'))return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(u.searchParams.get('dates')==='20270105'?fixture:{events:[]})});return route.abort()});
  const page=await context.newPage();const errors=[];page.on('pageerror',err=>{if(/daily-challenges\.js|gm-lab\.js|fan-lab\.js/.test(err.stack||''))errors.push(err.message)});
  const hub=origin+'/daily-challenges.html';const goHub=async()=>{await page.goto(hub);await page.getByRole('heading',{name:'Personal weekly standings'}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Hub horizontal overflow at '+viewport.width);};
  const count=async(n)=>assert.equal((await page.locator('.dc-stat').filter({hasText:'Today’s activities'}).locator('strong').textContent()).trim(),n+'/3');
  await goHub();await count(0);
  await page.getByRole('link',{name:'Play NBA trivia',exact:true}).click();const dialog=page.locator('#scopeQuoteGame');await dialog.waitFor({state:'visible'});assert.ok((await dialog.textContent()).includes('Daily challenge · 1 / 1 · 0 points · '+date+' Eastern'));
  await dialog.locator('.choices button').first().click();await dialog.getByRole('button',{name:'Results',exact:true}).click();await dialog.getByRole('button',{name:'Close ×',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scopeDailyTriviaV1')).length),1);
  await dialog.getByRole('button',{name:'Daily challenge',exact:true}).click();await dialog.locator('.choices button').first().click();await dialog.getByRole('button',{name:'Results',exact:true}).click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scopeDailyTriviaV1')).length),1);
  await goHub();await count(1);
  await page.getByRole('link',{name:'Play NFL GM Lab',exact:true}).click();await page.getByRole('heading',{name:'Daily GM Challenge · NFL'}).waitFor();
  const plan=G.challenge(date,'NFL').groups.map(g=>g.options.reduce((a,b)=>a.price<b.price?a:b).id);
  for(const [i,label] of ['Draft decision','Trade decision','Rebuild decision'].entries())await page.getByLabel(label,{exact:true}).selectOption(plan[i]);
  await page.getByRole('button',{name:'Lock GM decisions'}).click();await page.getByRole('heading',{name:/Your local result/}).waitFor();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('scopeDailyGMV1')).length),1);
  await goHub();await count(2);await page.getByRole('link',{name:'Pick NBA games',exact:true}).click();
  await page.getByRole('button',{name:'Pick Fixture Home',exact:true}).waitFor();await page.getByRole('button',{name:'Pick Fixture Home',exact:true}).click();await page.getByText(/Saved choice: Fixture Home/).waitFor();
  await goHub();await count(3);assert.equal((await page.locator('.dc-stat').filter({hasText:'Current streak (days)'}).locator('strong').textContent()).trim(),'1');assert.ok(await page.locator('.dc-table tbody tr').count());assert.ok(await page.getByRole('link',{name:'Weekly community leaderboard'}).count());
  assert.deepEqual(errors,[]);console.log('Daily Challenges real routes passed at '+viewport.width+'px; prediction feed is intercepted fixture, not production scores.');
  await context.close();
 }
 }finally{await browser?.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
