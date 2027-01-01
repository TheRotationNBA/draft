(function(root,factory){'use strict';let c=factory();if(typeof module==='object'&&module.exports)module.exports=c;else root.ScopeFanGameRoom=c})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const games={
boxes:{name:'Court Box Claim',players:2,help:'Take turns claiming an empty edge between dots. Complete a square to score it and play again. Most boxes wins.'},
flip:{name:'Flip the Field',players:2,help:'Place a disc to bracket one or more opposing discs in a straight line, flipping them to your color. If you cannot move, your turn passes. Most discs at the end wins.'},
checkers:{name:'Mini Court Checkers',players:2,help:'Move diagonally on a six-by-six board. Captures are mandatory; continue a capture chain with the same piece. Reach the far row to crown a king. Win by leaving the opponent no legal move.'},
four:{name:'Four in Formation',players:2,help:'Drop a disc into a column. Make four in a row horizontally, vertically or diagonally to win. A full board without four is a draw.'},
nim:{name:'Token Takeaway',players:2,help:'On your turn, remove any positive number of tokens from exactly one pile. Take the last token to win.'},
merge:{name:'Score Tile Merge',players:1,help:'Slide all tiles in one direction. Equal adjacent values merge once per move. A new tile appears after each changed move. Make a 128 tile to win this short solo puzzle.'},
solitaire:{name:'Face-Up Fan Tile Solitaire',players:1,help:'Every symbol is visible. Remove a matching pair only when each tile has an empty or open left or right side. Remove all eight pairs to win; no memory matching.'},
peg:{name:'Peg Jump Drill',players:1,help:'Jump a peg over an adjacent peg into an empty spot two squares away, horizontally or vertically. The jumped peg is removed. Leave one peg to win.'},
hex:{name:'Hex Rivalry',players:2,help:'Take turns placing one marker on a five-by-five staggered board. Home connects top to bottom; Away connects left to right through adjacent hex cells.'},
bowls:{name:'Bowl Pass',players:2,help:'Choose a nonempty bowl on your side. Sow one token into each next bowl or your store, skipping the opponent store. Land in your store for another turn; land in an empty own bowl opposite tokens to capture. More stored tokens at the end wins.'}
};
const order=Object.keys(games),other=p=>3-p,range=n=>Array.from({length:n},(_,i)=>i),inside=(x,y,w,h=w)=>x>=0&&y>=0&&x<w&&y<h,at=(x,y,w)=>y*w+x,xy=(i,w)=>[i%w,Math.floor(i/w)],dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]],ortho=[[0,-1],[1,0],[0,1],[-1,0]];
function hash(seed){let h=2166136261;for(let c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0||1}
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function shuffle(a,s){for(let i=a.length-1;i>0;i--){let j=Math.floor(random(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function base(game,seed){return {game,turn:1,winner:0,moves:0,seed:hash(seed)}}
function initial(game,seed='practice'){let s=base(game,seed);switch(game){
case'boxes':return {...s,h:Array(6).fill(0),v:Array(6).fill(0),boxes:Array(4).fill(0),score:[0,0]};
case'flip':{let b=Array(36).fill(0);b[14]=b[21]=1;b[15]=b[20]=2;return {...s,b}}
case'checkers':{let b=Array(36).fill(0);for(let y=0;y<6;y++)for(let x=0;x<6;x++)if((x+y)%2===1)b[at(x,y,6)]=y<2?2:y>3?1:0;return {...s,b,forced:null,quiet:0}}
case'four':return {...s,b:Array(42).fill(0)};
case'nim':return {...s,piles:[3,4,5]};
case'merge':{s.b=Array(16).fill(0);s.score=0;spawn(s);spawn(s);return s}
case'solitaire':{let labels=shuffle(range(8),s),b=[];for(let i=0;i<4;i++)b.push(labels[i*2]+1,labels[i*2+1]+1,labels[i*2+1]+1,labels[i*2]+1);return {...s,b}}
case'peg':{let b=Array(25).fill(0);b[12]=1;for(let k=0;k<7;k++){let rev=[];for(let i=0;i<25;i++)if(b[i]){let[x,y]=xy(i,5);for(let[dx,dy]of ortho){let mx=x+dx,my=y+dy,tx=x+2*dx,ty=y+2*dy;if(inside(tx,ty,5)&&!b[at(mx,my,5)]&&!b[at(tx,ty,5)])rev.push([i,at(mx,my,5),at(tx,ty,5)])}}if(!rev.length)break;let [i,m,t]=rev[Math.floor(random(s)*rev.length)];b[i]=0;b[m]=b[t]=1}return {...s,b}}
case'hex':return {...s,b:Array(25).fill(0)};
case'bowls':return {...s,b:[3,3,3,3,0,3,3,3,3,0]};
default:throw Error('Unknown game')}}
const clone=s=>JSON.parse(JSON.stringify(s)),valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
function boxesEdges(i){let x=i%2,y=Math.floor(i/2);return [['h',y*2+x],['h',(y+1)*2+x],['v',y*3+x],['v',y*3+x+1]]}
function flips(b,i,p){if(!valid(i,36)||b[i])return [];let[x,y]=xy(i,6),out=[];for(let[dx,dy]of dirs){let a=x+dx,z=y+dy,tmp=[];while(inside(a,z,6)&&b[at(a,z,6)]===other(p)){tmp.push(at(a,z,6));a+=dx;z+=dy}if(tmp.length&&inside(a,z,6)&&b[at(a,z,6)]===p)out.push(...tmp)}return out}
function flipMoves(b,p){return range(36).filter(i=>flips(b,i,p).length)}
function checkMoves(s,p=s.turn,only=s.forced){let jumps=[],walk=[];for(let i=0;i<36;i++){let piece=s.b[i];if(!piece||((piece-1)%2+1)!==p||(only!=null&&only!==i))continue;let [x,y]=xy(i,6),king=piece>2,dy=king?[-1,1]:p===1?[-1]:[1];for(let z of dy)for(let d of [-1,1]){let nx=x+d,ny=y+z;if(!inside(nx,ny,6))continue;let j=at(nx,ny,6),q=s.b[j];if(!q&&only==null)walk.push([i,j,-1]);else if(q&&((q-1)%2+1)===other(p)&&inside(x+2*d,y+2*z,6)&&!s.b[at(x+2*d,y+2*z,6)])jumps.push([i,at(x+2*d,y+2*z,6),j])}}return jumps.length?jumps:only!=null?[]:walk}
function fourWin(b,i,p){let[x,y]=xy(i,7);for(let[dx,dy]of [[1,0],[0,1],[1,1],[1,-1]]){let n=1;for(let sign of [-1,1]){let a=x+sign*dx,z=y+sign*dy;while(inside(a,z,7,6)&&b[at(a,z,7)]===p){n++;a+=sign*dx;z+=sign*dy}}if(n>=4)return true}return false}
function mergeLine(a){let v=a.filter(Boolean),out=[],score=0;for(let i=0;i<v.length;i++){if(v[i]===v[i+1]){out.push(v[i]*2);score+=v[i]*2;i++}else out.push(v[i])}while(out.length<4)out.push(0);return {out,score}}
function slide(b,d){if(![0,1,2,3].includes(d))return null;let next=b.slice(),score=0;for(let line=0;line<4;line++){let ids=range(4).map(i=>d===0?i*4+line:d===1?line*4+(3-i):d===2?(3-i)*4+line:line*4+i),r=mergeLine(ids.map(i=>b[i]));score+=r.score;ids.forEach((i,j)=>next[i]=r.out[j])}return next.every((v,i)=>v===b[i])?null:{b:next,score}}
function spawn(s){let empty=range(16).filter(i=>!s.b[i]);if(empty.length){let i=empty[Math.floor(random(s)*empty.length)];s.b[i]=random(s)<.9?2:4}}
function openTile(b,i){return valid(i,16)&&b[i]!==0&&(i%4===0||!b[i-1]||i%4===3||!b[i+1])}
function pairs(b){let out=[];for(let i=0;i<16;i++)if(openTile(b,i))for(let j=i+1;j<16;j++)if(openTile(b,j)&&b[i]===b[j])out.push([i,j]);return out}
function pegMoves(b){let a=[];for(let i=0;i<25;i++)if(b[i]){let[x,y]=xy(i,5);for(let[dx,dy]of ortho){let tx=x+2*dx,ty=y+2*dy,m=at(x+dx,y+dy,5);if(inside(tx,ty,5)&&b[m]&&!b[at(tx,ty,5)])a.push([i,at(tx,ty,5),m])}}return a}
function hexWin(b,p){let q=p===1?range(5).filter(i=>b[i]===p):range(5).map(y=>y*5).filter(i=>b[i]===p),seen=new Set(q);for(let k=0;k<q.length;k++){let i=q[k],[x,y]=xy(i,5);if(p===1?y===4:x===4)return true;for(let[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]){let a=x+dx,z=y+dy,j=at(a,z,5);if(inside(a,z,5)&&b[j]===p&&!seen.has(j)){seen.add(j);q.push(j)}}}return false}
const own=(p,i)=>p===1?i>=0&&i<4:i>=5&&i<9,store=p=>p===1?4:9;
function legal(s){if(!s||s.winner)return [];switch(s.game){case'boxes':return ['h','v'].flatMap(k=>range(6).filter(i=>!s[k][i]).map(i=>[k,i]));case'flip':return flipMoves(s.b,s.turn).map(i=>[i]);case'checkers':return checkMoves(s);case'four':return range(7).filter(i=>!s.b[i]).map(i=>[i]);case'nim':return s.piles.flatMap((x,i)=>range(x).map(n=>[i,n+1]));case'merge':return range(4).filter(d=>slide(s.b,d)).map(d=>[d]);case'solitaire':return pairs(s.b);case'peg':return pegMoves(s.b);case'hex':return range(25).filter(i=>!s.b[i]).map(i=>[i]);case'bowls':return range(10).filter(i=>own(s.turn,i)&&s.b[i]>0).map(i=>[i]);default:return []}}
function resultPoints(a,b){return a===b?3:a>b?1:2}
function apply(state,action){let a=legal(state).find(x=>JSON.stringify(x)===JSON.stringify(action));if(!a)return null;let s=clone(state),p=s.turn,o=other(p);s.moves++;switch(s.game){
case'boxes':{s[a[0]][a[1]]=p;let scored=0;for(let i=0;i<4;i++)if(!s.boxes[i]&&boxesEdges(i).every(([k,j])=>s[k][j])){s.boxes[i]=p;scored++;s.score[p-1]++}if(s.boxes.every(Boolean))s.winner=resultPoints(...s.score);else if(!scored)s.turn=o;break}
case'flip':{let i=a[0],f=flips(s.b,i,p);s.b[i]=p;f.forEach(j=>s.b[j]=p);if(flipMoves(s.b,o).length)s.turn=o;else if(flipMoves(s.b,p).length)s.turn=p;else s.winner=resultPoints(s.b.filter(x=>x===1).length,s.b.filter(x=>x===2).length);break}
case'checkers':{let [i,j,k]=a,piece=s.b[i];s.b[i]=0;s.b[j]=piece;let crowned=piece<3&&(p===1?j<6:j>=30);if(crowned)s.b[j]=p+2;if(k>=0){s.b[k]=0;s.quiet=0;s.forced=j;if(!crowned&&checkMoves(s,p,j).length)break}else s.quiet++;s.forced=null;s.turn=o;if(!checkMoves(s,o,null).length)s.winner=p;else if(s.quiet>=80||s.moves>=250)s.winner=3;break}
case'four':{let i=a[0];while(i+7<42&&!s.b[i+7])i+=7;s.b[i]=p;if(fourWin(s.b,i,p))s.winner=p;else if(s.b.every(Boolean))s.winner=3;else s.turn=o;break}
case'nim':s.piles[a[0]]-=a[1];if(s.piles.every(x=>!x))s.winner=p;else s.turn=o;break;
case'merge':{let r=slide(s.b,a[0]);s.b=r.b;s.score+=r.score;spawn(s);if(s.b.some(x=>x>=128))s.winner=1;else if(!range(4).some(d=>slide(s.b,d)))s.winner=2;break}
case'solitaire':s.b[a[0]]=s.b[a[1]]=0;if(s.b.every(x=>!x))s.winner=1;else if(!pairs(s.b).length)s.winner=2;break;
case'peg':s.b[a[0]]=s.b[a[2]]=0;s.b[a[1]]=1;if(s.b.filter(Boolean).length===1)s.winner=1;else if(!pegMoves(s.b).length)s.winner=2;break;
case'hex':s.b[a[0]]=p;if(hexWin(s.b,p))s.winner=p;else s.turn=o;break;
case'bowls':{let i=a[0],count=s.b[i];s.b[i]=0;while(count){i=(i+1)%10;if(i===store(o))continue;s.b[i]++;count--}if(own(p,i)&&s.b[i]===1&&s.b[8-i]>0){s.b[store(p)]+=s.b[8-i]+1;s.b[8-i]=s.b[i]=0}let one=range(4).reduce((sum,j)=>sum+s.b[j],0),two=range(4).reduce((sum,j)=>sum+s.b[j+5],0);if(!one||!two){s.b[4]+=one;s.b[9]+=two;for(let j of range(10))if(j!==4&&j!==9)s.b[j]=0;s.winner=resultPoints(s.b[4],s.b[9])}else if(i!==store(p))s.turn=o;break}
}return s}
return {games,order,initial,legal,apply,flips,flipMoves,checkMoves,fourWin,mergeLine,slide,pairs,openTile,pegMoves,hexWin,boxesEdges}
});
