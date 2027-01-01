/* The Full Scope instructional catalog. Only fixed internal destinations and local media. */
;(function(root,factory){let api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScopeTutorials=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const rows=[
 ['nba-draft','NBA Draft Machine','Basketball','Run the lottery, take control of an NBA franchise, and build your dream rookie class.','./?sport=basketball#mock'],
 ['nba-trade','NBA Trade Machine','Basketball','Could you land the star your team is missing? Build a trade and see whether the cap math works.','./?sport=basketball#desk'],
 ['nfl-draft','NFL Draft Machine','Football','Be on the clock. Scout prospects, make the tough call and rebuild your franchise one pick at a time.','./football.html#draft'],
 ['nfl-trade','NFL Trade Machine','Football','Think you can make the blockbuster deal? Build the package and see how it shapes your roster.','./football.html#trade'],
 ['fantasy','Our GM Fantasy','Fantasy','Run your franchise, shape your league rules and put your front-office skills to the test.','./football.html?hub=our-gm#home'],
 ['daily-challenges','Daily Challenges','Competition','One day, three ways to play. Test your knowledge, strategy and game predictions.','./daily-challenges.html'],
 ['dream-cast','Build Your Dream Cast','Movies','You’re the casting director. Pick the stars, choose a genre and create your own dream movie lineup.','./playbook.html?view=Build%20Your%20Dream%20Cast'],
 ['my-scope','My Full Scope','Personalization','Make it yours in seconds: your teams, favorite players, interests and personalized sports dashboard.','./sports-center.html?view=my']
].map(([id,title,category,teaser,href])=>Object.freeze({id,title,category,teaser,href,video:'./tutorials/'+id+'.mp4',captions:'./tutorials/'+id+'.vtt',poster:'./tutorials/'+id+'.jpg'}));
const byId=id=>rows.find(x=>x.id===id)||null;
function route(path,search='',hash=''){
 const file=String(path).split('/').pop()||'index.html',q=new URLSearchParams(search),h=String(hash).toLowerCase();
 if(file==='index.html'){if(q.get('fantasy')==='1')return 'fantasy';return /desk|trade/i.test(h)?'nba-trade':'nba-draft'}
 if(file==='football.html'){if(q.get('hub')==='our-gm'||q.get('fantasy')==='1'||/fantasy|our-gm/i.test(h))return 'fantasy';if(q.get('competition')==='Daily Challenge')return 'daily-challenges';if(h==='#trade')return 'nfl-trade';if(h==='#draft')return 'nfl-draft';return ''}
 if(file==='daily-challenges.html')return 'daily-challenges';
 if(file==='playbook.html')return q.get('view')==='Build Your Dream Cast'?'dream-cast':'';
 if(file==='scope-account.html'||(file==='sports-center.html'&&q.get('view')==='my'))return 'my-scope';
 return '';
}
function catalog(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.items))return [];
 const got=new Map();
 for(const x of raw.items){const row=byId(x?.id);if(!row||got.has(row.id)||!Number.isFinite(x.seconds)||x.seconds<25||x.seconds>70||!Array.isArray(x.steps)||x.steps.length<2||x.steps.length>6||x.steps.some(t=>typeof t!=='string'||!t.trim()||t.length>240))continue;got.set(row.id,{...row,seconds:Math.round(x.seconds),steps:x.steps.map(t=>t.trim())})}
 return rows.map(r=>got.get(r.id)).filter(Boolean);
}
return Object.freeze({rows:Object.freeze(rows),byId,route,catalog});
});
