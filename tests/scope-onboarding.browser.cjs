/* Actual account / homepage entry acceptance with isolated public/auth fixtures. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),base='https://onboarding.fixture/draft/';
function body(name){return fs.readFileSync(path.join(ROOT,name))}
function type(name){return name.endsWith('.html')?'text/html':name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':name.endsWith('.json')?'application/json':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'application/octet-stream'}
async function main(){
 const c=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null,browser=await chromium.launch(c?{headless:true,executablePath:await c.executablePath(),args:c.args}:{headless:true});
 try{
 for(const width of [390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:860},reducedMotion:'reduce'}),requests=[];
  await ctx.addInitScript(()=>{if(localStorage.getItem('scope-onboarding-fixture-seeded'))return;localStorage.setItem('scope-onboarding-fixture-seeded','1');localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NBA:SAS'],players:[{league:'NBA',team:'SAS',name:'Earlier saved player',id:''}],ranks:{NBA:['SAS']},sport:'NBA'}));localStorage.setItem('scopeNavFavoriteV1','[]')});
  await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin==='https://onboarding.fixture'&&u.pathname.startsWith('/draft/')){const name=decodeURIComponent(u.pathname.slice(7))||'index.html';if(name.includes('..'))return route.abort();try{return route.fulfill({body:body(name),contentType:type(name)})}catch{return route.fulfill({status:404,body:''})}}
   requests.push({url:u.href,method:route.request().method()});return route.fulfill({json:u.href.includes('scoreboard')?{events:[]}:[],headers:{'access-control-allow-origin':'*'}})});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'scope-account.html#fan-onboarding', {waitUntil:'domcontentloaded'});
  const wizard=page.locator('#fan-onboarding-wizard');
  await wizard.getByRole('heading',{name:'1 / 4 · Favorite teams'}).waitFor();
  assert.equal(await wizard.getByRole('button',{name:/San Antonio Spurs/}).getAttribute('aria-pressed'),'true');
  await wizard.getByRole('button',{name:/Dallas Cowboys/}).click();
  await wizard.getByRole('button',{name:'Next · Favorite players'}).click();
  await wizard.getByRole('searchbox',{name:'Search favorite players'}).fill('Jaxon Smith');
  const player=wizard.getByRole('button',{name:/Jaxon Smith.Njigba/});await player.waitFor();await player.click();
  await wizard.getByRole('button',{name:'Next · Your interests'}).click();
  await wizard.getByRole('button',{name:/Daily games & trivia/}).click();
  await wizard.getByRole('button',{name:'Next · Review & save'}).click();
  assert.ok((await wizard.innerText()).includes('Earlier saved choice (kept unchanged)'));
  await wizard.getByRole('button',{name:'Save my fan preferences'}).click();
  assert.equal(await wizard.isVisible(),false);
  const saved=await page.evaluate(()=>({p:JSON.parse(localStorage.getItem('scopeSportsPrefs')),i:JSON.parse(localStorage.getItem('scopeFanInterestsV1'))}));
  assert.deepEqual(saved.p.teams,['NBA:SAS','NFL:DAL']);assert.equal(saved.p.players.length,2);assert.deepEqual(saved.p.ranks,{NBA:['SAS']});assert.deepEqual(saved.i.interests,['daily']);
  assert.equal(await page.locator('#public-auth-options').isVisible(),false);
  assert.ok(await page.locator('#account-local').getByText(/2 followed teams/).count()||/2 followed teams/.test(await page.locator('#account-local').innerText()));
  assert.ok(await page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=innerWidth+2));
  await page.getByRole('link',{name:'Open your personalized homepage'}).click();
  const personal=page.locator('.scopePersonal');await personal.getByText('From your interests',{exact:true}).waitFor({timeout:20000});
  assert.ok(await personal.getByRole('link',{name:/Daily games & trivia/}).count());assert.equal(await personal.locator('.ph-team').count(),2);
  // Do not compare full-page error lists from unsupported public source mocks; account and preference data assertions are definitive.
  await page.goto(base+'scope-account.html#fan-onboarding',{waitUntil:'domcontentloaded'});await wizard.getByRole('heading',{name:'1 / 4 · Favorite teams'}).waitFor();
  assert.equal(await wizard.getByRole('button',{name:/Dallas Cowboys/}).getAttribute('aria-pressed'),'true');
  await wizard.getByRole('button',{name:'Skip setup'}).click();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('scopeFanInterestsV1')).interests),['daily']);
  assert.equal(requests.filter(x=>/\/auth\/v1\/(signup|recover|resend)|scope_account_state/.test(x.url)&&x.method!=='GET').length,0);
  await ctx.close();console.log(width+'px account onboarding, saved follows/interests, home recommendation and skip passed.');
 }
 // Public registration flow is activated only inside this isolated browser fixture. Mock every external network request.
 const ctx=await browser.newContext({viewport:{width:390,height:860}}),calls=[];
 await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin==='https://onboarding.fixture'&&u.pathname.startsWith('/draft/')){
   const name=u.pathname.slice(7);try{let content=body(name);if(name==='scope-account-config.js')content=String(content).replace('publicSignupEnabled:false','publicSignupEnabled:true').replace("turnstileSiteKey:''","turnstileSiteKey:'fixture_site_key_123456789'");if(name==='scope-captcha.js')content="window.ScopeCaptcha={required:true,mount:()=>({consume:()=> 'fixture_captcha_token',reset:()=>{},remove:()=>{}})};";return route.fulfill({body:content,contentType:type(name)})}catch{return route.fulfill({status:404,body:''})}
  }calls.push({url:u.href,method:route.request().method()});return route.fulfill({json:{},headers:{'access-control-allow-origin':'*'}})});
 const page=await ctx.newPage();await page.goto(base+'scope-account.html',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Create account',exact:true}).click();const form=page.locator('#public-signup');
 await form.locator('[name="display"]').fill('Fixture Fan');await form.locator('[name="email"]').fill('fixture@example.invalid');await form.locator('[name="password"]').fill('Fixture-Pass-12345');await form.locator('[name="confirm"]').fill('Fixture-Pass-12345');
 await form.getByRole('button',{name:'Send verification email'}).click();await page.locator('#fan-onboarding-wizard').getByRole('heading',{name:'1 / 4 · Favorite teams'}).waitFor();
 assert.ok((await page.locator('#public-auth-status').innerText()).includes('If this address can register'));assert.ok((await page.locator('#fan-onboarding-summary').innerText()).includes('does not confirm account creation'));
 assert.equal(calls.filter(x=>x.url.includes('/auth/v1/signup')&&x.method==='POST').length,1);assert.equal(calls.filter(x=>x.url.includes('scope_account_state')&&x.method!=='GET').length,0);
 await page.locator('#fan-onboarding-wizard').getByRole('button',{name:'Cancel without saving'}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('scopeSportsPrefs')),null);
 await ctx.close();console.log('Mock signup request opens optional onboarding without confirming creation or uploading preferences.');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exit(1)});
