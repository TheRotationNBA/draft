(function(root,factory){'use strict';let api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeFiveMinute=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const games={tiles:{name:'Court Tile Slide',info:'Slide numbered tiles next to the empty square to rebuild the original court diagram. Complete the numbered order from 1 to 8 with the empty space at bottom right.'},code:{name:'Shape Codebreaker',info:'Guess a hidden four-shape pattern. Shapes may repeat. Exact means right shape and position; Misplaced means right shape in a different position. Eight attempts per puzzle, no time limit.'},nonogram:{name:'Icon Nonogram',info:'Fill the squares so each row and column matches its numeric run clues. Marks help you track confirmed empty cells. Any grid matching all clues is accepted.'},sequence:{name:'Pattern Recall',info:'Study a short sequence of named icons for as long as you like. Hide the pattern when ready, then reproduce it in order. Four rounds, no flashing or time limit.'},maze:{name:'Field Maze',info:'Navigate the original field maze from Start to Finish using direction buttons or arrow keys. Review your move count and compare with the shortest path after finishing.'}};
const symbols=[{name:'Circle',glyph:'●'},{name:'Triangle',glyph:'▲'},{name:'Square',glyph:'■'},{name:'Diamond',glyph:'◆'},{name:'Star',glyph:'★'},{name:'Cross',glyph:'✚'}],size=7;
function day(now=new Date()){let p=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')}
function rng(seed){let s=2166136261;for(let c of String(seed)){s^=c.charCodeAt(0);s=Math.imul(s,16777619)}return ()=>{s+=0x6d2b79f5;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function adjacent(i,n){let x=i%n,y=Math.floor(i/n);return [y>0?i-n:-1,y<n-1?i+n:-1,x>0?i-1:-1,x<n-1?i+1:-1].filter(i=>i>=0)}
function solved(a){return a.length===9&&a.every((x,i)=>x===(i+1)%9)}
function moveTile(a,i){let b=a.indexOf(0);if(!Number.isInteger(i)||!adjacent(b,3).includes(i))return null;let x=a.slice();[x[b],x[i]]=[x[i],x[b]];return x}
function tiles(seed){let r=rng(seed),a=[1,2,3,4,5,6,7,8,0],previous=-1;for(let i=0;i<28;i++){let blank=a.indexOf(0),choices=adjacent(blank,3).filter(x=>x!==previous);let next=pick(choices,r);a=moveTile(a,next);previous=blank}if(solved(a))a=moveTile(a,7);return a}
function code(seed){let r=rng(seed);return Array.from({length:4},()=>Math.floor(r()*symbols.length))}
function feedback(secret,guess){if(!Array.isArray(guess)||guess.length!==4||guess.some(x=>!Number.isInteger(x)||x<0||x>=symbols.length))return null;let exact=0,a=[],b=[];for(let i=0;i<4;i++)if(secret[i]===guess[i])exact++;else{a.push(secret[i]);b.push(guess[i])}let misplaced=0;for(let x of b){let j=a.indexOf(x);if(j>=0){misplaced++;a.splice(j,1)}}return {exact,misplaced}}
const art=[
 ['0011100','0111110','1111111','1111111','0111110','0011100','0001000'],
 ['0001000','0011100','0111110','1111111','0011100','0011100','0111110'],
 ['1111111','1000001','1011101','1011101','1011101','1000001','1111111'],
 ['0011100','0100010','1000001','1111111','1000001','0100010','0011100'],
 ['0001100','0011100','0111100','0011100','0001100','0001100','0011110'],
 ['1111111','1000001','1010101','1001001','1010101','1000001','1111111']
];
function runs(a){let r=[],n=0;for(let x of a){if(x)n++;else if(n){r.push(n);n=0}}if(n)r.push(n);return r.length?r:[0]}
function clues(cells,n=size){return {rows:Array.from({length:n},(_,i)=>runs(cells.slice(i*n,(i+1)*n))),cols:Array.from({length:n},(_,i)=>runs(Array.from({length:n},(_,j)=>cells[j*n+i])))}}
function nonogram(seed){let r=rng(seed),a=pick(art,r).map(x=>x.split('').map(Number));for(let n=0,nr=Math.floor(r()*4);n<nr;n++)a=a[0].map((_,i)=>a.map(row=>row[i]).reverse());if(r()<.5)a=a.map(x=>x.slice().reverse());let solution=a.flat();return {solution,...clues(solution)}}
function assessNonogram(cells,puzzle){let x=clues(cells.map(v=>v===1?1:0)),same=(a,b)=>a.join(',')===b.join(',');let rowMatches=x.rows.map((r,i)=>same(r,puzzle.rows[i])),colMatches=x.cols.map((c,i)=>same(c,puzzle.cols[i]));return {rowMatches,colMatches,complete:rowMatches.every(Boolean)&&colMatches.every(Boolean)}}
function pattern(seed,round){if(!Number.isInteger(round)||round<0||round>3)throw Error('Invalid round');let r=rng(seed+'|round|'+round);return Array.from({length:3+round},()=>Math.floor(r()*symbols.length))}
const dirs=[[-1,0,'Up'],[0,1,'Right'],[1,0,'Down'],[0,-1,'Left']];
function neighbor(i,d,n=size){let y=Math.floor(i/n)+dirs[d][0],x=i%n+dirs[d][1];return y>=0&&y<n&&x>=0&&x<n?y*n+x:-1}
function maze(seed){let r=rng(seed),walls=Array(size*size).fill(15),visited=new Set([0]),stack=[0];while(stack.length){let at=stack.at(-1),opts=[0,1,2,3].filter(d=>{let n=neighbor(at,d);return n>=0&&!visited.has(n)});if(!opts.length){stack.pop();continue}let d=pick(opts,r),n=neighbor(at,d);walls[at]&=~(1<<d);walls[n]&=~(1<<((d+2)%4));visited.add(n);stack.push(n)}return walls}
function step(walls,i,d){if(!Number.isInteger(d)||d<0||d>3||!Number.isInteger(i)||i<0||i>=walls.length||(walls[i]&(1<<d)))return null;let n=neighbor(i,d);return n>=0?n:null}
function shortest(walls,from=0,to=walls.length-1){let q=[from],seen=new Map([[from,[]]]);for(let i=0;i<q.length;i++){let at=q[i];if(at===to)return seen.get(at);for(let d=0;d<4;d++){let n=step(walls,at,d);if(n!==null&&!seen.has(n)){seen.set(n,[...seen.get(at),d]);q.push(n)}}}return null}
return {games,symbols,size,day,rng,adjacent,solved,moveTile,tiles,code,feedback,nonogram,runs,clues,assessNonogram,pattern,dirs,neighbor,maze,step,shortest}
});
