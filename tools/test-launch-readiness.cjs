'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {patch,descriptions,canonical}=require('./launch-readiness.cjs'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
for(const file of Object.keys(descriptions)){
 const orig=read(file),s=patch(file,orig);
 assert.equal(patch(file,s),s,'idempotence: '+file);
 assert.equal((s.match(/rel="canonical"/g)||[]).length,1,file);
 assert.ok(s.includes('href="'+canonical(file)+'"'),file);
 assert.ok(s.includes('name="description"'),file);
 assert.ok(s.includes('property="og:url"'),file);
}
const sitemap=read('sitemap.xml');
for(const file of Object.keys(descriptions))assert.ok(sitemap.includes('<loc>'+canonical(file)+'</loc>'),file);
assert.ok(sitemap.includes('<loc>https://therotationnba.github.io/draft/start-here.html</loc>'));
assert.ok(!/admin\.html|account=manage|scope-notifications|scope-account\.html|#/.test(sitemap));
const guide=read('start-here.html');
for(const file of [...guide.matchAll(/href="\.\/([^"#?]*)/g)].map(x=>x[1]).filter(x=>x.endsWith('.html')))assert.ok(fs.existsSync(path.join(root,file)),'Guide link '+file);
const w=patch('rotation-worker.js',read('rotation-worker.js'));assert.ok(w.includes("'start-here.html'")&&w.includes("'scope-start.js','scope-start.css'"));
const entry=patch('entry.js',read('entry.js'));function launch(search,hash=''){let redirect=null,robots=null;vm.runInNewContext(entry,{URLSearchParams,location:{protocol:'https:',search,hash,replace:x=>redirect=x},document:{createElement:()=>({}),head:{append:x=>robots=x.content}}});return{redirect,robots}}
assert.equal(launch('').redirect,'./football.html#home');assert.equal(launch('?sport=basketball').redirect,null);assert.equal(launch('?account=manage').redirect,null);assert.equal(launch('?account=manage').robots,'noindex,nofollow');assert.equal(launch('','#magazines').redirect,'./football.html#magazines');
const start=require('../scope-start.js'),m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};assert.equal(start.dismissed(storage),false);assert.equal(start.hideInvitation(storage),true);assert.equal(start.dismissed(storage),true);assert.equal(start.dismissed({getItem:()=>{throw Error('blocked')}}),false);assert.equal(start.hideInvitation({setItem:()=>{throw Error('blocked')}}),false);
console.log('Launch metadata, canonical routes, sitemap, guide links, account and dismiss checks passed.');
