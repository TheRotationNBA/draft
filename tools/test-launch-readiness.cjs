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
class Node {constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.hidden=false;this.className='';this.classList={add:v=>{this.className+=' '+v}}}append(...x){this.children.push(...x)}setAttribute(){}addEventListener(k,v){this.handlers[k]=v}focus(){this.focused=true}}
function mount(store){const top={after:n=>{mounted=n}},home={querySelector:()=>top};let mounted;const document={getElementById:id=>id==='home'?home:null,createElement:tag=>new Node(tag)};vm.runInNewContext(read('scope-start.js'),{window:{document,localStorage:store}});return mounted}
const cleanStorage={getItem:()=>null,setItem:()=>{}};let mounted=mount(cleanStorage);assert.equal(mounted.children[0].hidden,false);assert.equal(mounted.children[1].href,'./start-here.html');mounted.children[2].handlers.click();assert.equal(mounted.children[0].hidden,true);assert.equal(mounted.children[2].hidden,true);assert.equal(mounted.children[1].focused,true);
mounted=mount(storage);assert.equal(mounted.children[0].hidden,true);assert.equal(mounted.children[1].hidden,false);
console.log('Launch metadata, canonical routes, sitemap, guide links, account and dismiss checks passed.');
