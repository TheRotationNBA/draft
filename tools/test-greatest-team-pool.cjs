'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const C=require('../playbook-core.js'),signature=rows=>rows.map(p=>p[0]).sort().join('|');
let checked=0;
for(const sport of ['NBA','NFL']){
 const budget=sport==='NBA'?25:35,roster=Object.entries(C.roles[sport]).flatMap(([pos,n])=>C.legends[sport].filter(p=>p[1]===pos).slice(0,n));
 for(let d=0;d<365;d++){
  const date=new Date(Date.UTC(2027,0,d+1)).toISOString().slice(0,10),next=new Date(Date.UTC(2027,0,d+2)).toISOString().slice(0,10);
  const daily=C.legendPool(sport,date);
  assert.equal(daily.length,sport==='NBA'?14:22);
  assert.equal(signature(daily),signature(C.legendPool(sport,date)));
  assert.notEqual(signature(daily),signature(C.legendPool(sport,next)));
  let prev=daily;
  for(let i=1;i<=10;i++){
   const selected=roster.slice(0,i%(roster.length+1)),pool=C.legendPool(sport,date,i,selected,prev);
   assert.notEqual(signature(pool),signature(prev));assert.equal(signature(pool),signature(C.legendPool(sport,date,i,selected,prev)));
   assert.ok(selected.every(p=>pool.includes(p)));assert.equal(new Set(pool.map(p=>p[0])).size,pool.length);assert.ok(pool.every(p=>C.legends[sport].includes(p)));
   const legal=Object.entries(C.roles[sport]).flatMap(([pos,n])=>{const keep=selected.filter(p=>p[1]===pos);return keep.concat(pool.filter(p=>p[1]===pos&&!selected.includes(p)).slice(0,n-keep.length))});
   assert.ok(C.lineup(sport,legal,budget).complete);prev=pool;checked++;
  }
 }
}
const source=fs.readFileSync(path.join(__dirname,'../playbook.js'),'utf8'),start=source.indexOf("let lineSport='NBA',linePicks=[],lineGame=''"),end=source.indexOf("R['Greatest Team Ever']",start);
assert.ok(start>=0&&end>start);
class Node{
 constructor(text='',cls=''){this.textContent=text;this.children=[];this.className=cls;this.classList={add:s=>{this.className+=' '+s}};this.disabled=false}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 querySelector(id){const all=this.walk(x=>x.id===id.slice(1));return all[0]||null}
 walk(fn){return [this,...this.children.flatMap(x=>x.walk(fn))].filter(fn)}
 focus(){this.focused=true}
}
const root=new Node(),E=(tag,t,cls)=>new Node(t,cls),card=(title,desc='')=>{const n=new Node(title);n.append(new Node(desc));return n},row=(...xs)=>{const n=new Node();n.append(...xs);return n},grid=row,fact=(k,v)=>new Node(k+': '+v),msg=s=>new Node(s),B=(title,click,cls='',disabled=false)=>Object.assign(new Node(title,cls),{click,disabled}),choice=(label,options,selected,change)=>[Object.assign(new Node(label),{change,value:selected})],listRow=(title,desc,button)=>{const n=new Node(title);n.append(new Node(desc),button);return n},heading=(title,desc)=>root.replaceChildren(new Node(title),new Node(desc)),gameShare=(mode,detail,score)=>new Node('share '+mode+' '+detail+' '+score);
let date='2027-01-01',timerFn;
const ctx={C,root,E,card,row,grid,fact,msg,B,choice,listRow,heading,gameShare,day:()=>date,current:'Greatest Team Ever',timer:null,clearInterval:()=>{},setInterval:fn=>(timerFn=fn,1)};
vm.runInNewContext(source.slice(start,end)+'\nthis.draw=drawLineup;',ctx);
const find=t=>root.walk(n=>n.textContent===t)[0],selected=()=>find('Your team').children.slice(1).map(x=>x.textContent),pool=()=>find('Available legends').children.slice(1).map(x=>x.textContent),click=t=>{const n=find(t);assert.ok(n&&!n.disabled);n.click()};
ctx.draw('Greatest Team Ever');const first=pool();assert.equal(first.length,14);assert.ok(find('Randomize group'));assert.ok(find('Today’s daily group').disabled);
find('Available legends').children[1].children[1].click();const kept=selected();assert.equal(kept.length,1);const credits=root.walk(n=>n.textContent.startsWith('Credits left'))[0].textContent;
click('Randomize group');assert.notEqual(pool().sort().join('|'),first.sort().join('|'));assert.deepEqual(selected(),kept);assert.equal(root.walk(n=>n.textContent.startsWith('Credits left'))[0].textContent,credits);assert.ok(find('Randomize group').focused);
click('Randomize group');assert.deepEqual(selected(),kept);click('Today’s daily group');assert.deepEqual(selected(),kept);
date='2027-01-02';timerFn();assert.deepEqual(selected(),kept);assert.ok(root.walk(n=>n.textContent.includes('Daily group · 2027-01-02')).length);
find('Sport').change('NFL');assert.equal(pool().length,22);assert.equal(selected().length,0);
for(let i=0;i<7;i++){const add=find('Available legends').children.slice(1).find(n=>!n.children[1].disabled);assert.ok(add);add.children[1].click()}
assert.equal(selected().length,7);assert.ok(find('Rival lineup'));const before=selected();click('Randomize group');assert.deepEqual(selected(),before);assert.ok(find('Rival lineup'));
ctx.current='$15 Dream Team';ctx.draw('$15 Dream Team');assert.equal(pool().length,C.legends.NFL.length);assert.ok(!find('Randomize group'));
console.log('Greatest Team Ever: '+checked+' generated pools and user-entry simulation passed.');
