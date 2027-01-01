const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),Core=require('../gm-lab-core.js');
const script=fs.readFileSync(path.join(__dirname,'../gm-lab.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../gm-lab.html'),'utf8');
class Node{constructor(tag){this.tag=tag;this.textContent='';this.value='';this.children=[];this.attrs={}}append(...kids){this.children.push(...kids)}replaceChildren(...kids){this.children=kids}setAttribute(k,v){this.attrs[k]=v}}
const store={};let denied=false;
function page(query){const root=new Node('main');vm.runInNewContext(script,{window:{ScopeGMLab:Core},document:{querySelector:s=>{assert.equal(s,'#gm-root');return root},createElement:t=>new Node(t)},location:{search:query,href:'https://example.com/draft/gm-lab.html'+query},URL,URLSearchParams,localStorage:{getItem:k=>{if(denied)throw Error('Denied');return store[k]||null},setItem:(k,v)=>{if(denied)throw Error('Denied');store[k]=v}}});
 const all=()=>{const visit=n=>[n,...n.children.flatMap(visit)];return visit(root)};return{has:t=>all().some(n=>n.textContent.includes(t)),find:t=>all().find(n=>n.textContent===t),label:t=>all().find(n=>n.attrs['aria-label']===t),selections:()=>all().filter(n=>n.tag==='select')}}
assert(html.includes('gm-lab-core.js?release=1')&&html.includes('gm-lab.js?release=engage1')&&html.includes('id="gm-root"'));
const d=Core.day(),q='?view=daily&sport=NBA&date='+d;
let p=page(q);assert(p.has('Daily GM Challenge · NBA'));p.find('Lock GM decisions').onclick();assert(p.has('Invalid decision'));
p.selections().forEach((s,i)=>s.value=i+'-0');p.find('Lock GM decisions').onclick();assert(p.has('exceeds budget'));
p.selections().forEach((s,i)=>s.value=i+'-2');p.find('Check budget').onclick();assert(p.has('Legal plan'));p.find('Lock GM decisions').onclick();assert(p.has('Your local result'));assert(p.find('Lock GM decisions').disabled);assert(p.label('Shareable challenge result').value.includes('date='+d));
p.label('Friend’s self-reported same-day score').value='101';p.find('Compare locally').onclick();assert(p.has('Enter an integer'));p.label('Friend’s self-reported same-day score').value='0';p.find('Compare locally').onclick();assert(p.has('Not a verified ranking'));
assert.equal(JSON.parse(store.scopeGMLabDailyV1).length,1);p=page(q);assert(p.has('Your local result')&&p.selections().every(s=>s.disabled));
p=page('?view=daily&sport=NFL&date=2099-01-01');assert(p.has('outside the available 30-day archive'));assert(!p.find('Lock GM decisions').disabled);
denied=true;p.selections().forEach((s,i)=>s.value=i+'-2');p.find('Lock GM decisions').onclick();assert(p.has('Storage unavailable'));denied=false;
p=page('?view=whatif&sport=NFL');assert(p.has('What If Lab · NFL'));p.find('Decline the trade').onclick();assert(p.has('Kansas City retains all three')&&p.has('Hypothetical alternate'));p.find('Draft Herbert fifth').onclick();assert(p.has('Herbert becomes unavailable'));p.find('Retain all eight picks').onclick();assert(p.has('Washington retains pick five'));
p=page('?view=whatif&sport=NBA');p.find('Draft Jordan at No. 2').onclick();assert(p.has('unavailable to Chicago'));p.find('Retain Bryant in Charlotte').onclick();assert(p.has('Hornets keep Bryant'));
console.log('GM Lab UI fixture passed: entry, invalid choices, cap enforcement, lock/reload, share, self-reported compare, future-date fallback, storage failure, eight-case routes. Mock DOM; no layout guarantee.');
